"""Browser loads external stylesheet through intercepted fixture URLs; no real network or upstream."""
from pathlib import Path
from urllib.parse import urlparse
import mimetypes
from playwright.sync_api import sync_playwright
import os
root = Path(__file__).resolve().parents[1]
base = 'https://fixture.invalid'
def serve(route):
    file = (root / urlparse(route.request.url).path.lstrip('/')).resolve()
    if not file.is_relative_to(root) or not file.is_file():
        route.fulfill(status=404, body='Not found'); return
    mime = 'text/javascript' if file.suffix in ('.js','.mjs') else mimetypes.guess_type(file)[0] or 'application/octet-stream'
    route.fulfill(path=str(file), content_type=mime)
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'), args=['--no-sandbox'])
    for width,height in [(1440,900),(390,844)]:
        page = browser.new_page(viewport={'width':width,'height':height})
        page.route(base+"/**", serve)
        with page.expect_response(lambda r:r.url.endswith('/dist/theme.css') and r.ok):
            page.goto(base+'/tests/02-shell.html')
        assert page.evaluate('getComputedStyle(document.documentElement).getPropertyValue("--jfgl-delivery").trim()') == 'jfgl-v124-integrated'
        assert page.locator('.manualLoginForm').evaluate('e=>parseFloat(getComputedStyle(e).borderRadius)') >= 16
        assert page.locator('.manualLoginForm').evaluate('e=>getComputedStyle(e).backgroundColor') != 'rgba(0, 0, 0, 0)'
        with page.expect_response(lambda r:r.url.endswith('/dist/theme.css') and r.ok):
            page.goto(base+'/tests/05-feature.html?none')
        hero = page.locator('jfgl-feature:not([hidden])'); hero.wait_for()
        assert hero.bounding_box()['height'] >= (400 if width>800 else 320)
        assert hero.locator('.jfgl-feature-art').evaluate('e=>e.complete && e.naturalWidth>0')
        assert hero.locator('.jfgl-button.jfgl-primary').evaluate('e=>parseFloat(getComputedStyle(e).borderRadius) >= 40')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        print(f'PASS {width}x{height}: linked stylesheet (intercepted), login surface, hero height, loaded artwork, styled action, no horizontal overflow')
        page.close()
    browser.close()
