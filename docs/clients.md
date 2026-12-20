# Current reference — Web v12.4

The intended clients include a phone and native Android TV. Current client behavior and branding remain unverified. Q01 is outstanding. The matrix below records historical 10.11.6 observations and expectations.

# Historical device inventory (10.11.6 observations; not current acceptance)

Updated 2026-12-19. Historical client categories: desktop browser, phone and Google TV.

Columns: UI engine, loads this server's Web bundle, applies server (Branding) CSS, can run project enhancements, input methods, evidence.

| Client | UI engine | Loads server Web bundle | Applies server CSS | Can run enhancements | Input | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| **Desktop browser on the server PC** via `http://localhost:8096/web/`, Jellyfin Web 10.11.6 | Browser engine (exact browser and version unknown; Chromium 156 observed on the test host) | Yes | Yes | Yes, once the patched Web folder is installed | Mouse, keyboard | Owner statement; runtime observation 2026-12-19 |
| **Phone: Jellyfin for Android on a Android phone** | Android WebView wrapper around Jellyfin Web | Expected yes (official wrapper design), not yet observed | Expected yes, not yet observed | Expected yes if it loads the server bundle, not yet observed | Touch | Historical logs confirmed the Android client; app version was not recorded. |
| **TV: Google TV device, Jellyfin for Android TV** | Native Android TV app (not a WebView) | No | No | No | D-pad remote | Historical logs confirmed a native Android TV session; app version was not recorded. |

## What this means for the theme

- **Desktop browser:** intended primary target. Actual signed-in v12.4 compatibility not verified.
- **Phone:** CSS and enhancements should reach it, but only after QA check 01 shows the app really loads the server's Web bundle. The hover-based card expansion does not apply on touch; task 07 provides the labelled preview button and sheet instead.
- **TV:** confirmed native Android TV app, so the theme cannot reach it at all. Server CSS and Web patches never touch native screens. Two Web routes exist, neither great on this TV:
  1. A third-party browser from the Play Store pointed at `http://YOUR-SERVER:8096/web/`. It would get the theme and TV layout, but remote navigation in Android TV browsers is often poor and playback may be weaker than the native app.
  2. Keep the native app for TV viewing and accept that it looks stock.
  A themed native TV app would be separate Android development, outside this brief.

## Still to confirm

- Exact app versions: Dashboard, Devices lists every app and version once signed in as admin.
- Which desktop browser and version.

## Marker test plan (QA check 01, not yet run)

1. On a development instance only, set Branding CSS to `body::after{content:"JFGL-CSS";position:fixed;left:0;bottom:0;z-index:2147483647;background:#ff0;color:#000;font:12px monospace}` and load each client.
2. Separately, in the patched dev build, have the entry module set `document.documentElement.dataset.jfglScript = "1"` and show a "JFGL-JS" badge.
3. Record per client: CSS badge yes/no, script badge yes/no, exact app version. Remove both markers afterwards.

## Current v12.4 evidence and feature reach

| Client | CSS | Enhanced | Actual evidence |
| --- | --- | --- | --- |
| Chromium 144 synthetic desktop | Tested fixture | WebM and cards fixture | 1366×768, 1440×900; no upstream app |
| Chromium mobile touch emulation | Tested fixture | Explicit touch sheet fixture | 360×800, 390×844, 844×390, 768×1024; no physical client |
| Chromium TV class | Tested fixture | Not remote-tested | 1920×1080 layout only |
| Owner desktop 12.4 | Expected | Expected after validated patch | Not tested |
| Android phone Jellyfin Android | Expected if server Web is loaded | Same condition | Not tested |
| Native Android TV client | No | No | Owner-reported version; no current device test |
| TV browser | Conditional on Web loading | Conditional on Web loading and supported APIs | Not tested |

Native parity would require independent Android client design and implementation for Home, browse, details, player, settings and D-pad focus, plus its own signed build and distribution. No native work is included.
