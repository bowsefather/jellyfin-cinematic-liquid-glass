// Extra Home shelves: "Because you watched…" recommendations and a Coming soon row.
// They use the native section machinery, so cards, focus, menus and playback stay stock.
import cardBuilder from 'components/cardbuilder/cardBuilder';
import { getBackdropShape, getPortraitShape } from 'components/cardbuilder/utils/shape';
import layoutManager from 'components/layoutManager';

import { enabled, flags } from './config.mjs';
import { readSafe, privateIds, isComingSoon } from './prefs.mjs';

const MOVIE_ROWS = 2;
const FIELDS = 'PrimaryImageAspectRatio,MediaSourceCount,DateCreated';
const IMAGES = { EnableImageTypes: 'Primary,Backdrop,Thumb', ImageTypeLimit: 1 };

function headingFor(category) {
    const name = category?.BaselineItemName;
    switch (category?.RecommendationType) {
        case 'SimilarToRecentlyPlayed': return name ? `Because you watched ${name}` : 'Picked for you';
        case 'SimilarToLikedItem': return name ? `Because you liked ${name}` : 'Picked for you';
        case 'HasDirectorFromRecentlyPlayed':
        case 'HasLikedDirector': return name ? `Directed by ${name}` : 'Picked for you';
        case 'HasActorFromRecentlyPlayed':
        case 'HasLikedActor': return name ? `Starring ${name}` : 'Picked for you';
        default: return 'Picked for you';
    }
}

function sectionHtml(enableOverflow) {
    let html = '<div class="sectionTitleContainer sectionTitleContainer-cards padded-left"><h2 class="sectionTitle sectionTitle-cards"></h2></div>';
    if (enableOverflow) {
        html += '<div is="emby-scroller" class="padded-top-focusscale padded-bottom-focusscale" data-centerfocus="true">';
        html += '<div is="emby-itemscontainer" class="itemsContainer scrollSlider focuscontainer-x" data-monitor="markplayed"></div></div>';
    } else {
        html += '<div is="emby-itemscontainer" class="itemsContainer padded-left padded-right vertical-wrap focuscontainer-x" data-monitor="markplayed"></div>';
    }
    return html;
}

// Fetch everything once per Home render; each shelf takes its slot.
function createSource(apiClient, userId) {
    let promise;
    const getJson = (path, params) => apiClient.getJSON(apiClient.getUrl(path, params));
    async function load() {
        const views = (await apiClient.getUserViews({}, userId))?.Items ?? [];
        const libraries = views.map(view => ({ id: view.Id, name: view.Name, type: view.CollectionType ?? '' }));
        const safe = readSafe(apiClient.serverId(), userId);
        const locked = privateIds(libraries, safe);
        // Recommendations never draw from private libraries, whether or not they are hidden right now.
        const movieLibraries = libraries.filter(lib => lib.type === 'movies' && !locked.has(lib.id) && !isComingSoon(lib));
        const coming = libraries.find(isComingSoon);

        const movieRows = (await Promise.all(movieLibraries.map(lib => getJson('Movies/Recommendations', {
            userId, parentId: lib.id, categoryLimit: MOVIE_ROWS, itemLimit: 16, Fields: FIELDS, ...IMAGES
        }).catch(() => [])))).flat().filter(row => row?.Items?.length >= 4);

        let seriesRow = null;
        try {
            // Watch history and "similar" titles span the whole server, so take the private libraries' series out of both.
            const kept = new Set((await Promise.all(libraries.filter(lib => locked.has(lib.id)).map(lib => getJson(`Users/${userId}/Items`, {
                ParentId: lib.id, Recursive: true, IncludeItemTypes: 'Series', EnableImages: false, EnableUserData: false
            })))).flatMap(result => result?.Items ?? []).map(item => item.Id));
            const played = await getJson(`Users/${userId}/Items`, {
                IncludeItemTypes: 'Episode', Recursive: true, SortBy: 'DatePlayed', SortOrder: 'Descending',
                Filters: 'IsPlayed', Limit: 60, Fields: 'SeriesId', EnableImages: false, EnableUserData: false
            });
            const seen = new Set();
            for (const episode of played?.Items ?? []) {
                if (!episode.SeriesId || seen.has(episode.SeriesId) || kept.has(episode.SeriesId)) continue;
                seen.add(episode.SeriesId);
                const similar = await getJson(`Items/${episode.SeriesId}/Similar`, { userId, Limit: 16, Fields: FIELDS });
                const items = (similar?.Items ?? []).filter(item => item.Type === 'Series' && !kept.has(item.Id) && !item.UserData?.Played);
                if (items.length >= 4) { seriesRow = { title: `Because you watched ${episode.SeriesName}`, items }; break; }
                if (seen.size >= 3) break;
            }
        } catch { /* No series row. */ }

        let comingRow = null;
        if (coming) {
            try {
                const result = await getJson(`Users/${userId}/Items`, {
                    ParentId: coming.id, Recursive: true, IncludeItemTypes: 'Movie', SortBy: 'PremiereDate,SortName',
                    SortOrder: 'Ascending', Fields: `${FIELDS},PremiereDate`, ...IMAGES
                });
                if (result?.Items?.length) comingRow = { title: 'Coming soon', items: result.Items };
            } catch { /* No Coming soon row. */ }
        }

        const rows = movieRows.slice(0, MOVIE_ROWS).map(row => ({ title: headingFor(row), items: row.Items, kind: 'movie' }));
        if (seriesRow) rows.splice(1, 0, { ...seriesRow, kind: 'series' });
        return { rows: rows.slice(0, 3), coming: comingRow };
    }
    return () => (promise ??= load().catch(() => ({ rows: [], coming: null })));
}

