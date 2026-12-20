import { getImageApi } from '@jellyfin/sdk/lib/utils/api/image-api';
import { ServerConnections } from 'lib/jellyfin-apiclient';
import Events from 'utils/events';
import { enabled, flags } from './config.mjs';
import { createPaletteScope } from './palette.mjs';

const states = new WeakMap();
const admissions = new WeakMap();
export function clearDetailPalette(page) {
    const state = states.get(page);
    if (state) { state.scope.destroy(); state.off(); states.delete(page); }
}
export function detailPalette(page, item, apiClient, userId) {
    try {
        clearDetailPalette(page);
        if (!enabled || !flags.palette || !page.isConnected || !item?.Id || !userId || apiClient?.getCurrentUserId() !== userId ||
            page.classList.contains('hide') || !['Movie','Series','Episode','Season','MusicAlbum','MusicArtist'].includes(item.Type)) return;
        admissions.set(page,{userId,itemId:item.Id,serverId:item.ServerId});
        const api = ServerConnections.getApi(item.ServerId);
        if (!api) return;
        const type = !['MusicAlbum','MusicArtist'].includes(item.Type) && item.BackdropImageTags?.[0] ? 'Backdrop' : 'Primary';
        const revision = type === 'Backdrop' ? item.BackdropImageTags[0] : item.ImageTags?.Primary;
        if (!revision) return;
        const scope = createPaletteScope(page);
        const clear = () => clearDetailPalette(page);
        const off = () => {
            Events.off(ServerConnections, 'localusersignedout', clear);
            Events.off(ServerConnections, 'localusersignedin', clear);
        };
        states.set(page, {scope,off,userId,itemId:item.Id});
        Events.on(ServerConnections, 'localusersignedout', clear);
        Events.on(ServerConnections, 'localusersignedin', clear);
        const url = getImageApi(api).getItemImageUrlById(item.Id,type,{tag:revision,maxWidth:96});
        void scope.apply({key:JSON.stringify([item.ServerId,userId,item.Id,type,revision]),url,
            active:()=>page.isConnected && !page.classList.contains('hide') && apiClient.getCurrentUserId()===userId && states.get(page)?.scope===scope});
    } catch { clearDetailPalette(page); }
}

export function restoreDetailPalette(page,item,apiClient) {
    const admitted=admissions.get(page);
    if (admitted?.itemId===item?.Id && admitted.serverId===item.ServerId && apiClient?.getCurrentUserId()===admitted.userId) detailPalette(page,item,apiClient,admitted.userId);
}
