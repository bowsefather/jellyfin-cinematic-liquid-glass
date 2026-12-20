// Compile the tracked upstream edits and first-party modules into one git patch.
import { readFile, writeFile } from 'node:fs/promises';
const here = path => new URL(path, import.meta.url);
const read = async path => (await readFile(here(path), 'utf8')).replace(/\r\n/g, '\n');
let patch = (await read('patches/global-css.patch')) + (await read('patches/home-hooks.patch')) + (await read('patches/detail-palette.patch')) + (await read('patches/browse.patch'));
for (const file of ['home.js', '../enhancements/bridge-native.js', '../enhancements/entry.mjs', '../enhancements/bridge.mjs', '../enhancements/feature.mjs', '../enhancements/trailer.mjs', '../enhancements/palette.mjs', '../enhancements/config.mjs', 'detail-palette.js', 'pages.js', '../enhancements/cards.mjs', '../dist/theme.css']) {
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
