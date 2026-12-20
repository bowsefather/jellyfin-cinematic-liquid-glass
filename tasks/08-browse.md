# Jellyfin Web · Implementation prompt 08

Read `BRIEF.md` and `PROGRESS.md` in this instruction pack and the relevant implementation files. Use the same workspace as previous tasks.

Build an original Jellyfin Web theme. Keep artwork dominant, strengthen glass over imagery, soften it on plain pages and keep Continue Watching and Next Up prominent. Preserve Jellyfin's controls, focus, permissions, navigation, progress and playback. Keep the CSS usable without scripts. Treat trailer playback, colour extraction and rich expansion as separate enhancements.

Read the existing project and the relevant prior outputs. Use only selectors, components, events and APIs verified against the chosen Web build. New `jfgl` names belong to this project. Keep unrelated edits intact. Work on a development copy. Never commit access credentials, private images, signed URLs or production settings. A native screen cannot be styled with server CSS.

Implement this task only, including its focused tests. Prefer the existing toolchain. If a dependency is missing, complete independent work and record the specific gap. Return a short handoff with changed files, a reproducible check and its actual result, unresolved risks and the next task ID. Update the progress record. Distinguish reference tests from tests on the owner's server.

## 08 · Finish library browsing, search and discovery

**Requires** 02, 03, 07

**Work area**  `theme/50-library.css, theme/51-search.css`

1. Carry Home typography, gutters and card treatments into film and series libraries, favourites, collections, genres, people and recommendations. Respect poster, landscape, compact list and user-selected view modes. Leave virtualised item measurements intact unless adjusted through the underlying component.
2. Keep breadcrumbs, tabs, filters, sort direction, view options, alphabet index, selection checkboxes, bulk actions and pagination accessible where present. Ensure a sticky header does not cover results, anchors, alphabet shortcuts or active controls.
3. Treat search as a working surface with an obvious input, clear button, grouped results and informative loading, empty and error states. Preserve keyboard navigation, search history controls and scroll restoration. Keep long or translated text readable without losing essential counts or active filters.

**Pass** — Search for an item, change a filter, switch between list and grid, open details and go Back. Confirm the expected query, selection and scroll position survive wherever supported by stock Jellyfin. Test long titles, missing covers, a large library and no results. No forced poster ratios on music or people.

### Target checks

| Area | Exercise | Expected |
| --- | --- | --- |
| Browse | Search, sort, filter, change layout, open a result and return. | Navigation and saved view state match the stock client's capabilities. |
