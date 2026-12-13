"""`lapsed recheck`: look again at every domain already published (the ones registered again), and keep a dated
record of what changed since the measurement: a new registration, a domain that dropped and is free again, a new
holder's page. Only public domains are re-checked; the private watchlist stays on the machine that made it.

    python -m lapsed recheck            # writes data/public/history/<today>.json and prints the changes"""

from __future__ import annotations

import datetime as dt
import json
import time
from pathlib import Path


def run(out: Path, cache: Path, log) -> int:
    from . import check as chk
    snap = json.loads((out / "public" / "snapshot.json").read_text(encoding="utf-8"))
    rdap, today, rows, changes = chk.Rdap(cache), dt.date.today(), [], []
    for c in snap["cases"]:
        d = c["domain"]
        info = rdap.lookup(d)
        if info.get("rdap") not in ("registered", "not-registered", "no-rdap") and d.rsplit(".", 1)[-1] in chk.WHOIS_SERVERS:
            info = chk.whois(d)
        if info.get("rdap") == "not-registered" and chk.dns_status(d) != 3:
            info["rdap"] = "unclear"
        page = chk.homepage(d) if info.get("rdap") == "registered" else {}
        row = {"domain": d, "rdap": info.get("rdap"), "created": (info.get("created") or "")[:10],
               "expires": (info.get("expires") or "")[:10], "registrar": info.get("registrar") or "",
               "reachable": page.get("reachable", False), "title": (page.get("title") or "")[:140]}
        rows.append(row)
        what = []
        if row["rdap"] == "not-registered":
            what.append("free again")
        elif row["created"] and row["created"] != c["reregistered_on"]:
            what.append(f"registered again on {row['created']}")
        if row["title"] and row["title"] != (c["now"].get("title") or "")[:140]:
            what.append("its page changed")
        if what:
            changes.append({"domain": d, "kind_at_measurement": c.get("kind"), "changes": what})
        log(f"{d}: {row['rdap']}{' · ' + '; '.join(what) if what else ''}")
        time.sleep(0.3)
    hist = out / "public" / "history"
    hist.mkdir(parents=True, exist_ok=True)
    path = hist / f"{today.isoformat()}.json"
    path.write_text(json.dumps({"rechecked_on": today.isoformat(), "measured_on": snap["measured_on"],
                                "domains": len(rows), "changes": changes, "rows": rows}, ensure_ascii=False, indent=1),
                    encoding="utf-8")
    log(f"{len(changes)} of {len(rows)} changed since {snap['measured_on']}; wrote {path}")
    return 0
