import sys, json, subprocess, urllib.request; sys.path.insert(0,'/home/claude/site')
from shot import *
PORT=4177; URL=f'http://127.0.0.1:{PORT}/'; bad=0; n=0
srv=subprocess.Popen(['node','/home/claude/site/app/test/server.mjs',str(PORT)],stdout=subprocess.PIPE,text=True); srv.stdout.readline()
def ctl(**k): return json.loads(urllib.request.build_opener(urllib.request.ProxyHandler({})).open(urllib.request.Request(URL+'ctl',data=json.dumps(k).encode(),method='POST')).read())
def ok(c,m,x=None):
    global bad,n; n+=1
    if not c: bad+=1; print('FAIL',m,str(x)[:400])
FAKE="""window.__say='';class R{start(){setTimeout(()=>{const t=window.__say,e=(f)=>({results:[Object.assign([{transcript:t}],{isFinal:f})]});this.onresult(e(false));setTimeout(()=>{this.onresult(e(true));this.onend()},150)},100)}stop(){this.onend()}};window.SpeechRecognition=window.webkitSpeechRecognition=R;"""
try:
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=EXE); p=page(b,1280,900); p.set_default_timeout(5000); p.add_init_script(FAKE); p.goto(URL); p.wait_for_timeout(600); p.get_by_role('button',name='Start my own').click(); p.wait_for_timeout(200)
        store=lambda:json.loads(p.evaluate("localStorage.getItem('paul.v1')"))
        def speak(t): p.evaluate("t=>{window.__say=t}",t); p.get_by_role('button',name='Speak').first.click(); p.wait_for_timeout(700)
        speak('tell Paul to call the bank tomorrow at one and also email Dana about the map by Friday'); I=store()['items']; ok(sorted(i['text'] for i in I)==['Call the bank','Email Dana about the map'],'two things in one breath',[i['text'] for i in I]); ok('Two things filed' in p.inner_text('body'),'said back',p.inner_text('main')[:200]); p.screenshot(path=OUT+'v1.png')
        speak('I called the bank'); ok([i for i in store()['items'] if i['text']=='Call the bank'][0]['state']=='done','said as finished')
        speak('what do I have on Friday'); ok('email Dana about the map' in p.inner_text('main'),'question answered',p.inner_text('main')[:300])
        speak('move the unicorn to monday'); f=p.get_by_label('Tell Paul',exact=True).first; ok(f.input_value()=='move the unicorn to monday' and 'Nothing on the list matches that yet' in p.inner_text('main'),'words that are not understood stay in the field',[f.input_value(),p.inner_text('main')[:200]]); f.fill('')
        # typed, with only a day: nothing is lost, and the line says what is missing
        f.fill('friday'); p.wait_for_timeout(100); ok('What should happen then?' in p.inner_text('main'),'asks what',p.inner_text('main')[:200]); p.keyboard.press('Enter'); p.wait_for_timeout(100); ok(f.input_value()=='friday','kept'); f.fill('')
        # connected: words for Claude and Siri
        p.goto(URL+'#settings'); p.wait_for_timeout(300); ok(p.get_by_role('button',name='Copy the words for Claude').count()==0,'no words for Claude before Google is there'); urllib.request.build_opener(urllib.request.ProxyHandler({})).open(URL+'exec').read(); p.get_by_label('Link from Paul\u2019s mail').fill(ctl()['mail'][-1]['body']); p.get_by_role('button',name='Connect',exact=True).click(); p.wait_for_timeout(1300)
        p.evaluate("navigator.clipboard.writeText=async t=>{window.__clip=t}"); p.get_by_role('button',name='Copy the words for Claude').click(); p.wait_for_timeout(200); w=p.evaluate('window.__clip'); ok(w and 'pat+paul@gmail.com' in w and 'remember' in w,'the words name her own address',(w or '')[:200])
        ok('Ask for Input' in p.inner_text('main') and 'Lost a phone?' in p.inner_text('main'),'Siri steps and the lost phone'); p.screenshot(path=OUT+'v2.png',full_page=True)
        # exactly the lines those words ask for, sent the way Claude sends them
        ctl(inbox=[['c1','For Paul','Call the plumber tomorrow at 1\nDraft the budget by Friday\nWaiting on Dana: travel line\nDone: email Dana about the map\nMove the plumber to Monday','pat+paul@gmail.com','Pat Lee <pat@gmail.com>']],tick=1); p.evaluate("dispatchEvent(new Event('online'))"); p.wait_for_timeout(700); I={i['text']:i for i in store()['items']}
        ok(I['Call the plumber']['day'] in ('2027-01-04',) and I['Call the plumber']['time']=='13:00' and I['Call the plumber']['src']['k']=='Claude','added, then moved, by the lines Claude sends',I.get('Call the plumber')); ok(I['Email Dana about the map']['state']=='done' and I['Draft the budget']['due'] and I['Travel line']['state']=='waiting','finished, due and owed',I); ok(len(I)==5,'nothing extra',list(I))
        p.goto(URL+'#list'); p.wait_for_timeout(300); ok('Said to Claude' in p.inner_text('main') or 'said to Claude' in p.inner_text('main'),'marked as said to Claude',p.inner_text('main')[:300])
        print('errors',[e for e in p.errs if '404' not in e][:5]); b.close()
finally: srv.terminate()
print(f'voice: {n} checks, {bad} failed')
