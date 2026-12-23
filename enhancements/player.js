// Glass for the floating player bar. Jellyfin's own controller still runs every control.
import { enabled } from './config.mjs';
import { installGlass } from './glass.mjs';

export function installPlayer(view) {
    const bar = view?.querySelector('.jfgl-osd-bar');
    if (!enabled || !bar) return;
    const remove = installGlass(bar, { blur: 12, scale: 56, band: 26, saturate: 1.55, margin: 14, frost: 'player' });
    view.addEventListener('viewdestroy', remove, { once: true });
}
