> For the 20 December 2026 build see [current setup](README.md) and [revision checks](REVISION.md). The records below describe earlier iterations.

# Change log

## Web 12.4, second revision, 22 December 2026

Added

- Library ribbon in the desktop header with a draggable glass pill, traced caustics and edge refraction.
- Phone layout: floating tab bar with a More sheet and Search, finger-following banner swipes, previews on the settled card.
- Home banner of the newest titles from chosen libraries, with muted previews (direct play first, small HLS stream otherwise).
- "Because you watched" shelves, a Coming soon shelf, collection tiles, a floating player bar and a poster wall on Search.
- Settings > Home: banner libraries and a per-browser "Hide private libraries" switch.

- Settings > Display > Glass: sliders from clear to frosted for the player, the bars and the artwork buttons.

Fixed in review

- Titles cached for the banner could repaint for a moment after libraries were hidden. The cache is now used only when it came from exactly the libraries allowed now.
- One failed library request switched the library filter off. It now keeps the last known list, and applies it before the server answers.
- "Because you watched" could draw on hidden series. Search suggestions could show hidden titles when the library list failed, and were shared between accounts in one session.
- A banner refresh that changed nothing could cancel the first preview and stop the rotation.
- A failed refresh replaced a working banner, and its saved copy, with an empty one.
- The banner could rotate on its own while a finger was dragging it.
- Closing the phone More sheet on a details page left More lit.
- Collection tiles ignored the master switch. The pill's glass was not redrawn when only its height changed.

Pill, later the same day

- Phones have the full glass again: bent edge, magnified icons and moving caustics.
- The desktop ribbon rebuilt its glass for each label width in the frame the slide began, which swallowed the start. Sizes are now built in idle time, and the next page loads only once the pill is moving.

Collections and networks

- The Collections library uses the same tiles as Movies > Collections, and keeps private collections in a closed group.
- The page tabs no longer show a scrollbar when the last tab is selected.
- TV Networks shows picture tiles for the largest studios and a compact list for the rest.

Banner

- Skipping quickly through titles waits until you stop before opening a preview.
- Changing slides no longer freezes the page. The window could stall for about 300 ms when a playing preview stopped as the next slide faded in, so the old preview now fades while still playing and stops once the slide has settled. The control bar changed width twice per slide and rebuilt its glass each time; it now keeps its width, and the glass builds in about half the time. The artwork's accent colour now tints the banner only, where it used to restyle the whole page.

Sorting

- Movies, Favourites, Shows and Episodes can be sorted by bitrate or by HDR / SDR, and filtered to HDR, Dolby Vision or SDR. The figures appear under each title.

The five native patches are now one, `integration/patches/native-hooks.patch`.

## Web 12.4 — task 14 development preview, 2026-12-19

- 05: featured title, local preview video and safe fallback.
- 06: artwork palette, bounded cache and cancellation.
- 07: expandable cards, desktop and touch, native action bridge.
- 08: library/search CSS, search clear and error state.
- 09: detail-page styling and palette integration; native layout and title/logo behavior retained.
- 10–12: music, guide, playback, settings and Branding styling; less-verified admin content kept native.
- 13: synthetic browser checks, feature switch coverage and QA evidence.
- 14: standalone CSS and source patch packaging, Windows build/install/rollback instructions, synthetic restoration tests.

No upstream Web production distribution or real-server acceptance. Tasks 00–04 and their historical 10.11.6 evidence are retained; 12.4 supersedes all build instructions. See PROGRESS.md and QA.csv for exact per-task status.

## Repair 01
- Include theme CSS in the global Webpack entry of the enhanced Web patch; stock CSS-only delivery remains independent.
- Add build artifact verification for initial linked CSS, and strengthen Home hero, navigation, card and login presentation.
- 38 local Node tests passed; no complete upstream build or live acceptance in this environment.
