// Classic non-Home pages; no metadata requests until a visible card is selected.
import Events from 'utils/events';
import { ServerConnections } from 'lib/jellyfin-apiclient';
import { enabled, flags } from './config.mjs';
import { installFrost } from './frost.mjs';

export function installPageEnhancements() {
    if (!enabled) return;
    installFrost();
    // Warm the Home banner code while the app is still signing in, so Home paints sooner.
    try {
        void Promise.all([import('./entry.mjs'), import('./bridge-native.js'), import('./feature.mjs'),
            import('./prefs.mjs'), import('./rows.js')]).catch(() => {});
    } catch { /* Optional. */ }
    if (!flags.cardExpansion) return;
    let generation = 0;
    let root, active, observer;
    function clear() {
        generation++;
        observer?.disconnect(); observer = undefined;
        active?.destroy(); active = undefined; root = undefined;
    }
    async function show(event) {
        clear();
        const page = event.target;
        if (!page?.matches?.('.page.libraryPage:not(#indexPage):not(#videoOsdPage):not(.userPreferencesPage)')) return;
        root = page;
        const ticket = generation;
        observer = new MutationObserver(() => { if (!page.isConnected) clear(); });
        observer.observe(document.body, { childList: true, subtree: true });
        try {
            const apiClient = ServerConnections.currentApiClient();
            const id = apiClient?.getCurrentUserId();
            if (!id) { clear(); return; }
            const [{ createEnhancements }, { createNativeData }, shortcuts, { cards }, user] = await Promise.all([
                import('./entry.mjs'), import('./bridge-native.js'), import('components/shortcuts'), import('./cards.mjs'), apiClient.getCurrentUser()
            ]);
            if (ticket !== generation) return;
            if (!page.isConnected || ServerConnections.currentApiClient() !== apiClient || id !== apiClient.getCurrentUserId() || user?.Id !== id) { clear(); return; }
            active = createEnhancements({ flags: { ...flags, feature: false, trailer: false }, modules: { cardExpansion: cards }, data: createNativeData,
                actions: { bind(host) { shortcuts.on(host, { command: false }); return () => shortcuts.off(host, { command: false }); } } });
            active.mount({ root: page, apiClient, user });
        } catch { if (ticket === generation) clear(); }
    }
    document.addEventListener('viewshow', show);
    document.addEventListener('viewbeforeshow', clear);
    for (const name of ['viewbeforehide', 'viewdestroy']) document.addEventListener(name, e => { if (e.target === root) clear(); });
    Events.on(ServerConnections, 'localusersignedin', clear);
    Events.on(ServerConnections, 'localusersignedout', clear);
}
