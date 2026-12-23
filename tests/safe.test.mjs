// The library filter must fail closed: a server that does not answer never uncovers anything.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

const source = code => 'data:text/javascript,' + encodeURIComponent(code);
const stubs = {
    'lib/jellyfin-apiclient/ServerConnections': 'export default { currentApiClient: () => globalThis.api };',
    'utils/events': 'export default { on() {} };'
};
registerHooks({ resolve: (name, context, next) => stubs[name] ? { url: source(stubs[name]), shortCircuit: true } : next(name, context) });

const store = new Map();
let style = null;
globalThis.window = Object.assign(new EventTarget(), { localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) } });
globalThis.document = {
    documentElement: { classList: { add() {}, remove() {} } }, head: { append(node) { style = node; } },
    createElement: () => ({ remove() { style = null; } }), getElementById: () => style
};
const LIB = 'aaaa', TITLE = 'bbbb', SET = 'cccc', CLEAN = 'dddd';
let online = true;
globalThis.api = {
    serverId: () => 's', getCurrentUserId: () => 'u', getUrl: (path, query) => query,
    async getUserViews() {
        if (!online) throw new Error('offline');
        return { Items: [{ Id: LIB, Name: 'Private', CollectionType: 'movies' }, { Id: 'eeee', Name: 'Movies', CollectionType: 'movies' }] };
    },
    async getJSON(query) {
        if (query.ParentId === LIB || query.ParentId === SET) return { Items: [{ Id: TITLE }] };
        if (query.ParentId === CLEAN) return { Items: [{ Id: 'ffff' }] };
        return { Items: [{ Id: SET }, { Id: CLEAN }] };
    }
};
const { installSafeFilter, privateCollections } = await import('../enhancements/safe.js');
const { writeSafe } = await import('../enhancements/prefs.mjs');
const settled = () => new Promise(resolve => setTimeout(resolve, 20));

test('hides the library, its titles and the collections that lead to them', async () => {
    writeSafe('s', 'u', { on: true, locked: null });
    installSafeFilter();
    await settled();
    for (const id of [LIB, TITLE, SET]) assert.ok(style.textContent.includes(`"${id}"`), id);
    assert.ok(!style.textContent.includes(CLEAN));
});

test('keeps everything hidden, from the first moment, while the server is away', async () => {
    online = false;
    style = null; // A fresh page load.
    writeSafe('s', 'u', { on: true, locked: null });
    for (const id of [LIB, TITLE, SET]) assert.ok(style.textContent.includes(`"${id}"`), 'before the answer: ' + id);
    await settled();
    for (const id of [LIB, TITLE, SET]) assert.ok(style.textContent.includes(`"${id}"`), 'after the failure: ' + id);
});

test('switching the filter off uncovers everything', async () => {
    writeSafe('s', 'u', { on: false, locked: null });
    await settled();
    assert.equal(style, null);
});

test('private collections are told apart while the filter is off, from the saved list first', async () => {
    online = true;
    const first = await privateCollections();
    assert.equal(first.name, 'Private');
    assert.ok(first.ids.has(SET) && !first.ids.has(CLEAN) && !first.hidden);
    const slow = globalThis.api.getJSON;
    globalThis.api.getJSON = () => new Promise(() => {});
    assert.ok((await privateCollections()).ids.has(SET));
    writeSafe('s', 'u', { on: true, locked: null });
    assert.ok((await privateCollections()).hidden);
    globalThis.api.getJSON = slow;
});
