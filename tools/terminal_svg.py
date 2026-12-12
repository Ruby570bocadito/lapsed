"""Write docs/terminal.svg: an animated terminal (text only) summarising one run, with every number taken from
data/public/snapshot.json, so the README's animation can never disagree with the data."""
import json
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
s = json.loads((ROOT / "data/public/snapshot.json").read_text(encoding="utf-8"))
t, sh, k = s["totals"], s["lapsed_share"], s["hand_check"]["by_kind"]
sr = s.get("second_review", {})
again = t.get("registered_again", t.get("reregistered_by_someone_else"))
f = lambda n: f"{n:,}"  # noqa: E731

lines = [  # (text, kind): cmd lines are typed, out lines appear, key lines are highlighted
    ("$ python -m lapsed scan --site usaid.gov", "cmd"),
    (f"  {f(t['aid_pages_read'])} archived usaid.gov pages read (Common Crawl, Feb 2024 to Jan 2025)", "out"),
    (f"  {f(t['candidate_domains'])} outside domains linked · {f(sh['n'])} answered by their registry", "out"),
    (f"  registered again after usaid.gov linked them ........ {again}", "out"),
    (f"  free to register (kept private) ...................... {t['free_to_register']}", "out"),
    (f"  lapsed: {sh['k']} of {f(sh['n'])} = {sh['pct']} %    95 % interval {sh['ci95_pct'][0]}–{sh['ci95_pct'][1]} %", "key"),
    ("$ python -m lapsed verify", "cmd"),
    (f"  checked one by one: {s['hand_check']['checked']} of {s['hand_check']['of']}", "out"),
    (f"  gambling {k.get('gambling', 0)} · spam {k.get('spam', 0)} · copies {k.get('copy', 0)} · "
     f"nothing or for sale {k.get('parked', 0) + k.get('no site', 0)} · original group {k.get('original', 0)}", "key"),
    (f"  second, independent review: agreed on {sr.get('agreed_with_first_labels', '?')} of {sr.get('of', '?')}, "
     f"the one disagreement corrected", "out"),
    ("$ open https://ruby570bocadito.github.io/lapsed/", "cmd"),
]

W, LH, X0, Y0 = 940, 24, 26, 78
H = Y0 + LH * len(lines) + 30
css, body, t_at = [], [], 0.4
for i, (text, kind) in enumerate(lines):
    y = Y0 + i * LH
    cls = {"cmd": "c", "out": "o", "key": "k"}[kind]
    if kind == "cmd":
        n = len(text); dur = max(0.6, n * 0.035)
        css.append(f".l{i}{{animation:type {dur:.2f}s steps({n}) {t_at:.2f}s both}}")
        t_at += dur + 0.35
    else:
        css.append(f".l{i}{{animation:show .35s ease-out {t_at:.2f}s both}}")
        t_at += 0.32
    body.append(f'<text class="{cls} l{i}" x="{X0}" y="{y}">{escape(text)}</text>')
cursor_y = Y0 + (len(lines) - 1) * LH
cursor_x = X0 + len(lines[-1][0]) * 8.43 + 4
svg = f"""<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" role="img" aria-label="An animated terminal summarising one Lapsed run: {escape(lines[5][0].strip())}; {escape(lines[8][0].strip())}">
<style>
text{{font:14px Consolas,'SF Mono',Menlo,'DejaVu Sans Mono',monospace;white-space:pre}}
.c{{fill:#f9a3c0}} .o{{fill:#f6d6e2}} .k{{fill:#ffcf5a}} .bar{{fill:#b9879c;font-size:12px}}
@keyframes type{{from{{clip-path:inset(0 100% 0 0)}}to{{clip-path:inset(0 0 0 0)}}}}
@keyframes show{{from{{opacity:0;transform:translateY(4px)}}to{{opacity:1;transform:none}}}}
@keyframes blink{{50%{{opacity:0}}}}
.cur{{fill:#f9a3c0;animation:blink 1s steps(1) {t_at:.2f}s infinite;opacity:0}}
.cur{{animation:blink 1s steps(1) infinite, show .1s {t_at:.2f}s both}}
{''.join(css)}
@media (prefers-reduced-motion:reduce){{text,.cur{{animation:none!important;clip-path:none!important;opacity:1!important}}}}
</style>
<rect width="{W}" height="{H}" rx="10" fill="#1a2039"/>
<rect width="{W}" height="36" rx="10" fill="#283052"/><rect y="26" width="{W}" height="10" fill="#283052"/>
<text class="bar" x="{X0}" y="23">lapsed · one run, summarised from data/public/snapshot.json ({escape(s['measured_on'])})</text>
{chr(10).join(body)}
<rect class="cur" x="{cursor_x:.0f}" y="{cursor_y - 13}" width="8" height="16"/>
</svg>
"""
(ROOT / "docs").mkdir(exist_ok=True)
(ROOT / "docs/terminal.svg").write_text(svg, encoding="utf-8")
print(f"docs/terminal.svg written ({len(lines)} lines, {t_at:.1f} s)")
