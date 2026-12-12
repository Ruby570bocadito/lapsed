"""Command line: python -m lapsed scan [options]"""

from __future__ import annotations

import argparse
import collections
import datetime as dt
import json
import random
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

    links = archive.all_links(recs, args.site, cache, workers=args.workers, log=log)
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
    todo = [d for d in by_domain if d not in rdap_cache or rdap_cache[d].get("rdap") == "error"]
    with ThreadPoolExecutor(6) as ex:
        for d, info in zip(todo, ex.map(rdap.lookup, todo)):
            rdap_cache[d] = info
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
    log("lapsed share:", public["lapsed_share"], "| now serving:", public["now_serving"])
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
    s.add_argument("--cache", default=str(HERE / "cache"))
    s.add_argument("--out", default=str(HERE.parent / "data"))
    args = p.parse_args()
    if args.cmd == "scan":
        scan(args)


if __name__ == "__main__":
    main()
