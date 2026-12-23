// Carousel of the newest permitted titles from the libraries the viewer picks. No remote provider or raw HTML.
import { readSafe, privateIds, isComingSoon, readCache, writeCache, SAFE_EVENT } from './prefs.mjs';
import { installGlass } from './glass.mjs';
export function element(doc, tag, className, text) {
    const node = doc.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
}
export function button(doc, text, primary = false) {
    const node = element(doc, 'button', 'jfgl-button' + (primary ? ' jfgl-primary' : ''), text);
    node.type = 'button';
    return node;
}
// Inline paths keep controls legible when the client uses a different icon font.
const iconPaths = {
    play: 'M7 4L20 12L7 20Z',
    pause: 'M6 4H10V20H6Z M14 4H18V20H14Z',
    details: 'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12Z M12 11V17 M12 7V7.5',
    preview: 'M3 5H21V19H3Z M10 9L15 12L10 15Z',
    muted: 'M3 9H7L12 5V19L7 15H3Z M16 10L21 15 M21 10L16 15',
    sound: 'M3 9H7L12 5V19L7 15H3Z M16 9Q19 12 16 15 M19 6Q25 12 19 18',
    close: 'M6 6L18 18 M18 6L6 18',
    unavailable: 'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12Z M5 5L19 19',
    prev: 'M15 5L8 12L15 19',
    next: 'M9 5L16 12L9 19',
    settings: 'M4 7H14 M18 7H20 M4 17H8 M12 17H20 M16 5V9 M10 15V19',
    eye: 'M2 12Q12 3 22 12Q12 21 2 12Z M12 9.5A2.5 2.5 0 1 1 12 14.5A2.5 2.5 0 1 1 12 9.5Z',
    eyeOff: 'M2 12Q12 3 22 12Q12 21 2 12Z M12 9.5A2.5 2.5 0 1 1 12 14.5A2.5 2.5 0 1 1 12 9.5Z M4 4L20 20'
};
export function buttonIcon(node, name, label) {
    const doc = node.ownerDocument;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = doc.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    const path = doc.createElementNS(ns, 'path');
    path.setAttribute('d', iconPaths[name]);
    path.setAttribute('fill', name === 'play' || name === 'pause' ? 'currentColor' : 'none');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '1.9');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
    svg.append(path);
    if (label) {
        node.classList.add('jfgl-icon-only');
        node.setAttribute('aria-label', label);
        node.title = label;
        node.replaceChildren(svg);
    } else {
        node.prepend(svg);
    }
}

