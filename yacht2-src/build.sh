set -e
cd /home/claude/live; mkdir -p dist; cp -r pub/* dist/
npx esbuild src/main.js --bundle --minify --format=esm --target=es2021 --outfile=dist/main.js --log-level=warning
python3 - <<'P'
D=[("Amalfi and Capri","May to September"),("The Cyclades","June to October"),("Côte d’Azur","May to September"),("The Grenadines","December to April"),("The Maldives","November to April")]
h=open('src/index.html').read()
h=h.replace('__DEST__',''.join(f'<li><button data-dest="{i}" aria-pressed="false"><b>{n}</b><span>{w}</span></button></li>' for i,(n,w) in enumerate(D))).replace('__OPT__',''.join(f'<option>{n}</option>' for n,_ in D)).replace('__PINS__',''.join(f'<div class="pin" aria-hidden="true"><span>{n}</span></div>' for n,_ in D)).replace('__CSS__',open('src/style.css').read())
open('dist/index.html','w').write(h)
P
ls -la dist | awk '{s+=$5;print $5,$9} END{print s}'
