// Settings > Display: one slider per piece of glass, over a small live sample. Applies at once, on this browser only.
import { enabled } from './config.mjs';
import { LEVELS, PARTS, readFrost, writeFrost } from './frost.mjs';
import { installGlass } from './glass.mjs';

function node(tag, className, text) {
    const item = document.createElement(tag);
    if (className) item.className = className;
    if (text) item.textContent = text;
    return item;
}
const word = n => LEVELS.find(([, level]) => level === n)?.[0] ?? n + '% frosted';

export function showGlassSettings(page) {
    if (!enabled || !page) return;
    for (const old of page.querySelectorAll('.jfgl-frost-panel')) { old.stopGlass?.(); old.remove(); }
    const panel = node('section', 'jfgl-safe-panel jfgl-frost-panel');
    panel.append(node('h2', 'sectionTitle', 'Glass'), node('p', 'fieldDescription', 'Slide from clear to frosted. Changes apply at once, in this browser only.'));

    const scene = node('div', 'jfgl-frost-scene');
    scene.setAttribute('aria-hidden', 'true');
    const samples = {};
    for (const [part, text] of [['bars', 'Movies    Shows    Anime'], ['controls', '‹   ›'], ['player', '1:04:12   ▶   2:35:00']]) {
        samples[part] = node('div', 'jfgl-frost-sample jfgl-frost-sample-' + part);
        samples[part].append(node('span', null, text));
        scene.append(samples[part]);
    }
    panel.append(scene);

    const value = readFrost();
    for (const [part, label] of Object.entries(PARTS)) {
        const row = node('div', 'jfgl-frost-row');
        const id = 'jfgl-frost-' + part;
        const name = node('label', null, label);
        name.htmlFor = id;
        const out = node('output', null, word(value[part]));
        out.htmlFor = id;
        const slider = node('input', 'jfgl-frost-slider');
        Object.assign(slider, { type: 'range', id, min: 0, max: 100, step: 5, value: value[part] });
        const quick = node('div', 'jfgl-frost-levels');
        const show = () => {
            out.textContent = word(value[part]);
            slider.setAttribute('aria-valuetext', out.textContent);
            for (const button of quick.children) button.setAttribute('aria-pressed', String(Number(button.value) === value[part]));
        };
        const set = n => { value[part] = n; writeFrost(value); show(); };
        for (const [text, level] of LEVELS) {
            const button = node('button', null, text);
            button.type = 'button';
            button.value = level;
            button.setAttribute('aria-label', label + ': ' + text);
            button.addEventListener('click', () => { slider.value = level; set(level); });
            quick.append(button);
        }
        slider.addEventListener('input', () => set(Number(slider.value)));
        show();
        row.append(name, out, slider, quick);
        panel.append(row);
    }
    page.append(panel);
    const stops = [
        installGlass(samples.player, { blur: 12, scale: 56, band: 26, saturate: 1.55, margin: 14, frost: 'player' }),
        installGlass(samples.controls, { blur: 5, scale: 34, band: 18, frost: 'controls' })
    ];
    panel.stopGlass = () => stops.splice(0).forEach(stop => stop());
    page.addEventListener('viewdestroy', panel.stopGlass, { once: true });
}
