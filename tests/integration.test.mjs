import assert from 'node:assert/strict';
import test from 'node:test';

import { createEnhancements } from '../enhancements/entry.mjs';

class Element extends EventTarget {
    constructor(kind, ownerDocument) {
        super();
        this.kind = kind;
        this.ownerDocument = ownerDocument;
        this.children = [];
        this.attributes = new Map();
        this.classList = new Set(kind === 'sections' ? ['sections'] : []);
        this.classList.contains = value => this.classList.has(value);
    }
    add(child) {
        child.parent = this;
        this.children.push(child);
        return child;
    }
    before(sibling) {
        sibling.parent = this.parent;
        this.parent.children.splice(this.parent.children.indexOf(this), 0, sibling);
    }
    remove() {
        this.parent.children.splice(this.parent.children.indexOf(this), 1);
        this.parent = null;
    }
    replaceChildren() {
        this.children = [];
    }
    getAttribute(name) {
        return this.attributes.get(name) ?? null;
    }
    setAttribute(name, value) {
        this.attributes.set(name, value);
    }
    removeAttribute(name) {
        this.attributes.delete(name);
    }
}

function fixture() {
    const document = { createElement: kind => new Element(kind, document) };
    document.documentElement = document.createElement('html');
    const root = document.createElement('home');
    const sections = root.add(document.createElement('sections'));
    let userId = 'viewer';
    const apiClient = { serverId: () => 'test-server', getCurrentUserId: () => userId };
    return {
        root,
        sections,
        document,
        context(playback = true) {
            return { root, apiClient, user: { Id: userId, Policy: { EnableMediaPlayback: playback } } };
        },
        switchProfile(id) { userId = id; }
    };
}

const movie = {
    Id: 'permitted', Type: 'Movie', Name: 'Sample Film', MediaType: 'Video',
    BackdropImageTags: ['revision-1'], UserData: { PlaybackPositionTicks: 100 }
};
const flush = () => new Promise(resolve => setImmediate(resolve));

test('all flags off leaves the stock tree alone, with or without optional modules', () => {
    const page = fixture();
    const flags = { feature: false, trailer: false, palette: false, cardExpansion: false };
    const controller = createEnhancements({
        flags,
        modules: { feature: assert.fail, trailer: assert.fail, palette: assert.fail, cardExpansion: assert.fail },
        data: assert.fail,
        actions: { bind: assert.fail }
    });
    controller.mount(page.context());
    assert.deepEqual(page.root.children, [page.sections]);
    controller.destroy();
    assert.deepEqual(page.root.children, [page.sections]);
});

test('absent plugin leaves one hidden host before stock shelves with zero data or action requests', () => {
    const page = fixture();
    const controller = createEnhancements({ data: assert.fail, actions: { bind: assert.fail } });
    controller.mount(page.context());
    const [host, sections] = page.root.children;
    assert.equal(host.kind, 'jfgl-feature');
    assert.equal(host.hidden, true);
    assert.equal(sections, page.sections);
    controller.mount(page.context());
    assert.equal(page.root.children.length, 2);
    controller.destroy();
    assert.deepEqual(page.root.children, [page.sections]);
});

test('ten visits and repeated mount/resume calls leave one host and one action binding', async () => {
    const page = fixture();
    let mounts = 0;
    let cleanups = 0;
    let bindings = 0;
    const controller = createEnhancements({
        modules: { feature({ onCleanup }) {
            mounts++;
            onCleanup(() => cleanups++);
        } },
        actions: { bind(host) {
            assert.equal(host.kind, 'jfgl-feature');
            bindings++;
            return () => bindings--;
        } }
    });

    for (let visit = 0; visit < 10; visit++) {
        controller.mount(page.context());
        controller.mount(page.context());
        controller.resume();
        const [host, sections] = page.root.children;
        assert.equal(host.kind, 'jfgl-feature');
        assert.equal(sections, page.sections);
        assert.equal(page.root.children.length, 2);
        assert.equal(bindings, 1);
        if (visit !== 9) {
            controller.pause();
            assert.deepEqual(page.root.children, [page.sections]);
            assert.equal(bindings, 0);
        }
    }
    assert.equal(mounts, 10);
    assert.equal(cleanups, 9);
    controller.destroy();
    assert.equal(cleanups, 10);
    assert.equal(bindings, 0);
    controller.resume();
    await flush();
    assert.deepEqual(page.root.children, [page.sections]);
});

