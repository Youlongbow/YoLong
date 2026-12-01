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
