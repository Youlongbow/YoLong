import calendar
import hashlib
import json
import re
import time
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit
import feedparser
from deep_translator import GoogleTranslator

FEEDS = [
    "https://feeds.bbci.co.uk/news/world/rss.xml",
    "https://www.aljazeera.com/xml/rss/all.xml",
    "https://www.mining.com/feed/",
]
OUT = Path("tests/output/news.json")
REPORT = OUT.with_name("report.json")

class Plain(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []
    def handle_data(self, data):
        self.parts.append(data)

def clean(value):
    p = Plain()
    p.feed(value or "")
    return re.sub(r"\s+", " ", " ".join(p.parts)).strip()

def translate(value, target):
    for attempt in range(3):
        try:
            result = GoogleTranslator(source="auto", target=target).translate(value)
            if not result or not result.strip():
                raise ValueError("empty translation")
            return result.strip()
        except Exception:
            if attempt == 2:
                raise
            time.sleep(2 ** attempt)

def main():
    OUT.parent.mkdir(parents=True, exist_ok=True)
    rows = json.loads(OUT.read_text()) if OUT.exists() else []
    seen = {x["link"] for x in rows}
    report = dict(feeds_ok=0, fetched=0, duplicates=0, translated=0, failed=0, skipped=0, errors=[])
    for url in FEEDS:
        try:
            feed = feedparser.parse(url)
            if not feed.entries:
                raise ValueError("empty feed")
            report["feeds_ok"] += 1
        except Exception as exc:
            report["errors"].append({"feed":url,"error":str(exc)})
            continue
        for entry in feed.entries[:5]:
            report["fetched"] += 1
            link = entry.get("link", "").strip()
            u = urlsplit(link)
            link = urlunsplit((u.scheme,u.netloc,u.path,u.query,""))
            title = clean(entry.get("title"))
            summary = clean(entry.get("summary"))
            published = entry.get("published_parsed")
            if u.scheme not in ("http","https") or not u.netloc or not title or not summary or not published:
                report["skipped"] += 1
                continue
            if link in seen:
                report["duplicates"] += 1
                continue
            try:
                en = {"title":title,"summary":summary[:4000]}
                zh = {k:translate(v,"zh-CN") for k,v in en.items()}
                if not all(re.search(r"[\u3400-\u9fff]",v) for v in zh.values()):
                    raise ValueError("Chinese translation missing")
                rows.append({"id":hashlib.sha256(link.encode()).hexdigest()[:24],
                    "link":link,"source":clean(feed.feed.get("title",url)),
                    "published":datetime.fromtimestamp(calendar.timegm(published),timezone.utc).isoformat(),
                    "collected":datetime.now(timezone.utc).isoformat(),
                    "contentType":"rss-excerpt","en":en,"zh":zh})
                seen.add(link)
                report["translated"] += 1
            except Exception as exc:
                report["failed"] += 1
                report["errors"].append({"link":link,"error":str(exc)})
    assert len({x["link"] for x in rows}) == len(rows)
    OUT.write_text(json.dumps(rows,ensure_ascii=False,indent=2),encoding="utf-8")
    REPORT.write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
    print(json.dumps(report,ensure_ascii=False))
    if not report["feeds_ok"] or not rows or report["failed"]:
        raise SystemExit(1)

if __name__ == "__main__":
    main()
