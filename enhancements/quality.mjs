// Sort by bitrate or dynamic range, and filter HDR from SDR. The server has no HDR query and no bitrate for a
// series, so these choices fetch the whole list once and order it here. Everything else passes straight through.

// Both ids are sort orders the server accepts, so a stock client can still read a saved choice.
export const BITRATE = 'VideoBitRate,SortName';
export const RANGE = 'VideoBitRate,OfficialRating';
export const qualitySorts = [{ name: 'Bitrate', id: BITRATE }, { name: 'HDR / SDR', id: RANGE }];
const isQualitySort = sort => sort === BITRATE || sort === RANGE;

const NAMES = ['SDR', 'HLG', 'HDR10', 'HDR10+', 'Dolby Vision'];
function rank(stream) {
    const type = String(stream?.VideoRangeType ?? '').toUpperCase();
    if (type.startsWith('DOVI')) return 4;
    if (type === 'HDR10PLUS') return 3;
    if (type === 'HDR10' || String(stream?.VideoRange ?? '').toUpperCase() === 'HDR') return 2;
    return type === 'HLG' ? 1 : 0;
}

// { bitrate, range } of a film or episode, or null when there is no file to judge.
export function measure(item) {
    let best = null;
    for (const source of item?.MediaSources ?? []) {
        const picture = source.MediaStreams?.find(stream => stream.Type === 'Video');
        if (!picture && !source.Bitrate) continue;
        const found = { bitrate: source.Bitrate || picture?.BitRate || 0, range: rank(picture) };
        if (!best || found.bitrate > best.bitrate) best = found;
    }
    return best;
}

export function describe(quality, average = false) {
    if (!quality) return '';
    const mbps = quality.bitrate / 1e6;
    const rate = mbps ? `${mbps >= 10 ? Math.round(mbps) : mbps.toFixed(1)} Mbps` : '';
    return [rate && average ? `${rate} avg` : rate, NAMES[quality.range]].filter(Boolean).join(' · ');
}

const matches = (quality, wanted) => !!quality && wanted.some(kind =>
    kind === 'HDR' ? quality.range > 0 : kind === 'DV' ? quality.range === 4 : quality.range === 0);

export function arrange(items, { SortBy, SortOrder, range }) {
    let list = items;
    const wanted = String(range || '').split(',').filter(Boolean);
    if (wanted.length) list = list.filter(item => matches(item.jfglQuality, wanted));
    if (!isQualitySort(SortBy)) return list;
    const way = SortOrder === 'Descending' ? -1 : 1;
    return list.slice().sort((a, b) => {
        const x = a.jfglQuality, y = b.jfglQuality;
        if (!x || !y) return (x ? 0 : 1) - (y ? 0 : 1); // Titles without a file always come last.
        const byRange = SortBy === RANGE ? x.range - y.range : 0;
        return (byRange || x.bitrate - y.bitrate) * way || String(a.SortName ?? a.Name).localeCompare(String(b.SortName ?? b.Name));
    });
}

// A series is as good as the average of its episodes, and counts as HDR when any of them is.
export function bySeries(episodes) {
    const all = new Map();
    for (const episode of episodes) {
        const quality = measure(episode);
        if (!quality || !episode.SeriesId) continue;
        const sum = all.get(episode.SeriesId) ?? { bitrate: 0, range: 0, count: 0 };
        sum.bitrate += quality.bitrate;
        sum.range = Math.max(sum.range, quality.range);
        sum.count++;
        all.set(episode.SeriesId, sum);
    }
    return new Map([...all].map(([id, { bitrate, range, count }]) => [id, { bitrate: bitrate / count, range }]));
}

const kept = new Map();
function seriesQuality(apiClient, userId, parentId) {
    const key = [apiClient.serverId(), userId, parentId].join();
    if (!kept.has(key)) {
        const work = apiClient.getItems(userId, {
            ParentId: parentId, IncludeItemTypes: 'Episode', Recursive: true, IsMissing: false, Fields: 'MediaSources',
            EnableImages: false, EnableUserData: false
        }).then(result => bySeries(result.Items));
        kept.set(key, work);
        work.catch(() => kept.delete(key));
        window.setTimeout(() => kept.delete(key), 300000);
    }
    return kept.get(key);
}

export async function getQualityItems(apiClient, userId, query) {
    const { jfglRange: range, ...plain } = query;
    if (!range && !isQualitySort(plain.SortBy)) return apiClient.getItems(userId, plain);
    const { StartIndex = 0, Limit, ...whole } = plain;
    const series = whole.IncludeItemTypes === 'Series';
    if (!series) whole.Fields = `${whole.Fields},MediaSources`;
    if (isQualitySort(whole.SortBy)) Object.assign(whole, { SortBy: 'SortName', SortOrder: 'Ascending' });
    const [result, averages] = await Promise.all([
        apiClient.getItems(userId, whole),
        series ? seriesQuality(apiClient, userId, whole.ParentId) : null
    ]);
    for (const item of result.Items) item.jfglQuality = series ? averages.get(item.Id) ?? null : measure(item);
    const items = arrange(result.Items, { SortBy: plain.SortBy, SortOrder: plain.SortOrder, range });
    return { ...result, StartIndex, TotalRecordCount: items.length, Items: Limit ? items.slice(StartIndex, StartIndex + Limit) : items };
}

// The best comes first when a quality order is picked; the order can still be flipped in the same menu.
const lastSort = new WeakMap();
export function preferBestFirst(query, dialog = document) {
    const before = lastSort.get(query);
    lastSort.set(query, query.SortBy);
    if (!isQualitySort(query.SortBy) || isQualitySort(before) || before === undefined) return;
    query.SortOrder = 'Descending';
    const radio = dialog.querySelector('.dialog.opened .menuSortOrder[value="Descending"]');
    if (radio) radio.checked = true;
}
export function watchSort(query) { lastSort.set(query, query.SortBy); }

export function labelQuality(container, items) {
    for (const item of items) {
        if (!item.jfglQuality) continue;
        const text = describe(item.jfglQuality, item.Type === 'Series');
        for (const card of container.querySelectorAll(`[data-id="${CSS.escape(item.Id)}"]:is(.card, .listItem)`)) {
            const label = document.createElement('div');
            label.textContent = text;
            const lines = card.querySelectorAll('.cardText');
            const body = card.querySelector('.listItemBody');
            if (lines.length) {
                label.className = 'cardText cardTextCentered jfgl-quality';
                lines[lines.length - 1].after(label);
            } else if (body) {
                label.className = 'secondary listItemBodyText jfgl-quality';
                body.append(label);
            }
        }
    }
}
