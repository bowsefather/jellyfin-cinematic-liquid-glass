> For the 20 December 2026 build see [current setup](../README.md) and [revision checks](../REVISION.md). The records below describe earlier iterations.

# Verification results — Web v12.4 development preview

Target commit `0a580ce8df89282dfd120b6d5efb8e106da23bd5`. All tests here are on synthetic fixtures or local project source, not a running Jellyfin server. See QA.csv for every acceptance row.

## Earlier checks

See [the visual repair notes](../VISUAL-FIX.md) for the current test status. These earlier browser results predate the visual repair.

- Node 22.16.0, npm 10.9.2: 34 Node tests passed at task 13. Includes individual feature switches, low-effects restoration, repeated lifecycle calls, mocked permissions/account change, palette cancellation, card identity and structural CSS validation. This is not upstream lint or webpack.
- Chromium 144.0.7559.96 via Playwright: `python tests/browser-feature.py` exercises generated WebM playback (muted, pause and fallback, cleanup, reduced motion, competing playback) and mocked native actions; `python tests/browser-cards.py` exercises desktop hover, keyboard, Back and emulated touch. No real Jellyfin stream.
- `python tests/browser-surfaces.py` exercises CSS-only fixtures at 1366×768, 1440×900, 360×800, 390×844, 844×390, 768×1024 and 1920×1080. No horizontal document overflow; keyboard controls, synthetic version select, footer spacing, OSD hidden pointer handling, recovery fields, low effects, forced colours, RTL and 200% root font scaling passed. Root scaling is not browser zoom. TV is a layout class, not a remote test. No network requests in this CSS fixture.
- Synthetic 250-card scroll comparison: see `evidence/13/browser-surfaces.txt` for frame intervals. Not a weak-client or actual library benchmark. Screenshots show only synthetic content; no private artwork.

## Release gates still open

- Actual exact upstream checkout, patch application, dependencies, lint and baseline/patched production builds; current environment cannot resolve GitHub and has an older Node/npm toolchain.
- Stock and patched isolated instance: login, Branding, all shelves, native navigation, version/subtitle/audio selections, playback and recovery. Real permitted/restricted profiles, network requests and cache isolation. Verify local trailer direct stream compatibility, no progress mutation, image errors and contrast on bright real frames. Do not capture tokens in evidence.
- Real desktop, Android phone WebView and any TV Web browser: marker checks, zoom, touch/swipe, remote, long translated strings, weakest-client scrolling, repeated route changes, idle network. Native Android TV is unchanged by design.
- Task 09 retains native artwork placement and title/logo behavior, rather than implementing all requested custom placement and duplicate-title suppression. Task 12 retains native content inside less-verified admin/plugin routes; shared shell and Branding styling only. Enhancement strings are currently English. No release sign-off.

Run each browser script with Python Playwright and Chromium available (`CHROMIUM` may specify executable). The feature fixture also requires FFmpeg. Use the existing project `node --test` and `node build.mjs`; read the logs in `evidence/13/` for exact execution results. Real-device observations belong in new QA rows, never overwrite these fixture results as if they were live.

## Task 14 package / rollback rehearsal

Two additional Node tests reconstruct only original hunk context (not upstream source), apply/reverse the cumulative patch using Git, and check exact byte restoration. A separate temporary-directory test swaps synthetic Web directories, restores CSS and checks that unrelated preferences are byte-identical. These are local filesystem rehearsals, not Windows service, login, playback or dashboard validation. See `evidence/14/` and Q24. The repeat upstream retrieval attempt failed with Git exit 128 (DNS resolution). No TLS bypass, production build or live deployment occurred.
