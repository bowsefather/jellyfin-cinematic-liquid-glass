"""Check the self-contained Home sample with Chromium via Python Playwright."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

sample = Path(__file__).with_name('jfgl-home-preview.html').read_text()
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'))
    page = browser.new_page(viewport={'width': 1500, 'height': 1120})
    errors = []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    page.on('request', lambda req: errors.append(req.url))
    page.set_content(sample)
    frame = page.frame_locator('#preview')
    frame.locator('.jfgl-primary').wait_for()
    for size in ['1440x900','1366x768','1024x500','390x844','320x640','844x390']:
        page.select_option('#size',size)
        for rtl in [False,True]:
            page.locator('#rtl').set_checked(rtl)
            page.click('#check')
            result = page.locator('#results').inner_text()
            assert 'PASS Feature aligns' in result and 'FAIL' not in result, (size,rtl,result)
            assert not errors, errors
        print('PASS',size,'LTR and RTL')
    page.select_option('#count','0')
    assert frame.locator('jfgl-feature').count()==0
    page.select_option('#count','8')
    page.locator('#styled').uncheck()
    assert frame.locator('jfgl-feature').count()==0
    assert frame.locator('.cardScalable').first.is_visible()
    assert not errors, errors
    browser.close()
