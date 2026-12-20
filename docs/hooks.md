# Current reference — Web v12.4

Use [hooks-12.4.md](hooks-12.4.md) for source-verified foundation hooks. The 10.11.6 reference below is historical. Signed-in views and current branding remain unverified, and Q01 is outstanding.

# Verified hooks for Jellyfin Web 10.11.6

Target: Jellyfin Web `v10.11.6`, commit `ea2abad3e1671473d352b3ccf06f616c61ec9381`, stable (classic) layout. Inspected 2026-12-19.

Evidence column key:
- **S** = inspected in source at the tag (path given, relative to `upstream/jellyfin-web/src/`)
- **R** = observed at runtime on the owner's server (`evidence/00/runtime-observations.md`), login page only so far
- Matches are expected counts per rendered view, from source logic unless marked R.

Rules for later tasks: use these selectors only. Never use the hashed CSS chunk names, `.section0` to `.section9` position classes, translated heading text, or MUI generated class hashes (`css-xxxx`) as identities.

## Shell

| Area | Component | Selector or mount | State | Expected | Evidence |
| --- | --- | --- | --- | --- | --- |
| Document | layout flag | `html.layout-desktop`, `html.layout-mobile`, `html.layout-tv` | set by layoutManager | 1 | S `components/layoutManager.js`; R desktop |
| Document | admin area | `body.dashboardDocument` | present on dashboard routes only | 0 or 1 | S `apps/dashboard/AppLayout.tsx` L44 |
| Document | drawer state | `body.hideMainDrawer` | drawer hidden | 0 or 1 | R |
| Header | root | `.skinHeader` (+ `.skinHeader-withBackground`, `.skinHeader-blurred`) | fixed, z-index 999, 40% black, no backdrop filter in stock dark theme | 1 | S `components/AppHeader.tsx` L24, `scripts/libraryMenu.js` L61-62; R |
| Header | rows | `.headerTop`, `.headerLeft`, `.headerRight`, `.headerTabs.sectionTabs` | tabs `.hide` when a view has none | 1 each | S `scripts/libraryMenu.js` L41-58; R |
| Header | buttons | `.headerBackButton`, `.headerHomeButton`, `.mainDrawerButton`, `.headerSyncButton`, `.headerCastButton`, `.headerSearchButton`, `.headerUserButton`, `.headerAudioPlayerButton` | each toggles `.hide` | 0 or 1 each | S same file L43-54; R |
| Header | title | `.pageTitle` (aria-hidden) | text or logo | 1 | S L46; R |
| Drawer | root and links | `.mainDrawer`, `.navMenuOption`, `.navMenuOption-selected`, `.navMenuOptionText`, `.navMenuOptionIcon` | selected item has `-selected` | 1 drawer | S `scripts/libraryMenu.js` L328+; R drawer root |
| Pages | view root | `.page` with `.mainAnimatedPage`; visible view is `.page:not(.hide)` | one visible | 1 visible | S `components/viewManager`, `components/Page.tsx` L76; R |
| Pages | page families | `.libraryPage`, `.standalonePage` (pre-auth), `.backdropPage`, `.selfBackdropPage`, `.withTabs`, `.userPreferencesPage`, `.type-interior` (dashboard legacy pages) | | | S page templates |
| Backdrop | stock art layer | `.backdropContainer > .backdropImage`, `.backgroundContainer.withBackdrop` (class present while any backdrop is shown) | image changes per view | 1 | S `components/backdrop/backdrop.js` L28, L81, L114-127; R |

## Sign-in and server selection

| Component | Selector | Notes | Evidence |
| --- | --- | --- | --- |
| Login page | `#loginPage.standalonePage.backdropPage[data-backdroptype="splashscreen"]` | backdrop is `/Branding/Splashscreen` (library art, pre-auth) | S `controllers/session/login/index.html`; R |
| Forms | `.manualLoginForm`, `.visualLoginForm` (user tiles in `#divUsers`) | manual form `.hide` when tiles shown | S; R |
| Actions | `.btnQuick` (Quick Connect), `.btnForgotPassword`, `.btnSelectServer`, `.loginDisclaimer` | | R |
| Server select | `#selectServerPage` | `multiserver: false` in config, likely unused | S |
| Forgot password | `#forgotPasswordPage`, `.forgotPasswordPinPage` | | S |

