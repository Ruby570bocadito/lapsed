# Lapsed

**Some of USAID's old links now lead to gambling sites. Lapsed finds them, checks each one, and drafts warnings for
the domains still at risk.**

**[Live site and checker](https://ruby570bocadito.github.io/lapsed/)** · **2-minute video:** [youtu.be/Ad6YvAR3mbo](https://youtu.be/Ad6YvAR3mbo) ·
**[Method and validation](METHODS.md)** · **[Public data](data/public/snapshot.json)** · Built during
[Blind Spot](https://www.blindspothack.io/), 12–13 December 2026

<p align="center"><img src="docs/terminal.svg" width="900" alt="An animated terminal summarising one Lapsed run: 50 of 820 outside domains have lapsed; of the 34 registered again, 9 serve gambling"></p>

![An archived usaid.gov page linking to a family planning and HIV tool (left) and the same domain today, an Indonesian lottery site (right)](web/img/readme-before-after.jpg)

*Left: usaid.gov's HIV page on 19 April 2024, linking to the "Family Planning/HIV Integration Quality Assurance Tool"
(highlight added). Right: the same domain on 12 December 2026, an Indonesian lottery site.*

## For the judges, in 30 seconds

| | |
|---|---|
| **The problem** | USAID shut down in 2025, and no one there is left to watch the outside web addresses its pages linked to (programs, partners, tools). Some have lapsed. Whoever registers a lapsed address gets what still points to it: official links, printed addresses, email. |
| **The evidence** | Of the 820 outside domains whose registry answered, **50 have lapsed (6.1 %, 95 % interval 4.7–7.9 %)**. All 34 registered again were checked one by one, twice: **9 now serve gambling**, including the HIV quality tool linked from usaid.gov's HIV page. |
| **The tool** | A pipeline that reproduces every number with one command, a live checker anyone can use on an old link, and private warning drafts for the 16 free and 84 renewal-due domains (never published, not yet sent). |
| **Why nobody catches it** | Registrars must send renewal reminders, but to the holder's email, unread once a program closes. Germany's government told parliament in November 2025 that it has no rules for its own disused domains, after 25 of them were registered again by others. We found no monitor of aid programs' domains. |
| **A control** | The same measurement on worldbank.org's pages: 25 of 498 (5.0 %) lapsed, not significantly different (p = 0.463). Links decay on every aid site; at USAID no one is left to fix the links. |
| **What it cannot do** | It is a floor (domains caught before February 2024, or sold without lapsing, are missed); it sees where links lead, not who clicks; 101 domains in countries without RDAP stay unchecked. All limits are in [METHODS.md](METHODS.md). |

## How it meets the four criteria

**Importance.** Links from usaid.gov, health programs' among them, now open casinos and lotteries: 9 of the
34 domains registered again serve gambling. 7 of them, not counting the original groups, have mail servers, so email meant for the programs would reach whoever holds them; that is
how a lapsed Dutch youth-care domain delivered thousands of children's case files to the two people who registered it
([SIDN, 2019](https://www.sidn.nl/en/news-and-blogs/major-data-breach-at-youth-services-organisation-could-have-been-prevented)).
1 in 16 has already lapsed; a control on worldbank.org finds 5.0 %, so the problem reaches every aid site, but at
USAID no one is left to fix it. More programs are closing: aid from OECD donors fell by a record 23 % in 2025. Widely
used, Lapsed hands whoever closes a program the list of domains to renew or hand over; keeping one costs about ten euros
a year.

**Neglectedness.** Registrars' reminders reach dead inboxes; security research measures the abuse after the fact;
Wikipedia volunteers clean Wikipedia's own links; the .nl registry warns only for .nl. Germany has no rules
([Bundestag printed paper 21/3003](https://dserver.bundestag.de/btd/21/030/2103003.pdf)). Details and sources:
[Who else is working on this](#who-else-is-working-on-this).

**Build.** A working site whose live check asks the registry from the visitor's browser, for one link or a whole
old document at once: give the document's date and it says which addresses were registered again since, which are
free and which are due for renewal, with a CSV export, a shareable link and a calendar reminder to renew; a pipeline in Python's
standard library, no keys, that reproduces the measurement (`python -m lapsed scan`, then `verify`); 19 tests; the
public dataset, the evidence of every check and a second, independent review, all in [`data/public/`](data/public/). `python -m lapsed recheck`
looks again at the published domains and keeps a dated record ([`data/public/history/`](data/public/history/)); a GitHub
workflow runs it, by hand for now, with a weekly schedule ready to switch on.

**Honesty.** Every number comes from one saved run and shows its denominator and interval. The one-by-one checks were
done by an AI assistant and say so; a second, independent review found one error, corrected in the open, and every correction is listed in the
[corrections log](METHODS.md#corrections-log). Limits,
sensitivity (5.4–16.4 % if the 101 unchecked domains had all or none lapsed) and ethics are in
[METHODS.md](METHODS.md).

## After the headlines

USAID's shutdown was one of the biggest headlines of 2025: on 10 March the U.S. cancelled about 5,200 of its 6,200
programs. After the headlines, some of the outside domains its pages linked to (programs, partners, tools) have lapsed. Whoever registers one
next inherits its trust: the links on official pages, the address printed on reports and posters, and the email
people still send. Gambling and spam sites are catching some of them.

**Lapsed measures this from public archives, and warns before more domains fall.**

## What we found (measured on 12 December 2026)

| | |
|---|---|
| Archived usaid.gov pages read | **4,364** (Common Crawl, February 2024 to January 2025) |
| Outside domains they link to | **921** (leaving out the 100,000 most visited sites and .gov, .mil, .edu, .int) |
| Checkable with the registry (RDAP) | 820 |
| **Registered again after usaid.gov linked them** | **34** (all 34 checked one by one, below) |
| **Free for anyone to register today** (kept private) | **16** |
| Lapsed share (registered again or free) | **6.1 %**: 50 of 820 checkable domains, 95 % interval 4.7–7.9 % (Wilson) |
| Reach their renewal date within 60 days (kept private) | 84 |

A new registration date only says that the old registration ended and the name was registered again. So every one
of the 34 was checked one by one on the measurement day (by an AI assistant, Claude, with every note public): what it serves, which registrar caught it, and whether it
copies the old site. 15 now serve gambling, spam, piracy or unrelated redirects (9 of them gambling); 4 show a copy
of the old site; 13 are for sale, parked or show nothing; 2 look like the original group again.

| Domain | Linked from usaid.gov as | Registered again | What it serves now (checked one by one) |
|---|---|---|---|
| `advancingpartners.org` | [Family Planning/HIV Integration: Important Contributions to the Global HIV Goals](https://web.archive.org/web/20240419/https://www.usaid.gov/global-health/health-areas/hiv-and-aids/what-we-do/family-planning-and-hiv) | 2026-06-13 | Lottery |
| `azecovid19.org` | [https://azecovid19.org](https://web.archive.org/web/20241202/https://www.usaid.gov/azerbaijan/news/azerbaijani-doctor-returns-her-home-country-help-fight-covid-19) | 2026-09-16 | Bookmaker |
| `digitalinvestmentprinciples.org` | [Principles of Donor Alignment for Digital Health](https://web.archive.org/web/20240421/https://www.usaid.gov/policy/digital-health-vision) | 2026-06-13 | Casinos |
| `trueeswatini.com` | [provides STI education and scheduling](https://web.archive.org/web/20240414/https://www.usaid.gov/global-health/health-areas/hiv-and-aids/information-center/blog/lessons-learned-telehealth-interventions) | 2026-03-08 | Slots; receives email |
| `usaidrdw.org` | [five interrelated studies](https://web.archive.org/web/20240229/https://www.usaid.gov/asia-regional/press-releases/jan-12-2023-wildlife-conservationists-celebrate-usaids-accomplishments-reducing-demand-wildlife-products-southeast-asia) | 2026-03-26 | Slots |
| `marketlinks.org` | [blog](https://web.archive.org/web/20240414/https://www.usaid.gov/innovation/competitions/equitable-ai-challenge) | 2025-09-24 | Crypto casinos; receives email |
| `nigeriasolarcapitalpartners.com` | [link](https://web.archive.org/web/20240810/https://www.usaid.gov/powerafrica/privatesector) | 2026-06-29 | Slots |
| `stoppingassuccess.org` | [Stopping As Success+ (SAS+)](https://web.archive.org/web/20241016/https://www.usaid.gov/news-information/press-releases/jan-19-2023-usaid-commits-8-point-8-million-research-advance-diverse-locally-led-development) | 2025-11-24 | Lottery |
| `vayotsdzorwineroute.com` | [Va](https://web.archive.org/web/20250114/https://www.usaid.gov/armenia/program-updates) | 2025-05-02 | Casino |
| `africa-rising.net` | [Africa RISING](https://web.archive.org/web/20241202/https://www.usaid.gov/biodiversity/stories/human-health-environment) | 2025-06-03 | Piracy; receives email |
| `creda.in` | [Chattisgarh Renewable Energy Development Agency](https://web.archive.org/web/20241106/https://www.usaid.gov/energy/mini-grids/ownership/models) | 2026-08-31 | Exam-results site |
| `ewmi-cgp.org` | [http://www.ewmi-cgp.org/en/&quot;&gt;Collaborative](https://web.archive.org/web/20240615/https://www.usaid.gov/kyrgyz-republic/news/kyrgyz-citizens-improve-their-city-click) | 2025-01-12 | Unrelated blog |
| `jordankmportal.com` | [https://jordankmportal.com/](https://web.archive.org/web/20250118/https://www.usaid.gov/Jordan) | 2025-06-05 | Game top-up shop |
| `usaidwildlifeasia.org` | [Research on Consumer Demand for Ivory and Tiger Products in Thailand](https://web.archive.org/web/20241102/https://www.usaid.gov/asia-regional/press-releases/jul-21-2021-usaid-engages-100-buddhist-leaders-counter-spiritual) | 2025-12-19 | Unrelated blog; receives email |
| `womenconnectindia.com` | [www.womenconnectindia.com](https://web.archive.org/web/20240809/https://www.usaid.gov/india/press-releases/may-24-2023-reliance-foundation-usaid-announce-winners-womenconnect-challenge-india-round-two-close-gender-digital-divide) | 2025-12-29 | Redirect |
| `atiprogram.com` | [atiprogram.com](https://web.archive.org/web/20240809/https://www.usaid.gov/prosperafrica) | 2026-07-24 | Copy, with a betting link |
| `civicspace.tech` | [CivicSpace.Tech](https://web.archive.org/web/20241214/https://www.usaid.gov/democracy/technical-publications) | 2026-11-23 | Copy of old site |
| `digitalfrontiersdai.com` | [newsletter landing page](https://web.archive.org/web/20240414/https://www.usaid.gov/innovation/competitions/equitable-ai-challenge) | 2026-09-03 | Copy of old site |
| `unepdtu.org` | [cluster approach](https://web.archive.org/web/20241106/https://www.usaid.gov/energy/mini-grids/ownership/models) | 2025-09-14 | Copy of old site |

**For sale, parked or no website (13):** `afgdiasporahub.com` (for sale), `devergy.com` (parked, receives email), `ghstar.org`, `savinglivesatbirth.net`, `tbcare2.org` (receives email), `afcorpinvestments.com` (receives email), `astae.net`, `gvepinternational.org`, `janathakshan.com`, `oshcity.kg`, `sovinfra.com`, `startpathempodera.com`, `wadi-mea.com`.

**The original group again (2):** `internetca.info`, `womeninenergy.or.tz` (receives email).

Each note, with what was seen and when, is in [`data/public/verified.json`](data/public/verified.json).

The live check on the site, recorded on 12 December 2026: the browser asked the registry about `trueeswatini.com`
(linked by usaid.gov as a service that "provides STI education and scheduling") and got its new registration date;
Lapsed adds what the one-by-one check found and the registrar's abuse address.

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
- **It is happening now, and not only to USAID.** Most registrations run for a year or a few, so domains of programs
  cut in 2025 come up for renewal through 2025 to 2027. Infoblox counts about 65,000 dropped domains caught again every
  day ([Infoblox, August 2026](https://www.infoblox.com/blog/threat-intelligence/2026/08/drop-something-don-t-worry-someone-caught-it)).
  In 2025 aid from OECD donors fell by a record 23 %, and 26 of the 34 donors cut it
  ([OECD preliminary data, reported by RTÉ](https://www.rte.ie/news/world/2026/0409/1567461-development-aid)).
- **It has happened before.**
  - Germany, 2025: 25 domains given up by the federal public-health institute (formerly BZgA) were registered again by
    others between June and October; four show possibly illegal gambling, two of them claiming to be the institute,
    and one leads to malware. Asked which rules cover disused federal domains, the government answered that none are
    known ([Bundestag printed paper 21/3003, 27 November 2025](https://dserver.bundestag.de/btd/21/030/2103003.pdf)).
  - The Netherlands, 2019: a youth-care organisation let an old domain lapse; the two whistle-blowers who registered it
    received well over three thousand case files about vulnerable children by email
    ([SIDN, 19 April 2019](https://www.sidn.nl/en/news-and-blogs/major-data-breach-at-youth-services-organisation-could-have-been-prevented)).
  - Measured: 201 expired domains, registered for under 1,500 dollars, received 650 million requests in four months
    ([So et al., IEEE S&P 2022](https://par.nsf.gov/servlets/purl/10338034)); drop-catchers take about 10 % of deleted
    .com names on the day they are deleted ([Lauinger et al., USENIX Security 2017](https://www.usenix.org/conference/usenixsecurity17/technical-sessions/presentation/lauinger)).

## How it works

Five steps, all passive (public archives, DNS, the registries' RDAP records and normal visits to public homepages):

1. **Read** archived usaid.gov pages from [Common Crawl](https://commoncrawl.org/) (CDX index + WARC byte ranges).
2. **Follow** every outbound link and keep the registrable domain (ICANN section of the Public Suffix List).
3. **Ask** each domain's registry through RDAP when it was registered. A registration date later than the first time
   usaid.gov linked the domain means the old registration ended and the name was registered again.
4. **Look** at today's homepage like any visitor and label what it serves; then **check one by one** every domain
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
  [`data/public/snapshot.json`](data/public/snapshot.json) (2026-12-12T21:31:58+00:00).
- "Registered again" is a fact from the registry record, not a judgement: the old registration ended. It does not say
  who holds the name now; the individual check does, and 2 of the 34 look like the original group.
- The share is a sample with a 95 % Wilson interval, not a census of every USAID link.
- It is a floor: "linked since" is the first crawl that shows the link (February 2024 at the earliest), so a domain
  caught before that date is not counted.
- Validation: all 34 domains registered again were checked one by one; for 33 of them the Internet Archive holds a
  working page of the old site from before the new registration date; 15 of the 16 free domains had a working
  homepage in the archive (they are not typos). The automatic "gambling" label was right for 8 of 9 and flagged one
  game top-up shop. A second review by a separate Claude session, given only the evidence and not the first labels, agreed on 33 of 34;
  the one disagreement was right and is corrected. Details, definitions and sensitivity in [**METHODS.md**](METHODS.md).

## Limits we know about

- Only pages that Common Crawl archived; 55 of 4,419 selected pages could not be fetched in this run.
- 101 domains could not be checked: many country domains have no RDAP service.
- We see the homepage a domain serves today, not what visitors did, and not the email it receives.
- A domain sold without lapsing keeps its old registration date, so it is invisible to this method.
- If all 101 unchecked domains had lapsed the share would be 16.4 %; if none, 5.4 %.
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
| Domain-expiry monitors | Commercial services that warn a domain's owner before it expires | Need an owner still there to read the warning |
| Link checkers | Find broken links so they can be replaced | A re-registered domain answers "200 OK", so a gambling page looks like a healthy link |
| [Registrars, under ICANN's renewal rules](https://www.icann.org/resources/pages/errp-2013-02-28-en) | Must send renewal reminders about one month and one week before a domain expires | The reminders go to the holder's email, often a dead inbox once a program has closed |
| Security research ([Lever et al. 2016](https://coeus.ece.gatech.edu/2016/02/24/DomainZ); [So et al. 2022](https://par.nsf.gov/servlets/purl/10338034)) | Measure the abuse of re-registered domains and the trust they inherit | Studies, not a monitor of aid programs' domains |
| [SIDN Labs](https://www.sidnlabs.nl/en/news-and-blogs/data-breach-prevention-for-all-6-2-million-nl-domain-names) (.nl registry) | Warns holders of cancelled .nl domains that still receive email | One country's domains, after cancellation; not the links aid programs left |
| [Wikipedia volunteers](https://en.wikipedia.org/wiki/Wikipedia:JUDI) | Track gambling sites that took over domains Wikipedia links to | Clean Wikipedia's own links |
| [PyPI](https://blog.pypi.org/posts/2025-08-18-preventing-domain-resurrections/) (2025) | Stops account takeovers through maintainers' expired email domains | Protects its own accounts only |

Registrars remind holders, but a closed program's inbox has no one reading it. We found no monitor of the domains left
behind by closed aid programs. Germany's government says it has no rules for its own disused domains (above).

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
python -m lapsed check report.pdf.txt --date 2023-05   # every address in an old document, against its date
python -m unittest discover -s tests     # tests
```

Python 3.10+ and the standard library only. No API keys.

### For an organisation: watch your own domains, privately

```
$ python -m lapsed check our-domains.txt --date 2024-01 --ics renewals.ics
┌────────────────────┬───────────────────────────────────┬────────────┬────────────┐
│ address            │ what it means                     │ registered │ expires    │
├────────────────────┼───────────────────────────────────┼────────────┼────────────┤
│ trueeswatini.com   │ registered again after 2024-01-31 │ 2026-03-08 │ 2027-03-08 │
│ who.int            │ same registration                 │ 1998-06-05 │ —          │
└────────────────────┴───────────────────────────────────┴────────────┴────────────┘
```

It runs on your machine and asks only the registries and DNS: your list is never published or sent to us. It exits with
status 1 when an address needs attention (registered again after the date, free, or due for renewal within 60 days), so a
monthly scheduled job can alert someone before a domain drops; `--ics` writes calendar reminders 30 days before each
expiry. The same check is on the site, for a pasted document.

## What's next

- An open weekly feed and a "renewal due" list for former partners, archivists and registries.
- A proposal for a humanitarian hold: registries and registrars could keep aid-program domains from being released, or
  point them to their archived copy.
- The same engine for other cuts: other donors, public-health programs, closed newsrooms.

## Built at the hackathon, and with AI

- Everything in this repository was written during Blind Spot (from 19:00 CET on 12 December 2026), no earlier code.
- Built by Rafa with Claude Code (Anthropic) as a coding and research agent: idea panels, code, measurements, the
  one-by-one checks of the 34 domains and the copy were produced with it. A second, independent AI review of the same
  evidence agreed on 33 of 34; the evidence is public so a person can repeat every check. The findings come from the
  registries and archives, not from a model.
- The video's narration is a synthetic voice (Kokoro-82M, an open model); its music is generated in code.
- Photographs: USAID (U.S. Government work, public domain), from the archived usaid.gov pages. Screenshots taken on
  12 December 2026; gambling pages cropped to text.
