# Jellyfin Web · Implementation prompt 00

Read `BRIEF.md` and `PROGRESS.md` in this instruction pack and the relevant implementation files. Use the same workspace as previous tasks.

Build an original Jellyfin Web theme. Keep artwork dominant, strengthen glass over imagery, soften it on plain pages and keep Continue Watching and Next Up prominent. Preserve Jellyfin's controls, focus, permissions, navigation, progress and playback. Keep the CSS usable without scripts. Treat trailer playback, colour extraction and rich expansion as separate enhancements.

Read the existing project and the relevant prior outputs. Use only selectors, components, events and APIs verified against the chosen Web build. New `jfgl` names belong to this project. Keep unrelated edits intact. Work on a development copy. Never commit access credentials, private images, signed URLs or production settings. A native screen cannot be styled with server CSS.

Implement this task only, including its focused tests. Prefer the existing toolchain. If a dependency is missing, complete independent work and record the specific gap. Return a short handoff with changed files, a reproducible check and its actual result, unresolved risks and the next task ID. Update the progress record. Distinguish reference tests from tests on the owner's server.

## 00 · Identify the real client and choose an integration

**Requires** None

**Work area**  `docs/target.md, docs/hooks.md, docs/clients.md`

**Goal** — Give the next model evidence it can build against. No live writes.

1. Inspect supplied project files, version metadata, authorised read-only client information and any provided screenshots. Record server version and Web version separately, install method, web origin and base path pattern, plugins, prior custom CSS, app names and versions. Record unknown fields explicitly. Keep a private backup plan for existing customisations.
2. For each requested client record UI engine, whether it loads this server's Web bundle, whether it applies server CSS, whether it can load enhancements, input methods and test evidence. Distinguish the official mobile wrapper from Swiftfin and a TV browser from a native app. Mark unobserved cells unknown.
3. Match the Web source tag or commit to the installed Web build. If unavailable, choose a published stable [Jellyfin Web release](https://github.com/jellyfin/jellyfin-web/releases) for a provisional development branch. Record the tag, commit and reason. If you have no project yet, use a fresh working directory with a separate checkout of the selected Web source and keep the theme files alongside it. Never label that branch compatible with an unknown server. If no code is accessible, prepare the inventory and design tokens, list precisely what is missing and leave dependent hooks unresolved.
4. Inspect the chosen source or rendered DOM for page roots, shelves, media cards, user menu, header, detail views, dialogs, playback controls, settings and dashboard. For each record the component, stable selector or mount point, state, expected matches, evidence location and version. Identify the native actions for opening details, resuming and playing. Separate inspected source from runtime evidence.
5. Compare built-in functionality, existing plugins and a small Web patch. Check [Media Bar Enhanced](https://github.com/CodeDevMLH/jellyfin-plugin-media-bar-enhanced) as one candidate. Verify manifest target, dependencies, duplicate banners, script delivery, local or remote trailer behaviour, profile filtering and rollback against this version. Choose one feature owner. Prefer a scoped Web component if the plugin is incompatible or cannot honour account boundaries. Do not install it as part of discovery.

**Pass** — A second model can identify the exact reference or target, tell where CSS and code will load, find the first selectors, see unresolved facts and reproduce the choice. Include a dated source list and a path map. No guessed selectors. Mark the inventory provisional if only a reference release was available.

### Target checks

| Area | Exercise | Expected |
| --- | --- | --- |
| Client delivery | Open each client with a test style and a separate integration marker. | Record CSS and script delivery separately with exact client version. Remove markers. |
