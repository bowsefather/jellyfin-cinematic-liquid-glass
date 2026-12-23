// Collection tiles built from the films inside: a wide still, a fan of posters, the name and what it holds.
import { enabled, flags } from './config.mjs';
import { privateCollections } from './safe.js';

export const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
};

export function image(apiClient, item, type, maxWidth, className) {
    const tag = type === 'Backdrop' ? item.BackdropImageTags?.[0] : item.ImageTags?.[type];
    if (!tag) return null;
    const img = make('img', className);
    img.alt = '';
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';
    img.addEventListener('load', () => img.classList.add('is-ready'), { once: true });
    img.addEventListener('error', () => img.remove(), { once: true });
    img.src = apiClient.getScaledImageUrl(item.Id, { type, tag, maxWidth });
    return img;
}

async function fill(apiClient, set, tile, art, fan, facts, used) {
    const own = image(apiClient, set, 'Backdrop', 1000, 'jfgl-collection-still');
    let films = [];
    try {
        films = (await apiClient.getItems(apiClient.getCurrentUserId(), {
            ParentId: set.Id, CollapseBoxSetItems: false, SortBy: 'PremiereDate,SortName', SortOrder: 'Ascending', Limit: 100,
            ImageTypeLimit: 1, EnableImageTypes: 'Primary,Backdrop', Fields: 'PrimaryImageAspectRatio'
        }))?.Items ?? [];
    } catch { /* Name-only tile. */ }
    if (!tile.isConnected) return;
    const years = films.map(film => film.ProductionYear).filter(Boolean);
    const span = years.length ? [Math.min(...years), Math.max(...years)] : [];
    facts.textContent = [films.length ? `${films.length} ${films.length === 1 ? 'title' : 'titles'}` : '',
        span.length ? (span[0] === span[1] ? span[0] : `${span[0]} – ${span[1]}`) : ''].filter(Boolean).join('  ·  ');
    const best = films.slice().sort((a, b) => (b.CommunityRating ?? 0) - (a.CommunityRating ?? 0));
    // A film can sit in two collections; give each tile its own picture where possible.
    const pictured = best.filter(film => film.BackdropImageTags?.length);
    const lead = pictured.find(film => !used.has(film.Id)) ?? pictured[0];
    if (lead) used.add(lead.Id);
    const still = own ?? (lead && image(apiClient, lead, 'Backdrop', 1000, 'jfgl-collection-still'));
    if (still) art.prepend(still);
    const posters = best.filter(film => film.ImageTags?.Primary).slice(0, 3);
    fan.replaceChildren(...posters.map(film => image(apiClient, film, 'Primary', 260, 'jfgl-collection-poster')));
}

function tileFor(apiClient, set, used) {
    const tile = make('div', 'card jfgl-collection');
    Object.assign(tile.dataset, { id: set.Id, serverid: set.ServerId, type: 'BoxSet', isfolder: 'true', context: 'movies' });
    const art = make('div', 'jfgl-collection-art');
    const fan = make('div', 'jfgl-collection-fan');
    const words = make('div', 'jfgl-collection-words');
    const facts = make('span', 'jfgl-collection-facts');
    words.append(make('span', 'jfgl-collection-name', set.Name), facts);
    const open = make('button', 'jfgl-collection-open itemAction');
    open.type = 'button';
    open.dataset.action = 'link';
    open.setAttribute('aria-label', set.Name);
    const play = make('button', 'jfgl-collection-play itemAction');
    play.type = 'button';
    play.dataset.action = 'play';
    play.title = 'Play all';
    play.setAttribute('aria-label', `Play all of ${set.Name}`);
    art.append(fan, words, open, play);
    tile.append(art);
    requestAnimationFrame(() => { void fill(apiClient, set, tile, art, fan, facts, used); });
    return tile;
}

export function renderCollections(container, items, apiClient) {
    if (!enabled || !flags.rows) return false;
    const used = new Set();
    const draw = (sets, locked) => {
        const nodes = sets.map(set => tileFor(apiClient, set, used));
        if (locked?.sets.length) {
            // Private sets can outnumber the rest, so they wait in a closed group of their own.
            const group = make('details', 'jfgl-collection-more');
            const summary = make('summary', null, locked.name);
            summary.append(make('span', null, String(locked.sets.length)));
            const inner = make('div', 'jfgl-collection-grid itemsContainer');
            group.append(summary, inner);
            group.addEventListener('toggle', () => {
                if (group.open && !inner.childElementCount) inner.append(...locked.sets.map(set => tileFor(apiClient, set, used)));
            });
            nodes.push(group);
        }
        container.replaceChildren(...nodes);
    };
    const ticket = container.jfglTicket = {};
    container.replaceChildren();
    void privateCollections().then(({ ids, name, hidden }) => {
        if (container.jfglTicket !== ticket) return;
        draw(items.filter(set => !ids.has(set.Id)), hidden ? null : { name, sets: items.filter(set => ids.has(set.Id)) });
    }, () => { if (container.jfglTicket === ticket) draw(items); });
    return true;
}
