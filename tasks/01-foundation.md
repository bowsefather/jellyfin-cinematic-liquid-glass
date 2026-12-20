# Jellyfin Web · Implementation prompt 01

Read `BRIEF.md` and `PROGRESS.md` in this instruction pack and the relevant implementation files. Use the same workspace as previous tasks.

Build an original Jellyfin Web theme. Keep artwork dominant, strengthen glass over imagery, soften it on plain pages and keep Continue Watching and Next Up prominent. Preserve Jellyfin's controls, focus, permissions, navigation, progress and playback. Keep the CSS usable without scripts. Treat trailer playback, colour extraction and rich expansion as separate enhancements.

Read the existing project and the relevant prior outputs. Use only selectors, components, events and APIs verified against the chosen Web build. New `jfgl` names belong to this project. Keep unrelated edits intact. Work on a development copy. Never commit access credentials, private images, signed URLs or production settings. A native screen cannot be styled with server CSS.

Implement this task only, including its focused tests. Prefer the existing toolchain. If a dependency is missing, complete independent work and record the specific gap. Return a short handoff with changed files, a reproducible check and its actual result, unresolved risks and the next task ID. Update the progress record. Distinguish reference tests from tests on the owner's server.

## 01 · Build the CSS foundation and a reproducible bundle

**Requires** 00

**Work area**  `theme/00-tokens.css, theme/01-foundation.css, theme/02-glass.css, build configuration, dist/theme.css`

1. Translate the brief's table into prefixed custom properties for both glass strengths, surface, text, fallback accent, type, radii, rhythm, focus and motion. Use the selected Web layout hooks from `docs/hooks.md`. Scope resets to verified elements. Keep existing icon fonts, hidden states, scrolling containers and dialog visibility intact.
2. Build solid readable fills first. Enhance eligible surfaces with supported backdrop filters and a one-pixel inset highlight. Test prefixed support where appropriate. Keep decoration pointer-transparent. Give opaque controls the same geometry as glass controls. Include reduced-motion, reduced-transparency where supported, forced-colour and low-effects rules. Make the low-effects choice usable without new browser APIs.
3. Apply strong glass only to controls over artwork. On settings, lists and other plain pages use the quiet style. Derive the change from the surface or active view. Do not run image analysis for the CSS base. On white artwork the suggested 74% dark fill under muted text gives approximately 5.2∶1 contrast before extra overlays. Keep highlights outside the text region and verify the rendered result.
4. Create one documented command that assembles existing numbered theme files in numeric order into `dist/theme.css` and validates the result. Use the project's build tooling if available. No remote theme imports, global font resets or global transition rules. Explain any necessary `!important` in a local comment. Rebuild after every CSS task.

**Pass** — Build twice and compare results. Test the bundle alone over bright art, dark art and a plain settings form. With filters off, text and focus indicators remain legible. A missing selector cannot hide an entire page. Save actual commands and a small reference screenshot set if available.

### Target checks

| Area | Exercise | Expected |
| --- | --- | --- |
| CSS alone | Disable all enhancements and load the CSS bundle. | Login, navigation, content, playback and settings work without a blank feature slot. |
| Readable glass | Use white and black art, then disable backdrop filters. | Controls remain legible. Text, focus and control contrast meet the brief. |
