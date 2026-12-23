// Synthetic home fixture. No network requests or account data.
const $ = id => document.getElementById(id);
let frame;
let surface;
let bannerLife;
const names = ['Copper Horizon', 'The Glass Orchard', 'Northern Signals', 'Paper Satellites',
    'Amber Coast', 'Quiet Meridian', 'Silver Tides', 'Velvet Canyon'];
const titles = {resume: 'Continue Watching', nextup: 'Next Up', latest: 'Latest Media'};
const episodes = ['Last Light', 'The Clearing', 'Between Stations', 'The Orbit',
    'Low Water', 'Four Degrees', 'Along the Pier', 'The Crossing'];
const genres = ['Adventure', 'Mystery', 'Drama', 'Science fiction', 'Travel', 'Thriller', 'Documentary', 'Western'];
// A pure model lets the fixture exercise all shelf combinations without a server.
function makeScenario(mode, count, banner) {
    const enabled = {resume: mode === 'both' || mode === 'resume', nextup: mode === 'both' || mode === 'nextup', latest: true};
    const rows = Object.keys(enabled).map(key => {
        const items = Array.from({length: enabled[key] ? count : 0}, (_, index) => {
            const artIndex = (index + {resume: 0, nextup: 5, latest: 2}[key]) % names.length;
            const episode = 'S' + (1 + index % 3) + ' E' + (index + 2) + ' · ' + episodes[artIndex];
            const detail = key === 'latest' ? (2026 - index) + ' · ' + genres[artIndex]
                : key === 'nextup' || index % 2 ? episode : (78 - index * 6) + ' min left';
            return {title: names[artIndex], detail, artIndex, progress: key === 'resume' ? 24 + index * 8 : null};
        });
        return {key, items};
    });
    return {rows, showBanner: banner && count > 0};
}