// Reuse only the space Classic has already reserved for a fixed header.
export function fitHeader(host, signal) {
    const page = host.closest('#indexPage.homePage');
    const header = host.ownerDocument.querySelector('.skinHeader.skinHeader-withBackground:not(.osdHeader)');
    if (!page || !header) return;
    const win = host.ownerDocument.defaultView;
    function measure() {
        const padding = parseFloat(win.getComputedStyle(page).paddingTop) || 0;
        const overlap = win.getComputedStyle(header).position === 'fixed'
            ? Math.min(padding, header.offsetHeight) : 0;
        host.style.setProperty('--jfgl-header-space', overlap + 'px');
    }
    measure();
    win.addEventListener('resize', measure, { signal });
    if (win.ResizeObserver) {
        const observer = new win.ResizeObserver(measure);
        observer.observe(header);
        signal.addEventListener('abort', () => observer.disconnect(), { once: true });
    }
}
export function facts(item) {
    return [item.year, item.officialRating, item.communityRating != null ? `★ ${item.communityRating.toFixed(1)}` : null,
        item.type === 'Movie' && item.runTimeTicks > 0 ? `${Math.round(item.runTimeTicks / 600000000)} min` : null].filter(Boolean).join(' · ');
}
// Attach a muted preview to a <video>: the file itself when the browser can play it, otherwise the server's HLS encode.
// Returns a stop function that also ends any server-side encode.
// On some PCs the whole window freezes for about 300 ms when a video stops and something else then starts to move.
// So a preview being left plays on, silent and all but invisible, until the change around it has settled:
// stop(true) pauses it after SETTLE_MS and unloads it at LINGER_MS, when its element can go too.
const SETTLE_MS = 900;
export const LINGER_MS = 1200;
const DIRECT_WAIT_MS = 7000;
const PHONE_WAIT_MS = 2500;
// Share of the banner that must still show for it to keep playing on a phone.
export const PHONE_HANDOVER = .78;
const hlsOptions = stream => ({ maxBufferLength: 12, maxMaxBufferLength: 20, startLevel: 0, lowLatencyMode: false, testBandwidth: false, startFragPrefetch: true, startPosition: stream.startSeconds || -1 });
const isPhone = doc => doc.documentElement.classList.contains('layout-mobile');
export function playPreview(video, stream, { onPlaying, onFail } = {}) {
    let hls = null, done = false, encoded = false, directTimer;
    const win = video.ownerDocument.defaultView;
    const fail = () => { if (!done) { stop(); onFail?.(); } };
    const failTimer = win.setTimeout(fail, 30000);
    const direct = () => stream.direct && !encoded;
    const broken = () => { if (direct()) encode(); else fail(); };
    const playing = () => {
        if (done) return;
        // Sound but no picture: the container opened, the video codec did not.
        if (direct() && !video.videoWidth) { encode(); return; }
        win.clearTimeout(failTimer);
        win.clearTimeout(directTimer);
        onPlaying?.();
    };
    function stop(linger = false) {
        if (done) return;
        done = true;
        win.clearTimeout(failTimer);
        win.clearTimeout(directTimer);
        video.removeEventListener('playing', playing);
        video.removeEventListener('error', broken);
        const pause = () => { try { video.pause(); } catch { /* ignore */ } };
        const unload = () => {
            try { hls?.destroy(); } catch { /* ignore */ }
            try { video.removeAttribute('src'); video.load(); } catch { /* ignore */ }
            if (encoded) stream.stop();
        };
        if (linger) {
            video.muted = true;
            win.setTimeout(pause, SETTLE_MS);
            win.setTimeout(unload, LINGER_MS);
        } else {
            pause();
            unload();
        }
    }
    const start = () => video.play()?.catch(error => {
        if (done || error?.name === 'AbortError') return;
        if (error?.name === 'NotSupportedError') broken(); else fail();
    });
    function encode() {
        if (done || encoded) return;
        encoded = true;
        win.clearTimeout(directTimer);
        if (stream.direct) { try { video.removeAttribute('src'); video.load(); } catch { /* ignore */ } }
        if (stream.Hls?.isSupported?.()) {
            const primed = stream.primed;
            stream.primed = null;
            hls = primed ?? new stream.Hls(hlsOptions(stream));
            hls.on(stream.Hls.Events.ERROR, (_, data) => { if (data?.fatal) fail(); });
            if (primed) { start(); return; }
            hls.on(stream.Hls.Events.MANIFEST_PARSED, start);
            hls.loadSource(stream.url);
            hls.attachMedia(video);
        } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
            if (stream.startSeconds) video.addEventListener('loadedmetadata', () => { try { video.currentTime = stream.startSeconds; } catch { /* ignore */ } }, { once: true });
            video.src = stream.url;
            start();
        } else {
            fail();
        }
    }
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.addEventListener('playing', playing);
    video.addEventListener('error', broken);
    if (stream.direct && !video.error) {
        directTimer = win.setTimeout(encode, isPhone(video.ownerDocument) ? PHONE_WAIT_MS : DIRECT_WAIT_MS);
        if (!video.getAttribute('src')) video.src = stream.direct;
        start();
    } else {
        encode();
    }
    return stop;
}

const ROTATE_MS = 8000;
const VIDEO_SLIDE_MS = 20000;
const VIDEO_DELAY_MS = 150;
// Skipping through titles: wait until the viewer stops on one before opening its video.
const BROWSING_MS = 1500;
const BROWSING_WAIT_MS = 650;
const storageKey = bridge => `jfgl-carousel-excluded:${bridge.account.serverId}:${bridge.account.id}`;
function readExcluded(win, bridge) {
    try {
        const value = JSON.parse(win.localStorage.getItem(storageKey(bridge)) ?? '[]');
        return new Set(Array.isArray(value) ? value.filter(id => typeof id === 'string') : []);
    } catch { return new Set(); }
}
function writeExcluded(win, bridge, ids) {
    try { win.localStorage.setItem(storageKey(bridge), JSON.stringify([...ids])); } catch { /* Private mode: keep for this visit. */ }
}

