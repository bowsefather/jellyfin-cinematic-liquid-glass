import test from 'node:test';
import assert from 'node:assert/strict';
import { applyFrost, cleanFrost } from '../enhancements/frost.mjs';

function root() {
    const attrs = new Set(), vars = new Map();
    return { attrs, vars, toggleAttribute: (n, on) => on ? attrs.add(n) : attrs.delete(n),
        style: { setProperty: (n, v) => vars.set(n, v), removeProperty: n => vars.delete(n) } };
}
test('missing and damaged values fall back to the original frost', () => {
    assert.deepEqual(cleanFrost(null), { player: 100, bars: 100, controls: 100 });
    assert.deepEqual(cleanFrost({ player: -9, bars: 'x', controls: 900 }), { player: 0, bars: 100, controls: 100 });
});
test('only parts below full frost are overridden, and reduced transparency switches them all off', () => {
    const el = root();
    globalThis.window = { matchMedia: () => ({ matches: false }) };
    applyFrost({ player: 0, bars: 50, controls: 100 }, el);
    assert.deepEqual([...el.attrs], ['data-jfgl-frost-player', 'data-jfgl-frost-bars']);
    assert.deepEqual([...el.vars], [['--jfgl-frost-player', '0'], ['--jfgl-frost-bars', '0.5']]);
    globalThis.window = { matchMedia: () => ({ matches: true }) };
    applyFrost({ player: 0, bars: 50, controls: 100 }, el);
    assert.equal(el.attrs.size + el.vars.size, 0);
    delete globalThis.window;
});
