# CSS foundation for Jellyfin Web 12.4

This preview is the first styling layer for Classic layout with Dark theme. It establishes the colour, typography, spacing, focus and motion settings that later modules will use. Navigation, the featured title, expanded cards and trailers have their own tasks. No JavaScript runs as part of this theme.

## Try it on a development instance

1. Save a private copy of both the server's Branding CSS and the test user's Display CSS. Check for existing imports such as Abyss in both places. The old inventory cannot establish what is active after the upgrade.
2. On the test account, open **Settings → Display**. Disable server custom CSS for this test if it contains a conflicting theme. Paste the contents of `dist/theme.css` into the user's Custom CSS field and save. Apply the stylesheet in one place only.
3. For sign-in testing on an isolated server, use **Dashboard → Branding → Custom CSS** instead. Remove the per-user copy and enable server CSS for the test account. Keep private artwork out of a pre-login test.
4. Compare keyboard focus, light and dark artwork, and a settings form. Verify the login, Home, playback, settings and recovery controls against the unthemed client. Test the Pixel separately. Native Android TV screens use their own UI.
5. To undo the test, restore the previous CSS and the user's original server CSS preference. Reload the Web client.

This path requires no Web rebuild, replacement of the installed Web directory or service restart. The archive's `dist` contains only the stylesheet. Never replace the Web application directory with it.

## Rebuild

From the extracted `jfgl` directory with Node.js 24, run

```sh
node build.mjs
```

The script sorts numbered files in `theme/` numerically, normalizes line endings and writes `dist/theme.css`. It checks required files, numbering, empty files, imports and structural balance before replacing the output. A browser test covers computed styles separately. No package install is needed for this command.

Edit defaults in `theme/00-tokens.css`. Add future modules with unique numbers using names like `10-shell.css`. Rebuild after every CSS change. Run the builder tests with `node --test tests/build.test.mjs`.

## Reduce effects without JavaScript

Append this rule after the bundle in the same CSS field. Remove it to return to automatic effects.

```css
:root {
    --jfgl-solid-fill: var(--jfgl-surface);
    --jfgl-filter-override: none;
}
```

The later enhancement can select low effects with `data-jfgl-effects="low"` on the document element. The base theme must work without the attribute.

## Check the result

From `jfgl`, use the following commands after rebuilding.

```sh
node --test tests/build.test.mjs tests/contrast.test.mjs
node --check tests/01-foundation.js
python -m http.server 8737 --bind 127.0.0.1
```

Use `python3` or `py -3` if needed. Open [the local check page](http://127.0.0.1:8737/tests/01-foundation.html?test=1) on that computer. The browser script exercises synthetic examples. It stays in the tests directory and is excluded from the CSS. Switch the artwork and effects manually too. Press Tab and inspect the ring against white and black. Repeat with reduced motion, reduced transparency and forced colours where available. Stop the local server with Ctrl+C.

The Node colour checks use alpha compositing on uniform swatches. Browser styles, real artwork, individual controls, keyboard interaction and client settings can affect what actually appears. Use the live QA matrix separately on a development instance.
