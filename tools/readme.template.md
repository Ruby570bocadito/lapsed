# Lapsed

**When aid ends, its trust goes up for sale.**

![An archived usaid.gov page linking to a USAID family planning and HIV tool (left) and the same domain today, an Indonesian lottery site (right)](web/img/readme-before-after.jpg)

*Left: usaid.gov's HIV page on 19 April 2024, linking to the "Family Planning/HIV Integration Quality Assurance Tool"
(highlight added). Right: the same domain on 12 December 2026, an Indonesian lottery site.*

**[Live site](https://ruby570bocadito.github.io/lapsed/)** · **[Public dataset](data/public/snapshot.json)** ·
**Demo video:** {{VIDEO}} · Built during [Blind Spot](https://www.blindspothack.io/), 12–13 December 2026.

## After the headlines

USAID's shutdown was one of the biggest headlines of 2025: on 10 March the U.S. cancelled about 5,200 of its 6,200
programs. After the headlines, many of the domains those programs used were left to expire. Whoever registers one
next inherits its trust: the links on official pages, the address printed on reports and posters, and the email
people still send. Gambling and spam sites are catching some of them.

**Lapsed measures this from public archives, and warns before more domains fall.**

## What we found (measured on {{MEASURED_ON}})

| | |
|---|---|
| Archived usaid.gov pages read | **{{PAGES}}** (Common Crawl, February 2024 to January 2025) |
| Outside domains they link to | **{{DOMAINS}}** (leaving out the 100,000 most visited sites and .gov, .mil, .edu, .int) |
| Checkable with the registry (RDAP) | {{CHECKABLE}} |
| **Registered again after usaid.gov linked them** | **{{REREG}}** (all {{CHECKED}} checked by hand, below) |
| **Free for anyone to register today** (kept private) | **{{FREE}}** |
| Lapsed share (registered again or free) | **{{PCT}} %**: {{LAPSED_K}} of {{CHECKABLE}} checkable domains, 95 % interval {{CI_LO}}–{{CI_HI}} % (Wilson) |
| Reach their renewal date within 60 days (kept private) | {{RENEWAL}} |

A new registration date only says that the old registration ended and the name was registered again. So every one
of the {{REREG}} was checked by hand on the measurement day: what it serves, which registrar caught it, and whether it
copies the old site. {{BAD}} now serve gambling, spam, piracy or unrelated redirects ({{GAMBLING}} of them gambling); {{COPY}} show a copy
of the old site; {{QUIET}} are for sale, parked or show nothing; {{ORIGINAL}} look like the original group again.

{{CASES_TABLE}}

The live check on the site, recorded on 12 December 2026: the browser asked the registry about `trueeswatini.com`
(linked by usaid.gov as a service that "provides STI education and scheduling") and got its new registration date;
Lapsed adds what the hand check found and the registrar's abuse address.

![The live check on the Lapsed site answering for trueeswatini.com: registered on 8 March 2026, now slots, report to the registrar's abuse address](web/img/live-check.jpg)

## Why it matters

- **People trust these links.** They sit on official pages and in PDFs. A link that promised the "Family
  Planning/HIV Integration Quality Assurance Tool" now leads to an Indonesian lottery.
- **The new owner inherits more than traffic.** Email still sent to the old addresses goes to them, and so can the
  logins of cloud accounts tied to that domain: in January 2025 Truffle Security bought a closed startup's domain and
  got into its former staff's Slack, Zoom and HR accounts this way
  ([TechCrunch](https://techcrunch.com/2025/01/19/employees-of-failed-startups-are-at-special-risk-of-stolen-personal-data-through-old-google-logins)).
- **Often nobody is left to act.** When a program is gone, there may be no one to renew its domain or to notice when
  someone else registers it.
- **It is happening now.** Domains renew every year; programs cut in early 2025 expire through 2025 to 2027. Infoblox
  counted about 65,000 expired domains registered again every day in the first half of 2026.

## How it works

Five steps, all passive (public archives, DNS, the registries' RDAP records and normal visits to public homepages):

1. **Read** archived usaid.gov pages from [Common Crawl](https://commoncrawl.org/) (CDX index + WARC byte ranges).
2. **Follow** every outbound link and keep the registrable domain (ICANN section of the Public Suffix List).
3. **Ask** each domain's registry through RDAP when it was registered. A registration date later than the first time
   usaid.gov linked the domain means the old registration ended and the name was registered again.
4. **Look** at today's homepage like any visitor and label what it serves; then **check by hand** every domain
   registered again (`python -m lapsed verify` merges the notes in `data/public/verified.json`).
5. **Warn**: free domains and domains close to renewal go into a private watchlist with alert drafts; abuse reports are
   drafted for the registrars of the domains already taken over. Nothing is sent automatically.

```
Common Crawl (CDX + WARC) ──► outbound links ──► registrable domain (PSL) ──► filter (Tranco top 100k, official TLDs)
                                                                                     │
                     RDAP (registry, via IANA bootstrap) + DNS-over-HTTPS + public homepage + MX
                                                                                     │
          public snapshot (aggregates + domains already taken)        private watchlist + alert drafts
                    │                                                         (never published)
            web page (GitHub Pages)
```

## Measured, not claimed

- Every number above comes from one run of `python -m lapsed scan`, saved as
  [`data/public/snapshot.json`](data/public/snapshot.json) ({{GENERATED}}).
- "Registered again" is a fact from the registry record, not a judgement: the old registration ended. It does not say
  who holds the name now; the hand check does, and three of the {{REREG}} look like the original group.
- The share is a sample with a 95 % Wilson interval, not a census of every USAID link.
- It is a floor: "linked since" is the first crawl that shows the link (February 2024 at the earliest), so a domain
  caught before that date is not counted.

## Limits we know about

- Only pages that Common Crawl archived; {{FAILED_NOTE}}
- {{UNKNOWN}} domains could not be checked: many country domains have no RDAP service.
- We see the homepage a domain serves today, not what visitors did, and not the email it receives.
- The live check on the web asks RDAP from your browser and needs the registry to allow it (most do).

## Who else is working on this

What we looked for: research, tools and trackers about expired government and aid domains, and any monitor of the
domains left by closed aid programs.

| Who | What they do | What is missing for this problem |
|---|---|---|
| [Backlinking.com audit](https://www.casino.org/news/report-offshore-gambling-sites-spent-millions-expired-domains/) (2026) | Counted 448+ government, charity and campaign domains sold at auction that became gambling sites | A one-off study of auctions; no aid programs, no warning before a domain drops |
| [Infoblox: Sable Squirrel](https://thehackernews.com/2026/08/hackers-spend-nearly-7-million-on.html) (2026) | Tracks an actor that bought 10,000+ expired domains for gambling and malware | Threat intelligence about the buyer, not protection for the original owner |
| [Google Search spam policy](https://developers.google.com/search/docs/essentials/spam-policies#expired-domains) | Demotes "expired domain abuse" in search results | Does not touch direct links, printed addresses or email |
| [End of Term Web Archive](https://eotarchive.org/), [Data Rescue Project](https://www.datarescueproject.org/) | Preserve the content of U.S. government sites | Preserve pages, not control of the domains those pages link to |
| [NetBeacon](https://netbeacon.org/) (DNS Abuse Institute) | A channel to report abusive domains | After the fact, one domain at a time |

We found no monitor of the domains left behind by closed aid programs, and nothing that warns before they drop.

## Ethics

- Nothing is registered, bought, logged into or scanned. Pages are read like any visitor would read them.
- Domains that are free or close to renewal are **never published**. Only aggregate numbers and domains already
  taken over are public.
- Screenshots of gambling sites are cropped to text; uncropped captures are not in this repository.
- Free domains could be found by anyone in the same public data; keeping them private is a policy, not a lock.
- Errors and requests for review: [open an issue](https://github.com/Ruby570bocadito/lapsed/issues). Corrections go
  into `verified.json` with a note.

## Run it

```bash
git clone https://github.com/Ruby570bocadito/lapsed && cd lapsed/pipeline
python -m lapsed scan --max-pages 6000   # about 30 minutes; caches everything in pipeline/cache
python -m lapsed alerts                  # private alert drafts in data/private/alerts (not sent)
python -m unittest discover -s tests     # tests
```

Python 3.10+ and the standard library only. No API keys.

## What's next

- An open weekly feed and a "renewal due" list for former partners, archivists and registries.
- A proposal for a humanitarian hold: registries and registrars could keep aid-program domains from being released, or
  point them to their archived copy.
- The same engine for other cuts: other donors, public-health programs, closed newsrooms.

## Built at the hackathon, and with AI

- Everything in this repository was written during Blind Spot (from 19:00 CET on 12 December 2026), no earlier code.
- AI: built by Rafa with Claude Code (Anthropic) as a coding and research agent: idea panels, code, measurements and
  copy were produced with it and reviewed by Rafa. The findings come from the registries and archives, not from a model.
- Photographs: USAID (U.S. Government work, public domain), from the archived usaid.gov pages. Screenshots taken on
  12 December 2026.
- License: MIT.
