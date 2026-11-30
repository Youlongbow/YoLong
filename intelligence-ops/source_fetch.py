"""Fetch explicitly approved publisher URLs; no automatic redirect following."""
import urllib.request
import urllib.error
import socket
import ipaddress
from urllib.parse import urlsplit
from html.parser import HTMLParser
from datetime import datetime,timezone
import evidence

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs): return None

class Article(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts=[]
        self.meta={}
        self.in_p=False
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=="meta" and a.get("content"):
            self.meta[a.get("property",a.get("name",""))]=a["content"]
        if tag=="p": self.in_p=True
    def handle_endtag(self,tag):
        if tag=="p": self.in_p=False
    def handle_data(self,data):
        if self.in_p and data.strip(): self.parts.append(data.strip())

def fetch(url,approved_hosts):
    u=urlsplit(url)
    if u.scheme!="https" or u.hostname not in approved_hosts or u.username or u.password or u.port not in (None,443):
        raise ValueError("Publisher URL not approved")
    for info in socket.getaddrinfo(u.hostname,443,type=socket.SOCK_STREAM):
        if not ipaddress.ip_address(info[4][0]).is_global: raise ValueError("Nonpublic DNS result")
    opener=urllib.request.build_opener(urllib.request.ProxyHandler({}),NoRedirect())
    req=urllib.request.Request(url,headers={"User-Agent":"RAVEN research collector/1.0","Accept":"text/html"})
    with opener.open(req,timeout=20) as response:
        if response.headers.get_content_type()!="text/html": raise ValueError("HTML required")
        raw=response.read(1000001)
        if len(raw)>1000000: raise ValueError("Page too large")
        html=raw.decode(response.headers.get_content_charset() or "utf-8",errors="replace")
    parser=Article()
    parser.feed(html)
    m=parser.meta
    record={"url":url,"publisher":m.get("og:site_name",u.hostname),"title":m.get("og:title",""),"reported_date":m.get("article:published_time","")[:10],"excerpt":" ".join(parser.parts)[:12000],"retrieved_at":datetime.now(timezone.utc).isoformat()}
    evidence.validate(record)
    return record
