window.Truhla = window.Truhla || {};

// Propojení: formulář (táhlo + pole) → generátor dílů → kusovník, nářez, 3D.
(function (T) {
  'use strict';
  const $ = id => document.getElementById(id);
  const M = T.materialy;
  let stav = null;
  let naplanovano = false;
  let popiskyKloubu = ['Otevřít víko', 'Zavřít víko'];
  let posledniVysledek = null, posledniNarez = null;                       // pro export objednávky a kusovníku
  const VYCHOZI_PRODUKT = 'lavice-truhla-luby'; // nejsnazší na ruční výrobu

  const produkt = () => T.produkty[stav.produkt];
  // parametry společné všem výrobkům
  const SPOLECNE = [
    { skupina: 'Rozměry', klic: 'pocet', nazev: 'Počet kusů', napoveda: 'řežou se společně', typ: 'cislo', min: 1, max: 20, krok: 1, vychozi: 1, jednotka: 'ks' },
  ];
  const parametry = () => produkt().parametry.concat(SPOLECNE);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function vychoziParametry(p) {
    const v = {};
    SPOLECNE.concat(p.parametry).forEach(d => { v[d.klic] = d.vychozi; });
    return v;
  }
  function novyStav(idProduktu) {
    return { produkt: idProduktu, nazev: 'Nový projekt', zdroj: stav ? stav.zdroj : undefined, params: vychoziParametry(T.produkty[idProduktu]) };
  }
  function nastavStav(s) {
    if (!s || !T.produkty[s.produkt]) s = novyStav(T.produkty[VYCHOZI_PRODUKT] ? VYCHOZI_PRODUKT : Object.keys(T.produkty)[0]);
    const pr = T.produkty[s.produkt];
    if (pr.migruj && s.params) pr.migruj(s.params);
    s.params = Object.assign(vychoziParametry(pr), s.params || {});
    SPOLECNE.concat(pr.parametry).forEach(d => { if (d.typ === 'material') s.params[d.klic] = M.normalizuj(s.params[d.klic]); });
    if (s.zdroj !== MIX) s.zdroj = (M.zdroj(s.zdroj) || {}).id;   // starší projekty: první katalog (Démos)
    s.pevne = s.pevne || [];
    stav = s;
    $('produkt').value = stav.produkt;
    ulozenaVerze = null;                               // po prvním výpočtu (oznacUlozeno níž) je tohle výchozí stav
    const pr2 = produkt();
    // text štítku náročnosti doplní výpočet (vykresliSouhrn)
    $('popisProduktu').innerHTML = '<span class="narocnost"></span> ' + esc(pr2.podtitul || '');
    $('nazevProjektu').value = stav.nazev || '';
    vykresliFormular();
    prepocitej();
    oznacUlozeno();
    cenyVariant();
  }

  function toast(text) {
    const t = $('toast');
    t.textContent = text;
    t.hidden = false;
    clearTimeout(toast.casovac);
    toast.casovac = setTimeout(() => { t.hidden = true; }, 2200);
  }

  // ---------- formulář ----------
  // Panel shora: Výrobek → Rozměry (s počtem kusů) → Materiál (obchod, varianty s cenou) → skupiny s hlavními
  // parametry → skupiny jen s podrobnostmi → Materiál po dílech. Všechno rozbalené; ve skupině hlavní parametry první,
  // závislá pole odsazená, v hlavičce počet změn a návrat k výchozím. Každé číslo má táhlo.
  // Formulář se staví jen při změně výrobku; předvolba / načtení projektu jen přepíše hodnoty (synchronizuj).
  function prvek(tag, atributy) {
    const e = document.createElement(tag);
    Object.entries(atributy || {}).forEach(([k, v]) => { e[k] = v; });
    return e;
  }

  const kc = x => Math.round(x).toLocaleString('cs-CZ') + ' Kč';
  const KATEGORIE = [['lavice', 'Lavice s úložným prostorem'], ['predsin', 'Předsíň a bydlení'], ['dilna', 'Dílna a zahrada']];
  // díly jen pro 3D náznak (kování, elektro) nejdou do kusovníku, nářezu ani ceny
  const vyrobni = dily => dily.filter(d => !d.jen3d);
  const SJEDNOCENE = { 'Ozuby': 'Spoje', 'Čepy a drážky': 'Spoje', 'Drážky a čepy': 'Spoje' };
  const MAT_PO_DILECH = 'Materiál po dílech';
  const tvarZmen = n => `${n} ${n === 1 ? 'změna' : n < 5 ? 'změny' : 'změn'}`;

  // výběr materiálu: jen desky nebo jen řezivo (podle výchozího materiálu dílu), lamino jen když je zvolené;
  // když některá varianta dá dílu jiný typ (např. panel slepený z prken), nabídnout oba
  const typMat = d => {
    if (d.typMat) return d.typMat;
    const typ = id => (M.najdi(M.normalizuj(id)) || {}).typ;
    const t = typ(d.vychozi);
    const jine = (produkt().predvolby || []).some(sk => sk.moznosti.some(m => m.params[d.klic] && typ(m.params[d.klic]) !== t));
    return jine ? 'oba' : t || 'oba';
  };
  const LAMINO = /^Lamino/;
  const popisSkupiny = s => {
    const deska = s.typ === 'deska';
    return s.nazev + (s.cenaOd ? ` · od ${kc(s.cenaOd)}/${deska ? 'm²' : 'bm'}` : '');
  };
  // Obchod (zdroj katalogu) je součást projektu. Parametry si drží materiál, jak byl zvolen (předvolby jsou
  // z Démos); pro výpočet a zobrazení se katalogový materiál převede na náhradu ze zvoleného obchodu.
  // chybi = parametry, ke kterým obchod nic podobného nemá – počítá se s původním materiálem.
  function vZdroji(params) {
    if (stav.zdroj === MIX) return nejlevneji(params);
    const p = Object.assign({}, params), chybi = [];
    parametry().forEach(d => {
      if (d.typ !== 'material') return;
      const id = M.vZdroji(p[d.klic], stav.zdroj);
      if (id) p[d.klic] = id; else chybi.push(d);
    });
    return { p, chybi };
  }

  // Režim „Nejlevněji“: každý katalogový materiál z obchodu, kde díly z něj vyjdou nejlevněji (a všechny se
  // vejdou na formáty). Materiál vybraný ručně (stav.pevne) se nemění. Rozměry dílů z výchozího výpočtu.
  const MIX = 'mix';
  function nejlevneji(params) {
    const p = Object.assign({}, params);
    let dily;
    try { dily = vyrobni(produkt().generuj(p, M).dily); } catch (e) { return { p, chybi: [] }; }
    const pocet = Math.max(1, Math.round(p.pocet || 1));
    const volne = parametry().filter(d => d.typ === 'material' && !stav.pevne.includes(d.klic));
    const volba = new Map();
    new Set(volne.map(d => p[d.klic])).forEach(id => {
      const kandidati = [...new Set(M.zdroje().map(z => M.vZdroji(id, z.id)).filter(Boolean))];
      const casti = dily.filter(x => x.material === id);
      if (kandidati.length < 2 || !casti.length) return;
      let nej = id, nejCena = Infinity;
      kandidati.forEach(k => {
        const n = T.narez.spocitej(casti.map(x => Object.assign({}, x, { material: k })), M, pocet);
        const radky = n.desky.concat(n.rezivo);
        if (n.chyby.length || radky.some(r => r.cena === null)) return;
        const cena = radky.reduce((a, r) => a + r.cena, 0);
        if (cena < nejCena) { nej = k; nejCena = cena; }
      });
      volba.set(id, nej);
    });
    volne.forEach(d => { if (volba.has(p[d.klic])) p[d.klic] = volba.get(p[d.klic]); });
    return { p, chybi: [] };
  }
  let posledniEf = null;                             // materiály posledního výpočtu (pro zobrazení ve výběrech)
  const zobrazeny = (klic, id) => stav.zdroj === MIX ? ((posledniEf && posledniEf.p[klic]) || id) : M.vZdroji(id, stav.zdroj) || id;

  // Hledání materiálu po slovech: bez ohledu na diakritiku a velikost písmen; samotné číslo = přesná tloušťka
  // (u řeziva i šířka), takže „9“ nenajde 19 mm; „40x40“ najde „40×40“.
  const proHledani = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/(\d)\s*[x×]\s*(\d)/g, '$1x$2');
  const slovaHledani = t => proHledani(t).split(/\s+/).filter(Boolean);
  const sediHledani = (m, slova, text) => slova.every(w => (/^\d+([.,]\d+)?$/.test(w)
    ? [m.tloustka, m.typ === 'rezivo' ? m.sirka : null].includes(+w.replace(',', '.'))
    : proHledani(text).includes(w)));
  const rozmerMat = m => (m.typ === 'deska' ? `${m.tloustka} mm · až ${m.formatD} × ${m.formatS}` : `${m.tloustka} × ${m.sirka} · až ${m.delka} mm`);

  // Výběr materiálu s hledáním (místo dlouhého <select>): tlačítko ukazuje zvolený materiál, po otevření
  // pole „Hledat…“ a seznam ve skupinách jako dřív (Moje desky / Moje řezivo / Obchod – kategorie).
  // Navenek se chová jako select: vlastnost value a událost change.
  let citacVyberu = 0;
  function vyberMaterialu(hodnota, typ) {
    const id = 'vyberMat' + (++citacVyberu);
    const obal = prvek('div', { className: 'vyber-mat' });
    const tl = prvek('button', { type: 'button', className: 'vyber-mat-tlacitko' });
    tl.setAttribute('aria-haspopup', 'listbox');
    tl.setAttribute('aria-expanded', 'false');
    const panel = prvek('div', { className: 'vyber-mat-panel', hidden: true });
    const hledat = prvek('input', { type: 'search', placeholder: 'Hledat, např. překližka 9', autocomplete: 'off' });
    hledat.setAttribute('role', 'combobox');
    hledat.setAttribute('aria-controls', id);
    hledat.setAttribute('aria-autocomplete', 'list');
    hledat.setAttribute('aria-label', 'Hledat materiál');
    const seznam = prvek('ul', { className: 'vyber-mat-seznam', id });
    seznam.setAttribute('role', 'listbox');
    panel.append(hledat, seznam);
    obal.append(tl, panel);

    const sedi = m => typ === 'oba' || m.typ === typ;
    const nabidka = () => {
      const skupiny = new Map([
        ['Moje desky', M.vlastni().filter(m => m.typ === 'deska' && sedi(m))],
        ['Moje řezivo', M.vlastni().filter(m => m.typ === 'rezivo' && sedi(m))],
      ]);
      M.skupiny().forEach(s => {
        if ((stav.zdroj !== MIX && s.zdroj !== stav.zdroj) || !sedi(s) || (LAMINO.test(s.kategorie) && s.id !== hodn)) return;
        const k = s.dodavatel + ' – ' + s.kategorie;
        if (!skupiny.has(k)) skupiny.set(k, []);
        skupiny.get(k).push(s);
      });
      return skupiny;
    };
    const cenaMat = m => (m.skupina ? m.cenaOd : m.cena && (m.typ === 'deska' ? m.cena / (m.formatD * m.formatS / 1e6) : m.cena / (m.delka / 1000)));
    const detail = m => {
      const c = cenaMat(m);
      return [rozmerMat(m), c ? `od ${kc(c)}/${m.typ === 'deska' ? 'm²' : 'bm'}` : 'bez ceny', stav.zdroj === MIX && m.dodavatel].filter(Boolean).join(' · ');
    };

    let hodn = hodnota, polozky = [], aktivni = -1;
    const popisTlacitka = () => {
      const m = M.najdi(hodn), z = M.zdroj(stav.zdroj);
      const nabizeno = [...nabidka().values()].some(l => l.some(x => x.id === hodn));
      tl.textContent = '';
      if (!m) { tl.append('Materiál už v knihovně není – vyber náhradu'); return; }
      tl.append(prvek('span', { className: 'vzorek', style: `background:${m.barva}` }), m.nazev);
      tl.append(prvek('small', { textContent: nabizeno ? detail(m) : `${m.dodavatel || 'vlastní'} (${z.nazev} nemá náhradu)` }));
      tl.title = m.nazev;
    };
    const oznac = i => {
      if (aktivni >= 0 && polozky[aktivni]) polozky[aktivni].classList.remove('aktivni');
      aktivni = i;
      if (i < 0 || !polozky[i]) { hledat.removeAttribute('aria-activedescendant'); return; }
      polozky[i].classList.add('aktivni');
      hledat.setAttribute('aria-activedescendant', polozky[i].id);
      polozky[i].scrollIntoView({ block: 'nearest' });
    };
    const vykresli = () => {
      const slova = slovaHledani(hledat.value);
      seznam.textContent = '';
      polozky = [];
      nabidka().forEach((list, popis) => {
        const vyhovuje = list.filter(m => sediHledani(m, slova, `${m.nazev} ${m.dodavatel || ''} ${m.kategorie || ''} ${popis}`));
        if (!vyhovuje.length) return;
        const h = prvek('li', { className: 'vyber-mat-skupina', textContent: popis });
        h.setAttribute('role', 'presentation');
        seznam.append(h);
        vyhovuje.forEach(m => {
          const li = prvek('li', { id: id + '-' + polozky.length, className: 'vyber-mat-polozka' });
          li.setAttribute('role', 'option');
          li.setAttribute('aria-selected', String(m.id === hodn));
          li.append(prvek('span', { className: 'vzorek', style: `background:${m.barva}` }), prvek('span', { textContent: m.nazev }), prvek('small', { textContent: detail(m) }));
          li.dataset.id = m.id;
          seznam.append(li);
          polozky.push(li);
        });
      });
      if (!polozky.length) {
        const li = prvek('li', { className: 'vyber-mat-nic' });
        li.setAttribute('role', 'presentation');
        li.append('Nic nenalezeno – ', prvek('button', { type: 'button', className: 'odkaz', textContent: 'přidej vlastní materiál' }));
        li.querySelector('button').addEventListener('click', () => { zavri(); document.querySelector('.zalozky [data-tab="knihovna"]').click(); });
        seznam.append(li);
      }
      const vybrany = polozky.findIndex(li => li.dataset.id === hodn);
      oznac(vybrany >= 0 ? vybrany : polozky.length ? 0 : -1);
    };
    const venku = e => { if (!obal.contains(e.target)) zavri(); };
    const otevri = (text = '') => {
      if (!panel.hidden) return;
      panel.hidden = false;
      tl.setAttribute('aria-expanded', 'true');
      hledat.value = text;
      vykresli();
      hledat.focus();
      document.addEventListener('pointerdown', venku);
    };
    function zavri(fokus) {
      if (panel.hidden) return;
      panel.hidden = true;
      tl.setAttribute('aria-expanded', 'false');
      document.removeEventListener('pointerdown', venku);
      if (fokus) tl.focus();
    }
    const vyber = li => {
      if (!li) return;
      zavri(true);
      if (li.dataset.id === hodn) return;
      obal.value = li.dataset.id;
      obal.dispatchEvent(new Event('change'));
    };

    tl.addEventListener('click', () => (panel.hidden ? otevri() : zavri()));
    tl.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); otevri(); }
      else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && e.key !== ' ') { e.preventDefault(); otevri(e.key); }
    });
    hledat.addEventListener('input', vykresli);
    hledat.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); oznac(Math.min(polozky.length - 1, aktivni + 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); oznac(Math.max(0, aktivni - 1)); }
      else if (e.key === 'Enter') { e.preventDefault(); vyber(polozky[aktivni]); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); zavri(true); }
      else if (e.key === 'Tab') zavri();
    });
    seznam.addEventListener('pointermove', e => { const li = e.target.closest('.vyber-mat-polozka'); if (li) oznac(polozky.indexOf(li)); });
    seznam.addEventListener('click', e => vyber(e.target.closest('.vyber-mat-polozka')));

    Object.defineProperty(obal, 'value', { get: () => hodn, set: v => { hodn = v; popisTlacitka(); } });
    Object.defineProperty(obal, 'id', { get: () => tl.id, set: v => { tl.id = v; } });   // <label for> míří na tlačítko
    popisTlacitka();
    return obal;
  }

  function popisek(d, id) {
    const lab = prvek('label', { htmlFor: id });
    lab.append(prvek('span', { className: 'pole-nazev', textContent: d.nazev }));
    if (d.napoveda) lab.append(prvek('span', { className: 'napoveda', textContent: d.napoveda }));
    return lab;
  }

  // řádek parametru; r._nastav(v) přepíše zobrazenou hodnotu bez překreslení
  function radek(d) {
    const r = prvek('div', { className: 'pole pole-' + d.typ });
    r.dataset.klic = d.klic;
    const id = 'p-' + d.klic;

    if (d.typ === 'prepinac') {
      const cb = prvek('input', { type: 'checkbox', id });
      cb.addEventListener('change', () => nastav(d, cb.checked));
      r.append(cb, popisek(d, id));
      r._nastav = v => { cb.checked = !!v; };
    } else if (d.typ === 'cislo') {
      r.append(popisek(d, id));
      const ovl = prvek('div', { className: 'ovladac' });
      const pole = prvek('input', { type: 'number', id, step: d.krok, min: d.min, max: d.max });
      const jed = prvek('span', { className: 'jednotka', id: id + '-j', textContent: d.jednotka || 'mm' });
      pole.setAttribute('aria-describedby', jed.id);
      const tahlo = prvek('input', { type: 'range', min: d.min, max: d.max, step: d.krok, tabIndex: -1 });
      tahlo.setAttribute('aria-hidden', 'true');
      tahlo.addEventListener('input', () => { pole.value = tahlo.value; nastav(d, +tahlo.value); });
      ovl.append(tahlo);
      pole.addEventListener('input', () => {
        const x = pole.valueAsNumber;
        if (!Number.isFinite(x)) return;
        tahlo.value = x;
        nastav(d, x);
      });
      // po opuštění pole: prázdné vrátit, mimo rozsah zarazit na kraj
      pole.addEventListener('change', () => {
        const x = pole.valueAsNumber;
        if (!Number.isFinite(x)) { r._nastav(stav.params[d.klic]); return; }
        const y = Math.min(d.max, Math.max(d.min, x));
        if (y !== x) { r._nastav(y); nastav(d, y); toast(`${d.nazev}: rozsah ${d.min}–${d.max} ${d.jednotka || 'mm'}`); }
      });
      ovl.append(pole, jed);
      r.append(ovl);
      r._nastav = v => { pole.value = v; tahlo.value = v; };
    } else {
      r.append(popisek(d, id));
      const sel = d.typ === 'material' ? vyberMaterialu(stav.params[d.klic], typMat(d)) : prvek('select');
      if (d.typ === 'volba') d.moznosti.forEach(([hod, popis]) => sel.append(new Option(popis, hod)));
      sel.id = id;
      sel.addEventListener('change', () => {
        if (d.typ === 'material' && !stav.pevne.includes(d.klic)) stav.pevne.push(d.klic);   // ruční volba – Nejlevněji ji nemění
        nastav(d, sel.value);
      });
      r.append(sel);
      r._nastav = v => { sel.value = d.typ === 'material' ? zobrazeny(d.klic, v) : v; };
    }
    r._nastav(stav.params[d.klic]);
    return r;
  }

  // ---------- předvolby (materiálové varianty s cenou) ----------
  const predvolbaParams = m => Object.fromEntries(Object.entries(m.params)
    .map(([k, v]) => [k, typeof v === 'string' ? M.normalizuj(v) : v]));
  const predvolbaSedi = m => Object.entries(predvolbaParams(m)).every(([k, v]) => stav.params[k] === v);

  function vykresliPredvolby(f) {
    const skupiny = produkt().predvolby || [];
    skupiny.forEach((sk, i) => {
      const box = prvek('div', { className: 'predvolby' });
      const tlacitka = prvek('div', { className: 'predvolby-tlacitka', role: 'group' });
      if (skupiny.length > 1) {
        const nadpis = prvek('div', { className: 'predvolby-nadpis', id: 'predvolby-' + i, textContent: sk.skupina });
        tlacitka.setAttribute('aria-labelledby', nadpis.id);
        box.append(nadpis);
      } else tlacitka.setAttribute('aria-label', 'Materiálová varianta');
      sk.moznosti.forEach(m => {
        const b = prvek('button', { type: 'button', className: 'predvolba' });
        b.append(prvek('span', { className: 'predvolba-nazev', textContent: m.nazev }), prvek('span', { className: 'predvolba-cena' }));
        b.addEventListener('click', () => {
          Object.assign(stav.params, predvolbaParams(m));
          stav.pevne = stav.pevne.filter(k => !(k in m.params));
          synchronizuj();
          prepocitej();
          cenyVariant();
        });
        b._predvolba = m;
        tlacitka.append(b);
      });
      box.append(tlacitka, prvek('p', { className: 'predvolby-popis' }));
      f.append(box);
    });
  }

  // výběr obchodu, podle jehož katalogu se počítá materiál a cena
  function vykresliZdroje(f) {
    const zdroje = M.zdroje();
    if (zdroje.length < 2) return;
    const box = prvek('div', { className: 'zdroje' });
    box.append(prvek('span', { className: 'zdroje-nadpis', id: 'zdroje-nadpis', textContent: 'Nakupuji v' }));
    const tlacitka = prvek('div', { className: 'zdroje-tlacitka', role: 'group' });
    tlacitka.setAttribute('aria-labelledby', 'zdroje-nadpis');
    zdroje.concat([{ id: MIX, nazev: 'Nejlevněji', popis: 'Každý materiál z obchodu, kde díly z něj vyjdou levněji (a vejdou se na jeho formáty); ručně vybraný materiál zůstává' }]).forEach(z => {
      const b = prvek('button', { type: 'button', className: 'zdroj' + (z.id === stav.zdroj ? ' aktivni' : ''), textContent: z.nazev,
        title: z.popis || `Katalog ${z.web}, staženo ${new Date(z.stazeno).toLocaleDateString('cs-CZ')}` });
      b.setAttribute('aria-pressed', z.id === stav.zdroj);
      b.addEventListener('click', () => {
        if (stav.zdroj === z.id) return;
        stav.zdroj = z.id;
        vykresliFormular();
        prepocitej();
        cenyVariant();
      });
      tlacitka.append(b);
    });
    box.append(tlacitka);
    f.append(box);
  }

  // zvýrazní předvolbu, která odpovídá aktuálním parametrům, a vypíše její popis
  function aktualizujPredvolby() {
    document.querySelectorAll('#formular .predvolby').forEach(box => {
      let aktivni = null;
      box.querySelectorAll('.predvolba').forEach(b => {
        const shoda = predvolbaSedi(b._predvolba);
        b.classList.toggle('aktivni', shoda);
        b.setAttribute('aria-pressed', shoda);
        if (shoda && !aktivni) aktivni = b._predvolba;
      });
      box.querySelector('.predvolby-popis').textContent = aktivni ? aktivni.popis : 'Vlastní výběr – upraveno v materiálu po dílech.';
    });
  }

  // Cena materiálu pro každou variantu při současných rozměrech – jen po dokončené změně, ne při tažení táhla
  let casovacCen = null;
  function cenyVariant() {
    clearTimeout(casovacCen);
    casovacCen = setTimeout(() => {
      const pocet = Math.max(1, Math.round(stav.params.pocet || 1));
      document.querySelectorAll('#formular .predvolba').forEach(b => {
        let cena = 0, neuplne = false;
        try {
          const v = produkt().generuj(vZdroji(Object.assign({}, stav.params, predvolbaParams(b._predvolba))).p, M);
          const n = T.narez.spocitej(vyrobni(v.dily), M, pocet);
          cena = n.desky.concat(n.rezivo).reduce((a, r) => a + (r.cena || 0), 0);
          neuplne = n.chyby.length > 0;
        } catch (e) { /* cena se nezobrazí */ }
        const el = b.querySelector('.predvolba-cena');
        el.textContent = cena ? kc(cena) + (neuplne ? ' · neúplné' : '') : '';
        el.title = neuplne ? 'Některé díly se nevejdou na formáty tohoto materiálu – cena je bez nich' : '';
      });
    }, 250);
  }

  // rozřazení parametrů do skupin (skupina platí i pro následující parametry); materiály jdou do „Materiál po dílech“.
  // Hlavní = bez „pokrocile“, nebo s výslovnou sekcí rozmery/provedeni (přepínač a jeho závislá pole drží u sebe).
  function rozrad() {
    let sk = 'Ostatní';
    return parametry().map(d => {
      if (d.skupina) sk = d.skupina;
      const skupina = d.typ === 'material' ? MAT_PO_DILECH : d.sekce === 'material' ? null : SJEDNOCENE[sk] || sk;
      const hlavni = !d.pokrocile || d.sekce === 'rozmery' || d.sekce === 'provedeni';
      return { d, skupina, hlavni };
    });
  }

  // výchozí hodnoty pro porovnání „změněno“: výchozí parametry + aktivní materiálové varianty
  function zaklad() {
    const z = vychoziParametry(produkt());
    parametry().forEach(d => { if (d.typ === 'material') z[d.klic] = M.normalizuj(z[d.klic]); });
    (produkt().predvolby || []).forEach(sk => {
      const m = sk.moznosti.find(predvolbaSedi);
      if (m) Object.assign(z, predvolbaParams(m));
    });
    return z;
  }

  // skupina parametrů: nadpis, počet změn a návrat k výchozím, pod ním řádky (vždy rozbalené)
  function blokSkupiny(nazev, trida) {
    const sec = prvek('section', { className: 'skupina ' + (trida || '') });
    const hlava = prvek('div', { className: 'skupina-hlava' });
    hlava.append(prvek('h3', { textContent: nazev }));
    sec.append(hlava);
    return sec;
  }

  function vykresliFormular() {
    const f = $('formular');
    f.innerHTML = '';
    const skupiny = new Map();
    const mimo = [];                                   // parametry do bloku Materiál (počet kusů)
    rozrad().forEach(x => {
      if (x.skupina === null) { mimo.push(x.d); return; }
      if (!skupiny.has(x.skupina)) skupiny.set(x.skupina, []);
      skupiny.get(x.skupina).push(x);
    });
    // pořadí: Rozměry → Materiál (obchod, varianty) → skupiny s hlavními parametry → jen podrobné skupiny → Materiál po dílech
    const nazvy = [...skupiny.keys()].filter(n => n !== MAT_PO_DILECH && n !== 'Rozměry');
    const hlavni = nazvy.filter(n => skupiny.get(n).some(x => x.hlavni));
    const poradi = (skupiny.has('Rozměry') ? ['Rozměry'] : []).concat(['#material'], hlavni,
      nazvy.filter(n => !hlavni.includes(n)), skupiny.has(MAT_PO_DILECH) ? [MAT_PO_DILECH] : []);

    poradi.forEach(nazev => {
      if (nazev === '#material') {
        const sec = blokSkupiny('Materiál', 'skupina-material');
        vykresliZdroje(sec);
        vykresliPredvolby(sec);
        mimo.forEach(d => sec.append(radek(d)));
        if (skupiny.has(MAT_PO_DILECH)) {
          const odkaz = prvek('button', { type: 'button', className: 'odkaz-po-dilech', textContent: 'Upravit materiál po dílech ↓' });
          odkaz.addEventListener('click', () => {
            const cil = document.querySelector(`#formular .skupina[data-skupina="${MAT_PO_DILECH}"]`);
            if (cil) cil.scrollIntoView({ block: 'start', behavior: 'smooth' });
          });
          sec.append(odkaz);
        }
        f.append(sec);
        return;
      }
      const polozky = skupiny.get(nazev).slice().sort((a, b) => b.hlavni - a.hlavni);
      const sec = blokSkupiny(nazev);
      sec.dataset.skupina = nazev;
      const hlava = sec.querySelector('.skupina-hlava');
      const zpet = prvek('button', { type: 'button', className: 'skupina-zpet', textContent: 'výchozí', title: 'Vrátit výchozí hodnoty skupiny' });
      zpet.addEventListener('click', () => {
        const z = zaklad();
        polozky.forEach(x => { stav.params[x.d.klic] = z[x.d.klic]; });
        stav.pevne = stav.pevne.filter(k => !polozky.some(x => x.d.klic === k));
        synchronizuj();
        prepocitej();
        cenyVariant();
      });
      hlava.append(prvek('span', { className: 'skupina-zmeny' }), zpet);
      polozky.forEach(x => {
        const r = radek(x.d);
        if (x.d.kdyz) r.classList.add('zavisle');
        sec.append(r);
      });
      f.append(sec);
    });
    aktualizujViditelnost();
    aktualizujPredvolby();
  }

  // přepíše hodnoty ve formuláři podle stavu (po předvolbě, návratu k výchozím)
  function synchronizuj() {
    document.querySelectorAll('#formular .pole').forEach(r => r._nastav(stav.params[r.dataset.klic]));
    aktualizujViditelnost();
    aktualizujPredvolby();
  }

  function aktualizujViditelnost() {
    for (const d of parametry()) {
      const r = document.querySelector(`#formular .pole[data-klic="${d.klic}"]`);
      if (r) r.hidden = d.kdyz ? !d.kdyz(stav.params) : false;
    }
    // skupina, ve které je všechno skryté, se nezobrazí
    document.querySelectorAll('#formular .skupina[data-skupina]').forEach(fs => {
      fs.hidden = ![...fs.querySelectorAll('.pole')].some(r => !r.hidden);
    });
  }

  // tečka u změněné hodnoty a počet změn v hlavičce skupiny
  function aktualizujZmeny() {
    const z = zaklad();
    document.querySelectorAll('#formular .pole').forEach(r => {
      const zmena = !r.hidden && stav.params[r.dataset.klic] !== z[r.dataset.klic];
      r.classList.toggle('zmeneno', zmena);
      r.title = zmena ? `Změněno, výchozí: ${z[r.dataset.klic] === true ? 'ano' : z[r.dataset.klic] === false ? 'ne' : (M.najdi(z[r.dataset.klic]) || {}).nazev || z[r.dataset.klic]}` : '';
    });
    document.querySelectorAll('#formular .skupina[data-skupina]').forEach(det => {
      const n = det.querySelectorAll('.pole.zmeneno').length;
      det.querySelector('.skupina-zmeny').textContent = n ? tvarZmen(n) : '';
      det.querySelector('.skupina-zpet').hidden = !n;
    });
  }

  function nastav(d, hodnota) {
    stav.params[d.klic] = hodnota;
    if (d.typ !== 'cislo') aktualizujViditelnost();
    naplanuj();
  }

  function naplanuj() {
    if (naplanovano) return;
    naplanovano = true;
    requestAnimationFrame(() => { naplanovano = false; prepocitej(); });
  }

  // ---------- výpočet ----------
  function prepocitej() {
    let v;
    const ef = vZdroji(stav.params);
    posledniEf = ef;
    try {
      v = produkt().generuj(ef.p, M);
    } catch (e) {
      console.error(e);
      $('varovani').innerHTML = `<div class="chyba">Chyba výpočtu: ${esc(e.message)}</div>`;
      return;
    }
    const pocet = Math.max(1, Math.round(stav.params.pocet || 1));
    const narez = T.narez.spocitej(vyrobni(v.dily), M, pocet);
    posledniNarez = narez;
    posledniVysledek = { v, pocet };
    T.kusovnik.vykresli($('tab-kusovnik'), vyrobni(v.dily), M, pocet, v.kovani, v.souhrn);
    T.narez.vykresli($('tab-spotreba'), narez);
    T.cepy.vykresli($('tab-cepy'), v.vykresy, pocet);
    vykresliSouhrn(v, narez, pocet);
    aktualizujPredvolby();
    aktualizujZmeny();
    // v režimu Nejlevněji se volba obchodu mění s rozměry – výběry materiálu ukázat podle výpočtu
    if (stav.zdroj === MIX) document.querySelectorAll('#formular .pole-material').forEach(r => r._nastav(stav.params[r.dataset.klic]));
    const z = M.zdroj(stav.zdroj);
    const nahrady = ef.chybi.length ? [{ klic: ef.chybi.map(d => d.klic),
      text: `${z.nazev} nemá nic podobného pro: ${ef.chybi.map(d => d.nazev).join(', ')} – počítáno s materiálem z jiného obchodu.` }] : [];
    $('varovani').innerHTML = nahrady.concat(v.varovani, narez.upozorneni).map(vykresliVarovani).join('')
      + [...new Set(narez.chyby)].map(t => {                          // stejný díl víckrát → jedna hláška s počtem
        const n = narez.chyby.filter(x => x === t).length;
        return `<div class="chyba">${esc(t)}${n > 1 ? ` (${n} ks)` : ''}</div>`;
      }).join('');
    // v náhledu jen rozměry a objem, celý souhrn konstrukce je nahoře v kusovníku
    const casti = (v.souhrn || '').split(' · ');
    $('rozmery').textContent = [casti[0], ...casti.slice(1).filter(c => /úložn|objem/.test(c))].join(' · ');
    $('rozmery').title = v.souhrn || '';
    // tlačítko kloubu: víko na pantech, nebo skládání (výrobek si dá vlastní popisky)
    popiskyKloubu = v.kloub || ['Otevřít víko', 'Zavřít víko'];
    $('btnViko').hidden = !v.dily.some(d => d.skupina === 'viko' || d.boxy.some(b => b.pant));
    $('btnViko').textContent = popiskyKloubu[T.viewer.kloubOtevren() ? 1 : 0];
    T.viewer.update({ dily: v.dily, M, klic: stav.produkt });
    T.ulozeni.ulozAktualni(stav);
    ukazNeulozeno();
  }

  // tečka na „Uložit“, když se projekt liší od uložené verze (nový projekt: od výchozího stavu)
  let ulozenaVerze = null;
  const otisk = () => JSON.stringify(stav);
  function oznacUlozeno() { ulozenaVerze = otisk(); ukazNeulozeno(); }
  function ukazNeulozeno() {
    const zmena = ulozenaVerze !== null && otisk() !== ulozenaVerze;
    $('btnUlozit').classList.toggle('neulozeno', zmena);
    $('btnUlozit').title = zmena ? 'Projekt má neuložené změny' : '';
  }

  // ---------- varování s odkazem na pole ----------
  // Výrobek vrací varování jako text, nebo { text, klic } – klic (nebo pole klíčů) je parametr, kterým se problém
  // řeší. Klik na varování odroluje panel k prvnímu poli, zaměří ho a pole zabliká; další klíče jsou odkazy.
  const nazevParametru = k => (parametry().find(d => d.klic === k) || {}).nazev;
  function vykresliVarovani(t) {
    const text = typeof t === 'string' ? t : t.text;
    const vsechny = [].concat(typeof t === 'string' ? [] : t.klic || []).filter(nazevParametru);
    // pole skrytá podmínkou (kdyz) přeskočit, pokud zbude aspoň jedno viditelné
    const videt = vsechny.filter(k => { const r = document.querySelector(`#formular .pole[data-klic="${k}"]`); return r && !r.closest('[hidden]'); });
    const klice = videt.length ? videt : vsechny;
    if (!klice.length) return `<div class="upozorneni">${esc(text)}</div>`;
    const odkazy = klice.map(k => `<button type="button" class="odkaz-pole" data-klic="${esc(k)}">${esc(nazevParametru(k))}</button>`).join(', ');
    return `<div class="upozorneni s-odkazem" data-klic="${esc(klice[0])}" title="Ukázat v nastavení">${esc(text)} <span class="odkazy">→ ${odkazy}</span></div>`;
  }

  function ukazPole(klic) {
    const r = document.querySelector(`#formular .pole[data-klic="${klic}"]`);
    if (!r || r.closest('[hidden]')) { toast(`„${nazevParametru(klic)}“ je teď skryté – zapni nastavení, na kterém závisí.`); return; }
    r.scrollIntoView({ block: 'center', behavior: 'smooth' });
    const pole = $('p-' + klic);
    if (pole) pole.focus({ preventScroll: true });
    r.classList.remove('blik');
    void r.offsetWidth;                                // restart animace při opakovaném kliku
    r.classList.add('blik');
  }

  // ---------- souhrn: cena a náročnost ----------
  function vykresliSouhrn(v, narez, pocet) {
    const radky = narez.desky.concat(narez.rezivo);
    const cena = radky.reduce((a, r) => a + (r.cena || 0), 0);
    const bezCeny = [...new Set(radky.filter(r => r.cena === null).map(r => r.mat.nazev))];
    const { vyrezu, dlabu, drazek, sikmych } = praceNaSpojich(v, pocet);
    const dilu = vyrobni(v.dily).reduce((a, d) => a + d.pocet, 0) * pocet;
    const [narocnost, trida] = narocnostVyrobku(v);
    const kus = (hodnota, popis, cls = '') => `<div class="souhrn-kus ${cls}"><strong>${hodnota}</strong><span>${popis}</span></div>`;
    const popisCeny = 'materiál bez DPH' + (bezCeny.length ? `<br>chybí cena: ${esc(bezCeny.join(', '))}` : '')
      + (narez.chyby.length ? '<br>bez dílů, které se nevešly' : '');
    let h = kus(cena ? kc(cena) : '—', popisCeny)
      + kus(`${dilu} ks`, 'dílů')
      + kus([vyrezu && `${vyrezu} výřezů`, dlabu && `${dlabu} dlabů`, drazek && `${drazek} drážek`, sikmych && `${sikmych} šikmých řezů`].filter(Boolean).join(' · ') || 'bez spojů', 'práce na spojích')
      + kus(narocnost, 'náročnost ruční výroby', trida);
    const tip = dlabu > 20 && produkt().tipNarocnost;
    $('souhrnVyroby').innerHTML = h + (tip ? `<p class="souhrn-tip">${esc(tip)}</p>` : '');
    // štítek pod výběrem výrobku ukazuje tutéž náročnost jako dlaždice
    const stitek = $('popisProduktu').querySelector('.narocnost');
    if (stitek) { stitek.textContent = narocnost; stitek.className = `narocnost n${NAROCNOST_TRIDY.indexOf(trida) + 1}`; }
  }

  // operace na spojích podle výkresů (pocetDrazek = drážky i na plochách mimo hlavní pohled)
  function praceNaSpojich(v, pocet) {
    const vyk = v.vykresy || [];
    const soucet = f => vyk.reduce((a, x) => a + f(x) * x.ks, 0) * pocet;
    return { vyrezu: soucet(x => x.vyrezu), dlabu: soucet(x => x.dlabu),
      drazek: soucet(x => x.pocetDrazek ?? (x.drazky || []).length), sikmych: soucet(x => x.sikmych || 0) };
  }
  // náročnost jednoho kusu (nezávisí na počtu kusů): hrubé body – dlab ručně ≈ 4 výřezy, drážka ≈ 3
  const NAROCNOST_TRIDY = ['snadne', 'stredni', 'narocne'];
  function narocnostVyrobku(v) {
    const { vyrezu, dlabu, drazek, sikmych } = praceNaSpojich(v, 1);
    const body = vyrezu + 4 * dlabu + 3 * drazek + sikmych;
    return body < 60 ? ['snadné', 'snadne'] : body < 150 ? ['střední', 'stredni'] : ['náročné', 'narocne'];
  }

  // ---------- knihovna materiálů ----------
  function vykresliKnihovnu() {
    const n = M.nastaveni();
    const pole = (klic, popis, hod, jednotka) =>
      `<label class="nast">${popis}<span><input type="number" min="0" step="1" data-nast="${klic}" value="${hod}"> ${jednotka}</span></label>`;
    let h = '<h3>Nastavení výpočtu</h3><div class="nastaveni">'
      + pole('prorez', 'Prořez pily', n.prorez, 'mm')
      + pole('pridavekDelka', 'Přídavek na délku (řezivo)', n.pridavekDelka, 'mm')
      + pole('pridavekSirka', 'Přídavek na šířku panelu (řezivo)', n.pridavekSirka, 'mm')
      + '</div>';

    const vstup = (m, k, typ = 'number') =>
      `<input type="${typ}" data-id="${esc(m.id)}" data-k="${k}" value="${esc(m[k])}"${typ === 'number' ? ' min="0"' : ''}>`;

    h += '<h3>Vlastní desky</h3><div class="posuv"><table class="tabulka knihovna"><thead><tr><th>Název</th><th>Tl.</th><th>Formát D</th><th>Formát Š</th><th>Ořez</th><th>Vlákno</th><th>Barva</th><th></th></tr></thead><tbody>';
    M.vlastni().filter(m => m.typ === 'deska').forEach(m => {
      h += `<tr><td>${vstup(m, 'nazev', 'text')}</td><td>${vstup(m, 'tloustka')}</td><td>${vstup(m, 'formatD')}</td><td>${vstup(m, 'formatS')}</td><td>${vstup(m, 'orez')}</td>`
        + `<td class="c"><input type="checkbox" data-id="${esc(m.id)}" data-k="vlakno"${m.vlakno ? ' checked' : ''}></td><td>${vstup(m, 'barva', 'color')}</td>`
        + `<td><button class="maly" data-smazat="${esc(m.id)}" title="Smazat">✕</button></td></tr>`;
    });
    h += '</tbody></table></div><button id="pridatDesku">+ Přidat desku</button>';

    h += '<h3>Vlastní řezivo</h3><div class="posuv"><table class="tabulka knihovna"><thead><tr><th>Název</th><th>Tl.</th><th>Šířka</th><th>Délka</th><th>Barva</th><th></th></tr></thead><tbody>';
    M.vlastni().filter(m => m.typ === 'rezivo').forEach(m => {
      h += `<tr><td>${vstup(m, 'nazev', 'text')}</td><td>${vstup(m, 'tloustka')}</td><td>${vstup(m, 'sirka')}</td><td>${vstup(m, 'delka')}</td><td>${vstup(m, 'barva', 'color')}</td>`
        + `<td><button class="maly" data-smazat="${esc(m.id)}" title="Smazat">✕</button></td></tr>`;
    });
    h += '</tbody></table></div><button id="pridatRezivo">+ Přidat řezivo</button>'
      + '<p class="obnovit-materialy"><button id="obnovitMaterialy" title="Smaže tvoje úpravy vlastních desek a řeziva">Obnovit výchozí materiály…</button></p>';

    const kategorie = [...new Set(M.katalog().map(m => m.kategorie))];
    if (kategorie.length) {
      const zdroje = M.zdroje(), pocet = z => M.katalog().filter(m => m.dodavatel === z.nazev).length;
      h += `<h3>Katalogy obchodů</h3><p class="pozn">${zdroje.map(z => `${esc(z.nazev)}: ${pocet(z)} položek z ${esc(z.web)}, staženo ${esc(new Date(z.stazeno).toLocaleDateString('cs-CZ'))}`).join(' · ')}. `
        + 'Ceny jsou orientační, v Kč bez DPH za kus (OBI přepočteno z ceny s DPH). Obchod zvolíš v panelu u Materiálu. '
        + 'Chceš-li u položky změnit ořez nebo barvu, zkopíruj ji do vlastních.</p>'
        + '<div class="filtr-katalogu">'
        + '<select id="katalogZdroj" aria-label="Obchod"><option value="">Všechny obchody</option>'
        + zdroje.map(z => `<option${z.nazev === filtrKatalogu.dodavatel ? ' selected' : ''}>${esc(z.nazev)}</option>`).join('') + '</select>'
        + `<input type="search" id="katalogHledat" placeholder="Hledat (např. buk 18, OSB, bílá)…" aria-label="Hledat v katalogu" value="${esc(filtrKatalogu.text)}">`
        + '<select id="katalogKategorie" aria-label="Kategorie"><option value="">Všechny kategorie</option>'
        + kategorie.map(k => `<option${k === filtrKatalogu.kategorie ? ' selected' : ''}>${esc(k)}</option>`).join('') + '</select>'
        + `<label><input type="checkbox" id="katalogSkladem"${filtrKatalogu.skladem ? ' checked' : ''}> jen skladem (OBI skladovost neuvádí)</label>`
        + '</div><div class="posuv"><table class="tabulka"><thead><tr><th>Název</th><th>Obchod</th><th>Rozměr</th><th class="c">Cena bez DPH</th><th>Dostupnost</th><th>Kód</th><th></th></tr></thead>'
        + '<tbody id="katalogRadky"></tbody></table></div><p class="pozn" id="katalogPocet"></p>';
    }

    const el = $('tab-knihovna');
    el.innerHTML = h;
    if (kategorie.length) vykresliKatalog();
  }

  const filtrKatalogu = { text: '', kategorie: '', skladem: false, dodavatel: '' };
  const KROK_KATALOGU = 50;
  let radkuKatalogu = KROK_KATALOGU;               // kolik řádků katalogu je vidět (Zobrazit další)

  function vykresliKatalog() {
    const slova = slovaHledani(filtrKatalogu.text);
    const vyhovuje = M.katalog().filter(m =>
      (!filtrKatalogu.dodavatel || m.dodavatel === filtrKatalogu.dodavatel)
      && (!filtrKatalogu.kategorie || m.kategorie === filtrKatalogu.kategorie)
      && (!filtrKatalogu.skladem || m.dostupnost === 'skladem')
      && sediHledani(m, slova, `${m.nazev} ${m.puvodniNazev} ${m.kod}`));
    $('katalogRadky').innerHTML = vyhovuje.slice(0, radkuKatalogu).map(m => {
      const rozmer = m.typ === 'deska' ? `${m.formatD} × ${m.formatS} × ${m.tloustka}` : `${m.tloustka} × ${m.sirka} × ${m.delka}`;
      return `<tr><td><span class="vzorek" style="background:${esc(m.barva)}"></span>${esc(m.nazev)}</td><td>${esc(m.dodavatel)}</td><td>${rozmer}</td>`
        + `<td class="c">${m.cena ? kc(m.cena) : '—'}</td><td>${esc(m.dostupnost)}</td>`
        + `<td><a href="${esc(m.url)}" target="_blank" rel="noopener">${esc(m.kod)}</a></td>`
        + `<td><button class="maly" data-kopirovat="${esc(m.id)}" title="Zkopírovat do vlastních materiálů">Kopírovat</button></td></tr>`;
    }).join('');
    const zbyva = vyhovuje.length - radkuKatalogu;
    $('katalogPocet').innerHTML = zbyva > 0
      ? `Zobrazeno ${radkuKatalogu} z ${vyhovuje.length} položek. <button type="button" id="katalogDalsi">Zobrazit dalších ${Math.min(KROK_KATALOGU, zbyva)}</button>`
      : `${vyhovuje.length} položek.`;
  }

  function poZmeneMaterialu() {
    vykresliFormular();
    prepocitej();
    cenyVariant();
  }

  function navazKnihovnu() {
    const el = $('tab-knihovna');
    el.addEventListener('input', e => {
      if (e.target.id === 'katalogHledat') { filtrKatalogu.text = e.target.value; radkuKatalogu = KROK_KATALOGU; vykresliKatalog(); }
    });
    el.addEventListener('change', e => {
      const t = e.target;
      if (t.id === 'katalogHledat') return;
      if (t.id === 'katalogKategorie' || t.id === 'katalogSkladem' || t.id === 'katalogZdroj') {
        filtrKatalogu.dodavatel = $('katalogZdroj').value;
        filtrKatalogu.kategorie = $('katalogKategorie').value;
        filtrKatalogu.skladem = $('katalogSkladem').checked;
        radkuKatalogu = KROK_KATALOGU;
        vykresliKatalog();
      } else if (t.dataset.nast) {
        M.nastav(t.dataset.nast, Math.max(0, t.valueAsNumber || 0));
        prepocitej();
      } else if (t.dataset.id) {
        const k = t.dataset.k;
        const hod = t.type === 'checkbox' ? t.checked : t.type === 'number' ? Math.max(0, t.valueAsNumber || 0) : t.value;
        M.zmen(t.dataset.id, { [k]: hod });
        poZmeneMaterialu();
      }
    });
    el.addEventListener('click', e => {
      const t = e.target;
      if (t.id === 'katalogDalsi') { radkuKatalogu += KROK_KATALOGU; vykresliKatalog(); return; }
      if (t.dataset.kopirovat) {
        const m = M.zkopiruj(t.dataset.kopirovat);
        if (m) { vykresliKnihovnu(); poZmeneMaterialu(); toast(`Zkopírováno do vlastních: ${m.nazev}`); }
      } else if (t.dataset.smazat) {
        const m = M.najdi(t.dataset.smazat);
        if (m && confirm(`Smazat materiál „${m.nazev}“?`)) { M.odeber(m.id); vykresliKnihovnu(); poZmeneMaterialu(); }
      } else if (t.id === 'pridatDesku') {
        M.pridej({ typ: 'deska', nazev: 'Nová deska', tloustka: 18, formatD: 2800, formatS: 2070, vlakno: true, orez: 10, barva: '#d9c2a0' });
        vykresliKnihovnu(); poZmeneMaterialu();
      } else if (t.id === 'pridatRezivo') {
        M.pridej({ typ: 'rezivo', nazev: 'Nové řezivo', tloustka: 24, sirka: 100, delka: 4000, barva: '#e0bf8c' });
        vykresliKnihovnu(); poZmeneMaterialu();
      } else if (t.id === 'obnovitMaterialy') {
        if (confirm('Obnovit výchozí knihovnu materiálů? Vlastní úpravy se ztratí.')) { M.obnovVychozi(); vykresliKnihovnu(); poZmeneMaterialu(); }
      }
    });
  }

  // ---------- projekty ----------
  function obnovSeznam(vybrany) {
    const s = $('seznamProjektu');
    s.length = 1;
    T.ulozeni.seznam().forEach(n => s.add(new Option(n, n)));
    s.value = vybrany || '';
  }

  function navazProjekty() {
    $('nazevProjektu').addEventListener('input', e => { stav.nazev = e.target.value; T.ulozeni.ulozAktualni(stav); ukazNeulozeno(); });
    $('btnUlozit').addEventListener('click', () => {
      stav.nazev = stav.nazev.trim() || 'Bez názvu';
      $('nazevProjektu').value = stav.nazev;
      T.ulozeni.uloz(stav);
      obnovSeznam(stav.nazev);
      oznacUlozeno();
      toast(`Uloženo: ${stav.nazev}`);
    });
    $('seznamProjektu').addEventListener('change', e => {
      const p = e.target.value && T.ulozeni.nacti(e.target.value);
      if (p) { nastavStav(JSON.parse(JSON.stringify(p))); toast(`Načteno: ${p.nazev}`); }
    });
    $('btnSmazat').addEventListener('click', () => {
      const n = $('seznamProjektu').value;
      if (!n) { toast('Vyber projekt v seznamu.'); return; }
      if (confirm(`Smazat projekt „${n}“?`)) { T.ulozeni.smaz(n); obnovSeznam(); toast('Smazáno'); }
    });
    $('btnNovy').addEventListener('click', () => { nastavStav(novyStav(stav.produkt)); obnovSeznam(); });
    $('btnExport').addEventListener('click', () => T.ulozeni.exportuj(stav, M));
    $('importSoubor').addEventListener('change', async e => {
      const f = e.target.files[0];
      e.target.value = '';
      if (!f) return;
      try {
        const data = await T.ulozeni.importuj(f);
        M.sluc(data.materialy);
        vykresliKnihovnu();
        nastavStav(data.projekt);
        toast(`Importováno: ${data.projekt.nazev}`);
      } catch (err) {
        toast('Import selhal: ' + err.message);
      }
    });
  }

  // ---------- start ----------
  function init() {
    const sel = $('produkt');
    // výrobky po kategoriích, doporučený první
    const vyrobky = Object.values(T.produkty).sort((a, b) => (b.id === VYCHOZI_PRODUKT) - (a.id === VYCHOZI_PRODUKT));
    KATEGORIE.concat([[undefined, 'Ostatní']]).forEach(([k, popis]) => {
      const list = vyrobky.filter(p => p.kategorie === k || (k === undefined && !KATEGORIE.some(([x]) => x === p.kategorie)));
      if (!list.length) return;
      const og = prvek('optgroup', { label: popis });
      list.forEach(p => og.append(new Option(p.nazev, p.id)));
      sel.append(og);
    });
    sel.addEventListener('change', () => nastavStav(novyStav(sel.value)));
    // ukládání úprav po dokončené změně přepočítá ceny variant
    $('formular').addEventListener('change', () => cenyVariant());

    document.querySelectorAll('.zalozky button').forEach(b => b.addEventListener('click', () => {
      document.querySelectorAll('.zalozky button, .tab').forEach(x => x.classList.remove('aktivni'));
      b.classList.add('aktivni');
      $('tab-' + b.dataset.tab).classList.add('aktivni');
    }));

    $('varovani').addEventListener('click', e => {
      const o = e.target.closest('[data-klic]');
      if (o) ukazPole(o.dataset.klic);
    });
    $('formular').addEventListener('animationend', e => e.target.classList.remove('blik'));

    $('btnViko').addEventListener('click', e => {
      e.target.textContent = popiskyKloubu[T.viewer.prepniViko() ? 1 : 0];
    });
    $('btnPohled').addEventListener('click', () => T.viewer.vychoziPohled());
    $('btnRozlozit').addEventListener('click', e => {
      e.target.textContent = T.viewer.prepniRozlozeni() ? 'Složit' : 'Rozložit';
    });
    // objednávka materiálu a kusovník jako TXT (tlačítka jsou v záložkách, ty se překreslují)
    const stahniTxt = (text, predpona, projekt) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
      a.download = `${predpona}-${projekt.replace(/[\\/:*?"<>|]/g, '_')}.txt`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    // PDF ke stažení (bez tiskového dialogu): obsah záložky převede T.pdf, hlavička jako u TXT
    const stahniPdf = async (tab, nadpis, predpona) => {
      const projekt = stav.nazev || 'Nový projekt', { v, pocet } = posledniVysledek;
      toast('Připravuji PDF…');
      try {
        await T.pdf.stahni($(tab), {
          nadpis: `${nadpis} – ${projekt}`,
          radky: [`Výrobek: ${produkt().nazev}${pocet > 1 ? ` (${pocet} ks)` : ''}`, ...(v.souhrn ? [`Rozměry: ${v.souhrn}`] : []), `Datum: ${new Date().toLocaleDateString('cs-CZ')}`],
          soubor: `${predpona}-${projekt.replace(/[\\/:*?"<>|]/g, '_')}.pdf`,
        });
        toast('PDF uloženo do Stažených souborů');
      } catch (err) {
        toast('PDF se nepodařilo vytvořit: ' + err.message);
      }
    };
    $('tab-spotreba').addEventListener('click', e => {
      if (!posledniNarez) return;
      if (e.target.closest('[data-akce="objednavka-pdf"]')) { stahniPdf('tab-spotreba', 'Nákup a nářez', 'nakup-narez'); return; }
      if (!e.target.closest('[data-akce="objednavka"]')) return;
      const projekt = stav.nazev || 'Nový projekt';
      stahniTxt(T.narez.objednavka(posledniNarez, { projekt, vyrobek: produkt().nazev, pocet: posledniNarez.pocet }), 'objednavka', projekt);
    });
    $('tab-kusovnik').addEventListener('click', e => {
      if (!posledniVysledek) return;
      if (e.target.closest('[data-akce="kusovnik-pdf"]')) { stahniPdf('tab-kusovnik', 'Kusovník', 'kusovnik'); return; }
      if (!e.target.closest('[data-akce="kusovnik-txt"]')) return;
      const projekt = stav.nazev || 'Nový projekt', { v, pocet } = posledniVysledek;
      stahniTxt(T.kusovnik.text(vyrobni(v.dily), M, { projekt, vyrobek: produkt().nazev, souhrn: v.souhrn, pocet, kovani: v.kovani }), 'kusovnik', projekt);
    });
    // figurína člověka pro měřítko vedle výrobku – volba se pamatuje v prohlížeči
    const popisPostav = () => { $('btnPostavy').setAttribute('aria-pressed', T.viewer.postavyVidet()); };
    $('btnPostavy').addEventListener('click', () => { T.viewer.prepniPostavy(); popisPostav(); });
    popisPostav();

    // menu projektu se zavře klikem mimo něj nebo po volbě akce
    document.addEventListener('click', e => {
      const menu = document.querySelector('details.menu');
      if (menu.open && (!menu.contains(e.target) || e.target.closest('.menu-obsah button'))) menu.open = false;
    });

    navazKnihovnu();
    navazProjekty();
    vykresliKnihovnu();
    obnovSeznam();
    nastavStav(T.ulozeni.nactiAktualni());

    setTimeout(() => {
      if (!T.viewer.pripraven()) {
        const h = $('scenaHlaska');
        h.textContent = '3D model se nenačetl (knihovna Three.js z internetu). Výpočty fungují i tak.';
        h.hidden = false;
      }
    }, 8000);
  }

  init();
})(window.Truhla);
