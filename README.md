# Lapsed

**When aid ends, its trust goes up for sale.**

USAID's shutdown was one of the biggest headlines of 2025. After the headlines, the websites of the programs it funded
are expiring one by one, and gambling and scam networks are buying them to inherit their trust: the links from
official pages, the QR codes on printed posters, the email people still send.

Lapsed watches the domains that shut-down aid programs left behind, and warns before they fall.

> Work in progress for the [Blind Spot hackathon](https://www.blindspothack.io/) (12–13 December 2026).
> Everything here was built during the event.

## What it does

1. Reads archived pages of usaid.gov from [Common Crawl](https://commoncrawl.org/) (crawls from 2024 up to January 2025).
2. Extracts every outbound link and keeps the domains outside the most popular sites and official TLDs.
3. Checks each domain with DNS-over-HTTPS and RDAP (the official registry record): still registered, registered again
   by someone else after USAID linked it, free to buy, or reaching its renewal date soon.
4. For domains registered again, reads the public homepage like any visitor and labels what it serves now.

## Ethics

- Passive only: public archives, DNS, RDAP and public homepages. Nothing is registered, bought or logged into.
- Domains that are free or about to expire are **never published**: they stay in a private list for private alerts.
  Only aggregate numbers and domains that have already been taken over are public.

## Run it

```bash
cd pipeline
python -m lapsed scan --max-pages 6000
```

Python 3.10+ and the standard library only. No API keys.

## License

MIT
