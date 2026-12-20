"""Real Chromium with synthetic card DOM, no server or authenticated requests."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64,re,os
root=Path(__file__).resolve().parents[1]
code='\n'.join(re.sub(r'^import .*;\n','',(root/'enhancements'/name).read_text(),flags=re.M).replace('export ','') for name in ['bridge.mjs','entry.mjs','feature.mjs','palette.mjs','cards.mjs'])
fixture=(root/'tests/07-cards.html').read_text()
script=re.sub(r'^import .*;\n','',fixture.split('<script type="module">')[1].split('</script>')[0],flags=re.M)
script=script.replace('assets/backdrop.png','data:image/png;base64,'+base64.b64encode((root/'tests/assets/backdrop.png').read_bytes()).decode())
html=fixture.split('<script type="module">')[0].replace('<link rel="stylesheet" href="../dist/theme.css">','<style>'+(root/'dist/theme.css').read_text()+'</style>')
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
 def load(page):
  page.set_default_timeout(5000);page.set_content(html+'</body></html>');page.add_script_tag(content='(()=>{'+code+'\n'+script+'})()')
 page=browser.new_page(viewport={'width':1440,'height':900});load(page)
 first=page.locator('.card[data-id=a]');last=page.locator('.card[data-id=b]');panel=page.locator('.jfgl-card-preview')
 first.hover();panel.wait_for();assert 'First film' in panel.inner_text();assert panel.bounding_box()['x']>=12
 # Move across source into panel; ensure no shelf layout change or duplicate panel.
 before=last.bounding_box();panel.hover();page.wait_for_timeout(300);assert panel.count()==1;assert last.bounding_box()==before
 page.keyboard.press('Escape');assert panel.count()==0;page.wait_for_timeout(400);assert panel.count()==0
 last.hover();panel.wait_for();assert 'Last show' in panel.inner_text();bounds=panel.bounding_box();assert bounds['x']+bounds['width']<=1429
 page.keyboard.press('Escape');first.locator('a').focus();page.keyboard.press('F2');panel.wait_for();assert panel.locator('button').first.evaluate('e=>e===document.activeElement')
 page.get_by_role('button',name='Favourite',exact=True).click();assert page.get_by_role('button',name='Favourited').get_attribute('aria-pressed')=='true'
 page.get_by_role('button',name='Resume').click();assert page.evaluate('nativeClicks')==[['a','resume']];panel.wait_for(state='detached')
 first.locator('a').focus();page.keyboard.press('F2');panel.wait_for();page.evaluate("document.activeElement.dispatchEvent(new CustomEvent('command',{detail:{command:'back'},bubbles:true,cancelable:true}))");assert panel.count()==0
 assert first.locator('a').evaluate('e=>e===document.activeElement')
 first.locator('a').focus();page.keyboard.press('F2');panel.wait_for();first.evaluate("e=>e.dataset.id='recycled'");panel.wait_for(state='detached')
 page.evaluate('controller.destroy()');assert page.locator('.jfgl-preview-trigger').count()==0
 print('PASS desktop first/last bounds, hover crossing, Escape, keyboard focus, favourite, correct resume ID, Back, recycled card and cleanup')
 touch=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True);load(touch)
 touch.get_by_role('button',name='Preview First film').tap();tp=touch.locator('.jfgl-card-preview');tp.wait_for();b=tp.bounding_box();assert b['x']>=12 and b['x']+b['width']<=379
 touch.get_by_role('button',name='Close preview').tap();assert tp.count()==0
 print('PASS explicit touch preview and narrow sheet bounds (touch emulation)')
 browser.close()
