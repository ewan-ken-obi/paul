import sys; sys.path.insert(0,'/home/claude/site')
from shot import *
AXE=open('/tmp/axe/node_modules/axe-core/axe.min.js').read(); srv,url=serve(port=4172); tot=0
try:
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=EXE)
        for dark in (False,True):
            for w,h,t in ((1280,900,False),(390,844,True)):
                c=b.new_context(viewport={'width':w,'height':h},color_scheme='dark' if dark else 'light',has_touch=t,is_mobile=t,bypass_csp=True); p=c.new_page(); p.set_default_timeout(5000)
                for n in ['today','list','projects','project/p1','calendar','report','settings','editor','letter','claude']:
                    p.goto(url+'#'+('today' if n in('editor','letter') else 'project/p1' if n=='claude' else n)); p.reload(); p.wait_for_timeout(500)
                    if n=='editor': p.get_by_text('Return the library books',exact=True).first.click(); p.wait_for_timeout(500)
                    if n=='letter': p.get_by_role('button',name='Write to Priya').click(); p.wait_for_timeout(500)
                    if n=='claude': p.get_by_role('button',name='Ask Claude for the steps').click(); p.wait_for_timeout(500)
                    p.evaluate(AXE); r=p.evaluate("axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice']})")
                    for v in r['violations']:
                        tot+=1; print('dark' if dark else 'light',w,n,v['impact'],v['id'],len(v['nodes']),v['nodes'][0]['html'][:140],'|',v['nodes'][0]['failureSummary'][:200].replace('\n',' '))
                c.close()
        b.close()
finally: srv.terminate()
print('violations',tot)
