"""Command line: python -m lapsed scan [options]"""

from __future__ import annotations

import argparse
import collections
import datetime as dt
import json
import random
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from . import archive, check, classify, domains, report

HERE = Path(__file__).resolve().parent.parent


def log(*a):
    print(time.strftime("%H:%M:%S"), *a, flush=True)


def scan(args) -> None:
    cache = Path(args.cache)
    cache.mkdir(parents=True, exist_ok=True)
    out = Path(args.out)
    today = dt.date.fromisoformat(args.today) if args.today else dt.date.today()
    crawls = args.crawls or archive.DEFAULT_CRAWLS

    recs = archive.cdx_records(args.site, crawls, args.per_query, cache, log)
    random.Random(5).shuffle(recs)
    recs.sort(key=lambda r: 0 if classify.HEALTH.search(r["url"]) else 1)  # health pages first
    recs = recs[: args.max_pages]
    log(f"{len(recs)} archived pages selected")

    links = archive.all_links(recs, args.site, cache, workers=args.workers, log=log, retry_failed=args.retry_failed)
    pages_with_result = len({l["page"] for l in links}) if links else 0
    hosts = {l["host"] for l in links}

    psl = domains.load_psl(cache)
    top = domains.load_tranco_top(cache)
    by_domain: dict[str, list[dict]] = collections.defaultdict(list)
    for l in links:
        d = psl.registrable(l["host"])
        if d and domains.is_candidate(d, top, {args.site}):
            by_domain[d].append(l)
    log(f"{len(hosts)} linked hosts -> {len(by_domain)} candidate domains")

    rdap = check.Rdap(cache)
    rdap_cache_path = cache / "rdap_results.json"
    rdap_cache = json.loads(rdap_cache_path.read_text(encoding="utf-8")) if rdap_cache_path.exists() else {}
    todo = [d for d in by_domain if d not in rdap_cache or rdap_cache[d].get("rdap") in ("error", "http-403")]
    # one sequential, paced queue per registry, all registries in parallel; progress saved as it goes
    queues: dict[str, list[str]] = collections.defaultdict(list)
    for d in todo:
        queues[rdap.server(d) or "none"].append(d)
    lock = threading.Lock()
    done_count = [0]

    def run_queue(server: str, domains: list[str]) -> None:
        # Public Interest Registry (.org) throttles RDAP hard: ask its WHOIS (same facts) at a gentle pace instead
        use_whois = "publicinterestregistry" in server
        gap = 0.6 if use_whois else 0.25
        last = [0.0]

        def pace():
            wait = last[0] + gap - time.time()
            if wait > 0:
                time.sleep(wait)
            last[0] = time.time()

        for d in domains:
            if use_whois:
                pace()
                info = check.whois(d)
            else:
                info = rdap.lookup(d, pace=pace)
            with lock:
                rdap_cache[d] = info
                done_count[0] += 1
                if done_count[0] % 25 == 0:
                    rdap_cache_path.write_text(json.dumps(rdap_cache), encoding="utf-8")
                    log(f"rdap {done_count[0]}/{len(todo)}")

    log(f"rdap: {len(todo)} lookups across {len(queues)} registries")
    with ThreadPoolExecutor(max(1, min(16, len(queues)))) as ex:
        list(ex.map(lambda kv: run_queue(*kv), queues.items()))
    rdap_cache_path.write_text(json.dumps(rdap_cache), encoding="utf-8")

    rows = []
    for d, ctxs in by_domain.items():
        info = rdap_cache[d]
        since = classify.first_linked(ctxs)
        rows.append({"domain": d, **info, "contexts": sorted(ctxs, key=lambda c: c["ts"]),
                     "linked_since": since.isoformat(), "health": classify.is_health(d, ctxs),
                     "status": classify.status(info, since, today)})
    log("status:", dict(collections.Counter(r["status"] for r in rows)))

    flagged = [r for r in rows if r["status"] in ("reregistered", "free", "expiring")]

    def enrich(r):
        r["mx"] = check.mail_exchangers(r["domain"])
        if r["status"] == "reregistered":
            page = check.homepage(r["domain"])
            page["labels"] = classify.content_labels(page.get("title", ""), page.pop("sample", ""))
            r["now"] = page
        return r

    with ThreadPoolExecutor(8) as ex:
        list(ex.map(enrich, flagged))

    verified_path = out / "public" / "verified.json"
    verified = json.loads(verified_path.read_text(encoding="utf-8")) if verified_path.exists() else {}
    public, private = report.build(args.site, crawls, len(recs), pages_with_result, len(hosts), rows, verified, today)
    report.write(public, private, out)
    log("lapsed share:", public["lapsed_share"], "| automatic labels:", public.get("automatic_labels_before_check"))
    log(f"wrote {out / 'public' / 'snapshot.json'} (public) and {out / 'private' / 'watchlist.json'} (private)")


