import { PRIVATE_NAME, OLD_FIELD } from './private-names.mjs';

// Per-browser, per-account viewing choices shared by the banner, ribbon, rows and search.
// Nothing here is sent to the server.
export const SAFE_EVENT = 'jfgl-safe-change';

const key = (kind, serverId, userId) => `jfgl-${kind}:${serverId}:${userId}`;
function read(storageKey) {
    try { return JSON.parse(window.localStorage.getItem(storageKey) ?? 'null'); } catch { return null; }
}
function write(storageKey, value) {
    try { window.localStorage.setItem(storageKey, JSON.stringify(value)); } catch { /* Private mode: keep for this visit. */ }
}

// { on: boolean, locked: string[] | null }. locked === null means "guess from library names".
export function readSafe(serverId, userId) {
    const value = read(key('safe', serverId, userId));
    const list = value?.locked ?? (OLD_FIELD ? value?.[OLD_FIELD] : null);
    return {
        on: value?.on === true,
        locked: Array.isArray(list) ? list.filter(id => typeof id === 'string') : null
    };
}

export function writeSafe(serverId, userId, value) {
    write(key('safe', serverId, userId), { on: value.on === true, locked: Array.isArray(value.locked) ? value.locked : null });
    try { window.dispatchEvent(new CustomEvent(SAFE_EVENT)); } catch { /* ignore */ }
}

export function guessPrivate(library) {
    return PRIVATE_NAME.test(library?.name ?? library?.Name ?? '');
}

export function privateIds(libraries, safe) {
    if (Array.isArray(safe.locked)) return new Set(safe.locked);
    return new Set(libraries.filter(guessPrivate).map(lib => lib.id ?? lib.Id));
}

// Library ids to keep off Home, the ribbon and search suggestions right now.
export function hiddenIds(libraries, serverId, userId) {
    const safe = readSafe(serverId, userId);
    return safe.on ? privateIds(libraries, safe) : new Set();
}

// The weekly trailer job fills a library with this name. It is never shown in the ribbon or banner.
export const COMING_SOON_NAME = /^coming soon$/i;
export const isComingSoon = library => COMING_SOON_NAME.test((library?.name ?? library?.Name ?? '').trim());

// Small cache for instant paint on the next visit.
export function readCache(kind, serverId, userId) {
    const value = read(key('cache-' + kind, serverId, userId));
    return value && typeof value === 'object' ? value : null;
}
export function writeCache(kind, serverId, userId, value) {
    write(key('cache-' + kind, serverId, userId), value);
}
