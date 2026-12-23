"""Synthetic Chromium media/lifecycle check. Requires Python playwright and Chromium."""
from pathlib import Path
import base64
import re
from playwright.sync_api import sync_playwright
import os
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1440,'height':900})
    # In-memory fixture: no navigation or network; generated media embedded as data URIs.
    def load(suffix=''):
        code='\n'.join(re.sub(r'^import .*;\n','', (root/'enhancements'/name).read_text(),flags=re.M).replace('export ','') for name in ['bridge.mjs','entry.mjs','feature.mjs','trailer.mjs'])
        fixture=(root/'tests/05-feature.html').read_text()
        script=fixture.split('<script type="module">')[1].split('</script>')[0]
        script=re.sub(r'^import .*;\n','',script,flags=re.M)
        script=script.replace('location.search',repr(suffix))
        for name,mime in [('backdrop.png','image/png'),('preview.webm','video/webm')]:
            uri='data:'+mime+';base64,'+base64.b64encode((root/'tests/assets'/name).read_bytes()).decode()
            script=script.replace('assets/'+name,uri)
        script=script.replace('assets/missing.webm','data:video/webm;base64,YmFk')
        html=fixture.split('<script type="module">')[0].replace('<link rel="stylesheet" href="../dist/theme.css">','<style>'+ (root/'dist/theme.css').read_text()+'</style>')
        # Fresh about:blank context avoids fixture-specific prototype modifications leaking between cases.
        page.evaluate('() => { window.controller?.destroy(); if(window.originalPlay) HTMLMediaElement.prototype.play=window.originalPlay; else window.originalPlay=HTMLMediaElement.prototype.play; }')
        page.set_content(html+'</body></html>')
        page.add_script_tag(content='(()=>{'+code+'\n'+script+'})()')
    load();page.locator('jfgl-feature[data-jfgl-preview=playing]').wait_for(timeout=8000)
    assert page.locator('video').evaluate('(v)=>v.muted && v.currentTime >= 0 && v.readyState >= 2')
    for label in ('Pause preview','Unmute preview'):
        target=page.get_by_role('button',name=label).bounding_box()
        assert target['height']>=44 and target['width']>=44
    page.get_by_role('button',name='Unmute preview').click()
    page.get_by_role('button',name='Mute preview',exact=True).click()
    page.get_by_role('button',name='Pause preview').click();page.wait_for_timeout(200)
    assert page.locator('video').evaluate('v=>v.paused && !v.hasAttribute("src")')
    page.evaluate('window.scrollTo(0,1000)');page.wait_for_timeout(300);page.evaluate('window.scrollTo(0,0)');page.wait_for_timeout(1800)
    assert page.evaluate('requests')==['stream']
    page.get_by_role('button',name='Play preview').click();page.locator('jfgl-feature[data-jfgl-preview=playing]').wait_for()
    page.get_by_role('button',name='Resume').click();assert page.evaluate('requests')==['stream','stream','resume'];assert page.locator('video').evaluate('v=>v.paused && !v.hasAttribute("src")')
    page.evaluate('controller.destroy()');assert page.locator('jfgl-feature').count()==0
    print('PASS real muted WebM, manual pause across scroll, native resume dispatch, release and teardown (synthetic)')
    for suffix in ['?bad']:
        load(suffix);page.get_by_role('button',name='Preview unavailable').wait_for(timeout=13000)
        assert page.locator('jfgl-feature[data-jfgl-preview]').count()==0
        assert page.get_by_role('button',name='Details').is_visible()
        print('PASS still fallback',suffix)
    page.set_viewport_size({'width':390,'height':844})
    load('?deny')
    page.wait_for_function("requests.length === 1")
    page.get_by_role('button',name='Play preview').wait_for()
    page.evaluate('() => { HTMLMediaElement.prototype.play = window.originalPlay; }')
    page.get_by_role('button',name='Play preview').click()
    page.locator('jfgl-feature[data-jfgl-preview=playing]').wait_for(timeout=5000)
    load()
    page.locator('jfgl-feature[data-jfgl-preview=playing]').wait_for(timeout=5000)
    print('PASS mobile viewport autoplay and user retry after policy denial')
    load('?none');page.get_by_role('button',name='Details').wait_for();assert page.locator('video').count()==0
    page.emulate_media(reduced_motion='reduce');load();page.get_by_role('button',name='Play preview').wait_for();page.wait_for_timeout(1800);assert page.evaluate('requests')==[]
    page.get_by_role('button',name='Play preview').click();page.locator('jfgl-feature[data-jfgl-preview=playing]').wait_for();page.evaluate('mediaStart()');assert page.locator('video').evaluate('v=>v.paused')
    print('PASS no automatic stream under reduced motion, manual playback, competing media release')
    browser.close()

