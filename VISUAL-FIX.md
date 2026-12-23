> For the 20 December 2026 build see [current setup](README.md) and [revision checks](REVISION.md). The records below describe earlier iterations.

# Visual repair for Cinematic Liquid Glass

## Try the theme

- For an offline Home example, open [the preview](tests/jfgl-home-preview.html) in a browser. The titles and artwork are synthetic. The sample buttons open information dialogs.
- For CSS only, back up your current custom CSS and replace the previous theme block with [the complete stylesheet](dist/theme.css) once. Preserve unrelated styles. This path styles existing Jellyfin controls and shelves.
- For the featured title, trailer controls and expanded cards, use the [updated patch](integration/patches/jfgl-v12.4.patch) with the pinned Web source as described in [the integration guide](docs/integration.md). The patch includes the CSS. This archive contains source code and no compiled Jellyfin Web application.

## What changed

The previous offline Home file embedded an older stylesheet. The new preview uses the distributed CSS, a featured title and matching header measurements. It includes small phone and landscape sizes.

The Home banner now reuses space reserved for fixed navigation, lets large text grow, and reduces its height on short screens. A darker fade follows the text. Trailer controls sit in a separate group with accessible names. Missing backdrops fall back to a contained poster and then to text. The updated preview buttons occupy less artwork and expanded cards use their unscaled height for placement.

The Play action retains a dark label on hover. Audio and version selectors have larger targets and space above them. Search has one outer focus border. The login form and secondary action group share a width. Earlier screenshots in the evidence folder show the old version.

## Verification

Run the following commands from the project root with Node 24 and Git available.

```sh
node build.mjs
node integration/make-patch.mjs
node tests/build-preview.mjs
node --test
```

All 43 Node tests passed locally. These include source checks, simulated DOM behavior, palette contrast calculations and patch application against reconstructed file contexts. The CSS in the patch and preview matches the standalone file.

Browser rendering and real server behavior remain unverified for this revision. The local Chromium executable was unavailable. With Chromium and Python Playwright installed, run the scripts below. Set CHROMIUM to the executable path if necessary.

```sh
python tests/browser-home.py
python tests/browser-delivery.py
python tests/browser-surfaces.py
python tests/browser-feature.py
python tests/browser-cards.py
```

Check login, navigation, search and playback on an isolated client before deployment. [Rollback instructions](ROLLBACK.md) cover both installation paths.
