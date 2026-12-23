import { appRouter } from 'components/router/appRouter';
import ServerConnections from 'lib/jellyfin-apiclient/ServerConnections';
import Events from 'utils/events';
import { afterPillStarts } from './glass.mjs';
import { hiddenIds, isComingSoon, readCache, writeCache, SAFE_EVENT } from './prefs.mjs';
import { installSafeFilter } from './safe.js';

// Library ribbon: Home plus every library the account can see, in the header on every page.
const ribbons = new WeakSet();
export function installRibbon(header) {
    if (!header || ribbons.has(header)) return;
    const top = header.querySelector('.headerTop');
    const left = header.querySelector('.headerLeft');
    if (!top || !left) return;
    ribbons.add(header);
    try { installSafeFilter(); } catch { /* Optional. */ }
    const nav = document.createElement('nav');
    nav.className = 'jfgl-ribbon';
    nav.setAttribute('aria-label', 'Libraries');
    left.after(nav);
    let views = [];
    let ticket = 0;
    const account = () => {
        const api = ServerConnections.currentApiClient();
        const userId = api?.getCurrentUserId();
        return userId ? { api, userId, serverId: api.serverId() } : null;
    };
    function mark() {
        const hash = window.location.hash || '';
        let current = /^#\/(home(\.html)?)?([?]|$)/.test(hash) || hash === '' ? 'home' : null;
        if (!current) {
            for (const view of views) {
                if (hash.includes('topParentId=' + view.id) || hash.includes('parentId=' + view.id)) current = view.id;
            }
        }
        for (const link of nav.querySelectorAll('.jfgl-ribbon-link')) {
            if (link.dataset.id === current) link.setAttribute('aria-current', 'page');
            else link.removeAttribute('aria-current');
        }
        document.documentElement.classList.toggle('jfgl-ribbon-home', current === 'home');
    }
    // With room to spare nothing scrolls, so the pill's light may spill past the ribbon.
    function fit() {
        nav.classList.remove('jfgl-ribbon-fits');
        nav.classList.toggle('jfgl-ribbon-fits', nav.scrollWidth <= nav.clientWidth + 1);
    }
    // Move the pill at once; the page itself follows when it has loaded.
    nav.addEventListener('click', event => {
        const picked = event.target.closest?.('.jfgl-ribbon-link');
        if (!picked || event.ctrlKey || event.metaKey || event.shiftKey || event.button) return;
        for (const link of nav.querySelectorAll('.jfgl-ribbon-link')) {
            if (link === picked) link.setAttribute('aria-current', 'page');
            else link.removeAttribute('aria-current');
        }
        const target = picked.getAttribute('href');
        if (event.defaultPrevented || target === window.location.hash) return;
        event.preventDefault();
        afterPillStarts(nav, () => { window.location.hash = target; });
    });
    function render() {
        const who = account();
        if (!who || !views.length) {
            nav.replaceChildren();
            header.classList.remove('jfgl-has-ribbon');
            return;
        }
        const hidden = hiddenIds(views, who.serverId, who.userId);
        const shown = [{ id: 'home', name: 'Home', href: '#/home' }, ...views.filter(view => !hidden.has(view.id) && !isComingSoon(view))];
        nav.replaceChildren(...shown.map(view => {
            const link = document.createElement('a');
            link.className = 'jfgl-ribbon-link';
            link.href = view.href;
            link.draggable = false;
            link.dataset.id = view.id;
            link.textContent = view.name;
            return link;
        }));
        header.classList.add('jfgl-has-ribbon');
        mark();
        fit();
    }
    async function load() {
        const mine = ++ticket;
        const who = account();
        if (!who) { views = []; render(); return; }
        const cached = readCache('views', who.serverId, who.userId);
        if (Array.isArray(cached?.views) && !views.length) { views = cached.views; render(); }
        try {
            const result = await who.api.getUserViews({}, who.userId);
            if (mine !== ticket) return;
            views = (result?.Items ?? []).filter(view => view?.Id && view.Name).map(view => ({
                id: view.Id, name: view.Name, type: view.CollectionType ?? '', href: appRouter.getRouteUrl(view, {})
            }));
            writeCache('views', who.serverId, who.userId, { views });
        } catch { /* Keep the cached ribbon. */ }
        if (mine === ticket) render();
    }
    window.addEventListener('hashchange', mark);
    window.addEventListener('resize', fit);
    document.addEventListener('viewshow', mark);
    window.addEventListener(SAFE_EVENT, render);
    Events.on(ServerConnections, 'localusersignedin', load);
    Events.on(ServerConnections, 'localusersignedout', () => { ticket++; views = []; render(); });
    void load();
}

