"""Validate the immutable collection snapshot before it reaches the editor."""
import hashlib,json,re

def validate(heartbeat,manifest,raw,expected_run=None):
    run=str(heartbeat.get('run_id',''))
    if expected_run and run!=str(expected_run): raise ValueError('Handoff run mismatch')
    if heartbeat.get('collection_complete') is not True: raise ValueError('Incomplete collection')
    if str(manifest.get('run_id'))!=run: raise ValueError('Manifest run mismatch')
    if manifest.get('sha256')!=hashlib.sha256(raw).hexdigest(): raise ValueError('Handoff digest mismatch')
    rows=json.loads(raw)
    if not isinstance(rows,list) or len(rows)!=manifest.get('count'): raise ValueError('Handoff count mismatch')
    return rows

if __name__=='__main__':
    import sys
    from pathlib import Path
    h,m,p=sys.argv[1:4]
    rows=validate(json.loads(Path(h).read_text()),json.loads(Path(m).read_text()),Path(p).read_bytes(),sys.argv[4] if len(sys.argv)>4 else None)
    print(json.dumps({'validated_candidates':len(rows)}))
