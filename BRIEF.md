# Jellyfin Web · Cinematic Liquid Glass

Build instructions for coding models · 15 assignments · 24 acceptance checks

**Home** opens on a featured film or series. Keep the main subject of the backdrop clear of text. Align the title, Play button and first partially watched item to one left edge. A quiet glass header floats over the image. The viewer can resume a film immediately, even while the trailer is loading.

**Browsing** keeps the artwork in focus. Resting on a poster opens a larger card with useful facts and real actions. Moving the pointer onto the card keeps it open. The shelf stays still.

## Design and engineering brief

### Decisions from the owner

- Combine a cinematic, Netflix-inspired layout with adaptive Liquid Glass. Use the glass effect most strongly over artwork and more subtly elsewhere.
- Give one featured title a large moving trailer backdrop. Use colours from its artwork. Keep browsing spacious with Continue Watching and Next Up near the top.
- Expand selected movie and series cards to expose more information and actions. Apply a consistent design throughout the interface, including playback, login, music, settings and administration.
- Cover desktop browsers, Jellyfin mobile apps, Jellyfin Media Player, Android TV or Google TV and smart TV browsers or apps. The actual app and rendering engine determine coverage.
- CSS, compatible plugins, JavaScript and source changes to Jellyfin Web are all acceptable. Choose the smallest maintainable solution for this installation.

### Proposed defaults for the first build

The owner did not specify the server or client versions, installation type, plugins, existing CSS, trailer sources, device models, exact dimensions, audio or motion defaults. Treat the following as adjustable starting points. Keep the current server identity unless custom branding is supplied. Record changes prompted by real tests.

| Surface | Large screen at 1440 × 900 | Phone at 390 × 844 |
| --- | --- | --- |
| Navigation | Floating 56 px header, inset 64 px, 16 px from top | 48 px compact header clear of safe areas |
| Feature | About 530 px high, subject towards the right, lower-left text up to 520 px wide | About 370 px high, crop around subject, move text into dark lower fade |
| Title and copy | Logo or 52 px title, short metadata, two lines of synopsis | Logo or 32 px title, one metadata line, omit synopsis if crowded |
| Actions | White Play or Resume, glass Details, accessible sound and pause buttons | Same main actions, compact controls with labels available to assistive technology |
| First shelf | Four wide 16∶9 items plus a hint of the next item | One full wide card and part of the next |
| Poster rows | Six or seven 2∶3 covers, 16 px gaps | Two covers and a glimpse of the third, 12 px gaps |

Align header contents, feature copy and row starts. Mirror the composition for right-to-left layouts. On short screens, reduce artwork height and secondary copy first. Let large text expand the layout. A usable first item in Continue Watching takes priority over a fixed banner height. If that shelf is empty, give the space to Next Up or the first available shelf.

### Shared visual rules

| Token family | Starting values and application |
| --- | --- |
| Colour | `--jfgl-bg` #090B10, `--jfgl-surface` #161B23, `--jfgl-text` #F6F8FC, `--jfgl-muted` #BEC7D4. Neutral accent fallback `--jfgl-accent` #B9D6FF. |
| Glass over artwork | Use #090B10 at 74% opacity under labels, tapering to 52% at empty edges. Add 20 px backdrop blur, 125% saturation, a fine 18% white rim, brighter top edge and soft shadow. Restrict to controls and floating surfaces. |
| Glass on plain surfaces | 82% dark fill, 8 px blur and 9% rim. Use a solid dark surface for unsupported blur, reduced transparency, low-power mode or difficult text backgrounds. |
| Type and space | System sans for text. Retain icon fonts. Body 16 px, metadata 14 px, shelf headings 22–26 px. Use rem units, a 4 px rhythm, 32–44 px between shelves and 16–80 px fluid page gutters. |
| Corners and focus | Cards 12 px, panels 20 px, primary buttons pill-shaped. Visible 3 px light focus ring with dark outer separation. Increase to 4 px in TV mode. |
| Motion | 150 ms for controls, 210 ms for expansion, 450 ms for an artwork change. Use transform and opacity. Honour reduced motion immediately. |
| Layering | Artwork below a directional dark fade, then text, then navigation. Expanded cards clear their shelf but yield to dialogs. Player controls stay above video. |

Use a contrast target of 4.5∶1 for normal text, 3∶1 for large text, essential control edges and focus indicators. Test the final composited background. Keep colours sampled from artwork away from primary reading text and status meanings. Use a solid local backing when needed. Avoid full-screen blur, repeated glass panels behind every poster and animated shine.

### Delivery architecture

