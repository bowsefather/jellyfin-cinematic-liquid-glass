import { enabled, flags } from './config.mjs';
import { createOptics } from './glass.mjs';
import { installRibbon } from './ribbon.js';
import { installTabbar } from './tabbar.js';

const installed = new WeakSet();
const active = '.emby-tab-button-active';
const clamp = (x, min, max) => Math.max(min, Math.min(max, x));

export function installNavigation(header) {
    if (!enabled || !header) return;
    try { if (flags.ribbon !== false) installRibbon(header); } catch { /* Keep the native header. */ }
    if (!flags.navigation || installed.has(header)) return;
    installed.add(header);
    // The page's own tabs and the library ribbon each get a draggable glass pill.
    attachLens(header, {
        dock: true,
        tab: () => header.querySelector('.headerTabs ' + active),
        track: tab => tab.closest('.emby-tabs-slider'),
        clip: () => header.querySelector('.headerTabs'),
        targets: '.emby-tab-button:not(:disabled):not([aria-disabled=true])'
    });
    attachLens(header, {
        tab: () => header.querySelector('.jfgl-ribbon-link[aria-current="page"]'),
        track: tab => tab.closest('.jfgl-ribbon'),
        clip: () => header.querySelector('.jfgl-ribbon'),
        targets: '.jfgl-ribbon-link'
    });
    try { if (flags.ribbon !== false) installTabbar(header, attachLens); } catch { /* The header still navigates. */ }
}

