# Jellyfin Web · Implementation prompt 10

Read `BRIEF.md` and `PROGRESS.md` in this instruction pack and the relevant implementation files. Use the same workspace as previous tasks.

Build an original Jellyfin Web theme. Keep artwork dominant, strengthen glass over imagery, soften it on plain pages and keep Continue Watching and Next Up prominent. Preserve Jellyfin's controls, focus, permissions, navigation, progress and playback. Keep the CSS usable without scripts. Treat trailer playback, colour extraction and rich expansion as separate enhancements.

Read the existing project and the relevant prior outputs. Use only selectors, components, events and APIs verified against the chosen Web build. New `jfgl` names belong to this project. Keep unrelated edits intact. Work on a development copy. Never commit access credentials, private images, signed URLs or production settings. A native screen cannot be styled with server CSS.

Implement this task only, including its focused tests. Prefer the existing toolchain. If a dependency is missing, complete independent work and record the specific gap. Return a short handoff with changed files, a reproducible check and its actual result, unresolved risks and the next task ID. Update the progress record. Distinguish reference tests from tests on the owner's server.

## 10 · Style music, Live TV and other enabled libraries

**Requires** 02, 06, 08

**Work area**  `theme/70-music.css, theme/71-other-media.css`

1. Use square album artwork and a restrained local colour wash on album and artist views. Keep tracks aligned by number, title, artist and time. Retain disc labels, play queue, sorting, playlist actions, lyrics where supplied, shuffle and repeat. Reserve enough scroll space for the mini-player.
2. For Live TV, retain channel logos, guide alignment, time markers, current programme, recording and schedule states. Keep dense guide rows readable and remote-friendly. Preserve horizontal time scrolling. Do not apply poster spacing or glass blur to each cell.
3. Check enabled books, audiobooks, photos, music videos, mixed libraries and other media views. Preserve each medium's aspect ratio and reading, playback or zoom controls. Keep captions and selected-state indicators legible. Document any disabled or unavailable views as such.

**Pass** — Verify switching albums while music continues, editing the queue on test data, viewing the last track, opening a guide entry where available and inspecting a non-video view. No poster crop on albums, wash over photos, layout drift in the guide or obscured mini-player controls.

### Target checks

| Area | Exercise | Expected |
| --- | --- | --- |
| Other media | Try a long album, queue, guide and other installed media types. | No blocked last row, guide misalignment or unintended artwork crop. |
