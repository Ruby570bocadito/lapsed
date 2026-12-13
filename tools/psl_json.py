"""Write web/data/psl.json: the ICANN section of the Public Suffix List (the same section the pipeline uses), so the
live check finds the registrable domain of any address exactly as the measurement does."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
text = (ROOT / "pipeline/cache/public_suffix_list.dat").read_text(encoding="utf-8")
rules, wild, excp = [], [], []
for line in text.splitlines():
    line = line.strip()
    if line.startswith("// ===BEGIN PRIVATE DOMAINS==="):
        break
    if not line or line.startswith("//"):
        continue
    rule = line.split()[0].lower()
    rule = rule.encode("idna").decode("ascii") if not rule.isascii() and not rule.startswith(("*", "!")) else rule
    if rule.startswith("!"):
        excp.append(rule[1:])
    elif rule.startswith("*."):
        wild.append(rule[2:])
    else:
        rules.append(rule)
out = {"source": "Public Suffix List, ICANN section", "rules": rules, "wildcards": wild, "exceptions": excp}
(ROOT / "web/data/psl.json").write_text(json.dumps(out, separators=(",", ":")), encoding="utf-8")
print(f"web/data/psl.json: {len(rules)} rules, {len(wild)} wildcards, {len(excp)} exceptions, "
      f"{(ROOT / 'web/data/psl.json').stat().st_size // 1024} KB")
