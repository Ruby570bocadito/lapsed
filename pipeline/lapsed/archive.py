"""Archived pages from Common Crawl (CDX index + WARC byte ranges) and outbound link extraction."""

from __future__ import annotations

import gzip
import json
import re
import time
import urllib.parse
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from .net import get

# Crawls before usaid.gov went dark (1 Feb 2025); newest first.
DEFAULT_CRAWLS = [
    "CC-MAIN-2025-05", "CC-MAIN-2024-51", "CC-MAIN-2024-46", "CC-MAIN-2024-42", "CC-MAIN-2024-38",
    "CC-MAIN-2024-33", "CC-MAIN-2024-26", "CC-MAIN-2024-18", "CC-MAIN-2024-10",
]
ANCHOR = re.compile(r"<a\s[^>]*href\s*=\s*[\"']?(https?://[^\"'\s>]+)[^>]*>(.*?)</a>", re.I | re.S)
TAG = re.compile(r"<[^>]+>")
SPACE = re.compile(r"\s+")


def cdx_records(site: str, crawls: list[str], per_query: int, cache: Path, log=print) -> list[dict]:
    """Latest HTML 200 capture of every URL of `site` across the given crawls (cached on disk)."""
    path = cache / f"cdx_{site.replace('/', '_')}.json"
    if path.exists():
        return json.loads(path.read_text(encoding="utf-8"))
    latest: dict[str, dict] = {}
    for crawl in crawls:
        for pattern in (f"www.{site}/*", f"{site}/*"):
            q = urllib.parse.urlencode(
                {"url": pattern, "output": "json", "limit": str(per_query),
                 "filter": ["status:200", "mime:text/html"]}, doseq=True)
            try:
                text = get(f"https://index.commoncrawl.org/{crawl}-index?{q}", timeout=120, retries=3,
                           backoff=5).decode("utf-8", "ignore")
            except Exception as e:  # an index can be temporarily unavailable
                log(f"cdx {crawl} {pattern}: {e}")
                continue
            for line in text.splitlines():
                try:
                    rec = json.loads(line)
                except ValueError:
                    continue
                key = rec["url"].split("?")[0].split("#")[0].rstrip("/")
                key = key.replace("http://", "https://").replace(f"://{site}", f"://www.{site}")
                if key not in latest or rec["timestamp"] > latest[key]["timestamp"]:
                    latest[key] = rec
            log(f"cdx {crawl} {pattern}: {len(latest)} unique pages so far")
            time.sleep(1)
    recs = list(latest.values())
    path.write_text(json.dumps(recs), encoding="utf-8")
    return recs


def fetch_links(rec: dict, site: str) -> list[dict] | None:
    """Outbound links of one archived page. None = fetch failed (so it can be retried), [] = no links."""
    off, length = int(rec["offset"]), int(rec["length"])
    try:
        raw = get("https://data.commoncrawl.org/" + rec["filename"],
                  {"Range": f"bytes={off}-{off + length - 1}"}, timeout=45, retries=4, backoff=4)
        html = gzip.decompress(raw).decode("utf-8", "ignore")
    except Exception:
        return None
    out = []
    for href, anchor in ANCHOR.findall(html):
        host = (urllib.parse.urlparse(href).hostname or "").lower().rstrip(".")
        if not host or host == site or host.endswith("." + site):
            continue
        out.append({"host": host, "href": href[:300],
                    "anchor": SPACE.sub(" ", TAG.sub(" ", anchor)).strip()[:160],
                    "page": rec["url"], "ts": rec["timestamp"][:8]})
    return out


def all_links(recs: list[dict], site: str, cache: Path, workers: int = 8, log=print, retry_failed: bool = False) -> list[dict]:
    path = cache / f"links_{site.replace('/', '_')}.json"
    done: dict[str, list[dict]] = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
    tried_path = cache / f"tried_{site.replace('/', '_')}.json"
    tried = set(json.loads(tried_path.read_text(encoding="utf-8"))) if tried_path.exists() else set()
    if done and not tried:  # a cache from before this file existed: everything selected then was tried
        tried = {r["url"] for r in recs}
    todo = [r for r in recs if r["url"] not in done and (retry_failed or r["url"] not in tried)]
    failed = 0
    with ThreadPoolExecutor(workers) as ex:
        for i, (rec, links) in enumerate(zip(todo, ex.map(lambda r: fetch_links(r, site), todo)), 1):
            if links is None:
                failed += 1
            else:
                done[rec["url"]] = links
            if i % 250 == 0:
                log(f"warc {i}/{len(todo)} fetched, {failed} failed")
                path.write_text(json.dumps(done), encoding="utf-8")
    path.write_text(json.dumps(done), encoding="utf-8")
    tried_path.write_text(json.dumps(sorted(tried | {r["url"] for r in todo})), encoding="utf-8")
    log(f"warc done: {len(done)} pages with a result, {failed} failed this run (use --retry-failed to try them again)")
    return [link for links in done.values() for link in links]
