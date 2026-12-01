"""Read-only Cloudflare D1 capability probe; never provisions or writes."""
import json, os, urllib.request, urllib.error
from pathlib import Path
ROOT=Path(__file__).resolve().parent
def main():
    account=os.environ.get("RAVEN_CF_ACCOUNT_ID","")
    token=os.environ.get("RAVEN_CF_D1_TOKEN","")
    result={"read_access":False,"database_found":False,"database_count":None}
    if not account or not token:
        result["reason"]="Missing credentials"
    else:
        try:
            req=urllib.request.Request("https://api.cloudflare.com/client/v4/accounts/"+account+"/d1/database",headers={"Authorization":"Bearer "+token,"Accept":"application/json"})
            with urllib.request.urlopen(req,timeout=20) as response:
                data=json.load(response)
            result["read_access"]=data.get("success") is True
            databases=data.get("result") or []
            result["database_count"]=len(databases)
            result["database_found"]=any(d.get("name")=="raven-intelligence" for d in databases)
        except urllib.error.HTTPError as exc:
            result["reason"]="HTTP "+str(exc.code)
        except Exception as exc:
            result["reason"]=type(exc).__name__
    (ROOT/"d1-capability.json").write_text(json.dumps(result,indent=2))
    print(json.dumps(result))
if __name__=="__main__": main()
