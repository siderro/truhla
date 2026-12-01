"""Stáhne produkty kategorie obi.cz (z JSON-LD výpisu) jako JSON: scrape-obi.py <cesta-kategorie> [max_stran]"""
import re, sys, json, time, urllib.request
BASE = 'https://www.obi.cz/'
UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'


def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    return urllib.request.urlopen(req, timeout=60).read().decode('utf-8', 'replace')


def parse(page):
    for b in re.findall(r'<script[^>]*application/ld\+json[^>]*>(.*?)</script>', page, re.S):
        j = json.loads(b)
        if j.get('@type') == 'ItemList':
            return [e['item'] for e in j['itemListElement']]
    return []


cat = sys.argv[1]; maxp = int(sys.argv[2]) if len(sys.argv) > 2 else 30
res = {}
for p in range(1, maxp + 1):
    items = parse(get(f'{BASE}{cat}?page={p}'))
    new = [i for i in items if i['sku'] not in res]
    for i in items:
        res[i['sku']] = {'sku': i['sku'], 'nazev': i['name'], 'url': BASE.rstrip('/') + i['url'], 'kategorie': i.get('category', ''),
                         'cena': float(i['offers']['price']) if i.get('offers', {}).get('price') else None}
    if not new:
        break
    time.sleep(0.5)
json.dump(list(res.values()), sys.stdout, ensure_ascii=False, indent=0)
