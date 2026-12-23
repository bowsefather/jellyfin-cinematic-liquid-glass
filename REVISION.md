> These notes describe the 20 December build. The 22 December revision is in the [change log](CHANGELOG.md). The build steps still apply; get the upstream source from the v12.4 tag as shown in [integration](docs/integration.md).

# Web 12.4 visual revision • 20 December 2026

## What changed

The Home artwork now fills the banner to its edges. A localized shadow keeps copy readable over light frames. Posters use a contained crop when the backdrop fails. The neutral page background stays consistent from Home through sign-in. Card shapes distinguish portraits from wide frames. The detail action group follows the title and aligns with the synopsis.

The header uses the native tabs. An SVG filter displaces the pixels under the selected tab. The horizontal drag uses pointer capture and returns to the original tab on cancellation. A tap remains a native click. The animation settles to the actual measured width of each tab. The visuals fall back to a simple highlight with reduced effects. TV and the video controls keep their normal placement.

The patch also repairs the upstream detail and search hunks, removes duplicate production entry registration and handles denied autoplay, missing path metadata and alternative local trailers. Edit `enhancements/config.mjs` to change `navigation`, `feature`, `trailer`, `palette`, `cardExpansion` or `lowEffects`. Disabling JavaScript enhancements leaves static CSS, first-launch layout selection and the small native search and section changes in place. Restore stock Web assets for a full rollback.

## Reproduce the package

Use Node 24, npm 11 and Git. Start inside the extracted theme project, beside the supplied `upstream` directory. The build uses the locked dependencies and the production Webpack configuration with the esbuild minifier to reduce peak memory. The normal upstream production command can also be used with the patch. Different minifiers produce different hashes.

```sh
set -e
node build.mjs
node integration/make-patch.mjs
node tests/build-preview.mjs
node --test
project="$PWD"
mkdir ../web-build
tar -xzf ../upstream/jellyfin-web-12.4.tar.gz --strip-components=1 -C ../web-build
cd ../web-build
git apply --check "$project/integration/patches/jfgl-v12.4.patch"
git apply "$project/integration/patches/jfgl-v12.4.patch"
node "$project/integration/check-patched.mjs" .
node "$project/integration/check-patched.mjs" . --disabled
node "$project/integration/check-patched.mjs" . --fail-import
npm ci --ignore-scripts --no-audit --no-fund
NODE_ENV=production GOMAXPROCS=3 NODE_OPTIONS=--max-old-space-size=4600 node node_modules/webpack/bin/webpack.js --config "$project/integration/webpack-compact.cjs"
node "$project/integration/check-dist-css.mjs" dist
git apply --reverse --check "$project/integration/patches/jfgl-v12.4.patch"
```

The upstream source archive has no Git metadata. Webpack can print a warning when it attempts to read a commit ID. The output Web directory is `web-build/dist`. The project folder's own `dist` directory contains CSS only.

## Verification scope

The Node checks cover generation, patch round trips, contrast, authorization boundaries, lifecycle cleanup and artwork fallback. The browser tests use Python Playwright. Set `CHROMIUM` to the path of a Chromium executable. From the project root run the following commands after building the Web client.

```sh
python tests/browser-navigation.py
python tests/browser-delivery.py
python tests/browser-feature.py
python tests/browser-home.py
python tests/browser-cards.py
python tests/browser-surfaces.py
python tests/browser-compiled.py ../web-build/dist
python tests/browser-compiled.py ../web-build/dist mobile
```

The compiled-client check intercepts HTTP and WebSocket traffic locally and supplies synthetic account, media and trailer responses. It needs no credentials. It exercises real client code and simulated server responses. Live server permissions, codecs in your library, deployment, cache updates, native wrappers, physical phones and Safari remain unverified. The standalone Home HTML fixture is an older layout test and cannot exercise these runtime interactions.

## Results for this archive

All 43 Node tests passed. The cumulative patch applied and reversed on a clean 12.4 source tree. The production build completed with the two Webpack asset and entry size warnings. Its initial HTML links the theme CSS. The desktop and mobile Chromium runs passed sign-in, Home, muted preview playback, pausing, switching to Favorites by dragging, returning Home and opening Details. The desktop title, button group and synopsis were checked for alignment. See the [build and browser log](evidence/revision/compiled.txt), [fixture results](evidence/revision/browser.txt), [integration results](evidence/revision/integration.txt) and [source tests](evidence/revision/source.txt) in the source archive.

The test suite checks behavior and layout. It cannot determine whether a particular server's artwork crops well or how a specific phone renders SVG refraction. Upstream lint and physical-device compatibility are outside these results.
