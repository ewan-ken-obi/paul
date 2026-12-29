import sys, json; sys.path.insert(0,'/home/claude/site')
from shot import *
srv,url=serve(port=4173)
LINES='''New project: Spring grant by Jan 22
New project: Advising schedule by Jan 29
New project: Budget workshop by Jan 13
New project: Kitchen repair
New project: Web page refresh
Write the two-page summary #spring by Jan 8
Send the budget page #spring by Dec 31
Dana owes me the travel line #spring
Read the application aloud #spring
Post the draft for comments #advising
Reply to the registrar today #advising
waiting on Marcus for the room numbers #advising
Read the board packet tomorrow #workshop
Write three questions for the superintendent friday #workshop
Call the plumber tomorrow at 1pm #kitchen
Choose the tile #kitchen
Book the electrician next week #kitchen
List the pages that are out of date #web
Ask Luis for the new photos #web
Renew the passport
Water the plants every Monday
Pay the water bill on the 4th every month
Return the library books thursday
Order a birthday gift by Jan 7
Send the club budget monday
Thank the search committee tomorrow
Comments on the course outline wednesday
Tutoring referral, row 87 thursday
Sort the photos someday
Learn to make croissants someday
Schedule the car service
Print the parking passes friday
Email Priya about the second letter friday
Clean up the shared folder
note: letters must be on letterhead #spring'''
bad=0
def ok(c,m,x=None):
    global bad
    if not c: bad+=1; print('FAIL',m,str(x)[:400])
try:
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=EXE); c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True,timezone_id='America/Chicago',permissions=['clipboard-read','clipboard-write']); p=c.new_page(); p.set_default_timeout(5000); errs=[]; p.on('pageerror',lambda e:errs.append(str(e)))
        taps=[0]
        def tap(l): taps[0]+=1; l.evaluate("e=>e.scrollIntoView({block:'center'})"); p.wait_for_timeout(80); l.tap(force=True); p.wait_for_timeout(120)
        p.clock.install(time='2026-12-29T14:00:00Z'); p.goto(url); p.wait_for_timeout(400); tap(p.get_by_role('button',name='Start my own'))
        # a whole list, pasted at once
        taps[0]=0; f=p.get_by_label('Tell Paul',exact=True).first; tap(f); p.evaluate("t=>navigator.clipboard.writeText(t)",LINES); p.keyboard.press('Control+V'); p.wait_for_timeout(150); p.keyboard.press('Enter'); p.wait_for_timeout(300)
        s=json.loads(p.evaluate("(()=>{dispatchEvent(new Event('pagehide'));return localStorage.getItem('paul.v1')})()")); print('pasted',len(s['items']),'entries',len(s['projects']),'projects with',taps[0],'tap'); ok(len(s['items'])==30 and len(s['projects'])==5,'whole list filed',[len(s['items']),len(s['projects'])]); un=[i['text'] for i in s['items'] if '#' in i['text'] or not i['text']]; ok(not un,'project tags all read',un)
        p.goto(url+'#today'); p.reload(); p.wait_for_timeout(400); p.screenshot(path=OUT+'g1.png',full_page=True)
        # one ordinary day
        taps[0]=0; n=0
        while p.locator('section',has=p.get_by_role('heading',name='answer')).count() and n<6: tap(p.locator('section',has=p.get_by_role('heading',name='answer')).get_by_role('button').nth(1)); n+=1
        print('questions answered',n,'taps',taps[0]); ok(n<=3,'at most three',n); done=0
        for t in ('Reply to the registrar',): tap(p.get_by_role('checkbox',name='Done: '+t).first); done+=1
        print('one day: ',taps[0],'taps for',n,'answers and',done,'finished')
        # two weeks pass with nothing opened
        p.clock.set_fixed_time('2027-01-12T14:00:00Z'); p.reload(); p.wait_for_timeout(500); p.screenshot(path=OUT+'g2.png',full_page=True); t=p.inner_text('main'); print(t[:700].replace('\n',' | ')); q=p.locator('section',has=p.get_by_role('heading',name='answer')); print('heading:',q.get_by_role('heading').first.inner_text())
        ok('have passed their day' in t,'the pile is one question'); taps[0]=0; tap(p.get_by_role('button',name='Spread them out')); p.wait_for_timeout(200); p.screenshot(path=OUT+'g3.png',full_page=True); print('after:',p.get_by_role('region',name='Tell Paul').inner_text().replace('\n',' | ')); 
        s=json.loads(p.evaluate("(()=>{dispatchEvent(new Event('pagehide'));return localStorage.getItem('paul.v1')})()")); per={}
        for i in s['items']:
            if i['state']=='open' and i.get('day') and i['kind']!='note': per[i['day']]=per.get(i['day'],0)+1
        print('days',dict(sorted(per.items()))); ok(max(v for k,v in per.items() if k<='2027-01-20')<=5,'days stay light',per)
        p.goto(url+'#list'); p.wait_for_timeout(300); print(p.inner_text('main')[:260].replace('\n',' | ')); print('errors',errs); b.close()
finally: srv.terminate()
print('failed',bad)
from PIL import Image
ims=[Image.open(OUT+n+'.png').convert('RGB') for n in ('g1','g2','g3')]; H=3000
o=Image.new('RGB',(sum(i.width for i in ims)+40,min(H,max(i.height for i in ims))),'#888'); x=0
for i in ims: o.paste(i.crop((0,0,i.width,min(H,i.height))),(x,0)); x+=i.width+20
o.save(OUT+'G.png')
