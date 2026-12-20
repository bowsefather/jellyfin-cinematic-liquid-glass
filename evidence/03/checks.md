# Task 03 verification

19 December 2026 · Jellyfin Web v12.4 Classic Dark source reference · Node 24.24.0

From the extracted `jfgl` folder run

```sh
node build.mjs
node --check tests/03-home.js
node tests/build-preview.mjs
node --test
```

[All 22 Node tests passed](node-tests.txt). The five Home tests cover stylesheet scope and ordering, progress geometry, responsive sizing, fixture controls and fixture data. The data test exercises 24 combinations of three title counts, four row choices and the sample banner on or off. This tests the synthetic model independently of browser rendering.

The standalone preview embeds the delivered CSS, test illustrations and JavaScript. The HTML check found unique IDs and no external dependencies. Two rebuilds from the extracted package produced byte-identical CSS. SHA-256 is `ec5778ada043f036ba151bcca6121146c03b7161d598919e1b48d0c40822c6c3`.

## Calculated sizes

| Target | Shared gutter | Nominal wide artwork |
| --- | ---: | ---: |
| 1366 × 768 | 61 px | 277 × 156 px |
| 1440 × 900 | 64 px | 293 × 165 px |
| 390 × 844 | 17 px | 274 × 154 px |

These are formula estimates with a 16 px root font and zero sensor inset. They subtract the card gap from the outer width before applying the stock 16∶9 aspect ratio. Native zoom, safe areas, scrollbars and user preferences can change the actual sizes.

## Still open

The local Chromium launcher lacks its browser executable. No rendered sizes, before-and-after screenshots, keyboard navigation, touch scrolling, RTL placement, client delivery or server playback results were captured. The [guide](../../docs/home.md) describes how to run the interactive checks and verify Q05 on a test instance.
