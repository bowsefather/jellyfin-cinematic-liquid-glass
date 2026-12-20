# Task 04 verification • 19 December 2026

Web v12.4 reference. Node 24.24.0, npm 11.21.3. See the [reproduction commands](../../docs/integration.md#build-on-a-development-machine).

## Local tests

- `node --test` passed 29/29 including seven new interface tests. See [test output](node-tests.txt). The tests use synthetic accounts, permitted and blocked items, synthetic artwork URLs under a subpath, missing modules, a delayed reply after an account switch, repeated mounts, title cancellation and low-effects cleanup.
- `node build.mjs` reproduced the task 03 stylesheet byte for byte. This builds only the theme CSS.

## Patched upstream modules

Git blob hashes matched the two original files retrieved at the v12.4 tag.

| Source within Web | Git blob |
| --- | --- |
| `src/apps/legacy/controllers/hometab.js` | `4f73a82d299c328ef4170c10c20c2fe939b90419` |
| `src/components/homesections/homesections.js` | `1a0363757afc663a10a1dbb248e4bd3bf481dfaa` |

Generated the patch with `node integration/make-patch.mjs`. Git checked and applied it to a development copy of these files. The harness ran both patched upstream modules and the project loader with synthetic browser, SDK, account and shelf dependencies.

| Mode | Result |
| --- | --- |
| Normal | Ten Home visits with one hidden host per visit. Saved order and section tags matched. Pause and sign-out cleared the host and subscriptions. A delayed old profile could not mount after sign-in. |
| `--disabled` | Ten visits kept the native shelves, with zero hosts and zero project account subscriptions. |
| `--fail-import` | Ten visits with the entry import rejected kept the native shelves, with zero hosts and zero remaining project subscriptions. |
| Reverse | Git reverse check and removal passed. Recursive comparison to the source copy found no differences. |

## Open checks

The GitHub Git connection failed TLS certificate verification. No complete checkout was available. Neither `npm ci` nor the stock or patched Web production build ran. The tests do not exercise webpack, real SDK requests, browser rendering, playback, actual profile restrictions or the owner's installation. Q06 and Q07 remain provisional. No live server or plugin changes.
