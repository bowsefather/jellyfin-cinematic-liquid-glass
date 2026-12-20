// Synthetic local states only. No authentication, storage, or network requests.
const one = selector => document.querySelector(selector);
const hide = (selector, value) => one(selector).classList.toggle('hide', value);
const login = () => {
    hide('#loginPage', false);
    hide('#indexPage', true);
    one('.backdropImage').classList.remove('displayingBackdropImage');
    hide('.manualLoginForm', false);
    hide('.visualLoginForm', true);
    hide('.fixture-error', true);
};
const users = () => {
    login();
    hide('.manualLoginForm', true);
    hide('.visualLoginForm', false);
    hide('.fixture-error', true);
};
const failure = () => { login(); hide('.fixture-error', false); };
let previousFocus;
function openDialog(message) {
    one('#fixture-message').textContent = typeof message === 'string' ? message : 'Sample dialog';
    previousFocus = document.activeElement;
    hide('.dialogContainer', false);
    one('.dialog').classList.add('opened');
    one('.dialogBackdrop').classList.add('dialogBackdropOpened');
    one('#fixture-close').focus();
}
function closeDialog() {
    one('.dialog').classList.remove('opened');
    one('.dialogBackdrop').classList.remove('dialogBackdropOpened');
    hide('.dialogContainer', true);
    previousFocus?.focus();
}
one('.manualLoginForm').addEventListener('submit', event => { event.preventDefault(); failure(); });
one('.btnManual').onclick = login;
one('#fixture-login').onclick = login;
one('#fixture-art').onclick = () => {
    hide('#loginPage', true);
    hide('#indexPage', false);
    one('.backdropImage').classList.add('displayingBackdropImage');
};
one('#fixture-users').onclick = users;
one('#fixture-failure').onclick = failure;
one('#fixture-menu').onclick = () => one('.mainDrawer').classList.toggle('hide');
one('.mainDrawerButton').onclick = one('#fixture-menu').onclick;
one('#fixture-dialog').onclick = openDialog;
one('.headerSearchButton').onclick = () => openDialog('Search preview');
one('.btnForgotPassword').onclick = () => openDialog('Recovery preview. No reset request is sent.');
one('.btnQuick').onclick = () => openDialog('Quick Connect preview. No code is generated.');
one('.btnSelectServer').onclick = () => openDialog('Server selection preview. No connection is attempted.');
one('.headerUserButton').onclick = users;
one('#divUsers button').onclick = login;
one('.headerBackButton').onclick = () => {
    if (!one('.mainDrawer').classList.contains('hide')) hide('.mainDrawer', true);
    else login();
};
for (const tab of document.querySelectorAll('.emby-tab-button')) {
    tab.onclick = () => {
        for (const other of document.querySelectorAll('.emby-tab-button')) {
            other.classList.toggle('emby-tab-button-active', other === tab);
            if (other === tab) other.setAttribute('aria-current', 'page');
            else other.removeAttribute('aria-current');
        }
        one('#fixture-art').click();
        one('#indexPage h1').textContent = tab.textContent;
    };
}
document.querySelectorAll('.navMenuOption').forEach((item, index) => {
    item.onclick = () => {
        document.querySelectorAll('.navMenuOption').forEach(i => i.classList.toggle('navMenuOption-selected', i === item));
        hide('.mainDrawer', true);
        document.querySelectorAll('.emby-tab-button')[index].click();
    };
});
one('#fixture-close').onclick = closeDialog;
document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && one('.dialog').classList.contains('opened')) closeDialog();
});
one('#fixture-mobile').onclick = () => {
    const root = document.documentElement;
    const mobile = root.classList.toggle('layout-mobile');
    root.classList.toggle('layout-desktop', !mobile);
};
one('#fixture-check').onclick = () => {
    const checks = [];
    const check = (name, pass) => checks.push((pass ? 'PASS ' : 'FAIL ') + name);
    const visible = selector => getComputedStyle(one(selector)).display !== 'none';
    one('#fixture-art').click();
    check('Artwork view visible', visible('#indexPage') && !visible('#loginPage'));
    const filterSupported = CSS.supports('backdrop-filter', 'blur(1px)') && CSS.supports('selector(:has(*))');
    const opaque = matchMedia('(forced-colors: active), (prefers-reduced-transparency: reduce)').matches;
    if (filterSupported && !opaque) {
        const filter = getComputedStyle(one('.skinHeader'), '::before').backdropFilter;
        check('Artwork header uses backdrop blur', filter !== 'none' && filter.includes('blur'));
    }
    login();
    if (CSS.supports('selector(:has(*))')) {
        check('Login hides artwork backdrop', getComputedStyle(one('.backdropContainer')).visibility === 'hidden');
    }
    check('Manual form visible, user tiles hidden', visible('.manualLoginForm') && !visible('.visualLoginForm'));
    one('#txtManualName').focus();
    check('Username accepts keyboard focus', document.activeElement === one('#txtManualName'));
    const focus = getComputedStyle(one('#txtManualName'));
    check('Username has visible focus', focus.outlineStyle !== 'none' && parseFloat(focus.outlineWidth) >= 3);
    check('Long username present', one('#txtManualName').value.length > 30);
    users();
    check('User selection visible', visible('.visualLoginForm') && !visible('.manualLoginForm'));
    failure();
    check('Failure visible as alert', visible('.fixture-error') && one('.fixture-error').getAttribute('role') === 'alert');
    hide('.mainDrawer', true);
    one('.mainDrawerButton').click();
    check('Drawer opens', visible('.mainDrawer'));
    one('.mainDrawerButton').click();
    check('Drawer closes', !visible('.mainDrawer'));
    one('#fixture-dialog').focus();
    openDialog();
    check('Dialog opens and receives focus', visible('.dialogContainer') && document.activeElement === one('#fixture-close'));
    closeDialog();
    check('Dialog closes and restores focus', !visible('.dialogContainer') && document.activeElement === one('#fixture-dialog'));
    check('Hidden cast remains hidden', !visible('.headerCastButton'));
    if (matchMedia('(pointer: coarse), (max-width: 40em)').matches) {
        const rect = one('#txtManualName').getBoundingClientRect();
        check('Mobile username target at least 44px', rect.height >= 44 && rect.width >= 44);
    }
    const activeTab = getComputedStyle(one('.emby-tab-button-active'));
    check('Active tab has underline', activeTab.textDecorationLine.includes('underline'));
    login();
    one('#fixture-results').textContent = checks.join('\n');
};
