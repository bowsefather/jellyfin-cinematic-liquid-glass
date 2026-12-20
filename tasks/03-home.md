# Jellyfin Web · Implementation prompt 03

Read `BRIEF.md` and `PROGRESS.md` in this instruction pack and the relevant implementation files. Use the same workspace as previous tasks.

Build an original Jellyfin Web theme. Keep artwork dominant, strengthen glass over imagery, soften it on plain pages and keep Continue Watching and Next Up prominent. Preserve Jellyfin's controls, focus, permissions, navigation, progress and playback. Keep the CSS usable without scripts. Treat trailer playback, colour extraction and rich expansion as separate enhancements.

Read the existing project and the relevant prior outputs. Use only selectors, components, events and APIs verified against the chosen Web build. New `jfgl` names belong to this project. Keep unrelated edits intact. Work on a development copy. Never commit access credentials, private images, signed URLs or production settings. A native screen cannot be styled with server CSS.

Implement this task only, including its focused tests. Prefer the existing toolchain. If a dependency is missing, complete independent work and record the specific gap. Return a short handoff with changed files, a reproducible check and its actual result, unresolved risks and the next task ID. Update the progress record. Distinguish reference tests from tests on the owner's server.

## 03 · Lay out Home, Continue Watching and Next Up

**Requires** 02

**Work area**  `theme/20-home.css, theme/21-shelves.css, docs/home.md`

1. Align title copy, shelf headings and cards to the same gutter. Reserve no blank space for a missing feature. Use an existing configurable home order where supported. Document the user's steps to place Continue Watching and Next Up first under the feature. Keep preferred library shortcuts and other shelves below. Never overwrite saved user choices silently.
2. If ordering cannot be configured, record the precise section IDs and render hook for task 04. Use the actual render order for any opt-in reordering. Ensure visual order matches tab and remote order. Do not use CSS order alone to move interactive rows.
3. Give in-progress titles wide artwork, visible progress and title or episode context. Next Up should make the series and episode easy to distinguish. Preserve Jellyfin's actual resume progress and episode logic. Keep Continue Watching and Next Up separate where supported. If a build combines them, document the native setting or limitation.
4. Maintain natural horizontal scrolling, page navigation, scroll snap where provided and reachable row-end actions. Reserve room for focused edges. Use the design table as a visual target and honour the user's library display choice. Hide only confirmed empty wrappers. Handle loading and errors separately.

**Pass** — Test rows with zero, one and many titles. With or without the feature, a viewer can reach a resume card immediately when one exists. Check 1366 × 768, 1440 × 900 and 390 × 844. Capture a before-and-after Home screenshot or mark it untested.

### Target checks

| Area | Exercise | Expected |
| --- | --- | --- |
| Shelf order | Open Home with both shelves, one and neither. Check short desktop and phone. | The first available shelf is visible. Keyboard order follows visual order. |
