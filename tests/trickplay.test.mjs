import test from 'node:test';
import assert from 'node:assert/strict';
import { trickplayFrames } from '../enhancements/cards.mjs';

test('trickplay hover uses at most three full sheets spread across the title', () => {
    const frames = trickplayFrames(720, 100);
    const sheets = new Set(frames.map(f => Math.floor(f / 100)));
    assert.equal(sheets.size, 3);
    assert.ok([...sheets].every(s => s < 7));
    assert.ok(frames.every(f => f >= 0 && f < 720));
    assert.equal(frames.length, 36);
});

test('short episodes with one partial sheet still get frames', () => {
    const frames = trickplayFrames(148, 100);
    assert.ok(frames.length > 0 && frames.every(f => f < 148));
    assert.ok(new Set(frames.map(f => Math.floor(f / 100))).size === 1);
    assert.ok(trickplayFrames(12, 100).every(f => f < 12) && trickplayFrames(12, 100).length >= 9);
});
