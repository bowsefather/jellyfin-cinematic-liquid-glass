// Phone navigation: a floating tab bar with Home, up to three libraries, More and Search.
import ServerConnections from 'lib/jellyfin-apiclient/ServerConnections';
import { appRouter } from 'components/router/appRouter';
import Events from 'utils/events';
import { afterPillStarts } from './glass.mjs';
import { privateIds, hiddenIds, isComingSoon, readSafe, readCache, writeCache, SAFE_EVENT } from './prefs.mjs';

const NS = 'http://www.w3.org/2000/svg';
// Drawn as one set: 24px box, 1.8 stroke. The "fill" shape turns solid on the current tab.
const icons = {
    home: '<path class="fill" d="M4 10.6 12 4l8 6.600V18.500a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 18.500Z"/>',
    movies: '<rect class="fill" x="3" y="5" width="18" height="14" rx="2.500"/><path d="M8 5v14M16 5v14M3 9.700h5M3 14.300h5M16 9.700h5M16 14.300h5"/>',
    tvshows: '<rect class="fill" x="3" y="5" width="18" height="12" rx="2.500"/><path d="M8.500 20.500h7"/>',
    anime: '<path class="fill" d="M12 3.500c.7 4.700 3.100 7.300 8 8.500-4.900 1.200-7.300 3.800-8 8.500-.7-4.700-3.100-7.300-8-8.500 4.900-1.200 7.300-3.800 8-8.500Z"/>',
    boxsets: '<rect class="fill" x="4" y="9.500" width="16" height="11" rx="2.300"/><path d="M6.500 6.500h11M8.500 3.500h7"/>',
    music: '<path d="M9 17.500V5.500l10-2v12"/><circle class="fill" cx="6.500" cy="17.500" r="2.500"/><circle class="fill" cx="16.500" cy="15.500" r="2.500"/>',
    other: '<path class="fill" d="M3.500 7A1.500 1.500 0 0 1 5 5.500h4.500l2 2.500H19A1.500 1.500 0 0 1 20.500 9.500V17a1.500 1.500 0 0 1-1.500 1.500H5A1.500 1.500 0 0 1 3.500 17Z"/>',
    more: '<path d="M4.500 7h15M4.500 12h15M4.500 17h15"/>',
    search: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>',
    group: '<circle class="fill" cx="9" cy="8.500" r="3.200"/><path d="M3 19c.5-3.500 2.800-5.200 6-5.200s5.500 1.700 6 5.200M15.500 5.600a3.200 3.200 0 0 1 0 5.800M17.500 14.200c2 .7 3.200 2.300 3.500 4.800"/>',
    settings: '<path d="M4 7.500h9M18 7.500h2M4 16.500h2M11 16.500h9"/><circle cx="15.500" cy="7.500" r="2.300"/><circle cx="8.500" cy="16.500" r="2.300"/>',
    dashboard: '<path d="M4 19V11M10 19V5M16 19v-6M20.500 19h-17"/>'
};
function icon(name) {
    const svg = document.createElementNS(NS, 'svg');
    const attrs = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': true };
    for (const [key, value] of Object.entries(attrs)) svg.setAttribute(key, value);
    svg.innerHTML = icons[name] ?? icons.other; // Constant markup above, never server text.
    return svg;
}
const iconFor = view => /anime/i.test(view.name) ? 'anime' : view.type in icons ? view.type : 'other';

