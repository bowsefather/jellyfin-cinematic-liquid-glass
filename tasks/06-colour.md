# Jellyfin Web · Implementation prompt 06

Read `BRIEF.md` and `PROGRESS.md` in this instruction pack and the relevant implementation files. Use the same workspace as previous tasks.

Build an original Jellyfin Web theme. Keep artwork dominant, strengthen glass over imagery, soften it on plain pages and keep Continue Watching and Next Up prominent. Preserve Jellyfin's controls, focus, permissions, navigation, progress and playback. Keep the CSS usable without scripts. Treat trailer playback, colour extraction and rich expansion as separate enhancements.

Read the existing project and the relevant prior outputs. Use only selectors, components, events and APIs verified against the chosen Web build. New `jfgl` names belong to this project. Keep unrelated edits intact. Work on a development copy. Never commit access credentials, private images, signed URLs or production settings. A native screen cannot be styled with server CSS.

Implement this task only, including its focused tests. Prefer the existing toolchain. If a dependency is missing, complete independent work and record the specific gap. Return a short handoff with changed files, a reproducible check and its actual result, unresolved risks and the next task ID. Update the progress record. Distinguish reference tests from tests on the owner's server.

## 06 · Derive restrained accent colours from artwork

**Requires** 04, 05

**Work area**  `enhancements/palette.*, theme/31-palette.css`

1. Use the displayed feature's still backdrop on Home and the active title's art on details. For music use the active album cover only within its own view. Keep a card's accent local. Playing trailers and moving across a row must never recolour the whole interface frame by frame.
2. Reuse a suitable existing palette if its provenance matches the artwork. Otherwise sample an authorised, readable small image once per artwork revision, downscaled to about 48 × 27 pixels while preserving content. Ignore transparent pixels and near-black or white extremes. Group similar colours, favour a well-represented chromatic group, limit saturation and derive a soft ambient tint. For monochrome art, use a restrained neutral.
3. Set `--jfgl-accent` and a low-opacity wash on the owning surface. Use about 10–16% wash at the bottom of the feature, fading before the second shelf. Keep Play white and body copy neutral. Preserve the meaning of error, progress and selected states. Test final colour contrast against the composited UI.
4. Cache a bounded number of palettes in memory, keyed by account, item and art revision. Ignore stale responses, reset on account change and release temporary images. If canvas reads fail or artwork is unavailable, restore the fallback. Keep media on its existing authorised path and respect cross-origin restrictions. Avoid per-frame extraction, remote image analysis or a new full-resolution download for every tile.

**Pass** — Test warm, blue, greyscale, white, black, missing and unreadable art. Change titles rapidly while the first image is delayed. Only the latest title can set the tint. Verify distinct hues for warm and blue examples and stable text contrast throughout. A disabled palette leaves a coherent neutral theme.

### Target checks

| Area | Exercise | Expected |
| --- | --- | --- |
| Palette | Load distinct warm and cool art, missing art and a delayed prior image. | Ambient hue follows current art only. Fallback works. Controls remain readable. |
