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


esc = lambda x: x.replace("|", "\\|").replace("\n", " ").strip()  # noqa: E731
loud = [c for c in snap["cases"] if c.get("kind") in ("gambling", "spam", "copy")]
rows = ["| Domain | Linked from usaid.gov as | Registered again | What it serves now (checked one by one) |", "|---|---|---|---|"]
for c in loud:
    now = c["label"] + ("; receives email" if c.get("receives_mail") else "")
    rows.append(f"| `{c['domain']}` | [{esc(c['anchor'] or 'link')}]({c['aid_page_archived']}) | {c['reregistered_on']} | {now} |")


def sentence(kinds):
    items = [c for c in snap["cases"] if c.get("kind") in kinds]
    notes = lambda c: [n for n in (c["label"].lower() if c["kind"] == "parked" else "",  # noqa: E731
                                   "receives email" if c.get("receives_mail") else "") if n]
    return len(items), ", ".join(f"`{c['domain']}`" + (f" ({', '.join(notes(c))})" if notes(c) else "") for c in items)


nq, quiet = sentence(("parked", "no site"))
no, original = sentence(("original",))
unchecked = [c["domain"] for c in snap["cases"] if not c.get("kind")]
cases = ("\n".join(rows) + f"\n\n**For sale, parked or no website ({nq}):** {quiet}.\n\n"
         f"**The original group again ({no}):** {original}."
         + (f"\n\nNot checked yet: {', '.join(unchecked)}." if unchecked else "")
         + "\n\nEach note, with what was seen and when, is in [`data/public/verified.json`](data/public/verified.json).")
h = snap.get("hand_check", {"checked": 0, "of": len(snap["cases"]), "by_kind": {}})
k = h["by_kind"]
failed = t["aid_pages_considered"] - t["aid_pages_read"]
values = {
    "{{VIDEO}}": "[youtu.be/Ad6YvAR3mbo](https://youtu.be/Ad6YvAR3mbo)",
    "{{MEASURED_ON}}": long_date(snap["measured_on"]),
    "{{PAGES}}": f"{t['aid_pages_read']:,}",
    "{{DOMAINS}}": f"{t['candidate_domains']:,}",
    "{{CHECKABLE}}": f"{t['checkable_domains']:,}",
    "{{REREG}}": str(t.get("registered_again", t.get("reregistered_by_someone_else"))),
    "{{CHECKED}}": str(h["checked"]),
    "{{BAD}}": str(k.get("gambling", 0) + k.get("spam", 0)),
    "{{GAMBLING}}": str(k.get("gambling", 0)),
    "{{COPY}}": str(k.get("copy", 0)),
    "{{QUIET}}": str(k.get("parked", 0) + k.get("no site", 0)),
    "{{ORIGINAL}}": str(k.get("original", 0)),
    "{{LAPSED_K}}": str(share["k"]),
    "{{MAIL}}": str(sum(1 for c in snap["cases"] if c.get("receives_mail") and c.get("kind") != "original")),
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
