"""Offline, intercept every request. No credentials, no external network."""
from pathlib import Path
from urllib.parse import urlparse,unquote
from playwright.sync_api import sync_playwright
import os,mimetypes,sys
dist=Path(sys.argv[1]).resolve()
root=Path(__file__).resolve().parent/'assets'
server='a'*32
uid='b'*32
item='c'*32
tid='d'*32
lib='e'*32
origin='https://fixture.invalid'
system=dict(Id=server,ServerName='Test library',Version='12.4.0',StartupWizardCompleted=True,ProductName='Jellyfin Server',LocalAddress=origin,OperatingSystem='Windows')
user=dict(Id=uid,Name='Test Viewer',ServerId=server,HasPassword=False,HasConfiguredPassword=False,Configuration={'OrderedViews':[],'MyMediaExcludes':[],'LatestItemsExcludes':[],'EnableNextEpisodeAutoPlay':True},Policy={'EnableMediaPlayback':True,'EnableAllFolders':True,'IsAdministrator':False,'EnableAudioPlaybackTranscoding':True,'EnableVideoPlaybackTranscoding':True,'EnablePlaybackRemuxing':True,'EnableContentDownloading':True,'EnableSyncTranscoding':True,'EnablePublicSharing':True,'EnableLiveTvAccess':False,'EnableRemoteControlOfOtherUsers':False})
movie=dict(Id=item,Name='Northern Signals',ServerId=server,Type='Movie',MediaType='Video',LocationType='FileSystem',IsFolder=False,ProductionYear=2026,OfficialRating='PG-13',CommunityRating=8.2,RunTimeTicks=70200000000,Overview='A radio astronomer follows a strange transmission across the Arctic to an observatory abandoned decades ago.',UserData={'PlaybackPositionTicks':29500000000,'PlayedPercentage':42,'IsFavorite':False,'Played':False},BackdropImageTags=['1'],ImageTags={'Primary':'2'},LocalTrailerCount=1,Genres=['Drama'],Studios=[],People=[],MediaStreams=[],MediaSources=[{'Id':item,'Name':'WebM','MediaStreams':[],'Type':'Default','Container':'webm','SupportsDirectPlay':True,'Path':'Movie.webm','Protocol':'File'}],ProviderIds={},Chapters=[])
movies=[dict(movie,Id=str(i)*32,Name=n) for i,n in enumerate(['The Crossing','After Hours','Open Water','Last Light','The Signal','Echo','Below Zero'],1)]
trailer=dict(Id=tid,Name='Preview',Type='Trailer',ServerId=server,LocationType='FileSystem',MediaType='Video',Container='webm',Path='test.webm')
library=dict(Id=lib,Name='Movies',ServerId=server,CollectionType='movies',Type='CollectionFolder',IsFolder=True,ImageTags={},UserData={})
def result(items):
    return dict(Items=items,TotalRecordCount=len(items),StartIndex=0)