1. **Base theme.** Ship one pasteable `dist/theme.css` with no script requirement. Bundle local source modules in a predictable order. All stock routes must remain usable without enhancements.
2. **Enhancements.** Provide independent switches for featured content, trailer motion, adaptive colours and expanded cards. Prefer existing compatible components. If necessary, integrate small modules at verified Jellyfin Web source locations against a pinned release. Include the reproducible patch or source changes. A JavaScript file alone is insufficient without a working load path.
3. **Client differences.** Test CSS delivery and enhancement delivery separately. A bundled Web client may receive branding CSS yet never run a server-side Web patch. Check mobile apps, Media Player and each TV app independently. Native Android TV on Google TV, Swiftfin and native playback surfaces need separate client work. Document coverage and a tested web alternative where available. Keep native app rewrites outside this server theme.
4. **Reversibility.** Keep original CSS, plugin configuration and Web assets recoverable. Use test accounts, sanitised fixtures and a development instance. Keep the install guide specific to the detected environment. No direct edits to compiled vendor bundles.

### Interfaces shared across tasks

These names describe project-owned interfaces. Map them to real client code in tasks 00 and 04.

- CSS variables and custom elements use `--jfgl-` and `jfgl-` prefixes. Shared variables are declared once in task 01. Declare overrides on the narrowest relevant surface.
- Keep one active title context with an item ID, artwork revision, image source and view identity. A change invalidates old asynchronous work. Clear on logout or profile switch. Never persist credentials in that context.
- The integration module owns mounting, teardown, capabilities and client actions. Each feature registers independently and returns its own cleanup function. If a feature fails, keep the rest usable.
- Use the existing application's localisation and text direction. Keep metadata as text. Never use translated headings, hard-coded row numbers or generated class hashes to identify a section.
- Each work area is relative to the implementation project. If the existing repository differs, record a one-to-one path map in task 00 and use it consistently. Each task may add focused tests, register its own module in the shared entry point, rebuild the bundle and update the handoff. Keep existing project instructions in force.

## Rules for each coding model

Build an original Jellyfin Web theme. Keep artwork dominant, strengthen glass over imagery, soften it on plain pages and keep Continue Watching and Next Up prominent. Preserve Jellyfin's controls, focus, permissions, navigation, progress and playback. Keep the CSS usable without scripts. Treat trailer playback, colour extraction and rich expansion as separate enhancements.

Read the existing project and the relevant prior outputs. Use only selectors, components, events and APIs verified against the chosen Web build. New `jfgl` names belong to this project. Keep unrelated edits intact. Work on a development copy. Never commit access credentials, private images, signed URLs or production settings. A native screen cannot be styled with server CSS.

Implement this task only, including its focused tests. Prefer the existing toolchain. If a dependency is missing, complete independent work and record the specific gap. Return a short handoff with changed files, a reproducible check and its actual result, unresolved risks and the next task ID. Update the progress record. Distinguish reference tests from tests on the owner's server.

## Technical references

Use the versions that match the target. The plugin's own documentation describes possible features. It cannot establish that the plugin will work on a particular installation.

- [Jellyfin CSS customisation](https://jellyfin.org/docs/general/clients/css-customization/) explains Web scope, user-level and server-level CSS, and client-side asset loading.
- [Jellyfin Web source](https://github.com/jellyfin/jellyfin-web), [releases](https://github.com/jellyfin/jellyfin-web/releases) and [Web configuration](https://jellyfin.org/docs/general/clients/web-config/) provide the version, build and deployment starting points.
- [Jellyfin client directory](https://jellyfin.org/clients/), [Android](https://github.com/jellyfin/jellyfin-android), [iOS](https://github.com/jellyfin/jellyfin-ios), [Media Player](https://jellyfin.org/posts/client-jmp/), [Android TV](https://github.com/jellyfin/jellyfin-androidtv), [Tizen](https://github.com/jellyfin/jellyfin-tizen) and [webOS](https://github.com/jellyfin/jellyfin-webos) help identify rendering differences. Check the installed client, especially when it bundles Web.
- [Jellyfin movie extras](https://jellyfin.org/docs/general/server/media/movies/) covers local trailers. [Media Bar Enhanced](https://github.com/CodeDevMLH/jellyfin-plugin-media-bar-enhanced) documents a possible integration, video options and uninstall behaviour.
- [MDN on autoplay](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay) and [reading images with canvas](https://developer.mozilla.org/en-US/docs/Web/HTML/How_to/CORS_enabled_image) explain the browser failure paths in tasks 05 and 06.
- [W3C guidance on hover and focus](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html) covers how to keep the expanded card reachable and dismissible. See also [WCAG 2.2](https://www.w3.org/TR/WCAG22/) for contrast, keyboard and motion checks.
