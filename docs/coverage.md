# Coverage — Web 12.4 (reference, not runtime certification)

| Surface | Implementation | Remaining verification / owner |
|---|---|---|
| Login, connection, user selection, drawer, dialogs | 01–12 shared shell | Isolated test instance, real login/errors |
| Home, Continue Watching, Next Up | 20–40, source hooks | Actual shelf state, art and playback |
| Libraries, favourites, collections, genres, people, recommendations | 50–51 | Actual modes, sort/filter and back restoration |
| Movie, series, episode, seasons | 60–61 and palette | Native logo/title behavior retained; cinematic repositioning and exact acceptance open |
| Music, lyrics, playlists, queue | 70–71, 81 | Live music, queue and final-row checks |
| Live TV and channels | 71 | Enabled guide/tuner unknown; test guide/recording |
| Books, photos, audiobooks, music videos, mixed | Native library styling only | Enabled types unknown; test readers/zoom |
| Web video and now playing | 80–81 | Real playback, captions and remote |
| Profile, display, subtitle, playback, home preferences | Native shared controls, userPreferencesPage paint | Exact route-specific coverage incomplete; verify controls and recovery |
| Admin dashboard, activity, backups, devices, settings, keys, libraries/display/metadata/nfo, Live TV/recordings, logs/file, networking, playback/resume/streaming/transcoding/trickplay, plugins/repositories/detail, tasks/detail, users/add/edit | Verified dashboard shell only; native page content retained | Inspect each route on test instance; no dedicated table/editor styling outside Branding |
| Branding | 91 scoped editor and shell | Save/restore test on disposable instance |
| Metadata editor | Native | Test long paths and forms |
| Plugin configuration pages, including installed third-party plugins | Native; no plugin changes | Plugin-specific CSS not tested; do not modify plugins |
| Modern experimental layout | Partial shared styling | Outside Classic target, unverified |
| Native Android/Google TV, external players, external web pages | Unchanged | Independent client implementation needed |

Sources: pinned `apps/dashboard/routes/routes.tsx`, `_asyncRoutes.ts`, `AppLayout.tsx`, `routes/branding/index.tsx`, `components/displaySettings/displaySettings.template.html`, and `docs/hooks-12.4.md`. All source inspections are at 0a580ce8df89282dfd120b6d5efb8e106da23bd5. No live accounts, data, media or settings modified.
