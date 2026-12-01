"""Editorial analysis requirements; not an automated threat prediction model."""
from editorial_priority import classify
def guidance(title):
    signals=classify(title)["signals"]
    domains=[]
    if "critical" in signals or "personnel" in signals: domains.append("Personnel safety, duty of care, travel continuity")
    if "disruption" in signals: domains.append("Operational interruption, access, logistics, contingency arrangements")
    if "industry" in signals: domains.append("Production, supply chain, contractor and asset continuity")
    if "strategic" in signals: domains.append("Project-specific exposure and verified stakeholder developments")
    return {"domains_to_check":domains,"requirements":["Attribute confirmed facts to evidence and distinguish allegations.","Explain which business activities are affected and why; separate observed effects from conditional implications.","Identify observable developments that would change the assessment.","Recommend proportionate protective or continuity measures tied to the evidence.","Avoid invented risk ratings, tactical speculation, generic filler and unsupported forecasts."]}
