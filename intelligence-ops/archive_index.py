"""Read-only bilingual archive index; never writes production archives."""
import json
from pathlib import Path
import re
import unicodedata
ROOT=Path(__file__).resolve().parent.parent
def load():
    result={}
    for lang in ("zh","en"):
        rows=json.loads((ROOT/"content"/("security-"+lang+".json")).read_text())["events"]
        index={r["slug"]:r for r in rows}
        if len(index)!=len(rows): raise ValueError("Duplicate "+lang+" slug")
        result[lang]=index
    if result["zh"].keys()!=result["en"].keys(): raise ValueError("Bilingual mismatch")
    for slug,row in result["zh"].items():
        if row["date"]!=result["en"][slug]["date"]: raise ValueError("Date mismatch "+slug)
    return result
def tokens(s):
    return set(re.findall(r"[a-z0-9]+|[\u3400-\u9fff]",unicodedata.normalize("NFKC",s).lower()))
def suggest(title,source_urls,index,limit=8):
    query=tokens(title)
    urls=set(source_urls)
    matches=[]
    for slug,row in index["en"].items():
        t=tokens(row.get("title",""))
        similarity=len(t&query)/max(1,len(t|query))
        exact=bool(urls & set(row.get("sourceUrls",[])))
        if exact or similarity>=0.15:
            matches.append({"slug":slug,"score":1.0 if exact else similarity,"source_overlap":exact,"date":row["date"]})
    return sorted(matches,key=lambda x:(-x["score"],x["slug"]))[:limit]
