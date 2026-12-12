"""Public snapshot (aggregates + domains already taken over) and private watchlist (never published)."""

from __future__ import annotations

import collections
import datetime as dt
import json
import urllib.parse
from pathlib import Path

from .classify import wilson


def wayback(url: str, ts: str) -> str:
    return f"https://web.archive.org/web/{ts}/{url}"


# What a hand check found on a domain registered again, most serious first.
KINDS = ("gambling", "spam", "copy", "parked", "no site", "original")


def apply_verified(public: dict, verified: dict) -> dict:
    """Merge the hand checks (data/public/verified.json) into a snapshot: note, kind and label per domain,
    cases ordered by kind, and a count of what the checks found. A registration date only says a domain was
    registered again; who holds it and what it serves is what the hand check adds."""
    t = public["totals"]
    if "reregistered_by_someone_else" in t:  # older snapshots used a name that claimed more than the data shows
        t["registered_again"] = t.pop("reregistered_by_someone_else")
    if "now_serving" in public:  # keyword labels from the homepage, before any check: kept, but named for what they are
        public["automatic_labels_before_check"] = public.pop("now_serving")
    for c in public["cases"]:
        v = verified.get(c["domain"], {})
        c["verified"], c["kind"], c["label"] = v.get("note"), v.get("kind"), v.get("label")
    rank = {k: i for i, k in enumerate(KINDS)}
    public["cases"].sort(key=lambda c: (rank.get(c["kind"], len(KINDS)), not c["health"], c["domain"]))
    checked = [c for c in public["cases"] if c["verified"]]
    public["hand_check"] = {"checked": len(checked), "of": len(public["cases"]),
                            "by_kind": {k: sum(c["kind"] == k for c in checked) for k in KINDS}}
    return public


def build(site: str, crawls: list[str], pages_considered: int, pages_with_result: int, hosts: int,
          rows: list[dict], verified: dict, today: dt.date) -> tuple[dict, dict]:
    counts = collections.Counter(r["status"] for r in rows)
    checkable = sum(counts[s] for s in ("registered", "reregistered", "free", "expiring"))
    lapsed = counts["reregistered"] + counts["free"]
    lo, hi = wilson(lapsed, checkable)
    rereg = [r for r in rows if r["status"] == "reregistered"]
    content = collections.Counter(label for r in rereg for label in (r.get("now", {}).get("labels") or []))
    health = collections.Counter(r["status"] for r in rows if r["health"] and r["status"] != "registered")

    cases = []
    for r in sorted(rereg, key=lambda r: (not verified.get(r["domain"]), not r["health"], r["domain"])):
        ctx = r["contexts"][0]
        now = r.get("now", {})
        cases.append({
            "domain": r["domain"],
            "health": r["health"],
            "anchor": ctx["anchor"],
            "aid_page": ctx["page"],
            "aid_page_archived": wayback(ctx["page"], ctx["ts"]),
            "before_archived": wayback(ctx["href"], ctx["ts"]),
            "linked_since": r["linked_since"],
            "reregistered_on": (r.get("created") or "")[:10],
            "registrar": r.get("registrar", ""),
            "abuse_email": r.get("abuse_email", ""),
            "now": {
                "reachable": now.get("reachable", False),
                "final_host": urllib.parse.urlparse(now.get("final_url") or "").hostname,
                "title": now.get("title", ""),
                "labels": now.get("labels", []),
            },
            "receives_mail": bool(r.get("mx")),
            "verified": verified.get(r["domain"], {}).get("note"),
        })

    public = {
        "generated_at": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"),
        "measured_on": today.isoformat(),
        "site": site,
        "crawls": crawls,
        "totals": {
            "aid_pages_considered": pages_considered,
            "aid_pages_read": pages_with_result,
            "linked_hosts": hosts,
            "candidate_domains": len(rows),
            "checkable_domains": checkable,
            "still_registered": counts["registered"] + counts["expiring"],
            "registered_again": counts["reregistered"],
            "free_to_register": counts["free"],
            "renewal_due_60_days": counts["expiring"],
            "no_rdap_or_error": counts["unknown"],
        },
        "lapsed_share": {"k": lapsed, "n": checkable, "pct": round(100 * lapsed / checkable, 1) if checkable else 0,
                         "ci95_pct": [round(100 * lo, 1), round(100 * hi, 1)]},
        "now_serving": dict(content),
        "health_related": dict(health),
        "cases": cases,
        "not_published": "Domains that are free to register or close to their renewal date are kept private and only "
                         "used for private alerts.",
    }
    private = {
        "measured_on": today.isoformat(),
        "free": [{k: r.get(k) for k in ("domain", "health", "linked_since", "mx")} | {"contexts": r["contexts"][:3]}
                 for r in rows if r["status"] == "free"],
        "renewal_due": [{k: r.get(k) for k in ("domain", "health", "expires", "registrar")}
                        | {"contexts": r["contexts"][:3]} for r in rows if r["status"] == "expiring"],
    }
    return apply_verified(public, verified), private


def write(public: dict, private: dict, out: Path) -> None:
    (out / "public").mkdir(parents=True, exist_ok=True)
    (out / "private").mkdir(parents=True, exist_ok=True)
    (out / "public" / "snapshot.json").write_text(json.dumps(public, ensure_ascii=False, indent=1), encoding="utf-8")
    (out / "private" / "watchlist.json").write_text(json.dumps(private, ensure_ascii=False, indent=1),
                                                     encoding="utf-8")
