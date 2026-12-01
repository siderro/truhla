"""Převede stažený katalog OBI (data/*.json ze scrape-obi.py) na js/katalog-obi.js.

Názvy skupin používají stejný slovník jako Démos (Spárovka smrk, OSB 3 …, KVH smrk, Prkno … hoblované),
aby aplikace našla k materiálu z jednoho obchodu ekvivalent v druhém. Ceny OBI jsou s DPH – převádíme na bez DPH.
"""
import json, re, sys, os, datetime

DATA, VYSTUP = sys.argv[1], sys.argv[2]
DPH = 1.21
BARVY = [('dub', '#c49a6c'), ('buk', '#d6ae84'), ('smrk', '#e8c99b'), ('borov', '#e3c08a'), ('bříz', '#e9d5ac'),
         ('topol', '#efe3c4'), ('akáci', '#c99c6b'), ('paulovn', '#ead8b4')]
vysledek, vynechano = [], {}


def vynech(kat, duvod):
    vynechano.setdefault(kat, {}).setdefault(duvod, 0)
    vynechano[kat][duvod] += 1


def barva_dle(text, vychozi):
    t = text.lower()
    return next((b for k, b in BARVY if k in t), vychozi)


def rozmery(nazev):
    """Tři rozměry v mm z textu „250 x 1,9 x 9,5 cm“ / „4 x 1200 x 600 mm“; None, když tam nejsou."""
    m = re.search(r'(\d+(?:,\d+)?)\s*x\s*(\d+(?:,\d+)?)\s*x\s*(\d+(?:,\d+)?)\s*(cm|mm)', nazev)
    if not m:
        return None
    r = [float(m.group(i).replace(',', '.')) for i in (1, 2, 3)]
    if m.group(4) == 'cm' or max(r) < 600:          # „210 x 19 x 2,6 mm“ je ve skutečnosti v cm
        r = [x * 10 for x in r]
    return [round(x, 1) if x % 1 else int(x) for x in r]


def tl(x):
    return str(x).replace('.', ',')


def pridej(polozka, typ, label, kategorie, barva, vlakno=True):
    r = rozmery(polozka['nazev'])
    if not r or not polozka['cena']:
        vynech(kategorie, 'bez rozměru nebo ceny'); return
    r = sorted(r)
    T, S, D = r
    if typ == 'deska':
        if not (3 <= T <= 60 and D <= 3100 and S <= 1300):
            vynech(kategorie, 'rozměr mimo rozsah'); return
        m = {'typ': 'deska', 'nazev': f'{label} {tl(T)} mm · {D}×{S}', 'tloustka': T, 'formatD': D, 'formatS': S,
             'vlakno': vlakno, 'orez': 10 if D > 1300 else 5}
    else:
        if not (8 <= T <= 160 and D <= 6000):
            vynech(kategorie, 'rozměr mimo rozsah'); return
        m = {'typ': 'rezivo', 'nazev': f'{label} {tl(T)}×{tl(S)} · {D} mm', 'tloustka': T, 'sirka': S, 'delka': D}
    m.update({'id': 'obi-' + polozka['sku'], 'kategorie': kategorie, 'barva': barva, 'dodavatel': 'OBI', 'kod': polozka['sku'],
              'puvodniNazev': polozka['nazev'], 'cena': round(polozka['cena'] / DPH, 2), 'dostupnost': 'e-shop', 'url': polozka['url']})
    vysledek.append(m)


def nacti(kat):
    return json.load(open(os.path.join(DATA, kat + '.json')))


for p in nacti('police-a-nabytkove-desky'):
    n = p['nazev']
    d = re.search(r'Spárovka\s+(?:Standard\s+|přírodní\s+)?(smrk|borovice|buk|dub|akácie|paulovnie|dubová|DUB)', n)
    if d and 'foli' not in n.lower().replace('nefoliována', ''):
        drevo = {'dubová': 'dub', 'DUB': 'dub'}.get(d.group(1), d.group(1))
        pridej(p, 'deska', f'Spárovka {drevo}', 'Spárovky', barva_dle(drevo, '#d6ae84'))
    elif 'masivního borového' in n:
        pridej(p, 'deska', 'Spárovka borovice masiv', 'Spárovky', '#e3c08a')
    elif 'Třívrstvá deska' in n:
        pridej(p, 'deska', 'Biodeska 3vrstvá smrk/jedle', 'Biodesky (třívrstvé)', '#e8c99b')
    elif re.search(r'Překližka', n) and not re.search(r'foli', n, re.I):
        d = re.search(r'(Bříza|Topol|Celobuk|Borovice)', n)
        drevo = {'Celobuk': 'buk'}.get(d.group(1), d.group(1).lower()) if d else ''
        pridej(p, 'deska', f'Překližka {drevo}'.strip(), 'Překližky truhlářské', barva_dle(drevo, '#e9d5ac'))
    else:
        vynech('police-a-nabytkove-desky', 'ostatní (lamino, police, konzole, hrany)')

