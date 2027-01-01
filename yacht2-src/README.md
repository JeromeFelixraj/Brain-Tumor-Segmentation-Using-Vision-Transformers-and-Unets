# Marevane: yacht charter landing page (design and build sample)

Real photographs that move: water flows and the view leans in 3D as you move the mouse or scroll. The flight from space is a set of pre-rendered frames. Marevane, the yacht names and the prices are invented. The yachts in the photos are stand-ins.

## Edit
- Words, sections, FAQ, form and the photo panels (`parts`): `src/index.html`
- Colours, type, spacing: `src/style.css`
- Photos and how each one moves: the `SC` table in `src/main.js`
- Photo shader: `src/live.js`. Depth maps: `maps.py`. Flight frames: `frames.py`

## Run and deploy
`bash build.sh`, then upload `dist/` to any static host.

## Before real use
- Replace the stock photos and fill the five empty photo slots for each part of the yacht
- Connect the form: it only validates and shows a message
- Point the WhatsApp and phone links at real numbers

## Credits
Photos from Unsplash: Maverick Frame, Viktor Ritsvall, nikldn, Hugh Whyte, redcharlie, Eugene Chystiakov. Earth: Solar System Scope (CC BY 4.0). Typeface: Ysabeau (SIL OFL).
