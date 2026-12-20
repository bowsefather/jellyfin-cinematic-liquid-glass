# Classic Web integration • task 14 development preview

**Provisional for [Jellyfin Web v12.4](https://github.com/jellyfin/jellyfin-web/tree/0a580ce8df89282dfd120b6d5efb8e106da23bd5).** The patch targets commit `0a580ce8df89282dfd120b6d5efb8e106da23bd5`. It has passed source-level simulations. A full webpack build and a signed-in trial on an isolated server are outstanding. The installed Web version needs separate confirmation.

## Load path

1. Classic Home creates `HomeTab` in `src/apps/legacy/controllers/hometab.js`. Its `onResume` starts `src/jfgl/home.js` independently of normal shelf rendering. The helper checks the current client and user before and after awaiting the profile and optional imports.
2. `src/components/homesections/homesections.js` sets `data-jfgl-section` in `loadSection()` from the real section type. Empty slots lose the attribute. Keep the [saved profile order](home.md#set-the-order). Inspect the tag on the outer slot, including for Latest Media.
3. `src/jfgl/entry.mjs` creates at most one hidden `jfgl-feature` immediately before the direct `.sections` child of `#homeTab`. The current feature, trailer, palette and card modules register here. The host stays hidden until a permitted featured title is ready. Stock Home loads independently.
4. `src/jfgl/bridge.mjs` and `src/jfgl/bridge-native.js` supply the [module interface](../enhancements/README.md). The native adapter uses the current client's server and Jellyfin's SDK. Native item actions use `src/components/shortcuts.js`. No third-party plugin or additional package is required.
5. `src/jfgl/pages.js` adds scoped Classic browsing cards, and `detail-palette.js` applies per-detail artwork tint. Search has a clear button and error state.
6. Pause, destruction, local sign-in and sign-out invalidate pending work, remove listeners and release the mounted instance. The next Home resume establishes a new scope. Import failure leaves native rendering in control.

## Build on a development machine

Use Git, Node.js 24 and npm 11. Upstream specifies Node ≥24.0.0 and npm ≥11.0.0. Use the pinned Web checkout's `package-lock.json` with `npm ci`, including `@jellyfin/sdk` 1.0.2. Do not use the original 10.11 toolchain. Start in the extracted `jfgl` folder with a clean sibling directory available. Stop on any nonzero command result.

```powershell
$project = (Get-Location).Path
node build.mjs
node --test
node integration/make-patch.mjs
$patch = (Resolve-Path integration/patches/jfgl-v12.4.patch).Path
git clone --depth 1 --branch v12.4 https://github.com/jellyfin/jellyfin-web.git ../web-12.4-dev
Set-Location ../web-12.4-dev
if ((git rev-parse HEAD) -ne '0a580ce8df89282dfd120b6d5efb8e106da23bd5') { throw 'Unexpected Web revision' }
npm ci
npm run build:production
# Keep a private copy of the stock dist before building again.
# Run the upstream lint script if present (inspect npm run for exact scripts).
git apply --check $patch
git apply $patch
node "$project/integration/check-patched.mjs" .
node "$project/integration/check-patched.mjs" . --disabled
node "$project/integration/check-patched.mjs" . --fail-import
npm run build:production
```

The first production build establishes the stock baseline. The second produces patched Web assets in `web-12.4-dev/dist/`. Use only a development instance for trials. The Node harness substitutes the browser and server, and switches off the loader in memory for the disabled test. Its results are separate from a production build.

**Stylesheet delivery.** For stock Web only, use `jfgl/dist/theme.css` once in a test profile or development Branding CSS, as described in [Foundation](foundation.md). Preserve previous values. The revised patch includes the exact standalone CSS in the global Webpack main entry. It is served before login; do not paste a duplicate into user or Branding CSS when using the enhanced build. After building run `node "$project/integration/check-dist-css.mjs" dist` from the upstream checkout to verify its initial HTML links the theme CSS. Native Android TV receives neither change.

## Controls and rollback

`enhancements/config.mjs` sets the master `enabled` switch (true by default). Setting it false disables optional module activation and lifecycle subscriptions. Static shelf tags and search UI edits remain; restoring stock assets removes all source changes. The independent flags `feature`, `trailer`, `palette` and `cardExpansion` default on; `lowEffects` defaults off. Low effects temporarily sets `data-jfgl-effects="low"` while the controller is active. Use the CSS-only override in INSTALL.md for global low effects. Disabling feature also removes its dependent trailer and Home palette surfaces.

To undo the Web changes, keep the exact applied patch and run these commands from the test checkout before regenerating the patch or editing patched files.

```powershell
git apply --reverse --check $patch
git apply --reverse $patch
npm run build:production
```

Serve the restored stock assets on the test instance and restore its previous CSS separately. To change switches, edit the project copy after reversing, regenerate the patch, then apply and rebuild. No change to server data, services or plugin configuration is needed for these source checks.

## Remaining checks

- **Q06** Confirm the served build, Classic layout and Dark theme. Count the single feature host and inspect the shelf tags on ten Home visits. Open a film, play, navigate back and switch accounts during loading. Check sign-out, missing chunk and disabled mode. Check actual artwork once a renderer exists.
- **Q07** Use a restricted profile with deliberately hidden titles. Verify the title list and inspect requests, actions and playback permissions without saving credentials. Synthetic tests cannot verify real permission enforcement or media handling. Repeat client checks separately on desktop and Android phone.

See [results](results.md) and [task 14 evidence](../evidence/14/) for current checks. The exact upstream build remains blocked; the harness is not executed against upstream.
