"""Conservative pre-AI duplicate screening; never suppress a newer source revision."""
def archived_source(record,index):
    date=record.get("updated_date") or record["reported_date"]
    matches=[slug for slug,row in index["en"].items() if record["url"] in row.get("sourceUrls",[]) and row["date"]>=date]
    return matches[0] if len(matches)==1 else None
