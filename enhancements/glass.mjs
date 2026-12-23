// Liquid glass optics: edge refraction with colour dispersion, plus caustics traced through a curved glass slab.
// Both maps depend only on the resting size, so nothing is recomputed while a control is moving.
import { flags } from './config.mjs';

const NS = 'http://www.w3.org/2000/svg';
const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
// Android's in-app browser hides the usual Chromium markers on plain http, so ask the user agent too.
const chromium = () => 'userAgentData' in navigator || !!window.chrome || /\bChrome\/\d/.test(navigator.userAgent);
let serial = 0;
let defs;

function add(parent, tag, attrs) {
    const node = document.createElementNS(NS, tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    parent.append(node);
    return node;
}

// Distance inwards from the edge of a rounded rectangle, with the outward normal. Called for every pixel,
// so the answer goes into these three instead of a new array.
let inside = 0, nx = 0, ny = 0;
function edge(x, y, width, height, radius) {
    const qx = Math.abs(x - width / 2) - (width / 2 - radius);
    const qy = Math.abs(y - height / 2) - (height / 2 - radius);
    const sx = x < width / 2 ? -1 : 1;
    const sy = y < height / 2 ? -1 : 1;
    const ox = Math.max(qx, 0);
    const oy = Math.max(qy, 0);
    const outer = Math.hypot(ox, oy);
    inside = radius - outer - Math.min(Math.max(qx, qy), 0);
    if (outer > 0) { nx = sx * ox / outer; ny = sy * oy / outer; }
    else if (qx > qy) { nx = sx; ny = 0; }
    else { nx = 0; ny = sy; }
}

function bendMap(canvas, width, height, radius, band) {
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    const pixels = ctx.createImageData(width, height);
    for (let y = 0, i = 0; y < height; y++) {
        for (let x = 0; x < width; x++, i += 4) {
            edge(x + .5, y + .5, width, height, radius);
            const pull = -126 * Math.pow(clamp(1 - inside / band, 0, 1), 2.1);
            pixels.data[i] = 128 + nx * pull;
            pixels.data[i + 1] = 128 + ny * pull;
            pixels.data[i + 2] = 128;
            pixels.data[i + 3] = 255;
        }
    }
    ctx.putImageData(pixels, 0, 0);
    return canvas.toDataURL();
}

// Send a parallel beam through the slab and count where the light lands. Red, green and blue bend by
// slightly different amounts, so the bright folds pick up a faint rainbow edge.
function causticMap(canvas, width, height, radius, band, margin) {
    const step = width * height > 45000 ? 2 : 1;
    const w = Math.ceil((width + margin * 2) / step);
    const h = Math.ceil((height + margin * 2) / step);
    const rgb = [new Float32Array(w * h), new Float32Array(w * h), new Float32Array(w * h)];
    const depth = Math.min(band * .62, 15);
    // Light comes from the upper left, so the glass focuses it along the lower right.
    const beam = [.42, .91];
    const bends = [.44, .5, .57];
    const sub = 2;
    const share = 1 / (sub * sub);
    const wave = clamp(height * .8, 34, 74);
    for (let y = 0; y < height; y += step / sub) {
        for (let x = 0; x < width; x += step / sub) {
            edge(x, y, width, height, radius);
            if (inside <= 0) continue;
            const t = clamp(1 - inside / band, 0, .985);
            const facing = Math.max(0, nx * beam[0] + ny * beam[1]);
            // Slope of a squircle bevel, steep at the rim and flat in the middle, over a faintly uneven surface.
            const slope = Math.min(1.5, Math.pow(t, 3) / Math.pow(1 - t * t * t * t, .75));
            const calm = (1 - t) * .4;
            const wx = calm * (Math.sin((x * .8 + y * 1.7) / wave * 3.1) + .6 * Math.sin((x * 1.9 - y * .9) / wave * 2.3 + 1.7));
            const wy = calm * (Math.cos((x * 1.1 - y * 1.4) / wave * 2.7 + .6) + .6 * Math.sin((x * .5 + y * 2.1) / wave * 3.7));
            const gain = share * (1 - t + t * (.1 + 1.9 * facing));
            for (let c = 0; c < 3; c++) {
                const px = (x + margin + depth * (beam[0] * .42 * t - (nx * slope + wx) * bends[c])) / step;
                const py = (y + margin + depth * (beam[1] * .42 * t - (ny * slope + wy) * bends[c])) / step;
                const ix = Math.floor(px), iy = Math.floor(py);
                if (ix < 0 || iy < 0 || ix >= w - 1 || iy >= h - 1) continue;
                const fx = px - ix, fy = py - iy, at = iy * w + ix;
                const plane = rgb[c];
                plane[at] += gain * (1 - fx) * (1 - fy);
                plane[at + 1] += gain * fx * (1 - fy);
                plane[at + w] += gain * (1 - fx) * fy;
                plane[at + w + 1] += gain * fx * fy;
            }
        }
    }
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    const pixels = ctx.createImageData(w, h);
    const lit = [0, 0, 0];
    for (let n = 0, i = 0; n < w * h; n++, i += 4) {
        // Most of the glass stays dark; skip it before doing any real work.
        if (rgb[0][n] <= 1.12 && rgb[1][n] <= 1.12 && rgb[2][n] <= 1.12) continue;
        for (let c = 0; c < 3; c++) lit[c] = 1 - Math.exp(-Math.max(0, rgb[c][n] - 1.12) * .55);
        const most = Math.max(lit[0], lit[1], lit[2]);
        // Pool the light away from its source and keep it faint behind the controls.
        const across = (n % w) / w, down = Math.floor(n / w) / h;
        const pool = clamp((across * .35 + down * .95 - .3) / .8, 0, 1);
        const top = most * (.18 + .82 * pool * pool);
        if (top <= .004) continue;
        for (let c = 0; c < 3; c++) pixels.data[i + c] = 255 * Math.pow(lit[c] / most, .8);
        pixels.data[i + 3] = 235 * top;
    }
    ctx.putImageData(pixels, 0, 0);
}

// `keep` is how many sizes stay ready. A pill visits labels of different widths, and building one takes several frames.
export function createOptics(host, { scale = 26, band = 16, blur = 0, saturate = 1.3, margin = 8, caustics = true, keep = 1, frost = '' } = {}) {
    const flat = matchMedia('(forced-colors: active), (prefers-reduced-transparency: reduce)');
    const bends = chromium() && CSS.supports('backdrop-filter', 'url("#a")');
    // `frost` names the slider in Settings > Display that thins this glass. The variable keeps an open control live.
    const level = `var(--jfgl-frost-${frost || 'none'}, 1)`;
    const soften = blur ? `blur(calc(${blur}px * ${level})) ` : '';
    const enrich = frost ? `saturate(calc(1.1 + ${(saturate - 1.1).toFixed(2)} * ${level}))` : `saturate(${saturate})`;
    const field = document.createElement('canvas');
    const made = new Map();
    let key = '', idle = 0;
    let light = null;
    if (caustics) {
        light = document.createElement('canvas');
        light.className = 'jfgl-caustic';
        light.setAttribute('aria-hidden', 'true');
        light.style.filter = 'blur(.8px)';
        host.prepend(light);
    }
    function buildFilter(width, height, radius, depth) {
        if (!defs?.isConnected) {
            defs = add(document.body, 'svg', { width: 0, height: 0, 'aria-hidden': true });
            defs.style.position = 'fixed';
        }
        const whole = { x: 0, y: 0, width: '100%', height: '100%' };
        const filter = add(defs, 'filter', { ...whole, id: 'jfgl-glass-' + ++serial, 'color-interpolation-filters': 'sRGB' });
        add(filter, 'feImage', { x: 0, y: 0, width, height, preserveAspectRatio: 'none', result: 'field', href: bendMap(field, width, height, radius, depth) });
        const only = ['1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0', '0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0', '0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0'];
        only.forEach((values, n) => {
            add(filter, 'feDisplacementMap', { in: 'SourceGraphic', in2: 'field', scale: scale * (1 + n * .05), xChannelSelector: 'R', yChannelSelector: 'G', result: 'bent' + n });
            add(filter, 'feColorMatrix', { in: 'bent' + n, type: 'matrix', values, result: 'only' + n });
        });
        add(filter, 'feBlend', { in: 'only0', in2: 'only1', mode: 'screen', result: 'pair' });
        add(filter, 'feBlend', { in: 'pair', in2: 'only2', mode: 'screen' });
        return filter;
    }
    function plan(rawWidth, rawHeight, rawRadius) {
        const width = Math.round(rawWidth), height = Math.round(rawHeight);
        if (flat.matches || flags.lowEffects || width < 8 || height < 8) return null;
        const radius = clamp(rawRadius ?? height / 2, 1, Math.min(width, height) / 2);
        return { width, height, radius, name: width + 'x' + height + 'r' + Math.round(radius) };
    }
    function make({ width, height, radius, name }) {
        let glass = made.get(name);
        if (glass && (!glass.filter || glass.filter.isConnected)) {
            // Most recently used last.
            made.delete(name);
            made.set(name, glass);
            return glass;
        }
        const depth = Math.min(band, Math.min(width, height) / 2);
        glass = { filter: bends ? buildFilter(width, height, radius, depth) : null, light: null };
        if (light) {
            glass.light = document.createElement('canvas');
            causticMap(glass.light, width, height, radius, depth, margin);
        }
        made.set(name, glass);
        for (const [old, { filter }] of made) {
            if (made.size <= keep) break;
            if (old === key || old === name) continue;
            filter?.remove();
            made.delete(old);
        }
        return glass;
    }
    return {
        light,
        update(...size) {
            const next = plan(...size);
            if (!next) {
                host.style.backdropFilter = '';
                if (light) light.hidden = true;
                key = '';
                return;
            }
            if (next.name === key) return;
            const last = key;
            key = next.name;
            const glass = make(next);
            if (light) {
                light.hidden = false;
                light.width = glass.light.width;
                light.height = glass.light.height;
                light.getContext('2d').drawImage(glass.light, 0, 0);
                light.style.inset = -margin + 'px';
                light.style.width = `calc(100% + ${margin * 2}px)`;
                light.style.height = `calc(100% + ${margin * 2}px)`;
            }
            if (glass.filter) host.style.backdropFilter = `${soften}url("#${glass.filter.id}") ${enrich}`;
            if (made.size > keep && last) {
                made.get(last)?.filter?.remove();
                made.delete(last);
            }
        },
        // Build other sizes in spare time, one per idle moment, so moving to them costs nothing.
        warm(sizes) {
            const later = window.requestIdleCallback ?? (fn => window.setTimeout(fn, 60));
            const mine = ++idle;
            const todo = sizes.map(size => plan(...size)).filter(size => size && !made.has(size.name)).slice(0, keep - 1);
            const step = () => {
                if (mine !== idle || !host.isConnected || !todo.length) return;
                try { make(todo.shift()); } catch { return; }
                later(step);
            };
            if (todo.length) later(step);
        },
        destroy() {
            idle++;
            for (const { filter } of made.values()) filter?.remove();
            made.clear();
            light?.remove();
            host.style.backdropFilter = '';
        }
    };
}

// Building a page holds up everything else, so run `next` only once the pill in `track` is under way.
export function afterPillStarts(track, next) {
    let done = false;
    const go = () => { if (!done) { done = true; next(); } };
    window.setTimeout(go, 250);
    requestAnimationFrame(() => requestAnimationFrame(() => {
        const slide = track.querySelector('.jfgl-lens')?.getAnimations?.().find(run => run.playState === 'running' && !('transitionProperty' in run));
        if (!slide) { go(); return; }
        slide.ready.then(() => requestAnimationFrame(go), go);
    }));
}

// Keep a control's optics matched to its size. Returns a cleanup function.
export function installGlass(host, options = {}) {
    if (!host || !window.ResizeObserver) return () => {};
    const optics = createOptics(host, { keep: 3, ...options });
    const measure = () => {
        try {
            if (!host.offsetWidth) return;
            optics.update(host.offsetWidth, host.offsetHeight, Math.min(parseFloat(getComputedStyle(host).borderTopLeftRadius) || 0, host.offsetHeight / 2));
        } catch { host.style.backdropFilter = ''; }
    };
    const observer = new ResizeObserver(measure);
    observer.observe(host);
    measure();
    return () => { observer.disconnect(); optics.destroy(); };
}
