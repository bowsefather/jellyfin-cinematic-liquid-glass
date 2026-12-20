import { getImageApi } from '@jellyfin/sdk/lib/utils/api/image-api';
import { getLibraryApi } from '@jellyfin/sdk/lib/utils/api/library-api';

import { playbackManager } from 'components/playback/playbackmanager';
import Events from 'utils/events';
import { queryClient } from 'utils/query/queryClient';

import ServerConnections from 'lib/jellyfin-apiclient/ServerConnections';

export function createNativeData(apiClient) {
    const api = ServerConnections.getApi(apiClient.serverId());
    if (!api) return null;

    const library = getLibraryApi(api);
    const images = getImageApi(api);
    return {
        async eligibleItems(userId, limit, signal) {
            const { data } = await library.getItems({
                userId,
                recursive: true,
                includeItemTypes: ['Movie', 'Series'],
                isMissing: false,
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
                item.LocationType !== 'FileSystem' || !item.Path || item.IsRemote ||
                /^(?:[a-z][a-z0-9+.-]*:\/\/|\/\/)/i.test(item.Path) ||
                !/\.(mp4|webm)$/i.test(item.Path)) return null;
            const extension = item.Path.split('.').at(-1).toLowerCase();
            return apiClient.getUrl(`Videos/${encodeURIComponent(trailerId)}/stream.${extension}`, {
                Static: true, deviceId: apiClient.deviceId(), ApiKey: apiClient.accessToken()
            });
        },
        artworkUrl(itemId, type, tag, maxWidth) {
            return images.getItemImageUrlById(itemId, type, { tag, maxWidth });
        }
    };
}
