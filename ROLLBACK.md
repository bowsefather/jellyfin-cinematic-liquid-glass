# Rollback and recovery

These procedures are for a disposable 12.4 pilot first. The original live system has not been altered. Keep original CSS, stock Web directory and exact applied patch until stock acceptance has been reverified.

## Disable enhancements

Edit `enhancements/config.mjs`: set `enabled = false` and regenerate the patch, then rebuild the exact upstream checkout (see integration guide). This disables optional Home/cards/palette/trailer logic; static shelf identity and search edits remain. To remove *all* project Web edits, restore the original stock Web assets as below. No injection plugin or startup-script removal is necessary. CSS stays independently installed until restored separately.

## Restore Web assets

Stop the exact service used for installation. Use the previously recorded paths. Do not delete a folder, restore a different version, overwrite a database or clear all server data.

```powershell
$ErrorActionPreference = 'Stop'
$service = Read-Host 'Exact previously recorded test service name'
$web = Read-Host 'Original Web directory path'
$backup = Read-Host 'Exact retained stock directory path'
if (!(Test-Path -LiteralPath (Join-Path $backup 'index.html'))) { throw 'Stock backup not found' }
if (!(Test-Path -LiteralPath (Join-Path $web 'index.html'))) { throw 'Current directory unexpected; inspect manually' }
$aside = "$web.jfgl-removed-$(Get-Date -Format yyyyMMdd-HHmmss)"
if (Test-Path -LiteralPath $aside) { throw 'Aside path already exists' }
Stop-Service -Name $service
(Get-Service -Name $service).WaitForStatus('Stopped', [TimeSpan]::FromSeconds(30))
try {
  Move-Item -LiteralPath $web -Destination $aside
  Move-Item -LiteralPath $backup -Destination $web
} catch {
  if (!(Test-Path -LiteralPath $web) -and (Test-Path -LiteralPath $aside)) {
    Move-Item -LiteralPath $aside -Destination $web
  }
  throw
}
Start-Service -Name $service
```

Verify stock version, service state and login. Restore exact previous per-user and Branding CSS values and the Disable server custom CSS checkbox, and revert Home settings only if you manually changed them. Hard reload. If stale Web chunks remain, use developer tools for the exact Jellyfin origin: unregister its service worker if present and remove only its identified stale Web Cache Storage entries. Do not clear localStorage, IndexedDB, cookies or all site data. Sign in normally if required; verify Home, administration, playback/resume, subtitles, versions and unchanged preferences/plugin availability.

## If the dashboard is inaccessible

The Web directory swap can be reversed entirely without the dashboard. For global CSS, before a pilot, identify the actual instance configuration location and make a private copy of the original Branding configuration file (commonly `branding.xml`, but verify exact location and XML root in the test instance). If this file cannot be located/verified, do not perform a global CSS pilot. Try temporarily disabling the theme stylesheet/style element using browser developer tools, then restore CSS through the normal UI. A clean browser profile can help recover from a browser-local styling problem. If the global CSS still blocks access, stop the exact service, restore **only** the verified original Branding configuration backup to its original path, preserve permissions and restart. Do not guess file paths, edit user databases or replace an entire data directory. For per-user settings, use the original account and a temporarily disabled offending style to restore the previous CSS.

## Source-only rollback

In a disposable patched source checkout with no other edits, keep the exact applied patch: `git apply --reverse --check <patch>` then `git apply --reverse <patch>`; rebuild and re-run checks. This is not equivalent to restoring a running service. Task 14 tests rehearse patch reversal and directory/CSS restoration on synthetic files only. Real Windows service, stock login and playback recovery are unverified (Q24).
