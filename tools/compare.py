"""Compare the lapsed share of two measurements made with the same method (e.g. usaid.gov against a comparator site
whose programs were not cut). Prints the two shares with Wilson intervals, the difference, Fisher's exact test, and
writes data/public/comparison.json with aggregates only (no domain names).

Usage: python tools/compare.py <snapshot A> <snapshot B> [out.json]"""
import json
import math
import sys
from pathlib import Path


def wilson(k, n, z=1.959964):
    if n == 0:
        return (0.0, 0.0)
    p = k / n
    d = 1 + z * z / n
    c = p + z * z / (2 * n)
    r = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))
    return ((c - r) / d, (c + r) / d)


def fisher_two_sided(a, b, c, d):
    """Fisher's exact test for the 2x2 table [[a, b], [c, d]] (two-sided, sum of tables no more likely than observed)."""
    n1, n2, k = a + b, c + d, a + c
    total = math.comb(n1 + n2, k)
    def pmf(x):
        return math.comb(n1, x) * math.comb(n2, k - x) / total
    observed = pmf(a)
    lo, hi = max(0, k - n2), min(k, n1)
    return min(1.0, sum(pmf(x) for x in range(lo, hi + 1) if pmf(x) <= observed * (1 + 1e-9)))


def load(path):
    s = json.loads(Path(path).read_text(encoding="utf-8"))
    sh, t = s["lapsed_share"], s["totals"]
    again = t.get("registered_again", t.get("reregistered_by_someone_else"))
    return {"site": s["site"], "measured_on": s["measured_on"], "pages_read": t["aid_pages_read"],
            "candidate_domains": t["candidate_domains"], "checkable": sh["n"], "lapsed": sh["k"],
            "registered_again": again, "free": t["free_to_register"], "pct": sh["pct"]}


A, B = load(sys.argv[1]), load(sys.argv[2])
for x in (A, B):
    lo, hi = wilson(x["lapsed"], x["checkable"])
    x["ci95_pct"] = [round(100 * lo, 1), round(100 * hi, 1)]
p = fisher_two_sided(A["lapsed"], A["checkable"] - A["lapsed"], B["lapsed"], B["checkable"] - B["lapsed"])
ratio = (A["lapsed"] / A["checkable"]) / (B["lapsed"] / B["checkable"]) if B["lapsed"] else float("inf")
out = {"method": "Same pipeline, same Common Crawl crawls (Feb 2024 to Jan 2025), same filters, checked within a day "
                  "of each other. Lapsed = registered again after the first archived link, or free.",
       "a": A, "b": B, "ratio": round(ratio, 2), "fisher_p_two_sided": float(f"{p:.3g}")}
for x in (A, B):
    print(f"{x['site']:<16} lapsed {x['lapsed']:>4} of {x['checkable']:>4} = {100 * x['lapsed'] / x['checkable']:.1f} %"
          f"  (95 % CI {x['ci95_pct'][0]}–{x['ci95_pct'][1]} %)  registered again {x['registered_again']}, free {x['free']}"
          f"  pages {x['pages_read']}, domains {x['candidate_domains']}")
print(f"ratio {out['ratio']}x, Fisher exact two-sided p = {out['fisher_p_two_sided']}")
if len(sys.argv) > 3:
    Path(sys.argv[3]).write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print("wrote", sys.argv[3])
