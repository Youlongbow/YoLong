"""Prepare reviewed inbox payloads locally. Never writes production archives."""
import json
import os
from pathlib import Path
from review import assess
def prepare(event,assessment,evidence_urls,destination,expected_report_date=None):
    if assessment.get("factual_pass") is not True or assessment.get("duplicate_pass") is not True:
        raise ValueError("Independent factual and duplicate review required")
    result=assess(event,assessment.get("scores",{}),evidence_urls,"ai-review",expected_report_date=expected_report_date)
    if not result["passed"]: raise ValueError("; ".join(result["errors"]))
    directory=Path(destination)
    directory.mkdir(parents=True,exist_ok=True)
    path=directory/(event["slug"]+".json")
    payload=json.dumps(event,ensure_ascii=False,indent=2)+"\n"
    if path.exists():
        if path.read_text()==payload: return path
        raise FileExistsError("Conflicting pending slug: "+event["slug"])
    with path.open("x",encoding="utf-8") as f:
        f.write(payload)
    return path
