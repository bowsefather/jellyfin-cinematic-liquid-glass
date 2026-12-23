// Settings > Home: the private-libraries switch and the list of libraries it covers. Applies at once, on this browser only.
import ServerConnections from 'lib/jellyfin-apiclient/ServerConnections';

import { readSafe, writeSafe, privateIds, guessPrivate, isComingSoon, SAFE_EVENT } from './prefs.mjs';

function node(tag, className, text) {
    const item = document.createElement(tag);
    if (className) item.className = className;
    if (text) item.textContent = text;
    return item;
}

function check(label, checked, onChange, className = '') {
    const row = node('label', 'jfgl-switch-row ' + className);
    const box = node('input', 'jfgl-switch');
    box.type = 'checkbox';
    box.checked = checked;
    box.addEventListener('change', onChange);
    row.append(node('span', null, label), box);
    return { row, box };
}

export async function showSafeSettings(page, userId) {
    const api = ServerConnections.currentApiClient();
    if (!page || !api || api.getCurrentUserId() !== userId) return;
    const serverId = api.serverId();
    const views = (await api.getUserViews({}, userId))?.Items ?? [];
    const libraries = views.map(view => ({ id: view.Id, name: view.Name, type: view.CollectionType ?? '' }))
        .filter(lib => !isComingSoon(lib) && lib.type !== 'boxsets' && lib.type !== 'playlists');
    if (!page.isConnected || !libraries.length) return;
    for (const old of page.querySelectorAll('.jfgl-safe-panel')) old.remove();
    const safe = readSafe(serverId, userId);
    const covered = privateIds(libraries, safe);
    const panel = node('section', 'jfgl-safe-panel');
    panel.append(node('h2', 'sectionTitle', 'Private libraries'));
    const save = () => {
        const chosen = boxes.filter(({ box }) => box.checked).map(({ id }) => id);
        const guessed = libraries.filter(guessPrivate).map(lib => lib.id);
        const same = chosen.length === guessed.length && chosen.every(id => guessed.includes(id));
        writeSafe(serverId, userId, { on: main.box.checked, locked: same ? null : chosen });
    };
    const main = check('Hide private libraries', safe.on, save, 'jfgl-switch-main');
    panel.append(main.row, node('p', 'fieldDescription', 'Removes the libraries below from the banner, top bar, Home, Collections and search in this browser.'));
    const list = node('div', 'jfgl-safe-list');
    const boxes = libraries.map(lib => {
        const entry = check(lib.name, covered.has(lib.id), save);
        list.append(entry.row);
        return { ...entry, id: lib.id };
    });
    panel.append(node('h3', 'jfgl-safe-subtitle', 'Libraries treated as private'), list);
    // Which libraries feed the Home banner. Same store as the banner's own chooser on desktop.
    const bannerKey = `jfgl-carousel-excluded:${serverId}:${userId}`;
    const readOff = () => { try { return new Set(JSON.parse(window.localStorage.getItem(bannerKey) ?? '[]')); } catch { return new Set(); } };
    const banner = node('section', 'jfgl-safe-panel');
    banner.append(node('h2', 'sectionTitle', 'Home banner'), node('p', 'fieldDescription', 'The banner shows the newest titles from these libraries.'));
    const bannerList = node('div', 'jfgl-safe-list');
    for (const lib of libraries) {
        const entry = check(lib.name, !readOff().has(lib.id), () => {
            const off = readOff();
            if (entry.box.checked) off.delete(lib.id); else off.add(lib.id);
            try { window.localStorage.setItem(bannerKey, JSON.stringify([...off])); } catch { /* Private mode. */ }
            window.dispatchEvent(new CustomEvent(SAFE_EVENT));
        });
        bannerList.append(entry.row);
    }
    banner.append(bannerList);
    page.append(banner, panel);
}
