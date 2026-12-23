For the compiled package, extract into a new directory. Use the enclosed `jellyfin-web` folder as the built Web assets in part B. Skip the compilation steps. See [the quick start](README.md) for the display mode and browser requirements.

# Windows installation — development preview, not approved for live deployment

Target is Web **v12.4**, commit `0a580ce8df89282dfd120b6d5efb8e106da23bd5`, Classic/Dark. Do not use the old 10.11.6 instructions. The owner reports the live paths `C:\Program Files\Jellyfin\Server\jellyfin-web` and `C:\ProgramData\Jellyfin\Server`, service account NetworkService, port 8096. None of the following was executed against that server. Start with an isolated 12.4 instance on a different port with separate Web, data, cache, configuration and logs, a disposable library and normal/restricted test profiles. Never copy or point it at the live database or plugin directory.

## A — CSS only (no source build required)

1. Confirm the served Web version and choose Classic/Dark. Copy the existing per-user CSS and administrator Branding CSS to private backup files. Record whether the user's Disable server custom CSS setting is checked and save their Home section order. Do not overwrite unrelated custom CSS without a reversible backup.
2. In the test user's Settings → Display, find Custom CSS (`#txtLocalCustomCss`) and Disable server custom CSS (`#chkDisableCustomCss`), verified in the v12.4 Classic source. For a one-user pilot, paste the contents of `dist/theme.css` into the local Custom CSS field and save. If server CSS already contains the theme, do not paste it again. Preserve any unrelated rules; disabling server CSS can also disable unrelated server customisations, so only choose that deliberately. Reload and compare stock behavior with QA.csv.
3. Only after a successful one-user test, an administrator may choose Dashboard → Branding → Custom CSS (the `CustomCss` field). Back up its current value again, add the bundle once, and remove the duplicate theme from any pilot user's local CSS. Restore the intended Disable server custom CSS setting. Never paste JavaScript into either CSS field.
4. Low effects without JavaScript: append `:root { --jfgl-solid-fill: var(--jfgl-surface); --jfgl-filter-override: none; }` to the CSS. Home ordering is a normal per-user preference: Settings → Home, set Continue Watching and Next Up first if desired; record the old selections so they can be restored. No automatic shelf reordering occurs.
5. CSS-only cannot create trailer playback, sample artwork or expand metadata cards. No native Android TV theming.

## B — enhanced source build

Install Git and use Node.js 24/npm 11 on a separate development machine. Follow `docs/integration.md` to build the exact pinned stock and patched Web source. Do not disable TLS verification or ignore a failed command. The supplied `dist/theme.css` is not a Jellyfin Web distribution. Only the successfully built upstream `dist/` folder can be staged as the replacement Web asset directory. Keep the exact patch and build hashes with the stock baseline.

Before changing any Web assets, run the source checks and QA on the disposable instance. Verify the launcher uses the disposable Web directory, not the production directory. Check `index.html` and all referenced assets, compare distribution-specific `config.json` with the stock install, preserve any necessary local configuration after reviewing differences, and ensure the service identity has read/execute access to the staged folder and assets. Do not grant NetworkService administrator or write access to Program Files.

### Later, separately authorised Windows service deployment

These commands are a documented method, not authorisation to deploy. First identify the actual service and paths. In elevated PowerShell run:

```powershell
Get-CimInstance Win32_Service | Where-Object {$_.PathName -match 'jellyfin'} |
  Select-Object Name, State, StartName, PathName
```

Use the exact selected service name and its verified Web path below. Set `$web` and `$built` to the intended instance's actual paths, not guessed defaults. `$built` is the validated patched upstream `dist`, **not** the project's CSS dist. Keep backup paths private, unique and on the same volume. Verify the target is isolated for this preview. Schedule downtime before any later live use.

```powershell
$ErrorActionPreference = 'Stop'
$service = Read-Host 'Exact verified test service name'
$web = Read-Host 'Exact verified test Web directory'
$built = Read-Host 'Validated upstream patched dist directory'
$web = (Resolve-Path -LiteralPath $web).Path
$built = (Resolve-Path -LiteralPath $built).Path
if ($built -eq $web) { throw 'Build and installed directories must differ' }
if (!(Test-Path -LiteralPath (Join-Path $built 'index.html'))) { throw 'Missing built index.html' }
if (!(Test-Path -LiteralPath (Join-Path $web 'index.html'))) { throw 'Missing stock index.html' }
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$stage = "$web.jfgl-stage-$stamp"
$backup = "$web.stock-$stamp"
if ((Test-Path $stage) -or (Test-Path $backup)) { throw 'Backup/stage already exists' }
Copy-Item -LiteralPath $built -Destination $stage -Recurse
# Inspect stage config.json, index.html, ACLs, and asset manifest now.
# Stop here if anything is wrong. Record $backup before proceeding.
Get-Acl -LiteralPath $stage | Format-List
Get-Service -Name $service
if ((Read-Host 'Type ISOLATED to confirm validated test target and staged files') -cne 'ISOLATED') { throw 'Cancelled' }
Stop-Service -Name $service
(Get-Service -Name $service).WaitForStatus('Stopped', [TimeSpan]::FromSeconds(30))
try {
  Move-Item -LiteralPath $web -Destination $backup
  Move-Item -LiteralPath $stage -Destination $web
} catch {
  if (!(Test-Path -LiteralPath $web) -and (Test-Path -LiteralPath $backup)) {
    Move-Item -LiteralPath $backup -Destination $web
  }
  throw
}
Start-Service -Name $service
```

If startup fails, follow ROLLBACK.md; don't delete the original. Record which service, exact paths, original CSS and backup were used. Load the test origin, inspect `data-jfgl-section` in Home and verify features/permissions using QA.csv. The revised enhanced build already loads the CSS globally, including before sign-in. Do not add a duplicate theme in Branding or per-user CSS. Back up and remove only the previous copy of this theme if present; preserve unrelated CSS. Preserve all plugins, including installed third-party plugins. Do not alter database, plugin directories or unrelated configuration.

### Upgrades

A Web patch is version-specific. Before server upgrades, restore stock Web assets and record CSS; after upgrade, rebase and test on the new exact Web commit before re-enabling. Do not reuse a 12.4 patch on another release. Do not replace patched assets while a build or service is in progress. No production deployment is warranted while the QA release gates are open.