export function installTabbar(header, attachLens) {
    if (document.querySelector('.jfgl-tabbar')) return;
    const bar = document.createElement('nav');
    bar.className = 'jfgl-tabbar is-away';
    bar.setAttribute('aria-label', 'Main');
    const tabs = document.createElement('div');
    tabs.className = 'jfgl-tabs';
    const search = document.createElement('a');
    search.className = 'jfgl-tab-search';
    search.href = '#/search';
    search.setAttribute('aria-label', 'Search');
    search.append(icon('search'));
    bar.append(tabs, search);
    document.body.append(bar);
    let views = [], rest = [], sheet = null, ticket = 0, before = null, user = null;
    const account = () => {
        const api = ServerConnections.currentApiClient();
        const userId = api?.getCurrentUserId();
        return userId ? { api, userId, serverId: api.serverId() } : null;
    };

    function select(id) {
        for (const node of tabs.querySelectorAll('.jfgl-tab')) {
            if (node.dataset.id === id) node.setAttribute('aria-current', 'page');
            else node.removeAttribute('aria-current');
        }
        if (id === 'search') search.setAttribute('aria-current', 'page');
        else search.removeAttribute('aria-current');
    }
    // A film opened from Movies keeps Movies lit, as it would in a phone app.
    function mark() {
        const hash = window.location.hash || '';
        document.documentElement.classList.toggle('jfgl-tab-root', !/^#\/(details|mypreferences|userprofile|quickconnect|dashboard)/.test(hash));
        if (hash === '' || /^#\/(home(\.html)?)?([?]|$)/.test(hash)) return select('home');
        if (/^#\/search/.test(hash)) return select('search');
        const view = views.find(({ id }) => hash.includes('opParentId=' + id) || hash.includes('parentId=' + id));
        if (view) return select(rest.includes(view) ? 'more' : view.id);
        if (/^#\/(mypreferences|userprofile|quickconnect)/.test(hash)) select('more');
    }
    function tab(id, name, glyph, href) {
        const node = document.createElement(href ? 'a' : 'button');
        node.className = 'jfgl-tab';
        node.dataset.id = id;
        if (href) { node.href = href; node.draggable = false; } else { node.type = 'button'; node.setAttribute('aria-haspopup', 'dialog'); }
        const label = document.createElement('span');
        label.textContent = name;
        node.append(icon(glyph), label);
        return node;
    }
    function render() {
        const who = account();
        bar.classList.toggle('is-away', !who);
        if (!who) { tabs.replaceChildren(); return; }
        const hidden = hiddenIds(views, who.serverId, who.userId);
        const shown = views.filter(view => !hidden.has(view.id) && !isComingSoon(view));
        const main = shown.filter(view => ['movies', 'tvshows', 'music', ''].includes(view.type) && !hiddenByDefault(view)).slice(0, 3);
        rest = shown.filter(view => !main.includes(view));
        tabs.replaceChildren(tab('home', 'Home', 'home', '#/home'),
            ...main.map(view => tab(view.id, view.name, iconFor(view), view.href)), tab('more', 'More', 'more'));
        mark();
    }
    // Private libraries never take a tab, even while visible; they stay one tap away under More.
    const hiddenByDefault = view => {
        const who = account();
        return who ? privateAlways(view, who) : false;
    };
    async function load() {
        const mine = ++ticket;
        const who = account();
        if (!who) { views = []; user = null; render(); return; }
        const cached = readCache('views', who.serverId, who.userId);
        if (Array.isArray(cached?.views) && !views.length) { views = cached.views; render(); }
        try {
            const [result, me] = await Promise.all([who.api.getUserViews({}, who.userId), who.api.getCurrentUser()]);
            if (mine !== ticket) return;
            user = me;
            views = (result?.Items ?? []).filter(view => view?.Id && view.Name).map(view => ({
                id: view.Id, name: view.Name, type: view.CollectionType ?? '', href: appRouter.getRouteUrl(view, {})
            }));
            writeCache('views', who.serverId, who.userId, { views });
        } catch { /* Keep the last known tabs. */ }
        if (mine === ticket) render();
    }

    function closeSheet(restore = true) {
        if (!sheet) return;
        const old = sheet;
        sheet = null;
        if (before) select(before);
        before = null;
        old.classList.remove('is-open');
        window.setTimeout(() => old.remove(), 220);
        mark();
        if (restore) tabs.querySelector('[data-id="more"]')?.focus({ preventScroll: true });
    }
    function openSheet() {
        if (sheet) return closeSheet();
        const wrap = document.createElement('div');
        wrap.className = 'jfgl-sheet-wrap';
        const box = document.createElement('div');
        box.className = 'jfgl-sheet';
        box.setAttribute('role', 'dialog');
        box.setAttribute('aria-modal', 'true');
        box.setAttribute('aria-label', 'More');
        const row = (name, glyph, action) => {
            const node = document.createElement(typeof action === 'string' ? 'a' : 'button');
            if (typeof action === 'string') node.href = action;
            else { node.type = 'button'; node.addEventListener('click', action); }
            const label = document.createElement('span');
            label.textContent = name;
            node.append(icon(glyph), label);
            node.addEventListener('click', () => closeSheet(false));
            return node;
        };
        const title = document.createElement('h2');
        title.textContent = 'More';
        box.append(title, ...rest.map(view => row(view.name, iconFor(view), view.href)));
        if (rest.length) box.append(document.createElement('hr'));
        const together = header.querySelector('.headerSyncButton:not(.hide)');
        if (together) box.append(row('Watch together', 'group', () => together.click()));
        box.append(row('Settings', 'settings', '#/mypreferencesmenu'));
        if (user?.Policy?.IsAdministrator) box.append(row('Dashboard', 'dashboard', '#/dashboard'));
        wrap.append(box);
        document.body.append(wrap);
        sheet = wrap;
        // Pages outside every library have no tab of their own, so remember which one was lit.
        before = tabs.querySelector('[aria-current]')?.dataset.id ?? (search.hasAttribute('aria-current') ? 'search' : null);
        select('more');
        wrap.addEventListener('click', event => { if (event.target === wrap) closeSheet(); });
        wrap.addEventListener('keydown', event => {
            if (event.key === 'Escape') { event.stopPropagation(); closeSheet(); }
            if (event.key !== 'Tab') return;
            const all = [...box.querySelectorAll('a, button')];
            const edge = event.shiftKey ? all[0] : all.at(-1);
            if (document.activeElement === edge) { event.preventDefault(); (event.shiftKey ? all.at(-1) : all[0]).focus(); }
        });
        requestAnimationFrame(() => { wrap.classList.add('is-open'); box.querySelector('a, button')?.focus({ preventScroll: true }); });
    }

    tabs.addEventListener('click', event => {
        const picked = event.target.closest?.('.jfgl-tab');
        if (!picked) return;
        if (picked.dataset.id === 'more') { openSheet(); return; }
        // Tapping the tab you are on returns to the top.
        if (picked.getAttribute('aria-current') === 'page' && picked.getAttribute('href') === window.location.hash) {
            event.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } else if (picked.href && !event.defaultPrevented && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
            event.preventDefault();
            const target = picked.getAttribute('href');
            afterPillStarts(tabs, () => { window.location.hash = target; });
        }
        select(picked.dataset.id);
    });
    const typing = target => target?.matches?.('input:not([type=checkbox], [type=radio], [type=range]), textarea');
    document.addEventListener('focusin', event => { if (typing(event.target)) bar.classList.add('is-away'); });
    document.addEventListener('focusout', event => { if (typing(event.target)) bar.classList.toggle('is-away', !account()); });
    window.addEventListener('hashchange', () => { closeSheet(false); mark(); });
    document.addEventListener('viewshow', () => { mark(); bar.classList.toggle('is-away', !account()); });
    window.addEventListener(SAFE_EVENT, render);
    let scrolled = null;
    window.addEventListener('scroll', () => {
        const now = window.scrollY > 40;
        if (now !== scrolled) document.documentElement.classList.toggle('jfgl-scrolled', scrolled = now);
    }, { passive: true });
    Events.on(ServerConnections, 'localusersignedin', load);
    Events.on(ServerConnections, 'localusersignedout', () => { ticket++; views = []; closeSheet(false); render(); });
    attachLens(bar, {
        ready: () => document.documentElement.classList.contains('layout-mobile'),
        tab: () => tabs.querySelector('.jfgl-tab[aria-current="page"]'),
        track: () => tabs,
        clip: () => tabs,
        targets: '.jfgl-tab'
    });
    void load();
}

function privateAlways(view, who) {
    const safe = readSafe(who.serverId, who.userId);
    return privateIds([view], safe).has(view.id);
}
