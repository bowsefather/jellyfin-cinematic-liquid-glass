# Publish this project to GitHub

1. Extract this ZIP and open PowerShell in the extracted `jellyfin-cinematic-liquid-glass` directory (the one containing README.md and .github).
2. Create a new **private**, empty repository at https://github.com/new named `jellyfin-cinematic-liquid-glass`. Do not initialise it with a README, .gitignore or licence yet.
3. Authenticate with GitHub using Git Credential Manager, GitHub Desktop or `gh auth login`.
4. In PowerShell (replace YOUR-USERNAME):

```powershell
git init -b main
git add .
git status
git commit -m "Initial Jellyfin Cinematic Liquid Glass development preview"
git remote add origin https://github.com/YOUR-USERNAME/jellyfin-cinematic-liquid-glass.git
git push -u origin main
```

5. Check the Actions tab. Theme checks should run on push; the upstream build workflow is manually triggered. It does not connect to a live server. Inspect logs before relying on any build.
6. Before public release, confirm licensing and review the repository for private data. Jellyfin Web's pinned package declares GPL-2.0-or-later. Do not distribute modified Web binaries until you have met all applicable licensing obligations, including corresponding source and notices. The project owner must decide the licence of original theme work. Keep the unredacted original archive offline.

For users of the CSS-only version, download `dist/theme.css` from the repository. They do not need to clone or build upstream. To publish a release, attach the CSS and patch after verification and mark it as a development preview until live QA is complete.
