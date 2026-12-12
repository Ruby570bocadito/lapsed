"""`lapsed check`: check every web address in a document, or an organisation's own list of domains, against the
document's date. Private by design: it runs on your machine and asks only the registries and DNS.

    python -m lapsed check old-report.txt --date 2023-05
    python -m lapsed check our-domains.txt --ics renewals.ics     # calendar reminders 30 days before each expiry

Exit status 1 when an address needs attention (registered again after the document, free, or due for renewal), so it
can run on a schedule and alert someone."""

from __future__ import annotations

import datetime as dt
import json
import re
import sys
import time
import urllib.parse
from pathlib import Path

LINK = re.compile(r"https?://[^\s\"'<>()]+|(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}(?:/[^\s\"'<>()]*)?", re.I)
ATTENTION = ("registered again", "free", "renewal due")


def extract_domains(text: str, psl) -> list[str]:
    """Every registrable domain in a text, in order of first appearance."""
    found: list[str] = []
    for m in LINK.finditer(text):
        raw = m.group(0).rstrip(".,;:")
        host = urllib.parse.urlparse(raw if "://" in raw else "http://" + raw).hostname
        d = psl.registrable(host) if host else None
        if d and d not in found:
            found.append(d)
    return found


def document_end(date: str | None) -> dt.date | None:
    """'2023-05' means the end of May 2023; '2023-05-14' that day."""
    if not date:
        return None
    if len(date) == 7:
        y, m = int(date[:4]), int(date[5:7])
        return dt.date(y + (m == 12), m % 12 + 1, 1) - dt.timedelta(days=1)
    return dt.date.fromisoformat(date)


def verdict(info: dict, since: dt.date | None, today: dt.date, horizon_days: int = 60) -> str:
    """The plain-words state of one domain."""
    state = info.get("rdap")
    if state == "not-registered":
        return "free" if info.get("dns") == "nxdomain" else "unclear (registry: not registered; DNS: records)"
    if state == "no-rdap":
        return "no dates (registry has no RDAP)"
    if state != "registered":
        return "not answered"
    created, expires = (info.get("created") or "")[:10], (info.get("expires") or "")[:10]
    if since and created and created > since.isoformat():
        return "registered again"
    if expires:
        try:
            if (dt.date.fromisoformat(expires) - today).days <= horizon_days:
                return "renewal due"
        except ValueError:
            pass
    return "same registration" if since else "registered"


def ics(rows: list[dict], today: dt.date) -> str:
    """Calendar reminders 30 days before each expiry, for the domains that are still someone's."""
    out = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Lapsed//Renewal reminders//EN"]
    stamp = dt.datetime.now(dt.timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    for r in rows:
        exp = (r.get("expires") or "")[:10]
        if r["state"] not in ("registered", "same registration", "renewal due") or not exp:
            continue
        day = max(today, dt.date.fromisoformat(exp) - dt.timedelta(days=30))
        out += ["BEGIN:VEVENT", f"UID:{r['domain']}-{exp}@lapsed", f"DTSTAMP:{stamp}",
                f"DTSTART;VALUE=DATE:{day.strftime('%Y%m%d')}", f"SUMMARY:Renew {r['domain']} (expires {exp})",
                f"DESCRIPTION:{r['domain']} expires on {exp}. Renew it for several years\\, or hand it to a partner.",
                "END:VEVENT"]
    return "\r\n".join(out + ["END:VCALENDAR"]) + "\r\n"


def table(rows: list[dict], since: dt.date | None) -> str:
    """A text table with box-drawing characters (plain ASCII when the terminal cannot print them)."""
    cols = [("address", "domain"), ("what it means", "state"), ("registered", "created"), ("expires", "expires")]
    data = [[(r.get(k) or "—")[:10] if k in ("created", "expires") else str(r.get(k) or "—") for _, k in cols] for r in rows]
    if since:
        for d in data:
            if d[1] == "registered again":
                d[1] = f"registered again after {since.isoformat()}"
    w = [max(len(h), *(len(d[i]) for d in data)) for i, (h, _) in enumerate(cols)] if data else [len(h) for h, _ in cols]
    try:
        "┌─┬┐│├┼┤└┴┘".encode(sys.stdout.encoding or "utf-8")
        b = dict(tl="┌", tm="┬", tr="┐", v="│", ml="├", mm="┼", mr="┤", bl="└", bm="┴", br="┘", h="─")
    except (UnicodeEncodeError, LookupError):
        b = dict(tl="+", tm="+", tr="+", v="|", ml="+", mm="+", mr="+", bl="+", bm="+", br="+", h="-")
    line = lambda l, m, r: l + m.join(b["h"] * (x + 2) for x in w) + r  # noqa: E731
    row = lambda cells: b["v"] + b["v"].join(f" {c:<{w[i]}} " for i, c in enumerate(cells)) + b["v"]  # noqa: E731
    return "\n".join([line(b["tl"], b["tm"], b["tr"]), row([h for h, _ in cols]), line(b["ml"], b["mm"], b["mr"]),
                      *[row(d) for d in data], line(b["bl"], b["bm"], b["br"])])


def run(items: list[str], date: str | None, cache: Path, out_ics: str | None, as_json: bool, log) -> int:
    from . import check as chk
    from .domains import load_psl
    text = ""
    for item in items:
        p = Path(item)
        text += (p.read_text(encoding="utf-8", errors="replace") if p.is_file() else item) + "\n"
    psl = load_psl(cache)
    todo = extract_domains(text, psl)
    if not todo:
        log("no web address found")
        return 0
    since, today, rdap = document_end(date), dt.date.today(), chk.Rdap(cache)
    rows = []
    for i, d in enumerate(todo, 1):
        info = rdap.lookup(d)
        if info.get("rdap") not in ("registered", "not-registered", "no-rdap") and d.rsplit(".", 1)[-1] in chk.WHOIS_SERVERS:
            info = chk.whois(d)  # the .org registry throttles RDAP; its WHOIS gives the same facts
        if info.get("rdap") == "not-registered":  # free only when DNS agrees
            info["dns"] = "nxdomain" if chk.dns_status(d) == 3 else "records"
        rows.append({"domain": d, "state": verdict(info, since, today), "created": info.get("created"),
                     "expires": info.get("expires"), "registrar": info.get("registrar"), "abuse_email": info.get("abuse_email")})
        if not as_json:
            log(f"{i}/{len(todo)} {d}: {rows[-1]['state']}")
        time.sleep(0.3)
    order = {s: n for n, s in enumerate(ATTENTION)}
    rows.sort(key=lambda r: order.get(r["state"], len(ATTENTION)))
    attention = [r for r in rows if r["state"] in ATTENTION]
    if as_json:
        print(json.dumps({"document_date": date, "checked": len(rows), "attention": len(attention), "rows": rows}, indent=1))
    else:
        print(table(rows, since))
        counts = {s: sum(r["state"] == s for r in rows) for s in ATTENTION}
        print(f"{len(rows)} checked: {counts['registered again']} registered again"
              f"{' after the document' if since else ''}, {counts['free']} free, {counts['renewal due']} due within 60 days.")
    if out_ics:
        Path(out_ics).write_text(ics(rows, today), encoding="utf-8")
        log(f"renewal reminders written to {out_ics}")
    return 1 if attention else 0
