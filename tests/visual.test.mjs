import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';
import { feature, fitHeader } from '../enhancements/feature.mjs';
import { createViewBridge } from '../enhancements/bridge.mjs';
import { trailer } from '../enhancements/trailer.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const css = read('dist/theme.css');

test('standalone preview embeds the current stylesheet and runs without external scripts', () => {
    const html = read('tests/jfgl-home-preview.html');
    assert.ok(html.includes(css));
    assert.ok(html.includes(read('tests/03-home.js')));
    assert.doesNotMatch(html, /<link\b|<script\s+src=/i);
    const script = html.split('<script>')[1].split('</script>')[0];
    new Script(script);
    assert.match(script, /function fitHeader\(/);
    assert.match(script, /function buttonIcon\(/);
});

test('detail action keeps a dark label on both light backgrounds', () => {
    assert.match(css, /button\.detailButton:enabled:hover:not\(\.btnPlay\)/);
    assert.match(css, /button\.detailButton\.btnPlay:enabled:not\(\.hide\)\s*\{[^}]*color: var\(--jfgl-bg\)/);
    assert.match(css, /button\.detailButton\.btnPlay:enabled:hover\s*\{\s*background-color: var\(--jfgl-text\)/);
});

class Part extends EventTarget {
    constructor(tag, doc) {
        super();
        this.ownerDocument = doc;
        this.tag = tag;
        this.children = [];
        this.attributes = new Map();
        this.dataset = {};
        this.classList = Object.assign(new Set(), { remove(...names) { names.forEach(name => this.delete(name)); }, contains(name) { return this.has(name); } });
        this.style = new Map();
        this.style.setProperty = this.style.set.bind(this.style);
    }
    setAttribute(key, value) { this.attributes.set(key, value); }
    getAttribute(key) { return this.attributes.get(key); }
    removeAttribute(key) { this.attributes.delete(key); }
    append(...nodes) { for (const node of nodes) { this.drop(node); node.parent = this; this.children.push(node); } }
    drop(node) { this.children = this.children.filter(child => child !== node); }
    prepend(node) { node.parent = this; this.children.unshift(node); }
    replaceChildren(...nodes) { this.children = []; this.append(...nodes); }
    remove() { this.removed = true; this.parent?.drop(this); }
    closest() { return null; }
    pause() {}
    load() {}
}

function mockView() {
    const win = Object.assign(new EventTarget(), {
        getComputedStyle: el => el,
        matchMedia: () => Object.assign(new EventTarget(), { matches: false }),
        navigator: {},
        setTimeout, clearTimeout
    });
    globalThis.window = win;
    const doc = Object.assign(new EventTarget(), {
        documentElement: { classList: { contains: () => false } },
        defaultView: win, createElement: tag => new Part(tag, doc),
        createElementNS: (ns, tag) => new Part(tag, doc), querySelector: () => null
    });
    return { win, doc, host: doc.createElement('jfgl-feature'), life: new AbortController() };
}

test('fixed navigation consumes only the reserved padding, including on resize and cleanup', () => {
    const { win, doc, host, life } = mockView();
    const header = { position: 'fixed', offsetHeight: 56 };
    doc.querySelector = () => header;
    host.closest = () => ({ paddingTop: '72px' });
    fitHeader(host, life.signal);
    const space = () => host.style.get('--jfgl-header-space');
    assert.equal(space(), '56px');
    header.offsetHeight = 100;
    win.dispatchEvent(new Event('resize'));
    assert.equal(space(), '72px');
    header.position = 'sticky';
    win.dispatchEvent(new Event('resize'));
    assert.equal(space(), '0px');
    life.abort();
    header.position = 'fixed';
    win.dispatchEvent(new Event('resize'));
    assert.equal(space(), '0px');
});

test('failed backdrop uses the poster, then keeps readable text and actions when both fail', async () => {
    const { host, life } = mockView();
    const item = { id: '1', name: 'Two Rivers', positionTicks: 123 };
    const bridge = {
        account: { id: 'u', serverId: 's' },
        active: () => true, getLibraries: async () => [{ id: 'L', name: 'Movies' }],
        getCarouselItems: async () => [item], selectTitle() {},
        getArtwork: (id, { type = 'Backdrop' } = {}) => type === 'Logo' ? null : { type, url: type + '.png' },
        exportCached: () => [], bindAction: () => true
    };
    await feature({ host, bridge, signal: life.signal, flags: {} });
    const [art, , content] = host.children;
    assert.equal(art.src, 'Backdrop.png');
    art.dispatchEvent(new Event('error'));
    assert.equal(art.src, 'Primary.png');
    assert.equal(art.dataset.artType, 'Primary');
    art.dispatchEvent(new Event('error'));
    assert.ok(art.removed && host.classList.has('jfgl-no-art'));
    assert.equal(content.children[0].textContent, item.name);
    assert.deepEqual(content.children.at(-1).children.map(btn => btn.textContent), ['Resume', 'Details']);
    assert.equal(host.hidden, false);
    life.abort();
});

test('carousel drops a slide whose artwork is missing and honours excluded libraries', async () => {
    const { win, host, life } = mockView();
    const store = new Map([['jfgl-carousel-excluded:s:u', JSON.stringify(['Private'])]]);
    win.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
    const items = [{ id: '1', name: 'Broken' }, { id: '2', name: 'Fine' }];
    let asked;
    const selected = [];
    const bridge = {
        account: { id: 'u', serverId: 's' },
        active: () => true,
        getLibraries: async () => [{ id: 'Movies', name: 'Movies' }, { id: 'Private', name: 'Private' }],
        getCarouselItems: async ids => { asked = ids; return items.slice(); },
        selectTitle: id => selected.push(id),
        getArtwork: (id, { type = 'Backdrop' } = {}) => type === 'Logo' || (id === '1' && type === 'Primary') ? null : { type, url: id + type + '.png' },
        exportCached: () => [], bindAction: () => true
    };
    await feature({ host, bridge, signal: life.signal, flags: {} });
    assert.deepEqual(asked, ['Movies']);
    const [art] = host.children;
    assert.equal(art.src, '1Backdrop.png');
    art.dispatchEvent(new Event('error'));
    assert.equal(host.children[2].children[0].textContent, 'Fine');
    assert.deepEqual(selected, ['1', '2']);
    life.abort();
});

test('trailer icons have accessible names and expose the unavailable state after an error', async () => {
    const { doc, host, life } = mockView();
    const actions = doc.createElement('div');
    host.querySelector = () => actions;
    const bridge = {
        playbackAllowed: () => true, active: () => true, mediaBusy: () => false,
        onTitleChange: () => () => {}, onMediaStart: () => () => {},
        getTitle: () => ({ itemId: '1', signal: life.signal }),
        getLocalTrailers: async () => [{ id: '2' }], getTrailerStream: async () => null
    };
    const cleanups = [];
    trailer({ host, bridge, signal: life.signal, flags: {}, onCleanup: fn => cleanups.push(fn) });
    await new Promise(resolve => setImmediate(resolve));
    const group = actions.children[0];
    const [toggle, sound] = group.children;
    assert.equal(toggle.getAttribute('aria-label'), 'Play preview');
    assert.equal(sound.getAttribute('aria-label'), 'Unmute preview');
    assert.ok(sound.hidden);
    toggle.dispatchEvent(new Event('click'));
    assert.equal(toggle.getAttribute('aria-label'), 'Pause preview');
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(toggle.getAttribute('aria-label'), 'Preview unavailable');
    assert.ok(toggle.disabled);
    assert.equal(toggle.children.length, 1);
    assert.equal(toggle.children[0].getAttribute('aria-hidden'), 'true');
    cleanups.reverse().forEach(fn => fn());
    assert.ok(group.removed);
});

// The cached banner. Storage lives on `window`, as in the browser.
const pause = () => new Promise(resolve => setTimeout(resolve, 0));
function cachedBanner({ safe, cachedIds, answer }) {
    const view = mockView();
    const store = new Map([
        ['jfgl-cache-banner:s:u', JSON.stringify({
            libraries: [{ id: 'Movies', name: 'Movies' }, { id: 'X', name: 'Private' }], ids: cachedIds, items: [{ Id: 'old' }]
        })],
        ['jfgl-safe:s:u', JSON.stringify({ on: safe, locked: null })]
    ]);
    view.win.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
    const painted = [];
    const adopted = [{ id: 'old', name: 'Old', positionTicks: 0 }];
    const bridge = {
        account: { id: 'u', serverId: 's' }, active: () => true,
        getLibraries: async () => [{ id: 'Movies', name: 'Movies' }, { id: 'X', name: 'Private' }],
        adoptCached: () => adopted, exportCached: ids => ids.map(Id => ({ Id })),
        getCarouselItems: async () => { await pause(); return answer; },
        selectTitle: id => painted.push(id), getArtwork: (id, { type = 'Backdrop' } = {}) => type === 'Logo' ? null : { type, url: id },
        bindAction: () => true
    };
    const cleanups = [];
    return { ...view, bridge, store, painted, stop: () => cleanups.forEach(fn => fn()),
        run: () => feature({ host: view.host, bridge, signal: view.life.signal, flags: {}, onCleanup: fn => cleanups.push(fn) }) };
}

test('titles saved before libraries were hidden are never repainted from the cache', async () => {
    const view = cachedBanner({ safe: true, cachedIds: ['Movies', 'X'], answer: [{ id: 'new', name: 'New', positionTicks: 0 }] });
    await view.run();
    assert.deepEqual(view.painted, ['new']);
    view.life.abort();
});

test('a cached banner paints at once and survives a failed refresh', async () => {
    const view = cachedBanner({ safe: true, cachedIds: ['Movies'], answer: null });
    const before = view.store.get('jfgl-cache-banner:s:u');
    await view.run();
    assert.deepEqual(view.painted, ['old']);
    assert.equal(view.store.get('jfgl-cache-banner:s:u'), before);
    view.life.abort();
});

test('an unchanged refresh keeps the slide on screen, so its preview still plays', async () => {
    const view = cachedBanner({ safe: false, cachedIds: ['Movies', 'X'], answer: [{ id: 'old', name: 'Old', positionTicks: 0 }] });
    let played = 0;
    Part.prototype.after = function (node) { node.parent = this.parent; this.parent.children.splice(this.parent.children.indexOf(this) + 1, 0, node); };
    Part.prototype.play = async () => { played++; };
    view.bridge.playbackAllowed = () => true;
    view.bridge.getPreviewStream = async () => ({ direct: 'film.mp4', stop() {} });
    view.host.querySelector = selector => selector === '.jfgl-feature-art' ? view.host.children[0] : null;
    await view.run(); // The refresh answers well before the preview's short delay is over.
    await new Promise(resolve => setTimeout(resolve, 250));
    assert.deepEqual(view.painted, ['old']);
    assert.equal(played, 1);
    // Leaving a playing slide lets its video fade while still playing, muted, and stops it once things settle.
    let paused = 0;
    const film = view.host.children.find(node => node.tag === 'video');
    film.pause = () => { paused++; };
    view.doc.hidden = true;
    view.doc.dispatchEvent(new Event('visibilitychange'));
    assert.equal(paused, 0);
    assert.ok(film.muted && !film.removed && film.classList.has('jfgl-retiring'));
    await new Promise(resolve => setTimeout(resolve, 1300));
    assert.equal(paused, 1);
    assert.ok(film.removed);
    view.life.abort();
    view.stop();
});

test('the bridge tells a failed request apart from an empty library', async () => {
    const make = latestItems => createViewBridge({
        apiClient: { serverId: () => 's', getCurrentUserId: () => 'u' }, user: { Id: 'u' }, view: { root: {}, key: 1 },
        signal: new AbortController().signal, data: { latestItems }
    });
    assert.equal(await make(async () => { throw new Error('offline'); }).getCarouselItems(['L']), null);
    assert.deepEqual(await make(async () => []).getCarouselItems(['L']), []);
});
