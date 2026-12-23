import { getImageApi } from '@jellyfin/sdk/lib/utils/api/image-api';
import { getLibraryApi } from '@jellyfin/sdk/lib/utils/api/library-api';
import { getUserViewApi } from '@jellyfin/sdk/lib/utils/api/user-view-api';

import { playbackManager } from 'components/playback/playbackmanager';
import Events from 'utils/events';
import { queryClient } from 'utils/query/queryClient';

import ServerConnections from 'lib/jellyfin-apiclient/ServerConnections';

const localHost = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[?::1|[^.]+$|.+\.local$)/i;
const probes = {
    h264: 'video/mp4; codecs="avc1.640029"',
    hevc: 'video/mp4; codecs="hvc1.2.4.L150.B0"',
    av1: 'video/mp4; codecs="av01.0.08M.10"',
    vp9: 'video/webm; codecs="vp9"'
};
const isPhone = () => document.documentElement.classList.contains('layout-mobile');
// Playing the file itself skips the server's encoder, which is most of the wait before a preview starts.
function canPlayDirect(source, address) {
    try {
        const video = document.createElement('video');
        const container = String(source.Container ?? '').toLowerCase().split(',');
        const holder = container.some(c => ['mp4', 'm4v', 'mov', 'webm'].includes(c)) ||
            (container.includes('mkv') && !!video.canPlayType('video/x-matroska'));
        const picture = source.MediaStreams?.find(stream => stream.Type === 'Video');
        const probe = probes[String(picture?.Codec ?? '').toLowerCase()];
        if (!holder || !probe || !video.canPlayType(probe)) return false;
        // Phone web views often claim HEVC, 4K and MKV support, then stall on the real file.
        if (isPhone() && (String(picture.Codec).toLowerCase() !== 'h264' || picture.Height > 1088 || !(source.Bitrate <= 8000000))) return false;
        // Dolby Vision without a base layer shows wrong colours in a browser.
        if (picture.VideoRangeType === 'DOVI') return false;
        return localHost.test(new URL(address, window.location.href).hostname) || (source.Bitrate > 0 && source.Bitrate <= 12000000);
    } catch { return false; }
}