function attach(elem, fetchRow, htmlFor, enableOverflow) {
    elem.classList.add('hide');
    elem.innerHTML = sectionHtml(enableOverflow);
    const title = elem.querySelector('.sectionTitle');
    const container = elem.querySelector('.itemsContainer');
    if (!container) return;
    let current = null;
    container.fetchData = () => fetchRow().then(row => {
        current = row;
        if (title) title.textContent = row?.title ?? '';
        return row?.items ?? [];
    });
    container.getItemsHtml = items => htmlFor(items, current);
    container.parentContainer = elem;
}

export function addRows(sectionsElem, apiClient, user, { enableOverflow = true } = {}) {
    if (!enabled || flags.rows === false || layoutManager.tv) return;
    const userId = user?.Id || apiClient?.getCurrentUserId();
    if (!sectionsElem || !userId) return;
    const source = createSource(apiClient, userId);

    const made = [];
    const make = (kind, n) => {
        const elem = sectionsElem.ownerDocument.createElement('div');
        elem.className = `verticalSection jfgl-row jfgl-row-${kind}`;
        elem.dataset.jfglSection = `jfgl-${kind}${n ?? ''}`;
        made.push(elem);
        return elem;
    };
    const portrait = (items, row) => cardBuilder.getCardsHtml({
        items, shape: getPortraitShape(enableOverflow), showTitle: true, showYear: true, centerText: true,
        overlayPlayButton: row?.kind !== 'series', overlayText: false, lazy: true, context: 'home', allowBottomPadding: !enableOverflow
    });
    for (let n = 0; n < 3; n++) attach(make('recs', n), () => source().then(data => data.rows[n] ?? null), portrait, enableOverflow);
    attach(make('coming'), () => source().then(data => data.coming), (items) => cardBuilder.getCardsHtml({
        items, shape: getBackdropShape(enableOverflow), preferThumb: true, showTitle: true, showPremiereDate: true,
        centerText: true, overlayPlayButton: true, overlayText: false, lazy: true, context: 'home', allowBottomPadding: !enableOverflow
    }), enableOverflow);

    // Recommendations sit straight after Continue Watching / Next Up; Coming soon follows them.
    const anchors = [...sectionsElem.querySelectorAll(':scope > [data-jfgl-section]')]
        .filter(el => ['resume', 'nextup'].includes(el.dataset.jfglSection));
    const after = anchors.at(-1);
    if (after) after.after(...made);
    else sectionsElem.prepend(...made);
}
