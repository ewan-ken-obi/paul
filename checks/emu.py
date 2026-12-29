import json, os, subprocess, sys, tempfile
from playwright.sync_api import sync_playwright
R="/opt/frame-emulator/sets/c3b130b4c35bcc9991b74068396f6b87fcb8532cceac7c38df1741c13e0f0c05"
os.environ["NO_PROXY"]="127.0.0.1,localhost"; os.environ["WS_NO_BUFFER_UTIL"]=os.environ["WS_NO_UTF_8_VALIDATE"]="1"
out=tempfile.mkdtemp(prefix="look-",dir="/opt/frame-emulator/run")
sv=subprocess.Popen(["/usr/local/bin/frame-emulator","serve","/home/claude/site/out/claude","--shell-dir",R+"/shell","--runtime-dir",R+"/runtime",*sys.argv[1:]],stdout=subprocess.PIPE,text=True)
try:
    l=sv.stdout.readline()
    if not l: sys.exit('no start')
    rd=json.loads(l)
    with sync_playwright() as pw:
        b=pw.chromium.connect_over_cdp(rd["cdp"]); p=b.contexts[0].new_page(); errs=[]
        p.on("pageerror",lambda e:errs.append('ERR '+str(e)[:300])); p.on("console",lambda m:m.type=="error" and errs.append(m.text[:200]))
        p.goto(rd["shellUrl"]); p.wait_for_timeout(9000); fr=lambda:next(x for x in p.frames if x.url.startswith(rd["contentOrigin"]+"/_f/")); f=fr()
        def shot(n): p.screenshot(path=f"{out}/{n}.png"); print(f"{out}/{n}.png")
        shot('1'); f.get_by_role('button',name='Start my own').click(timeout=5000); p.wait_for_timeout(1200); t=f.get_by_label('Tell Paul',exact=True).first
        for x in ('Call the plumber friday','New project: Spring garden by May 1','Order the seeds #garden','Renew the passport'): t.fill(x); t.press('Enter'); p.wait_for_timeout(250)
        p.wait_for_timeout(1500); shot('2'); print('MAIN',f.locator('main').inner_text()[:300].replace('\n',' | '))
        p.reload(); p.wait_for_timeout(8000); f=fr(); print('AFTER RELOAD',f.locator('main').inner_text()[:300].replace('\n',' | ')); shot('3')
        f.get_by_role('link',name='Settings').click(); p.wait_for_timeout(500); g=f.get_by_role('button',name='Connect Google'); print('google button',g.count()); g.count() and (g.click(),p.wait_for_timeout(4000),shot('4')); print('SETTINGS',f.locator('main').inner_text()[:200].replace('\n',' | '))
        print([x for x in errs if 'webrtc' not in x][:10])
finally:
    sv.terminate(); sv.wait(timeout=10)
