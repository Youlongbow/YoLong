"""Score measured operational ratios only; unknown metrics remain unknown."""
import math
WEIGHTS={"delivery":20,"execution":15,"coverage":10,"recall":15,"publication":10,"timeliness":10,"recovery":10,"bilingual":5,"backlog":5}
def score(metrics):
    rows={}
    for name,weight in WEIGHTS.items():
        value=metrics.get(name)
        if value is not None and (isinstance(value,bool) or not isinstance(value,(int,float)) or not math.isfinite(value) or not 0<=value<=1):
            raise ValueError("Invalid ratio: "+name)
        rows[name]={"weight":weight,"ratio":value,"points":round(value*weight,4) if value is not None else None}
    known=sum(r["weight"] for r in rows.values() if r["points"] is not None)
    earned=sum(r["points"] for r in rows.values() if r["points"] is not None)
    return {"metrics":rows,"measured_weight":known,"earned_points":round(earned,4),"score":round(earned,4) if known==100 else None,"unknown_weight":100-known}
def from_heartbeat(h):
    planned=h.get("planned")
    successful=h.get("successful")
    execution=successful/planned if isinstance(planned,int) and planned>0 and isinstance(successful,int) else None
    return score({"execution":execution})
