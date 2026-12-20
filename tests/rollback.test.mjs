import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, writeFile, rename, rm, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { execFileSync } from 'node:child_process';

const patch = new URL('../integration/patches/jfgl-v12.4.patch', import.meta.url);

test('cumulative patch applies and reverses against reconstructed hunk contexts (not upstream)', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'jfgl-patch-'));
    try {
        const source = await readFile(patch, 'utf8');
        const originals = new Map();
        for (const block of source.split(/^diff --git /m).slice(1)) {
            const file = block.match(/^a\/(\S+) b\//)[1];
            if (block.includes('\n--- /dev/null\n')) continue;
            const lines = [];
            for (const hunk of block.split(/^@@ /m).slice(1)) {
                const [header, ...content] = hunk.split('\n');
                const [, start, count = '1'] = header.match(/^-(\d+)(?:,(\d+))? /);
                while (lines.length < +start - 1) lines.push('// synthetic context filler ' + lines.length);
                const old = content.filter(l => l.startsWith(' ') || l.startsWith('-')).map(l => l.slice(1));
                assert.equal(old.length, +count);
                for (let i = 0; i < old.length; i++) {
                    const pos = +start - 1 + i;
                    if (pos < lines.length) assert.equal(lines[pos], old[i]);
                    else lines.push(old[i]);
                }
            }
            const text = lines.join('\n') + '\n';
            originals.set(file, text);
            await mkdir(dirname(join(dir, file)), { recursive: true });
            await writeFile(join(dir, file), text);
        }
        const run = (...args) => execFileSync('git', args, { cwd: dir, stdio: 'pipe' });
        const patchPath = join(dir, 'input.patch');
        await writeFile(patchPath, source);
        run('apply', '--check', patchPath);
        run('apply', patchPath);
        assert.ok((await readdir(join(dir, 'src/jfgl'))).includes('config.mjs'));
        run('apply', '--reverse', '--check', patchPath);
        run('apply', '--reverse', patchPath);
        for (const [file, original] of originals) assert.equal(await readFile(join(dir, file), 'utf8'), original);
        const remaining = await readdir(join(dir, 'src/jfgl')).catch(e => { if (e.code === 'ENOENT') return []; throw e; });
        assert.deepEqual(remaining, []);
    } finally { await rm(dir, { recursive: true, force: true }); }
});

test('synthetic directory swap and CSS rollback preserve original bytes and unrelated preferences', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'jfgl-restore-'));
    try {
        const stock = join(dir, 'web'), stage = join(dir, 'stage'), backup = join(dir, 'backup');
        await mkdir(stock); await mkdir(stage);
        await writeFile(join(stock, 'index.html'), 'stock');
        await writeFile(join(stage, 'index.html'), 'patched');
        await writeFile(join(dir, 'branding.css'), 'original CSS');
        await writeFile(join(dir, 'preferences.json'), '{"home":"resume"}');
        const css = await readFile(join(dir, 'branding.css'));
        const prefs = await readFile(join(dir, 'preferences.json'));
        await rename(stock, backup); await rename(stage, stock);
        await writeFile(join(dir, 'branding.css'), 'theme');
        assert.equal(await readFile(join(stock, 'index.html'), 'utf8'), 'patched');
        await rename(stock, join(dir, 'removed')); await rename(backup, stock);
        await writeFile(join(dir, 'branding.css'), css);
        assert.equal(await readFile(join(stock, 'index.html'), 'utf8'), 'stock');
        assert.deepEqual(await readFile(join(dir, 'branding.css')), css);
        assert.deepEqual(await readFile(join(dir, 'preferences.json')), prefs);
    } finally { await rm(dir, { recursive: true, force: true }); }
});
