// Fail the build if the initial HTML does not reference the integrated theme CSS.
import { readFile } from 'node:fs/promises';
import { resolve, relative, sep } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
export async function checkDist(dir) {
    const root = resolve(dir);
    const index = resolve(root, 'index.html');
    const html = await readFile(index, 'utf8');
    const styles = [];
    for (const match of html.matchAll(/<link\b[^>]*>/gi)) {
        const attrs = Object.fromEntries(Array.from(match[0].matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g), m => [m[1].toLowerCase(), m[2] ?? m[3] ?? m[4]]));
        if (!attrs.rel?.toLowerCase().split(/\s+/).includes('stylesheet') || !attrs.href) continue;
        const url = new URL(attrs.href, pathToFileURL(index));
        if (url.protocol !== 'file:') continue;
        const file = fileURLToPath(url);
        const rel = relative(root, file);
        if (rel === '..' || rel.startsWith('..' + sep)) continue;
        const css = await readFile(file, 'utf8');
        if (/--jfgl-delivery\s*:\s*jfgl-v124-integrated\b/.test(css)) styles.push({ file: rel, css });
    }
    assert.ok(styles.length, 'Initial HTML has no linked CSS containing the JFGL delivery marker');
    const css = styles.map(s => s.css).join('\n');
    assert.ok(css.includes('jfgl-feature') && css.includes('jfgl-button') && css.includes('#loginPage'), 'Integrated CSS lacks feature or pre-authentication rules');
    return styles.map(s => s.file);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    console.log('PASS integrated initial stylesheet:', (await checkDist(process.argv[2] || 'dist')).join(', '));
}
