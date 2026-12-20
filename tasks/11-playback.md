# Jellyfin Web · Implementation prompt 11

Read `BRIEF.md` and `PROGRESS.md` in this instruction pack and the relevant implementation files. Use the same workspace as previous tasks.

Build an original Jellyfin Web theme. Keep artwork dominant, strengthen glass over imagery, soften it on plain pages and keep Continue Watching and Next Up prominent. Preserve Jellyfin's controls, focus, permissions, navigation, progress and playback. Keep the CSS usable without scripts. Treat trailer playback, colour extraction and rich expansion as separate enhancements.

Read the existing project and the relevant prior outputs. Use only selectors, components, events and APIs verified against the chosen Web build. New `jfgl` names belong to this project. Keep unrelated edits intact. Work on a development copy. Never commit access credentials, private images, signed URLs or production settings. A native screen cannot be styled with server CSS.

Implement this task only, including its focused tests. Prefer the existing toolchain. If a dependency is missing, complete independent work and record the specific gap. Return a short handoff with changed files, a reproducible check and its actual result, unresolved risks and the next task ID. Update the progress record. Distinguish reference tests from tests on the owner's server.

## 11 · Style Web playback without changing playback behaviour

**Requires** 02, 05, 10

**Work area**  `theme/80-player.css, theme/81-miniplayer.css`

1. Inspect the exact Web player and mini-player controls. Use small translucent control groups and a dark bottom gradient only while controls are shown. Leave the picture untouched. Style only verified Web controls. Native or external players retain their own interface.
2. Preserve auto-hide, pointer wake-up, seek and buffered ranges, scrub preview, chapter marks, duration, volume, mute, speed, quality, audio, subtitles, fullscreen, picture-in-picture, casting and queue where supplied. Retain Play Next, skip controls and plugin buttons when present. Respect caption styling, subtitle position and existing keyboard shortcuts.
3. Keep controls clear of safe areas, seek targets and captions. Avoid blanket `video`, `canvas` or player-container effects. Check that decorative layers neither catch pointer events nor keep controls visible. Ensure no trailer player remains active while the real media session starts.

**Pass** — Test play, pause, seek, track change, subtitles on and off, hiding and waking controls, fullscreen, Back and resume after navigation. Inspect bright and dark footage. Check keyboard and touch with volume and seek sliders. Verify the mini-player never covers the final list item. Record any platform-native limits separately.

### Target checks

| Area | Exercise | Expected |
| --- | --- | --- |
| Playback | Seek, toggle subtitles, hide controls, wake, enter and exit fullscreen. | Video, captions and controls are intact. No overlay captures input while hidden. |
