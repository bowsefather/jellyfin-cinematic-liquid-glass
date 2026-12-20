# Jellyfin Web · Implementation prompt 04

Read `BRIEF.md` and `PROGRESS.md` in this instruction pack and the relevant implementation files. Use the same workspace as previous tasks.

Build an original Jellyfin Web theme. Keep artwork dominant, strengthen glass over imagery, soften it on plain pages and keep Continue Watching and Next Up prominent. Preserve Jellyfin's controls, focus, permissions, navigation, progress and playback. Keep the CSS usable without scripts. Treat trailer playback, colour extraction and rich expansion as separate enhancements.

Read the existing project and the relevant prior outputs. Use only selectors, components, events and APIs verified against the chosen Web build. New `jfgl` names belong to this project. Keep unrelated edits intact. Work on a development copy. Never commit access credentials, private images, signed URLs or production settings. A native screen cannot be styled with server CSS.

Implement this task only, including its focused tests. Prefer the existing toolchain. If a dependency is missing, complete independent work and record the specific gap. Return a short handoff with changed files, a reproducible check and its actual result, unresolved risks and the next task ID. Update the progress record. Distinguish reference tests from tests on the owner's server.

## 04 · Connect enhancements to the verified Web build

**Requires** 00, 03

**Work area**  `enhancements/bridge.*, enhancements/entry.*, integration/, docs/integration.md`

1. Use the chosen source or plugin extension point. Record the exact upstream component paths, build command, pinned dependencies, load order, stylesheet delivery and uninstall path. Make the integration runnable from a clean checkout. Follow the host project's language and module conventions.
2. Expose a small internal interface for current view and account changes, eligible featured items, artwork, trailers, metadata and native actions. Document actual signatures and nullable fields. Resolve base paths with the existing authenticated client. Keep credentials out of custom storage, logging and markup. Use the current profile's permissions throughout. Never embed an administrator key.
3. Add independent flags for feature, trailer, palette and card expansion. Wire a low-effects setting into the CSS. Scope subscriptions to the mounted view. Release outstanding requests, timers, listeners and media on teardown. One registration per feature. Do not assume a framework-specific global or poll the whole document.
4. If task 03 needs ordering support, implement only the opted-in native render-order adjustment using verified section identities. Register a single host for the featured area. Let task 05 populate it. The host collapses when empty.
5. Build tests with a slow account switch, a blocked media item, an absent plugin, a subpath deployment and repeated route changes. If tests use stubs, separate them from integration results.

**Pass** — Show the load path on the chosen Web build, a working no-enhancements mode, one mount after ten Home visits and no old account state. A plugin or script failure leaves stock navigation, shelves and playback intact.

### Target checks

| Area | Exercise | Expected |
| --- | --- | --- |
| Lifecycle | Visit Home ten times, open a film, switch profiles while art loads. | One feature at most. No stale title, media, tint or event handler. |
| Permissions | Use a restricted test account with explicitly disallowed test titles. | No forbidden art, metadata, preview, request for forbidden media or action. |