export async function feature({ host, bridge, flags, signal, onCleanup }) {
    const doc = host.ownerDocument;
    const win = doc.defaultView;
    const { serverId, id: userId } = bridge.account;
    // Reserve the banner's space at once so Home does not jump when it arrives.
    host.hidden = false;
    host.classList.add('jfgl-carousel-loading');
    const cached = readCache('banner', serverId, userId);
    const cachedLibraries = Array.isArray(cached?.libraries) ? cached.libraries.filter(lib => lib && typeof lib.id === 'string') : [];
    // Start the newest-items request in parallel with the library list, using the last known libraries.
    const earlyIds = cached ? visibleIds(cachedLibraries, readExcluded(win, bridge), readSafe(serverId, userId)) : null;
    // Repaint last visit's titles only if they came from exactly the libraries allowed now: the choice, or the hide switch, may have changed since.
    const early = sameIds(cached?.ids, earlyIds) ? bridge.adoptCached(cached.items) : [];
    const earlyFetch = earlyIds?.length ? bridge.getCarouselItems(earlyIds, { limit: 10 }) : null;
    const foundPromise = bridge.getLibraries();
    let found = cachedLibraries;
    if (!found.length) found = await foundPromise;
    if (!bridge.active() || signal.aborted) return;
    if (!found.length) { host.hidden = true; host.classList.remove('jfgl-carousel-loading'); return; }
    const life = new AbortController();
    signal.addEventListener('abort', () => life.abort(), { once: true });
    const listen = (node, type, fn, opts = {}) => node.addEventListener(type, fn, { ...opts, signal: life.signal });
    const motion = win.matchMedia('(prefers-reduced-motion: reduce)');
    let libraries = found.filter(lib => !isComingSoon(lib));
    let excluded = readExcluded(win, bridge);
    let safe = readSafe(serverId, userId);
    let slides = [];
    let index = 0;
    let timer;
    let userPaused = motion.matches;
    let picker = null;
    let loadTicket = 0;
    let swipe = null, sliding = false;
    let stopVideo = null, videoTimer, videoWork = null, videoPlaying = false, videoLoading = false, video = null, visible = true;
    const autoplayOk = () => !flags?.lowEffects && !motion.matches && !doc.hidden && visible && !picker &&
        !doc.documentElement.classList.contains('layout-tv') && !win.navigator.connection?.saveData &&
        !['slow-2g', '2g'].includes(win.navigator.connection?.effectiveType) && !bridge.mediaBusy?.();

    const controls = element(doc, 'div', 'jfgl-carousel-controls');
    const prev = button(doc); buttonIcon(prev, 'prev', 'Previous title');
    const next = button(doc); buttonIcon(next, 'next', 'Next title');
    const dots = element(doc, 'div', 'jfgl-carousel-dots');
    dots.setAttribute('role', 'group');
    dots.setAttribute('aria-label', 'Choose title');
    const pause = button(doc);
    const sound = button(doc); buttonIcon(sound, 'muted', 'Unmute preview'); sound.disabled = true;
    // It greys out rather than disappearing: the bar must keep its width, because its glass is built for that size.
    sound.classList.add('jfgl-carousel-sound');
    const settings = button(doc); buttonIcon(settings, 'settings', 'Choose banner libraries');
    settings.classList.add('jfgl-carousel-settings');
    controls.append(prev, dots, next, pause, sound, settings);
    const live = element(doc, 'p', 'jfgl-visually-hidden');
    live.setAttribute('aria-live', 'polite');

    function syncPause() {
        buttonIcon(pause, userPaused ? 'play' : 'pause', userPaused ? 'Start rotating titles' : 'Stop rotating titles');
        pause.setAttribute('aria-pressed', String(userPaused));
    }
    syncPause();

    const held = () => userPaused || picker || doc.hidden || slides.length < 2 || motion.matches ||
        videoLoading || swipe?.locked || sliding || host.matches?.(':hover') || host.contains?.(doc.activeElement);
    function schedule() {
        win.clearTimeout?.(timer);
        if (life.signal.aborted || slides.length < 2) return;
        timer = win.setTimeout(() => { if (held()) schedule(); else go(index + 1, false); }, held() ? 1000 : (videoPlaying ? VIDEO_SLIDE_MS : ROTATE_MS));
    }

    let warm = null;
    // Resolve a slide's stream early; a file the browser can play also starts buffering at its preview point.
    function prepare(item, ahead = false) {
        const work = new AbortController();
        const entry = { id: item.id, work, node: null };
        entry.ready = bridge.getPreviewStream(item.id, work.signal).then(found => {
            if (!found || work.signal.aborted) return null;
            const stream = { ...found };
            const node = element(doc, 'video', 'jfgl-feature-video');
            node.setAttribute('aria-hidden', 'true');
            node.setAttribute('tabindex', '-1');
            node.disablePictureInPicture = true;
            node.muted = true;
            node.playsInline = true;
            if (stream.direct) { node.preload = 'auto'; node.src = stream.direct; }
            else if (ahead && stream.Hls?.isSupported?.()) {
                // Encoded preview: have the server start on the next slide while this one plays.
                stream.primed = new stream.Hls(hlsOptions(stream));
                stream.primed.loadSource(stream.url);
                stream.primed.attachMedia(node);
            }
            entry.stream = stream;
            entry.node = node;
            return { stream, node };
        }, () => null);
        entry.discard = () => {
            work.abort();
            if (entry.stream?.primed) { try { entry.stream.primed.destroy(); } catch { /* ignore */ } entry.stream.primed = null; entry.stream.stop(); }
            if (entry.node) { try { entry.node.removeAttribute('src'); entry.node.load(); } catch { /* ignore */ } }
        };
        return entry;
    }
    function coolDown() { warm?.discard(); warm = null; }
    function warmNext() {
        if (slides.length < 2 || !autoplayOk() || life.signal.aborted) return;
        const item = slides[(index + 1) % slides.length];
        if (warm?.id === item.id) return;
        coolDown();
        warm = prepare(item, true);
    }

    function endVideo(now = false) {
        win.clearTimeout?.(videoTimer);
        if (stopVideo && !now) {
            // One at a time: skipping through titles must not pile up players.
            host.querySelector?.('.jfgl-retiring')?.remove();
            const old = video;
            videoWork?.work.abort();
            stopVideo(true);
            old?.classList.add('jfgl-retiring');
            win.setTimeout(() => old?.remove(), LINGER_MS);
        } else {
            videoWork?.discard();
            stopVideo?.();
            video?.remove();
        }
        videoWork = null;
        stopVideo = null;
        video = null;
        videoPlaying = false;
        videoLoading = false;
        sound.disabled = true;
        host.removeAttribute('data-jfgl-preview');
    }
    let lastQueued = -Infinity;
    function queueVideo(item) {
        endVideo();
        const now = Date.now();
        const browsing = now - lastQueued < BROWSING_MS;
        lastQueued = now;
        if (!bridge.playbackAllowed?.() || !bridge.getPreviewStream) return;
        if (warm && (warm.id !== item.id || warm.node?.error)) coolDown();
        if (!autoplayOk()) { coolDown(); return; }
        if (browsing && !warm) {
            videoTimer = win.setTimeout(() => { if (slides[index] === item && !life.signal.aborted && autoplayOk()) openVideo(item); }, BROWSING_WAIT_MS);
            return;
        }
        openVideo(item);
    }
    function openVideo(item) {
        const entry = videoWork = warm ?? prepare(item);
        warm = null;
        videoTimer = win.setTimeout(async () => {
            if (!autoplayOk() || slides[index] !== item || videoWork !== entry) return;
            videoLoading = true;
            const made = await entry.ready;
            if (videoWork !== entry || life.signal.aborted) return;
            if (slides[index] !== item) { videoLoading = false; schedule(); return; }
            if (!made) { videoLoading = false; schedule(); return; }
            const { stream, node } = made;
            const art = host.querySelector?.('.jfgl-feature-art');
            if (art) art.after(node); else host.prepend(node);
            video = node;
            let nextTimer;
            stopVideo = playPreview(node, stream, {
                onPlaying: () => {
                    if (video !== node) return;
                    if (!videoPlaying) {
                        videoPlaying = true;
                        videoLoading = false;
                        host.setAttribute('data-jfgl-preview', 'playing');
                        schedule();
                        win.clearTimeout(nextTimer);
                        nextTimer = win.setTimeout(() => { if (video === node) warmNext(); }, isPhone(doc) ? 500 : 2500);
                    }
                    sound.disabled = false;
                    buttonIcon(sound, node.muted ? 'muted' : 'sound', node.muted ? 'Unmute preview' : 'Mute preview');
                },
                onFail: () => { if (video === node) { node.remove(); video = null; stopVideo = null; videoPlaying = false; videoLoading = false; host.removeAttribute('data-jfgl-preview'); sound.disabled = true; schedule(); } }
            });
            node.addEventListener('ended', () => { if (video !== node) return; if (userPaused || picker || swipe?.locked || sliding) endVideo(); else go(index + 1, false); }, { signal: life.signal });
        }, VIDEO_DELAY_MS);
    }
    function showEmpty(message) {
        endVideo();
        bridge.selectTitle(null);
        host.classList.add('jfgl-carousel-empty');
        host.replaceChildren(element(doc, 'div', 'jfgl-feature-content'));
        const content = host.firstChild;
        content.append(element(doc, 'p', 'jfgl-feature-facts', message), settings);
        host.hidden = false;
        host.setAttribute('role', 'region');
        host.setAttribute('aria-label', 'Latest titles');
    }

    function render(i, announce) {
        if (life.signal.aborted || !bridge.active()) return;
        if (!slides.length) { showEmpty(libraries.length ? 'Nothing new in the selected libraries.' : 'No libraries available.'); return; }
        endVideo();
        const slid = host.classList.contains('jfgl-slid');
        if (slid) win.setTimeout(() => host.classList.remove('jfgl-slid'), 900);
        index = (i + slides.length) % slides.length;
        const item = slides[index];
        host.classList.remove('jfgl-carousel-empty', 'jfgl-no-art');
        const art = bridge.getArtwork(item.id, { maxWidth: 1920 }) ?? bridge.getArtwork(item.id, { type: 'Primary', maxWidth: 1000 });
        const image = element(doc, 'img', 'jfgl-feature-art');
        image.alt = '';
        image.decoding = 'async';
        image.referrerPolicy = 'no-referrer';
        image.dataset.artType = art?.type ?? 'none';
        image.addEventListener('error', () => {
            if (life.signal.aborted || slides[index] !== item) return;
            const poster = image.dataset.artType === 'Backdrop' && bridge.getArtwork(item.id, { type: 'Primary', maxWidth: 1000 });
            if (poster) { image.dataset.artType = poster.type; image.src = poster.url; return; }
            if (slides.length > 1) {
                // Missing artwork on disk: drop the slide rather than show a black banner.
                slides.splice(index, 1);
                render(index, false);
                return;
            }
            image.remove();
            host.classList.add('jfgl-no-art');
        }, { signal: life.signal });
        if (art) image.src = art.url;
        const fade = element(doc, 'div', 'jfgl-feature-fade');
        fade.setAttribute('aria-hidden', 'true');
        const content = element(doc, 'div', 'jfgl-feature-content');
        const title = element(doc, 'h2', 'jfgl-feature-title', item.name || 'Title');
        const logo = bridge.getArtwork(item.id, { type: 'Logo', maxWidth: 640 });
        if (logo) {
            const img = element(doc, 'img', 'jfgl-feature-logo');
            img.alt = title.textContent;
            img.referrerPolicy = 'no-referrer';
            img.addEventListener('load', () => { if (title.isConnected) title.replaceChildren(img); }, { once: true });
            img.src = logo.url;
        }
        content.append(title);
        const metadata = facts(item);
        if (metadata) content.append(element(doc, 'p', 'jfgl-feature-facts', metadata));
        if (item.overview) content.append(element(doc, 'p', 'jfgl-feature-overview', item.overview));
        const actions = element(doc, 'div', 'jfgl-feature-actions');
        const resume = item.positionTicks > 0;
        const play = button(doc, resume ? 'Resume' : 'Play', true);
        const details = button(doc, 'Details');
        buttonIcon(play, 'play');
        buttonIcon(details, 'details');
        if (bridge.bindAction(play, item.id, resume ? 'resume' : 'play')) actions.append(play);
        if (bridge.bindAction(details, item.id, 'details')) actions.append(details);
        content.append(actions);
        dots.replaceChildren(...slides.map((slide, n) => {
            const dot = button(doc);
            dot.classList.add('jfgl-carousel-dot');
            dot.setAttribute('aria-label', `${slide.name || 'Title'} (${n + 1} of ${slides.length})`);
            if (n === index) dot.setAttribute('aria-current', 'true');
            dot.addEventListener('click', () => go(n, true), { signal: life.signal });
            return dot;
        }));
        prev.hidden = next.hidden = dots.hidden = pause.hidden = slides.length < 2;
        const focusInside = controls.contains?.(doc.activeElement) ? doc.activeElement : null;
        controls.append(settings);
        // Leave a retiring video where it is; moving it counts as taking it away.
        const parts = [image, fade, content, controls, live];
        for (const child of Array.from(host.children)) {
            if (!parts.includes(child) && !child.classList?.contains('jfgl-retiring')) child.remove();
        }
        host.append(...parts);
        if (focusInside?.isConnected) focusInside.focus?.({ preventScroll: true });
        if (announce) live.textContent = `${item.name || 'Title'}, ${index + 1} of ${slides.length}`;
        host.setAttribute('role', 'region');
        host.setAttribute('aria-roledescription', 'carousel');
        host.setAttribute('aria-label', 'Latest titles');
        host.hidden = false;
        bridge.selectTitle(item.id);
        schedule();
        queueVideo(item);
    }
    function go(i, announce) { if (slides.length) render(i, announce); }

    function remember(ids) {
        writeCache('banner', serverId, userId, {
            libraries: libraries.map(lib => ({ id: lib.id, name: lib.name, type: lib.type })),
            items: bridge.exportCached(slides.map(slide => slide.id)), ids
        });
    }
    async function load(pending, keep = false) {
        const ticket = ++loadTicket;
        const ids = visibleIds(libraries, excluded, safe);
        const items = !ids.length ? [] : await (pending ?? bridge.getCarouselItems(ids, { limit: 10 }));
        if (ticket !== loadTicket || life.signal.aborted || !bridge.active()) return;
        // No answer is not the same as nothing new: leave the painted banner, and its saved copy, alone.
        if (!items) {
            host.classList.remove('jfgl-carousel-loading');
            if (keep && slides.length) return;
            slides = [];
            showEmpty('Could not load the latest titles.');
            return;
        }
        host.classList.remove('jfgl-carousel-loading');
        if (!ids.length) { slides = []; showEmpty(safe.on && privateIds(libraries, safe).size ? 'Private libraries are hidden. Choose other banner libraries with the gear button.' : 'No libraries selected for the banner.'); remember(ids); return; }
        const same = slides.length && items.length === slides.length && items.every((item, n) => item.id === slides[n].id && item.positionTicks === slides[n].positionTicks);
        // The slide on screen, and the preview it is loading, belong to the current list.
        if (same && host.querySelector('.jfgl-feature-art')) { remember(ids); return; }
        slides = items.slice();
        remember(ids);
        render(0, false);
    }

    function closePicker(restore = true) {
        if (!picker) return;
        picker.remove();
        picker = null;
        if (restore && settings.isConnected) settings.focus({ preventScroll: true });
        schedule();
    }
    function openPicker() {
        if (picker) return;
        const backdrop = element(doc, 'div', 'jfgl-picker-backdrop');
        const dialog = element(doc, 'div', 'jfgl-picker');
        dialog.setAttribute('role', 'dialog');
        dialog.setAttribute('aria-modal', 'true');
        dialog.setAttribute('aria-labelledby', 'jfgl-picker-title');
        const heading = element(doc, 'h2', 'jfgl-picker-title', 'Banner libraries');
        heading.id = 'jfgl-picker-title';
        const hint = element(doc, 'p', 'jfgl-picker-hint', 'The banner rotates through the newest titles from the libraries you tick. Saved in this browser for your account.');
        const list = element(doc, 'div', 'jfgl-picker-list');
        const hiddenNow = safe.on ? privateIds(libraries, safe) : new Set();
        const boxes = libraries.filter(lib => !hiddenNow.has(lib.id)).map(lib => {
            const label = element(doc, 'label', 'jfgl-picker-item');
            const box = doc.createElement('input');
            box.type = 'checkbox';
            box.checked = !excluded.has(lib.id);
            box.value = lib.id;
            label.append(box, element(doc, 'span', null, lib.name));
            list.append(label);
            return box;
        });
        if (!boxes.length) list.append(element(doc, 'p', 'jfgl-picker-hint', 'No video libraries found for this account.'));
        const row = element(doc, 'div', 'jfgl-picker-actions');
        const cancel = button(doc, 'Cancel');
        const save = button(doc, 'Save', true);
        row.append(cancel, save);
        dialog.append(heading, hint, list, row);
        backdrop.append(dialog);
        doc.body.append(backdrop);
        picker = backdrop;
        win.clearTimeout?.(timer);
        endVideo();
        const focusables = () => [...dialog.querySelectorAll('input,button')].filter(n => !n.disabled);
        dialog.addEventListener('keydown', event => {
            if (event.key === 'Escape' || event.key === 'BrowserBack') { event.preventDefault(); event.stopPropagation(); closePicker(); return; }
            if (event.key === 'Tab') {
                const all = focusables();
                const first = all[0], last = all.at(-1);
                if (event.shiftKey && doc.activeElement === first) { event.preventDefault(); last.focus(); }
                else if (!event.shiftKey && doc.activeElement === last) { event.preventDefault(); first.focus(); }
            }
            event.stopPropagation();
        });
        backdrop.addEventListener('pointerdown', event => { if (event.target === backdrop) closePicker(); });
        cancel.addEventListener('click', () => closePicker());
        save.addEventListener('click', () => {
            excluded = new Set([...[...excluded].filter(id => hiddenNow.has(id)), ...boxes.filter(box => !box.checked).map(box => box.value)]);
            writeExcluded(win, bridge, excluded);
            void load();
            closePicker();
        });
        (boxes[0] ?? save).focus({ preventScroll: true });
    }

    listen(prev, 'click', () => go(index - 1, true));
    listen(next, 'click', () => go(index + 1, true));
    listen(pause, 'click', () => { userPaused = !userPaused; syncPause(); schedule(); });
    listen(settings, 'click', openPicker);
    listen(win, SAFE_EVENT, () => { safe = readSafe(serverId, userId); excluded = readExcluded(win, bridge); void load(); });
    listen(sound, 'click', () => {
        if (!video) return;
        video.muted = !video.muted;
        buttonIcon(sound, video.muted ? 'muted' : 'sound', video.muted ? 'Unmute preview' : 'Mute preview');
    });
    listen(doc, 'visibilitychange', () => { if (doc.hidden) { endVideo(); coolDown(); } else if (slides[index]) queueVideo(slides[index]); });
    listen(doc, 'click', event => { if (event.target?.closest?.('[data-action="play"], [data-action="resume"]')) { endVideo(); coolDown(); } }, { capture: true });
    const offMedia = bridge.onMediaStart?.(() => { endVideo(); coolDown(); }) ?? (() => {});
    // Desktop: play while half the banner shows. Phones: hand over to the rows after a short scroll.
    const share = isPhone(doc) ? PHONE_HANDOVER : 0.5;
    const seen = typeof win.IntersectionObserver === 'function' ? new win.IntersectionObserver(entries => {
        const last = entries.at(-1);
        const now = last.isIntersecting && last.intersectionRatio >= share;
        if (now === visible) return;
        visible = now;
        if (!visible) { endVideo(); coolDown(); } else if (slides[index]) queueVideo(slides[index]);
    }, { threshold: share }) : null;
    seen?.observe(host);
    listen(host, 'keydown', event => {
        if (!controls.contains(event.target) || slides.length < 2) return;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            event.stopPropagation();
            const rtl = win.getComputedStyle(host).direction === 'rtl';
            go(index + ((event.key === 'ArrowRight') !== rtl ? 1 : -1), true);
        }
    });
    // Touch: the banner follows the finger and the neighbouring title slides in beside it.
    let swallowClick = false;
    const layers = () => [...host.querySelectorAll('.jfgl-feature-art, .jfgl-feature-video:not(.jfgl-retiring), .jfgl-feature-content')];
    function shift(dx, animate) {
        for (const layer of [...layers(), swipe?.peek].filter(Boolean)) {
            layer.style.transition = animate ? 'transform .26s cubic-bezier(.2, .8, .2, 1)' : 'none';
            layer.style.transform = `translate3d(${dx}px, 0, 0)`;
        }
    }
    function peekAt(side) {
        if (swipe.side === side) return;
        swipe.peek?.remove();
        swipe.side = side;
        const item = slides[(index + side + slides.length) % slides.length];
        const art = bridge.getArtwork(item.id, { maxWidth: 1920 }) ?? bridge.getArtwork(item.id, { type: 'Primary', maxWidth: 1000 });
        const peek = element(doc, 'div', 'jfgl-feature-peek');
        peek.setAttribute('aria-hidden', 'true');
        peek.style.left = side * 100 + '%';
        if (art) {
            const image = element(doc, 'img', 'jfgl-feature-art');
            image.alt = '';
            image.referrerPolicy = 'no-referrer';
            image.dataset.artType = art.type;
            image.src = art.url;
            peek.append(image);
        }
        peek.append(element(doc, 'div', 'jfgl-feature-fade'));
        host.append(peek);
        swipe.peek = peek;
    }
    function clearSwipe() {
        swipe?.peek?.remove();
        swipe = null;
        sliding = false;
        host.classList.remove('jfgl-swiping');
        for (const layer of layers()) { layer.style.transition = ''; layer.style.transform = ''; }
    }
    function release(event, cancelled) {
        if (!swipe || sliding || event.pointerId !== swipe.id) return;
        if (!swipe.locked) { swipe = null; return; }
        const dx = event.clientX - swipe.x;
        const speed = (swipe.lastX - swipe.fromX) / Math.max(1, swipe.lastT - swipe.fromT);
        const flick = Math.abs(speed) > .35 && Math.sign(speed) === Math.sign(dx);
        const turn = !cancelled && (flick || Math.abs(dx) > host.clientWidth * .25);
        const step = dx < 0 ? 1 : -1;
        swallowClick = true;
        win.setTimeout(() => { swallowClick = false; }, 350);
        const land = () => {
            if (life.signal.aborted) return;
            clearSwipe();
            if (turn) {
                // The picture has already slid in, so do not fade it in a second time.
                host.classList.add('jfgl-slid');
                go(index + step, true);
            } else {
                schedule();
            }
        };
        if (win.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { land(); return; }
        sliding = true;
        shift(turn ? -step * host.clientWidth : 0, true);
        win.setTimeout(land, 265);
    }
    listen(host, 'pointerdown', event => {
        if (event.pointerType === 'mouse' || !event.isPrimary || sliding || slides.length < 2 || event.target.closest?.('.jfgl-carousel-controls button')) return;
        swipe = { id: event.pointerId, x: event.clientX, y: event.clientY, locked: false, side: 0, peek: null, fromX: event.clientX, fromT: event.timeStamp, lastX: event.clientX, lastT: event.timeStamp };
    });
    listen(host, 'pointermove', event => {
        if (!swipe || sliding || event.pointerId !== swipe.id) return;
        const dx = event.clientX - swipe.x, dy = event.clientY - swipe.y;
        if (!swipe.locked) {
            if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { swipe = null; return; }
            if (Math.abs(dx) < 8 || Math.abs(dx) <= Math.abs(dy)) return;
            swipe.locked = true;
            host.classList.add('jfgl-swiping');
            win.clearTimeout?.(timer);
            try { host.setPointerCapture(event.pointerId); } catch { /* Synthetic pointer. */ }
        }
        // Speed over the last stretch only, so a slow drag that ends in a flick still counts as one.
        if (event.timeStamp - swipe.fromT > 90) { swipe.fromX = swipe.lastX; swipe.fromT = swipe.lastT; }
        swipe.lastX = event.clientX;
        swipe.lastT = event.timeStamp;
        peekAt(dx < 0 ? 1 : -1);
        shift(dx, false);
    });
    listen(host, 'pointerup', event => release(event, false));
    listen(host, 'pointercancel', event => release(event, true));
    listen(host, 'click', event => {
        if (!swallowClick) return;
        swallowClick = false;
        event.preventDefault();
        event.stopPropagation();
    }, { capture: true });
    // Jellyfin turns sideways swipes on Home into a tab change; the banner keeps its own.
    for (const type of ['touchstart', 'touchmove', 'touchend']) listen(host, type, event => event.stopPropagation(), { passive: true });
    for (const type of ['pointerenter', 'pointerleave', 'focusin', 'focusout']) listen(host, type, schedule);
    listen(doc, 'visibilitychange', schedule);
    listen(motion, 'change', () => { if (motion.matches) { userPaused = true; syncPause(); } schedule(); });
    const attrs = win.MutationObserver ? new win.MutationObserver(schedule) : null;
    attrs?.observe(host, { attributes: true, attributeFilter: ['data-jfgl-preview'] });

    onCleanup?.(() => { life.abort(); attrs?.disconnect(); seen?.disconnect(); offMedia(); endVideo(true); coolDown(); unglass(); win.clearTimeout?.(timer); closePicker(false); });

    const unglass = installGlass(controls, { blur: 5, scale: 34, band: 18, frost: 'controls' });
    fitHeader(host, signal);
    // Paint the last banner straight away, then refresh it from the server.
    if (early.length && visibleIds(libraries, excluded, safe).length) {
        slides = early;
        host.classList.remove('jfgl-carousel-loading');
        render(0, false);
    }
    const fresh = await foundPromise;
    if (life.signal.aborted || !bridge.active()) return;
    if (fresh.length) {
        const next = fresh.filter(lib => !isComingSoon(lib));
        const changed = next.length !== libraries.length || next.some((lib, n) => lib.id !== libraries[n]?.id);
        libraries = next;
        const ids = visibleIds(libraries, excluded, safe);
        const reuse = !changed && earlyFetch && sameIds(ids, earlyIds);
        await load(reuse ? earlyFetch : undefined, slides.length > 0 && sameIds(ids, earlyIds));
    } else {
        await load(earlyFetch ?? undefined, true);
    }
}

function sameIds(a, b) {
    return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every(id => b.includes(id));
}
function visibleIds(libraries, excluded, safe) {
    const locked = safe.on ? privateIds(libraries, safe) : new Set();
    return libraries.filter(lib => !excluded.has(lib.id) && !locked.has(lib.id) && !isComingSoon(lib)).map(lib => lib.id);
}
