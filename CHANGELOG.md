# Change log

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