function card(key, {title, detail, progress, artIndex}) {
    const root = document.createElement('div');
    root.className = 'card card-hoverable ' + (key === 'latest' ? 'overflowPortraitCard' : 'overflowBackdropCard');
    root.innerHTML = `<div class="cardBox visualCardBox cardBox-bottompadded">
      <div class="cardScalable"><div class="cardPadder"></div><div class="cardImageContainer coveredImage"></div>
      <button type="button" class="cardOverlayContainer itemAction cardContent" data-action="link"></button>
      ${progress ? '<div class="itemProgressBar"><div class="itemProgressBarForeground"></div></div>' : ''}</div>
      <div class="cardFooter"><div class="cardText cardText-first"></div><div class="cardText cardText-secondary"></div></div>
      </div>`;
    root.querySelector('.cardImageContainer').dataset.art = String(artIndex % 8);
    root.querySelector('button').setAttribute('aria-label', title + ', ' + detail);
    root.querySelector('button').onclick = () => showInfo(title, detail);
    root.querySelector('.cardText').textContent = title;
    root.querySelector('.cardText-secondary').textContent = detail;
    if (progress) root.querySelector('.itemProgressBarForeground').style.width = progress + '%';
    return root;
}
function showInfo(title, text) {
    const panel = surface.createElement('dialog');
    const heading = surface.createElement('h2');
    heading.textContent = title;
    const p = surface.createElement('p');
    p.textContent = text;
    const close = surface.createElement('button');
    close.textContent = 'Close';
    close.onclick = () => panel.close();
    panel.addEventListener('close', () => panel.remove(), {once: true});
    panel.append(heading, p, close);
    surface.body.append(panel);
    panel.showModal();
}
function render() {
    if (!surface) return;
    $('results').textContent = 'Select Check layout to test the current view.';
    const [width, height] = $('size').value === 'auto' ?
        [frame.parentElement.clientWidth, Math.max(420, innerHeight - frame.parentElement.offsetTop - 2)] :
        $('size').value.split('x');
    $('preview').style.width = width + 'px';
    $('preview').style.height = height + 'px';
    surface.documentElement.className = Number(width) < 600 ? 'layout-mobile' : 'layout-desktop';
    surface.documentElement.dir = $('rtl').checked ? 'rtl' : 'ltr';
    surface.defaultView.scrollTo(0, 0);
    const sections = surface.querySelector('#homeTab .homeSectionsContainer');
    sections.replaceChildren();
    const count = Number($('count').value);
    const mode = $('shelves').value;
    bannerLife?.abort();
    surface.querySelector('#sampleBanner')?.remove();
    const {rows, showBanner} = makeScenario(mode, count, $('banner').checked);
    // Switching off the theme also removes the enhanced banner from the stock view.
    surface.querySelector('#theme').media = $('styled').checked ? 'all' : 'not all';
    if (showBanner && $('styled').checked) {
        bannerLife = new surface.defaultView.AbortController();
        const banner = surface.createElement('jfgl-feature');
        banner.id = 'sampleBanner';
        banner.setAttribute('role', 'region');
        banner.setAttribute('aria-label', 'Featured title');
        banner.innerHTML = `<div class="jfgl-feature-art cardImageContainer" data-art="2"></div>
            <div class="jfgl-feature-fade" aria-hidden="true"></div>
            <div class="jfgl-feature-content">
              <h2 class="jfgl-feature-title">Northern Signals</h2>
              <p class="jfgl-feature-facts">2026 · PG-13 · ★ 8.2 · 109 min</p>
              <p class="jfgl-feature-overview">A radio astronomer traces a mysterious transmission to a deserted observatory in the Arctic.</p>
              <div class="jfgl-feature-actions">
                <button type="button" class="jfgl-button jfgl-primary">Resume</button>
                <button type="button" class="jfgl-button">Details</button>
              </div>
            </div>`;
        sections.before(banner);
        const [resume, details] = banner.querySelectorAll('button');
        resume.onclick = () => showInfo('Northern Signals', 'Resume from 00:42:00 · Playback is simulated in this offline sample.');
        details.onclick = () => showInfo('Northern Signals', banner.querySelector('.jfgl-feature-overview').textContent);
        // The portable build embeds the production icon and header helpers.
        if (typeof buttonIcon === 'function') {
            buttonIcon(resume, 'play');
            buttonIcon(details, 'details');
            fitHeader(banner, bannerLife.signal);
        } else {
            banner.style.setProperty('--jfgl-header-space', '3.5rem');
        }
    }
    for (const [rowIndex, {key, items}] of rows.entries()) {
        const section = document.createElement('div');
        const wrapper = key === 'latest' ? document.createElement('div') : sections;
        if (key === 'latest') { wrapper.className = 'section' + rowIndex; sections.append(wrapper); }
        section.className = 'verticalSection';
        if (key === 'resume') section.innerHTML = '<h2 class="sectionTitle sectionTitle-cards padded-left"></h2>';
        else section.innerHTML = '<div class="sectionTitleContainer sectionTitleContainer-cards padded-left"><a class="more sectionTitleTextButton"><h2 class="sectionTitle sectionTitle-cards"></h2></a></div>';
        section.querySelector('h2').textContent = titles[key];
        const scroller = document.createElement('div');
        scroller.setAttribute('is', 'emby-scroller');
        const row = document.createElement('div');
        row.className = 'itemsContainer scrollSlider focuscontainer-x';
        row.setAttribute('is', 'emby-itemscontainer');
        if (key !== 'latest') row.dataset.monitor = 'videoplayback,markplayed';
        for (const item of items) row.append(card(key, item));
        scroller.append(row);
        section.append(scroller);
        if (!items.length) section.classList.add('hide');
        wrapper.append(section);
    }
    if (!count) {
        const empty = document.createElement('p');
        empty.textContent = 'No titles available in this sample.';
        sections.append(empty);
    }

}