function attachLens(header, spec) {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const flat = matchMedia('(forced-colors: active), (prefers-reduced-transparency: reduce)');
    const lens = document.createElement('span');
    lens.className = 'jfgl-lens';
    lens.setAttribute('aria-hidden', 'true');
    let optics;
    let drag, swallow = false, slider, frame, pending;
    let origin = 0;
    // Where the pill is drawn (left edge and length), and where it belongs.
    let x = 0, w = 0, goal = 0, width = 0;
    // The settling animation in flight, the place it is heading for, and the drag's smoothed stretch.
    let run = null, glow = null, aim = null, stretch = 0;
    // Position and stretch are one transform, so the pill never causes a layout.
    const shape = (left, length) => {
        const wide = length / Math.max(1, width);
        return `translate3d(${left.toFixed(2)}px,0,0) scale(${wide.toFixed(4)},${(1 - clamp((wide - 1) * .12, -.03, .05)).toFixed(4)})`;
    };
    // The light source stays put, so the caustic slides inside the glass as the pill travels.
    const lean = (left, ahead = 0) => {
        const place = (origin + left + width / 2) / Math.max(1, window.innerWidth) - .5;
        return `translate3d(${clamp(place * 9 + ahead * .06, -7, 7).toFixed(2)}px,0,0)`;
    };
    const lightLean = (left, ahead) => { if (optics?.light) optics.light.style.transform = lean(left, ahead); };
    const paint = () => { lens.style.transform = shape(x, w); };
    function halt() {
        if (!run) return;
        const now = new DOMMatrix(getComputedStyle(lens).transform);
        x = now.e;
        w = now.a * width;
        run.cancel();
        glow?.cancel();
        run = glow = null;
        lens.removeAttribute('data-moving');
        paint();
    }
    // Two springs, one per end: the leading end sets off first and the trailing end is drawn after it.
    function settle(fromX, fromW) {
        const right = goal + width;
        const forward = goal + width / 2 >= fromX + fromW / 2;
        const ends = [{ at: fromX, to: goal, v: 0 }, { at: fromX + fromW, to: right, v: 0 }];
        const [lead, trail] = forward ? [ends[1], ends[0]] : [ends[0], ends[1]];
        const longest = Math.max(fromW, width) * 1.45, shortest = width * .92;
        const frames = [shape(fromX, fromW)], light = [lean(fromX, goal - fromX)];
        const dt = 1 / 240;
        for (let step = 1; step <= 216; step++) {
            for (const [end, k, c] of [[lead, 250, 27], [trail, 150, 24]]) {
                end.v += ((end.to - end.at) * k - end.v * c) * dt;
                end.at += end.v * dt;
            }
            const sign = forward ? 1 : -1;
            const length = (lead.at - trail.at) * sign;
            if (length > longest) trail.at = lead.at - longest * sign;
            if (length < shortest) trail.at = lead.at - shortest * sign;
            if (step % 4) continue;
            frames.push(shape(ends[0].at, ends[1].at - ends[0].at));
            light.push(lean(ends[0].at, goal - ends[0].at));
            if (Math.abs(ends[0].at - goal) + Math.abs(ends[1].at - right) + Math.abs(lead.v) * .02 + Math.abs(trail.v) * .02 < .4) break;
        }
        frames.push(shape(goal, width));
        light.push(lean(goal));
        x = goal;
        w = width;
        paint();
        lightLean(goal);
        // In flight the glass lifts and passes over the labels, so it bends and magnifies them.
        lens.setAttribute('data-moving', '');
        const timing = { duration: (frames.length - 1) * 1000 / 60, easing: 'linear' };
        const own = run = lens.animate(frames.map(transform => ({ transform })), timing);
        glow = optics?.light?.animate(light.map(transform => ({ transform })), timing) ?? null;
        own.onfinish = () => {
            if (run !== own) return;
            run = glow = null;
            lens.removeAttribute('data-moving');
        };
    }
    // While held, ease towards the finger instead of jumping with every touch report.
    function follow() {
        frame = 0;
        if (!drag?.moved) return;
        const most = Math.max(drag.bounds.width, slider.scrollWidth);
        const middle = clamp(drag.center, width / 2, most - width / 2);
        const before = x + w / 2;
        const now = before + (middle - before) * (reduce.matches ? 1 : .42);
        const pull = reduce.matches || flags.lowEffects ? 0 : clamp(Math.abs(now - before) * 1.6, 0, width * .32);
        stretch += (pull - stretch) * .22;
        w = width + stretch;
        x = clamp(now - w / 2, 0, most - w);
        paint();
        lightLean(x, middle - before);
        frame = requestAnimationFrame(follow);
    }
    function cancel() {
        const held = drag;
        drag = null;
        cancelAnimationFrame(frame);
        frame = 0;
        lens.removeAttribute('data-held');
        if (held?.moved) {
            swallow = true;
            if (header.hasPointerCapture(held.id)) header.releasePointerCapture(held.id);
        }
        queue();
    }
    function sync() {
        pending = 0;
        const root = document.documentElement;
        const tab = spec.tab();
        const track = tab && spec.track(tab);
        const tv = root.classList.contains('layout-tv');
        const dock = getComputedStyle(header).getPropertyValue('--jfgl-docked').trim() === '1';
        if (spec.dock) {
            root.style.setProperty('--jfgl-dock-height', (dock ? header.offsetHeight : 0) + 'px');
            root.style.setProperty('--jfgl-top-height', (dock ? 0 : header.offsetHeight) + 'px');
        }
        if (!track || !tab.offsetWidth || tv || !(spec.ready ? spec.ready() : header.classList.contains('skinHeader-withBackground'))) {
            if (drag) cancel();
            lens.remove();
            slider = null;
            return;
        }
        if (drag && drag.tab !== tab) cancel();
        if (drag) return;
        const fresh = slider !== track || !lens.isConnected;
        slider = track;
        if (fresh) slider.append(lens);
        const rect = tab.getBoundingClientRect();
        const base = slider.getBoundingClientRect();
        const nextGoal = rect.left - base.left + track.scrollLeft;
        origin = base.left - track.scrollLeft;
        lens.style.top = (rect.top - base.top) + 'px';
        lens.style.height = rect.height + 'px';
        const place = nextGoal.toFixed(1) + '/' + rect.width.toFixed(1) + '/' + rect.height.toFixed(1);
        if (!fresh && place === aim) {
            // Already there or on its way; after a drag that ends on the same tab, ease back.
            if (run || (Math.abs(x - goal) < .5 && Math.abs(w - width) < .5)) return;
        }
        halt();
        const fromX = x, fromW = w;
        aim = place;
        goal = nextGoal;
        width = rect.width;
        lens.style.width = width + 'px';
        try {
            optics ??= createOptics(lens, { scale: 17, band: 17, saturate: 1.35, keep: 14 });
            optics.update(width, rect.height);
            optics.warm(Array.from(track.querySelectorAll(spec.targets), node => [node.offsetWidth && node.getBoundingClientRect().width, rect.height]));
        } catch {
            lens.style.backdropFilter = '';
        }
        if (fresh || reduce.matches || flags.lowEffects || !lens.animate) {
            x = goal;
            w = width;
            paint();
            lightLean(goal);
        } else {
            settle(fromX, fromW);
        }
    }
    function queue() {
        pending ||= requestAnimationFrame(sync);
    }
    header.addEventListener('pointerdown', e => {
        if (!e.isPrimary || e.button !== 0 || drag) return;
        swallow = false;
        const tab = e.target.closest?.('a, button');
        if (!tab || tab !== spec.tab() || !slider?.contains(tab) || !lens.isConnected) return;
        const bounds = slider.getBoundingClientRect();
        const clip = spec.clip().getBoundingClientRect();
        const targets = Array.from(slider.querySelectorAll(spec.targets))
            .map(node => ({ node, box: node.getBoundingClientRect() }))
            .filter(({ box }) => box.width && box.right > clip.left && box.left < clip.right);
        drag = { id: e.pointerId, tab, start: e.clientX, y: e.clientY, bounds, targets, origin: tab.getBoundingClientRect().left - bounds.left + slider.scrollLeft, scroll: slider.scrollLeft };
    }, true);
    header.addEventListener('dragstart', e => { if (e.target.closest?.('.jfgl-ribbon, .jfgl-tabs')) e.preventDefault(); });
    // Let inactive tabs keep native swipe scrolling and all buttons keep ordinary taps.
    for (const type of ['mousedown', 'touchstart']) {
        header.addEventListener(type, e => {
            if (drag && drag.tab.contains(e.target)) e.stopPropagation();
        }, { capture: true, passive: true });
    }
    window.addEventListener('pointermove', e => {
        if (!drag || e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.start;
        if (!drag.moved) {
            if (Math.abs(dx) < 5) return;
            if (Math.abs(e.clientY - drag.y) > Math.abs(dx)) return cancel();
            header.setPointerCapture(e.pointerId);
            drag.moved = true;
            halt();
            stretch = 0;
            lens.setAttribute('data-held', '');
        }
        drag.center = drag.origin + dx + width / 2;
        frame ||= requestAnimationFrame(follow);
    }, true);
    window.addEventListener('pointerup', e => {
        if (drag?.id !== e.pointerId) return;
        const held = drag;
        cancel();
        if (!held.moved) return;
        const distance = ({ box }) => Math.abs(box.left + box.width / 2 - (held.bounds.left - held.scroll + held.center));
        const nearest = held.targets.sort((a, b) => distance(a) - distance(b))[0]?.node;
        if (nearest?.isConnected && nearest !== held.tab) nearest.click();
    }, true);
    header.addEventListener('click', e => {
        if (swallow && e.isTrusted && e.detail) {
            swallow = false;
            e.preventDefault();
            e.stopImmediatePropagation();
        }
    }, true);
    for (const name of ['pointercancel', 'lostpointercapture']) {
        window.addEventListener(name, e => { if (drag?.id === e.pointerId && (name === 'pointercancel' || e.target === header)) cancel(); }, true);
    }
    window.addEventListener('keydown', e => { if (drag && e.key === 'Escape') cancel(); });
    window.addEventListener('blur', cancel);
    window.addEventListener('resize', cancel);
    reduce.addEventListener('change', queue);
    flat.addEventListener('change', queue);
    const observer = new MutationObserver(queue);
    observer.observe(header, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'hidden', 'dir', 'aria-current'] });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'dir'] });
    if (window.ResizeObserver) new ResizeObserver(queue).observe(header);
    document.fonts?.ready.then(queue);
    queue();
}
