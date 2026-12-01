window.Truhla = window.Truhla || {};

// Knihovna materiálů a globální nastavení výpočtu.
// Vlastní materiály jsou v localStorage, katalogy obchodů (katalog-demos.js, katalog-obi.js) jen pro čtení.
(function (T) {
  'use strict';
  const KLIC = 'truhla.materialy.v1';
  const KLIC_NAST = 'truhla.nastaveni.v1';

  // deska: formát formatD × formatS (vlákno vede po formatD), orez = okrajový ořez na každé straně
  // rezivo: průřez tloustka × sirka, obchodní délka
  const VYCHOZI = [
    { id: 'sparovka-buk-18', typ: 'deska', nazev: 'Spárovka buk 18 mm', tloustka: 18, formatD: 2000, formatS: 1200, vlakno: true, orez: 10, barva: '#d6ae84' },
    { id: 'sparovka-dub-20', typ: 'deska', nazev: 'Spárovka dub 20 mm', tloustka: 20, formatD: 2000, formatS: 1200, vlakno: true, orez: 10, barva: '#c49a6c' },
    { id: 'preklizka-18', typ: 'deska', nazev: 'Překližka bříza 18 mm', tloustka: 18, formatD: 2500, formatS: 1250, vlakno: true, orez: 10, barva: '#e9d5ac' },
    { id: 'preklizka-12', typ: 'deska', nazev: 'Překližka bříza 12 mm', tloustka: 12, formatD: 2500, formatS: 1250, vlakno: true, orez: 10, barva: '#eedcb8' },
    { id: 'lamino-18', typ: 'deska', nazev: 'Lamino bílé 18 mm', tloustka: 18, formatD: 2800, formatS: 2070, vlakno: false, orez: 10, barva: '#f1f0ec' },
    { id: 'prkno-smrk-24x120', typ: 'rezivo', nazev: 'Prkno smrk 24×120', tloustka: 24, sirka: 120, delka: 4000, barva: '#e8c99b' },
    { id: 'hranol-smrk-40x40', typ: 'rezivo', nazev: 'Hranol smrk 40×40', tloustka: 40, sirka: 40, delka: 3000, barva: '#cfa874' },
  ];
  const NAST_VYCHOZI = { prorez: 4, pridavekDelka: 20, pridavekSirka: 10 };

  const kopie = x => JSON.parse(JSON.stringify(x));
  function nacti(klic, vychozi) {
    try { const s = localStorage.getItem(klic); if (s) return JSON.parse(s); } catch (e) { /* bez úložiště */ }
    return kopie(vychozi);
  }
  function zapis(klic, hodnota) {
    try { localStorage.setItem(klic, JSON.stringify(hodnota)); } catch (e) { /* bez úložiště */ }
  }

  // Katalogy obchodů (jen pro čtení). Démos zůstává bez předpony v id skupin kvůli starším projektům.
  const ZDROJE = [
    { id: 'demos', nazev: 'Démos trade', web: 'demos-trade.cz', url: 'https://www.demos-trade.cz/', data: T.katalogDemos, predpona: '' },
    { id: 'obi', nazev: 'OBI', web: 'obi.cz', url: 'https://www.obi.cz/', data: T.katalogObi, predpona: 'obi:' },
  ].filter(z => z.data && z.data.materialy.length);
  const zdrojDodavatele = d => ZDROJE.find(z => z.data.materialy[0].dodavatel === d);
  const KATALOG = [].concat(...ZDROJE.map(z => z.data.materialy));
  const zKatalogu = id => KATALOG.find(m => m.id === id) || null;

  // Skupiny katalogu: stejný materiál, kvalita a tloušťka v různých formátech (délkách).
  // Uživatel volí skupinu, nářez z ní sám vybere nejlevnější kombinaci formátů.
  const klicSkupiny = m => m.nazev.replace(/ \(na obj\.\)$/, '').replace(/ · [^·]*$/, '');
  const idSkupiny = m => 'skupina:' + ((zdrojDodavatele(m.dodavatel) || {}).predpona || '') + klicSkupiny(m);
  const SKUPINY = new Map();
  KATALOG.forEach(m => {
    const id = idSkupiny(m);
    if (!SKUPINY.has(id)) SKUPINY.set(id, { id, typ: m.typ, skupina: true, kategorie: m.kategorie, nazev: klicSkupiny(m), dodavatel: m.dodavatel, formaty: [] });
    SKUPINY.get(id).formaty.push(m);
  });

  // Druh materiálu podle názvu – podle něj se hledá náhrada v jiném obchodě (stejný druh, nejbližší rozměr)
  const DRUHY = [
    [/^Spárovka (\S+)/, m => 'sparovka-' + m[1]], [/^Překližka/, 'preklizka'], [/^OSB/, 'osb'], [/^Laťovka/, 'latovka'],
    [/^Biodeska/, 'biodeska'], [/^MDF/, 'mdf'], [/^(HDF|Sololi|Sololak)/, 'hdf'], [/^DTD/, 'dtd'],
    [/^(KVH|BSH)/, 'kvh'], [/^Hranol/, 'hranol'], [/^Lať/, 'lat'], [/^Fošna/, 'fosna'],
    [/^Prkno.*hoblovan/, 'prkno-hobl'], [/^Prkno/, 'prkno'],
  ];
  const druh = nazev => {
    for (const [re, d] of DRUHY) { const m = nazev.match(re); if (m) return typeof d === 'function' ? d(m) : d; }
    return null;
  };

  // Vlastnosti pro kontroly ve výrobcích: tloušťka, barva a největší dostupný rozměr
  SKUPINY.forEach(s => {
    const f = s.formaty, max = k => Math.max(...f.map(m => m[k]));
    Object.assign(s, { tloustka: f[0].tloustka, barva: f[0].barva, druh: druh(s.nazev), zdroj: (zdrojDodavatele(s.dodavatel) || {}).id });
    if (s.typ === 'deska') Object.assign(s, { vlakno: f[0].vlakno, orez: f[0].orez, formatD: max('formatD'), formatS: max('formatS') });
    else Object.assign(s, { sirka: f[0].sirka, delka: max('delka') });
    const sCenou = f.filter(m => m.cena);
    if (sCenou.length) s.cenaOd = Math.min(...sCenou.map(m => m.cena / (m.typ === 'deska' ? m.formatD * m.formatS / 1e6 : m.delka / 1000)));
  });
  const skupinaPro = id => { const m = zKatalogu(id); return m ? SKUPINY.get(idSkupiny(m)) : null; };

  // když obchod daný druh nemá, zkusí se podobný (s přirážkou ve skóre)
  const PRIBUZNE = { fosna: ['kvh', 'hranol'], kvh: ['hranol'], hranol: ['kvh'], lat: ['hranol'], prkno: ['prkno-hobl'], 'prkno-hobl': ['prkno'] };

  // Náhrada skupiny v jiném obchodě: stejný (nebo příbuzný) druh a typ; deska ±3 mm tloušťky, řezivo průřez
  // v toleranci. Vybere nejbližší rozměr, při shodě levnější. null = obchod nic podobného nemá.
  function ekvivalent(s, zdroj) {
    if (!s || !s.skupina || s.zdroj === zdroj) return s;
    if (!s.druh) return null;
    const druhy = [s.druh].concat(PRIBUZNE[s.druh] || []);
    let nej = null, nejSkore = Infinity;
    SKUPINY.forEach(k => {
      if (k.zdroj !== zdroj || k.typ !== s.typ || !druhy.includes(k.druh)) return;
      let skore;
      if (s.typ === 'deska') {
        const dt = Math.abs(k.tloustka - s.tloustka);
        if (dt > 3) return;
        skore = dt * 10 - Math.min(k.formatS, 1300) / 1000;          // raději velký formát
      } else {
        const dt = Math.abs(k.tloustka - s.tloustka) / s.tloustka, ds = Math.abs(k.sirka - s.sirka) / s.sirka;
        if (dt > 0.25 || ds > 0.35) return;
        skore = dt * 2 + ds;
      }
      skore += (k.druh === s.druh ? 0 : 1) + (k.cenaOd || 0) / 1e5;
      if (skore < nejSkore) { nej = k; nejSkore = skore; }
    });
    return nej;
  }

  let seznam = nacti(KLIC, VYCHOZI); // vlastní materiály
  let nastaveni = Object.assign({}, NAST_VYCHOZI, nacti(KLIC_NAST, {}));
  const uloz = () => zapis(KLIC, seznam);

  T.materialy = {
    vse: () => seznam.concat(KATALOG, [...SKUPINY.values()]),
    vlastni: () => seznam,
    katalog: () => KATALOG,
    skupiny: () => [...SKUPINY.values()],
    zdroje: () => ZDROJE.map(({ id, nazev, web, url, data }) => ({ id, nazev, web, url, stazeno: data.stazeno })),
    // obchod, podle kterého se počítá (volí se u projektu); bez argumentu první
    zdroj(id) { const z = ZDROJE.find(x => x.id === id) || ZDROJE[0]; return z ? this.zdroje().find(x => x.id === z.id) : null; },
    jeKatalog: id => !!zKatalogu(id) || SKUPINY.has(id),
    // id materiálu ze zvoleného obchodu: vlastní materiál beze změny, katalogový přes ekvivalent; null = obchod nemá
    vZdroji(id, zdroj) {
      const s = SKUPINY.get(id) || skupinaPro(id);
      if (!s) return id;
      const e = ekvivalent(s, zdroj);
      return e ? e.id : null;
    },
    najdi: id => seznam.find(m => m.id === id) || zKatalogu(id) || SKUPINY.get(id),
    // starší projekty ukládaly konkrétní katalogový formát – převést na jeho skupinu
    normalizuj: id => { const s = skupinaPro(id); return s ? s.id : id; },
    pridej(m) {
      m.id = m.id || (m.typ + '-' + Date.now().toString(36));
      seznam.push(m);
      uloz();
      return m;
    },
    // kopie katalogové položky do vlastních, aby šla upravit
    zkopiruj(id) {
      const k = zKatalogu(id);
      if (!k) return null;
      return this.pridej(Object.assign(kopie(k), { id: undefined, nazev: k.nazev + ' (upraveno)' }));
    },
    zmen(id, zmeny) {
      const m = seznam.find(x => x.id === id);
      if (m) { Object.assign(m, zmeny); uloz(); }
    },
    odeber(id) {
      seznam = seznam.filter(m => m.id !== id);
      uloz();
    },
    obnovVychozi() {
      seznam = kopie(VYCHOZI);
      nastaveni = Object.assign({}, NAST_VYCHOZI);
      uloz();
      zapis(KLIC_NAST, nastaveni);
    },
    // přidá materiály, které v knihovně chybí (při importu projektu)
    sluc(list) {
      (list || []).forEach(m => { if (m && m.id && !this.najdi(m.id)) seznam.push(m); });
      uloz();
    },
    nastaveni: () => nastaveni,
    nastav(klic, hodnota) {
      nastaveni[klic] = hodnota;
      zapis(KLIC_NAST, nastaveni);
    },
  };
})(window.Truhla);
