// "Hide private libraries": one generated stylesheet that hides every card,
// shelf and link belonging to the chosen libraries, on every page.
import ServerConnections from 'lib/jellyfin-apiclient/ServerConnections';
import Events from 'utils/events';

import { readSafe, privateIds, isComingSoon, readCache, writeCache, SAFE_EVENT } from './prefs.mjs';

const STYLE_ID = 'jfgl-safe-style';
let ticket = 0;
let installed = false;

function account() {
    const api = ServerConnections.currentApiClient();
    const userId = api?.getCurrentUserId();
    return userId ? { api, userId, serverId: api.serverId() } : null;
}

function setStyle(css) {
    let style = document.getElementById(STYLE_ID);
    if (!css) { style?.remove(); return; }
    if (!style) {
        style = document.createElement('style');
        style.id = STYLE_ID;
        document.head.append(style);
    }
    style.textContent = css;
}

const quote = id => String(id).replace(/[^0-9a-fA-F-]/g, '');

// Every title in the given libraries, and every collection that leads to one of them.
async function scan(who, hidden) {
    const ids = new Set();
    const list = async query => (await who.api.getJSON(who.api.getUrl(`Users/${who.userId}/Items`, {
        Recursive: true, EnableImages: false, EnableUserData: false, EnableTotalRecordCount: false, CollapseBoxSetItems: false, ...query
    })))?.Items ?? [];
    let complete = true;
    await Promise.all(hidden.map(async ParentId => {
        try {
            for (const item of await list({ ParentId, IncludeItemTypes: 'Movie,Series,Season,Episode,Video' })) ids.add(item.Id);
        } catch { complete = false; /* Library unreachable: its own shelves stay hidden. */ }
    }));
    // Collections live in a library of their own, and some only hold other collections, so judge each by the titles it leads to.
    const members = new Set(ids);
    try {
        await Promise.all((await list({ IncludeItemTypes: 'BoxSet' })).map(async set => {
            try {
                const inside = await list({ ParentId: set.Id, IncludeItemTypes: 'Movie,Series,Episode,Video', Limit: 200 });
                if (!inside.length || inside.some(item => members.has(item.Id))) ids.add(set.Id);
            } catch { complete = false; }
        }));
    } catch { complete = false; }
    return { ids, complete };
}

async function refresh() {
    const mine = ++ticket;
    const who = account();
    document.documentElement.classList.remove('jfgl-safe-on');
    if (!who) { setStyle(''); return; }
    const safe = readSafe(who.serverId, who.userId);
    if (!safe.on) { setStyle(''); return; }
    document.documentElement.classList.add('jfgl-safe-on');
    const rulesFor = (libraryIds, ids) => {
        // The libraries' own shelves and links, then every item from them.
        const rules = libraryIds.map(quote).filter(Boolean).flatMap(id => [
            `.sections .verticalSection:has(> .sectionTitleContainer a[href*="parentId=${id}" i])`,
            `.jfgl-ribbon-link[data-id="${id}"]`,
            `.card[data-id="${id}"]`
        ]).concat([...ids].map(quote).filter(Boolean)
            .map(id => `.card[data-id="${id}"],.jfgl-suggestion[href*="${id}"],.listItem[data-id="${id}"]`));
        return rules.length ? rules.join(',\n') + ' { display: none !important; }' : '';
    };
    // Last visit's list covers the wait for the server, and stays if the server never answers.
    const known = readCache('private', who.serverId, who.userId);
    const knownIds = Array.isArray(known?.ids) ? known.ids : [];
    setStyle(rulesFor(safe.locked ?? (Array.isArray(known?.libraries) ? known.libraries : []), knownIds));
    let libraries;
    try {
        const views = (await who.api.getUserViews({}, who.userId))?.Items ?? [];
        libraries = views.map(view => ({ id: view.Id, name: view.Name, type: view.CollectionType ?? '' })).filter(lib => !isComingSoon(lib));
    } catch { return; }
    if (mine !== ticket) return;
    const hidden = [...privateIds(libraries, safe)];
    if (!hidden.length) { setStyle(''); return; }
    setStyle(rulesFor(hidden, knownIds));
    const { ids, complete } = await scan(who, hidden);
    if (mine !== ticket || !readSafe(who.serverId, who.userId).on) return;
    if (!complete) for (const id of knownIds) ids.add(id);
    setStyle(rulesFor(hidden, ids));
    writeCache('private', who.serverId, who.userId, { libraries: hidden, ids: [...ids] });
}

// For pages that sort private collections apart. Answers from the saved list when there is one, because
// checking every collection takes seconds; the check then runs in the background for the next visit.
const checked = new Set();
export async function privateCollections() {
    const who = account();
    const none = { ids: new Set(), name: '', hidden: false };
    if (!who) return none;
    const known = readCache('private', who.serverId, who.userId);
    const hidden = readSafe(who.serverId, who.userId).on;
    // The filter itself keeps the list fresh while it is on.
    if (hidden && Array.isArray(known?.ids)) return { ...none, ids: new Set(known.ids), hidden };
    const libraries = ((await who.api.getUserViews({}, who.userId))?.Items ?? []).map(view => ({ id: view.Id, name: view.Name }));
    const covered = privateIds(libraries, readSafe(who.serverId, who.userId));
    const locked = libraries.filter(lib => covered.has(lib.id));
    if (!locked.length) return none;
    const wanted = locked.map(lib => lib.id);
    const name = locked.map(lib => lib.name).join(', ');
    const check = async () => {
        const { ids, complete } = await scan(who, wanted);
        if (complete) writeCache('private', who.serverId, who.userId, { libraries: wanted, ids: [...ids] });
        return ids;
    };
    if (Array.isArray(known?.ids) && known.libraries?.length === wanted.length && wanted.every(id => known.libraries.includes(id))) {
        const key = [who.serverId, who.userId, ...wanted].join();
        if (!checked.has(key)) {
            checked.add(key);
            void check().catch(() => {});
        }
        return { ids: new Set(known.ids), name, hidden };
    }
    return { ids: await check(), name, hidden };
}

export function installSafeFilter() {
    if (installed) return;
    installed = true;
    window.addEventListener(SAFE_EVENT, () => { void refresh(); });
    window.addEventListener('storage', event => { if (event.key?.startsWith('jfgl-safe:')) void refresh(); });
    Events.on(ServerConnections, 'localusersignedin', () => { void refresh(); });
    Events.on(ServerConnections, 'localusersignedout', () => { ticket++; setStyle(''); });
    void refresh();
}
