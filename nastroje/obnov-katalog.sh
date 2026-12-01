#!/bin/sh
# Znovu stáhne katalogy Démos trade a OBI a přegeneruje js/katalog-demos.js a js/katalog-obi.js.
set -e
cd "$(dirname "$0")/.."
D=$(mktemp -d)
for c in sparovky preklizky-truhlarske preklizky-vodevzdorne-surove mdf-surove drevotrisky-surove hdf-surove-a-sololit masivni deskove-plosne latovky-dyhovane biodesky; do
  python3 -I nastroje/scrape.py "$c" 20 > "$D/$c.json"
done
# lamino: jen skladem, 18 mm, 2800×2070
python3 -I nastroje/scrape.py dtd-laminovane 40 '&product_filter_form%5BavailabilitiesData%5D%5B%5D=3&product_filter_form%5Bparameters%5D%5B52%5D%5B%5D=51&product_filter_form%5Bparameters%5D%5B96%5D%5B%5D=21' > "$D/dtd-laminovane.json"
python3 -I nastroje/generuj.py "$D" js/katalog-demos.js

# OBI (e-shop obi.cz): spárovky a překližky, OSB, řezivo – ceny s DPH, generátor přepočte na bez DPH
O=$(mktemp -d)
for c in montaz-nabytku/police-a-nabytkove-desky/c/917 stavebni-drevo/podkladove-desky/c/776 stavebni-drevo/hoblovane-rezivo/c/1822 \
         stavebni-drevo/konstrukcni-drevo-a-lepene-vrstvene-hranoly/c/1823 stavebni-drevo/rezivo/c/1540; do
  python3 -I nastroje/scrape-obi.py "$c" 30 > "$O/$(echo "$c" | cut -d/ -f2).json"
done
python3 -I nastroje/generuj-obi.py "$O" js/katalog-obi.js
