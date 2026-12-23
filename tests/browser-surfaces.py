"""Chromium CSS-only fixture; no upstream code, server, credentials or real media."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os, json, statistics
root=Path(__file__).resolve().parents[1]
css=(root/'dist/theme.css').read_text()
html=(root/'tests/13-surfaces.html').read_text().replace('<link rel="stylesheet" href="../dist/theme.css">','<style id="theme">'+css+'</style>')
output=root/'evidence/revision';output.mkdir(exist_ok=True)
viewports=[(1366,768,'desktop'),(1440,900,'desktop'),(360,800,'mobile'),(390,844,'mobile'),(844,390,'mobile'),(768,1024,'mobile'),(1920,1080,'tv')]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
 print('Browser:',b.version)
 for w,h,layout in viewports:
  page=b.new_page(viewport={'width':w,'height':h},has_touch=layout=='mobile',is_mobile=layout=='mobile')
  requests=[];page.on('request',lambda r: requests.append(r.url))
  page.set_content(html);page.evaluate('(layout)=>document.documentElement.className="layout-"+layout',layout)
  assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),(w,h,'horizontal document overflow')
  assert page.locator('.detailButton.hide').is_hidden()
  assert page.locator('#version').bounding_box()['height']>=44
  assert page.locator('#searchTextInput').evaluate('e=>getComputedStyle(e).borderTopWidth')=='0px'
  if layout=='desktop':
   play=page.locator('.btnPlay')
   play.hover()
   assert play.evaluate('e=>getComputedStyle(e).color')=='rgb(11, 11, 12)'
   assert play.evaluate('e=>getComputedStyle(e).backgroundColor')=='rgb(250, 249, 246)'
  page.locator('#version').select_option(label='4K');assert page.locator('#version').input_value()=='4K'
  page.locator('#searchTextInput').focus();page.keyboard.press('Tab');assert page.locator('.jfgl-search-clear').evaluate('e=>e===document.activeElement')
  page.keyboard.press('Enter');assert page.locator('#searchTextInput').input_value()==''
  assert page.locator('#searchTextInput').evaluate('e=>e===document.activeElement')
  assert page.locator('#music').evaluate('e=>parseFloat(getComputedStyle(e).paddingBottom)')>=96
  page.locator('.nowPlayingBar').evaluate('e=>e.classList.add("nowPlayingBar-hidden")')
  assert page.locator('.nowPlayingBar').evaluate('e=>getComputedStyle(e).pointerEvents')=='none'
  assert page.locator('#music').evaluate('e=>parseFloat(getComputedStyle(e).paddingBottom)')<96
  osd=page.locator('.videoOsdBottom');assert osd.evaluate('e=>getComputedStyle(e).backgroundImage').startswith('linear-gradient')
  osd.evaluate('e=>e.classList.add("videoOsdBottom-hidden")');assert osd.evaluate('e=>getComputedStyle(e).pointerEvents')=='none'
  assert osd.evaluate('e=>getComputedStyle(e).backgroundImage')=='none'
  page.locator('#txtLocalCustomCss').focus();assert page.locator('#txtLocalCustomCss').evaluate('e=>getComputedStyle(e).outlineStyle')=='solid'
  page.evaluate('document.documentElement.setAttribute("data-jfgl-effects","low")')
  assert page.evaluate('getComputedStyle(document.documentElement).getPropertyValue("--jfgl-filter-override").trim()')=="none"
  page.evaluate('document.documentElement.removeAttribute("data-jfgl-effects")')
  assert not requests,requests
  page.evaluate('document.documentElement.dir="rtl";document.documentElement.style.fontSize="200%"')
  page.emulate_media(forced_colors='active',reduced_motion='reduce')
  assert page.locator('#chkDisableCustomCss').is_visible();page.locator('#chkDisableCustomCss').focus()
  assert page.locator('#chkDisableCustomCss').evaluate('e=>getComputedStyle(e).outlineStyle')=='solid'
  # This is 200% root font scaling, not a browser zoom or native RTL navigation test.
  assert page.locator('#version').is_visible()
  page.evaluate('document.documentElement.dir="ltr";document.documentElement.style.fontSize="";document.body.classList.add("dashboardDocument")');page.emulate_media(forced_colors='none',reduced_motion='no-preference')
  page.locator('#branding').focus();assert page.locator('#branding').evaluate('e=>getComputedStyle(e).outlineStyle')=='solid'
  if (w,h)==(1440,900):page.locator('#itemDetailPage').screenshot(path=str(output/'synthetic-detail.png'))
  if (w,h)==(390,844):page.locator('#searchPage').screenshot(path=str(output/'synthetic-search-mobile.png'))
  print(f'PASS {w}x{h} {layout}: CSS-only, keyboard, version select, recovery, footer, OSD, low effects, forced colours, RTL/text scaling, no requests')
  page.close()
 # Synthetic scroll comparison: not a real-library performance benchmark.
 page=b.new_page(viewport={'width':1440,'height':900});page.set_content(html)
 page.evaluate('''()=>{const grid=document.querySelector('.cardGrid');const card=grid.firstElementChild;for(let i=0;i<250;i++)grid.append(card.cloneNode(true));}''')
 for themed in [False,True]:
  times=page.evaluate('''async themed=>{document.querySelector('#theme').sheet.disabled=!themed;let frames=[];await new Promise(resolve=>{let start,last;function tick(t){if(!start)start=t;if(last)frames.push(t-last);last=t;scrollTo(0,(t-start)*2);if(t-start<1000)requestAnimationFrame(tick);else resolve();}requestAnimationFrame(tick);});return frames}''',themed)
  print(('Theme' if themed else 'Baseline')+f' synthetic scroll: {len(times)} intervals, median {statistics.median(times):.2f} ms, max {max(times):.2f} ms')
 b.close()
