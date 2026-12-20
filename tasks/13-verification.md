# Jellyfin Web · Implementation prompt 13

Read `BRIEF.md` and `PROGRESS.md` in this instruction pack and the relevant implementation files. Use the same workspace as previous tasks.

Build an original Jellyfin Web theme. Keep artwork dominant, strengthen glass over imagery, soften it on plain pages and keep Continue Watching and Next Up prominent. Preserve Jellyfin's controls, focus, permissions, navigation, progress and playback. Keep the CSS usable without scripts. Treat trailer playback, colour extraction and rich expansion as separate enhancements.

Read the existing project and the relevant prior outputs. Use only selectors, components, events and APIs verified against the chosen Web build. New `jfgl` names belong to this project. Keep unrelated edits intact. Work on a development copy. Never commit access credentials, private images, signed URLs or production settings. A native screen cannot be styled with server CSS.

Implement this task only, including its focused tests. Prefer the existing toolchain. If a dependency is missing, complete independent work and record the specific gap. Return a short handoff with changed files, a reproducible check and its actual result, unresolved risks and the next task ID. Update the progress record. Distinguish reference tests from tests on the owner's server.

## 13 · Verify devices, accessibility and failures

**Requires** 00–12

**Work area**  `tests/, docs/results.md, docs/clients.md, QA record, targeted fixes in responsible modules`

1. Use the acceptance matrix in the combined brief or the QA.csv file in the separate prompt pack. Supplement it with the checks from each completed task. Run the project's build, lint and available tests from a clean development checkout. Add repeatable browser checks using existing tooling where possible. Record version, input, viewport, feature flags, expected result, actual result and evidence for every run.
2. Test desktop at 1366 × 768 and 1440 × 900, phone at 360 × 800 and 390 × 844, landscape phone, tablet at 768 × 1024 and TV layout at 1920 × 1080. Include keyboard-only and touch. On real TV clients verify directional movement, OK, Back, overlay dismissal, focus restoration, safe edges and focus visibility at viewing distance. Emulation is layout evidence only.
3. Test CSS alone, all enhancements, each enhancement disabled, no blur and reduced motion. Exercise long translations, right-to-left text, 200% text scaling, slow images, absent trailers and account changes. Check focus and contrast on the brightest frames. Profile scrolling on the weakest available client. If effects cause stutter, remove blur and automatic previews first.
4. Compare normal and restricted test profiles. Check network activity for unexpected remote requests and playback leakage. Inspect repeated route changes for accumulating handlers, stale colours, duplicate previews, detached overlays and excess downloads. Fix failures in the narrowest module, rebuild and rerun affected checks.
5. Record separate evidence for every named client. On native Android TV or Google TV, document the unchanged app and any tested Web route. If native parity is desired later, list the required client-side screens, remote focus behaviour and independent build work as a follow-up. Never infer native parity from Web screenshots.

**Pass** — Publish an honest matrix. Account leakage, broken login, failed playback, trapped focus, inaccessible recovery controls or unremovable changes block release. Label any missing real-device test unverified. Retain the best working base and list focused repairs for unresolved failures.

### Target checks

| Area | Exercise | Expected |
| --- | --- | --- |
| Web TV layout | Navigate Home, preview, details and playback with a remote on a Web client. | Focus is visible. OK and Back work. Test results state the real device or emulation. |
| Native TV | Identify the actual Android TV or Google TV app and renderer. | Native UI is recorded separately. No server CSS claim for native screens. |
| Accessibility | Try 200% zoom, keyboard, long translated text, RTL and forced colours. | No essential text or control loss. All interactions have a visible focus state. |
| Performance | Record baseline and themed scrolling, repeated navigation and idle network use. | Report differences. No per-frame sampling, multiplying downloads or hidden preview playback. |
| Provider privacy | Disable online trailers and inspect requests through Home and cards. | No third-party preview or palette requests. No credentials in logs or reports. |