test('account switch aborts old requests and title and discards a late metadata reply', async () => {
    const page = fixture();
    let bridge;
    let lateReply;
    let dataSignal;
    const controller = createEnhancements({
        data: () => ({
            eligibleItems: async userId => userId === 'viewer' ? [movie] : [],
            metadata: (_userId, _itemId, signal) => new Promise(resolve => {
                dataSignal = signal;
                lateReply = resolve;
            }),
            artworkUrl: () => 'https://jellyfin.example/media/Items/permitted/Images/Backdrop'
        }),
        modules: { feature(context) { bridge = context.bridge; } }
    });

    controller.mount(page.context());
    const old = bridge;
    await old.getEligibleFeaturedItems();
    const oldTitle = old.selectTitle(movie.Id);
    const lateMetadata = old.getMetadata(movie.Id);
    page.switchProfile('restricted');
    assert.equal(old.getTitle(), null);
    controller.resetAccount();
    controller.mount(page.context(false));
    assert.equal(dataSignal.aborted, true);
    assert.equal(oldTitle.signal.aborted, true);
    lateReply(movie);
    assert.equal(await lateMetadata, null);
    assert.deepEqual(await bridge.getEligibleFeaturedItems(), []);
    assert.equal(bridge.getTitle(), null);
    assert.equal(old.getArtwork(movie.Id), null);
    assert.equal(page.root.children.filter(node => node.kind === 'jfgl-feature').length, 1);
});

test('server-visible items gate metadata, artwork, native actions and local trailers', async () => {
    const page = fixture();
    let bridge;
    const requests = [];
    const controller = createEnhancements({
        data: () => ({
            async eligibleItems(userId) {
                requests.push(['eligible', userId]);
                return [movie, { ...movie, Id: 'foreign', ServerId: 'other' }, { ...movie, Id: 'virtual', LocationType: 'Virtual' }];
            },
            metadata: assert.fail,
            localTrailers: assert.fail,
            artworkUrl: assert.fail
        }),
        actions: { bind: () => () => {} },
        modules: { feature(context) { bridge = context.bridge; } }
    });
    controller.mount(page.context(false));
    assert.equal(bridge.playbackAllowed(), false);
    assert.deepEqual((await bridge.getEligibleFeaturedItems()).map(item => item.id), [movie.Id]);
    for (const id of ['blocked', 'foreign', 'virtual']) {
        assert.equal(await bridge.getMetadata(id), null);
        assert.equal(bridge.getArtwork(id), null);
        assert.deepEqual(await bridge.getLocalTrailers(id), []);
        assert.equal(bridge.bindAction(page.document.createElement('button'), id, 'details'), false);
    }
    const button = page.document.createElement('button');
    assert.equal(bridge.bindAction(button, movie.Id, 'play'), false);
    assert.equal(bridge.bindAction(button, movie.Id, 'resume'), false);
    assert.equal(bridge.bindAction(button, movie.Id, 'details'), true);
    assert.equal(bridge.allowsAction(button), true);
    assert.equal(button.getAttribute('data-action'), 'link');
    assert.deepEqual(await bridge.getLocalTrailers(movie.Id), []);
    assert.deepEqual(requests, [['eligible', 'viewer']]);
    controller.destroy();
    assert.equal(bridge.allowsAction(button), false);
});

