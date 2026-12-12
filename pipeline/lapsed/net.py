"""Small HTTP helpers (standard library only) with retries and a polite User-Agent."""

from __future__ import annotations

import json
import ssl
import time
import urllib.error
import urllib.parse
import urllib.request

USER_AGENT = (
    "Mozilla/5.0 (compatible; Lapsed/0.1; passive research on expired aid-program domains; "
    "+https://github.com/Ruby570bocadito/lapsed)"
)
BROWSER_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
_UNVERIFIED = ssl._create_unverified_context()  # only used to *read* public homepages with broken TLS


def get(url: str, headers: dict | None = None, timeout: float = 30, retries: int = 3,
        backoff: float = 2.0, verify_tls: bool = True) -> bytes:
    """GET with retries on 429/5xx and network errors. Raises the last error."""
    hdrs = {"User-Agent": USER_AGENT, **(headers or {})}
    last: Exception | None = None
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers=hdrs)
            ctx = None if verify_tls else _UNVERIFIED
            with urllib.request.urlopen(req, timeout=timeout, context=ctx) as resp:
                return resp.read()
        except urllib.error.HTTPError as e:
            last = e
            if e.code in (429, 500, 502, 503, 504):
                time.sleep(backoff * (attempt + 1))
                continue
            raise
        except Exception as e:  # network error, timeout
            last = e
            time.sleep(backoff * (attempt + 1))
    assert last is not None
    raise last


def get_json(url: str, headers: dict | None = None, **kw) -> dict:
    return json.loads(get(url, headers=headers, **kw))


def doh(name: str, rtype: str) -> tuple[int, list[str]]:
    """DNS-over-HTTPS lookup via Cloudflare's JSON API. Returns (rcode, answers). rcode 3 = NXDOMAIN, -1 = error."""
    url = "https://cloudflare-dns.com/dns-query?" + urllib.parse.urlencode({"name": name, "type": rtype})
    try:
        j = get_json(url, {"accept": "application/dns-json"}, timeout=10, retries=2, backoff=1)
    except Exception:
        return -1, []
    return j.get("Status", -1), [a.get("data", "") for a in (j.get("Answer") or [])]
