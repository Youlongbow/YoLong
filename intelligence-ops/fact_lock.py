"""Immutable source anchors for editorial prompts; extracted tokens are not verified claims."""
import re,hashlib,json
from datetime import date
import evidence
def anchors(record):
    evidence.validate(record)
    text=record["title"]+"\n"+record["excerpt"]
    numbers=[]
    for m in re.finditer(r"(?<!\w)\d[\d,]*(?:\.\d+)?(?:\s?%|\s+(?:million|billion|tonnes|tons|km|workers|days))?",text,re.I):
        numbers.append({"literal":m.group(),"context":text[max(0,m.start()-65):m.end()+65]})
    return {"url":record["url"],"publisher":record["publisher"],"source_title":record["title"],"reported_date":record["reported_date"],"updated_date":record.get("updated_date"),"date_source":record.get("reported_date_source"),"numeric_mentions":numbers[:80],"content_sha256":hashlib.sha256(text.encode()).hexdigest()}
def build(records):
    if not records: raise ValueError("Evidence required")
    return [anchors(r) for r in records]
