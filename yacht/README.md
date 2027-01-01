# Marevane: yacht charter landing page (design and build sample)

A scroll-driven landing page. The background is one live 3D scene (three.js): Earth, a made-up Italian cove, three yachts, and a sky that runs from noon to night. Marevane, the yachts and the prices are invented.

## Edit
- Words, sections, FAQ, form: `src/index.html`
- Colours, type, spacing: `src/style.css` (variables at the top)
- Camera stops: the `SH` table in `src/main.js`. `t` target, `d` distance, `y`/`p` angles in degrees, `tod` time of day (0 noon to 3 night)
- Destinations: `DEST` in `src/main.js` and `D` in `build.sh`
- Yacht model: `src/boat.js`. Bay, sea and light: `src/bay.js`. Motion blur and colour: `src/post.js`

## Run and deploy
`npm install`, then `bash build.sh`. Upload `dist/` to any static host.

## Before real use
- Connect the form: it only validates and shows a message
- Point the WhatsApp and phone links at real numbers
- Conversion events go to `window.dataLayer` for Google Tag Manager: `cta_header`, `cta_hero`, `cta_yacht`, `explore_open`, `destination_view`, `inquiry_start`, `inquiry_sent`, `click_whatsapp`, `click_call`

## Credits
Earth day map: Solar System Scope (CC BY 4.0). Earth night, cloud and relief maps, and three.js: three.js project (MIT). Typeface: Ysabeau (SIL OFL). Everything else was made for this page.
