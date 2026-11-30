"""Write a small auditable CI receipt. No credentials, source text or model prompts."""
import json
import os
from pathlib import Path

ROOT=Path(__file__).resolve().parent
OUTPUT=ROOT/"pilot-output"

def read_json(name):
    path=OUTPUT/name
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None

def build():
    source=read_json("source.json")
    draft=read_json("draft.json")
    audit=read_json("audit.json")
    scores=audit.get("scores") if isinstance(audit,dict) else None
    quality=sum(scores.values()) if isinstance(scores,dict) and all(type(v) in (int,float) for v in scores.values()) else None
    publisher=OUTPUT/"publisher-result.txt"
    steps={k:os.environ.get(k,"unknown") for k in ("PILOT_TESTS","PILOT_ANALYSIS","PILOT_ARCHIVE")}
    return {
        "run_id":os.environ.get("GITHUB_RUN_ID"),
        "run_url":"https://github.com/Youlongbow/YoLong/actions/runs/"+os.environ.get("GITHUB_RUN_ID",""),
        "source_retrieved":bool(source),
        "source_url":source.get("url") if source else None,
        "article_date":source.get("reported_date") if source else None,
        "draft_generated":bool(draft),
        "review_recorded":bool(audit),
        "review_quality_score":quality,
        "factual_pass":audit.get("factual_pass") if isinstance(audit,dict) else None,
        "duplicate_pass":audit.get("duplicate_pass") if isinstance(audit,dict) else None,
        "publisher_isolated_pass":steps["PILOT_ARCHIVE"]=="success" and publisher.exists(),
        "production_uploaded":False,
        "steps":steps,
    }

if __name__=="__main__":
    result=build()
    (ROOT/"pilot-status.json").write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps(result,ensure_ascii=False))
