import sys, subprocess, json, time, base64, urllib.request, re
sys.path.insert(0,'/home/claude/site')
from shot import page, EXE, OUT
from playwright.sync_api import sync_playwright
PORT=4171; URL=f'http://127.0.0.1:{PORT}/'; EXEC=URL+'exec'; KEY='k'*32
srv=subprocess.Popen(['node','/home/claude/site/app/test/server.mjs',str(PORT)],stdout=subprocess.PIPE,text=True); srv.stdout.readline()
def ctl(**k):
    r=urllib.request.Request(URL+'ctl',data=json.dumps(k).encode(),method='POST'); return json.loads(urllib.request.build_opener(urllib.request.ProxyHandler({})).open(r).read())
bad=0; n=0
def ok(c,m,x=None):
    global bad,n; n+=1
    if not c: bad+=1; print('FAIL',m,'' if x is None else str(x)[:300])
IP='Mozilla/5.0 (iPhone; CPU iPhone OS 26_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Mobile/15E148 Safari/604.1'
NOW='2026-12-29T13:45:00Z'
def tell(p,t): p.get_by_label('Tell Paul').fill(t); p.keyboard.press('Enter'); p.wait_for_timeout(60)
def mid(l):
    l.evaluate("e=>e.scrollIntoView({block:'center'})"); l.page.wait_for_timeout(120); return l
