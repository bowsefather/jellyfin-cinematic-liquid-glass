import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../dist/theme.css', import.meta.url), 'utf8');
const root = css.match(/:root\s*\{([^}]+)\}/)?.[1];
assert.ok(root, 'Bundle must contain root tokens');
const tokens = Object.fromEntries([...root.matchAll(/(--jfgl-[\w-]+)\s*:\s*([^;]+);/g)]
  .map(([, name, value]) => [name, value.trim()]));

function color(name, seen = new Set()) {
  const key = '--jfgl-' + name;
  assert.ok(!seen.has(key), 'Circular token: ' + key);
  seen.add(key);
  const value = tokens[key];
  assert.ok(value, 'Missing token: ' + key);
  const ref = value.match(/^var\((--jfgl-[\w-]+)\)$/);
  if (ref) return color(ref[1].slice('--jfgl-'.length), seen);
  const hex = value.match(/^#([\da-f]{6})$/i);
  if (hex) return [...hex[1].match(/../g).map(n => parseInt(n, 16)), 1];
  const rgba = value.match(/^rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([\d.]+)\s*\)$/i);
  assert.ok(rgba, 'Unsupported color: ' + value);
  const result = rgba.slice(1).map(Number);
  assert.ok(result.slice(0, 3).every(n => n >= 0 && n <= 255) && result[3] >= 0 && result[3] <= 1);
  return result;
}

function over([r, g, b, alpha], background) {
  return [r, g, b].map((n, i) => n * alpha + background[i] * (1 - alpha)).concat(1);
}

function luminance(rgb) {
  const [r, g, b] = rgb.slice(0, 3).map(n => {
    const s = n / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

test('token contrast on composited art, quiet glass and solid settings', () => {
  const backgrounds = { white: [255, 255, 255, 1], black: [0, 0, 0, 1] };
  const surfaces = Object.entries(backgrounds).flatMap(([name, bg]) => [
    ['art on ' + name, over(color('glass-art-fill'), bg)],
    ['quiet on ' + name, over(color('glass-quiet-fill'), bg)],
  ]);
  surfaces.push(['settings surface', color('surface')], ['page background', color('bg')]);
  const minima = { text: Infinity, muted: Infinity, focus: Infinity, edge: Infinity, separator: Infinity };
  for (const [name, bg] of surfaces) {
    for (const [label, fg, threshold] of [
      ['text', color('text'), 4.5], ['muted', color('muted'), 4.5],
      ['edge', color('control-edge'), 3], ['focus', color('focus'), 3], ['separator', color('focus'), 3],
    ]) {
      const ratio = contrast(fg, label === 'separator' ? color('focus-outer') : bg);
      minima[label] = Math.min(minima[label], ratio);
      assert.ok(ratio >= threshold, name + ' ' + label + ': ' + ratio.toFixed(2));
    }
  }
  console.log('Minimum token contrast', Object.fromEntries(
    Object.entries(minima).map(([key, value]) => [key, value.toFixed(2)])));
});
