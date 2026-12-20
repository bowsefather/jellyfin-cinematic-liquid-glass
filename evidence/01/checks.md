# Task 01 check record

19 December 2026 · Web v12.4 source reference · Linux · Node.js 24.24.0

From the project directory, the following commands completed successfully.

```sh
node build.mjs
cp dist/theme.css ../build-check.css
node build.mjs
cmp dist/theme.css ../build-check.css
node --check tests/01-foundation.js
node --test tests/build.test.mjs tests/contrast.test.mjs
sha256sum dist/theme.css
```

Both builds produced identical CSS. Its SHA-256 digest is `427c4365d1e21c0ad5de897a4bdf9b2d657f8381f8bfa922304c2fe25512301e`. The [test output](node-tests.txt) records ten builder checks and one contrast check with multiple assertions. The fixture JavaScript passed syntax validation only.

## Contrast calculations

The test reads the built stylesheet, composites both dark fills over uniform white and black and checks solid surfaces. It computes contrast from relative luminance. The original control edge measured 2.80∶1 on the art fill over white. The revised edge uses `#a9b6c9` with dark outer separation.

| Pair | Lowest calculated contrast | Target |
| --- | ---: | ---: |
| Text and fill | 8.28∶1 | 4.5∶1 |
| Muted text and fill | 5.16∶1 | 4.5∶1 |
| Focus ring and fill | 5.92∶1 | 3∶1 |
| Control edge and fill | 4.29∶1 | 3∶1 |
| Focus ring and dark separator | 13.24∶1 | 3∶1 |

## Remaining tests

The workspace Chromium launcher lacked its executable. The managed browser could not reach the local test page. No browser results or screenshots were captured. The [fixture instructions](../../docs/foundation.md) describe the intended manual checks. Rendered contrast, stock style interactions, keyboard use, reduced effects, forced colours, hidden states, dialogs and stock Jellyfin routes still require browser testing. Server access, client verification and deployment were outside this run.