export function createNativeData(apiClient) {
    const api = ServerConnections.getApi(apiClient.serverId());
    if (!api) return null;

    const library = getLibraryApi(api);
    const images = getImageApi(api);
    const views = getUserViewApi(api);
    const carouselFields = ['Overview', 'DateCreated', 'LocalTrailerCount'];
    return {
        async libraries(userId, signal) {
            const { data } = await views.getUserViews({ userId }, { signal });
            return data.Items ?? [];
        },
        // Newest movies and series per library. Episodes count towards their series.
        async latestItems(userId, libraryIds, limit, signal) {
            let answered = 0;
            const perLibrary = await Promise.all(libraryIds.map(parentId => library.getLatestMedia({
                userId, parentId, limit, groupItems: true, fields: carouselFields,
                enableImages: true, enableImageTypes: ['Backdrop', 'Logo', 'Primary'], imageTypeLimit: 1
            }, { signal }).then(r => { answered++; return r.data ?? []; }, () => [])));
            if (libraryIds.length && !answered) throw new Error('No library answered');
            const newest = new Map();
            const seriesIds = new Set();
            for (const item of perLibrary.flat()) {
                const id = item.Type === 'Episode' || item.Type === 'Season' ? item.SeriesId : item.Id;
                if (!id) continue;
                const when = Date.parse(item.DateCreated ?? '') || 0;
                if (!newest.has(id) || newest.get(id).when < when) newest.set(id, { when, item: item.Id === id ? item : null });
                if (item.Id !== id) seriesIds.add(id);
            }
            const missing = [...seriesIds].filter(id => !newest.get(id)?.item);
            if (missing.length) {
                const { data } = await library.getItems({
                    userId, ids: missing, fields: carouselFields, enableImages: true,
                    enableImageTypes: ['Backdrop', 'Logo', 'Primary'], imageTypeLimit: 1
                }, { signal });
                for (const series of data.Items ?? []) if (newest.has(series.Id)) newest.get(series.Id).item = series;
            }
            return [...newest.values()].filter(entry => entry.item).sort((a, b) => b.when - a.when).map(entry => entry.item);
        },
        // Muted preview through the server's normal HLS path: remuxed when the browser can play the codec, otherwise transcoded.
        async previewSource(userId, itemId, signal) {
            // Phones get a small stream: it starts sooner, and a 4K file is wasted on that screen.
            const [maxWidth, bitrate] = isPhone() ? [854, 1200000] : [1280, 2500000];
            const { data } = await library.getItems({ userId, ids: [itemId], fields: ['MediaSources'] }, { signal });
            const item = data.Items?.[0];
            const source = item?.MediaSources?.find(s => s.Protocol === 'File' && !s.IsRemote) ?? null;
            if (!item || item.Id !== itemId || !source || item.MediaType !== 'Video') return null;
            const ticks = item.RunTimeTicks ?? source.RunTimeTicks ?? 0;
            const start = ticks > 0 ? Math.floor(Math.min(ticks * 0.15, ticks - 300000000 > 0 ? ticks - 300000000 : ticks * 0.15)) : 0;
            const playSessionId = 'jfglpv' + Math.random().toString(36).slice(2, 12);
            const deviceId = apiClient.deviceId();
            const url = apiClient.getUrl(`Videos/${encodeURIComponent(itemId)}/master.m3u8`, {
                MediaSourceId: source.Id, DeviceId: deviceId, PlaySessionId: playSessionId,
                VideoCodec: 'h264', AudioCodec: 'aac', TranscodingMaxAudioChannels: 2, SegmentContainer: 'ts',
                MaxWidth: maxWidth, VideoBitrate: bitrate, AudioBitrate: 128000, MaxStreamingBitrate: bitrate + 128000,
                BreakOnNonKeyFrames: false, SegmentLength: 2, MinSegments: 1, ApiKey: apiClient.accessToken()
            });
            const stop = () => {
                try { void apiClient.stopActiveEncodings(playSessionId).catch(() => {}); } catch { /* best effort */ }
            };
            // On a segment boundary, so the player needs only one segment to begin.
            const startSeconds = Math.floor(Math.max(0, start) / 2e7) * 2;
            const direct = canPlayDirect(source, apiClient.serverAddress()) ? apiClient.getUrl(`Videos/${encodeURIComponent(itemId)}/stream`, {
                Static: true, MediaSourceId: source.Id, DeviceId: deviceId, ApiKey: apiClient.accessToken()
            }) + '#t=' + Math.round(startSeconds) : null;
            return { url, stop, startSeconds, direct };
        },
        async latestEpisodeId(userId, seriesId, signal) {
            const { data } = await library.getItems({ userId, parentId: seriesId, recursive: true, includeItemTypes: ['Episode'],
                isMissing: false, sortBy: ['DateCreated'], sortOrder: ['Descending'], limit: 1 }, { signal });
            return data.Items?.[0]?.Id ?? null;
        },
        async loadHls() {
            const { default: Hls } = await import('hls.js/dist/hls.js');
            return Hls;
        },
        async trickplay(userId, itemId, signal) {
            const { data } = await library.getItems({ userId, ids: [itemId], fields: ['Trickplay', 'MediaSources'] }, { signal });
            const item = data.Items?.[0];
            if (!item || item.Id !== itemId || !item.Trickplay) return null;
            const sourceId = item.MediaSources?.[0]?.Id ?? Object.keys(item.Trickplay)[0];
            const byWidth = item.Trickplay[sourceId] ?? Object.values(item.Trickplay)[0];
            if (!byWidth) return null;
            const info = Object.values(byWidth).sort((a, b) => Math.abs(a.Width - 320) - Math.abs(b.Width - 320))[0];
            if (!info) return null;
            return {
                item, info,
                url: index => apiClient.getUrl(`Videos/${encodeURIComponent(itemId)}/Trickplay/${info.Width}/${index}.jpg`, {
                    ApiKey: apiClient.accessToken(), MediaSourceId: sourceId
                })
            };
        },
        async eligibleItems(userId, limit, signal) {
            const { data } = await library.getItems({
                userId,
                recursive: true,
                includeItemTypes: ['Movie', 'Series'],
                isMissing: false,
                fields: ['LocalTrailerCount'],
                sortBy: ['Random'],
                enableImages: true,
                enableImageTypes: ['Backdrop', 'Logo', 'Primary'],
                imageTypeLimit: 1,
                enableTotalRecordCount: false,
                limit
            }, { signal });
            return data.Items;
        },
        async metadata(userId, itemId, signal) {
            const { data } = await library.getItem({ userId, itemId }, { signal });
            return data;
        },
        async localTrailers(userId, itemId, signal) {
            const { data } = await library.getLocalTrailers({ userId, itemId }, { signal });
            return data;
        },
        async favorite(userId,itemId,value) {
            if (apiClient.getCurrentUserId() !== userId) return null;
            const result = await apiClient.updateFavoriteStatus(userId,itemId,value);
            if (apiClient.getCurrentUserId() === userId) void queryClient.invalidateQueries({queryKey:['User',userId,'Items']});
            return result;
        },
        mediaBusy() { return playbackManager.isPlaying(); },
        onMediaStart(listener) {
            Events.on(playbackManager, 'playbackstart', listener);
            return () => Events.off(playbackManager, 'playbackstart', listener);
        },
        async trailerUrl(userId, trailerId, signal) {
            const { data: item } = await library.getItem({ userId, itemId: trailerId }, { signal });
            // Static direct play only: no transcode, online redirect, remote media, or progress reporting.
            if (signal.aborted || item?.Id !== trailerId || item.MediaType !== 'Video' ||
                item.LocationType !== 'FileSystem' || item.IsRemote ||
                /^(?:[a-z][a-z0-9+.-]*:\/\/|\/\/)/i.test(item.Path ?? '')) return null;
            const extension = (item.Path ? item.Path.split('.').at(-1) : item.Container)?.toLowerCase();
            if (!['mp4', 'webm'].includes(extension)) return null;
            return apiClient.getUrl(`Videos/${encodeURIComponent(trailerId)}/stream.${extension}`, {
                Static: true, deviceId: apiClient.deviceId(), ApiKey: apiClient.accessToken()
            });
        },
        artworkUrl(itemId, type, tag, maxWidth) {
            return images.getItemImageUrlById(itemId, type, { tag, maxWidth });
        }
    };
}
