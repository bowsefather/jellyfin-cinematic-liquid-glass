> For the 20 December 2026 build see [current setup](README.md) and [revision checks](REVISION.md). The records below describe earlier iterations.

## Visual repair

See [the visual repair notes](VISUAL-FIX.md) for the current changes, source tests and remaining rendering checks. Earlier test results below apply to the versions tested at the time.

# Jellyfin theme progress

## Current development target • 19 December 2026

The owner reports upgrading Jellyfin Server to **12.4**. Use Jellyfin Web [v12.4](https://github.com/jellyfin/jellyfin-web/tree/v12.4) at commit `0a580ce8df89282dfd120b6d5efb8e106da23bd5`, Classic layout and Dark theme as the development reference. The actual served Web build, active layout, installed plugins and current CSS have yet to be measured after the upgrade. See [the scoped selector review](docs/hooks-12.4.md). Check each later screen against this version before styling it.

**Earlier target (task 00, historical).** Jellyfin Server 10.11.6 and Jellyfin Web 10.11.6 on Windows (installer with tray app), Web at `http://localhost:8096/web/`, stable layout, Dark theme, empty Branding CSS. Source reference: jellyfin-web tag `v10.11.6`, commit `ea2abad3e1671473d352b3ccf06f616c61ec9381`. See `docs/target.md`.

### Record after each task

Use one of `pending`, `in progress`, `passed`, `provisional` or `blocked`. A provisional result may support further development on the named reference build. It cannot prove compatibility with the owner's server. If only one screen or client is unavailable, carry on with independent work.

`Task ID • status • target or reference version • files changed • checks run and results • evidence paths • open issues • next task`

Keep this record with the source so a different model can continue without previous chat history.

| ID | Assignment | Status | Evidence or gap |
| --- | --- | --- | --- |
| 00 | Identify the real client and choose an integration | provisional | 10.11.6 discovery retained in evidence/00/. For 12.4 see docs/hooks-12.4.md. Client delivery Q01 pending. |
| 01 | Build the CSS foundation and a reproducible bundle | provisional | [Guide](docs/foundation.md) and [test evidence](evidence/01/checks.md). Browser and owner checks open. |
| 02 | Style navigation, sign-in and common controls | provisional | [Trial guide](docs/02-trial.md) and [test evidence](evidence/02/checks.md). Q04 pending. |
| 03 | Lay out Home, Continue Watching and Next Up | provisional | [Home guide](docs/home.md) and [test results](evidence/03/checks.md). Q05 awaits browser and device checks. |
| 04 | Connect enhancements to the verified Web build | provisional | [Integration](docs/integration.md) and [tests](evidence/04/checks.md). Web build, Q06 and Q07 remain open. |
| 05 | Build the featured title and moving trailer | provisional | evidence/05/checks.md; runtime gaps remain. |
| 06 | Derive restrained accent colours from artwork | provisional | evidence/06/checks.md; runtime gaps remain. |
| 07 | Build expanding movie and series cards | provisional | evidence/07/checks.md; runtime gaps remain. |
| 08 | Finish library browsing, search and discovery | provisional | evidence/08/checks.md; runtime gaps remain. |
| 09 | Create cinematic film, series and episode pages | provisional | evidence/09/checks.md; runtime gaps remain. |
| 10 | Style music, Live TV and other enabled libraries | provisional | evidence/10/checks.md; runtime gaps remain. |
| 11 | Style Web playback without changing playback behaviour | provisional | evidence/11/checks.md; runtime gaps remain. |
| 12 | Finish settings, administration and remaining routes | provisional | evidence/12/checks.md; runtime gaps remain. |
| 13 | Verify devices, accessibility and failures | provisional | evidence/13/checks.md; runtime gaps remain. |
| 14 | Package the theme and prove rollback | provisional | evidence/14/checks.md; runtime gaps remain. |

## Handoffs

Append the results of each run here. Keep secrets and personal media out of this record.

### 00 • passed • target Jellyfin Server 10.11.6 / Web 10.11.6 (tag v10.11.6, ea2abad) • 2026-12-19

- **Files changed:** `docs/target.md`, `docs/hooks.md`, `docs/clients.md`, `evidence/00/runtime-observations.md`, `evidence/00/source-selector-file-counts.txt`, `PROGRESS.md`.
- **Checks run:** anonymous read-only GETs on the owner's server (`/System/Info/Public`, `/Branding/Configuration`, `/Branding/Css`, `/web/config.json`); login-page DOM selector counts in the served client; directory-name listing of `C:\Program Files\Jellyfin\Server` and `C:\ProgramData\Jellyfin\Server\plugins` (no contents read); source inspection of jellyfin-web v10.11.6; source review of Media Bar Enhanced at 44804362. No writes to the server, no sign-in, nothing installed.
- **Failed check:** `npm ci` on the pinned tag in the cloud workspace, blocked by a proxy 403 on the `classlist.js` GitHub archive dependency. Sandbox limitation; rebuild needed elsewhere in task 04.
- **Decision:** feature owner is a small project patch against jellyfin-web v10.11.6 (entry module, `data-jfgl-section` tagging in `homesections.js loadSection()`, single feature host). Media Bar Enhanced rejected (index.html injection into Program Files without File Transformation, `api_key` tokens in media URLs, remote YouTube trailers and 7 s rotation by default, second owner for Home). Details in `docs/hooks.md`.
- **Open issues:** client apps and versions unknown; LAN/remote address unknown; service vs tray account unknown; per-user CSS unknown; libraries, users, local trailers unknown; no dev instance yet; login splash screen shows library art before sign-in (task 02 decision); no runtime evidence past the login page (signed-in views need a test account).
- **QA:** Q01 untested (marker plan written in `docs/clients.md`).
- **Next task:** 01 (CSS foundation). It needs only the verified hooks and can proceed now. Task 04 additionally needs a clean build on a machine with normal GitHub access.

#### 00 addendum • 2026-12-19

- Owner clients: desktop browser on the server PC (localhost), Android phone phone, Google TV device Google TV.
- Read-only access granted to `C:\ProgramData\Jellyfin\Server\log`; read three days of logs for client names and startup lines only.
- Found: server runs as a Windows service under NetworkService and listens on 0.0.0.0; phone uses "Jellyfin for Android"; no TV sessions in the period, so the TV app is unconfirmed (likely native Android TV app, which no server theme can reach).
- Consequence: Media Bar Enhanced auto-injection would fail on this install (NetworkService cannot write to Program Files). The patched Web install needs an administrator and a service restart.
- Files changed: `docs/target.md`, `docs/clients.md`, `docs/hooks.md`, `PROGRESS.md`.
- Next task: 01.

#### 00 addendum 2 • 2026-12-19

- TV confirmed from the server log: "Jellyfin for Android TV" (native) in a historical playback session. Server CSS and Web patches cannot reach it. Recorded in `docs/clients.md`.
- Found missing-image errors (local artwork files deleted or moved). Recorded in `docs/target.md`; owner action recommended before visual QA.
- Next task: 01.


### 00 • 12.4 reference update • provisional • 2026-12-19

The 10.11.6 inventory above remains historical. The post-upgrade selector review covers the foundation. The theme will still work in stages, starting with a standalone stylesheet. The later Web patch needs a fresh 12.4 checkout and a new integration test. Keep the project stylesheet separate from the upstream Web build. The original build attempt and Windows observations do not verify an installation on 12.4.

- Current scope and sources are recorded in `docs/target.md`, `docs/clients.md`, `docs/hooks.md` and `docs/hooks-12.4.md`.
- Q01 remains open. Record the actual Web version, layout, desktop browser and Pixel client. Check CSS and script delivery independently on a test instance. Leave native Android TV outside Web coverage.
- No production access, deployment or plugin work was carried out.


### 01 • CSS foundation • provisional • Web v12.4 Classic Dark • 2026-12-19

- Added three numbered modules under `theme/`, the dependency-free `build.mjs`, the pasteable `dist/theme.css`, focused tests in `tests/` and [usage instructions](docs/foundation.md). Updated the current reference, task index and QA records.
- Two builds matched byte for byte. All 11 Node tests passed after correcting the control-edge contrast on white. The browser fixture script passed a syntax check. See [check details](evidence/01/checks.md) and [Node output](evidence/01/node-tests.txt).
- Q02 is untested on Jellyfin. Q03 has calculated results only. Browser execution, screenshots, sign-in, real artwork, playback and mobile verification remain open. No live changes.
- **Next task 02** covers the shell, sign-in and common controls on the 12.4 reference. Verify the remaining shell hooks first. Keep this preview provisional until the client checks pass.


### 02 • Navigation, sign-in and common controls • provisional • Web v12.4 Classic Dark • 2026-12-19

- Added `theme/10-shell.css`, `theme/11-access.css` and `theme/12-controls.css`. Rebuilt `dist/theme.css` including the foundation. Retained stock header height and page spacing, styled the active navigation and provided neutral sign-in surfaces. Native browser tooltips and password controls stay with the browser.
- Added [trial instructions](docs/02-trial.md), source notes in `docs/02-*.md`, `tests/shell.test.mjs` and the local `tests/02-shell.html` and `tests/02-shell.js` fixture. Updated the index and QA record.
- All 17 Node checks passed. Browser script syntax and literal selector targets were checked. Read [the check record](evidence/02/checks.md) for limitations. No sign-in, deployment or live server changes took place.
- Q04 remains untested on a Jellyfin instance. The server splash must be disabled before testing pre-login privacy. Verify long labels, header clearance and the last reachable action on touch and at 200% zoom.
- **Next task 03** covers Home and shelves on the same Web 12.4 reference. Confirm current row identities before styling. Leave section tagging to task 04.


### 03 • Home and playback shelves • provisional • Web v12.4 Classic Dark • 2026-12-19

- Added `theme/20-home.css`, `theme/21-shelves.css`, the [Home guide](docs/home.md), [standalone preview](tests/jfgl-home-preview.html), focused tests and [test record](evidence/03/checks.md). Updated the cumulative stylesheet, handoff and QA matrix. No JavaScript was added to the theme.
- 22 Node tests passed, including the fixture data model across 24 combinations. Two clean rebuilds matched the delivered CSS. The browser and real server were unavailable. Q05 stays open.
- The existing per-user order is authoritative. Both playback rows share a monitor. Latest Media can contain nested rows. The stylesheet never selects by position or translated text.
- **Next task 04** integrates the enhancements against Web v12.4. Recheck the pinned commit in a separate Web checkout, establish a clean stock build first, then tag the actual Classic section type at render time. Keep the CSS usable on stock clients. Check user permissions and teardown before enabling features. No server deployment has been made.

### 04 • provisional • Web v12.4 • 19 December 2026

- Added the Classic Home patch, section tags, empty feature host, account-scoped bridge and feature switches in `integration/` and `enhancements/`. Kept the user's saved order and task 03 CSS.
- All 29 local tests passed, including seven new tests in `tests/integration.test.mjs`. The patch applied and reversed cleanly on both pinned source files. Simulated Home passed normal, disabled and failed-import runs. See [test results](evidence/04/checks.md).
- Git certificate verification blocked a full checkout. The [stock and patched Web builds](docs/integration.md), signed-in clients and restricted-user checks remain open. No deployment.
- **Next task 05** covers the featured title and trailer. The current host is deliberately hidden and empty.

### 05 • provisional • Web v12.4 reference

- Feature and local-only trailer modules, native transport, feature CSS, tests and trailer guide.
- Checks: Chromium in-memory fixture passed muted generated WebM playback, pause/scroll, native resume dispatch, denied/bad media, no-trailer, reduced motion and competing media release. No actual Jellyfin stream or progress verification. See `evidence/05/` for executed logs.
- Open: full pinned upstream build, live server/client acceptance. Next task 06.

### 06 • provisional • Web v12.4 reference

- Home and detail/album palette modules, small image sampler, independent config, scope-local wash and tests.
- Checks: 31 Node tests passed, including warm/cool, black/white/transparent/grey fallback, revision cache and stale result cancellation. Real canvas/contrast and detail patch application still unverified. See `evidence/06/` for executed logs.
- Open: full pinned upstream build, live server/client acceptance. Next task 07.

### 07 • provisional • Web v12.4 reference

- Expandable Home movie/series cards, viewport-clamped overlay, bridge card admission, native shortcut/favourite wiring, desktop/touch/keyboard controls.
- Checks: 33 Node tests passed. Chromium synthetic desktop and mobile fixture passed bounds, hover crossing, Escape, keyboard/Back, favourite dispatch, correct resume ID, recycled-card cleanup and explicit touch sheet. Real Jellyfin menu, actual remote and swipe tests remain open. See `evidence/07/` for executed logs.
- Open: full pinned upstream build, live server/client acceptance. Next task 08.

### 08 • provisional • Web v12.4 reference

- Library and search paint without changing native measurements; native clear and error states; scoped browse card lifecycle.
- Checks: CSS and Node regression suite pass; pinned source selectors and search hook verified. Actual search, filter, saved scroll, large library and profile tests remain unexecuted. See `evidence/08/` for executed logs.
- Open: full pinned upstream build, live server/client acceptance. Next task 09.

### 09 • provisional • Web v12.4 reference

- Native details ribbon, track selectors, next-up and episode list treatment; retained native banner and text-title behavior and local palette.
- Checks: CSS/Node regression pass. Pinned detail HTML and native version/season handlers inspected. Real movie/version/season playback, logo fallback and restricted profile remain untested. Native layout retained; no custom repositioning or duplicate-title suppression added. See `evidence/09/` for executed logs.
- Open: full pinned upstream build, live server/client acceptance. Next task 10.

### 10 • provisional • Web v12.4 reference

- Music list and lyric styling, native footer spacing, guide paint without geometry changes, medium-neutral artwork.
- Checks: CSS/Node regression pass. Pinned list, guide and footer selectors verified. Actual music queue, guide availability, album transitions, last row and other library types not tested on server. See `evidence/10/` for executed logs.
- Open: full pinned upstream build, live server/client acceptance. Next task 11.

### 11 • provisional • Web v12.4 reference

- Native Web OSD and mini-player styling without changing seek, subtitle, transition or playback logic; playback excluded from browse expansion.
- Checks: CSS and Node regression pass; exact OSD visibility classes and mini-player source inspected. Real seek, captions, fullscreen, native player and wake-up not tested; existing trailer competition synthetic checks retained. See `evidence/11/` for executed logs.
- Open: full pinned upstream build, live server/client acceptance. Next task 12.

### 12 • provisional • Web v12.4 reference

- Quiet native preference styling, scoped Branding editor and dashboard header, route coverage inventory.
- Checks: CSS and Node regression pass; Branding and Classic Display recovery controls verified from pinned source. No real admin form/table or non-admin test. Other dashboard content retained native rather than broad MUI overrides. See `evidence/12/` for executed logs.
- Open: full pinned upstream build, live server/client acceptance. Next task 13.

### 13 • provisional • Web v12.4 reference

- Added repeatable Chromium CSS-only viewport and accessibility fixtures; reran feature/card browser checks; added per-module feature switch and low-effects test.
- Checks: 34 Node tests pass; seven Chromium viewport checks and separate WebM and card fixtures pass. Synthetic scroll measured; no real device, upstream build, real profile, playback, contrast or privacy acceptance. See `evidence/13/` for executed logs.
- Open: full pinned upstream build, live server/client acceptance. Next task 14.

### 14 • provisional • Web v12.4 reference

- Packaged the complete source, reproducible CSS and patch, documented Windows CSS-only and enhanced installation, and added synthetic patch and file rollback rehearsals.
- Checks: 36 Node tests passed, including patch application/reversal on reconstructed hunk contexts and byte-identical restoration of synthetic Web/CSS/preferences files. Upstream Git fetch failed with DNS resolution (exit 128). No upstream lint, production build, Windows service or real rollback test. See `evidence/14/` for executed logs.
- Open: full pinned upstream build, live server/client acceptance. Next: actual pinned upstream checkout, baseline/patched builds and isolated instance QA Q01–Q24; close design gaps in tasks 09 and 12. No task 15.

### Repair 01 • global CSS delivery and login/Home styling

- Owner's installed screenshot showed feature markup without CSS. Original source patch omitted stylesheet delivery, requiring manual CSS installation, and prior browser fixtures injected CSS independently. Runtime failure cannot be fully diagnosed from screenshot alone.
- Added the exact generated CSS to the pinned webpack main entry so the enhanced build supplies pre-authentication and Home styles automatically. Added initial HTML artifact gate in GitHub Actions, source and artifact-check regression tests, and scoped stronger login, featured title, header and card styling. Existing switches, permissions, APIs and native navigation unchanged.
- Node 38/38 passed; existing synthetic feature/media and card Chromium checks passed. In-memory login fixture checks at 1440×900 and 390×844 passed. External stylesheet browser fixture blocked by browser navigation policy (ERR_BLOCKED_BY_ADMINISTRATOR); upstream GitHub DNS still blocked. No live/server changes. Actual compiled CSS verification and visual acceptance remain required.
- Next: push repair to existing repository; rebuild, confirm CSS artifact gate and use isolated instance to assess actual login/Home and remaining visual design gaps. No production certification.
