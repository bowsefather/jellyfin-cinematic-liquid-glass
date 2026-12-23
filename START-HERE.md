> For the 20 December 2026 build see [current setup](README.md) and [revision checks](REVISION.md). The records below describe earlier iterations.

# Current checkpoint: task 14 development preview

Use [README.md](README.md), [INSTALL.md](INSTALL.md), [ROLLBACK.md](ROLLBACK.md) and [docs/results.md](docs/results.md) first. All numbered tasks have provisional implementations; remaining work is actual pinned upstream builds and real-instance/device acceptance, plus recorded design gaps. The original assignment pack below is retained for scope.

# Jellyfin Web · Cinematic Liquid Glass

Build instructions for coding models · 15 assignments · 24 acceptance checks

**Home** opens on a featured film or series. Keep the main subject of the backdrop clear of text. Align the title, Play button and first partially watched item to one left edge. A quiet glass header floats over the image. The viewer can resume a film immediately, even while the trailer is loading.

**Browsing** keeps the artwork in focus. Resting on a poster opens a larger card with useful facts and real actions. Moving the pointer onto the card keeps it open. The shelf stays still.

## Current handoff

The owner upgraded to Jellyfin Server 12.4. Start with [current progress](PROGRESS.md), the [12.4 selector review](docs/hooks-12.4.md) and the [CSS foundation guide](docs/foundation.md). For navigation and login, read the [task 02 trial guide](docs/02-trial.md). The [Home guide](docs/home.md) explains native shelf order and CSS behaviour. Open [the local Home fixture](tests/jfgl-home-preview.html) after extraction for a synthetic demo. For task 04, see the [Web integration and rollback guide](docs/integration.md). The original task 00 inventory describes the earlier 10.11.6 installation. Recheck later selectors against Web v12.4.

## Start here

Keep this folder next to the implementation in the same workspace. The paths inside the tasks refer to the implementation project. Give the first coding model `BRIEF.md`, `PROGRESS.md` and `tasks/00-discover.md`. Use the prompt below. For later runs, give it the relevant numbered file and the current project. The acceptance matrix is in `QA.csv`. Copy a row for each new client or test configuration.

For a model without file access, paste the brief and one task plus the relevant project excerpts. Have it return a complete patch and a handoff. A model that cannot run the project must identify all unexecuted tests.

### Opening prompt

> Work in the shared project workspace. Read the build brief and the progress record. If this is the first run, start with task 00. Otherwise implement the next pending task whose prerequisites are met. Count completed provisional work as a prerequisite only on its named reference build. Complete one numbered task in this run. Follow its file scope and acceptance checks, preserve passing work, update the record and name the next task. Write real changes and run the checks you can. Never claim a test you did not run. If the target server is unavailable, follow the reference-build path in 00 and mark the result provisional. Do not deploy to the live server.

## Work order

| Task | Assignment | Needs |
| --- | --- | --- |
| 00 | [Identify the real client and choose an integration](tasks/00-discover.md) | None |
| 01 | [Build the CSS foundation and a reproducible bundle](tasks/01-foundation.md) | 00 |
| 02 | [Style navigation, sign-in and common controls](tasks/02-shell.md) | 01 |
| 03 | [Lay out Home, Continue Watching and Next Up](tasks/03-home.md) | 02 |
| 04 | [Connect enhancements to the verified Web build](tasks/04-integration.md) | 00, 03 |
| 05 | [Build the featured title and moving trailer](tasks/05-feature.md) | 03, 04 |
| 06 | [Derive restrained accent colours from artwork](tasks/06-colour.md) | 04, 05 |
| 07 | [Build expanding movie and series cards](tasks/07-cards.md) | 03, 04, 06 |
| 08 | [Finish library browsing, search and discovery](tasks/08-browse.md) | 02, 03, 07 |
| 09 | [Create cinematic film, series and episode pages](tasks/09-details.md) | 02, 06, 07 |
| 10 | [Style music, Live TV and other enabled libraries](tasks/10-media.md) | 02, 06, 08 |
| 11 | [Style Web playback without changing playback behaviour](tasks/11-playback.md) | 02, 05, 10 |
| 12 | [Finish settings, administration and remaining routes](tasks/12-settings.md) | 01, 02, 11 |
| 13 | [Verify devices, accessibility and failures](tasks/13-verification.md) | 00–12 |
| 14 | [Package the theme and prove rollback](tasks/14-delivery.md) | 13 |

### Record after each task

Use one of `pending`, `in progress`, `passed`, `provisional` or `blocked`. A provisional result may support further development on the named reference build. It cannot prove compatibility with the owner's server. If only one screen or client is unavailable, carry on with independent work.

`Task ID • status • target or reference version • files changed • checks run and results • evidence paths • open issues • next task`

Keep this record with the source so a different model can continue without previous chat history.

## Final deliverables

A pasteable stylesheet, the tested enhancement integration, editable sources, version and client matrix, evidence, installation steps and rehearsed rollback. A reference-only version is a development preview.
