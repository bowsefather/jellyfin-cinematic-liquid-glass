# Runtime observations, task 00

Captured 2026-12-19 from a desktop browser on a Windows test host (Chrome 156 engine, viewport 604 x 905). Read-only. Not signed in. Server identifiers and plugin inventory omitted from repository copy.

## GET /System/Info/Public (anonymous)

```json
{"LocalAddress":"http://127.0.0.1:8096","ServerName":"REDACTED","Version":"10.11.6","ProductName":"Jellyfin Server","OperatingSystem":"","Id":"REDACTED","StartupWizardCompleted":true}
```

## Web client at http://localhost:8096/web/

- `ApiClient.appName()` = `Jellyfin Web`, `ApiClient.appVersion()` = `10.11.6`
- Base path: none. Web served at `/web/`, hash routing (`#/login`, `#/home`).
- `<html class="preload layout-desktop" dir="ltr" lang="en-us">`, `<body class="hideMainDrawer mouseIdle">`
- `localStorage.layout` = null, so the stable layout is active in this browser (experimental React layout not selected).
- Stylesheets: hashed webpack chunks plus `themes/dark/theme.css` (Dark is the configured default theme).
- No third-party script tags in the page. No JavaScript Injector, File Transformation or Media Bar script present.
- Cast sender scripts load from gstatic.com (stock Chromecast plugin).

## Branding (anonymous)

- `GET /Branding/Configuration` = `{"LoginDisclaimer":"","CustomCss":"\n","SplashscreenEnabled":true}`
- `GET /Branding/Css` = a single newline. No existing server-wide custom CSS to back up.
- Per-user custom CSS: unknown (requires sign-in; stored in each user's display preferences).

## web/config.json

`multiserver: false`, `menuLinks: []`, `servers: []`. Built-in plugin modules only: playAccessValidation, experimentalWarnings, htmlAudioPlayer, htmlVideoPlayer, photoPlayer, comicsPlayer, bookPlayer, youtubePlayer, backdropScreensaver, pdfPlayer, logoScreensaver, sessionPlayer, chromecastPlayer, syncPlay.

## Login page DOM (selector match counts)

| Selector | Matches |
| --- | --- |
| `#loginPage.page.standalonePage.backdropPage` | 1 |
| `.manualLoginForm`, `.visualLoginForm` | 1, 1 |
| `.btnQuick`, `.btnForgotPassword`, `.btnSelectServer`, `.loginDisclaimer` | 1 each |
| `.skinHeader.skinHeader-withBackground.skinHeader-blurred` | 1 |
| `.headerTop`, `.headerLeft`, `.headerRight`, `.headerTabs`, `.pageTitle` | 1 each |
| `.headerBackButton`, `.headerSearchButton`, `.headerUserButton`, `.mainDrawerButton` | 1 each |
| `.mainDrawer`, `.mainAnimatedPages`, `#reactRoot` | 1 each |
| `.backdropContainer`, `.backgroundContainer`, `.backdropImage` | 1 each |
| `.nowPlayingBar`, `.dialogContainer`, `.MuiAppBar-root` | 0 (not present on login) |

Computed `.skinHeader`: `position: fixed`, height about 45.7 px, background `rgba(0,0,0,0.4)`, `backdrop-filter: none`, `z-index: 999`.
Body font stack: Noto Sans family.

Login backdrop: `.backdropImage` uses `/Branding/Splashscreen`, which the server builds from library artwork. It is visible before authentication. See the sign-in note in docs/target.md.

## Filesystem names only (no file contents read, no folders connected)

- `C:\Program Files\Jellyfin\Server\` contains `jellyfin-web`, `jellyfin-windows-tray`, `Resources`, `ServerSetupApp`, `wwwroot`.
