"""Structural publication gate. Human or independent reviewer supplies factual assessment."""
from datetime import date
from urllib.parse import urlsplit
WEIGHTS={"facts":25,"strategy":25,"judgment":20,"business":20,"expression":10}
CATEGORIES={"personnel","energy","maritime","transport","regulatory","security"}
def assess(event,scores,evidence_urls,reviewer,expected_report_date=None):
    errors=[]
    if not reviewer: errors.append("Reviewer identity missing")
    if set(scores)!=set(WEIGHTS) or any(type(scores.get(k)) not in (int,float) or not 0<=scores[k]<=v for k,v in WEIGHTS.items()):
        errors.append("Invalid score dimensions")
        total=None
    else: total=sum(scores.values())
    if event.get("category") not in CATEGORIES: errors.append("Invalid category")
    import re
    if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*",event.get("slug","")): errors.append("Invalid slug")
    try: date.fromisoformat(event["date"])
    except (ValueError,KeyError,TypeError): errors.append("Invalid report date")
    if expected_report_date is not None and event.get("date") != expected_report_date:
        errors.append("Top-level date does not match latest source report date "+str(expected_report_date))
    dates=[]
    for lang in ("zh","en"):
        p=event.get(lang,{})
        for k in ("title","summary","region","body"):
            if not isinstance(p.get(k),str) or not p[k].strip(): errors.append(lang+" missing "+k)
        if len(p.get("title",""))<12 or len(p.get("body",""))<90: errors.append(lang+" insufficient text")
        try: dates.append(date.fromisoformat(p["eventDate"]))
        except (ValueError,KeyError,TypeError): errors.append(lang+" invalid event date")
        urls=p.get("sourceUrls",[])
        if not urls or not set(urls)<=set(evidence_urls): errors.append(lang+" sources not in evidence ledger")
        if any(urlsplit(u).scheme!="https" for u in urls): errors.append(lang+" invalid source")
    if len(dates)==2 and dates[0]!=dates[1]: errors.append("Bilingual event date mismatch")
    if set(event.get("zh",{}).get("sourceUrls",[]))!=set(event.get("en",{}).get("sourceUrls",[])):
        errors.append("Bilingual source set mismatch")
    try:
        if any(d>date.fromisoformat(event["date"]) for d in dates):
            errors.append("Event date later than report date")
    except (ValueError,KeyError,TypeError): pass
    chinese_title=str(event.get("zh",{}).get("title",""))
    english_title=str(event.get("en",{}).get("title",""))
    if len(__import__("re").findall(r"[\u3400-\u9fff]",chinese_title))<4 or chinese_title==english_title:
        errors.append("Chinese headline is untranslated")
    chinese=" ".join(str(event.get("zh",{}).get(k,"")) for k in ("title","summary","body"))
    english=" ".join(str(event.get("en",{}).get(k,"")) for k in ("title","summary","body")).lower()
    # Deterministic domain glossary detects high-impact translation errors.
    if "uranium" in english and ("铀" not in chinese or "钨" in chinese):
        errors.append("Uranium translation mismatch")
    if "tungsten" in english and ("钨" not in chinese or "铀" in chinese):
        errors.append("Tungsten translation mismatch")
    if ("cyberattack" in english or "cybersecurity incident" in english) and "网络" not in chinese:
        errors.append("Cybersecurity event missing in Chinese")

    # Compare explicit percentages, avoiding ambiguous currency and unit conversions.
    from decimal import Decimal
    def percentages(s):
        return {Decimal(n.replace(",","")) for n in re.findall(r"(?<![\d.])([0-9][0-9,]*(?:\.[0-9]+)?)\s*[%％]",s)}
    if percentages(chinese)!=percentages(english):
        errors.append("Bilingual explicit percentage mismatch")
    if total is not None and total<85: errors.append("Quality below threshold")
    return {"passed":not errors,"score":total,"errors":errors,"reviewer":reviewer}
