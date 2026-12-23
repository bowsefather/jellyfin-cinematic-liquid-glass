const actions = { details: 'link', play: 'play', resume: 'resume', more: 'menu' };

const text = value => typeof value === 'string' && value ? value : null;
const number = value => Number.isFinite(value) ? value : null;

function describe(item) {
    return Object.freeze({
        id: item.Id,
        type: item.Type,
        name: text(item.Name),
        year: number(item.ProductionYear),
        communityRating: number(item.CommunityRating),
        officialRating: text(item.OfficialRating),
        overview: text(item.Overview),
        runTimeTicks: number(item.RunTimeTicks),
        positionTicks: number(item.UserData?.PlaybackPositionTicks) ?? 0,
        localTrailerCount: number(item.LocalTrailerCount) ?? 0,
        favorite: typeof item.UserData?.IsFavorite === "boolean" ? item.UserData.IsFavorite : null
    });
}

export function createViewBridge({ apiClient, user, view, data, signal, nativeActions }) {
    const account = Object.freeze({ id: user.Id, serverId: apiClient.serverId() });
    const active = () => !signal.aborted && apiClient.getCurrentUserId() === account.id &&
        apiClient.serverId() === account.serverId;
    const playbackAllowed = () => active() && user.Policy?.EnableMediaPlayback === true;
    const allowed = new Map();
    const local = new Map();
    const listeners = new Set();
    const actionElements = new WeakMap();
    let title = null;
    let selectedCard = null;
    const visibleCard = (anchor, id) => active() && anchor?.isConnected && view.root.contains(anchor) &&
        anchor.matches('.card[data-id][data-type][data-serverid]') && anchor.dataset.id === id &&
        anchor.dataset.serverid === account.serverId && ['Movie', 'Series'].includes(anchor.dataset.type) &&
        !!anchor.getClientRects().length;
    const cardValid = card => card && visibleCard(card.anchor, card.item.Id) && !card.signal.aborted;
    const admitted = (itemId, anchor) => anchor ? (cardValid(selectedCard) && selectedCard.anchor === anchor && selectedCard.item.Id === itemId ? selectedCard.item : null) : allowed.get(itemId);
    let titleWork;

    async function request(run, fallback) {
        if (!active() || !data) return fallback;
        try {
            const result = await run();
            return active() ? result ?? fallback : fallback;
        } catch {
            return fallback;
        }
    }

    function accept(item) {
        if (!text(item?.Id) || (item.ServerId && item.ServerId !== account.serverId) || item.IsMissing ||
            item.IsPlaceHolder || item.LocationType === 'Virtual' ||
            !['Movie', 'Series'].includes(item.Type)) return false;
        allowed.set(item.Id, item);
        return true;
    }

    function setTitle(itemId, artwork = null) {
        titleWork?.abort();
        titleWork = itemId === null ? null : new AbortController();
        title = titleWork ? Object.freeze({ itemId, artwork, viewKey: view.key, signal: titleWork.signal }) : null;
        listeners.forEach(listener => {
            try { listener(title); } catch { /* Isolate the subscriber. */ }
        });
    }

    signal.addEventListener('abort', () => {
        allowed.clear();
        local.clear();
        selectedCard = null;
        listeners.clear();
        setTitle(null);
    }, { once: true });

    return Object.freeze({
        account,
        view,
        active,
        playbackAllowed,
        async getEligibleFeaturedItems({ limit = 24 } = {}) {
            const count = Math.max(1, Math.min(50, Math.floor(number(limit) ?? 24)));
            const items = await request(() => data.eligibleItems(account.id, count, signal), []);
            if (!active() || !Array.isArray(items)) return [];
            return items.filter(accept).map(describe);
        },
        async getLibraries() {
            const items = await request(() => data.libraries(account.id, signal), []);
            if (!active() || !Array.isArray(items)) return [];
            const skip = new Set(['music', 'books', 'livetv', 'playlists', 'photos', 'boxsets', 'folders', 'trailers']);
            return items.filter(view => text(view?.Id) && !skip.has(view.CollectionType ?? ''))
                .map(view => Object.freeze({ id: view.Id, name: text(view.Name) ?? 'Library', type: text(view.CollectionType) }));
        },
        // Re-admit items saved by this account on this browser so the banner can paint before the network answers.
        adoptCached(rawItems) {
            if (!active() || !Array.isArray(rawItems)) return [];
            return rawItems.map(item => item && typeof item === 'object' ? { ...item, MediaType: item.Type === 'Series' ? 'Unknown' : 'Video', IsFolder: item.Type === 'Series' } : null).filter(item => item && accept(item) &&
                (item.BackdropImageTags?.length || item.ImageTags?.Primary)).map(describe);
        },
        exportCached(ids) {
            return (Array.isArray(ids) ? ids : []).map(id => allowed.get(id)).filter(Boolean).map(item => ({
                Id: item.Id, ServerId: item.ServerId, Type: item.Type, Name: item.Name, ProductionYear: item.ProductionYear,
                CommunityRating: item.CommunityRating, OfficialRating: item.OfficialRating,
                Overview: typeof item.Overview === 'string' ? item.Overview.slice(0, 600) : undefined,
                RunTimeTicks: item.RunTimeTicks, LocalTrailerCount: item.LocalTrailerCount,
                UserData: item.UserData ? { PlaybackPositionTicks: item.UserData.PlaybackPositionTicks, IsFavorite: item.UserData.IsFavorite } : undefined,
                BackdropImageTags: item.BackdropImageTags?.slice(0, 1),
                ImageTags: item.ImageTags ? { Primary: item.ImageTags.Primary, Logo: item.ImageTags.Logo } : undefined
            }));
        },
        async getCarouselItems(libraryIds, { limit = 10 } = {}) {
            const ids = Array.isArray(libraryIds) ? libraryIds.filter(id => text(id)) : [];
            if (!ids.length || !data?.latestItems) return [];
            const count = Math.max(1, Math.min(20, Math.floor(number(limit) ?? 10)));
            const items = await request(() => data.latestItems(account.id, ids, count, signal), null);
            if (!active()) return [];
            if (!Array.isArray(items)) return null; // The request failed; the caller decides what to keep.
            return items.filter(item => accept(item) && (item.BackdropImageTags?.length || item.ImageTags?.Primary))
                .slice(0, count).map(describe);
        },
        async getPreviewStream(itemId, workSignal, anchor) {
            const ok = () => playbackAllowed() && !workSignal?.aborted && (anchor
                ? anchor.isConnected && view.root.contains(anchor) && anchor.dataset.id === itemId && anchor.dataset.serverid === account.serverId &&
                    ['Movie', 'Episode', 'Video', 'MusicVideo'].includes(anchor.dataset.type)
                : allowed.has(itemId));
            if (!ok() || !data?.previewSource) return null;
            let id = itemId;
            // A series slide previews its newest episode on disk.
            if (!anchor && allowed.get(itemId)?.Type === 'Series') {
                id = await request(() => data.latestEpisodeId?.(account.id, itemId, workSignal), null);
                if (!id || !ok()) return null;
            }
            const source = await request(() => data.previewSource(account.id, id, workSignal), null);
            if (!source) return null;
            if (!ok()) { source.stop(); return null; }
            let Hls = null;
            try { Hls = await data.loadHls(); } catch { Hls = null; }
            if (!ok()) { source.stop(); return null; }
            return Object.freeze({ url: source.url, stop: source.stop, startSeconds: source.startSeconds ?? 0, direct: source.direct ?? null, Hls });
        },
        async getTrickplay(anchor, workSignal) {
            const id = anchor?.dataset?.id;
            const videoCard = () => active() && anchor?.isConnected && view.root.contains(anchor) && anchor.dataset.id === id &&
                anchor.dataset.serverid === account.serverId && ['Movie', 'Episode', 'Video', 'MusicVideo'].includes(anchor.dataset.type);
            if (!workSignal || workSignal.aborted || !playbackAllowed() || !videoCard() || !data?.trickplay) return null;
            const result = await request(() => data.trickplay(account.id, id, workSignal), null);
            if (workSignal.aborted || !videoCard() || !result?.info || result.item?.Id !== id) return null;
            const { Width, Height, TileWidth, TileHeight, ThumbnailCount, Interval } = result.info;
            if (![Width, Height, TileWidth, TileHeight, ThumbnailCount].every(n => Number.isFinite(n) && n > 0)) return null;
            return Object.freeze({ width: Width, height: Height, tileWidth: TileWidth, tileHeight: TileHeight,
                count: ThumbnailCount, interval: Interval, url: index => result.url(index) });
        },
        async getMetadata(itemId) {
            const entry = active() && allowed.get(itemId);
            if (!entry) return null;
            const item = await request(() => data.metadata(account.id, itemId, signal), null);
            if (!active() || allowed.get(itemId) !== entry) return null;
            if (item?.Id === itemId && accept(item)) return describe(item);
            allowed.delete(itemId);
            if (title?.itemId === itemId) setTitle(null);
            return null;
        },
        async getCardMetadata(anchor, workSignal) {
            const id = anchor?.dataset?.id;
            selectedCard = null;
            if (!workSignal || workSignal.aborted || !visibleCard(anchor,id)) return null;
            const item = await request(() => data.metadata(account.id,id,workSignal),null);
            if (workSignal.aborted || !visibleCard(anchor,id) || item?.Id !== id || item.Type !== anchor.dataset.type ||
                (item.ServerId && item.ServerId !== account.serverId) || item.IsMissing || item.IsPlaceHolder || item.LocationType === 'Virtual') return null;
            selectedCard = {anchor,item,signal:workSignal};
            return describe(item);
        },
        async setCardFavorite(anchor, value) {
            const item = admitted(anchor?.dataset?.id,anchor);
            if (!active() || !item || typeof value !== 'boolean' || typeof item.UserData?.IsFavorite !== 'boolean' || !data?.favorite) return null;
            const result = await request(() => data.favorite(account.id,item.Id,value),null);
            if (!cardValid(selectedCard) || selectedCard.item !== item || typeof result?.IsFavorite !== 'boolean') return null;
            item.UserData.IsFavorite = result.IsFavorite;
            return result.IsFavorite;
        },
        async getLocalTrailers(itemId) {
            if (!playbackAllowed() || !allowed.has(itemId)) return [];
            const trailers = await request(() => data.localTrailers(account.id, itemId, signal), []);
            if (!playbackAllowed() || !allowed.has(itemId) || !Array.isArray(trailers)) return [];
            const filtered = trailers.filter(item => text(item?.Id) && item.MediaType === 'Video' &&
                (!item.ServerId || item.ServerId === account.serverId) &&
                !item.IsMissing && !item.IsPlaceHolder && !['Virtual', 'Remote'].includes(item.LocationType) && !item.IsRemote &&
                !/^(?:[a-z][a-z0-9+.-]*:\/\/|\/\/)/i.test(item.Path ?? ''));
            local.set(itemId, new Set(filtered.map(item => item.Id)));
            return filtered.map(item => Object.freeze({ id: item.Id, name: text(item.Name), runTimeTicks: number(item.RunTimeTicks) }));
        },
        async getTrailerStream(itemId, trailerId) {
            if (!playbackAllowed() || !allowed.has(itemId) || !local.get(itemId)?.has(trailerId) || title?.itemId !== itemId) return null;
            const selected = title;
            const url = await request(() => data.trailerUrl(account.id, trailerId, selected.signal), null);
            return playbackAllowed() && title === selected && !selected.signal.aborted ? url : null;
        },
        mediaBusy() {
            try { return !active() || !data?.mediaBusy || Boolean(data.mediaBusy()); } catch { return true; }
        },
        onMediaStart(listener) {
            return active() && data?.onMediaStart ? data.onMediaStart(listener) : () => {};
        },
        getArtwork(itemId, { type = 'Backdrop', maxWidth, anchor } = {}) {
            const item = active() && admitted(itemId,anchor);
            if (!item || !data || !['Backdrop', 'Logo', 'Primary'].includes(type)) return null;
            const revision = text(type === 'Backdrop' ? item.BackdropImageTags?.[0] : item.ImageTags?.[type]);
            if (!revision) return null;
            try {
                const url = text(data.artworkUrl(itemId, type, revision, maxWidth));
                return url ? Object.freeze({ url, type, revision }) : null;
            } catch {
                return null;
            }
        },
        selectTitle(itemId) {
            if (!active() || (itemId !== null && !allowed.has(itemId))) return null;
            const artwork = itemId === null ? null : this.getArtwork(itemId) ??
                this.getArtwork(itemId, { type: 'Primary' });
            setTitle(itemId, artwork);
            return title;
        },
        getTitle() {
            return active() ? title : null;
        },
        onTitleChange(listener) {
            if (!active()) return () => {};
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
        bindAction(element, itemId, action, anchor) {
            const item = active() && admitted(itemId,anchor);
            if (!nativeActions || !item || !Object.prototype.hasOwnProperty.call(actions, action) ||
                (['play','resume'].includes(action) && !playbackAllowed())) return false;
            const attributes = {
                'data-id': itemId,
                'data-serverid': account.serverId,
                'data-type': item.Type,
                'data-mediatype': item.MediaType ?? 'Unknown',
                'data-isfolder': String(item.IsFolder === true),
                'data-positionticks': String(action === 'resume' ? describe(item).positionTicks : 0),
                'data-context': anchor?.dataset.context ?? (view.kind === 'home' ? 'home' : ''),
                'data-action': actions[action]
            };
            element.classList.add('itemAction');
            for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
            if (anchor?.dataset.parentid) element.setAttribute('data-parentid',anchor.dataset.parentid);
            if (action === 'more') element.setAttribute('data-playoptions','false'); // no detached-card play-all/queue semantics
            actionElements.set(element, { itemId, action, anchor });
            return true;
        },
        allowsAction(element) {
            const binding = actionElements.get(element);
            return active() && !!binding && !!admitted(binding.itemId,binding.anchor) &&
                (!['play','resume'].includes(binding.action) || playbackAllowed());
        }
    });
}
