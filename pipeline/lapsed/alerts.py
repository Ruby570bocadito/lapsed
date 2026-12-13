"""Private alert drafts. Nothing here is sent automatically and nothing is published.

- free domains            -> a note for whoever can still act: the former partner, the registry, a CERT
- renewal due in 60 days  -> a heads-up to renew or redirect before it drops
- taken over and serving gambling or scams -> an abuse report for the registrar's abuse contact (from RDAP)
"""

from __future__ import annotations

import json
from pathlib import Path

HEADER = "DRAFT — not sent. Review, then send by hand.\n\n"


def _contexts(item: dict) -> str:
    lines = []
    for c in item.get("contexts", [])[:3]:
        lines.append(f"- usaid.gov page: https://web.archive.org/web/{c['ts']}/{c['page']}\n"
                     f"  link text: \"{c['anchor']}\"\n  link: {c['href']}")
    return "\n".join(lines)


def build(out: Path) -> list[Path]:
    watch = json.loads((out / "private" / "watchlist.json").read_text(encoding="utf-8"))
    public = json.loads((out / "public" / "snapshot.json").read_text(encoding="utf-8"))
    folder = out / "private" / "alerts"
    folder.mkdir(parents=True, exist_ok=True)
    written = []
    for item in watch.get("free", []):
        p = folder / f"free-{item['domain']}.md"
        p.write_text(HEADER + f"Subject: {item['domain']} is unregistered and still linked from archived U.S. aid pages\n\n"
                     f"The domain {item['domain']} is not registered today (RDAP, {watch['measured_on']}). Archived "
                     f"usaid.gov pages still link to it, so whoever registers it next inherits that trust:\n\n"
                     f"{_contexts(item)}\n\nSuggested action: re-register or hold it, and redirect it to an archived "
                     f"copy. Measured passively by Lapsed (https://github.com/Ruby570bocadito/lapsed); this domain is "
                     f"not published.\n", encoding="utf-8")
        written.append(p)
    for item in watch.get("renewal_due", []):
        p = folder / f"renewal-{item['domain']}.md"
        p.write_text(HEADER + f"Subject: {item['domain']} reaches its renewal date on {str(item.get('expires'))[:10]}\n\n"
                     f"The domain {item['domain']} (registrar: {item.get('registrar') or 'unknown'}) is linked from "
                     f"archived usaid.gov pages and reaches its renewal date on {str(item.get('expires'))[:10]}. If the "
                     f"program behind it has closed, nobody may renew it:\n\n{_contexts(item)}\n\nSuggested action: "
                     f"renew it or redirect it to an archived copy before it drops.\n", encoding="utf-8")
        written.append(p)
    for case in public.get("cases", []):
        # after the individual check, report what it found; before it, fall back to the keyword labels
        kind = case.get("kind")
        if kind is not None and not (kind == "gambling" or (kind == "spam" and "piracy" in (case.get("label") or "").lower())):
            continue  # unrelated blogs, shops and copies are not abuse: no report
        if kind is None and not set(case["now"].get("labels") or []) & {"gambling", "pharma", "loans/crypto", "adult"}:
            continue
        what = (case.get("label") or "").lower() or ", ".join(case["now"]["labels"])
        p = folder / f"abuse-{case['domain']}.md"
        p.write_text(HEADER + f"To: the abuse contact of {case.get('registrar') or 'the registrar'}"
                     f"{' (' + case['abuse_email'] + ')' if case.get('abuse_email') else ''}\n"
                     f"Subject: {case['domain']}: expired aid-program domain re-registered, now {what}\n\n"
                     f"{case['domain']} was linked from usaid.gov as \"{case['anchor']}\" "
                     f"({case['aid_page_archived']}). It was registered again on {case['reregistered_on']} and now "
                     f"serves: {case['now'].get('title') or 'see attached capture'} "
                     f"(final host: {case['now'].get('final_host')}).\n\nLinks to it survive in archived pages and documents of a "
                     f"closed aid program. Please review it under your abuse policy.\n", encoding="utf-8")
        written.append(p)
    return written
