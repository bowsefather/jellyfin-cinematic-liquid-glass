# Jellyfin Web · Implementation prompt 12

Read `BRIEF.md` and `PROGRESS.md` in this instruction pack and the relevant implementation files. Use the same workspace as previous tasks.

Build an original Jellyfin Web theme. Keep artwork dominant, strengthen glass over imagery, soften it on plain pages and keep Continue Watching and Next Up prominent. Preserve Jellyfin's controls, focus, permissions, navigation, progress and playback. Keep the CSS usable without scripts. Treat trailer playback, colour extraction and rich expansion as separate enhancements.

Read the existing project and the relevant prior outputs. Use only selectors, components, events and APIs verified against the chosen Web build. New `jfgl` names belong to this project. Keep unrelated edits intact. Work on a development copy. Never commit access credentials, private images, signed URLs or production settings. A native screen cannot be styled with server CSS.

Implement this task only, including its focused tests. Prefer the existing toolchain. If a dependency is missing, complete independent work and record the specific gap. Return a short handoff with changed files, a reproducible check and its actual result, unresolved risks and the next task ID. Update the progress record. Distinguish reference tests from tests on the owner's server.

## 12 · Finish settings, administration and remaining routes

**Requires** 01, 02, 11

**Work area**  `theme/90-settings.css, theme/91-admin.css, docs/coverage.md`

1. Use the same typography and spacing with quieter surfaces, opaque inputs, obvious selected tabs and solid tables. Keep functional density for administration. Preserve help text, paths, code editors, logs, validation, warnings, role indicators, dialog actions and destructive-action emphasis.
2. Check profile, display, subtitle, playback and home preferences, dashboard, libraries, users, metadata editor, tasks, devices, plugins, branding and other sections exposed by this build. Keep custom CSS and removal controls easy to find even with the theme active. Isolate unusual plugin pages from broad rules.
3. Compare all discovered routes with the completed modules and list remaining gaps by owner. Extend shared coverage only when the target is verified. Separate unavailable, native, disabled, externally hosted and untested screens. Do not modify an account, delete media, run tasks or change live settings for a visual test.

**Pass** — On an isolated instance, check a long form with validation, a dense table, a modal, a branding editor and a non-admin account. At phone width tables may scroll within their panels. The page itself must remain usable. Confirm the recovery control is reachable with keyboard and all private data is removed from screenshots.

### Target checks

| Area | Exercise | Expected |
| --- | --- | --- |
| Admin | Inspect a form, branding editor, table and validation on a test instance. | All labels, warnings, save and recovery actions remain accessible. |
