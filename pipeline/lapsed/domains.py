"""Registrable domains (ICANN section of the Public Suffix List) and popularity filter (Tranco)."""

from __future__ import annotations

import csv
import io
import re
import zipfile
from pathlib import Path

from .net import get

PSL_URL = "https://publicsuffix.org/list/public_suffix_list.dat"
TRANCO_URL = "https://tranco-list.eu/top-1m.csv.zip"
OFFICIAL_TLDS = re.compile(r"\.(gov|mil|edu|int)(\.[a-z]{2})?$")


class PublicSuffixList:
    """Only the ICANN section: private suffixes (withgoogle.com, s3.*.amazonaws.com...) are not registrable at a
    registry, so treating them as suffixes produced false "free to register" results."""

    def __init__(self, text: str):
        self.rules: set[str] = set()
        self.wild: set[str] = set()
        self.exc: set[str] = set()
        for line in text.splitlines():
            line = line.strip()
            if "===BEGIN PRIVATE DOMAINS===" in line:
                break
            if not line or line.startswith("//"):
                continue
            line = line.split()[0].lower()
            if line.startswith("!"):
                self.exc.add(line[1:])
            elif line.startswith("*."):
                self.wild.add(line[2:])
            else:
                self.rules.add(line)

    def is_suffix(self, name: str) -> bool:
        if name in self.exc:
            return False
        if name in self.rules:
            return True
        parent = name.split(".", 1)[1] if "." in name else ""
        return bool(parent) and parent in self.wild

    def registrable(self, host: str) -> str | None:
        host = host.lower().rstrip(".")
        labels = host.split(".")
        for i in range(len(labels)):
            if self.is_suffix(".".join(labels[i:])):
                return ".".join(labels[i - 1:]) if i > 0 else None
        # unknown TLD: fall back to the last two labels
        return ".".join(labels[-2:]) if len(labels) >= 2 else None


def load_psl(cache: Path) -> PublicSuffixList:
    path = cache / "public_suffix_list.dat"
    if not path.exists():
        path.write_bytes(get(PSL_URL, timeout=60))
    return PublicSuffixList(path.read_text(encoding="utf-8"))


def load_tranco_top(cache: Path, n: int = 100_000) -> set[str]:
    path = cache / "tranco-top-1m.csv.zip"
    if not path.exists():
        path.write_bytes(get(TRANCO_URL, timeout=180))
    top: set[str] = set()
    with zipfile.ZipFile(path) as z:
        with z.open(z.namelist()[0]) as f:
            for i, row in enumerate(csv.reader(io.TextIOWrapper(f, encoding="utf-8"))):
                if i >= n:
                    break
                top.add(row[1].lower())
    return top


def is_candidate(domain: str, top: set[str], exclude: set[str]) -> bool:
    return bool(domain) and domain not in top and domain not in exclude and not OFFICIAL_TLDS.search(domain)
