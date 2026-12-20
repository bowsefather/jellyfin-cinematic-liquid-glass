# Jellyfin Web · Implementation prompt 14

Read `BRIEF.md` and `PROGRESS.md` in this instruction pack and the relevant implementation files. Use the same workspace as previous tasks.

Build an original Jellyfin Web theme. Keep artwork dominant, strengthen glass over imagery, soften it on plain pages and keep Continue Watching and Next Up prominent. Preserve Jellyfin's controls, focus, permissions, navigation, progress and playback. Keep the CSS usable without scripts. Treat trailer playback, colour extraction and rich expansion as separate enhancements.

Read the existing project and the relevant prior outputs. Use only selectors, components, events and APIs verified against the chosen Web build. New `jfgl` names belong to this project. Keep unrelated edits intact. Work on a development copy. Never commit access credentials, private images, signed URLs or production settings. A native screen cannot be styled with server CSS.

Implement this task only, including its focused tests. Prefer the existing toolchain. If a dependency is missing, complete independent work and record the specific gap. Return a short handoff with changed files, a reproducible check and its actual result, unresolved risks and the next task ID. Update the progress record. Distinguish reference tests from tests on the owner's server.

## 14 · Package the theme and prove rollback

**Requires** 13

**Work area**  `dist/, README.md, INSTALL.md, ROLLBACK.md, CHANGELOG.md, docs/clients.md`

1. From a clean copy, produce `dist/theme.css` and the exact integration package for the selected approach. Include version pins, source modules, build command, flags and tests. For source changes include the small reproducible patch or maintained source branch, upstream commit and rebuild instructions. If a plugin is used, record its version, required dependencies, verified settings, delivery method and removal order.
2. Give two clearly separated install paths. For CSS alone, verify the actual per-user Display option or administrator Branding field in this build. Back up original CSS before a one-user pilot. Explain how to avoid duplicate global and per-user loading. For enhanced mode, give the exact install, verification, upgrade and recovery steps for the detected packaging method. Never paste JavaScript into the CSS field.
3. Provide a feature table for each tested client. Include where to edit the design variables, how to switch off video or other effects, how to restore the native shelf order, and the result when enhancements cannot load. Keep external trailer providers opt-in. Include redacted screenshots and any applicable licence notices.
4. Rehearse disabling enhancements, unregistering any injection in the documented order, restoring original Web assets and CSS and clearing only the relevant cached resources if needed. Document an out-of-interface recovery path for an inaccessible dashboard, matched to the deployment. Verify stock login, Home, administration and playback afterward.
5. If the deployment is unknown, deliver a clearly marked reference build with the exact remaining verification steps. Do not invent host paths or service commands. A blocked release may be packaged as a development preview with failing checks disclosed.

**Pass** — Another developer can build, install on an isolated instance, verify and remove it using the written instructions. Report each tested environment, important limitations and any remaining deployment decisions. Production rollout is separate.

### Target checks

| Area | Exercise | Expected |
| --- | --- | --- |
| Recovery | Install and remove on a disposable instance, including restoring prior CSS. | Stock login, shelves, playback and dashboard return. Original user preferences survive. |
