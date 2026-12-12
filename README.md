# Lapsed

**When aid ends, its trust goes up for sale.**

![An archived usaid.gov page linking to a USAID family planning and HIV tool (left) and the same domain today, an Indonesian lottery site (right)](web/img/readme-before-after.jpg)

*Left: usaid.gov's HIV page on 19 April 2024, linking to the "Family Planning/HIV Integration Quality Assurance Tool"
(highlight added). Right: the same domain on 12 December 2026, an Indonesian lottery site.*

**[Live site](https://ruby570bocadito.github.io/lapsed/)** · **[Public dataset](data/public/snapshot.json)** ·
**Demo video:** coming soon · Built in 24 hours for [Blind Spot](https://www.blindspothack.io/), 12–13 December 2026.

## After the headlines

USAID's shutdown was one of the biggest headlines of 2025: on 10 March the U.S. cancelled about 5,200 of its 6,200
programs. After the headlines, nobody renewed the websites those programs ran, and gambling and scam networks are
buying the expired domains to inherit their trust: the links on official pages, the QR codes on printed posters, and
the email people still send.

**Lapsed measures this from public archives, and warns before more domains fall.**

## What we found (measured on 12 December 2026)

| | |
|---|---|
| Archived usaid.gov pages read | **4,364** (Common Crawl, February 2024 to January 2025) |
| Outside domains they link to | **921** (leaving out the 100,000 most visited sites and .gov, .mil, .edu, .int) |
| Checkable with the registry (RDAP) | 820 |
| **Registered again by someone new after USAID linked them** | **34** |
| **Free for anyone to register today** (kept private) | **16** |
| Lapsed share | **6.1 %** of checkable domains, 95 % interval 4.7–7.9 % (Wilson) |
| Reach their renewal date within 60 days (kept private) | 84 |

Cases checked by hand:

| Domain | Linked from usaid.gov as | Registered again | What it serves now |
|---|---|---|---|
| `advancingpartners.org` | [Family Planning/HIV Integration: Important Contributions to the Global HIV Goals](https://web.archive.org/web/20240419/https://www.usaid.gov/global-health/health-areas/hiv-and-aids/what-we-do/family-planning-and-hiv) | 2026-06-13 | gambling: OLXTOTO \| Pengamat Angka Situs Toto 4D Banyak Pilihan Bon |
| `africa-rising.net` | [Africa RISING](https://web.archive.org/web/20241202/https://www.usaid.gov/biodiversity/stories/human-health-environment) | 2025-06-03 | piracy: Ocean of Games- Free Download PC Games |
| `azecovid19.org` | [https://azecovid19.org](https://web.archive.org/web/20241202/https://www.usaid.gov/azerbaijan/news/azerbaijani-doctor-returns-her-home-country-help-fight-covid-19) | 2026-09-16 | gambling: Pinup Azərbaycanda: Ən Yaxşı Bukmeker Platformaları |
| `digitalinvestmentprinciples.org` | [Principles of Donor Alignment for Digital Health](https://web.archive.org/web/20240421/https://www.usaid.gov/policy/digital-health-vision) | 2026-06-13 | gambling: Casino ohne OASIS: Mein Vergleich zu Zahlungen und Recht |
| `tbcare2.org` | [TB CARE II](https://web.archive.org/web/20250124/https://www.usaid.gov/global-health/health-areas/tuberculosis/partnerships-and-projects) | 2025-12-17 | no page; still receives email |
| `trueeswatini.com` | [provides STI education and scheduling](https://web.archive.org/web/20240414/https://www.usaid.gov/global-health/health-areas/hiv-and-aids/information-center/blog/lessons-learned-telehealth-interventions) | 2026-03-08 | gambling: JOHORTOTO - Raih Acara maxwin gampang dengan main di situs |
| `usaidrdw.org` | [five interrelated studies](https://web.archive.org/web/20240229/https://www.usaid.gov/asia-regional/press-releases/jan-12-2023-wildlife-conservationists-celebrate-usaids-accomplishments-reducing-demand-wildlife-products-southeast-asia) | 2026-03-26 | gambling: OMPONG188: Menyingkap Makna Link Alternatif Slot dan Label |
| `jordankmportal.com` | [https://jordankmportal.com/](https://web.archive.org/web/20250118/https://www.usaid.gov/Jordan) | 2025-06-05 | gambling: DAGET77 – Top Up Diamond ML, UC PUBG & Game Murah 24 Jam |
| `marketlinks.org` | [blog](https://web.archive.org/web/20240414/https://www.usaid.gov/innovation/competitions/equitable-ai-challenge) | 2025-09-24 | gambling: Best Crypto Casinos (2026): Independent Research & Reviews |
| `nigeriasolarcapitalpartners.com` | [link](https://web.archive.org/web/20240810/https://www.usaid.gov/powerafrica/privatesector) | 2026-06-29 | gambling: 胜天国际pg-胜天国际 |

Also registered again, not yet checked by hand: `ghstar.org`, `savinglivesatbirth.net`, `afcorpinvestments.com`, `afgdiasporahub.com`, `astae.net`, `atiprogram.com`, `civicspace.tech`, `creda.in`, `devergy.com`, `digitalfrontiersdai.com`, `ewmi-cgp.org`, `gvepinternational.org`, `internetca.info`, `janathakshan.com`, `oshcity.kg`, `sovinfra.com`, `startpathempodera.com`, `stoppingassuccess.org`, `unepdtu.org`, `usaidwildlifeasia.org`, `vayotsdzorwineroute.com`, `wadi-mea.com`, `womenconnectindia.com`, `womeninenergy.or.tz`.

## Why it matters

- **People trust these links.** They sit on official pages, in PDFs and on posters in clinics. Someone looking for HIV
  guidance or a maternal-health tool now lands on illegal gambling.
- **The new owner inherits more than traffic.** Email still sent to the old addresses goes to them, and so can the
  logins of cloud accounts tied to that domain: in January 2025 Truffle Security bought a closed startup's domain and
  got into its former staff's Slack, Zoom and HR accounts this way
  ([TechCrunch](https://techcrunch.com/2025/01/19/employees-of-failed-startups-are-at-special-risk-of-stolen-personal-data-through-old-google-logins)).
- **Nobody is left to act.** The program is gone, so nobody renews the domain or notices when it changes hands.
- **It is happening now.** Domains renew every year; programs cut in early 2025 expire through 2025 to 2027. Infoblox
  counted about 65,000 expired domains registered again every day in the first half of 2026.

## How it works

Five steps, all passive (public archives, DNS, the registries' RDAP records and normal visits to public homepages):

1. **Read** archived usaid.gov pages from [Common Crawl](https://commoncrawl.org/) (CDX index + WARC byte ranges).
2. **Follow** every outbound link and keep the registrable domain (ICANN section of the Public Suffix List).
3. **Ask** each domain's registry through RDAP when it was registered. A registration date later than the first time
   usaid.gov linked the domain means it changed hands.
4. **Look** at today's homepage like any visitor and label what it serves (gambling, pirated software, adult content,
   loans or crypto, a parking page, nothing).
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
- "Registered again" is a fact from the registry record, not a judgement: it means the domain changed hands. We only
  call a case *verified* after opening it by hand (see `data/public/verified.json`).
- The share is a sample with a 95 % Wilson interval, not a census of every USAID link.

## Limits we know about

- Only pages that Common Crawl archived; 55 of 4,419 selected pages could not be fetched in this run.
- 101 domains could not be checked: many country domains have no RDAP service.
- We see the homepage a domain serves today, not what visitors did, and not the email it receives.
- The live check on the web asks RDAP from your browser and needs the registry to allow it (most do).

## Who else is working on this

What we looked for: research, tools and trackers about expired government and aid domains, and any monitor of the
domains left by closed aid programs.

| Who | What they do | What is missing for this problem |
|---|---|---|
| [Backlinking.com audit](https://www.casino.org/news/report-offshore-gambling-sites-spent-millions-expired-domains/) (2026) | Counted 448+ government, charity and campaign domains sold at auction that became gambling sites | A one-off study of auctions; no aid programs, no warning before a domain drops |
| [Infoblox: Sable Squirrel](https://thehackernews.com/2026/08/hackers-spend-nearly-7-million-on.html) (2026) | Tracks an actor that bought 10,000+ expired domains for gambling and malware | Threat intelligence about the buyer, not protection for the original owner |
| Google Search spam policy | Demotes "expired domain abuse" in search results | Does not touch direct links, printed QR codes or email |
| End of Term Web Archive, Data Rescue Project | Preserve the content of U.S. government sites | Preserve pages, not control of the domains those pages link to |
| NetBeacon (DNS Abuse Institute) | A channel to report abusive domains | After the fact, one domain at a time |

We found no monitor of the domains left behind by closed aid programs, and nothing that warns before they drop.

## Ethics

- Nothing is registered, bought, logged into or scanned. Pages are read like any visitor would read them.
- Domains that are free or close to renewal are **never published**. Only aggregate numbers and domains already
  taken over are public.
- Screenshots of gambling sites are cropped to text; uncropped captures are not in this repository.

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
