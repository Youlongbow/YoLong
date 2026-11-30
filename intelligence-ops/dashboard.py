"""Generate a private static operational dashboard from measured brief data."""
import html
import json
import sys
from pathlib import Path
def render(data):
    esc=lambda x:html.escape(str(x))
    metrics=data.get("metrics",{})
    rows="".join("<tr><th>"+esc(k)+"</th><td>"+esc("未测量" if v is None else v)+"</td></tr>" for k,v in metrics.items() if not isinstance(v,(dict,list)))
    stages="".join("<tr><th>"+esc(k)+"</th><td>"+esc(v)+"</td></tr>" for k,v in data.get("stages",{}).items())
    failures="".join("<li>"+esc(x)+"</li>" for x in data.get("failures",[]))
    return '<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>RAVEN Operations</title><style>body{background:#101216;color:#eee;font:16px system-ui;margin:5vw}table{border-collapse:collapse;width:100%}td,th{text-align:left;padding:12px;border-bottom:1px solid #444}h1{letter-spacing:2px}li{overflow-wrap:anywhere}</style><h1>RAVEN / 运营监测</h1><p>测试数据 · 非正式交付回执</p><h2>运行指标</h2><table>'+rows+'</table><h2>处理阶段</h2><table>'+stages+'</table><h2>故障记录</h2><ul>'+failures+'</ul></html>'
if __name__=="__main__":
    Path(sys.argv[2]).write_text(render(json.loads(Path(sys.argv[1]).read_text())),encoding="utf-8")
