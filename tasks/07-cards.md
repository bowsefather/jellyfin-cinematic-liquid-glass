# Jellyfin Web · Implementation prompt 07

Read `BRIEF.md` and `PROGRESS.md` in this instruction pack and the relevant implementation files. Use the same workspace as previous tasks.

Build an original Jellyfin Web theme. Keep artwork dominant, strengthen glass over imagery, soften it on plain pages and keep Continue Watching and Next Up prominent. Preserve Jellyfin's controls, focus, permissions, navigation, progress and playback. Keep the CSS usable without scripts. Treat trailer playback, colour extraction and rich expansion as separate enhancements.

Read the existing project and the relevant prior outputs. Use only selectors, components, events and APIs verified against the chosen Web build. New `jfgl` names belong to this project. Keep unrelated edits intact. Work on a development copy. Never commit access credentials, private images, signed URLs or production settings. A native screen cannot be styled with server CSS.

Implement this task only, including its focused tests. Prefer the existing toolchain. If a dependency is missing, complete independent work and record the specific gap. Return a short handoff with changed files, a reproducible check and its actual result, unresolved risks and the next task ID. Update the progress record. Distinguish reference tests from tests on the owner's server.

## 07 · Build expanding movie and series cards

**Requires** 03, 04, 06

**Work area**  `theme/40-cards.css, enhancements/cards.*, integration/cards/`

1. Keep resting posters clean. Preserve watched flags, progress, item menus and native keyboard actions. The CSS-only version gets a small focus lift and visible existing actions. Full expansion needs actual metadata and controls. Reuse an existing accessible preview when possible.
2. On a fine pointer, open after about 320 ms on a stable card. Cancel while scrolling or crossing several cards. Anchor one preview to its source without changing row height. Try roughly 1.4 times the tile width, bounded to 280–410 px when space allows. Switch to an in-bounds sheet on narrow screens. Clamp or flip at every edge. If the rail clips it, use the app's overlay layer and track the anchor.
3. Use wide still artwork, a dark information panel, title, available facts such as year, runtime and certification, two lines of summary and an episode or progress cue where applicable. Offer native Play or Resume, Details, Favourite and More when permitted. Keep actions distinct from the underlying tile. No additional autoplaying card trailers.
4. Give keyboard and remote users a clear focus ring and a discoverable preview action. Allow moving into the preview, activating its controls and dismissing with Escape or Back. Preserve the default Enter action and do not steal focus on hover. For touch, retain a normal tap to open and offer a labelled preview button to open a sheet. A swipe must scroll without opening anything.
5. Keep the preview open while either the source or panel has pointer or focus. Allow a short crossing delay. Suppress immediate reopening after dismissal. Outside press closes it. Restore focus sensibly when a focused panel closes. Dismiss recycled anchors. Abort stale metadata requests. Render a useful partial preview if fields are missing.

**Pass** — Test the first and last visible tiles, top and bottom rows, rapid pointer movement, horizontal scroll, Tab and Shift+Tab, remote Back, touch scroll and reduced motion. No duplicate action, clipping, accidental play, focus trap or row movement. Verify the selected item ID on every action.

### Target checks

| Area | Exercise | Expected |
| --- | --- | --- |
| Hover | Cross the first and last poster, enter the panel, then dismiss it. | No clipping, row shift, unwanted playback or immediate reopening. |
| Non-mouse input | Use keyboard preview, Escape and Tab. On touch swipe, then use preview. | No trap. Correct title opens. Swipe only scrolls. Focus returns predictably. |
