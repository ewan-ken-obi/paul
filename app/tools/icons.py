import base64
from playwright.sync_api import sync_playwright
R='/home/claude/site/app/'; f=base64.b64encode(open(R+'node_modules/@fontsource-variable/besley/files/besley-latin-wght-normal.woff2','rb').read()).decode()
def html(size,k,rule=True):
    fs=size*k; return f'''<!doctype html><style>@font-face{{font-family:B;font-weight:400 900;src:url(data:font/woff2;base64,{f})}}*{{margin:0}}body{{width:{size}px;height:{size}px;background:#0d3b2a;color:#fff;display:grid;place-items:center;font:800 {fs}px/1 B;letter-spacing:-.02em}}b{{font-weight:800;display:block;padding-bottom:{fs*.1}px;border-bottom:{fs*.085}px solid #fff;margin-top:{fs*.02}px}}</style><b>Paul</b>'''
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome')
    for name,size,k in (('icon-180',180,.33),('icon-192',192,.33),('icon-512',512,.33),('icon-maskable',512,.27)):
        p=b.new_page(viewport={'width':size,'height':size}); p.set_content(html(size,k)); p.wait_for_timeout(200); p.screenshot(path=R+'public/'+name+'.png'); p.close()
    p=b.new_page(viewport={'width':420,'height':140}); p.set_content(''.join(f'<img src="data:image/png;base64,{base64.b64encode(open(R+"public/icon-180.png","rb").read()).decode()}" style="width:{w}px;border-radius:{w*.225}px;margin:16px">' for w in (60,90,29))); p.wait_for_timeout(200); p.screenshot(path='/home/claude/site/shots/icon.png'); b.close()