for p in nacti('podkladove-desky'):
    n = p['nazev']
    if 'metráž' in n:
        vynech('podkladove-desky', 'metráž (cena za m²)'); continue
    if re.match(r'Kronospan Deska OSB 3 s rovnými hranami', n):
        pridej(p, 'deska', 'OSB 3 Kronospan RH', 'OSB', '#c9a45c', vlakno=False)
    else:
        vynech('podkladove-desky', 'pero a drážka / ostatní')

for kat in ('hoblovane-rezivo', 'rezivo', 'konstrukcni-drevo-a-lepene-vrstvene-hranoly'):
    for p in nacti(kat):
        n = p['nazev']
        if re.search(r'impregn|douglas|modřín|Cetris|CETRIS|buk|Schodnice|Víceúčel|bednění|Spálenský|Kreativo', n):
            vynech(kat, 'impregnované, jiné dřevo, lišty a speciální'); continue
        r = rozmery(n)
        tloustka = min(r) if r else 0
        hobl = 'Hoblovan' in n and 'hrubě řezané' not in n
        if n.startswith('Rettenmeier KVH'):
            pridej(p, 'rezivo', 'KVH smrk/jedle', 'Řezivo – KVH hranoly', '#e8c99b')
        elif 'Lepený vrstvený hranol' in n:
            pridej(p, 'rezivo', 'BSH hranol smrk/jedle', 'Řezivo – KVH hranoly', '#e8c99b')
        elif 'hranol' in n.lower():
            pridej(p, 'rezivo', 'Hranol smrk/jedle' + (' hoblovaný' if hobl else ''), 'Řezivo – hranoly a latě', '#cfa874')
        elif 'Lať' in n or 'lať' in n:
            pridej(p, 'rezivo', 'Lať smrk/jedle' + (' hoblovaná' if hobl else ''), 'Řezivo – hranoly a latě', '#cfa874')
        elif 'prkno' in n.lower():
            if tloustka >= 38:
                pridej(p, 'rezivo', 'Fošna smrk/jedle neopracovaná', 'Řezivo – prkna a fošny', '#e8c99b')
            elif hobl:
                pridej(p, 'rezivo', 'Prkno smrk/jedle hoblované', 'Řezivo – hoblovaná prkna', '#e8c99b')
            else:
                pridej(p, 'rezivo', 'Prkno smrk/jedle neopracované', 'Řezivo – prkna a fošny', '#e8c99b')
        else:
            vynech(kat, 'ostatní')

# duplicitní SKU (stejný výrobek ve dvou kategoriích) jen jednou
vysledek = list({m['id']: m for m in vysledek}.values())
poradi = {k: i for i, k in enumerate(['Spárovky', 'Překližky truhlářské', 'OSB', 'Biodesky (třívrstvé)', 'Řezivo – KVH hranoly',
                                      'Řezivo – hranoly a latě', 'Řezivo – hoblovaná prkna', 'Řezivo – prkna a fošny'])}
vysledek.sort(key=lambda m: (poradi.get(m['kategorie'], 99), re.sub(r'\s[\d,]+(?: mm|×).*', '', m['nazev']), m['tloustka'],
                             m.get('sirka', 0), m.get('formatD', m.get('delka'))))

dnes = datetime.date.today().isoformat()
with open(VYSTUP, 'w') as f:
    f.write('window.Truhla = window.Truhla || {};\n\n')
    f.write(f'// Katalog materiálů OBI (www.obi.cz, e-shop), staženo {dnes}.\n')
    f.write('// Ceny v Kč bez DPH za kus (e-shop uvádí s DPH, děleno 1,21). Generovaný soubor – needitovat ručně.\n')
    f.write(f"window.Truhla.katalogObi = {{ stazeno: '{dnes}', materialy: [\n")
    for m in vysledek:
        f.write('  ' + json.dumps(m, ensure_ascii=False) + ',\n')
    f.write(']};\n')

from collections import Counter
print(len(vysledek), 'materiálů')
for k, v in Counter(m['kategorie'] for m in vysledek).items():
    print(f'  {k}: {v}')
print('vynecháno:', json.dumps(vynechano, ensure_ascii=False, indent=1))
