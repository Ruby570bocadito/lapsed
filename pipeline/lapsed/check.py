"""Registration status (RDAP from the official registry), DNS, mail exchangers and what a domain serves today."""

from __future__ import annotations

import html
import json
import re
import ssl
import time
import urllib.error
import urllib.request
from pathlib import Path

from .net import BROWSER_UA, doh, get, get_json

RDAP_BOOTSTRAP = "https://data.iana.org/rdap/dns.json"


class Rdap:
    def __init__(self, cache: Path):
        path = cache / "rdap_dns.json"
        if not path.exists():
            path.write_bytes(get(RDAP_BOOTSTRAP, timeout=60))
        self.servers: dict[str, str] = {}
        for tlds, urls in json.loads(path.read_text(encoding="utf-8"))["services"]:
            for tld in tlds:
                self.servers[tld.lower()] = urls[0]

    def lookup(self, domain: str) -> dict:
        tld = domain.rsplit(".", 1)[-1]
        base = self.servers.get(tld)
        if not base:
            return {"rdap": "no-rdap"}  # many ccTLDs have no RDAP service
        url = base.rstrip("/") + "/domain/" + domain
        for attempt in range(4):
            try:
                j = get_json(url, {"accept": "application/rdap+json"}, timeout=20, retries=1)
            except urllib.error.HTTPError as e:
                if e.code == 404:
                    return {"rdap": "not-registered"}
                if e.code in (429, 503):
                    time.sleep(4 * (attempt + 1))
                    continue
                return {"rdap": f"http-{e.code}"}
            except Exception:
                time.sleep(2)
                continue
            events = {e.get("eventAction"): e.get("eventDate") for e in j.get("events", [])}
            registrar = ""
            for ent in j.get("entities") or []:
                if "registrar" in (ent.get("roles") or []):
                    for field in (ent.get("vcardArray") or [None, []])[1]:
                        if field and field[0] == "fn":
                            registrar = field[3]
            return {"rdap": "registered", "created": events.get("registration"),
                    "expires": events.get("expiration"), "registrar": registrar,
                    "status": j.get("status") or []}
        return {"rdap": "error"}


TITLE = re.compile(r"<title[^>]*>(.*?)</title>", re.I | re.S)


def homepage(domain: str) -> dict:
    """Read the public homepage like any visitor: final URL after redirects, title and a text sample.
    TLS is not verified here: we only read a public page and never send anything."""
    err = ""
    for scheme in ("https://", "http://"):
        try:
            req = urllib.request.Request(scheme + domain + "/", headers={"User-Agent": BROWSER_UA})
            with urllib.request.urlopen(req, timeout=15, context=ssl._create_unverified_context()) as r:
                final = r.geturl()
                text = r.read(400_000).decode("utf-8", "ignore")
            m = TITLE.search(text)
            title = html.unescape(re.sub(r"\s+", " ", m.group(1)).strip())[:200] if m else ""
            return {"reachable": True, "final_url": final[:300], "title": title, "sample": text[:30_000]}
        except Exception as e:
            err = str(e)[:120]
    return {"reachable": False, "error": err}


def mail_exchangers(domain: str) -> list[str]:
    rcode, answers = doh(domain, "MX")
    return answers if rcode == 0 else []


def dns_status(domain: str) -> int:
    rcode, _ = doh(domain, "NS")
    return rcode
