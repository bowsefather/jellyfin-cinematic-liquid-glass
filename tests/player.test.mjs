import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../dist/theme.css', import.meta.url), 'utf8');

test('no rule paints a background on the video player page, which sits above the picture', () => {
    for (const block of css.split('}')) {
        const [selectors, body = ''] = block.split('{');
        if (!/background/.test(body) || !selectors) continue;
        for (const selector of selectors.split(/,(?![^(]*\))/)) {
            const s = selector.trim();
            if (/\.libraryPage(?![\w-])/.test(s) && !/(#videoOsdPage|\.libraryPage[^\s,{]*\s)/.test(s) && !/\.libraryPage:not\([^)]*#videoOsdPage/.test(s)) {
                assert.fail('Selector can match #videoOsdPage and sets a background: ' + s);
            }
        }
    }
});
