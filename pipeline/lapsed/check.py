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

    def server(self, domain: str) -> str | None:
        return self.servers.get(domain.rsplit(".", 1)[-1])

    def lookup(self, domain: str, pace=None) -> dict:
        """One registry lookup. `pace` is called before every request (per-registry rate limiting); a 429 makes the
        caller's pacer back off for a long while instead of hammering the registry."""
        base = self.server(domain)
        if not base:
            return {"rdap": "no-rdap"}  # many ccTLDs have no RDAP service
        url = base.rstrip("/") + "/domain/" + domain
        for attempt in range(6):
            if pace:
                pace()
            try:
                j = get_json(url, {"accept": "application/rdap+json"}, timeout=20, retries=1)
            except urllib.error.HTTPError as e:
                if e.code == 404:
                    return {"rdap": "not-registered"}
                if e.code in (429, 503):
                    time.sleep(15 * (attempt + 1))  # the registry asked us to slow down
                    continue
                return {"rdap": f"http-{e.code}"}
            except Exception:
                time.sleep(3)
                continue
            events = {e.get("eventAction"): e.get("eventDate") for e in j.get("events", [])}
            registrar, abuse = "", ""

            def vcard(ent: dict, key: str) -> str:
                for field in (ent.get("vcardArray") or [None, []])[1]:
                    if field and field[0] == key:
                        return str(field[3])
                return ""

            for ent in j.get("entities") or []:
                if "registrar" in (ent.get("roles") or []):
                    registrar = vcard(ent, "fn")
                    for sub in ent.get("entities") or []:  # the registrar's abuse contact, for abuse reports
                        if "abuse" in (sub.get("roles") or []):
                            abuse = vcard(sub, "email")
            return {"rdap": "registered", "created": events.get("registration"),
                    "expires": events.get("expiration"), "registrar": registrar, "abuse_email": abuse,
                    "status": j.get("status") or []}
        return {"rdap": "error"}


WHOIS_SERVERS = {"org": "whois.publicinterestregistry.org", "ngo": "whois.publicinterestregistry.org",
                 "ong": "whois.publicinterestregistry.org"}


def whois(domain: str) -> dict:
    """Registry WHOIS (port 43), used when a registry throttles RDAP. Same facts: creation and expiry dates, registrar."""
    import socket
    server = WHOIS_SERVERS.get(domain.rsplit(".", 1)[-1])
    if not server:
        return {"rdap": "no-rdap"}
    for attempt in range(3):
        try:
            with socket.create_connection((server, 43), timeout=15) as s:
                s.sendall((domain + "\r\n").encode())
                data = b""
                while chunk := s.recv(4096):
                    data += chunk
            text = data.decode("utf-8", "ignore")
        except OSError:
            time.sleep(5 * (attempt + 1))
            continue
        if re.search(r"NOT FOUND|No Data Found|Domain not found", text, re.I):
            return {"rdap": "not-registered", "source": "whois"}
        if re.search(r"limit|exceeded|try again", text, re.I) and "Creation Date" not in text:
            time.sleep(20 * (attempt + 1))
            continue
        field = lambda name: (m.group(1).strip() if (m := re.search(rf"^{name}:\s*(.+)$", text, re.M)) else "")
        return {"rdap": "registered", "source": "whois", "created": field("Creation Date"),
                "expires": field("Registry Expiry Date"), "registrar": field("Registrar"),
                "abuse_email": field("Registrar Abuse Contact Email"), "status": []}
    return {"rdap": "error", "source": "whois"}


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
