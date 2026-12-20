# Current reference — Web v12.4

Owner reports a Windows service upgrade to 12.4. Reference source is [v12.4](https://github.com/jellyfin/jellyfin-web/tree/0a580ce8df89282dfd120b6d5efb8e106da23bd5), requiring Node ≥24 and npm ≥11. Classic Dark is desired. Installed Web build, active layout, branding and signed-in views remain unverified. Q01 is outstanding. The inventory below records the earlier 10.11.6 environment.

# Historical 10.11.6 inventory — do not use for current build or installation

Historical status: **target identified** at the time of collection. Inventory date 2026-12-19. Evidence: `evidence/00/runtime-observations.md`, `evidence/00/source-selector-file-counts.txt`.

## Server and Web

| Field | Value | Evidence |
| --- | --- | --- |
| Server version | 10.11.6 | `/System/Info/Public` |
| Web version | 10.11.6 (Jellyfin Web) | `ApiClient.appVersion()` in the served client |
| Install method | Windows installer with tray app | `C:\Program Files\Jellyfin\Server\jellyfin-windows-tray`, `ServerSetupApp` |
| Web assets on disk | `C:\Program Files\Jellyfin\Server\jellyfin-web` | directory name only |
| Data and plugins | `C:\ProgramData\Jellyfin\Server\` | directory name only |
| Runs as | Windows service (`--service`), account NetworkService, not interactive | server log startup lines 2026-12-17 to 19 |
| Web origin and base path | `http://localhost:8096`, Web at `/web/`, no base URL prefix, hash routes | served page |
| HTTPS / reverse proxy | None observed. Plain http on port 8096 | server log, served page |
| Active layout | Stable (classic) layout. Experimental React layout is opt-in per browser via `localStorage.layout` | `RootAppRouter.tsx` line 21, runtime `null` |
| Default theme | Dark (`themes/dark/theme.css`) | served page, `config.json` |
| Server custom CSS (Branding) | Empty | `/Branding/Css` |
| Per-user custom CSS | **unknown** (needs sign-in per user) | |
| Login disclaimer | Empty | `/Branding/Configuration` |
| Splash screen | Enabled | `/Branding/Configuration` |
| Script-injection plugins | None installed (no JavaScript Injector, File Transformation, Media Bar) | plugin folder names, page scripts |
| Libraries, users, profiles | **unknown** (needs a signed-in admin view). One admin user seen signing in | server log |
| Local trailers present | **unknown** | |

## Source reference

| Field | Value |
| --- | --- |
| Repository | https://github.com/jellyfin/jellyfin-web |
| Tag | `v10.11.6` (matches the installed Web build exactly) |
| Commit | `ea2abad3e1671473d352b3ccf06f616c61ec9381` (2026-01-18) |
| package.json version | 10.11.6 |
| Toolchain | Node >= 20, npm >= 9.6.4 < 11, webpack 5 (`npm run build:production`), Vitest, ESLint |
| Newer upstream | 10.11.11 is the latest 10.11.x tag; a new `v12.x` line exists (v12.4 latest). Superseded by the owner-reported 12.4 upgrade; use the current reference above. |

Build check in the cloud workspace: `npm ci` **failed** with a proxy 403 on `classlist.js` (a dependency pinned to a GitHub archive URL). This is a sandbox network policy, not a source fault. Historical result only. The current 12.4 upstream build is also outstanding; see docs/results.md.

## Path map

The brief's work areas are relative to the implementation project.

| Brief path | Real location |
| --- | --- |
| project root | `jfgl/` (this folder; theme sources, docs, enhancement modules, patches) |
| `theme/`, `dist/`, `enhancements/`, `integration/`, `tests/`, `docs/` | `jfgl/theme/`, `jfgl/dist/`, `jfgl/enhancements/`, `jfgl/integration/`, `jfgl/tests/`, `jfgl/docs/` |
| upstream Web checkout (historical) | `upstream/jellyfin-web` at tag `v10.11.6` (separate clone, never edited in place except through `jfgl/integration/patches/`) |
| installed Web on the live server | `C:\Program Files\Jellyfin\Server\jellyfin-web` (read-only for this project, including task 14) |

## Sign-in privacy note (affects task 02)

The login page backdrop is `/Branding/Splashscreen`, a collage the server builds from library artwork, and it is shown before authentication. The brief asks for a neutral backdrop before sign-in. Options for task 02: hide `#loginPage .backdropContainer` art in CSS and show a neutral surface, or have the owner turn off the splash screen in Dashboard, Branding. Either is a later decision; nothing was changed.

## Typography note (affects task 01)

The stock body font is the Noto Sans family, which also covers CJK scripts. The brief asks for system sans. Task 01 should switch only Latin text to a system stack and keep Noto as fallback so non-Latin titles do not regress.

## Backup plan for existing customisations

- Server Branding CSS is empty today. Before any pilot, record its value again (it may change) by copying `GET /Branding/Configuration` into a private file outside this repository.
- Per-user custom CSS: before a one-user pilot, copy that user's Display, Custom CSS field to a private note.
- Web assets: before any enhanced install, copy `C:\Program Files\Jellyfin\Server\jellyfin-web` to a dated backup folder. The Windows installer also restores stock assets on reinstall or upgrade.
- Plugin configuration: `C:\ProgramData\Jellyfin\Server\plugins\configurations` backed up as a folder copy before installing anything.

## Library artwork gaps (affects tasks 05, 06, 07, 09)

Historical observations showed missing local artwork files. Those posters and backdrops render as blank or fallback tiles. An artwork-led theme depends on them, so the owner should run a metadata refresh with image replacement on the affected libraries before visual testing. Features must also handle missing art gracefully (already required by the brief).

## Unresolved facts

1. Which client apps and devices the owner actually uses, with versions (see `docs/clients.md`).
2. Exact app versions on the phone and TV (Dashboard, Devices, once signed in).
3. Resolved: Jellyfin runs as a Windows service under NetworkService, which cannot write to `C:\Program Files`. Installing a patched Web folder needs an administrator, then a service restart.
4. Users and profiles, and whether a restricted test account exists.
5. Libraries present (film, series, music, Live TV, books, photos) and whether local trailers exist.
6. Per-user custom CSS currently in use.
7. Whether a separate development instance can be run (recommended: a second Jellyfin 10.11.6 on another port with a copy of the config and test media).

## Sources (accessed 2026-12-19)

- Owner's server: `http://localhost:8096/System/Info/Public`, `/Branding/Configuration`, `/Branding/Css`, `/web/config.json`, `/web/` (read-only)
- https://github.com/jellyfin/jellyfin-web tag list and `v10.11.6` checkout
- https://github.com/jellyfin/jellyfin tag list
- https://github.com/CodeDevMLH/jellyfin-plugin-media-bar-enhanced at commit `44804362c4ca41b95092b26ab324694d0c6be5e6` (2026-12-17), manifest version 3.13.1.0
- https://jellyfin.org/docs/general/clients/css-customization/ (scope of user and server CSS)
