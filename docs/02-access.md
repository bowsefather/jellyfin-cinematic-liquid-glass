# Access styling

Source reference [Web v12.4](https://github.com/jellyfin/jellyfin-web/tree/0a580ce8df89282dfd120b6d5efb8e106da23bd5). The following paths are under `src/`.

- `apps/legacy/controllers/session/login/index.html` contains the manual and visual login forms, user tiles, Quick Connect and recovery buttons. `index.js` reports rejected credentials via toast and opens `#quickConnectAlert` for the code.
- `apps/legacy/controllers/session/selectServer/index.html` supplies `#selectServerPage` and the server scroller.
- `apps/legacy/routes/session/forgotPassword/index.tsx` supplies `#forgotPasswordPage` and `.forgotPasswordForm`. The server determines recovery actions and whether PIN recovery is offered. `apps/legacy/controllers/session/resetPassword/index.html` supplies `.forgotPasswordPinPage`, `.forgotPasswordPinForm` and `#txtPin`.
- `apps/legacy/routes/quickConnect/index.tsx` supplies `#quickConnectPreferencesPage` and `.quickConnectError` for authorization while signed in.
- Login uses a native password input. No separate password visibility toggle was verified in the login template. Preserve any native browser password controls.

The primary login button uses the template’s `.button-submit` class. The separate `.readOnlyContent` actions share the form width and remain outside the manual form. Long labels and the login disclaimer can wrap.

The neutral page and hidden global backdrop are visual safeguards. Disable the server splash in the development instance before testing with private artwork. CSS cannot prevent an image request. No user history or extra artwork is added. The `:has()` backdrop rule requires browser support; the page fill remains as a fallback. Keyboard and touch behavior, PIN recovery and real server errors require testing on the owner’s instance.
