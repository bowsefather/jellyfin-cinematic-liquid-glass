# Jellyfin Cinematic Liquid Glass — Web 12.4 development preview

Cumulative tasks 00–14. Reference: [Jellyfin Web v12.4](https://github.com/jellyfin/jellyfin-web/tree/0a580ce8df89282dfd120b6d5efb8e106da23bd5), commit `0a580ce8df89282dfd120b6d5efb8e106da23bd5`, Classic layout, Dark theme. No server or plugin modifications were made during this implementation. This is **not a production-certified Web distribution**.

## Quick start

**CSS-only:** Download [`dist/theme.css`](dist/theme.css), open a disposable Jellyfin 12.4 Classic/Dark profile, and paste the CSS into Settings → Display → Custom CSS. See [installation](INSTALL.md) and [rollback](ROLLBACK.md).

**Full enhancements:** Require a patched Jellyfin Web build. The revised patch includes the global theme stylesheet, including login. Do not install a duplicate CSS bundle when using the enhanced build. The CSS file alone does not enable trailers, adaptive accents or interactive media previews. Follow [integration instructions](docs/integration.md).

This is an unofficial community theme, not affiliated with the Jellyfin project. No native Android TV support.

![Synthetic desktop details fixture](evidence/13/synthetic-detail.png)

*Illustrative synthetic test fixture, not a screenshot of a live Jellyfin instance.*

## GitHub Actions

Push this repository to GitHub to run **Theme checks** (Node 24 source tests and deterministic CSS/patch generation). To attempt the previously blocked upstream build, choose **Actions → Jellyfin Web 12.4 build (experimental) → Run workflow**. This checks the pinned commit, builds stock and patched Web, runs the integration harness and lint. If all steps pass, a private repository receives test-only stock and enhanced Web artifacts. A successful build does not establish live-server compatibility. Do not install them until isolated-instance QA is complete. No workflow connects to your server or deploys anything.

## Contents

- `dist/theme.css`: standalone, dependency-free CSS bundle. This is the only built distribution artifact; no webpack Web distribution is included.
- `theme/`: numbered source modules. Design tokens are in `theme/00-tokens.css`; edit and rebuild with `node build.mjs`.
- `integration/patches/jfgl-v12.4.patch`: cumulative reproducible source patch. `integration/make-patch.mjs` assembles it from the tracked hunks and modules in `integration/` and `enhancements/`.
- `INSTALL.md`, `ROLLBACK.md`, `docs/integration.md`: two installation paths, build, flags, recovery.
- `tests/`, `QA.csv`, `PROGRESS.md`, `docs/results.md`, `evidence/`: actual tests, remaining acceptance checks and synthetic screenshots.

## Features and boundaries

CSS-only supplies shell, native shelves, browsing, detail, music, guide, player and settings styling. The source patch adds Home featured art, local trailers, artwork accents, card expansion, section identity and small search UI changes. Native navigation and playback remain Jellyfin's responsibility. The theme does not add a media provider, account, plugin or server API. Local trailers are eligible direct-play MP4/WebM only; no remote trailer provider is enabled or implemented. Enhancement labels are currently English.

The master switch is `enhancements/config.mjs`; independent switches are `feature`, `trailer`, `palette`, `cardExpansion`, `lowEffects`. Rebuild after changes. For CSS-only mode use the stock Web assets and the CSS once. For shelf order, use user Settings → Home; see `docs/home.md`. Native Android TV is unaffected.

## Checks and licence

Run `node build.mjs`, `node --test`, and `node integration/make-patch.mjs` from the project. For browser checks, see `docs/results.md`. Upstream requires Node 24 and npm 11. This environment has Node 22.16.0 and npm 10.9.2 and cannot resolve GitHub; exact patch application, upstream lint/build and real server checks are not verified. See `QA.csv` before deployment.

No third-party images or extra runtime packages are supplied. The patch modifies Jellyfin Web source: retain upstream copyright/licence notices and comply with its GPL-2.0-or-later licence when distributing modified Web assets (as declared in the pinned upstream package.json). This package does not assign a new licence to the owner's original project. Synthetic fixture media is generated locally.

Before making this repository public, review the licence for the original theme code and obligations for modified upstream source and binaries. No new licence is assigned by this packaging step. Keep the original private checkpoint separately. The GitHub workflows have been authored but not executed on GitHub yet.
