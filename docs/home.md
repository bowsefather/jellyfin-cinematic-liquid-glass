# Home layout and ordering

Reference [Web v12.4](https://github.com/jellyfin/jellyfin-web/tree/0a580ce8df89282dfd120b6d5efb8e106da23bd5/src), Classic layout. Source inspection only. The owner's signed-in Home and settings remain untested.

## Use the preview

Extract the project and open [the standalone Home preview](../tests/jfgl-home-preview.html) locally. This uses invented titles, artwork and progress. **Theme** compares the cumulative stylesheet with a simplified baseline. **Featured title** shows a static example with the theme’s banner layout and buttons. Resume and Details open sample information. The standalone preview does not connect to Jellyfin or play video.

Use **Titles** to choose zero, one or eight items per eligible row. Use **Shelves** to show both playback rows, either one, or only Latest Media. Select a viewport, try RTL, and choose **Check layout**. Use Tab to move through cards and inspect the end of each row. These are synthetic checks. They do not prove playback, authentication or installed-client behaviour.

For a Jellyfin trial, use the [development installation instructions](foundation.md). Replace the preceding test copy with `dist/theme.css` once. The bundle contains the current theme modules. Never paste the fixture script or HTML into Branding.

## Set the order

1. Sign in as the user whose Home should change.
2. Open the user menu and select **Settings → Home**.
3. Set **Home section 1** to **Continue Watching** and **Home section 2** to **Next Up**. If either already appears elsewhere, move the displaced sections into the remaining slots. Keep My Media or library shortcuts and other preferred sections below.
4. Save and reopen Home. Repeat for each user who wants this order. Empty sections may be absent.

`components/homeScreenSettings/homeScreenSettings.template.html` supplies the ten section selects. `components/homeScreenSettings/homeScreenSettings.js` saves them as `homesection0` through `homesection9`. `constants/homeSectionType.ts` defines the defaults, including Small Library Tiles before Resume and Next Up later. Existing choices should be respected.

## Rendering and targeting

`apps/legacy/controllers/home.html` supplies `#indexPage.homePage #homeTab > .sections`. `components/homesections/homesections.js` adds `.homeSectionsContainer > .verticalSection.sectionN` and dispatches by saved section type in `loadSection()`. The number is a position. It cannot identify a section type.

`components/homesections/sections/resume.ts` and `nextUp.ts` both render an `[is="emby-scroller"] > .itemsContainer.scrollSlider.focuscontainer-x` with `data-monitor="videoplayback,markplayed"`. With overflow disabled they render a `.vertical-wrap` items container instead. Next Up has a title wrapper, but this is not a reliable section identity. Both use native data queries and the user's episode-image preference. Empty results can hide the section. Preserve the native scroller, item actions, focus order and progress indicators. Loading and errors require separate testing.

For task 04, the section identity can be attached to `elem` in `loadSection()` using the actual `section` value, e.g. `data-jfgl-section="resume"` or `"nextup"`. Any opt-in reordering must move rendered nodes in DOM order and retain native data and focus behavior. Without a patch, use the saved section order and style shelves generically. Do not infer identity from translated headings or change interactive order with CSS.

Latest Media is different. `components/homesections/sections/recentlyAdded.ts` removes the outer `.verticalSection` class and inserts a nested `.verticalSection` per eligible library, respecting user exclusions. Each nested row has its own title link and scroller. `components/indicators/indicators.js` renders `.itemProgressBar > .itemProgressBarForeground` with a native percentage width. Preserve that width and the user's choice of episode imagery.


## Layout choices

The Home tab sets a shared logical gutter for the headings and scrolling frames. The featured title inherits `--jfgl-home-gutter`. No space is reserved for it. On smaller screens the video rows show a full card and a portion of the next one. The CSS keeps Jellyfin's native artwork shape, ordering, progress width and playback actions. TV layout keeps its native card widths.

On a development instance, check that the first available shelf remains visible and the last card is reachable with keyboard and touch. Compare actual resume locations with the stock client, try a library with missing artwork, and test a slow or failed response separately from an empty row. Confirm empty shelves disappear according to Jellyfin's own state. Check the nested Latest Media layout after both playback rows disappear.

The layout uses the pre-existing frame and directional margins in `elements/emby-scroller/emby-scroller.scss`. Card widths target the shared playback monitor on horizontal wide cards only. The rules preserve the stock wrapping grid, media padder, loading and error states. No CSS rule moves, hides or injects a shelf.
