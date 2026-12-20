import test from 'node:test';
import assert from 'node:assert/strict';
import {extractPalette, fallback, createPaletteScope} from '../enhancements/palette.mjs';
const pixels=(r,g,b,a=255)=>Uint8Array.from(Array.from({length:96},()=>[r,g,b,a]).flat());
test('warm and cool yield distinct restrained hues; monochrome, black, white and alpha fall back',()=>{
    assert.match(extractPalette(pixels(190,75,40)).accent,/hsl\(14 /);
    assert.match(extractPalette(pixels(40,100,190)).accent,/hsl\(216 /);
    for(const data of [pixels(120,120,120),pixels(0,0,0),pixels(255,255,255),pixels(190,75,40,0),new Uint8Array()]) assert.deepEqual(extractPalette(data),fallback);
});
test('scope rejects delayed stale artwork, caches by revision and clears account scope',async()=>{
    const state=new Map(); const pending=new Map(); let calls=0;
    const surface={style:{setProperty:(k,v)=>state.set(k,v),removeProperty:k=>state.delete(k)}};
    const scope=createPaletteScope(surface,{sample:(_doc,url)=>{calls++;return new Promise(resolve=>pending.set(url,resolve));},maxEntries:1});
    const first=scope.apply({key:'A:1',url:'warm'});const second=scope.apply({key:'A:2',url:'cool'});
    const cool=extractPalette(pixels(40,100,190));pending.get('cool')(cool);await second;
    pending.get('warm')(extractPalette(pixels(190,75,40)));await first;
    assert.equal(state.get('--jfgl-accent'),cool.accent);
    await scope.apply({key:'A:2',url:'cool'});assert.equal(calls,2);
    scope.destroy();assert.equal(state.size,0);
    const third=scope.apply({key:'A:2',url:'cool'});assert.equal(calls,3);pending.get('cool')(fallback);await third;
});