## Home

| Component | Selector | Notes | Evidence |
| --- | --- | --- | --- |
| Page | `#indexPage.homePage` | tabs `#homeTab`, `#favoritesTab` (`.tabContent.pageTabContent`) | S `controllers/home.html` |
| Section list | `#homeTab .sections.homeSectionsContainer` | contains 10 wrappers (11 in TV layout) | S `components/homesections/homesections.js` L67-72 |
| Section wrapper | `.verticalSection` | empty sections get `.hide` | S sections/*.ts |
| Heading | `.sectionTitleContainer`, `.sectionTitle.sectionTitle-cards`, link `.sectionTitleTextButton` | | S |
| Row scroller | `[is="emby-scroller"]` > `.itemsContainer.scrollSlider.focuscontainer-x` | `data-centerfocus="true"`, `.padded-top-focusscale` for focus room | S resume.ts L86-87, nextUp.ts L88-89 |
| Latest rows | `.verticalSection` with `.itemsContainer` lacking `data-monitor` | one per library | S recentlyAdded.ts |

**Section identity gap (blocks CSS-only targeting of Continue Watching vs Next Up).** The wrappers carry only positional classes `.section0` to `.section9`, and the section type is known only inside `loadSection()` (`homesections.js` L143-180). Continue Watching (video) and Next Up both render `data-monitor="videoplayback,markplayed"` on their `.itemsContainer`, so no stable selector separates them. Order is user-configurable (`homesection0`..`homesection9` user settings, Settings, Home). Task 03 can style shelves generically. Telling the two apart needs task 04's source patch: in `loadSection()`, set `elem.dataset.jfglSection = section` (values from `types/homeSectionType.ts`: `resume`, `nextup`, `latestmedia`, `smalllibrarytiles`, `librarybuttons`, `livetv`, `resumeaudio`, `resumebook`, `activerecordings`). CSS then uses `[data-jfgl-section="resume"]` and falls back cleanly when the attribute is absent.

Stock default order (`DEFAULT_SECTIONS`): My Media tiles, Continue Watching, Continue Listening, Continue Reading, Live TV, Next Up, Latest Media. Task 03 docs should tell the user how to put Continue Watching and Next Up first in Settings, Home.

## Cards

| Component | Selector | Notes | Evidence |
| --- | --- | --- | --- |
| Card root | `.card` with shape class (`.overflowBackdropCard`, `.overflowPortraitCard`, `.portraitCard`, `.backdropCard`, `.squareCard` ...) | `div` normally, `button.itemAction` in TV layout | S `cardBuilderUtils.ts` L87-100, `cardBuilder.js` L1081 |
| Item identity | `[data-id]`, `[data-type]`, `[data-serverid]`, `[data-isfolder]`, `[data-positionticks]`, `[data-mediatype]` on `.card` | use `data-id` for every expanded-card action | S `cardBuilder.js` L1139 |
| Desktop hover | `.card-hoverable` | desktop layout only | S |
| TV focus | `.show-focus`, `.show-animation` | TV layout | S |
| Box | `.cardBox` (`.visualCardBox`, `.cardBox-bottompadded`) > `.cardScalable` > `.cardPadder` + `.cardImageContainer.coveredImage` | missing art: `.defaultCardBackground` | S `cardBuilder.js` L1042, `cardBuilderUtils.ts` L106-125 |
| Overlay | `.cardOverlayContainer.itemAction[data-action]`, play fab `.cardOverlayFab-primary[data-action="resume"]`, `.cardOverlayButton-br`, `[data-action="play"]` | | S L1151-1163, L989-993 |
| More menu | `.btnCardOptions[data-action="menu"]` | | S L517 |
| Text | `.cardText`, `.cardText-secondary`, `.cardDefaultText`, `.cardFooter` | | S |
| Indicators | `.cardIndicators`, `.playedIndicator`, `.countIndicator`, `.itemProgressBar` > `.itemProgressBarForeground` | progress is the real resume position | S `components/indicators/indicators.js` |

## Native actions (for features and expanded cards)

All live in `components/shortcuts.js`:

- Open details: `data-action="link"` on a card, handled by `onClick` (L379) then `appRouter.showItem(item, ...)` (L238-239).
- Play or resume: `data-action="play"` or `"resume"`, reads `data-positionticks` and calls `playbackManager.play({ ids, startPositionTicks, serverId })` (L250-257).
- Item menu: `data-action="menu"` (L288) opens `itemContextMenu`.
- `shortcuts.on(context)` / `off(context)` (L418-430) bind delegated click handling to a container. A project feature host can reuse this by rendering a node with the same `data-*` attributes inside a bound container, so permissions and play logic stay native.
- Detail page Play/Resume: `.mainDetailButtons .btnPlay` (resume uses the same button with resume text), `.btnReplay`, `.btnPlayTrailer`, `.btnShuffle`, `.btnDownload` (S `controllers/itemDetails/index.html`).

## Details pages

| Component | Selector | Evidence |
| --- | --- | --- |
| Page | `#itemDetailPage.itemDetailPage.selfBackdropPage` | S |
| Artwork | `#itemBackdrop.itemBackdrop`, `.detailLogo` | S |
| Layout | `.detailPageWrapperContainer` > `.detailPagePrimaryContainer` > `.detailImageContainer` + `.detailRibbon` > `.infoWrapper`, `.nameContainer`, `.itemMiscInfo-primary`, `.itemMiscInfo-secondary` | S |
| Actions | `.mainDetailButtons.focuscontainer-x`, `.detailButton`, `.detailButton-content`, `.detailButton-icon` | S |

## Playback

| Component | Selector | Evidence |
| --- | --- | --- |
| Video OSD page | `#videoOsdPage` | S `controllers/playback/video/index.html` |
| Controls | `.videoOsdBottom.videoOsdBottom-maincontrols` > `.osdControls`, `.osdTextContainer`, `.osdTitle`, `.osdPositionSlider`, `.osdVolumeSlider`, `.osdTimeText`, `.osdPositionText`, `.osdDurationText` | S |
| Buttons | `.btnPause`, `.btnRewind`, `.btnFastForward`, `.btnPreviousTrack`, `.btnNextTrack`, `.btnPreviousChapter`, `.btnNextChapter`, `.btnAudio`, `.btnSubtitles`, `.btnVideoOsdSettings`, `.btnFullscreen`, `.btnPip`, `.btnAirPlay`, `.btnRecord`, `.btnUserRating` | S |
| Up next | `.upNextContainer` | S |
| Mini-player | `.nowPlayingBar` (`.nowPlayingBar-hidden` when off), `.nowPlayingBarTop`, `.nowPlayingBarPositionSlider` | S `components/nowPlayingBar/nowPlayingBar.js` L54-58 |
| Queue page | `#nowPlayingPage` | S |

## Dialogs and overlays

| Component | Selector | Evidence |
| --- | --- | --- |
| Dialog | `.dialogContainer` > `.dialog` (`.centeredDialog`, `.opened`), `.dialogBackdrop.dialogBackdropOpened`; `body.noScroll` while open | S `components/dialogHelper/dialogHelper.js` L159-250 |
| Action sheet | `.actionSheetContent`, `.actionSheetTitle`, `.actionSheetText`, `.actionsheetDivider`, `.btnCloseActionSheet` | S `components/actionSheet/actionSheet.ts` |
| Toast | `.toastContainer` > `.toast` (`.toastVisible`, `.toastHide`) | S `components/toast/toast.ts` L12-46 |

## Library, search, settings, admin

| Area | Selector | Evidence |
| --- | --- | --- |
| Movies, TV, music, Live TV | `#moviesPage`, `#tvRecommendedPage`, `#musicRecommendedPage`, `#liveTvSuggestedPage` (all `.withTabs`) | S |
| Generic list | `.page.libraryPage` from `controllers/list.html` (no id) | S |
| Search | `#searchPage` (React page) | S `apps/stable/routes/search.tsx` |
| Preferences menu | `#myPreferencesMenuPage`, `.userPreferencesPage` | S |
| Preference pages | `#displayPreferencesPage`, `#controlsPreferencesPage`, `#languagePreferencesPage` (playback), `#homeScreenPreferencesPage` | S. **Upstream quirk:** the subtitles page also uses `id="homeScreenPreferencesPage"` (`controllers/user/subtitles/index.html`); do not target preference pages by id alone. |
| Metadata editor | `#editItemMetadataPage.metadataEditorPage` | S |
| Dashboard | `body.dashboardDocument`; legacy pages `.page.type-interior`; React/MUI pages via the dashboard `AppLayout` | S. MUI classes are hashed, so dashboard rules scope under `body.dashboardDocument` and stable MUI component classes (`.MuiDrawer-root`, `.MuiAppBar-root`) only. |

## CSS delivery

`components/CustomCss.tsx` renders server Branding CSS (unless the user ticked "disable server custom CSS") followed by the user's own Custom CSS, each as an inline `<style>` element. User CSS therefore wins ties against Branding CSS. Both load after the theme stylesheet. Both are Web-only (see `docs/clients.md`).

## Integration choice

### Options compared

| Option | Fit on this server |
| --- | --- |
| Built-in only (Branding or user CSS) | Works now for the CSS base (tasks 01-03, 08-12). Cannot run scripts, so no trailer, palette, expansion, or Resume/Next Up identity. |
| Media Bar Enhanced 3.13.1.0 (targetAbi 10.11.0.0) | Rejected as feature owner, see below. |
| JavaScript Injector style plugin | Not installed. Would add a second third-party dependency just to load one script, and still cannot fix the section identity gap. |
| **Small patch to Jellyfin Web v10.11.6** | **Chosen.** One reviewed patch adds a `jfgl` entry module, tags home sections with `data-jfgl-section`, and mounts a single feature host. Built from the pinned tag, installed by swapping the `jellyfin-web` folder with a dated backup kept. |

### Media Bar Enhanced findings (source at commit 44804362, not installed)

- **Delivery:** `ScriptInjector.cs` writes into `index.html` in the Web folder, and falls back to the File Transformation plugin on permission errors. On this install the Web folder is under `C:\Program Files` and the server runs as NetworkService, which cannot write there, and File Transformation is not installed. Automatic delivery would fail as installed.
- **Credentials in markup:** the client builds image and media URLs with `api_key=<accessToken>` query strings (`Web/mediaBarEnhanced.js`), which conflicts with "keep credentials out of markup".
- **Remote trailers on by default:** `PreferLocalTrailers = false`, `OnlyLocalTrailers = false`, YouTube iframe API and youtube-nocookie embeds present. Would need explicit local-only configuration.
- **Timed rotation by default:** `ShuffleInterval = 7000` slideshow. The brief wants one stable title per visit.
- **Account scope:** items are fetched under `Users/{userId}` with the signed-in user's token, which respects library access. `Config` endpoint has no `[Authorize]` attribute, so plugin settings are readable anonymously.
- **Duplicate banners and teardown:** would need runtime verification; not tested because nothing was installed.
- **Scope:** covers the featured banner only. Expanded cards, palette and section identity would still need our own code, giving two owners for Home.

Conclusion: one owner, the project patch. Media Bar Enhanced stays documented as an alternative if the owner later prefers a plugin and accepts its trade-offs.

### Build gap

The patch path needs `npm ci` and `npm run build:production` on the pinned tag. That failed in the cloud workspace because of a sandbox network rule (see `docs/target.md`). Task 04 must record a successful clean build on a machine with normal GitHub access before claiming a load path.
