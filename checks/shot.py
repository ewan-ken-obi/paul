import sys, subprocess, time, os
from playwright.sync_api import sync_playwright
EXE='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'
OUT='/home/claude/site/shots/'
def serve(d='/home/claude/site/out/site', port=4170):
    p=subprocess.Popen(['python3','-m','http.server',str(port),'-d',d,'--bind','127.0.0.1'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(.6); return p,f'http://127.0.0.1:{port}/'
def page(b,w,h,dark=False,touch=False,scale=1,ua=None,**k):
    c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=scale,color_scheme='dark' if dark else 'light',has_touch=touch,is_mobile=touch,timezone_id='America/Chicago',locale='en-US',user_agent=ua,**k) if ua else b.new_context(viewport={'width':w,'height':h},device_scale_factor=scale,color_scheme='dark' if dark else 'light',has_touch=touch,is_mobile=touch,timezone_id='America/Chicago',locale='en-US',**k)
    p=c.new_page(); p.errs=[]
    p.on('pageerror',lambda e:p.errs.append('ERR '+str(e)[:400])); p.on('console',lambda m:p.errs.append(m.type+' '+m.text[:300]) if m.type in('error','warning') else None); return p
if __name__=='__main__':
    names=sys.argv[1:] or ['today']; srv,url=serve()
    try:
        with sync_playwright() as pw:
            b=pw.chromium.launch(executable_path=EXE)
            for n in names:
                for tag,w,h,t,s in (('d',1280,900,False,1),('p',390,844,True,2)):
                    p=page(b,w,h,touch=t,scale=s); p.goto(url+'#'+n); p.wait_for_timeout(900); p.screenshot(path=f'{OUT}{n.replace("/","_")}-{tag}.png',full_page=False); 
                    if '--full' in os.environ.get('X',''): p.screenshot(path=f'{OUT}{n.replace("/","_")}-{tag}-full.png',full_page=True)
                    print(n,tag,'scrollW',p.evaluate('document.documentElement.scrollWidth'),p.errs[:6]); p.context.close()
            b.close()
    finally: srv.terminate()
