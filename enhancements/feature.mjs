// One permitted title per Home visit. No remote provider, rotation or raw HTML.
export function element(doc, tag, className, text) {
    const node = doc.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
}
export function button(doc, text, primary = false) {
    const node = element(doc, 'button', 'jfgl-button' + (primary ? ' jfgl-primary' : ''), text);
    node.type = 'button';
    return node;
}
export function facts(item) {
    return [item.year, item.officialRating, item.communityRating != null ? `★ ${item.communityRating.toFixed(1)}` : null,
        item.type === 'Movie' && item.runTimeTicks > 0 ? `${Math.round(item.runTimeTicks / 600000000)} min` : null].filter(Boolean).join(' · ');
}
export async function feature({ host, bridge, flags, signal }) {
    const doc = host.ownerDocument;
    const candidates = await bridge.getEligibleFeaturedItems();
    if (!bridge.active() || signal.aborted) return;
    const suitable = candidates.filter(item => bridge.getArtwork(item.id) || bridge.getArtwork(item.id, { type: "Primary" }));
    if (flags.trailer && bridge.playbackAllowed()) suitable.sort((a,b) => Number(b.localTrailerCount > 0) - Number(a.localTrailerCount > 0));
    const candidate = suitable[0];
    if (!candidate) return;
    const item = await bridge.getMetadata(candidate.id);
    if (!item || !bridge.active() || signal.aborted) return;
    const art = bridge.getArtwork(item.id, { maxWidth: 1920 }) ?? bridge.getArtwork(item.id, { type: "Primary", maxWidth: 1000 });
    if (!art) return;
    const image = element(doc, 'img', 'jfgl-feature-art');
    image.alt = '';
    image.referrerPolicy = 'no-referrer';
    image.src = art.url;
    const fade = element(doc, 'div', 'jfgl-feature-fade');
    fade.setAttribute('aria-hidden', 'true');
    const content = element(doc, 'div', 'jfgl-feature-content');
    const title = element(doc, 'h2', 'jfgl-feature-title', item.name || 'Featured title');
    const logo = bridge.getArtwork(item.id, { type: 'Logo', maxWidth: 640 });
    if (logo) {
        const img = element(doc, 'img', 'jfgl-feature-logo');
        img.alt = title.textContent;
        img.referrerPolicy = 'no-referrer';
        img.addEventListener('load', () => title.replaceChildren(img), { once: true });
        img.src = logo.url;
    }
    content.append(title);
    const metadata = facts(item);
    if (metadata) content.append(element(doc, 'p', 'jfgl-feature-facts', metadata));
    if (item.overview) content.append(element(doc, 'p', 'jfgl-feature-overview', item.overview));
    const actions = element(doc, 'div', 'jfgl-feature-actions');
    const play = button(doc, item.positionTicks > 0 ? 'Resume' : 'Play', true);
    const details = button(doc, 'Details');
    if (bridge.bindAction(play, item.id, item.positionTicks > 0 ? 'resume' : 'play')) actions.append(play);
    if (bridge.bindAction(details, item.id, 'details')) actions.append(details);
    content.append(actions);
    host.replaceChildren(image, fade, content);
    host.setAttribute('aria-label', 'Featured title');
    host.setAttribute('role', 'region');
    host.hidden = false;
    bridge.selectTitle(item.id);
}
