# Jellyfin Web · Implementation prompt 09

Read `BRIEF.md` and `PROGRESS.md` in this instruction pack and the relevant implementation files. Use the same workspace as previous tasks.

Build an original Jellyfin Web theme. Keep artwork dominant, strengthen glass over imagery, soften it on plain pages and keep Continue Watching and Next Up prominent. Preserve Jellyfin's controls, focus, permissions, navigation, progress and playback. Keep the CSS usable without scripts. Treat trailer playback, colour extraction and rich expansion as separate enhancements.

Read the existing project and the relevant prior outputs. Use only selectors, components, events and APIs verified against the chosen Web build. New `jfgl` names belong to this project. Keep unrelated edits intact. Work on a development copy. Never commit access credentials, private images, signed URLs or production settings. A native screen cannot be styled with server CSS.

Implement this task only, including its focused tests. Prefer the existing toolchain. If a dependency is missing, complete independent work and record the specific gap. Return a short handoff with changed files, a reproducible check and its actual result, unresolved risks and the next task ID. Update the progress record. Distinguish reference tests from tests on the owner's server.

## 09 · Create cinematic film, series and episode pages

**Requires** 02, 06, 07

**Work area**  `theme/60-details.css, theme/61-episodes.css, integration/details/ if required`

1. Use large still artwork with a directional fade and locally sampled colour. Keep the subject clear. Reuse a title logo when available, otherwise show a readable text title. Avoid two visible copies. Move metadata and actions into a calm stack near the bottom of the art. On mobile move the stack into normal flow before it overlaps.
2. Keep Play or Resume prominent. Preserve the available versions, audio, subtitles, favourite, watched, trailer, download, edit and other permitted actions. Ensure a second version can actually be selected. Keep long descriptions expandable, with cast, chapters, extras and related titles below.
3. Give series a clear next episode action, season picker and accessible episode list. Keep episode numbers, dates, progress, watched state and descriptions. Preserve special episodes and long season names. Respect spoiler controls and missing metadata. Avoid unrequested autoplay on details.
4. Wire the verified detail artwork context to task 06 using an existing integration hook. Keep context local to the visible route and clear it on exit. Maintain original image ratios and contrast even with bright poster-only titles.

**Pass** — Test one film with versions, one partially played episode, a show with specials, one title with no logo and a restricted profile. Check resuming, changing audio and subtitles, picking a season, and returning to the original shelf. Keep only actions that work for that account.

### Target checks

| Area | Exercise | Expected |
| --- | --- | --- |
| Details | Check multi-version film, specials, long title, missing logo, episode resume. | Correct item, version, audio, subtitle and resume actions remain available. |
