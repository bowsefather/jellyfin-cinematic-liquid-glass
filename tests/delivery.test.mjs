import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkDist } from '../integration/check-dist-css.mjs';
const css = await readFile(new URL('../dist/theme.css', import.meta.url), 'utf8');
const patch = await readFile(new URL('../integration/patches/jfgl-v12.4.patch', import.meta.url), 'utf8');
test('source patch carries exact standalone CSS and wires it to the initial main entry', () => {
    assert.ok(patch.includes("+        'main.jellyfin': ['./index.jsx', './jfgl/theme.css'],"));
    const body = patch.split('+++ b/src/jfgl/theme.css\n')[1];
    assert.ok(body);
    const actual = body.split('\n').slice(1).filter(line => line.startsWith('+')).map(line => line.slice(1)).join('\n') + '\n';
    assert.equal(actual, css);
});
test('compiled artifact check rejects absent, unlinked and incomplete theme CSS', async t => {
    const dir = await mkdtemp(join(tmpdir(), 'jfgl-delivery-'));
    t.after(() => rm(dir, {recursive:true, force:true}));
    const index = join(dir,'index.html');
    await writeFile(join(dir,'main.123.css'),css);
    await writeFile(index,'<html><head></head></html>');
    await assert.rejects(checkDist(dir), /no linked CSS/);
    await writeFile(index,'<link href="main.123.css?v=123" rel="stylesheet">');
    assert.deepEqual(await checkDist(dir), ['main.123.css']);
    await writeFile(join(dir,'main.123.css'),':root{--jfgl-delivery:jfgl-v124-integrated}');
    await assert.rejects(checkDist(dir), /lacks feature/);
    await rm(join(dir,'main.123.css'));
    await assert.rejects(checkDist(dir), /ENOENT/);
});
