import test from 'node:test';
import fixture from './03-home.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const sources = ['20-home.css', '21-shelves.css'].map(name =>
    read('theme/' + name).replace(/\/\*[\s\S]*?\*\//g, ''));
const css = sources.join('\n');
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .map(([, selector, declarations]) => ({ selector: selector.trim(), declarations }));

function selectors(source) {
    const parts = [];
    let depth = 0, quote = '', start = 0;
    for (let i = 0; i < source.length; i++) {
        const c = source[i];
        if (quote) {
            if (c === quote && source[i - 1] !== '\\') quote = '';
        } else if (c === '"' || c === "'") quote = c;
        else if (c === '(' || c === '[') depth++;
        else if (c === ')' || c === ']') depth--;
        else if (c === ',' && depth === 0) {
            parts.push(source.slice(start, i).trim());
            start = i + 1;
        }
    }
    return [...parts, source.slice(start).trim()];
}

test('home rules stay scoped and do not change navigation or native visibility', () => {
    for (const {selector, declarations} of rules) {
        for (const branch of selectors(selector)) {
            assert.match(branch, /#indexPage\.homePage #homeTab/, branch);
        }
        assert.doesNotMatch(declarations, /(?:^|;)\s*(?:order|display|visibility|overflow(?:-[xy])?|position|z-index)\s*:/i, selector);
        assert.doesNotMatch(selector, /\.section\d+\b|:nth-(?:child|of-type)|\[data-id=/, selector);
    }
    assert.doesNotMatch(css, /@import\b|url\s*\(/i);
});

test('native progress geometry and scroll behavior remain untouched', () => {
    for (const {selector, declarations} of rules) {
        assert.doesNotMatch(selector, /\.cardPadder|\.scrollSlider\s*::/, selector);
        if (/\.itemProgressBar/.test(selector)) {
            assert.match(selector, /data-monitor="videoplayback,markplayed"/);
            assert.doesNotMatch(declarations, /(?:^|;)\s*(?:width|height|inline-size|block-size|transform)\s*:/);
        }
        assert.doesNotMatch(declarations, /(?:^|;)\s*scroll-(?:snap|behavior)|(?:^|;)\s*(?:width|height)\s*:/, selector);
    }
    assert.ok(rules.some(r => r.selector.includes('[is="emby-scroller"]')
        && /scroll-padding-inline\s*:/.test(r.declarations)));
    assert.ok(rules.some(r => r.selector.includes(':focus-visible') && /outline\s*:/.test(r.declarations)));
});

test('video sizing uses the native playback monitor and adapts to target widths', () => {
    const sizing = rules.find(r => /inline-size\s*:\s*calc\(/.test(r.declarations));
    assert.ok(sizing);
    assert.match(sizing.selector, /data-monitor="videoplayback,markplayed"/);
    assert.match(sizing.selector, /overflowBackdropCard/);
    assert.match(sizing.selector, /:not\(\.layout-tv\)/);
    const spans = [...css.matchAll(/@media\s*\(max-width:\s*([\d.]+)em\)\s*\{\s*#indexPage\.homePage #homeTab\s*\{\s*--jfgl-home-video-span:\s*([\d.]+)/g)]
        .map(([, em, span]) => ({max: Number(em) * 16, span: Number(span)}))
        .sort((a, b) => a.max - b.max);
    for (const width of [1366, 1440, 390]) {
        const span = spans.find(s => width <= s.max)?.span ?? Number(sizing.declarations.match(/video-span,\s*([\d.]+)/)?.[1]);
        const gutter = Math.max(16, Math.min(width * 0.0445, 80));
        const cardWidth = (width - 2 * gutter) / span;
        assert.ok(cardWidth >= 220 && cardWidth < width - 2 * gutter, width + ': ' + cardWidth);
    }
});

test('local fixture covers empty, single, many and independent shelves', () => {
    const html = read('tests/03-home.html');
    const js = read('tests/03-home.js');
    assert.doesNotMatch(html, /(?:src|href)="https?:/i);
    assert.match(html, /value="0"/);
    assert.match(html, /value="1"/);
    assert.match(html, /value="8"/);
    for (const key of ['both', 'resume', 'nextup', 'none']) assert.ok(html.includes('value="' + key + '"'));
    assert.match(html, /1366x768/);
    assert.match(html, /1440x900/);
    assert.match(html, /390x844/);
    assert.match(js, /itemProgressBarForeground/);
    assert.match(js, /scrollSlider/);
});


test('Home fixture preserves row order, progress and episode context across 24 scenarios', () => {
    const expected = {both: ['resume', 'nextup', 'latest'], resume: ['resume','latest'],
        nextup: ['nextup','latest'], none: ['latest']};
    let cases = 0;
    for (const mode of Object.keys(expected)) {
        for (const count of [0, 1, 8]) {
            for (const banner of [false, true]) {
                const view = fixture.makeScenario(mode, count, banner);
                const visible = view.rows.filter(row => row.items.length);
                assert.deepEqual(visible.map(row => row.key), count ? expected[mode] : []);
                assert.equal(view.showBanner, banner && count > 0);
                for (const {key, items} of visible) {
                    assert.equal(items.length, count);
                    for (const item of items) {
                        assert.ok(item.title && item.detail);
                        if (key === 'resume') assert.ok(item.progress > 0 && item.progress < 100);
                        else assert.equal(item.progress, null);
                        if (key === 'nextup') assert.match(item.detail, /^S[0-9]+ E[0-9]+ · ./);
                    }
                }
                cases++;
            }
        }
    }
    assert.equal(cases, 24);
});
