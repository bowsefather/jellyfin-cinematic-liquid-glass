# Jellyfin Glass for Web 12.4

This custom client targets the Classic desktop and mobile layouts with the Dark theme. It uses your server's artwork, title logos, saved shelf order and local trailers. It does not change the server, plugins, catalog, watch history or account preferences during installation.

## Try the full version

1. Build it: this repository holds source only, not a compiled client. Apply `integration/patches/jfgl-v12.4.patch` to Jellyfin Web 12.4 as described in [rebuilding](REVISION.md). The result is the `dist` folder containing `index.html`. Keep the original Web directory for rollback.
2. Use that folder as the Web directory of a separate 12.4 test instance. Check local `config.json` customizations before switching directories. See [installation](INSTALL.md) for Windows and [rollback](ROLLBACK.md) for recovery. Opening the HTML file directly cannot provide a Jellyfin session.
3. Sign in. On a fresh browser, the custom build starts in Classic without writing a preference. Existing layout choices take precedence. If you see the Modern toolbar, choose **Settings → Display → Display mode → Desktop** or **Mobile**, then reload. Use **Dark**. TV keeps its native controls.
4. Drag the selected tab toward another visible tab and release. Tap, click and keyboard activation still work. On phones a floating tab bar holds Home, up to three libraries, More and Search. The highlight uses a browser SVG displacement filter. Clients without suitable filter support use a translucent highlight. This is a web approximation of liquid glass.

The full build already includes the stylesheet. Remove older copies of the theme from user and Branding CSS to avoid conflicts.

## Moving previews

The Home banner rotates through the newest titles from the libraries you choose in **Settings > Home**. Each slide plays a muted preview from about 15% into the film, or from a series' newest episode. The browser plays the file itself when it can. Otherwise the server makes a short, low-bitrate stream, so previews can use the server's encoder. Hovering a poster shows its trickplay frames, or a preview when it has none. On phones the poster that settles on screen plays instead.

Previews respect playback permission, reduced motion, data saving, slow connections and background tabs. The added controls use English labels.

## Hiding libraries

**Settings > Home > Private libraries** removes chosen libraries from the banner, ribbon, Home, Collections and search in that browser. It is a display setting, not access control: anyone can switch it off. Use Jellyfin's own user permissions to restrict an account.

## Glass

**Settings > Display > Glass** has one slider each for the player, the top and phone bars, and the banner controls. Each runs from clear, where the glass only bends what is behind it, to the original frost. The choice stays in that browser. Reduced transparency in the operating system overrides it.

## CSS only

Paste the contents of `dist/theme.css` once into **Settings → Display → Custom CSS** on an unmodified Classic client. Keep a copy of your previous CSS. This supplies the visual styling and mobile positioning. Use the full build for the featured banner, previews, draggable refraction, phone tab bar and expanded cards. Pre-login styling requires globally delivered CSS.

## Source and verification

The cumulative patch applies to Jellyfin Web commit `0a580ce8df89282dfd120b6d5efb8e106da23bd5`. See [rebuilding and verification](REVISION.md) for the build commands, checks and limits. See [integration](docs/integration.md) for the lifecycle hooks. Original task notes and previous screenshots are historical.

This is an unofficial client. Retain the upstream licence and notices with any copies. See the upstream source and LICENSE for Jellyfin Web terms. No new licence is assigned to the original project by this packaging step.
