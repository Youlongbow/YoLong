"""Bounded, streaming retrieval of pre-approved original publisher HTML.

Large pages are parsed incrementally. Reading stops when enough article paragraphs
have been extracted or when the byte cap is reached; reaching the cap is not itself
a reason to reject otherwise valid evidence.
"""
import codecs
import re
import ipaddress
import socket
import urllib.request
from datetime import datetime, timezone
from html.parser import HTMLParser
from urllib.parse import urlsplit
import evidence

MAX_PAGE_BYTES = 8_000_000
CHUNK_BYTES = 65_536
TARGET_TEXT_CHARS = 18_000

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

class Article(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts = []
        self.meta = {}
        self.in_p = False
        self.skip = 0
        self.text_chars = 0
        self.article_depth = 0
        self.article_parts = []
        self.article_chars = 0

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "meta" and a.get("content"):
            self.meta[a.get("property", a.get("name", ""))] = a["content"]
        if tag in ("script", "style", "noscript", "svg"):
            self.skip += 1
        if tag == "article":
            self.article_depth += 1
        if tag == "p" and not self.skip:
            self.in_p = True

    def handle_endtag(self, tag):
        if tag == "p":
            self.in_p = False
        if tag == "article" and self.article_depth:
            self.article_depth -= 1
        if tag in ("script", "style", "noscript", "svg") and self.skip:
            self.skip -= 1

    def handle_data(self, data):
        if self.in_p and not self.skip and data.strip():
            value = data.strip()
            self.parts.append(value)
            self.text_chars += len(value)
            if self.article_depth:
                self.article_parts.append(value)
                self.article_chars += len(value)

def fetch(url, approved_hosts):
    u = urlsplit(url)
    if (u.scheme != "https" or u.hostname not in approved_hosts
            or u.username or u.password or u.port not in (None, 443)):
        raise ValueError("Publisher URL not approved")
    for info in socket.getaddrinfo(u.hostname, 443, type=socket.SOCK_STREAM):
        if not ipaddress.ip_address(info[4][0]).is_global:
            raise ValueError("Nonpublic DNS result")
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}), NoRedirect())
    req = urllib.request.Request(url, headers={
        "User-Agent": "Mozilla/5.0 (compatible; RavenSecurityMonitor/1.0)",
        "Accept": "text/html",
    })
    parser = Article()
    with opener.open(req, timeout=20) as response:
        if response.headers.get_content_type() != "text/html":
            raise ValueError("HTML required")
        charset = response.headers.get_content_charset() or "utf-8"
        try:
            decoder = codecs.getincrementaldecoder(charset)(errors="replace")
        except LookupError:
            decoder = codecs.getincrementaldecoder("utf-8")(errors="replace")
        total = 0
        while total < MAX_PAGE_BYTES:
            chunk = response.read(min(CHUNK_BYTES, MAX_PAGE_BYTES-total))
            if not chunk:
                break
            total += len(chunk)
            parser.feed(decoder.decode(chunk))
            meta = parser.meta
            published = meta.get("article:modified_time") or meta.get("article:published_time") or meta.get("datePublished") or meta.get("pubdate")
            if (parser.article_chars >= TARGET_TEXT_CHARS or
                    (not parser.article_depth and parser.text_chars >= 2*TARGET_TEXT_CHARS)) and meta.get("og:title") and published:
                break
        parser.feed(decoder.decode(b"", final=True))
    meta = parser.meta
    extracted = " ".join(parser.article_parts if parser.article_chars >= 300 else parser.parts)[:12_000]
    modified = meta.get("article:modified_time") or meta.get("dateModified") or ""
    updated = modified[:10]
    if not updated:
        match = re.search(r"\\bUpdated\\s+([A-Za-z]{3,9})\\.?\\s+(\\d{1,2}),?\\s+(20\\d{2})\\b", extracted, re.IGNORECASE)
        if match:
            month = match.group(1)[:3].title()
            try:
                updated = datetime.strptime(f"{month} {match.group(2)} {match.group(3)}", "%b %d %Y").date().isoformat()
            except ValueError:
                pass
    record = {
        "url": url,
        "publisher": meta.get("og:site_name") or u.hostname,
        "title": meta.get("og:title") or meta.get("twitter:title") or "",
        "reported_date": (meta.get("article:published_time") or meta.get("datePublished")
                          or meta.get("pubdate") or "")[:10],
        "excerpt": extracted,
        "updated_date": updated or None,
        "retrieved_at": datetime.now(timezone.utc).isoformat(),
    }
    evidence.validate(record)
    return record
