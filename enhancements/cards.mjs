import { button, element, facts } from './feature.mjs';
import { createPaletteScope } from './palette.mjs';

const selector = '.card[data-id][data-serverid]:is([data-type="Movie"],[data-type="Series"])';
const clamp = (n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export function previewGeometry(rect, viewport, height, sheet = false) {
    const margin=12, width=sheet ? viewport.width-2*margin : Math.min(viewport.width-2*margin,clamp(rect.width*1.4,280,410));
    const maxHeight=Math.max(44,viewport.height-2*margin);
    const h=Math.min(height,maxHeight);
    const left=sheet ? margin : clamp(rect.left+(rect.width-width)/2,margin,viewport.width-width-margin);
    const top=sheet ? viewport.height-h-margin : clamp(rect.top+(rect.height-h)/2,margin,viewport.height-h-margin);
    return {left,top,width,maxHeight};
}
export function cards({root,bridge,flags,signal,onCleanup,bindSurface}) {
    const doc=root.ownerDocument,win=doc.defaultView;
    const life=new AbortController();
    const listen=(node,event,fn,opts={})=>node.addEventListener(event,fn,{...opts,signal:life.signal});
    const eligible=node=>{const card=node?.closest?.(selector);return card && root.contains(card) && card.dataset.serverid===bridge.account.serverId ? card : null;};
    const triggers=new Map();let tvTrigger,tvAnchor,tvReturn;let hoverTimer,closeTimer,scrollTimer,scrolling=false,anchor,anchorId,panel,work,offActions,paletteScope,returnFocus,blocked,focusLaunch=false;
    const isFine=()=>win.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const isSheet=()=>!isFine() || win.innerWidth<600;
    const hasDialog=()=>!!doc.querySelector('.dialogContainer .dialog.opened, [role="dialog"][aria-modal="true"]');
    const contains=(node,target)=>!!node && !!target && node.contains(target);
    const valid=()=>anchor && anchor.isConnected && root.contains(anchor) && anchor.dataset.id===anchorId && anchor.dataset.serverid===bridge.account.serverId && bridge.active() && !!anchor.getClientRects().length;
    function close({restore=false,suppress=false}={}) {
        clearTimeout(hoverTimer);clearTimeout(closeTimer);
        if (suppress) blocked=anchor;
        const focused=contains(panel,doc.activeElement);
        work?.abort();work=null;offActions?.();offActions=null;paletteScope?.destroy();paletteScope=null;
        panel?.remove();panel=null;
        if (anchor) triggers.get(anchor)?.setAttribute('aria-expanded','false');
        if (restore && focused && returnFocus?.isConnected) returnFocus.focus({preventScroll:true});
        anchor=null;anchorId=null;returnFocus=null;focusLaunch=false;
    }
    function place() {
        if (!panel || !valid()) {close();return;}
        const vp=win.visualViewport;
        const viewport={width:vp?.width??win.innerWidth,height:vp?.height??win.innerHeight};
        const rect=anchor.getBoundingClientRect();
        if(rect.bottom<0||rect.top>win.innerHeight||rect.right<0||rect.left>win.innerWidth){close();return;}
        const initial=previewGeometry(rect,viewport,0,isSheet());
        panel.style.width=initial.width+'px';panel.style.maxHeight=initial.maxHeight+'px';
        const {left,top}=previewGeometry(rect,viewport,panel.getBoundingClientRect().height,isSheet());
        panel.style.left=left+(vp?.offsetLeft??0)+'px';panel.style.top=top+(vp?.offsetTop??0)+'px';
    }
    function leaveSoon() {
        clearTimeout(closeTimer);closeTimer=win.setTimeout(()=>{
            if (!anchor || !panel) {close();return;}
            if (hasDialog() || anchor.matches(':hover') || panel.matches(':hover') || contains(anchor,doc.activeElement) || contains(panel,doc.activeElement)) return;
            close();
        },220);
    }
    async function open(card,manual=false,source=null) {
        if (!bridge.active() || signal.aborted || hasDialog() || (!manual && (scrolling || blocked===card))) return;
        if (card===anchor && panel) {if(manual)panel.querySelector('button')?.focus();return;}
        close();anchor=card;anchorId=card.dataset.id;returnFocus=source||card.querySelector('a,button')||card;focusLaunch=manual;
        work=new AbortController();const ticket=work;
        const item=await bridge.getCardMetadata(card,ticket.signal);
        if (ticket.signal.aborted || work!==ticket) return;
        if (!item || !valid()) {close();return;}
        const node=element(doc,'section','jfgl-card-preview');panel=node;node.setAttribute('role','region');node.setAttribute('aria-label',`Preview: ${item.name||'Title'}`);
        const dismiss=button(doc,'Close preview');dismiss.classList.add('jfgl-preview-close');node.append(dismiss);
        const art=bridge.getArtwork(item.id,{anchor:card,maxWidth:720}) ?? bridge.getArtwork(item.id,{anchor:card,type:'Primary',maxWidth:480});
        if(art){const image=element(doc,'img','jfgl-preview-art');image.alt='';image.referrerPolicy='no-referrer';image.src=art.url;node.append(image);}
        const info=element(doc,'div','jfgl-preview-info');info.append(element(doc,'h3','jfgl-preview-title',item.name||'Title'));
        if(facts(item))info.append(element(doc,'p','jfgl-preview-facts',facts(item)));
        if(item.positionTicks>0)info.append(element(doc,'p','jfgl-preview-facts',`Resume at ${Math.floor(item.positionTicks/600000000)} min`));
        if(item.overview)info.append(element(doc,'p','jfgl-preview-overview',item.overview));
        const row=element(doc,'div','jfgl-preview-actions');
        offActions=bindSurface?.(node);if(!offActions){close();return;}
        for(const [label,action] of [[item.positionTicks>0?'Resume':'Play',item.positionTicks>0?'resume':'play'],['Details','details'],['More','more']]){
            const btn=button(doc,label,action==='play'||action==='resume');
            if(bridge.bindAction(btn,item.id,action,card))row.append(btn);
        }
        if(item.favorite!==null){
            let favorite=item.favorite;const fav=button(doc,favorite?'Favourited':'Favourite');fav.setAttribute('aria-pressed',String(favorite));
            fav.addEventListener('click',async()=>{if(!valid()||work!==ticket)return;fav.disabled=true;const result=await bridge.setCardFavorite(card,!favorite);if(ticket.signal.aborted)return;fav.disabled=false;if(result===null){fav.textContent='Retry favourite';return;}favorite=result;fav.textContent=favorite?'Favourited':'Favourite';fav.setAttribute('aria-pressed',String(favorite));},{signal:ticket.signal});row.append(fav);
        }
        info.append(row);node.append(info);doc.body.append(node);
        triggers.get(card)?.setAttribute('aria-expanded','true');
        dismiss.addEventListener('click',()=>close({restore:true,suppress:true}),{signal:ticket.signal});
        node.addEventListener('pointerenter',()=>clearTimeout(closeTimer),{signal:ticket.signal});node.addEventListener('pointerleave',leaveSoon,{signal:ticket.signal});
        node.addEventListener('focusout',leaveSoon,{signal:ticket.signal});
        node.addEventListener('click',e=>{if(e.target.closest('[data-action="play"],[data-action="resume"],[data-action="link"]'))win.setTimeout(()=>{if(work===ticket)close();},0);},{signal:ticket.signal});
        if(flags.palette && art){paletteScope=createPaletteScope(node);const small=bridge.getArtwork(item.id,{anchor:card,type:art.type,maxWidth:96});if(small)void paletteScope.apply({key:JSON.stringify([bridge.account.id,item.id,small.type,small.revision]),url:small.url,active:()=>!ticket.signal.aborted&&valid()});}
        place();if(focusLaunch)dismiss.focus({preventScroll:true});
    }
    function safeOpen(card,manual,source){void open(card,manual,source).catch(()=>close());}
    function clearTvTrigger(){tvTrigger?.remove();tvTrigger=null;tvAnchor=null;tvReturn=null;}
    function showTvTrigger(card,source){
        if(tvAnchor===card && tvTrigger)return;
        clearTvTrigger();tvAnchor=card;tvReturn=source;
        tvTrigger=button(doc,'Preview');tvTrigger.classList.add('jfgl-tv-preview-trigger');
        tvTrigger.setAttribute('aria-label',`Preview ${card.getAttribute('aria-label')||'title'}`);
        const rect=card.getBoundingClientRect();tvTrigger.style.left=clamp(rect.left+8,8,Math.max(8,win.innerWidth-108))+'px';
        tvTrigger.style.top=clamp(rect.top+8,8,Math.max(8,win.innerHeight-52))+'px';
        tvTrigger.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(tvAnchor)safeOpen(tvAnchor,true,tvReturn);},{signal:life.signal});
        card.parentElement.append(tvTrigger);
    }
    function decorate(card){
        if(triggers.has(card)||!eligible(card)||card.matches('button,a'))return;
        const box=card.querySelector('.cardScalable');if(!box)return;
        const btn=button(doc,'Preview');btn.classList.add('jfgl-preview-trigger');btn.setAttribute('aria-expanded','false');btn.setAttribute('aria-label',`Preview ${card.querySelector('.cardImageContainer')?.getAttribute('aria-label')||'title'}`);
        box.append(btn);triggers.set(card,btn);
    }
    function scan(node){if(node.nodeType!==1)return;if(node.matches(selector))decorate(node);node.querySelectorAll(selector).forEach(decorate);}
    scan(root);
    const observer=new win.MutationObserver(records=>{
        if(anchor&&!valid())close();
        if(tvAnchor&&(!tvAnchor.isConnected||!root.contains(tvAnchor)))clearTvTrigger();
        for(const [card,btn] of triggers)if(!card.isConnected||!root.contains(card)||!btn.isConnected||!eligible(card)){btn.remove();triggers.delete(card);}
        for(const record of records){if(record.type==='attributes'){const card=record.target.closest(selector);if(card)decorate(card);}else for(const n of record.addedNodes)scan(n);}
    });
    observer.observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['data-id','data-type','data-serverid']});
    listen(root,'click',e=>{const btn=e.target.closest?.('.jfgl-preview-trigger');const card=eligible(btn);if(!btn||!card||triggers.get(card)!==btn)return;e.stopImmediatePropagation();e.preventDefault();if(!scrolling)safeOpen(card,true,btn);},{capture:true});
    listen(root,'pointerover',e=>{const card=eligible(e.target);if(!card||!isFine()||e.pointerType==='touch'||contains(card,e.relatedTarget)||scrolling)return;clearTimeout(hoverTimer);if(blocked===card)return;if(anchor&&anchor!==card)close();hoverTimer=win.setTimeout(()=>safeOpen(card,false),320);});
    listen(root,'pointerout',e=>{const card=eligible(e.target);if(!card||contains(card,e.relatedTarget))return;clearTimeout(hoverTimer);if(blocked===card)blocked=null;if(anchor===card){if(!panel){close();return;}leaveSoon();}});
    listen(doc,'pointerdown',e=>{if(panel&&!contains(panel,e.target)&&!contains(anchor,e.target)&&!hasDialog())close({suppress:true});},{capture:true});
    listen(doc,'focusin',e=>{
        if(panel&&!contains(panel,e.target)&&!contains(anchor,e.target))leaveSoon();
        const card=eligible(e.target);
        if(card?.matches('button'))showTvTrigger(card,e.target);
        else if(!contains(tvTrigger,e.target)&&!contains(panel,e.target))clearTvTrigger();
    });
    listen(doc,'keydown',e=>{if(hasDialog())return;if(panel&&['Escape','BrowserBack'].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();close({restore:true,suppress:true});return;}const card=eligible(e.target);if(card&&e.key==='F2'){e.preventDefault();e.stopPropagation();safeOpen(card,true,e.target);}}, {capture:true});
    listen(doc,'command',e=>{if(panel&&!hasDialog()&&e.detail?.command==='back'){e.preventDefault();e.stopImmediatePropagation();close({restore:true,suppress:true});}},{capture:true});
    listen(doc,'scroll',e=>{if(contains(panel,e.target))return;scrolling=true;close();clearTvTrigger();clearTimeout(scrollTimer);scrollTimer=win.setTimeout(()=>scrolling=false,160);},{capture:true,passive:true});
    listen(win,'resize',()=>{if(panel)place();});if(win.visualViewport)listen(win.visualViewport,'resize',()=>{if(panel)place();});
    onCleanup(()=>{life.abort();observer.disconnect();clearTimeout(scrollTimer);close();clearTvTrigger();for(const btn of triggers.values())btn.remove();triggers.clear();});
}