def main() -> None:
    p = argparse.ArgumentParser(prog="lapsed", description=__doc__)
    sub = p.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("scan", help="measure the domains linked from an aid agency's archived pages")
    s.add_argument("--site", default="usaid.gov")
    s.add_argument("--crawls", nargs="*", help="Common Crawl crawl ids (default: 2024-10 ... 2025-05)")
    s.add_argument("--per-query", type=int, default=4000, help="max CDX records per crawl and pattern")
    s.add_argument("--max-pages", type=int, default=6000)
    s.add_argument("--workers", type=int, default=8)
    s.add_argument("--today", help="reference date YYYY-MM-DD (default: today)")
    s.add_argument("--retry-failed", action="store_true", help="fetch again the archived pages that failed last time")
    s.add_argument("--cache", default=str(HERE / "cache"))
    s.add_argument("--out", default=str(HERE.parent / "data"))
    a = sub.add_parser("alerts", help="write private alert drafts from the last scan (never sent, never published)")
    a.add_argument("--out", default=str(HERE.parent / "data"))
    c = sub.add_parser("check", help="check every web address in a document, or your own list, against its date")
    c.add_argument("items", nargs="+", help="files (text, HTML, CSV…) or addresses")
    c.add_argument("--date", help="the document's date, YYYY-MM or YYYY-MM-DD")
    c.add_argument("--ics", help="write calendar reminders 30 days before each expiry to this file")
    c.add_argument("--json", action="store_true", help="print JSON instead of a table")
    c.add_argument("--cache", default=str(HERE / "cache"))
    rc = sub.add_parser("recheck", help="look again at the published domains and keep a dated record of changes")
    rc.add_argument("--out", default=str(HERE.parent / "data"))
    rc.add_argument("--cache", default=str(HERE / "cache"))
    v = sub.add_parser("verify", help="merge the hand checks in data/public/verified.json into the last snapshot")
    v.add_argument("--out", default=str(HERE.parent / "data"))
    args = p.parse_args()
    if args.cmd == "scan":
        scan(args)
    elif args.cmd == "alerts":
        from . import alerts
        written = alerts.build(Path(args.out))
        log(f"{len(written)} alert drafts in {Path(args.out) / 'private' / 'alerts'} (private, not sent)")
    elif args.cmd == "check":
        from . import doccheck
        raise SystemExit(doccheck.run(args.items, args.date, Path(args.cache), args.ics, args.json, log))
    elif args.cmd == "recheck":
        from . import recheck
        raise SystemExit(recheck.run(Path(args.out), Path(args.cache), log))
    elif args.cmd == "verify":
        from .report import apply_verified
        snap = Path(args.out) / "public" / "snapshot.json"
        public = apply_verified(json.loads(snap.read_text(encoding="utf-8")),
                                json.loads((Path(args.out) / "public" / "verified.json").read_text(encoding="utf-8")))
        second = Path(args.out) / "public" / "second_review.json"
        if second.exists():  # an independent second review of the same evidence, with its agreement
            sr = json.loads(second.read_text(encoding="utf-8"))
            now = sum(sr["labels"].get(c["domain"]) == c["kind"] for c in public["cases"])
            public["second_review"] = {"agreed_with_first_labels": sr["agreed_with_first_labels"], "of": sr["of"],
                                       "agrees_now": now, "text": sr["text"]}
        snap.write_text(json.dumps(public, ensure_ascii=False, indent=1), encoding="utf-8")
        h = public["hand_check"]
        log(f"checked one by one: {h['checked']} of {h['of']}; " + ", ".join(f"{k} {n}" for k, n in h["by_kind"].items()))


if __name__ == "__main__":
    main()
