"""Conservative archive identity checks; materiality still requires factual review."""
def validate(event,index):
    slug=event["slug"]
    old=index["en"].get(slug)
    urls=set(event["en"]["sourceUrls"])
    for other,row in index["en"].items():
        if other!=slug and urls.intersection(row.get("sourceUrls",[])):
            raise ValueError("Existing source belongs to another archive slug: "+other)
    if old:
        if event["date"]<=old["date"]:
            raise ValueError("Update must advance report date")
        for lang in ("zh","en"):
            previous=index[lang][slug]
            if previous.get("eventDate") and event[lang]["eventDate"]!=previous["eventDate"]:
                raise ValueError("Update changed original event date")
    return True

def merge_sources(event,index,current_urls):
    """Preserve published historical links, never authorize invented links."""
    from copy import deepcopy
    from urllib.parse import urlsplit
    validate(event,index)
    merged=deepcopy(event)
    current=set(current_urls)
    if not current: raise ValueError("Current evidence required")
    historical=set()
    for lang in ("zh","en"):
        historical.update(index[lang].get(event["slug"],{}).get("sourceUrls",[]))
    allowed=current|historical
    for lang in ("zh","en"):
        supplied=set(event[lang]["sourceUrls"])
        if not supplied<=allowed or not supplied.intersection(current):
            raise ValueError("Missing current evidence or unauthorized historical source")
    if any(urlsplit(u).scheme!="https" or not urlsplit(u).hostname for u in allowed):
        raise ValueError("Invalid archived source URL")
    for lang in ("zh","en"):
        merged[lang]["sourceUrls"]=sorted(allowed)
    return merged,sorted(allowed)
