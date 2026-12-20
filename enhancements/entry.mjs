import { createViewBridge } from './bridge.mjs';

const defaults = { feature: true, trailer: false, palette: false, cardExpansion: false, lowEffects: false };
const features = ['feature', 'trailer', 'palette', 'cardExpansion'];

function dispose(cleanup) {
    try {
        if (typeof cleanup === 'function') cleanup();
    } catch {
        // Keep the stock view and other cleanups running.
    }
}

export function createEnhancements({ flags: overrides, modules = {}, data, actions } = {}) {
    const flags = Object.freeze({ ...defaults, ...overrides });
    let context;
    let activeView;

    function pause() {
        const stop = activeView;
        activeView = undefined;
        stop?.();
    }

    function destroy() {
        context = undefined;
        pause();
    }

    function resume() {
        if (!context || activeView) return;
        const { root, user, apiClient, effectsRoot = root.ownerDocument.documentElement } = context;
        if (apiClient.getCurrentUserId() !== user.Id) {
            destroy();
            return;
        }

        const enabled = features.filter(name => flags[name] && typeof modules[name] === 'function');
        const abort = new AbortController();
        const cleanups = [];
        activeView = () => {
            abort.abort();
            cleanups.reverse().forEach(dispose);
        };

        if (flags.lowEffects && effectsRoot.getAttribute('data-jfgl-effects') !== 'low') {
            const previous = effectsRoot.getAttribute('data-jfgl-effects');
            effectsRoot.setAttribute('data-jfgl-effects', 'low');
            cleanups.push(() => {
                if (previous === null) effectsRoot.removeAttribute('data-jfgl-effects');
                else effectsRoot.setAttribute('data-jfgl-effects', previous);
            });
        }

        let host = null;
        if (flags.feature) {
            const sections = Array.from(root.children).find(child => child.classList.contains('sections'));
            if (sections) {
                host = root.ownerDocument.createElement('jfgl-feature');
                host.hidden = true;
                sections.before(host);
                cleanups.push(() => host.remove());
            }
        }
        if (!enabled.length) return;

        let nativeCleanup;
        let transport;
        try { nativeCleanup = host && actions?.bind(host); } catch { /* Native actions unavailable. */ }
        try { transport = data?.(apiClient); } catch { /* Authenticated transport unavailable. */ }

        const view = Object.freeze({ kind: root.id === 'homeTab' || host ? 'home' : 'browse', key: Symbol('home'), root });
        const bridge = createViewBridge({
            apiClient, user, view, data: transport, signal: abort.signal,
            nativeActions: typeof nativeCleanup === 'function' || (!host && typeof actions?.bind === 'function')
        });

        function guardSurface(surface, cleanup) {
            if (typeof cleanup !== 'function') return null;
            const guard = event => {
                const element = event.target?.closest?.('.itemAction');
                if (element && surface.contains(element) && !bridge.allowsAction(element)) {
                    event.preventDefault(); event.stopImmediatePropagation();
                }
            };
            surface.addEventListener('click', guard, true);
            return () => { surface.removeEventListener('click',guard,true); dispose(cleanup); };
        }
        if (host) cleanups.push(guardSurface(host,nativeCleanup));
        function bindSurface(surface) {
            try { return guardSurface(surface,actions?.bind(surface)); } catch { return null; }
        }

        for (const name of enabled) {
            if (name === 'feature' && !host) continue;
            const moduleCleanups = [];
            function stop() {
                moduleCleanups.splice(0).reverse().forEach(dispose);
            }
            function fail() {
                stop();
                if (name === 'feature' && !abort.signal.aborted) {
                    bridge.selectTitle(null);
                    host.replaceChildren();
                    host.hidden = true;
                }
            }
            cleanups.push(stop);
            function onCleanup(cleanup) {
                if (!abort.signal.aborted) moduleCleanups.push(cleanup);
                else dispose(cleanup);
            }
            try {
                const result = modules[name]({ root, host, bridge, flags, signal: abort.signal, onCleanup, bindSurface });
                Promise.resolve(result).then(onCleanup, fail);
            } catch {
                fail();
            }
        }
    }

    function mount({ root, user, apiClient, effectsRoot }) {
        if (!root || !user?.Id || !apiClient || apiClient.getCurrentUserId() !== user.Id) {
            destroy();
            return;
        }
        if (context?.root !== root || context.user.Id !== user.Id || context.apiClient !== apiClient) {
            destroy();
            context = { root, user, apiClient, effectsRoot };
        }
        resume();
    }

    return Object.freeze({ mount, pause, resume, destroy, resetAccount: destroy });
}
