# Task 02 verification

19 December 2026 · Jellyfin Web v12.4 source reference · Classic Dark · Node.js 24

## Reproduce

From the project directory run

```sh
node build.mjs
node --check tests/02-shell.js
node --test
```

The output uses all six numbered CSS modules, starting with the three foundation files. SHA-256 of the supplied stylesheet is `a5ab5a3a9125bbc6f4e4a543e3b588c2fd1845b5f75005d870cb07d379a89fb1`.

## Results

- 17 Node tests passed. The [test log](node-tests.txt) includes ten builder tests, one calculated colour check and six static shell checks.
- The new checks inspect dependencies, generated selectors, header pointer handling, stacking, selected navigation, focus declarations, visibility rules, pre-login backgrounds and fixture references. These checks inspect source text. They cannot measure layout or prove the final cascade.
- Syntax validation passed for the local browser script. An additional HTML inspection using lxml found unique IDs, both local resources present and exactly one target for each of the 36 distinct literal selectors used by the single-element helpers.
- The Chromium executable was missing. No browser screenshots, browser execution, live server or hardware results are claimed. The desktop and Pixel checks, keyboard flow, mobile keyboard, safe areas, header clearance, zoom and sign-in privacy are still open under Q04.
- See the [trial guide](../../docs/02-trial.md) for synthetic and real-instance tests. The standalone stylesheet contains no JavaScript.
