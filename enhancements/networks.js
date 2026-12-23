// TV Networks: the studios behind most of the library get a picture tile; the rest become a compact list.
import { appRouter } from 'components/router/appRouter';
import layoutManager from 'components/layoutManager';

import { image, make } from './collections.js';
import { enabled, flags } from './config.mjs';

const MOST_TILES = 24;
const rated = (a, b) => (b.CommunityRating ?? 0) - (a.CommunityRating ?? 0);
const count = shows => shows.length === 1 ? shows[0].Name : `${shows.length} shows`;

function link(studio, parentId, className) {
    const node = make('a', className);
    node.href = appRouter.getRouteUrl({ Type: 'Studio', Id: studio.Id, ServerId: studio.ServerId }, { parentId });
    return node;
}

function tile(apiClient, { studio, shows }, parentId, used) {
    const node = make('div', 'jfgl-collection jfgl-network');
    const art = make('div', 'jfgl-collection-art');
    const fan = make('div', 'jfgl-collection-fan');
    const words = make('div', 'jfgl-collection-words');
    // Regional channels often share the same few shows, so prefer the pictures seen least so far.
    const seen = kind => show => used.get(kind + show.Id) ?? 0;
    const fresh = (kind, list) => list.sort((a, b) => seen(kind)(a) - seen(kind)(b) || rated(a, b));
    const use = (kind, show) => used.set(kind + show.Id, seen(kind)(show) + 1);
    const [lead] = fresh('still', shows.filter(show => show.BackdropImageTags?.length));
    if (lead) {
        use('still', lead);
        art.append(image(apiClient, lead, 'Backdrop', 1000, 'jfgl-collection-still'));
    }
    fan.append(...fresh('poster', shows.filter(show => show.ImageTags?.Primary)).slice(0, 3).map(show => {
        use('poster', show);
        return image(apiClient, show, 'Primary', 260, 'jfgl-collection-poster');
    }));
    const logo = image(apiClient, studio, 'Thumb', 320, 'jfgl-network-logo');
    words.append(make('span', 'jfgl-collection-name', studio.Name),
        make('span', 'jfgl-collection-facts', count(shows)));
    const open = link(studio, parentId, 'jfgl-collection-open');
    open.setAttribute('aria-label', studio.Name);
    art.append(fan, ...(logo ? [logo] : []), words, open);
    node.append(art);
    return node;
}

function row(apiClient, { studio, shows }, parentId) {
    const node = link(studio, parentId, 'jfgl-network-row');
    const holder = make('span', 'jfgl-network-poster');
    const poster = image(apiClient, shows[0], 'Primary', 120, null);
    if (poster) holder.append(poster);
    const words = make('span', 'jfgl-network-words');
    words.append(make('span', 'jfgl-network-name', studio.Name), make('span', 'jfgl-network-show', count(shows)));
    node.append(holder, words);
    return node;
}

// Returns false when the stock cards should be used instead.
export async function renderNetworks(container, apiClient, parentId, studios) {
    if (!enabled || !flags.rows || layoutManager.tv || !studios.length) return false;
    let series;
    try {
        series = (await apiClient.getItems(apiClient.getCurrentUserId(), {
            ParentId: parentId, IncludeItemTypes: 'Series', Recursive: true, SortBy: 'SortName', Fields: 'Studios',
            ImageTypeLimit: 1, EnableImageTypes: 'Primary,Backdrop', EnableUserData: false
        }))?.Items ?? [];
    } catch { return false; }
    const shows = new Map();
    for (const show of series) {
        for (const id of new Set((show.Studios ?? []).map(studio => studio.Id))) {
            if (!shows.has(id)) shows.set(id, []);
            shows.get(id).push(show);
        }
    }
    const entries = studios.filter(studio => shows.has(studio.Id)).map(studio => ({ studio, shows: shows.get(studio.Id) }));
    if (!entries.length) return false;
    const logo = entry => Number(Boolean(entry.studio.ImageTags?.Thumb));
    const main = entries.filter(entry => entry.shows.length > 1 || logo(entry))
        .sort((a, b) => b.shows.length - a.shows.length || logo(b) - logo(a) || a.studio.Name.localeCompare(b.studio.Name))
        .slice(0, MOST_TILES);
    const rest = entries.filter(entry => !main.includes(entry));
    const used = new Map();
    const nodes = [];
    if (main.length) {
        const grid = make('div', 'jfgl-network-grid');
        grid.append(...main.map(entry => tile(apiClient, entry, parentId, used)));
        nodes.push(grid);
    }
    if (rest.length) {
        const list = make('div', 'jfgl-network-list');
        list.append(...rest.map(entry => row(apiClient, entry, parentId)));
        nodes.push(...(main.length ? [make('h2', 'jfgl-network-heading', 'More studios')] : []), list);
    }
    container.classList.add('jfgl-networks');
    container.replaceChildren(...nodes);
    return true;
}