def pokesync(p): p.evaluate("dispatchEvent(new Event('online'))"); p.wait_for_timeout(500)
def store(p): return json.loads(p.evaluate("localStorage.getItem('paul.v1')") or 'null')
import atexit; atexit.register(srv.terminate)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=EXE)
    # ---------- laptop, first run
    p=page(b,1280,900); p.set_default_timeout(5000); p.clock.install(time=NOW); p.goto(URL); p.wait_for_timeout(500)
    ok(p.get_by_text('A made-up day').count()==1,'sample shows first'); p.get_by_role('button',name='Start my own').click(); p.wait_for_timeout(200)
    ok(p.get_by_text('Say it in your own words').count()==1,'examples on an empty list'); ok('Good morning.' in p.inner_text('h1'),'greeting',p.inner_text('h1'))
    p.get_by_text('Dana owes me the travel line',exact=True).click(); p.wait_for_timeout(100); ok(p.get_by_label('Tell Paul').input_value()=='Dana owes me the travel line','example fills the field'); p.keyboard.press('Enter'); p.wait_for_timeout(100)
    for t in ['Send the budget page by yesterday','Call the plumber at 1pm','New project: Spring grant by May 1','Write the two-page summary #spring by Jan 6','Renew the passport','Water the plants every Monday','Book a table for Friday at 7','note: letters must be on letterhead #spring','Buy sandpaper someday','Read the board packet today']: tell(p,t)
    p.wait_for_timeout(300); s=store(p); ok(len(s['items'])==10 and len(s['projects'])==1,'ten entries and a project',[len(s['items']),len(s['projects'])]); by={i['text']:i for i in s['items']}
    ok(by['Call the plumber']['time']=='13:00' and by['Call the plumber']['day']=='2026-12-29','time read',by['Call the plumber']); ok(by['Write the two-page summary']['due']=='2027-01-06' and by['Write the two-page summary']['project'],'project and deadline',by['Write the two-page summary']); ok(by['Travel line']['state']=='waiting' and by['Travel line']['who']=='Dana' if 'Travel line' in by else False,'waiting read',list(by)); ok(by['Water the plants']['rep']=='week','repeat')
    p.reload(); p.wait_for_timeout(500); ok(len(store(p)['items'])==10 and p.get_by_text('Read the board packet').count()>0,'kept after reload'); p.screenshot(path=OUT+'e1.png')
    # a file opened by its own address shows itself, and never takes the place of the page
    p.wait_for_timeout(1200); p.goto(URL+'manifest.webmanifest'); p.wait_for_timeout(500); ok('start_url' in p.content(),'a file opens as itself',p.content()[:160]); p.goto('about:blank'); p.goto(URL); p.wait_for_timeout(600); ok(p.get_by_text('Read the board packet').count()>0,'and the page is still the page',p.content()[:160]); p.goto('about:blank'); p.goto(URL); p.wait_for_timeout(600)
    # ---------- no signal: the page itself opens from the saved copy
    p.wait_for_timeout(1500); p.context.set_offline(True); p.reload(); p.wait_for_timeout(600); ok(p.get_by_text('Read the board packet').count()>0,'opens with no signal'); tell(p,'Added with no signal friday'); p.wait_for_timeout(200); ok(any(i['text']=='Added with no signal' for i in store(p)['items']),'adds with no signal'); p.context.set_offline(False)
    # ---------- connect
    p.goto(URL+'#settings'); p.wait_for_timeout(300); F=lambda x:x.get_by_label('Link from Paul\u2019s mail'); B=lambda x:x.get_by_role('button',name='Connect',exact=True)
    F(p).fill('https://example.com/x'); B(p).click(); p.wait_for_timeout(300); ok(p.get_by_text('That is not the link from Paul\u2019s mail').count()>=1,'a wrong link is explained',p.inner_text('main')[:300]); F(p).fill(EXEC); B(p).click(); p.wait_for_timeout(300); ok(p.get_by_text('That is the web app link').count()>=1,'the web app link pasted here is explained')
    p.evaluate("navigator.clipboard.writeText=async t=>{window.__clip=t}"); ok(re.fullmatch(r'https://docs\.google\.com/spreadsheets/d/[\w-]{30,}/copy',p.get_by_role('link',name='Copy the Sheet').get_attribute('href') or ''),'the ready-made Sheet is offered first'); p.get_by_text('Or paste the script by hand').click(); p.wait_for_timeout(100); p.get_by_role('button',name='Copy the script').click(); p.wait_for_timeout(200); w=p.evaluate('window.__clip'); ok(w and 'function setUp()' in w and '__SITE__' not in w and '__KEY__' not in w and "Paul's rules" in w,'the script is copied whole, with nothing secret in it',(w or '')[:200])
    said=urllib.request.build_opener(urllib.request.ProxyHandler({})).open(EXEC).read().decode(); L=re.search(r'#connect/[\w-]+',ctl()['mail'][-1]['body']); ok('mailed' in said and L,'opening the web app link sends the mail',said); L=L.group(0) if L else ''
    F(p).fill('https://pat.github.io/paul/'+L); B(p).click(); p.wait_for_timeout(1200); d=ctl(); ok(len([r for r in d['list'][1:] if r and r[0]])==11,'list is in the Sheet',len(d['list'])); ok(p.get_by_text('Connected to Google.').count()==1,'says connected',p.inner_text('main')[:300]); p.screenshot(path=OUT+'e2.png',full_page=True)
    link=p.evaluate("localStorage.getItem('paul.link')"); ok(link and json.loads(link)=={'url':EXEC,'key':KEY},'link kept',link)
    p.goto(URL+'#today'); p.wait_for_timeout(300); ok(p.get_by_text('Registrar meeting').count()>0,'calendar on the day'); p.screenshot(path=OUT+'e3.png',full_page=True)
    # ---------- iPhone, through the code on the computer
    packed=base64.urlsafe_b64encode(json.dumps([EXEC,KEY],separators=(',',':')).encode()).decode().rstrip('=')
    c=b.new_context(viewport={'width':402,'height':874},device_scale_factor=2,has_touch=True,is_mobile=True,user_agent=IP,timezone_id='America/Chicago',locale='en-US'); q=c.new_page(); q.set_default_timeout(5000); q.errs=[]; q.on('pageerror',lambda e:q.errs.append(str(e))); q.clock.install(time=p.evaluate('Date.now()')/1000); q.goto(URL); q.wait_for_timeout(500); ok(q.get_by_text('Add to Home Screen').count()>=1,'Safari is told to add to the Home Screen'); q.screenshot(path=OUT+'e4.png')
    q.goto('about:blank'); q.goto(URL+L); q.wait_for_timeout(500); ok('Your list is ready' in q.inner_text('h1') and q.get_by_text('Add to Home Screen').count()>=1,'the mail opens the right page on the phone',q.inner_text('main')[:300]); q.screenshot(path=OUT+'e4b.png'); q.get_by_role('button',name='Use it here in the browser instead').tap(); q.wait_for_timeout(1300); ok(q.get_by_text('Read the board packet').count()>0,'phone has the list',q.inner_text('main')[:200]); q.screenshot(path=OUT+'e5.png',full_page=True)
    # a change on the phone reaches the laptop, and back
    mid(q.get_by_role('checkbox',name='Done: Read the board packet').first).tap(force=True); q.wait_for_timeout(1800); pokesync(p); ok({i['text']:i for i in store(p)['items']}['Read the board packet']['state']=='done','done on phone reaches laptop')
    tell(p,'From the laptop today'); p.wait_for_timeout(1700); pokesync(q); ok(q.get_by_text('From the laptop',exact=True).count()>0,'laptop reaches phone')
    # both change the same thing: the later one stays
    p.context.set_offline(True); p.evaluate("1"); p.get_by_text('From the laptop',exact=True).first.click(); p.wait_for_timeout(500); p.get_by_label('Task',exact=True).fill('From the laptop, older words'); p.keyboard.press('Escape'); p.wait_for_timeout(300); q.clock.run_for(3000); p.clock.run_for(100)
    q.get_by_text('From the laptop',exact=True).first.tap(); q.wait_for_timeout(700); q.get_by_label('Task',exact=True).fill('From the phone, newer words'); q.keyboard.press('Escape'); q.clock.run_for(2000); q.wait_for_timeout(900); p.context.set_offline(False); pokesync(p); p.wait_for_timeout(700); pokesync(q); a={i['id']:i['text'] for i in store(p)['items']}; z={i['id']:i['text'] for i in store(q)['items']}; k=[i for i in a if a[i].startswith('From the')][0]; ok(a[k]==z.get(k),'both devices agree',[a[k],z.get(k)]); ok('newer' in a[k],'the later change stays',a[k])
    # deleting
    q.get_by_text(a[k],exact=True).first.tap(); q.wait_for_timeout(700); q.get_by_role('button',name='Delete').tap(); q.wait_for_timeout(300); q.clock.run_for(2000); q.wait_for_timeout(700); pokesync(p); ok(k not in [i['id'] for i in store(p)['items'] if not i.get('gone')],'deletion travels')
    # mail becomes a task on both
    ctl(inbox=[['z1','Fwd: Room change','Say yes by thursday\n\n---------- Forwarded message ---------\nFrom: Registrar <r@x.edu>\n\nbody']],tick=1); pokesync(p); ok(any(i['text']=='Say yes' and i.get('src',{}).get('from')=='Registrar' for i in store(p)['items']),'mail becomes a task')
    # Google unreachable, then back
    ctl(down=True); tell(p,'While Google is down'); p.clock.run_for(2000); p.wait_for_timeout(700); p.goto(URL+'#settings'); p.wait_for_timeout(200); t=p.inner_text('main'); ok('Changes are safe on this device' in t or 'sign-in page' in t or 'did not answer' in t,'failure said plainly',t[:300]); ctl(down=False); pokesync(p); ok(any(r and r[0]=='While Google is down' for r in ctl()['list']),'goes up later')
    # what keeps failing in Google is said on every page
    ctl(fail='Gmail is down'); [ctl(tick=1) for _ in range(3)]; pokesync(p); p.goto(URL+'#today'); p.wait_for_timeout(300); ok('Gmail is down' in p.inner_text('body') and 'reading mail' in p.inner_text('body'),'trouble in Google is said on the page',p.inner_text('body')[:400]); p.screenshot(path=OUT+'e7.png')
    # a lost phone: every device is locked out, and the new link brings back the ones still there, with what was typed meanwhile
    ctl(run='lockOut',answers=['OK']); tell(p,'Typed while locked out'); p.clock.run_for(2000); p.wait_for_timeout(700); pokesync(q); p.goto(URL+'#settings'); p.wait_for_timeout(300); t=p.inner_text('main'); t=p.inner_text('body'); ok('locked out' in t and F(p).count()==1,'a locked out device says what to do',t[:400]); ok(p.inner_text('body').count('locked out')==1 and p.get_by_role('img',name='Code that opens Paul').count()==0,'said once, and no old code for a phone',p.inner_text('body')[:500]); p.screenshot(path=OUT+'e8.png'); ok(not any(r and r[0]=='Typed while locked out' for r in ctl()['list']),'nothing gets through')
    N=re.search(r'#connect/[\w-]+',ctl()['mail'][-1]['body']).group(0); ok(N!=L,'the new link is another one'); F(p).fill('https://pat.github.io/paul/'+N); B(p).click(); p.wait_for_timeout(1300); ok(any(r and r[0]=='Typed while locked out' for r in ctl()['list']) and 'locked out' not in p.inner_text('body'),'the new link brings it back, nothing lost',p.inner_text('main')[:300]); pokesync(q); q.goto(URL+'#settings'); q.wait_for_timeout(300); ok('locked out' in q.inner_text('body'),'the other phone stays out')
    # the made-up day never touches the real list
    k1=len([i for i in store(p)['items'] if not i.get('gone')]); p.goto(URL+'#settings'); p.wait_for_timeout(300); p.get_by_role('button',name='See the made-up day').click(); p.wait_for_timeout(300); ok(p.get_by_text('A made-up day').count()==1,'made-up day opens'); p.get_by_role('button',name='Back to my list').click(); p.wait_for_timeout(700); ok(len([i for i in store(p)['items'] if not i.get('gone')])==k1 and p.get_by_text('While Google is down').count()>0,'own list back as it was',[k1,len(store(p)['items'])])
    # hand-over: Safari leaves the connection, the Home Screen copy finds it
    c2=b.new_context(viewport={'width':402,'height':874},has_touch=True,is_mobile=True,user_agent=IP,timezone_id='America/Chicago'); r=c2.new_page(); r.goto(URL); r.wait_for_timeout(300)
    fake=base64.urlsafe_b64encode(json.dumps(['~AKfyc123456789/exec',KEY],separators=(',',':')).encode()).decode().rstrip('='); r.goto('about:blank'); r.goto(URL+'#connect/'+fake); r.wait_for_timeout(400); ok('Your list is ready' in r.inner_text('h1'),'connect page',r.inner_text('h1')); r.screenshot(path=OUT+'e6.png'); ok('connection-only' not in r.url,'address put back',r.url)
    r.evaluate("localStorage.clear()"); r2=c2.new_page(); r2.add_init_script("Object.defineProperty(navigator,'standalone',{value:true})"); seen=[]; r2.on('request',lambda x:seen.append((x.url,x.headers.get('cookie','')))); r2.goto(URL); r2.wait_for_timeout(2500); l=r2.evaluate("localStorage.getItem('paul.link')"); ok(l and KEY in l,'Home Screen copy finds the connection',l); ok(not any('paul=' in x[1] for x in seen),'the connection is never sent with a request')
    print('laptop errors',[e for e in p.errs if '404' not in e and 'ERR_INTERNET' not in e and '500' not in e][:5],'phone errors',q.errs[:5]); b.close()
print(f'end to end: {n} checks, {bad} failed'); srv.terminate()
