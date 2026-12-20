# Enhancement interface

`entry.mjs` exports `createEnhancements({ flags?, modules?, data?, actions? })`. Classic Home creates a controller with `data: createNativeData` from `bridge-native.js`. The controller accepts these calls:

| Call | Effect |
| --- | --- |
| `mount({ root, user, apiClient, effectsRoot? })` | Mount the signed-in Home view. The page's Home tab is `root` and its direct `.sections` child follows the hidden `jfgl-feature` host. Repeated mounts of the same active Home tab and profile are idempotent. |
| `pause()` | Abort the current view, dispose modules, remove the host and restore the effects attribute. Retain inputs to resume the same account. |
| `resume()` | Remount paused Home if the client still reports the same account. |
| `destroy()`, `resetAccount()` | Tear down and clear the saved mount inputs. Call `resetAccount()` on account change or logout. |

Controller-library defaults (overridden by `config.mjs` in the shipped integration) are `feature: true`, `trailer: false`, `palette: false`, `cardExpansion: false`, and `lowEffects: false`. The low-effects flag sets `data-jfgl-effects="low"` on `effectsRoot`, which defaults to the document element. Leave all five flags false for no enhancements.

`modules` is keyed by the four rendering flag names. Each enabled registration is called once per active view with `{ root, host, bridge, flags, signal, onCleanup }`. `host` is nullable when the feature flag is off or the stock sections are absent. The feature renderer owns its host's contents and sets `hidden` based on whether it rendered a title. Register cleanup with `onCleanup(fn)` when acquiring timers, subscriptions, media or other resources. A registration may return a cleanup function or a promise for one. View and account teardown abort the view signal. Use the title signal for asynchronous work tied to the selected title and check the signal before rendering a result. The shipped integration registers feature, trailer, palette and cardExpansion; browse registers cards only. `bindSurface` attaches guarded native actions to a project-owned overlay.

`actions.bind(host)` attaches native shortcut clicks and returns the function to detach them. Use `shortcuts.on(host, { command: false })` and its matching `off`. Native buttons still support keyboard activation.

## View bridge

| Interface | Result |
| --- | --- |
| `account`, `view` | `{ id, serverId }` and `{ kind: 'home', key: Symbol, root }` for the mounted profile and view. |
| `active()`, `playbackAllowed()` | Booleans. Playback requires the current user's explicit `EnableMediaPlayback` policy. |
| `getEligibleFeaturedItems({ limit = 24 } = {})` | Promise of visible Movie and Series descriptors, with `limit` clamped from 1 to 50. Empty array on error or a stale view. |
| `getMetadata(itemId)` | Promise of an item descriptor or null. Only accepts IDs returned to this view by the current user's featured-item query. |
| `getArtwork(itemId, { type = 'Backdrop', maxWidth } = {})` | `{ url, type, revision }` or null. Also supports `Logo` and `Primary` for admitted items. The SDK builds the URL from the user's existing client configuration. |
| `getLocalTrailers(itemId)` | Promise of local descriptors `{ id, name, runTimeTicks }` with nullable `name` and duration. Returns an empty array when playback is disabled, the item is unavailable, or the view ends. Stream resolution uses the authenticated native adapter; only conservative local direct-play formats are eligible. |
| `selectTitle(itemId)`, `getTitle()` | Current `{ itemId, artwork, viewKey, signal }` or null. Artwork is nullable. `selectTitle(null)` clears the selection. Selecting a title aborts the former title signal. |
| `onTitleChange(listener)` | Calls `listener(titleOrNull)` on title changes. Returns an unsubscribe function. The bridge clears subscriptions on teardown. |
| `bindAction(element, itemId, action)` | Configures a project-owned button for native `details`, `play`, or `resume`. Returns true on success. Requires an admitted item and, for Play/Resume, playback permission. |

Item descriptors contain `id`, `type` and `positionTicks` (zero if absent). `name`, `year`, `communityRating`, `officialRating`, `overview` and `runTimeTicks` can be null. Render text with native text APIs. The bridge passes the current account ID to the authenticated Jellyfin SDK and keeps its catalog and selected title in memory for the active view.
