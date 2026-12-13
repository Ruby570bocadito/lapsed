# Lapsed: method, validation and limits

This document says exactly what Lapsed measures, how, how it was checked, and what it cannot see. Every number comes
from one saved run: [`data/public/snapshot.json`](data/public/snapshot.json) (generated 2026-12-12 21:31 UTC) and the
one-by-one checks in [`data/public/verified.json`](data/public/verified.json). Anything not in those files is not claimed.

## The question

Of the outside domains that archived usaid.gov pages linked to, how many have **lapsed** since USAID linked them, and
what do the ones registered again serve today?

## Definitions

| Term | Meaning in this project |
|---|---|
| Outside domain | The registrable domain (ICANN section of the [Public Suffix List](https://publicsuffix.org/), private section excluded) of a link on an archived usaid.gov page, excluding the Tranco top 100,000 and the official TLDs .gov, .mil, .edu, .int |
| Linked since | The earliest Common Crawl capture, among the crawls read, of a usaid.gov page linking the domain |
| Registered again | The registry's RDAP `registration` event is later than "linked since". A registration date only changes when the old registration ends (the domain is deleted) and the name is registered anew, so this means the old registration lapsed. It does **not** say who holds the name now |
| Free | The registry answers that the domain is not registered (RDAP 404, or WHOIS "not found" for .org) |
| Lapsed | Registered again or free |
| Checkable | The registry answered (RDAP, or WHOIS port 43 for .org, whose RDAP service throttles bulk queries) |
| Renewal due | Still registered to someone, with an expiration date within 60 days of the measurement (or already in the grace period) |
| Individual check | Each domain was opened on 12 December 2026 (homepage followed through every redirect with a browser user agent, DNS records, the registrar of record, and an archived copy from before the link) and a note says what it serves. The checks were done by an AI assistant (Claude) working for the author; every note is public in `verified.json` and the evidence can be re-collected by anyone |

## Pipeline

```
Common Crawl CDX index (9 crawls, CC-MAIN-2024-10 … CC-MAIN-2025-05)
  → WARC byte ranges of 4,419 usaid.gov pages selected (4,364 read)
  → every outbound link → registrable domain (PSL, ICANN section)
  → filter: Tranco top 100k; .gov .mil .edu .int        → 921 candidate domains
  → RDAP at each registry, found through the IANA bootstrap; one paced queue per registry;
    WHOIS port 43 for .org                               → 820 checkable, 101 not
  → status: registered / registered again / free / renewal due
  → today's homepage (one request, labels) + MX records (DNS over HTTPS)
  → individual check of every domain registered again    → verified.json
  → public snapshot (counts, domains already taken) | private watchlist (free and renewal due)
```

Run it: `python -m lapsed scan`, then `python -m lapsed verify` to merge the one-by-one checks. Python 3.10+, standard library
only, no keys. Tests: `python -m unittest discover -s tests`.

## Results (12 December 2026)

| | |
|---|---|
| Archived usaid.gov pages read | 4,364 of 4,419 selected |
| Outside domains linked | 921 |
| Checkable | 820 (101 country domains have no public RDAP service) |
| Lapsed | 50 = 34 registered again + 16 free: **6.1 %**, 95 % Wilson interval 4.7–7.9 % (about 1 in 16) |
| Renewal due within 60 days | 84 |

**When:** 32 of the 34 were registered again after usaid.gov went offline (1 February 2025); the other two in
November 2024 and January 2025. Timing alone says little: the window runs from each link date to December 2026, so most
new registrations would fall after the shutdown anyway, and the control below finds no significant difference. **The 84 renewal-due domains** are 81 that expire within 60 days and 3 already past their
expiry date; that is about the normal share for a 60-day window (registrations run for a year or more), so the 84 are
the next ones to watch, not evidence of extra risk.

**Sensitivity to the 101 that could not be checked:** if none of them had lapsed, the share of all 921 would be 5.4 %;
if all had, 16.4 %. The 6.1 % is the share of the checkable ones.

## A control: worldbank.org

The same pipeline, the same nine Common Crawl crawls, the same filters and the same checking day, run on
`--site worldbank.org` (an aid organisation that kept operating):

| | pages read | outside domains | checkable | lapsed | registered again | free |
|---|---|---|---|---|---|---|
| usaid.gov | 4,364 | 921 | 820 | **50 (6.1 %, CI 4.7–7.9)** | 34 | 16 |
| worldbank.org | 4,332 | 622 | 498 | **25 (5.0 %, CI 3.4–7.3)** | 14 | 11 |

Ratio 1.21×; Fisher's exact test, two-sided, p = 0.463: **no significant difference**. Read
honestly: outside links decay on any large aid site at a similar rate, and this measurement does not show the
shutdown speeding it up (many cut programs' domains may still be paid up; a re-run later could tell). What the control
does not change: at USAID no one is left to edit a page or fix a link, while the World Bank can (many of these domains
belong to partners that still exist, so renewing them is theirs to do). The
worldbank.org domains were not checked one by one; only the counts are published
([`comparison.json`](data/public/comparison.json)); anyone can repeat it with `python -m lapsed scan --site worldbank.org`.

## Validation

1. **Every domain registered again was checked one by one (34 of 34, not a sample).** Found: 9 serve gambling; 6 serve
   spam, piracy or unrelated redirects; 4 show a copy of the old site, holder unknown (one with a link to a betting
   site woven into the copied text); 13 are for sale, parked or show no working website; 2 look like the original group
   again (internetca.info, womeninenergy.or.tz). Those two are why the public wording is "registered again", never
   "changed hands".
2. **The earlier registration is confirmed by the archive for 33 of 34:** the Internet Archive holds a working page of
   the old site from before the new registration date. The exception, internetca.info, is one of the original groups.
3. **The free domains were real sites, not typos:** 15 of 16 have a working homepage in the archive from before the link
   date.
4. **The automatic labels against the individual check:** the automatic "gambling" label was right for 8 of the 9 gambling
   sites; it missed one that reaches a lottery only after several redirects (stoppingassuccess.org), and it marked one
   game top-up shop as gambling (jordankmportal.com). Pages with no automatic label held 4 copies of the old site, 2
   original groups and 4 spam sites: the individual check is what makes the breakdown publishable.
5. **A second review agreed on 33 of 34.** A separate Claude session was given only the evidence
   ([`data/public/review_evidence.json`](data/public/review_evidence.json)) and the category definitions, without the
   first labels ([`second_review.json`](data/public/second_review.json)). The one disagreement was right: atiprogram.com,
   first read as the original program's site, carries a link to the 1xbet betting site woven into its copied text. It is
   now counted as a copy. Both reviews are AI-assisted; the evidence is public so a person can repeat them.
6. **Corrections found during the checks are kept in the history:** a "travel blog" that turned out to be a lottery
   behind redirects, and a "no website" that redirects to an unrelated Russian site (see the repository's commits).

**One example, two links.** usaid.gov's HIV page linked advancingpartners.org twice: as the "Family Planning/HIV
Integration Quality Assurance Tool" and as "Family Planning/HIV Integration: Important Contributions to the Global HIV
Goals". The snapshot shows one of them; the page and the video use the first.

**What counts as an outside domain.** Any registrable domain linked from usaid.gov outside the official TLDs and the
Tranco top 100,000: program sites, partner organisations, tools, other agencies (the World Bank's ASTAE program, an
Indian state agency, Mastercard's Start Path), and organisations renamed years ago. Not only domains USAID's programs
owned.

## Re-checks

`python -m lapsed recheck` looks again at the 34 published domains (registry, DNS, homepage) and writes
`data/public/history/<date>.json` with what changed since the measurement: a new registration, a domain free again, a
changed page. First re-check, 13 December 2026: 0 of 34 changed. The workflow `.github/workflows/recheck.yml` runs it from
GitHub; its weekly schedule is written but switched off until the repository owner decides. The private watchlist is
never re-checked from GitHub, so it stays private.

## What this method cannot see

- **It is a floor.** "Linked since" is the first crawl read that shows the link (February 2024 at the earliest). A
  domain caught before that date has a registration date earlier than "linked since" and is not counted.
- **A domain sold without lapsing keeps its old registration date** (a transfer is not a new registration), so it is
  invisible here.
- **Pages Common Crawl never archived,** and links that sat only in PDFs or printed material.
- **Who holds a domain.** Registrant data is redacted in RDAP; the individual check says what a domain serves and which
  registrar caught it, not who paid.
- **Traffic and email.** It sees that 7 of the domains registered again (not counting the original groups) accept email
  (MX records), not what mail arrives or who clicks the links.
- **Time.** Sites change; each label is what was seen on 12 December 2026.

## Ethics and disclosure

- Passive only: public archives, DNS over HTTPS, each registry's RDAP record, and one normal request to each public
  homepage. Nothing was registered, bought, logged into or scanned.
- **Free domains and domains with a renewal due are never published.** They stay in a private, git-ignored watchlist
  with alert drafts for whoever can still renew them. Anyone could find them with the same public data; keeping the
  list private is a policy, not a lock.
- Alert drafts and abuse-report drafts (to the registrar of each domain already taken over) are written but **not sent**:
  sending is a human decision, with the evidence attached.
- Screenshots of gambling sites are cropped to text; uncropped captures are not in the repository.
- Registrars must send renewal reminders about a month and a week before expiry
  ([ICANN Expired Registration Recovery Policy](https://www.icann.org/resources/pages/errp-2013-02-28-en)); they go to
  the holder's email, which for a closed program often has no one reading it. That gap is what Lapsed's private alerts
  are for.
- No holder or organisation was contacted before publication. Domains already serving content are public facts; the
  two that look like their original groups are named only to show they are not abuse, and the copies say the holder is
  unknown. Anyone named can ask for a review or for removal.
- Dual use: the live check shows only what any public RDAP lookup shows, and the advice to register a free domain is
  addressed to whoever owned it. The list of free domains is never published, because it would serve exactly those who
  catch expiring domains.
- Corrections and requests for review: [open an issue](https://github.com/Ruby570bocadito/lapsed/issues). Each
  correction goes into `verified.json` with a note.

## Corrections log

Every correction stays in the repository's history; the ones that changed what the public page says:

| When | What changed | Why |
|---|---|---|
| 12 Dec 2026 | stoppingassuccess.org: from "redirects to a travel blog" to "lottery" | Following every redirect with a browser user agent ended on an Indonesian lottery site |
| 12 Dec 2026 | "34 domains changed hands" became "34 were registered again" | A new registration date does not say who holds a name; testers rightly called it an overclaim |
| 13 Dec 2026 | "Checked by hand" became "checked one by one" | The checks were done by an AI assistant, not by a person |
| 13 Dec 2026 | atiprogram.com: from "original group" to "copy, with a betting link" | A second, independent review spotted a 1xbet link woven into the copied text |
| 13 Dec 2026 | The live check no longer calls domains free when their registry has no RDAP | rdap.org answers 404 for those TLDs too; DNS must now agree before "free" |
| 13 Dec 2026 | "Domains its programs used" became "outside domains its pages linked to" | The measurement covers every outside domain usaid.gov linked, not only USAID's own |
| 13 Dec 2026 | "Email still arrives" became "can still arrive" (mail servers) | MX records show mail is accepted, not that it arrives |

## Sources for the context

- USAID's closure on 1 July 2025: [NPR, 1 July 2025](https://www.npr.org/2025/07/01/nx-s1-5451372/usaid-officially-shuts-down-and-merges-remaining-operations-with-state-department).
- Gambling sites buying expired domains: [Backlinking.com audit, reported by Casino.org](https://www.casino.org/news/report-offshore-gambling-sites-spent-millions-expired-domains/);
  [Infoblox, reported by The Hacker News](https://thehackernews.com/2026/08/hackers-spend-nearly-7-million-on.html).
- Google's "expired domain abuse" policy: [Google Search spam policies](https://developers.google.com/search/docs/essentials/spam-policies#expired-domains).
- Old domains still receiving email and logins: [Truffle Security's finding, TechCrunch, January 2025](https://techcrunch.com/2025/01/19/employees-of-failed-startups-are-at-special-risk-of-stolen-personal-data-through-old-google-logins).
