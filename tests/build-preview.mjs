// Produce a portable synthetic preview. No fixture code enters dist/theme.css.
import { readFile, writeFile } from 'node:fs/promises';

const load = name => readFile(new URL(name, import.meta.url), 'utf8');
const [markup, sheet, art, script, featureSource] = await Promise.all(
    ['03-home.html', '../dist/theme.css', '03-art.css', '03-home.js', '../enhancements/feature.mjs'].map(load)
);
// No imports or server calls. Use the same controls as the source patch.
const helpers = featureSource.slice(0, featureSource.indexOf('export function facts(')).replace(/^import .*\n/gm, '').replace(/^export /gm, '');
if (!helpers.includes('function fitHeader(')) throw new Error('Missing feature helpers');
const html = markup
    .replace('<link id="theme" rel="stylesheet" href="../dist/theme.css">', () => '<style id="theme">\n' + sheet + '</style>')
    .replace('<link rel="stylesheet" href="03-art.css">', () => '<style>\n' + art + '</style>')
    .replace('<script src="03-home.js"></script>', () => '<script>\n' + helpers + script + '</script>');
if (!html.includes(sheet) || !html.includes(art) || !html.includes(script) || /<link\b|<script\s+src=/i.test(html)) {
    throw new Error('Unexpected external resource or missing preview input');
}
await writeFile(new URL('jfgl-home-preview.html', import.meta.url), html);
