# Classic controls

Source reference [Jellyfin Web v12.4](https://github.com/jellyfin/jellyfin-web/tree/0a580ce8df89282dfd120b6d5efb8e106da23bd5/src).

- `elements/emby-input/emby-input.scss`, `elements/emby-select/emby-select.scss` and `elements/emby-button/emby-button.scss` supply native element styles and outline resets. Controls are scoped to settings containers and dialogs, excluding the dashboard document. The focus outline uses `!important` to override those resets.
- `components/actionSheet/actionSheet.ts` supplies `.actionSheet` and `.actionSheetMenuItem`. `components/dialogHelper/dialogHelper.js` supplies the dialog lifecycle. Native placement, scrolling and visibility remain intact.
- `components/toast/toast.ts` and `components/loading/loading.ts` supply toast and spinner hooks. Classic button titles are native browser tooltips and cannot be styled with CSS. The MUI Tooltip in `components/toolbar/AppToolbar.tsx` is left untouched. Loading decoration leaves native animation and visibility intact.
- Invalid fields with `aria-invalid="true"` receive a dashed border. Native validation and error colours remain unchanged. Coarse pointer fields, buttons and action sheet items receive minimum dimensions of 44 CSS pixels.
- Solid fills work with low effects and reduced transparency. Browser rendering and signed-in states remain unverified.
