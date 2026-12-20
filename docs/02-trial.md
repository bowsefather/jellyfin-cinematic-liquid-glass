# Try the navigation and sign-in styles

This is a development preview for Jellyfin Web 12.4, Classic layout and Dark theme. The archive contains a cumulative stylesheet. Use it once, replacing the earlier task 01 test copy. It does not require a Jellyfin Web rebuild or a service restart.

## Preview without a server

Extract the full project and open [the local test page](../tests/02-shell.html) in a browser. Select **Check states** below the synthetic login. Switch between artwork and sign-in, open the drawer, try the dialog and use Tab and Escape. The read-only fields contain sample data. Mobile layout toggles a class only. Resize the window separately and test real touch input on a device.

The page uses simplified stock styling. Its script is only for tests. Real account switching, permission checks, sign-in errors and password recovery still need Jellyfin.

## Set up a private test

1. On a separate test instance, save the existing Branding CSS, splash setting and test user's Display CSS. Check both CSS fields for older theme imports such as Abyss.
2. Use synthetic test accounts and media. **Disable the splash screen in Dashboard → Branding before sign-in tests.** A CSS background can hide artwork after styles load. It cannot prevent an earlier image request or hide a frame rendered before the stylesheet arrives.
3. For signed-in checks, paste the contents of `dist/theme.css` in the test user's **Settings → Display → Custom CSS** field. Avoid combining this with other themes.
4. For pre-login checks, remove the per-user copy and put the same stylesheet in **Dashboard → Branding → Custom CSS** on the test instance. Check the user has server CSS enabled. Reopen the page in a fresh browser session.
5. Compare against the stock interface. If access or navigation changes unexpectedly, restore the saved CSS through a separate admin session. Restore the previous test settings when finished. Never place the project's `dist` directory over the server's Web application.

## Q04 walkthrough

| Where | Exercise | What to verify |
| --- | --- | --- |
| Fresh session | Open server selection, sign-in and account recovery where available. | No private artwork on first paint or while switching users. Logo, disclaimer and recovery actions remain readable. |
| Manual sign-in | Enter a long test username, try password visibility if offered and submit an invalid password. Then sign in correctly. | Focus is visible. Errors can be read. The mobile keyboard leaves the active input reachable. |
| User selection | Try a public user tile, Quick Connect where available and Back. | Long names wrap. The last action is reachable by scrolling. No private history appears. |
| Navigation | On plain lists and artwork views, open the drawer, change tabs and use search, menu, cast and account controls where offered. | The current destination has a visible non-colour cue. The header clears the heading. Buttons stay accessible and Back returns to the previous view. |
| Actions | Open a context menu and a dialog. Navigate with the keyboard, dismiss with Back or Escape and trigger a toast. | Native focus order and dismissal still work. No invisible layer intercepts input. |

Test at 200% zoom and on a short landscape screen. On touch screens, check targets are at least 44 × 44 CSS pixels and clear of display cutouts. Repeat on the Android phone after establishing that it receives the CSS. Native Android TV is outside this stylesheet's scope. Record actual results in `QA.csv`, including the version, input method and viewport. Keep screenshots free of credentials and personal media.

## Implementation notes

- [Header, drawer and tabs](02-shell.md)
- [Sign-in, server selection and recovery](02-access.md)
- [Shared controls and overlays](02-controls.md)
- [Build and low-effects instructions](foundation.md)
