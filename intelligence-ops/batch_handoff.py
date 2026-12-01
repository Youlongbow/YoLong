"""Exercise actual publisher on revalidated reviewed drafts in an isolated workspace."""
import json,sqlite3,tempfile,shutil,subprocess
from pathlib import Path
import archive_index
from publish_stage import handoff
ROOT=Path(__file__).resolve().parent.parent
def main():
    index=archive_index.load()
    with sqlite3.connect(ROOT/"intelligence-ops/ledger.sqlite") as db, tempfile.TemporaryDirectory() as tmp:
        dest=Path(tmp)
        shutil.copytree(ROOT/"content",dest/"content")
        inbox=dest/"content/inbox"
        if inbox.exists(): shutil.rmtree(inbox)
        inbox.mkdir()
        slugs=sorted({json.loads(p)["slug"] for p, in db.execute("SELECT d.payload FROM reviewed_drafts d JOIN jobs j ON j.id=d.id WHERE j.stage='REVIEWED'")})
        accepted=[]
        blocked=[]
        for slug in slugs:
            try:
                handoff(db,slug,inbox,index)
                accepted.append(slug)
            except Exception as exc:
                blocked.append({"slug":slug,"error":str(exc)[:200]})
        if accepted:
            subprocess.run(["node",str(ROOT/"scripts/publish-events.mjs")],cwd=dest,check=True)
        verified=[]
        for slug in accepted:
            if (inbox/(slug+".json")).exists(): continue
            if all(sum(r["slug"]==slug for r in json.loads((dest/"content"/("security-"+l+".json")).read_text())["events"])==1 for l in ("zh","en")):
                verified.append(slug)
        report={"attempted":len(slugs),"accepted":len(accepted),"verified":len(verified),"blocked":blocked,"production_writes":0}
        (ROOT/"intelligence-ops/handoff-status.json").write_text(json.dumps(report))
        print(json.dumps(report))
        return int(len(verified)!=len(accepted) or bool(blocked))
if __name__=="__main__": raise SystemExit(main())