test('artwork keeps client base path and title change cancels work scoped to the former artwork', async () => {
    const page = fixture();
    let bridge;
    const updates = [];
    const base = 'https://jellyfin.example/proxy/media';
    const controller = createEnhancements({
        data: () => ({
            eligibleItems: async () => [movie],
            metadata: async () => ({ ...movie, Overview: 'Plain description' }),
            localTrailers: async () => [
                { Id: 'local', Name: 'Trailer', MediaType: 'Video', Path: 'media/trailer.mp4' },
                { Id: 'remote', MediaType: 'Video', LocationType: 'Remote' }
            ],
            artworkUrl: (id, type, tag, width) => base + '/Items/' + id + '/Images/' + type + '?tag=' + tag + '&maxWidth=' + width
        }),
        actions: { bind: () => () => {} },
        modules: { feature(context) { bridge = context.bridge; } }
    });
    controller.mount(page.context());
    await bridge.getEligibleFeaturedItems();
    assert.equal((await bridge.getMetadata(movie.Id)).overview, 'Plain description');
    assert.deepEqual(await bridge.getLocalTrailers(movie.Id), [{ id: 'local', name: 'Trailer', runTimeTicks: null }]);
    assert.equal(bridge.getArtwork(movie.Id, { maxWidth: 1200 }).url,
        base + '/Items/permitted/Images/Backdrop?tag=revision-1&maxWidth=1200');
    assert.equal(bridge.getArtwork(movie.Id, { type: 'Logo' }), null);
    const button = page.document.createElement('button');
    assert.equal(bridge.bindAction(button, movie.Id, 'resume'), true);
    assert.equal(button.getAttribute('data-positionticks'), '100');
    const unsubscribe = bridge.onTitleChange(next => updates.push(next?.itemId ?? null));
    const title = bridge.selectTitle(movie.Id);
    bridge.selectTitle(null);
    assert.equal(title.signal.aborted, true);
    assert.deepEqual(updates, [movie.Id, null]);
    unsubscribe();
    bridge.selectTitle(movie.Id);
    assert.deepEqual(updates, [movie.Id, null]);
    controller.destroy();
});

test('enabled modules are independent and cleanup and low effects are scoped to the view', async () => {
    const page = fixture();
    const effects = page.document.documentElement;
    const events = [];
    effects.setAttribute('data-jfgl-effects', 'normal');
    const controller = createEnhancements({
        flags: { trailer: true, palette: true, cardExpansion: false, lowEffects: true },
        actions: { bind() { throw new Error('Unavailable'); } },
        modules: {
            feature({ host, onCleanup }) {
                host.hidden = false;
                host.add(page.document.createElement('partial'));
                onCleanup(() => events.push('feature cleanup'));
                throw new Error('Unavailable');
            },
            async trailer({ signal }) {
                events.push('trailer');
                return () => {
                    assert.equal(signal.aborted, true);
                    events.push('trailer cleanup');
                };
            },
            palette() { events.push('palette'); },
            cardExpansion: assert.fail
        }
    });
    controller.mount(page.context());
    await flush();
    assert.deepEqual(events, ['feature cleanup', 'trailer', 'palette']);
    assert.equal(effects.getAttribute('data-jfgl-effects'), 'low');
    assert.equal(page.root.children[0].hidden, true);
    assert.deepEqual(page.root.children[0].children, []);
    controller.pause();
    assert.deepEqual(events, ['feature cleanup', 'trailer', 'palette', 'trailer cleanup']);
    assert.equal(effects.getAttribute('data-jfgl-effects'), 'normal');
    assert.deepEqual(page.root.children, [page.sections]);
});

test('each individual feature switch suppresses only its own module; low effects restores prior value', () => {
    const names = ['feature', 'trailer', 'palette', 'cardExpansion'];
    for (const disabled of names) {
        const page = fixture();
        const seen = [];
        const flags = Object.fromEntries(names.map(name => [name, name !== disabled]));
        const modules = Object.fromEntries(names.map(name => [name, () => { seen.push(name); }]));
        page.document.documentElement.setAttribute('data-jfgl-effects', 'original');
        const controller = createEnhancements({ flags: { ...flags, lowEffects: true }, modules });
        controller.mount(page.context());
        assert.deepEqual(seen, names.filter(name => name !== disabled));
        assert.equal(page.document.documentElement.getAttribute('data-jfgl-effects'), 'low');
        controller.destroy();
        assert.equal(page.document.documentElement.getAttribute('data-jfgl-effects'), 'original');
        assert.deepEqual(page.root.children, [page.sections]);
    }
});
