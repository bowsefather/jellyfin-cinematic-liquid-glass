// Run with Node 24 against a patched v12.4 source tree. No server or npm dependencies.
// Exercise both upstream modules, substituting only their browser and client dependencies.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const src = pathToFileURL(resolve(process.argv[2] || '.', 'src') + '/');
const at = name => new URL(name, src).href;
const failImport = process.argv.includes('--fail-import');
const disabled = process.argv.includes('--disabled');
const expectHost = !failImport && !disabled;
const listeners = new Map();
const api = {
    serverId: () => 'local', getCurrentUserId: () => 'A', getCurrentUser: async () => ({ Id: 'A', Policy: {} })
};
const state = {
    api,
    events: {
        on(_, type, fn) { assert.equal(listeners.has(type), false); listeners.set(type, fn); },
        off(_, type, fn) { if (fn === listeners.get(type)) listeners.delete(type); }
    },
    connections: { currentApiClient: () => api, getApi: () => ({}) },
    order: ['nextup', 'resume', 'latestmedia'],
    rendered: []
};
globalThis.fixture = state;
const stubs = {
    'lib/jellyfin-apiclient': 'export const ServerConnections = fixture.connections;',
    'lib/jellyfin-apiclient/ServerConnections': 'export default fixture.connections;',
    'utils/events': 'export default fixture.events;',
    'scripts/settings/userSettings': 'export const get = key => fixture.order[Number(key.slice(11))];',
    'components/playback/playbackmanager': 'export const playbackManager = {isPlaying: () => false};',
    'components/shortcuts': 'export function on(){} export function off(){}',
    'hooks/api/useUserViews': 'export const getUserViewsQuery = () => ({});',
    'utils/query/queryClient': 'export const queryClient = {fetchQuery: async () => ({Items:[{}]})};',
    'constants/homeSectionType': 'export const DEFAULT_SECTIONS = [], HomeSectionType = {Resume:"resume", NextUp:"nextup", LatestMedia:"latestmedia"};',
    '@jellyfin/sdk/lib/utils/api/image-api': 'export const getImageApi = () => ({});',
    '@jellyfin/sdk/lib/utils/api/library-api': 'export const getLibraryApi = () => ({});',
    '@jellyfin/sdk/lib/utils/api/user-view-api': 'export const getUserViewApi = () => ({});'
};
registerHooks({
    load(url, context, next) {
        const result = next(url, context);
        if (disabled && url === at('jfgl/config.mjs')) {
            const source = result.source.toString();
            assert.ok(source.includes('const enabled = true;'));
            return {...result, source:source.replace('const enabled = true;', 'const enabled = false;')};
        }
        return result;
    },
    resolve(name, context, next) {
        if (failImport && name === './entry.mjs') throw new Error('Simulated unavailable chunk');
        if (name === './bridge-native.js') return {url: at('jfgl/bridge-native.js'), format:'module', shortCircuit:true};
        if (name === 'components/homesections/homesections') return {url: at(name + '.js'), format:'module', shortCircuit: true};
        if (name === '../../../jfgl/home') return {url: at('jfgl/home.js'), format:'module', shortCircuit: true};
        let code = stubs[name];
        if (name.startsWith('./sections/')) {
            const fn = {activeRecordings:'loadRecordings', libraryButtons:'loadLibraryButtons',
                libraryTiles:'loadLibraryTiles', liveTv:'loadLiveTV', nextUp:'loadNextUp',
                recentlyAdded:'loadRecentlyAdded', resume:'loadResume'}[name.split('/').at(-1)];
            code = 'export function ' + fn + '(node){fixture.rendered.push(node.dataset.jfglSection)}';
        }
        if (['components/focusManager','components/layoutManager','lib/globalize','utils/dashboard'].includes(name)
            || name.endsWith('.scss') || name.startsWith('elements/')) code = 'export default {};';
        if (code) return {url:'data:text/javascript,' + encodeURIComponent(code),shortCircuit:true};
        if (name.startsWith('file:') && name.startsWith(src.href)) return {url:name,format:'module',shortCircuit:true};
        return next(name, context);
    }
});

const {default: HomeTab} = await import(at('apps/legacy/controllers/hometab.js'));
const slots = Array.from({length:10}, () => ({dataset:{}}));
const rows = {addEventListener(){}, classList:{add(){}, contains:s=>s==='sections'}, before(node){view.insertBefore(node);}, querySelectorAll:() => [],
    querySelector: s => slots[Number(s.slice(8))]};
const doc = {
    documentElement: {dataset:{}},
    createElement(tagName) {
        return {tagName, dataset:{}, classList:{add(){}, remove(){}}, replaceChildren(){}, setAttribute(){}, addEventListener(){}, removeEventListener(){},
            remove() {view.removeChild(this);}};
    }
};
const view = {
    ownerDocument:doc, children:[rows], isConnected:true,
    querySelector: s => s.includes('.sections') ? rows : null,
    get firstChild() {return this.children[0];},
    get firstElementChild() {return this.firstChild;},
    insertBefore(node) {node.parentNode=this; this.children.unshift(node);},
    prepend(node) {this.insertBefore(node);},
    removeChild(node) {this.children=this.children.filter(n=>n!==node);}
};
const home = new HomeTab(view, {});
for (let i=0; i<10; i++) {
    await home.onResume({});
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(view.children.length,expectHost ? 2 : 1);
    if (expectHost) assert.equal(view.firstChild.hidden,true);
    assert.equal(view.children.at(-1), rows);
    assert.equal(listeners.size,expectHost ? 2 : 0);
    if (i===9 && expectHost) listeners.get('localusersignedout')();
    else home.onPause();
    assert.equal(view.children.length,1);
    assert.equal(listeners.size,0);
}
if (expectHost) {
    let resolveProfile;
    api.getCurrentUser = () => new Promise(resolve => { resolveProfile = resolve; });
    await home.onResume({});
    api.getCurrentUserId = () => 'B';
    listeners.get('localusersignedin')();
    resolveProfile({Id:'A'});
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(view.children, [rows], 'Previous profile cannot remount after sign-in');
    assert.equal(listeners.size,0);
}
assert.deepEqual(state.rendered, state.order);
assert.equal(slots[3].dataset.jfglSection, undefined);
home.destroy();
console.log(disabled ? 'PASS enhancements disabled, ten visits, preserved native shelves and no subscriptions' : failImport ? 'PASS simulated missing chunk, ten visits, preserved native shelves and no subscriptions' : 'PASS patched Classic Home modules with synthetic dependencies: saved order, section tags, ten visits, pause, sign-out, slow profile switch and teardown');
