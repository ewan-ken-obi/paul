import sys; sys.path.insert(0,'/home/claude/site')
from shot import *
srv,url=serve()
try:
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=EXE)
        # laptop
        p=page(b,1280,900); p.goto(url); p.wait_for_timeout(700)
        p.keyboard.press('n'); p.wait_for_timeout(100); p.keyboard.type('Call Dana about the travel line thursday at 2pm'); p.wait_for_timeout(200); p.screenshot(path=OUT+'w1.png')
        p.keyboard.press('Enter'); p.wait_for_timeout(300); p.screenshot(path=OUT+'w2.png')
        p.get_by_role('button',name='Friday').first.click(); p.wait_for_timeout(500); p.screenshot(path=OUT+'w3.png')
        p.get_by_text('Reply to the registrar about the room change',exact=True).first.click(); p.wait_for_timeout(700); p.screenshot(path=OUT+'w4.png')
        print('editor errs',p.errs[-4:])
        p.keyboard.press('Escape'); p.wait_for_timeout(400)
        p.get_by_role('button',name='Write to Priya').click(); p.wait_for_timeout(600); p.screenshot(path=OUT+'w5.png'); p.keyboard.press('Escape'); p.wait_for_timeout(300)
        p.goto(url+'#project/p1'); p.wait_for_timeout(400); p.get_by_role('button',name='Ask Claude for the steps').click(); p.wait_for_timeout(500); p.screenshot(path=OUT+'w6.png'); print(p.errs[-4:]); p.context.close()
        # phone
        p=page(b,390,844,touch=True,scale=2); p.goto(url); p.wait_for_timeout(700)
        p.get_by_label('Tell Paul').tap(); p.keyboard.type('Dana owes me the travel line by friday'); p.wait_for_timeout(200); p.screenshot(path=OUT+'m1.png'); p.keyboard.press('Enter'); p.wait_for_timeout(300); p.screenshot(path=OUT+'m2.png')
        p.get_by_role('checkbox',name='Done: Send the budget page to the grants office').first.tap(force=True); p.wait_for_timeout(500); p.screenshot(path=OUT+'m3.png')
        p.wait_for_timeout(300); p.get_by_text('Call the plumber about the upstairs tap',exact=True).first.tap(); p.wait_for_timeout(800); p.screenshot(path=OUT+'m4.png'); print('phone errs',p.errs[-6:]); p.context.close()
        # dark
        p=page(b,1280,900,dark=True); p.goto(url); p.wait_for_timeout(700); p.screenshot(path=OUT+'k1.png'); p.context.close()
        p=page(b,390,844,dark=True,touch=True,scale=2); p.goto(url+'#calendar'); p.wait_for_timeout(700); p.screenshot(path=OUT+'k2.png'); p.context.close()
        b.close()
finally: srv.terminate()
from PIL import Image
def side(names,out):
    ims=[Image.open(OUT+n+'.png').convert('RGB') for n in names]; o=Image.new('RGB',(sum(i.width for i in ims)+20*(len(ims)-1),max(i.height for i in ims)),'#888'); x=0
    for i in ims: o.paste(i,(x,0)); x+=i.width+20
    o.save(OUT+out)
side(['w1','w2'],'W1.png'); side(['w3','w4'],'W2.png'); side(['w5','w6'],'W3.png'); side(['m1','m2','m3','m4'],'M.png'); side(['k1','k2'],'K.png')
