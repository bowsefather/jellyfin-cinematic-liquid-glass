// Compile the tracked upstream edits and first-party modules into one git patch.
import { readFile, writeFile } from 'node:fs/promises';
const here = path => new URL(path, import.meta.url);
const read = async path => (await readFile(here(path), 'utf8')).replace(/\r\n/g, '\n');
// Edits to Jellyfin's own files, then the first-party modules as new files.
let patch = await read('patches/native-hooks.patch');
for (const file of ['home.js', 'detail-palette.js', 'pages.js', '../enhancements/bridge-native.js', '../enhancements/entry.mjs', '../enhancements/bridge.mjs', '../enhancements/feature.mjs', '../enhancements/trailer.mjs', '../enhancements/palette.mjs', '../enhancements/config.mjs', '../enhancements/cards.mjs', '../enhancements/navigation.mjs', '../enhancements/glass.mjs', '../enhancements/private-names.mjs', '../enhancements/prefs.mjs', '../enhancements/ribbon.js', '../enhancements/tabbar.js', '../enhancements/rows.js', '../enhancements/collections.js', '../enhancements/networks.js', '../enhancements/quality.mjs', '../enhancements/player.js', '../enhancements/safe.js', '../enhancements/safe-settings.js', '../enhancements/frost.mjs', '../enhancements/frost-settings.js', '../dist/theme.css']) {
    const path = 'src/jfgl/' + file.split('/').at(-1);
    const lines = (await read(file)).replace(/\n$/, '').split('\n');
    patch += [
        'diff --git a/' + path + ' b/' + path,
        'new file mode 100644',
        '--- /dev/null',
        '+++ b/' + path,
        '@@ -0,0 +1,' + lines.length + ' @@',
        ...lines.map(line => '+' + line),
        ''
    ].join('\n');
}
await writeFile(here('patches/jfgl-v12.4.patch'), patch);
