import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, copyFile, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const builder = fileURLToPath(new URL('../build.mjs', import.meta.url));
const base = {
  '00-tokens.css': ':root { --jfgl-text: white; }',
  '01-foundation.css': 'body { color: var(--jfgl-text); }',
  '02-glass.css': '.glass { content: "[]{} @import"; }',
};

async function fixture(t, extra = {}) {
  const root = await mkdtemp(fileURLToPath(new URL('./.jfgl-build-', import.meta.url)));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, 'theme'));
  await copyFile(builder, join(root, 'build.mjs'));
  for (const [name, css] of Object.entries({ ...base, ...extra })) {
    if (css !== null) await writeFile(join(root, 'theme', name), css);
  }
  return {
    root,
    run: () => spawnSync(process.execPath, [join(root, 'build.mjs')], { encoding: 'utf8' }),
    bundle: () => readFile(join(root, 'dist', 'theme.css'), 'utf8'),
  };
}

test('numeric order and reproducible output', async t => {
  const project = await fixture(t, {
    '10-later.css': '@media (min-width: 10px) { .later { color: red; } }',
    '3-early.css': '/* } */ .early { content: "\\""; }\r\n',
  });
  assert.equal(project.run().status, 0);
  const first = await project.bundle();
  assert.ok(first.indexOf('3-early.css') < first.indexOf('10-later.css'));
  assert.ok(!first.includes('\r'));
  assert.equal(project.run().status, 0);
  assert.equal(await project.bundle(), first);
  assert.deepEqual(await readdir(join(project.root, 'dist')), ['theme.css']);
});

for (const [name, files, error] of [
  ['missing foundation', { '01-foundation.css': null }, /Missing foundation file: 01-foundation.css/],
  ['duplicate number', { '2-other.css': '.x {}' }, /Duplicate theme number/],
  ['bad filename', { 'unscoped.css': '.x {}' }, /Invalid theme filename/],
  ['remote import', { '03-extra.css': '@IMPORT url(https://example.com/x.css);' }, /@import is not allowed/],
  ['escaped import', { '03-extra.css': '@\\69mport "https://example.com/x.css";' }, /@import is not allowed/],
  ['unclosed block', { '03-extra.css': '.x { color: red;' }, /03-extra.css:1: Unclosed/],
  ['mismatched delimiter', { '03-extra.css': '.x { color: var(--x]; }' }, /Unexpected \]/],
  ['unclosed comment', { '03-extra.css': '/* unfinished' }, /Unterminated comment/],
  ['unclosed string', { '03-extra.css': '.x { content: "unfinished' }, /Unterminated string/],
]) {
  test(name, async t => {
    const project = await fixture(t, files);
    await mkdir(join(project.root, 'dist'));
    await writeFile(join(project.root, 'dist', 'theme.css'), 'previous bundle');
    const result = project.run();
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, error);
    assert.equal(await project.bundle(), 'previous bundle');
  });
}
