"""Fill README.md from tools/readme.template.md and data/public/snapshot.json, so every number has one source."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
snap = json.loads((ROOT / "data/public/snapshot.json").read_text(encoding="utf-8"))
tpl = (ROOT / "tools/readme.template.md").read_text(encoding="utf-8")
t, share = snap["totals"], snap["lapsed_share"]
MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October",
          "November", "December"]


def long_date(iso: str) -> str:
    y, m, d = iso[:10].split("-")
    return f"{int(d)} {MONTHS[int(m) - 1]} {y}"


rows = ["| Domain | Linked from usaid.gov as | Registered again | What it serves now |", "|---|---|---|---|"]
for c in snap["cases"]:
    if not c.get("verified"):
        continue
    esc = lambda x: x.replace("|", "\\|").replace("\n", " ").strip()
    if c["now"]["labels"]:
        now = f"{c['now']['labels'][0]}: {esc(c['now']['title'])[:58]}"
    else:
        now = "no page" + ("; still receives email" if c.get("receives_mail") else "")
    rows.append(f"| `{c['domain']}` | [{esc(c['anchor'] or 'link')}]({c['aid_page_archived']}) | {c['reregistered_on']} | {now} |")
others = [c["domain"] for c in snap["cases"] if not c.get("verified")]
cases = "\n".join(rows) + (f"\n\nAlso registered again, not yet checked by hand: {', '.join('`'+d+'`' for d in others)}."
                           if others else "")
failed = t["aid_pages_considered"] - t["aid_pages_read"]
values = {
    "{{VIDEO}}": "coming soon",
    "{{MEASURED_ON}}": long_date(snap["measured_on"]),
    "{{PAGES}}": f"{t['aid_pages_read']:,}",
    "{{DOMAINS}}": f"{t['candidate_domains']:,}",
    "{{CHECKABLE}}": f"{t['checkable_domains']:,}",
    "{{REREG}}": str(t["reregistered_by_someone_else"]),
    "{{FREE}}": str(t["free_to_register"]),
    "{{PCT}}": str(share["pct"]),
    "{{CI_LO}}": str(share["ci95_pct"][0]),
    "{{CI_HI}}": str(share["ci95_pct"][1]),
    "{{RENEWAL}}": str(t["renewal_due_60_days"]),
    "{{UNKNOWN}}": str(t["no_rdap_or_error"]),
    "{{GENERATED}}": snap["generated_at"],
    "{{FAILED_NOTE}}": (f"{failed} of {t['aid_pages_considered']:,} selected pages could not be fetched in this run."
                        if failed > 0 else "every selected page was fetched."),
    "{{CASES_TABLE}}": cases,
}
for k, v in values.items():
    tpl = tpl.replace(k, v)
(ROOT / "README.md").write_text(tpl, encoding="utf-8")
print("README.md written")
