# Jellyfin Web · Implementation prompt 02

Read `BRIEF.md` and `PROGRESS.md` in this instruction pack and the relevant implementation files. Use the same workspace as previous tasks.

Build an original Jellyfin Web theme. Keep artwork dominant, strengthen glass over imagery, soften it on plain pages and keep Continue Watching and Next Up prominent. Preserve Jellyfin's controls, focus, permissions, navigation, progress and playback. Keep the CSS usable without scripts. Treat trailer playback, colour extraction and rich expansion as separate enhancements.

Read the existing project and the relevant prior outputs. Use only selectors, components, events and APIs verified against the chosen Web build. New `jfgl` names belong to this project. Keep unrelated edits intact. Work on a development copy. Never commit access credentials, private images, signed URLs or production settings. A native screen cannot be styled with server CSS.

Implement this task only, including its focused tests. Prefer the existing toolchain. If a dependency is missing, complete independent work and record the specific gap. Return a short handoff with changed files, a reproducible check and its actual result, unresolved risks and the next task ID. Update the progress record. Distinguish reference tests from tests on the owner's server.

## 02 · Style navigation, sign-in and common controls

**Requires** 01

**Work area**  `theme/10-shell.css, theme/11-access.css, theme/12-controls.css`

1. Build an inset floating header over art. Keep the existing logo, tabs, search, cast, user switcher, Back and menu available when present. Use a quieter anchored header over lists. Keep the active destination identifiable without colour. Fix overlap by reserving the real header height on plain pages.
2. Adapt the drawer, tabs, tooltips, buttons, text inputs, selects, dialogs, context menus, toasts, error states and loading surfaces. Preserve view-specific positioning and modal focus. Never apply a common high stacking order to every control.
3. Style server selection, login, user tiles, password visibility, Quick Connect and recovery where offered. Use a neutral backdrop before authentication. Make keyboard focus and inline errors visible. Never expose another user's watch history or artwork on sign-in.
4. On mobile keep touch controls at least 44 × 44 CSS px and clear of sensor insets. Collapse secondary navigation into an existing accessible menu only if all destinations remain reachable. Keep the mobile keyboard from covering the focused input.

**Pass** — Walk sign-in, a rejected login, user switching, menu opening, search, a modal and Back using keyboard and touch on a test instance. Test a long username, 200% zoom and landscape. Verify headings clear the header and the lowest button is reachable.

### Target checks

| Area | Exercise | Expected |
| --- | --- | --- |
| Access | Use a test sign-in, error path, user selection, dialog and Back. | All actions remain reachable. No private content before authentication. |
