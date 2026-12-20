import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const modules = ['10-shell.css', '11-access.css', '12-controls.css'];
const css = modules.map(name => read('theme/' + name).replace(/\/\*[\s\S]*?\*\//g, ''));
const rules = source => [...source.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .map(([, selector, declarations]) => ({ selector: selector.trim(), declarations }));

test('shell modules have no remote dependencies or generated class hashes', () => {
    for (const source of css) {
        assert.doesNotMatch(source, /@import\b|url\s*\(|\.css-[a-z0-9]{5,}\b/i);
    }
});

test('header decoration cannot intercept input and stacking stays local', () => {
    const header = rules(css[0]).find(rule => rule.selector.includes('.skinHeader') && rule.selector.includes('::before'));
    assert.ok(header);
    assert.match(header.declarations, /pointer-events\s*:\s*none/);
    for (const source of css) {
        for (const rule of rules(source)) {
            if (/\bz-index\s*:/.test(rule.declarations)) {
                assert.ok(rule.selector.includes('::before') && /z-index\s*:\s*-1\s*;/.test(rule.declarations), rule.selector);
            }
        }
    }
});

test('active navigation has a non-colour cue and visible focus', () => {
    const shell = rules(css[0]);
    assert.ok(shell.some(r => /\.emby-tab-button-active/.test(r.selector) && /text-decoration\s*:\s*underline/.test(r.declarations)));
    assert.ok(shell.some(r => /\.navMenuOption-selected/.test(r.selector) && /text-decoration\s*:\s*underline/.test(r.declarations)));
    assert.ok(shell.some(r => /:focus/.test(r.selector) && /outline\s*:/.test(r.declarations)));
});

test('visibility and scrolling remain owned by Jellyfin', () => {
    for (const source of css) {
        for (const rule of rules(source)) {
            if (!rule.selector.includes('::-webkit-scrollbar')) {
                assert.doesNotMatch(rule.declarations, /(?:^|;)\s*display\s*:/, rule.selector);
            }
            if (rule.selector.includes('.dialog') || /\.hide$/.test(rule.selector)) {
                assert.doesNotMatch(rule.declarations, /(?:^|;)\s*(?:visibility|overflow(?:-[xy])?)\s*:/, rule.selector);
            }
            assert.doesNotMatch(rule.selector, /^(?:button|input|select|\*)\s*$/, rule.selector);
        }
    }
});

test('pre-authentication backdrop is neutral and hidden', () => {
    const access = rules(css[1]);
    assert.ok(access.some(r => r.selector.includes('#loginPage') && r.selector.includes('.backdropContainer')
        && /visibility\s*:\s*hidden/.test(r.declarations)));
    assert.ok(access.some(r => r.selector.includes('#loginPage') && /background-color\s*:\s*var\(--jfgl-bg\)/.test(r.declarations)));
});

test('fixture references the integrated stylesheet and local script', () => {
    const html = read('tests/02-shell.html');
    assert.match(html, /href="\.\.\/dist\/theme\.css"/);
    assert.match(html, /src="02-shell\.js"/);
    assert.ok(existsSync(new URL('tests/02-shell.js', root)));
    assert.doesNotMatch(html, /(?:src|href)="https?:/i);
});
