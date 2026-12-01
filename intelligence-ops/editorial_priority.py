"""Deterministic editorial triage. Scores rank candidates, never establish facts."""
import re
RULES={
"critical":(12,r"\b(kidnap\w*|abduct\w*|hostage\w*|attack\w*|bombing|evacuat\w*|fatal\w*)\b|绑架|袭击|撤离"),
"disruption":(8,r"\b(blockade|closure|shutdown|strike|suspension|outage|cyberattack|protest\w*|sanctions)\b|封锁|停工|罢工"),
"strategic":(10,r"\b(simandou|chagai|nok kundi|reko diq|saindak|siahdik|balochistan)\b|西芒杜|俾路支"),
"industry":(3,r"\b(mining|mine|copper|oil|gas|pipeline|shipping|port|railway|solar|construction|logistics)\b|矿业|油气|港口"),
"personnel":(6,r"\b(chinese|workers|employees|contractors|expatriates)\b|中资|中国公民"),
}
def classify(title):
    hits={k:w for k,(w,p) in RULES.items() if re.search(p,title,re.I)}
    score=sum(hits.values())
    return {"score":score,"signals":sorted(hits),"priority":"P0" if score>=18 else "P1" if score>=10 else "P2" if score>=6 else "P3"}