def serve(route):
    u=urlparse(route.request.url)
    if u.hostname!='fixture.invalid':return route.abort()
    if u.path.startswith('/web/'):
        f=(dist/(unquote(u.path[5:]) or 'index.html')).resolve()
        if f.is_relative_to(dist) and f.is_file():
            return route.fulfill(path=str(f),content_type=mimetypes.guess_type(str(f))[0] or 'application/octet-stream')
        print('MISSING',u.path,flush=True)
        return route.fulfill(status=404,body='')
    k=u.path.lower().strip('/')

    if k.startswith('system/info'):data=system
    elif 'isfavorite' in u.query.lower() or k in ('studios','artists','persons'):data=result([])
    elif k=='users/public':data=[]
    elif 'authenticatebyname' in k:data={'User':user,'AccessToken':'fixture','ServerId':server,'SessionInfo':{'Id':'123','UserId':uid}}
    elif k.startswith('users/') and 'items' not in k and '/views' not in k:data=user
    elif 'branding/configuration' in k:data={}
    elif 'quickconnect/enabled' in k:data=False
    elif 'displaypreferences' in k:data={'Id':'usersettings','UserId':uid,'Client':'emby','CustomPrefs':{'homesection0':'resume','homesection1':'latestmedia','homesection2':'none','homesection3':'none','homesection4':'none','homesection5':'none','homesection6':'none'}}
    elif 'userViews'.lower() in k or k.endswith('/views') or k=='library/mediafolders':data=result([library])
    elif 'images/' in k:return route.fulfill(path=str(root/'backdrop.png'),content_type='image/png')
    elif 'stream.webm' in k:return route.fulfill(path=str(root/'preview.webm'),content_type='video/webm')
    elif k.endswith('/localtrailers'):data=[trailer]
    elif k.endswith('/collections'):data=result([])
    elif k.endswith('/ancestors'):data=[library]
    elif k.endswith('/thememedia'):data={'ThemeVideosResult':result([]),'ThemeSongsResult':result([]),'SoundtrackSongsResult':result([])}
    elif k.endswith('/latest'):data=movies
    elif k.endswith('/resume'):data=result(movies if 'video' in u.query.lower() else [])
    elif k.endswith('/'+tid):data=trailer
    elif k.endswith('/'+item):data=movie
    elif k.endswith('items'):data=result([movie])
    elif 'culture' in k or 'capabilities' in k or k in ['sessions','plugins','users','localization/options'] or k.endswith('specialfeatures'):data=[]
    elif 'branding/css' in k:return route.fulfill(body='',content_type='text/css')
    elif k=='syncplay/list':data=[]
    elif k.startswith('shows/') or k.endswith('similar'):data=result([])
    else:data={}
    return route.fulfill(json=data)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ['CHROMIUM'],args=['--no-sandbox'])
 mobile='mobile' in sys.argv
 device=p.devices['Pixel 7'] if mobile else dict(viewport={'width':1366,'height':768})
 ctx=b.new_context(**device,locale='en-US',service_workers='block')
 ctx.route('**/*',serve)
 ctx.route_web_socket('**/*',lambda ws:None)
 if 'classic' in sys.argv:
    ctx.add_init_script("localStorage.setItem('layout', '"+('mobile-legacy' if mobile else 'desktop-legacy')+"')")
 page=ctx.new_page()
 errors=[]
 page.on('pageerror',lambda e:errors.append(e.stack or str(e)))
 def capture(name):
    if os.environ.get('JFGL_SCREENSHOTS'):
        page.screenshot(path=str(Path(os.environ['JFGL_SCREENSHOTS'])/(name+str(mobile)+'.jpg')),scale='css')
 page.on('console',lambda m:print('CONSOLE',m.text[:440],flush=True) if m.type in ['error','warning'] else None)
 page.set_default_timeout(35000)
 try:
    page.goto(origin+'/web/index.html',wait_until='domcontentloaded',timeout=90000)
    page.locator('#txtManualName').wait_for(timeout=90000)
    print('LOGIN',page.url,flush=True)
    capture('login')
    page.locator('#txtManualName').fill('Test Viewer')
    page.locator('#loginPage .button-submit').click()
    page.locator('#homeTab .card').first.wait_for(timeout=60000)
    print('HOME',page.url,flush=True)
    page.locator('.jfgl-lens').wait_for()
    header=page.locator('.skinHeader').first.bounding_box()
    assert abs(header['y']+header['height']-page.viewport_size['height'] if mobile else header['y'])<2,header
    print('HEADER',header,flush=True)
    page.wait_for_timeout(400)
    capture('actual')
    if page.locator('.jfgl-lens').count()==1:
        page.locator('jfgl-feature[data-jfgl-preview=playing]').wait_for(timeout=15000)
        print('PLAYING',flush=True)
        page.get_by_role('button',name='Pause preview').click()
        assert page.locator('jfgl-feature video').evaluate('v=>v.paused && !v.hasAttribute("src")')
        def center(i):
            rect=page.locator('.headerTabs .emby-tab-button').nth(i).bounding_box()
            return (rect['x']+rect['width']/2,rect['y']+rect['height']/2)
        if mobile:
            session=ctx.new_cdp_session(page)
            for kind,pt in [('touchStart',center(0)),('touchMove',center(1)),('touchEnd',None)]:
                session.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[{'x':pt[0],'y':pt[1]}] if pt else []})
                page.wait_for_timeout(100)
        else:
            page.mouse.move(*center(0))
            page.mouse.down()
            page.mouse.move(*center(1),steps=7)
            page.mouse.up()
        page.locator('#favoritesTab.is-active').wait_for(state='attached',timeout=8000)
        print('FAVORITES after drag',flush=True)
        page.wait_for_timeout(500)
        page.locator('.headerTabs .emby-tab-button').first.click()
        page.locator('#homeTab.is-active jfgl-feature button[data-action=link]').click()
        page.locator('.itemDetailPage .btnPlay').wait_for(timeout=25000)
        print('DETAIL',page.url,flush=True)
        page.wait_for_timeout(900)
        if not mobile:
            positions=[page.locator('.itemDetailPage '+s).first.bounding_box()['x']
                       for s in ['.nameContainer','.mainDetailButtons','.overview']]
            assert max(positions)-min(positions)<2,positions
            print('DETAIL aligned at',positions[0],flush=True)
        capture('detail')
    else:
        raise AssertionError('Duplicate or missing lens')
    assert not errors,errors
    print('PASS compiled client',flush=True)
 finally:
    print('END',page.url,page.locator('body').inner_text()[:340],flush=True)
    capture('end')
    b.close()
