import test from 'node:test';import assert from 'node:assert/strict';
import { previewGeometry } from '../enhancements/cards.mjs';
import { createViewBridge } from '../enhancements/bridge.mjs';
test('preview fits first/last/top/bottom cards and small viewport',()=>{
 for(const viewport of [{width:1440,height:900},{width:390,height:844},{width:320,height:240}])for(const rect of [{left:0,top:0,width:180,height:270},{left:viewport.width-100,top:viewport.height-100,width:180,height:270}]){
  const g=previewGeometry(rect,viewport,540,viewport.width<600);assert.ok(g.left>=12&&g.left+g.width<=viewport.width-12);assert.ok(g.top>=12&&g.top+Math.min(540,g.maxHeight)<=viewport.height-12);
 }
});
test('card admission uses active visible identity, exact response and abort; action invalidates on recycled anchor',async()=>{
 const abort=new AbortController();const work=new AbortController();let calls=0;let resolve;let user='u';
 const anchor={isConnected:true,dataset:{id:'one',type:'Movie',serverid:'s'},matches:()=>true,getClientRects:()=>[{}]};
 const bridge=createViewBridge({apiClient:{serverId:()=> 's',getCurrentUserId:()=>user},user:{Id:'u',Policy:{EnableMediaPlayback:true}},view:{kind:'browse',root:{contains:a=>a===anchor}},signal:abort.signal,nativeActions:true,data:{metadata:(_u,_id,_signal)=>{calls++;return new Promise(r=>resolve=r)}}});
 assert.equal(await bridge.getCardMetadata({...anchor},work.signal),null);assert.equal(calls,0);
 const first=bridge.getCardMetadata(anchor,work.signal);anchor.dataset.id='two';resolve({Id:'one',Type:'Movie'});assert.equal(await first,null);
 const second=bridge.getCardMetadata(anchor,work.signal);resolve({Id:'two',Type:'Movie',MediaType:'Video',UserData:{PlaybackPositionTicks:123}});assert.equal((await second).id,'two');
 const attrs=new Map();const btn={classList:{add(){}},setAttribute:(k,v)=>attrs.set(k,v)};
 assert.equal(bridge.bindAction(btn,'two','resume',anchor),true);assert.equal(attrs.get('data-positionticks'),'123');assert.equal(bridge.allowsAction(btn),true);
 anchor.dataset.id='three';assert.equal(bridge.allowsAction(btn),false);user='other';assert.equal(await bridge.getCardMetadata(anchor,work.signal),null);
});