if (typeof document === 'undefined') {
    module.exports = {makeScenario};
} else {
    for (const id of ['count', 'shelves', 'size', 'styled', 'rtl', 'banner']) $(id).addEventListener('change', render);
    $('check').onclick = () => {
        if (!surface) return;
        render();
        const checks = [];
        const check = (name, pass) => checks.push((pass ? 'PASS ' : 'FAIL ') + name);
        const rows = [...surface.querySelectorAll('.verticalSection:not(.hide) .scrollSlider')];
        check('Visible row count', rows.length === (Number($('count').value) ? ({both: 3, resume: 2, nextup: 2, none: 1})[$('shelves').value] : 0));
        check('Rows scroll horizontally', rows.every(row => ['auto', 'scroll'].includes(surface.defaultView.getComputedStyle(row).overflowX)));
        const buttons = [...surface.querySelectorAll('.verticalSection:not(.hide) .cardOverlayContainer')];
        if (buttons.length) {
            const direction = $('rtl').checked ? 'right' : 'left';
            const art = rows.map(row => row.querySelector('.cardImageContainer').getBoundingClientRect());
            check('First artwork is in view', art[0].top >= 0 && art[0].bottom <= surface.documentElement.clientHeight + 1);
            if ($('styled').checked) {
                const headingEdges = rows.map(row => {
                    const title = row.closest('.verticalSection').querySelector('h2');
                    const range = surface.createRange();
                    range.selectNodeContents(title);
                    return range.getBoundingClientRect()[direction];
                });
                check('Headings align with artwork', art.every((rect,i) => Math.abs(rect[direction] - headingEdges[i]) <= 2));
                const banner = surface.querySelector('.jfgl-feature-title');
                if (banner) {
                    const primary = surface.querySelector('.jfgl-primary').getBoundingClientRect();
                    check('Feature aligns with artwork', [banner.getBoundingClientRect(), primary].every(rect => Math.abs(rect[direction] - art[0][direction]) <= 2));
                    check('Title clears header', banner.getBoundingClientRect().top >= surface.querySelector('.skinHeader').getBoundingClientRect().bottom);
                }
            }
            check('Visual order follows document order', art.every((rect, i) => !i || rect.top > art[i-1].top));
            check('No page-wide overflow', surface.documentElement.scrollWidth <= surface.documentElement.clientWidth + 1);
            buttons[0].focus({ preventScroll: true });
            check('First card accepts focus', surface.activeElement === buttons[0]);
            check('Cards preserve natural tab order', buttons.every(button => button.tabIndex === 0 && !button.disabled));
        }
        check('Progress remains attached to resume cards', surface.querySelectorAll('.itemProgressBar').length === (['both', 'resume'].includes($('shelves').value) ? Number($('count').value) : 0));
        $('results').textContent = checks.join(' · ');
        const report = $('results').closest('details');
        if (report) report.open = true;
    };
    frame = $('preview');
    frame.addEventListener('load', () => {
        surface = frame.contentDocument;
        surface.querySelector('.mainDrawerButton').onclick = () => $('shelves').focus();
        surface.querySelector('.headerSearchButton').onclick = () => {
            const dialog = surface.createElement('dialog');
            const input = surface.createElement('input');
            input.type = 'search';
            input.placeholder = 'Search sample titles';
            input.setAttribute('aria-label', input.placeholder);
            const list = surface.createElement('div');
            const update = () => {
                list.replaceChildren();
                for (const title of names.filter(name => name.toLowerCase().includes(input.value.toLowerCase()))) {
                    const entry = surface.createElement('p');
                    entry.textContent = title;
                    list.append(entry);
                }
                if (!list.children.length) list.textContent = 'No results';
            };
            input.oninput = update;
            const close = surface.createElement('button');
            close.textContent = 'Close';
            close.onclick = () => dialog.close();
            dialog.onclose = () => dialog.remove();
            dialog.append(input, list, close);
            surface.body.append(dialog);
            update();
            dialog.showModal();
        };
        render();
    }, {once: true});
    window.addEventListener('resize', () => {
        if ($('size').value === 'auto' && surface) {
            frame.style.width = frame.parentElement.clientWidth + 'px';
            frame.style.height = Math.max(420, innerHeight - frame.parentElement.offsetTop - 2) + 'px';
            surface.documentElement.className = frame.parentElement.clientWidth < 600 ? 'layout-mobile' : 'layout-desktop';
        }
    });
    const styles = [...document.querySelectorAll('head > style, head > link[rel="stylesheet"]')]
        .map(node => {
            if (node.tagName === 'STYLE') return node.outerHTML;
            const copy = node.cloneNode();
            copy.href = node.href;
            return copy.outerHTML;
        }).join('');
    frame.srcdoc = '<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1">'
        + styles + '</head><body>' + $('scene').innerHTML + '</body></html>';
}
