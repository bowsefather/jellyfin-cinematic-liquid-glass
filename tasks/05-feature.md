# Jellyfin Web · Implementation prompt 05

Read `BRIEF.md` and `PROGRESS.md` in this instruction pack and the relevant implementation files. Use the same workspace as previous tasks.

Build an original Jellyfin Web theme. Keep artwork dominant, strengthen glass over imagery, soften it on plain pages and keep Continue Watching and Next Up prominent. Preserve Jellyfin's controls, focus, permissions, navigation, progress and playback. Keep the CSS usable without scripts. Treat trailer playback, colour extraction and rich expansion as separate enhancements.

Read the existing project and the relevant prior outputs. Use only selectors, components, events and APIs verified against the chosen Web build. New `jfgl` names belong to this project. Keep unrelated edits intact. Work on a development copy. Never commit access credentials, private images, signed URLs or production settings. A native screen cannot be styled with server CSS.

Implement this task only, including its focused tests. Prefer the existing toolchain. If a dependency is missing, complete independent work and record the specific gap. Return a short handoff with changed files, a reproducible check and its actual result, unresolved risks and the next task ID. Update the progress record. Distinguish reference tests from tests on the owner's server.

## 05 · Build the featured title and moving trailer

**Requires** 03, 04

**Work area**  `theme/30-feature.css, enhancements/feature.*, integration/feature/, docs/trailers.md`

1. Render one title at a time. Prefer an existing curated selection visible to this user, else a permitted film or series with usable art. Keep it stable for the visit. Avoid compulsory timed rotations. Prefer a title with a playable trailer when several otherwise suitable choices exist. An item without a trailer is still valid. If there is no eligible item, collapse the feature and leave the shelves usable.
2. Show the backdrop immediately with a left text fade and bottom fade into Home. At the reading edge place a logo with title fallback, year, rating, duration if relevant, up to two lines of overview, Play or Resume, and Details. Use native actions and omit absent facts. Respect playback permissions. Never allow a trailer to intercept a click intended for the feature.
3. With Media Bar Enhanced, verify the installed version's settings and use its existing video element and controls where they meet this brief. Otherwise implement the feature through the bridge. A working moving preview with a known-good test trailer is required for the enhanced version. Use one preview player. Prefer a local trailer available to the account. Keep third-party providers off by default. A local preference alone may still permit remote fallback. Check network requests and use a local-only path when external sources are disabled.
4. Start muted and inline after about 1.5 seconds of stable visibility on capable desktop clients. Reveal the video only after the first frame is ready. Put accessible Pause or Play preview and Mute or Unmute controls within reach. Enable audio only by explicit action. On a phone, data-saving connection, reduced-motion setting or constrained TV, begin with a still and offer manual preview where supported.
5. On denied autoplay, timeout, unsupported codec, blocked embed or playback error, retain the still with working actions. When the preview ends, restore the still. Pause when out of view or hidden. On page exit, logout or main playback, stop and release the preview. Never restart a manually paused preview on scroll. Avoid background playback while music or other media is playing. A preview must not mark the film watched.

**Pass** — Record actual transitions from image to muted video to image, the blocked-play path, and the transition to a resumed film. Confirm no double audio, inaccessible buttons, blank flash, duplicate banner, main-item progress change or out-of-profile title. No automatic video requests in reduced-motion mode.

### Target checks

| Area | Exercise | Expected |
| --- | --- | --- |
| Working trailer | Load an eligible local trailer, pause, scroll away, return, start film. | Muted playback. Manual pause respected. No competing sound or changed film progress from preview. |
| Trailer failure | Simulate no trailer, rejected autoplay, a timeout and unsupported video. | Still image remains. Play or Resume and Details work. No retry loop. |
| Reduced motion and data | Turn each setting on separately. Check network before interaction. | No automatic video requests. Reduced motion also removes large transitions. Manual option where supported. |
