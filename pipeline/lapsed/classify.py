"""Labels: what happened to a domain since an aid page linked it, what it serves now, and whether it is health-related."""

from __future__ import annotations

import datetime as dt
import math
import re

# What a re-registered domain serves today (checked on the title + first part of the page).
CONTENT = {
    "gambling": r"\bslot|casino|gacor|togel|\btoto\b|judi|maxwin|\bbet(ting)?\b|poker|baccarat|sportsbook|"
                r"\bpg\b|博彩|娱乐|棋牌|彩票|胜天|oasis|top ?up diamond|bukmeker|bookmaker|pin.?up|crypto casino",
    "adult": r"\bporn|\bsex\b|xxx|escort|onlyfans",
    "pharma": r"viagra|cialis|pharmacy without prescription|online pharmacy",
    "piracy": r"free download pc games|cracked games|torrent|ocean of games",
    "loans/crypto": r"pinjaman|payday loan|\bcrypto\b|bitcoin|forex",
    "for sale/parked": r"domain (is )?for sale|buy this domain|this domain may be for sale|parked|sedo|dan\.com|"
                       r"afternic|hugedomains|godaddy auctions",
}
HEALTH = re.compile(
    r"health|hiv|aids\b|malaria|tuberculosis|\btb\b|nutrition|maternal|newborn|child survival|family planning|"
    r"reproductive|vaccin|immuniz|pepfar|ebola|polio|covid|clinic|hospital|medic|pharma|supply chain|birth",
    re.I)


def content_labels(title: str, sample: str) -> list[str]:
    text = f"{title} {sample[:20000]}"
    return [label for label, rx in CONTENT.items() if re.search(rx, text, re.I)]


def is_health(domain: str, contexts: list[dict]) -> bool:
    return any(HEALTH.search(f"{c['page']} {c['anchor']} {domain}") for c in contexts)


def first_linked(contexts: list[dict]) -> dt.date:
    ts = min(c["ts"] for c in contexts)
    return dt.date(int(ts[:4]), int(ts[4:6]), int(ts[6:8]))


def status(info: dict, linked_since: dt.date, today: dt.date, horizon_days: int = 60) -> str:
    """free | reregistered | expiring | registered | unknown"""
    if info.get("rdap") == "not-registered":
        return "free"
    if info.get("rdap") != "registered":
        return "unknown"
    created = (info.get("created") or "")[:10]
    if created and created > linked_since.isoformat():
        return "reregistered"
    expires = (info.get("expires") or "")[:10]
    if expires:
        try:
            if (dt.date.fromisoformat(expires) - today).days <= horizon_days:
                return "expiring"
        except ValueError:
            pass
    return "registered"


def wilson(k: int, n: int, z: float = 1.96) -> tuple[float, float]:
    """95 % Wilson score interval for a proportion k/n."""
    if n == 0:
        return 0.0, 0.0
    p = k / n
    denom = 1 + z * z / n
    centre = (p + z * z / (2 * n)) / denom
    half = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / denom
    return max(0.0, centre - half), min(1.0, centre + half)
