// How clear or frosted each piece of glass is. 100 is the theme's original frost, 0 is clear glass that only bends light.
// Kept in this browser, because the right amount depends on the screen.
const KEY = 'jfgl-glass-frost';
export const PARTS = Object.freeze({ player: 'Player', bars: 'Top bar and phone tab bar', controls: 'Banner and artwork buttons' });
export const LEVELS = Object.freeze([['Clear', 0], ['Balanced', 50], ['Frosted', 100]]);

let memory = null;
export function cleanFrost(value) {
    return Object.fromEntries(Object.keys(PARTS).map(part => {
        const n = value?.[part];
        return [part, typeof n === 'number' && Number.isFinite(n) ? Math.round(Math.min(100, Math.max(0, n))) : 100];
    }));
}
export function readFrost() {
    if (memory) return { ...memory };
    let saved = null;
    try { saved = JSON.parse(window.localStorage.getItem(KEY) ?? 'null'); } catch { /* Private mode or a damaged value. */ }
    memory = cleanFrost(saved);
    return { ...memory };
}

const solid = () => window.matchMedia?.('(prefers-reduced-transparency: reduce), (forced-colors: active)');
export function applyFrost(value = readFrost(), root = document.documentElement) {
    const off = solid()?.matches === true;
    for (const part of Object.keys(PARTS)) {
        const custom = !off && value[part] < 100;
        // The attribute switches on theme/97-frost.css. At 100 nothing is set, so the original rules apply untouched.
        root.toggleAttribute('data-jfgl-frost-' + part, custom);
        if (custom) root.style.setProperty('--jfgl-frost-' + part, String(value[part] / 100));
        else root.style.removeProperty('--jfgl-frost-' + part);
    }
}
export function writeFrost(value) {
    memory = cleanFrost(value);
    try { window.localStorage.setItem(KEY, JSON.stringify(memory)); } catch { /* Keep for this visit. */ }
    applyFrost(memory);
}
export function installFrost() {
    applyFrost();
    solid()?.addEventListener?.('change', () => applyFrost());
    // Another tab changed it.
    window.addEventListener('storage', event => { if (event.key === KEY) { memory = null; applyFrost(); } });
}
