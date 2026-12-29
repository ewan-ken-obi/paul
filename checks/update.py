# A new version reaches a device the second time it is opened, also when the host lets browsers keep pages for ten minutes, as GitHub does.
import sys, os, shutil, threading, http.server, re; sys.path.insert(0,'/home/claude/site')
from shot import *
D='/tmp/upd'; shutil.rmtree(D,ignore_errors=True); shutil.copytree('/home/claude/site/out/site',D); bad=0
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=D,**k)
    def end_headers(s): s.send_header('Cache-Control','max-age=600'); super().end_headers()
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',4195),H); threading.Thread(target=srv.serve_forever,daemon=True).start(); URL='http://127.0.0.1:4195/'
def ok(c,m,x=None):
    global bad
    if not c: bad+=1; print('FAIL',m,x)
def put(mark):
    h=open('/home/claude/site/out/site/index.html').read().replace('</title>',' '+mark+'</title>',1); open(D+'/index.html','w').write(h); s=open('/home/claude/site/out/site/sw.js').read(); open(D+'/sw.js','w').write(re.sub(r"paul-[0-9a-f]{10}",'paul-'+mark.ljust(10,'0'),s,count=1))
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=EXE); c=b.new_context(); mark=lambda p:re.search(r'<title>([^<]*)',p.content()).group(1)
    def visit():
        p=c.new_page(); p.goto(URL); p.wait_for_timeout(1500); m=mark(p); p.wait_for_timeout(1200); p.close(); return m
    put('aa'); first=visit(); ok('aa' in first,'first version opens',first); put('bb'); one=visit(); two=visit(); ok('bb' in two,'the second opening shows the new version',[one,two])
    c.set_offline(True); off=visit(); ok('bb' in off,'and it is the one kept for no signal',off); b.close()
print('update:',3,'checks,',bad,'failed')
