import { button, buttonIcon, element } from './feature.mjs';

export function autoplayEligible(win, doc, flags) {
    return !flags.lowEffects && !doc.documentElement.classList.contains('layout-tv') &&
        !win.matchMedia('(prefers-reduced-motion: reduce)').matches && !win.navigator.connection?.saveData &&
        !['slow-2g', '2g'].includes(win.navigator.connection?.effectiveType);
}

export function trailer({ host, bridge, flags, signal, onCleanup }) {
    if (!host || !bridge.playbackAllowed()) return;
    const doc = host.ownerDocument;
    const win = doc.defaultView;
    let dispose = () => {};
    async function mount(title) {
        dispose();
        if (!title || signal.aborted) return;
        const trailers = await bridge.getLocalTrailers(title.itemId);
        if (signal.aborted || title.signal.aborted || !bridge.active() || !trailers.length) return;
        const controls = host.querySelector('.jfgl-feature-actions');
        if (!controls) return;
        const video = element(doc, 'video', 'jfgl-feature-video');
        video.muted = true;
        video.defaultMuted = true;
        video.playsInline = true;
        video.preload = 'none';
        video.disablePictureInPicture = true;
        video.setAttribute('aria-hidden', 'true');
        video.setAttribute('tabindex', '-1');
        const group = element(doc, 'div', 'jfgl-trailer-controls');
        const toggle = button(doc);
        const mute = button(doc);
        buttonIcon(toggle, 'preview', 'Play preview');
        buttonIcon(mute, 'muted', 'Unmute preview');
        mute.hidden = true;
        group.append(toggle, mute);
        controls.append(group);
        host.prepend(video);
        let running = false, visible = false, manualPause = false, started = false, failed = false, stopped = false;
        let delay, timeout, epoch = 0, index = 0, resumeAt = 0;
        const abort = new AbortController();
        const listen = (node, event, fn, capture = false) => node.addEventListener(event, fn, { signal: abort.signal, capture });
        const allowed = () => !stopped && !title.signal.aborted && bridge.playbackAllowed() && visible && !doc.hidden && !bridge.mediaBusy();
        function release() {
            epoch++;
            clearTimeout(delay); clearTimeout(timeout);
            video.pause(); video.removeAttribute('src'); video.load();
            video.muted = true;
            host.removeAttribute('data-jfgl-preview');
            running = false;
            buttonIcon(toggle, failed ? 'unavailable' : 'preview', failed ? 'Preview unavailable' : 'Play preview');
            buttonIcon(mute, 'muted', 'Unmute preview');
            mute.hidden = true;
        }
        function halt() { manualPause = true; release(); }
        function fail() {
            if (++index < trailers.length && allowed()) {
                release();
                resumeAt = 0;
                void start();
                return;
            }
            failed = true;
            release();
            toggle.disabled = true;
        }
        async function start() {
            clearTimeout(delay);
            if (!allowed() || failed) return;
            started = true;
            const ticket = ++epoch;
            running = true;
            buttonIcon(toggle, 'pause', 'Pause preview');
            timeout = win.setTimeout(() => { if (ticket === epoch) fail(); }, 10000);
            try {
                const url = await bridge.getTrailerStream(title.itemId, trailers[index].id);
                if (ticket !== epoch) return;
                if (!allowed()) { release(); return; }
                if (!url) { fail(); return; }
                video.muted = true;
                video.src = url;
                await video.play();
                if (ticket !== epoch) return;
                if (!allowed()) release();
            } catch (error) {
                if (ticket !== epoch) return;
                if (error?.name === 'NotAllowedError') halt();
                else fail();
            }
        }
        function schedule() {
            clearTimeout(delay);
            if (observer && allowed() && !started && !manualPause && !failed && autoplayEligible(win, doc, flags)) {
                delay = win.setTimeout(() => { if (autoplayEligible(win, doc, flags)) void start(); }, 1500);
            }
        }
        listen(video, 'playing', () => {
            if (!allowed() || !video.getAttribute('src')) { release(); return; }
            clearTimeout(timeout); host.setAttribute('data-jfgl-preview', 'playing'); mute.hidden = false;
        });
        listen(video, 'loadedmetadata', () => {
            if (resumeAt > 0 && resumeAt < video.duration) video.currentTime = resumeAt;
        });
        listen(video, 'ended', () => { resumeAt = 0; halt(); });
        listen(video, 'error', () => { if (video.getAttribute('src')) fail(); });
        listen(toggle, 'click', () => {
            if (running) { resumeAt = video.currentTime; halt(); }
            else { manualPause = false; void start(); }
        });
        listen(mute, 'click', () => {
            if (allowed() && !video.paused) { video.muted = !video.muted; buttonIcon(mute, video.muted ? 'muted' : 'sound', video.muted ? 'Unmute preview' : 'Mute preview'); }
        });
        // Stop before native actions (including any native shelf play) or competing media start.
        listen(doc, 'click', event => {
            const action = event.target?.closest?.('[data-action="play"], [data-action="resume"]');
            if (action) halt();
        }, true);
        const offPlayback = bridge.onMediaStart(halt);
        listen(doc, 'visibilitychange', () => { if (doc.hidden) release(); else schedule(); });
        const motion = win.matchMedia('(prefers-reduced-motion: reduce)');
        listen(motion, 'change', () => { if (motion.matches) halt(); else schedule(); });
        if (win.navigator.connection?.addEventListener) listen(win.navigator.connection, 'change', () => { if (!autoplayEligible(win, doc, flags)) halt(); });
        const observer = typeof win.IntersectionObserver === 'function' ? new win.IntersectionObserver(entries => {
            visible = entries.some(entry => entry.isIntersecting && entry.intersectionRatio >= 0.5);
            if (!visible) release(); else schedule();
        }, { threshold: 0.5 }) : null;
        observer?.observe(host);
        if (!observer) visible = true; // manual only when visibility cannot be observed
        dispose = () => {
            stopped = true; abort.abort(); observer?.disconnect(); offPlayback(); release();
            video.remove(); group.remove();
        };
        title.signal.addEventListener('abort', dispose, { once: true, signal: abort.signal });
    }
    const update = title => { void mount(title).catch(() => dispose()); };
    onCleanup(bridge.onTitleChange(update));
    onCleanup(() => dispose());
    update(bridge.getTitle());
}
