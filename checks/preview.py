import sys; sys.path.insert(0,'/home/claude/site')
from shot import *
from PIL import Image
srv,url=serve(port=4190)
try:
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=EXE)
        p=page(b,1280,1010,scale=2); p.goto(url); p.wait_for_timeout(700); p.screenshot(path=OUT+'pv-d.png')
        c=b.new_context(viewport={'width':402,'height':874},device_scale_factor=2.5,has_touch=True,is_mobile=True,timezone_id='America/Chicago'); q=c.new_page(); q.add_init_script("delete window.webkitSpeechRecognition;delete window.SpeechRecognition"); q.goto(url); q.wait_for_timeout(600); q.screenshot(path=OUT+'pv-p1.png'); q.evaluate("scrollTo(0,560)"); q.wait_for_timeout(200); q.screenshot(path=OUT+'pv-p2.png'); b.close()
finally: srv.terminate()
d=Image.open(OUT+'pv-d.png').convert('RGB'); ps=[Image.open(OUT+n).convert('RGB') for n in('pv-p1.png','pv-p2.png')]; h=d.height
ps=[i.resize((round(i.width*h/i.height),h)) for i in ps]; g=56
o=Image.new('RGB',(d.width+sum(i.width for i in ps)+g*4,h+g*2),'#dfe5e1'); x=g
for i in [d]+ps: o.paste(i,(x,g)); x+=i.width+g
o=o.resize((o.width//2,o.height//2),Image.LANCZOS); o.save('/home/claude/site/out/pack/Paul preview.png',optimize=True); print(o.size)
