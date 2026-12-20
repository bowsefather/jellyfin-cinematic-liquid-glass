// Reference fixture only. Run via HTTP with ?test=1. This file is never bundled.
window.addEventListener('load', () => {
    const controls = document.querySelector('#fixture-controls');
    const art = document.querySelector('#art');
    const action = document.querySelector('#art .detailButton');
    const output = document.querySelector('#fixture-results');
    controls.hidden = false;
    document.querySelector('#switch-art').onclick = () => {
        const dark = art.classList.toggle('fixture-dark');
        art.classList.toggle('fixture-bright', !dark);
    };
    document.querySelector('#switch-low').onclick = () => {
        const root = document.documentElement;
        if (root.dataset.jfglEffects === 'low') delete root.dataset.jfglEffects;
        else root.dataset.jfglEffects = 'low';
    };
    if (new URLSearchParams(location.search).get('test') !== '1') return;

    const supportsFilter = CSS.supports('backdrop-filter', 'blur(1px)') || CSS.supports('-webkit-backdrop-filter', 'blur(1px)');
    const supportsHas = CSS.supports('selector(:has(*))');
    const forced = matchMedia('(forced-colors: active)').matches;
    const reducedTransparency = matchMedia('(prefers-reduced-transparency: reduce)').matches;
    const filterOf = s => s.backdropFilter || s.webkitBackdropFilter || 'none';
    const opaque = forced || reducedTransparency || !supportsFilter;
    const results = [];
    const check = (name, pass, detail = '') => results.push({name, pass: Boolean(pass), detail});
    const style = () => getComputedStyle(action);
    const rgb = value => (value.match(/[\d.]+/g) || []).map(Number);
    // The fixture uses uniform black and white artwork, so blur leaves it unchanged.
    const composite = (color, backdrop) => {
        const alpha = color[3] ?? 1;
        return color.slice(0, 3).map((v, i) => v * alpha + backdrop[i] * (1 - alpha));
    };
    const luminance = color => {
        const [r, g, b] = color.map(v => {
            v /= 255;
            return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (a, b) => {
        const x = luminance(a), y = luminance(b);
        return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
    };
    const measure = (name, backdrop) => {
        const s = style();
        const bg = composite(rgb(s.backgroundColor), backdrop);
        const fg = rgb(getComputedStyle(action.querySelector('.detailButton-content')).color);
        const muted = rgb(getComputedStyle(document.querySelector('#fixture-muted')).color);
        const ratio = contrast(fg, bg), mutedRatio = contrast(muted, bg);
        // Forced colours may replace the synthetic artwork and computed colours.
        if (!forced) {
            check(name + ' text contrast', ratio >= 4.5, ratio.toFixed(2) + ':1');
            check(name + ' muted token contrast', mutedRatio >= 4.5, mutedRatio.toFixed(2) + ':1');
        }
        return {background: s.backgroundColor, filter: filterOf(s), bg};
    };
    try {
        const bright = measure('Bright art', [255, 255, 255]);
        art.classList.replace('fixture-bright', 'fixture-dark');
        const dark = measure('Dark art', [0, 0, 0]);
        if (opaque) {
            check('Opaque mode disables blur', bright.filter === 'none' && dark.filter === 'none', bright.filter);
        } else {
            check('Glass blur', bright.filter !== 'none' && dark.filter !== 'none', bright.filter);
            if (supportsHas) check('Glass responds to artwork', bright.bg[0] !== dark.bg[0]);
        }
        art.classList.replace('fixture-dark', 'fixture-bright');
        // With both stock art signals absent, the same control uses quiet glass.
        const marker = document.querySelector('.backdropImage');
        const localArt = document.querySelector('#itemBackdrop');
        const localStyle = localArt.getAttribute('style');
        marker.classList.remove('displayingBackdropImage');
        localArt.removeAttribute('style');
        const quiet = filterOf(style());
        if (!opaque && supportsHas) check('Missing artwork uses quiet glass', quiet !== bright.filter && quiet !== 'none', quiet);
        else if (opaque) check('Missing artwork remains unfiltered', quiet === 'none', quiet);
        marker.classList.add('displayingBackdropImage');
        localArt.setAttribute('style', localStyle);
        action.focus();
        const focus = style();
        check('Visible focus', document.activeElement === action && focus.outlineStyle !== 'none' && parseFloat(focus.outlineWidth) >= 3,
            focus.outlineWidth + ' ' + focus.outlineStyle);
        if (!forced) {
            const focusRatio = Math.min(contrast(rgb(focus.outlineColor), bright.bg), contrast(rgb(focus.outlineColor), dark.bg));
            check('Focus contrast against control fills', focusRatio >= 3, focusRatio.toFixed(2) + ':1');
        }
        check('Settings visible', getComputedStyle(document.querySelector('#displayPreferencesPage')).display !== 'none');
        const settingsFilter = filterOf(getComputedStyle(document.querySelector('#selectTheme')));
        if (opaque) check('Settings remain unfiltered', settingsFilter === 'none', settingsFilter);
        else check('Settings use quiet glass', settingsFilter !== 'none' && (supportsHas ? settingsFilter !== bright.filter : settingsFilter === bright.filter), settingsFilter);
        check('Hidden page remains hidden', getComputedStyle(document.querySelector('#hiddenPage')).display === 'none');
        const dialog = document.querySelector('.dialogContainer');
        check('Closed dialog hidden', getComputedStyle(dialog).display === 'none');
        dialog.classList.remove('hide');
        dialog.querySelector('.dialog').classList.add('opened');
        check('Opened dialog visible', getComputedStyle(dialog).display !== 'none');
        dialog.classList.add('hide');
        dialog.querySelector('.dialog').classList.remove('opened');
        document.documentElement.dataset.jfglEffects = 'low';
        const low = measure('Low effects', [255, 255, 255]);
        check('Low effects opaque and unfiltered', low.filter === 'none' && rgb(low.background).length === 3, low.background);
        delete document.documentElement.dataset.jfglEffects;
        // Remove backdrop support rules temporarily, preserving all other bundle rules.
        const sheet = document.querySelector('#theme-bundle').sheet;
        const original = Array.from(sheet.cssRules, rule => rule.cssText);
        try {
            let removed = 0;
            for (let i = sheet.cssRules.length - 1; i >= 0; i--) {
                const rule = sheet.cssRules[i];
                if (rule.type === CSSRule.SUPPORTS_RULE && rule.conditionText.includes('backdrop-filter')) {
                    sheet.deleteRule(i);
                    removed++;
                }
            }
            const fallback = measure('Fallback bright', [255, 255, 255]);
            check('Unsupported filter fallback opaque', removed > 0 && fallback.filter === 'none' && rgb(fallback.background).length === 3,
                fallback.background);
            art.classList.replace('fixture-bright', 'fixture-dark');
            measure('Fallback dark', [0, 0, 0]);
        } finally {
            while (sheet.cssRules.length) sheet.deleteRule(0);
            original.forEach((rule, index) => sheet.insertRule(rule, index));
            art.classList.replace('fixture-dark', 'fixture-bright');
        }
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
            check('Reduced motion transition', style().transitionDuration.split(',').every(v => parseFloat(v) === 0), style().transitionDuration);
        }
        if (matchMedia('(forced-colors: active)').matches) {
            check('Forced colours filter off', filterOf(style()) === 'none');
            check('Forced colours focus visible', style().outlineStyle !== 'none');
        }
    } catch (error) {
        check('Fixture execution', false, String(error));
    }
    output.hidden = false;
    output.textContent = results.map(r => (r.pass ? 'PASS ' : 'FAIL ') + r.name + (r.detail ? ' · ' + r.detail : '')).join('\n')
        + '\n' + results.filter(r => r.pass).length + '/' + results.length + ' passed'
        + '\nMedia checks run only when the browser reports those preferences.';
});
