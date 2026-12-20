# Repair 01 — update your existing GitHub repository

This update is intended to fix the missing global CSS load path; it is not a confirmed live fix. Back up your existing checkout. Copy the contents of this directory into the existing local repository root (where README.md and .git live), accepting replacement of matching files. Keep .git intact. Run these commands from that existing root:

```powershell
node build.mjs
node integration/make-patch.mjs
node --test
git add .
git status
git commit -m "Fix global CSS delivery and login/Home styling"
git push
```

On GitHub, wait for Theme checks and manually run Jellyfin Web 12.4 build (experimental) on the new commit. Confirm the "Verify global theme CSS in compiled initial HTML" step passes, then download the new enhanced artifact only for isolated testing. The new build includes CSS automatically: do not duplicate the theme in user or server Branding CSS. Preserve any unrelated existing customization. Keep the stock backup and follow INSTALL.md and ROLLBACK.md. A fresh private browser window can help distinguish cached old assets from current test build assets. Do not change live data/plugins.

For an immediate read-only diagnostic in the browser Developer Tools console on Home and signed-out login, run:

```js
getComputedStyle(document.documentElement).getPropertyValue('--jfgl-delivery').trim()
```

Expected for the new CSS is `jfgl-v124-integrated`. Empty means the marker is not active (old build, absent stylesheet, or overridden delivery); a matching marker does not prove that all visual design or actions work. Review the actual login and Home against the brief. The new package is not yet a production-ready build.
