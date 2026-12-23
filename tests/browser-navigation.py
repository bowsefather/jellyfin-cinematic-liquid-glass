"""Test browser input over the Classic header hierarchy with native-style tab switching.
Set STOCK_DIST to test against the pinned Web build's original CSS too.
"""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
styles=''
if 'STOCK_DIST' in os.environ:
    stock=Path(os.environ['STOCK_DIST'])
    for pattern in ['main.jellyfin.*.css', 'home-js.*.css', 'themes/dark/theme.css']:
        styles+=next(stock.glob(pattern)).read_text()
styles+=(root/'dist/theme.css').read_text()
nav=(root/'enhancements/navigation.mjs').read_text().split('\n',1)[1].replace('export ','')
config=(root/'enhancements/config.mjs').read_text().replace('export ','')
header="""<div class="skinHeader skinHeader-withBackground skinHeader-blurred">
<div class="flex align-items-center flex-grow headerTop">
<div class="headerLeft"><button class="headerButton">Menu</button><h3 class="pageTitle">Jellyfin</h3></div>
<div class="headerRight"><button class="headerButton">Search</button></div></div>
<div class="headerTabs sectionTabs"><div is="emby-tabs" class="tabs-viewmenubar"><div class="emby-tabs-slider" style="white-space:nowrap">"""
for i,tab in enumerate(['Home','Favorites','Live']):
    header+=f'<button type="button" class="emby-tab-button {"emby-tab-button-active" if not i else ""}" data-index="{i}"><div class="emby-button-foreground">{tab}</div></button>'
header+='</div></div></div></div>'
base="""body{margin:0;background:#242b30;color:white}.skinHeader{position:fixed;top:0;left:0;right:0;display:flex;flex-direction:column;z-index:99}.headerTop,.headerLeft,.headerRight{display:flex;align-items:center}.headerLeft{flex-grow:1}button{color:white;background:none;border:0}"""
js="""
const header = document.querySelector('.skinHeader');
window.events = [];
header.addEventListener('click', e => {
    const button = e.target.closest('.emby-tab-button');
    if (!button) return;
    document.querySelector('.emby-tab-button-active').classList.remove('emby-tab-button-active');
    button.classList.add('emby-tab-button-active');
    events.push(button.dataset.index);
});
installNavigation(header);
installNavigation(header);
"""
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ['CHROMIUM'], args=['--no-sandbox'])
    for width,height,layout,rtl in [(1440,900,'desktop',False),(390,844,'mobile',False),(360,780,'mobile',True)]:
        mobile=layout=='mobile'
        page=browser.new_page(viewport={'width':width,'height':height},has_touch=mobile,is_mobile=mobile)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.route('**/*',lambda route:route.abort())
        page.set_content(f'<!doctype html><html dir="{"rtl" if rtl else "ltr"}" class="layout-{layout}"><meta name="viewport" content="width=device-width,initial-scale=1"><style>{base}{styles}</style><body class="withSectionTabs">'+header+'<main class="page libraryPage withTabs" id="indexPage"></main></body></html>')
        page.add_script_tag(content='(()=>{'+config+nav+js+'})()')
        lens=page.locator('.jfgl-lens')
        lens.wait_for(timeout=6000)
        bar=page.locator('.skinHeader').bounding_box()
        print(layout,rtl,bar,flush=True)
        assert abs(bar['y']+bar['height']-height if mobile else bar['y'])<1
        assert lens.count()==1
        assert 'jfgl-lens-' in lens.evaluate('e=>getComputedStyle(e).backdropFilter')
        def at(i):
            b=page.locator('.emby-tab-button').nth(i).bounding_box()
            return b['x']+b['width']/2,b['y']+b['height']/2
        def aligned(i):
            page.wait_for_timeout(550)
            b=lens.bounding_box()
            assert abs(b['x']+b['width']/2-at(i)[0])<1,(b,at(i))
        aligned(0)
        src=at(0)
        dst=at(1)
        if mobile:
            session=page.context.new_cdp_session(page)
            def touch(kind,pos):
                session.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[{'x':pos[0],'y':pos[1]}] if pos else []})
            touch('touchStart',src)
            touch('touchMove',dst)
            page.wait_for_timeout(130)
            touch('touchEnd',None)
        else:
            page.mouse.move(*src)
            page.mouse.down()
            page.mouse.move(*dst,steps=5)
            assert lens.get_attribute('data-held') is not None
            page.mouse.up()
        aligned(1)
        assert page.evaluate('events')==['1']
        page.mouse.move(*dst)
        page.mouse.down()
        page.mouse.move(*src,steps=4)
        page.keyboard.press('Escape')
        page.mouse.up()
        aligned(1)
        assert page.evaluate('events')==['1']
        page.emulate_media(reduced_motion='reduce')
        page.locator('.emby-tab-button').first.focus()
        page.keyboard.press('Enter')
        aligned(0)
        page.locator('.emby-tab-button').nth(1).click()
        aligned(1)
        assert page.evaluate('events')==['1','0','1']
        page.locator('.headerTabs').evaluate('n=>{n.innerHTML=n.innerHTML.replace(/<span class="jfgl-lens".*?<\\/span>/,"")}')
        aligned(1)
        assert lens.count()==1 and not errors,errors
        print('PASS drag, cancel, keyboard, click, reduced motion and replacement',flush=True)
        page.close()
    browser.close()
