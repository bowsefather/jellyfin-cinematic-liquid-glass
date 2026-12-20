// Loaded by Classic Home only. Keep optional code off the stock render path.
import Events from 'utils/events';

import { enabled, flags } from './config.mjs';

export function createHome(view, apiClient, connections) {
    let generation = 0;
    let subscription = false;
    let active;

    function clear() {
        generation++;
        if (subscription) {
            Events.off(connections, 'localusersignedout', clear);
            Events.off(connections, 'localusersignedin', clear);
            subscription = false;
        }
        const old = active;
        active = undefined;
        try {
            old?.destroy();
        } catch {
            // A feature cleanup failure must not prevent Jellyfin's own teardown.
        }
    }

    async function start() {
        clear();
        if (!enabled || !view || !apiClient) return;
        const ticket = generation;
        try {
            const id = apiClient.getCurrentUserId();
            if (!id || connections.currentApiClient() !== apiClient) return;
            subscription = true;
            Events.on(connections, 'localusersignedout', clear);
            Events.on(connections, 'localusersignedin', clear);
            const [{ createEnhancements }, { createNativeData }, shortcuts, user, { feature }, { trailer }, { palette }, { cards }] = await Promise.all([
                import('./entry.mjs'),
                import('./bridge-native.js'),
                import('components/shortcuts'),
                apiClient.getCurrentUser(),
                import('./feature.mjs'),
                import('./trailer.mjs'),
                import('./palette.mjs'),
                import('./cards.mjs')
            ]);
            if (ticket !== generation) return;
            if (connections.currentApiClient() !== apiClient || id !== apiClient.getCurrentUserId() || user?.Id !== id) {
                clear();
                return;
            }
            active = createEnhancements({
                flags,
                modules: { feature, trailer, palette, cardExpansion: cards },
                data: createNativeData,
                actions: {
                    bind(host) {
                        shortcuts.on(host, { command: false });
                        return () => shortcuts.off(host, { command: false });
                    }
                }
            });
            await active.mount({ root: view, apiClient, user, effectsRoot: view.ownerDocument.documentElement });
        } catch {
            // Never log an authenticated error object or block the native page.
            if (ticket === generation) clear();
        }
    }

    return { start, clear };
}
