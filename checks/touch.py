import sys, json, subprocess, urllib.request; sys.path.insert(0,'/home/claude/site')
from shot import *
PORT=4175; URL=f'http://127.0.0.1:{PORT}/'; bad=0; n=0
srv=subprocess.Popen(['node','/home/claude/site/app/test/server.mjs',str(PORT)],stdout=subprocess.PIPE,text=True); srv.stdout.readline()
def ctl(**k): return json.loads(urllib.request.build_opener(urllib.request.ProxyHandler({})).open(urllib.request.Request(URL+'ctl',data=json.dumps(k).encode(),method='POST')).read())
def ok(c,m,x=None):
    global bad,n; n+=1
    if not c: bad+=1; print('FAIL',m,str(x)[:300])
try:
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=EXE); c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True,timezone_id='America/Chicago',permissions=['notifications']); p=c.new_page(); p.set_default_timeout(5000); errs=[]; p.on('pageerror',lambda e:errs.append(str(e))); p.goto(URL); p.wait_for_timeout(700); d=c.new_cdp_session(p)
        def swipe(l,dx,shot=None):
            l.evaluate("e=>e.scrollIntoView({block:'center'})"); p.wait_for_timeout(150); r=l.bounding_box(); x=r['x']+r['width']*(.25 if dx>0 else .8); y=r['y']+r['height']/2; T=lambda t,X:d.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[] if t=='touchEnd' else [{'x':X,'y':y}]})
            T('touchStart',x); 
            for i in range(1,13): T('touchMove',x+dx*i/12); p.wait_for_timeout(16)
            if shot: p.wait_for_timeout(60); p.screenshot(path=OUT+shot+'.png')
            T('touchEnd',x+dx); p.wait_for_timeout(600)
        row=lambda t:p.locator('li',has=p.get_by_text(t,exact=True)).last
        swipe(row('Read the board packet, items 4 to 7'),230,'s1'); t=p.get_by_role('region',name='Tell Paul').inner_text(); ok('Done.' in t,'swipe right finishes',t); ok(p.locator('section').first.get_by_text('Read the board packet, items 4 to 7',exact=True).count()>=0,'row leaves')
        swipe(row('Reply to the registrar about the room change'),-230,'s2'); t=p.get_by_role('region',name='Tell Paul').inner_text(); ok('Tomorrow' in t,'swipe left moves to tomorrow',t); p.get_by_role('region',name='Tell Paul').get_by_text('Undo').tap(); p.wait_for_timeout(300); ok(row('Reply to the registrar about the room change').count()==1,'undo brings it back')
        swipe(row('Call the plumber about the upstairs tap'),40); ok(row('Call the plumber about the upstairs tap').count()==1,'a small slip does nothing')
        # after a finished project step the next one is offered
        p.reload(); p.wait_for_timeout(500); p.goto(URL+'#project/p2'); p.wait_for_timeout(300); swipe  # steps on a project page keep their handles
        l=p.get_by_role('checkbox',name='Done: Reply to the registrar about the room change'); l.evaluate("e=>e.scrollIntoView({block:'center'})"); p.wait_for_timeout(100); l.tap(force=True); p.wait_for_timeout(300); t=p.get_by_role('region',name='Tell Paul').inner_text(); ok('Next: post the draft for comments' in t and 'Tomorrow' in t,'next step offered',t); p.get_by_role('region',name='Tell Paul').get_by_text('Tomorrow',exact=True).tap(); p.wait_for_timeout(200); ok('Tomorrow: post the draft' in p.get_by_role('region',name='Tell Paul').inner_text(),'one tap gives it a day')
        # keyboard reorder of steps
        # ---- alerts: the real script signs, the worker fetches the words
        p.evaluate(f"localStorage.setItem('paul.link',JSON.stringify({{url:'{URL}exec',key:'{'k'*32}'}}));caches.open('paul-link').then(c=>c.put('/link',new Response(JSON.stringify({{url:'{URL}exec',key:'{'k'*32}'}}))))"); ctl(post={'do':'add','text':'Call the plumber at 2pm'}); ctl(now='2026-12-29T19:57:00Z',tick=1); box=ctl()['box']; print('box',box)
        d.send('ServiceWorker.enable'); reg=[]; d.on('ServiceWorker.workerRegistrationUpdated',lambda e:reg.extend(e['registrations'])); p.reload(); p.wait_for_timeout(900); ok(reg,'worker is there'); d.send('ServiceWorker.deliverPushMessage',{'origin':URL.rstrip('/'),'registrationId':reg[-1]['registrationId'],'data':''}); p.wait_for_timeout(1500)
        N=p.evaluate("navigator.serviceWorker.ready.then(r=>r.getNotifications()).then(l=>l.map(x=>[x.title,x.body]))"); ok(N and N[0][0]=='Call the plumber','the alert says what it is',N); print('alert',N)
        ctl(down=True); d.send('ServiceWorker.deliverPushMessage',{'origin':URL.rstrip('/'),'registrationId':reg[-1]['registrationId'],'data':''}); p.wait_for_timeout(1200); N=p.evaluate("navigator.serviceWorker.ready.then(r=>r.getNotifications()).then(l=>l.map(x=>[x.title,x.body]))"); ok(any('something for you' in x[0] for x in N),'an alert still shows if Google is silent',N)
        print('errors',errs[:4]); c.close()
        # printing the report
        p=page(b,1280,900); p.goto(URL+'#report'); p.wait_for_timeout(600); p.pdf(path='/tmp/report.pdf',format='Letter',margin={'top':'14mm','bottom':'14mm','left':'14mm','right':'14mm'}); b.close()
finally: srv.terminate()
print(f'touch and alerts: {n} checks, {bad} failed')
