// Produce a portable synthetic preview. No fixture code enters dist/theme.css.
import { readFile, writeFile } from 'node:fs/promises';

const load = name => readFile(new URL(name, import.meta.url), 'utf8');
const [markup, sheet, art, script] = await Promise.all(
    ['03-home.html', '../dist/theme.css', '03-art.css', '03-home.js'].map(load)
);
const html = markup
    .replace('<link id="theme" rel="stylesheet" href="../dist/theme.css">', () => '<style id="theme">\n' + sheet + '</style>')
    .replace('<link rel="stylesheet" href="03-art.css">', () => '<style>\n' + art + '</style>')
    .replace('<script src="03-home.js"></script>', () => '<script>\n' + script + '</script>');
if (!html.includes(sheet) || !html.includes(art) || !html.includes(script) || /<link\b|<script\s+src=/i.test(html)) {
    throw new Error('Unexpected external resource or missing preview input');
}
await writeFile(new URL('jfgl-home-preview.html', import.meta.url), html);
