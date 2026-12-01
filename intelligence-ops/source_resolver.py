"""Extract explicit original URLs; opaque Google tokens remain search-required."""
import base64,re
from urllib.parse import urlsplit,urlunsplit,parse_qsl,urlencode

def canonical(url):
    u=urlsplit(url)
    if u.scheme not in ('https','http') or not u.hostname or u.username or u.password:raise ValueError('Invalid publisher URL')
    query=[(k,v) for k,v in parse_qsl(u.query,keep_blank_values=True) if not k.lower().startswith('utm_') and k.lower() not in ('oc','fbclid','gclid','msclkid')]
    return urlunsplit((u.scheme,u.netloc,u.path,urlencode(sorted(query)),''))

def resolve(url):
    u=urlsplit(url)
    if u.hostname!='news.google.com':return {'url':canonical(url),'method':'direct','verified':False}
    token=u.path.rstrip('/').split('/')[-1]
    try:raw=base64.urlsafe_b64decode(token+'='*(-len(token)%4))
    except (ValueError,TypeError):raw=b''
    candidates=[]
    for match in re.finditer(rb'https://[^\x00-\x20\x7f-\xff"<>]+',raw):
        try:
            value=canonical(match.group().decode())
            if urlsplit(value).hostname!='news.google.com':candidates.append(value)
        except (ValueError,UnicodeError):pass
    candidates=list(dict.fromkeys(candidates))
    if len(candidates)==1:return {'url':candidates[0],'method':'embedded-url','verified':False}
    return {'url':None,'method':'headline-search-required','verified':False,'discoveryUrl':url}
