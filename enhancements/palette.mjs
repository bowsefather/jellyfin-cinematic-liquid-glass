// No external colour service; only bounded in-memory samples of authorised artwork.
export const fallback = Object.freeze({ accent: '#b9d6ff', wash: 'rgba(185,214,255,0.10)' });
export function extractPalette(pixels) {
    const bins = Array.from({ length: 12 }, () => ({ count: 0, x: 0, y: 0, saturation: 0 }));
    for (let i = 0; i + 3 < pixels.length; i += 4) {
        if (pixels[i + 3] < 180) continue;
        const [r,g,b] = [pixels[i],pixels[i+1],pixels[i+2]].map(v => v / 255);
        const hi = Math.max(r,g,b), lo = Math.min(r,g,b), delta = hi-lo, light = (hi+lo)/2;
        if (light < .10 || light > .90 || delta < .10) continue;
        const sat = delta/(1-Math.abs(2*light-1));
        if (sat < .16) continue;
        const hue = ((hi === r ? (g-b)/delta : hi === g ? 2+(b-r)/delta : 4+(r-g)/delta)*60+360)%360;
        const group = bins[Math.floor((hue+15)/30)%12];
        group.count++; group.x += Math.cos(hue*Math.PI/180); group.y += Math.sin(hue*Math.PI/180); group.saturation += sat;
    }
    // Adjacent bins contribute to a hue family; do not favour rare neon pixels.
    const groups = bins.map((bin,i) => [bins[(i+11)%12],bin,bins[(i+1)%12]].reduce((a,b) => ({count:a.count+b.count,x:a.x+b.x,y:a.y+b.y,saturation:a.saturation+b.saturation}),{count:0,x:0,y:0,saturation:0}));
    const best = groups.reduce((a,b) => b.count > a.count ? b : a);
    if (best.count < Math.max(3,pixels.length/4*.08)) return fallback;
    const hue = Math.round((Math.atan2(best.y,best.x)*180/Math.PI+360)%360);
    const sat = Math.round(Math.min(62,Math.max(35,best.saturation/best.count*100)));
    return Object.freeze({ accent: `hsl(${hue} ${sat}% 79%)`, wash: `hsl(${hue} ${sat}% 55% / 0.13)` });
}
export async function readPalette(doc, url, signal) {
    if (!url || signal.aborted) return fallback;
    const img = new doc.defaultView.Image();
    img.referrerPolicy = 'no-referrer';
    const canvas = doc.createElement('canvas');
    try {
        await new Promise((resolve,reject) => {
            const timeout = setTimeout(() => finish(reject), 5000);
            const cancel = () => finish(reject);
            function finish(fn) { clearTimeout(timeout); signal.removeEventListener('abort',cancel); img.onload=null; img.onerror=null; fn(); }
            img.onload=()=>finish(resolve); img.onerror=()=>finish(reject);
            signal.addEventListener('abort',cancel,{once:true});
            img.src=url;
        });
        if (signal.aborted || !img.naturalWidth || !img.naturalHeight) return fallback;
        const ratio = Math.min(48/img.naturalWidth,27/img.naturalHeight);
        canvas.width=Math.max(1,Math.round(img.naturalWidth*ratio)); canvas.height=Math.max(1,Math.round(img.naturalHeight*ratio));
        const ctx=canvas.getContext('2d',{willReadFrequently:true});
        ctx.drawImage(img,0,0,canvas.width,canvas.height);
        return extractPalette(ctx.getImageData(0,0,canvas.width,canvas.height).data);
    } catch { return fallback; }
    finally { img.removeAttribute('src'); canvas.width=0; canvas.height=0; }
}
export function createPaletteScope(surface, { sample = readPalette, maxEntries = 24 } = {}) {
    const cache=new Map(); let current; let generation=0;
    function reset() { generation++; current?.abort(); current=null; surface.style.removeProperty('--jfgl-accent'); surface.style.removeProperty('--jfgl-wash'); }
    async function apply({key,url,active=()=>true}={}) {
        reset(); if (!key || !url || !active()) return;
        const ticket=generation; const work=new AbortController(); current=work;
        let result=cache.get(key);
        if (!result) { try { result=await sample(surface.ownerDocument,url,work.signal); } catch { result=fallback; } }
        if (work.signal.aborted || generation!==ticket || !active()) return;
        cache.delete(key); cache.set(key,result); while(cache.size>maxEntries) cache.delete(cache.keys().next().value);
        surface.style.setProperty('--jfgl-accent',result.accent); surface.style.setProperty('--jfgl-wash',result.wash);
    }
    return {apply,reset,destroy(){reset();cache.clear();}};
}
export function palette({ host, bridge, signal, onCleanup }) {
    if (!host) return;
    // The banner only. On the whole page each new title restyled every card below it, which froze scrolling and the pill.
    const scope=createPaletteScope(host);
    const update=title => {
        if (!title?.artwork) { scope.reset(); return; }
        const art=bridge.getArtwork(title.itemId,{type:title.artwork.type,maxWidth:96});
        if (!art || art.revision!==title.artwork.revision) { scope.reset(); return; }
        void scope.apply({key:JSON.stringify([bridge.account.serverId,bridge.account.id,title.itemId,art.type,art.revision]),url:art.url,
            active:()=>bridge.active()&&!signal.aborted&&!title.signal.aborted});
    };
    onCleanup(bridge.onTitleChange(update)); onCleanup(()=>scope.destroy()); update(bridge.getTitle());
}
