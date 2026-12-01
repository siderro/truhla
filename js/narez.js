window.Truhla = window.Truhla || {};

// Výpočet spotřeby: desky = 2D gilotinový nářez, řezivo = lamely + 1D dělení na obchodní délky.
// U katalogové skupiny (stejný materiál v několika formátech) se hledá nejlevnější kombinace formátů.
(function (T) {
  'use strict';

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cislo = (x, des = 0) => x.toLocaleString('cs-CZ', { minimumFractionDigits: des, maximumFractionDigits: des });
  const formatyZ = mat => mat.formaty || [mat];

  // Kolik lamel (prken) a jak dlouhých je potřeba na jeden díl z řeziva
  function lamely(dil, mat, nast) {
    const delka = dil.delka + nast.pridavekDelka;
    if (dil.sirka <= mat.sirka) return { n: 1, delka };
    return { n: Math.ceil((dil.sirka + nast.pridavekSirka) / mat.sirka), delka };
  }

  // Cena formátu; když některý formát cenu nemá, porovnává se plocha / délka
  function cenik(formaty, velikost) {
    const sCenou = formaty.every(f => f.cena);
    return { sCenou, cena: f => sCenou ? f.cena : velikost(f) };
  }

  // ---------- desky ----------
  const plochaF = f => f.formatD * f.formatS;
  const orientace = (k, f) => {
    const W = f.formatD - 2 * f.orez, H = f.formatS - 2 * f.orez;
    const o = [{ w: k.d, h: k.s }];
    if (!f.vlakno && k.d !== k.s) o.push({ w: k.s, h: k.d });
    return o.filter(x => x.w > 0 && x.h > 0 && x.w <= W && x.h <= H);
  };
  const vejdeSe = (k, f) => orientace(k, f).length > 0;

  // best-area-fit na desky jednoho formátu; kusy musí na formát pasovat
  function balNaFormat(f, kusy, kerf) {
    const W = f.formatD - 2 * f.orez, H = f.formatS - 2 * f.orez;
    const listy = [];
    for (const k of kusy) {
      const mozne = orientace(k, f);
      let best = null;
      for (const list of listy) {
        for (const fr of list.volne) {
          for (const o of mozne) {
            if (o.w + kerf <= fr.w && o.h + kerf <= fr.h) {
              const sk = fr.w * fr.h - o.w * o.h;
              if (!best || sk < best.sk) best = { list, fr, o, sk };
            }
          }
        }
      }
      if (!best) {
        const list = { format: f, volne: [{ x: 0, y: 0, w: W + kerf, h: H + kerf }], kusy: [], plocha: 0 };
        listy.push(list);
        best = { list, fr: list.volne[0], o: mozne[0] };
      }

      const { list, fr, o } = best;
      const w = o.w + kerf, h = o.h + kerf;
      list.kusy.push({ x: fr.x, y: fr.y, w: o.w, h: o.h, nazev: k.nazev, cislo: k.cislo, d: k.d, s: k.s, ref: k });
      list.plocha += k.d * k.s;
      list.volne.splice(list.volne.indexOf(fr), 1);
      const zbW = fr.w - w, zbH = fr.h - h;
      const nove = zbW < zbH
        ? [{ x: fr.x + w, y: fr.y, w: zbW, h }, { x: fr.x, y: fr.y + h, w: fr.w, h: zbH }]
        : [{ x: fr.x + w, y: fr.y, w: zbW, h: fr.h }, { x: fr.x, y: fr.y + h, w, h: zbH }];
      nove.forEach(r => { if (r.w > kerf && r.h > kerf) list.volne.push(r); });
    }
    return listy;
  }

  // rozměr d rozdělený na n dílů: stejné, poslední dorovnaný
  const useky = (d, n) => { const a = Math.ceil(d / n); return Array.from({ length: n }, (_, i) => (i < n - 1 ? a : d - a * (n - 1))); };
  // Díl větší než největší formát desky se složí z nd × ns kusů (spáry na tupo). Nejdřív se dělí jen po délce,
  // pak i po šířce; null = vejde se celý (nebo nejde rozdělit ani na 6 × 6).
  function rozdeleni(dil, mat) {
    const formaty = formatyZ(mat), pasuje = (d, s) => formaty.some(f => vejdeSe({ d, s }, f));
    if (pasuje(dil.delka, dil.sirka)) return null;
    for (let n = 2; n <= 36; n++) {
      for (let ns = 1; ns <= 6; ns++) {
        const nd = n / ns;
        if (nd !== Math.floor(nd) || nd > 6) continue;
        const d = useky(dil.delka, nd), s = useky(dil.sirka, ns);
        if (pasuje(d[0], s[0])) return { nd, ns, d, s };
      }
    }
    return null;
  }

  function balDesky(mat, dily, kerf) {
    const formaty = formatyZ(mat);
    const { sCenou, cena } = cenik(formaty, plochaF);
    const kusy = [], nevejde = [], deleni = [];
    dily.forEach(d => {
      const r = rozdeleni(d, mat);
      const casti = !r ? [{ nazev: d.nazev, d: d.delka, s: d.sirka }]
        : r.d.flatMap((cd, i) => r.s.map((cs, j) => ({ nazev: `${d.nazev} (část ${i * r.ns + j + 1}/${r.nd * r.ns})`, d: cd, s: cs })));
      if (r) deleni.push({ nazev: d.nazev, d: d.delka, s: d.sirka, ks: d.pocet, ...r });
      for (let i = 0; i < d.pocet; i++) casti.forEach(c => kusy.push({ ...c, cislo: d.cislo }));
    });
    kusy.sort((a, b) => b.d * b.s - a.d * a.s || Math.max(b.d, b.s) - Math.max(a.d, a.s));
    kusy.forEach(k => { if (!formaty.some(f => vejdeSe(k, f))) nevejde.push(k); });
    const zbyle = kusy.filter(k => !nevejde.includes(k));

    const naklad = listy => listy.reduce((s, l) => s + cena(l.format), 0);
    const kandidati = [];

    // a) vše z jednoho formátu
    formaty.forEach(f => { if (zbyle.every(k => vejdeSe(k, f))) kandidati.push(balNaFormat(f, zbyle, kerf)); });

    // b) postupně: vždy deska, která dá nejvíc dílů za korunu
    if (formaty.length > 1) {
      let zbyva = zbyle.slice(), listy = [];
      while (zbyva.length) {
        let best = null;
        for (const f of formaty) {
          const pasuje = zbyva.filter(k => vejdeSe(k, f));
          if (!pasuje.length) continue;
          const list = balNaFormat(f, pasuje, kerf).reduce((a, b) => (b.plocha > a.plocha ? b : a));
          const pomer = cena(f) / list.plocha;
          if (!best || pomer < best.pomer) best = { list, pomer };
        }
        listy.push(best.list);
        const pouzite = new Set(best.list.kusy.map(x => x.ref));
        zbyva = zbyva.filter(k => !pouzite.has(k));
      }
      kandidati.push(listy);
    }

    // dorovnání: obsah každé desky zkusit přeložit na levnější formát(y)
    const dorovnej = listy => listy.flatMap(l => {
      const ks = l.kusy.map(x => x.ref);
      let best = [l], bestC = cena(l.format);
      formaty.forEach(f => {
        if (f === l.format || !ks.every(k => vejdeSe(k, f))) return;
        const nove = balNaFormat(f, ks, kerf), c = naklad(nove);
        if (c < bestC) { best = nove; bestC = c; }
      });
      return best;
    });

    let listy = [];
    kandidati.map(dorovnej).forEach(k => {
      if (!listy.length || naklad(k) < naklad(listy) || (naklad(k) === naklad(listy) && k.length < listy.length)) listy = k;
    });
    // větší formáty napřed
    listy.sort((a, b) => plochaF(b.format) - plochaF(a.format));

    const plochaDilu = zbyle.reduce((s, k) => s + k.d * k.s, 0);
    const plochaDesek = listy.reduce((s, l) => s + plochaF(l.format), 0);
    return {
      mat, dily, listy, nevejde, deleni, plochaDilu, vyuziti: plochaDesek ? plochaDilu / plochaDesek : 0,
      cena: sCenou ? naklad(listy) : null, nakup: souhrn(listy.map(l => l.format)), formaty,
    };
  }

  // [{format, ks}] v pořadí podle velikosti
  function souhrn(seznam) {
    const m = new Map();
    seznam.forEach(f => m.set(f, (m.get(f) || 0) + 1));
    return [...m].map(([format, ks]) => ({ format, ks }));
  }

  // ---------- řezivo ----------
  function balRezivo(mat, dily, kerf, nast) {
    const formaty = formatyZ(mat).slice().sort((a, b) => a.delka - b.delka);
    const { sCenou, cena } = cenik(formaty, f => f.delka);
    const kusy = [];
    dily.forEach(d => {
      const l = lamely(d, mat, nast);
      for (let i = 0; i < d.pocet * l.n; i++) kusy.push({ nazev: d.nazev, cislo: d.cislo, delka: l.delka });
    });
    kusy.sort((a, b) => b.delka - a.delka);
    const maxD = formaty[formaty.length - 1].delka;
    const nevejde = kusy.filter(k => k.delka > maxD);
    const zbyle = kusy.filter(k => k.delka <= maxD);

    // first-fit decreasing na délku L, pak každé prkno zkrátit na nejlevnější délku, do které se vejde
    const naDelku = L => {
      const prkna = [];
      for (const k of zbyle) {
        let p = prkna.find(p => p.vyuzito + kerf + k.delka <= L);
        if (!p) { p = { vyuzito: -kerf, kusy: [] }; prkna.push(p); }
        p.kusy.push(k);
        p.vyuzito += kerf + k.delka;
      }
      prkna.forEach(p => {
        p.format = formaty.filter(f => f.delka >= p.vyuzito).reduce((a, b) => (cena(b) < cena(a) ? b : a));
        p.delka = p.format.delka;
      });
      return prkna;
    };
    const naklad = pr => pr.reduce((s, p) => s + cena(p.format), 0);
    let prkna = [];
    formaty.filter(f => f.delka >= (zbyle[0] ? zbyle[0].delka : 0)).forEach(f => {
      const k = naDelku(f.delka);
      if (!prkna.length || naklad(k) < naklad(prkna)) prkna = k;
    });
    prkna.sort((a, b) => b.delka - a.delka);

    const cisteMm = zbyle.reduce((s, k) => s + k.delka, 0);
    const delkaMm = prkna.reduce((s, p) => s + p.delka, 0);
    return {
      mat, dily, prkna, nevejde, pocetLamel: kusy.length,
      bm: delkaMm / 1000,
      m3: delkaMm * mat.sirka * mat.tloustka / 1e9,
      odpad: delkaMm ? 1 - cisteMm / delkaMm : 0,
      cena: sCenou ? naklad(prkna) : null, nakup: souhrn(prkna.map(p => p.format)), formaty,
    };
  }

  // pocet = kolik výrobků se dělá najednou; díly všech kusů se nařežou společně
  function spocitej(dily, M, pocet = 1) {
    const nast = M.nastaveni();
    const skupiny = new Map();
    dily.map((d, i) => Object.assign({}, d, { pocet: d.pocet * pocet, cislo: i + 1 })).forEach(d => {
      const mat = M.najdi(d.material);
      if (!mat) return;
      if (!skupiny.has(mat.id)) skupiny.set(mat.id, { mat, dily: [] });
      skupiny.get(mat.id).dily.push(d);
    });

    const vysledek = { desky: [], rezivo: [], chyby: [], upozorneni: [], pocet };
    for (const { mat, dily: md } of skupiny.values()) {
      if (mat.typ === 'deska') {
        const r = balDesky(mat, md, nast.prorez);
        vysledek.desky.push(r);
        r.nevejde.forEach(k => vysledek.chyby.push(`Díl „${k.nazev}“ ${k.d} × ${k.s} mm se nevejde na žádný formát ${mat.nazev} (největší ${mat.formatD} × ${mat.formatS}${mat.vlakno ? ', vlákno po délce' : ''}).`));
        r.deleni.forEach(x => {
          const casti = x.nd * x.ns, ruzne = a => [...new Set(a)].join('/');
          const vel = `${ruzne(x.d)} × ${ruzne(x.s)} mm`;
          vysledek.upozorneni.push(`${x.nazev} ${x.d.reduce((a, b) => a + b)} × ${x.s.reduce((a, b) => a + b)} mm je větší než ${mat.nazev} (největší ${mat.formatD} × ${mat.formatS}${mat.vlakno ? ', vlákno po délce' : ''}) – v nářezu se dělí na ${casti} ${casti < 5 ? 'kusy' : 'kusů'} ${vel}. Spáry na tupo slepit a podložit, nebo zvol větší desku.`);
        });
      } else {
        const r = balRezivo(mat, md, nast.prorez, nast);
        vysledek.rezivo.push(r);
        r.nevejde.forEach(k => vysledek.chyby.push(`Přířez „${k.nazev}“ ${k.delka} mm je delší než ${mat.nazev} (nejdelší ${mat.delka} mm).`));
      }
    }
    // pro srovnání: kolik by se koupilo při výrobě každého kusu zvlášť
    if (pocet > 1) {
      const jeden = spocitej(dily, M, 1);
      const zvlast = new Map();
      jeden.desky.forEach(r => zvlast.set(r.mat.id, { ks: r.listy.length * pocet, cena: r.cena === null ? null : r.cena * pocet }));
      jeden.rezivo.forEach(r => zvlast.set(r.mat.id, { ks: r.prkna.length * pocet, cena: r.cena === null ? null : r.cena * pocet }));
      vysledek.zvlast = zvlast;
    }
    return vysledek;
  }

  // nejdelší popisek, který se vejde do šířky w při velikosti písma fs (odhad šířky znaku 0,56 fs)
  const vejde = (texty, w, fs) => texty.find(t => t.length * fs * 0.56 <= w) || '';

  function svgDeska(mat, list) {
    const F = list.format.formatD, G = list.format.formatS, o = list.format.orez;
    let s = `<svg viewBox="-4 -4 ${F + 8} ${G + 8}" class="svg-deska" role="img" aria-label="Rozložení dílů na desce">`;
    s += `<rect x="0" y="0" width="${F}" height="${G}" class="deska-podklad"/>`;
    for (const k of list.kusy) {
      const x = k.x + o, y = k.y + o;
      const fs = Math.max(18, Math.min(k.h * 0.2, k.w * 0.075, 64));
      const cx = x + k.w / 2, cy = y + k.h / 2;
      s += `<rect x="${x}" y="${y}" width="${k.w}" height="${k.h}" fill="${esc(mat.barva)}" class="dil"><title>${esc(k.nazev)} ${k.d} × ${k.s}</title></rect>`;
      const nazev = vejde([`${k.cislo}. ${k.nazev}`, `${k.cislo}.`], k.w * 0.94, fs);
      const rozmer = vejde([`${k.d} × ${k.s}`], k.w * 0.94, fs * 0.9);
      const dva = nazev && rozmer && k.h > fs * 2.6;
      if (nazev) s += `<text x="${cx}" y="${dva ? cy - fs * 0.6 : cy}" font-size="${fs}" text-anchor="middle" dominant-baseline="middle" class="dil-text">${esc(nazev)}</text>`;
      if (dva) s += `<text x="${cx}" y="${cy + fs * 0.6}" font-size="${fs * 0.9}" text-anchor="middle" dominant-baseline="middle" class="dil-text">${rozmer}</text>`;
    }
    return s + '</svg>';
  }

  function svgRezivo(r) {
    const L = Math.max(...r.prkna.map(p => p.delka), 1), rh = 70, mez = 24;
    const H = r.prkna.length * (rh + mez);
    let s = `<svg viewBox="-4 -4 ${L + 8} ${H + 8}" class="svg-rezivo" role="img" aria-label="Řezání na délku">`;
    r.prkna.forEach((p, i) => {
      const y = i * (rh + mez);
      s += `<rect x="0" y="${y}" width="${p.delka}" height="${rh}" class="deska-podklad"><title>${p.delka} mm</title></rect>`;
      let x = 0;
      for (const k of p.kusy) {
        s += `<rect x="${x}" y="${y}" width="${k.delka}" height="${rh}" fill="${esc(r.mat.barva)}" class="dil"><title>${esc(k.nazev)} ${k.delka}</title></rect>`;
        const kratky = k.nazev.split(' – ')[0];      // „Horní příčka – boční“ → „Horní příčka“
        const t = vejde([`${k.cislo}. ${k.nazev} · ${k.delka}`, `${k.cislo}. ${kratky} · ${k.delka}`, `${k.cislo}. ${kratky}`, `${k.cislo}. · ${k.delka}`, `${k.cislo}.`], k.delka * 0.94, 34);
        if (t) s += `<text x="${x + k.delka / 2}" y="${y + rh / 2}" font-size="34" text-anchor="middle" dominant-baseline="middle" class="dil-text">${esc(t)}</text>`;
        x += k.delka + T.materialy.nastaveni().prorez;
      }
    });
    return s + '</svg>';
  }

  // legenda k nákresu: které díly z kusovníku jsou z tohoto materiálu
  function legenda(r) {
    const nast = T.materialy.nastaveni();
    return '<ul class="legenda">' + r.dily.map(d => {
      const prirez = r.mat.typ === 'rezivo' ? (l => ` · přířez ${l.n > 1 ? `${l.n} lamely × ` : ''}${l.delka} mm`)(lamely(d, r.mat, nast)) : '';
      return `<li><strong>${d.cislo}.</strong> ${esc(d.nazev)} · ${d.delka} × ${d.sirka} × ${d.tloustka} mm · ${d.pocet} ks${prirez}</li>`;
    }).join('') + '</ul>';
  }

  function vykresli(el, v) {
    const desek = n => `${n} ${n === 1 ? 'deska' : n >= 2 && n <= 4 ? 'desky' : 'desek'}`;
    const kusu = n => `${n} ks`;
    const sCenou = v.desky.concat(v.rezivo).some(r => r.cena !== null);
    const srovnani = (r, nyni, jednotka) => {
      if (!v.zvlast) return '';
      const z = v.zvlast.get(r.mat.id);
      const usporaKs = z.ks - nyni;
      const usporaKc = z.cena !== null && r.cena !== null ? z.cena - r.cena : 0;
      const text = [usporaKs > 0 ? jednotka(usporaKs) : '', usporaKc > 0.5 ? cislo(usporaKc) + ' Kč' : ''].filter(Boolean).join(' · ');
      return `<td class="c">${jednotka(z.ks)}</td><td class="c">${text ? `<strong class="uspora">−${text}</strong>` : '—'}</td>`;
    };
    // každá nakupovaná položka jako odkaz na produkt v e-shopu (s kódem do košíku / k pultu)
    const nakup = (r, rozmer) => r.nakup.map(n => {
      const t = `${n.ks}× ${rozmer(n.format)}`;
      return n.format.url ? `<a href="${esc(n.format.url)}" target="_blank" rel="noopener" title="${esc((n.format.puvodniNazev || n.format.nazev) + (n.format.kod ? ' · kód ' + n.format.kod : ''))}">${t}</a>` : t;
    }).join(' + ');
    const vyber = r => r.formaty.length > 1 ? `<br><span class="pozn">nejlevnější kombinace z ${r.formaty.length} formátů</span>` : '';
    let celkem = 0, bezCeny = false;
    const cena = r => {
      if (r.cena !== null) celkem += r.cena; else bezCeny = true;
      return sCenou ? `<td class="c">${r.cena !== null ? cislo(r.cena) + ' Kč' : '—'}</td>` : '';
    };

    let h = '<p><button type="button" class="primarni" data-akce="objednavka" title="Textový soubor s kódy položek, počty, cenami a nářezovým seznamem desek – k poslání do obchodu">Stáhnout objednávku (TXT)</button> <button type="button" data-akce="objednavka-pdf" title="Nákup i nářezové plány jako PDF – uloží se rovnou do Stažených souborů">Stáhnout PDF</button></p>';
    h += v.pocet > 1 ? `<p><strong>Výpočet pro ${v.pocet} výrobků najednou</strong> – díly všech kusů jsou nařezané společně.</p>` : '';
    h += '<table class="tabulka"><thead><tr><th>Materiál</th><th>Nákup</th><th>Detail</th>'
      + (sCenou ? '<th class="c">Cena bez DPH</th>' : '')
      + (v.zvlast ? '<th class="c" title="Kolik by se koupilo, kdyby se každý výrobek řezal zvlášť">Po jednom kusu</th><th class="c" title="Úspora proti řezání každého výrobku zvlášť">Úspora při společném řezání</th>' : '') + '</tr></thead><tbody>';
    const radky = (rady) => {
      rady.filter(r => r.mat.typ === 'deska').forEach(r => {
        h += `<tr><td>${esc(r.mat.nazev)}</td><td><strong>${desek(r.listy.length)}</strong>: ${nakup(r, f => `${f.formatD} × ${f.formatS}`)}${vyber(r)}</td>`
          + `<td>díly ${cislo(r.plochaDilu / 1e6, 2)} m² · využití ${cislo(r.vyuziti * 100)} %</td>`
          + cena(r) + srovnani(r, r.listy.length, desek) + '</tr>';
      });
      rady.filter(r => r.mat.typ !== 'deska').forEach(r => {
        h += `<tr><td>${esc(r.mat.nazev)}</td><td><strong>${r.prkna.length} ks</strong>: ${nakup(r, f => `${f.delka} mm`)}${vyber(r)}</td>`
          + `<td>${cislo(r.bm, 1)} bm · ${cislo(r.m3, 3)} m³ · ${r.pocetLamel} přířezů · odpad ${cislo(r.odpad * 100)} %</td>`
          + cena(r) + srovnani(r, r.prkna.length, kusu) + '</tr>';
      });
    };
    // řádky po obchodech: nadpis s odkazem a mezisoučtem, ať je jasné, co kde koupit
    const obchod = r => r.mat.dodavatel || 'Vlastní materiál';
    const vse = v.desky.concat(v.rezivo);
    const sloupcu = 3 + (sCenou ? 1 : 0) + (v.zvlast ? 2 : 0);
    [...new Set(vse.map(obchod))].forEach(o => {
      const rady = vse.filter(r => obchod(r) === o);
      const soucet = rady.reduce((a, r) => a + (r.cena || 0), 0);
      const z = T.materialy.zdroje().find(x => x.nazev === o);
      const pocet = `${rady.length} ${rady.length === 1 ? 'materiál' : rady.length < 5 ? 'materiály' : 'materiálů'}`;
      h += `<tr class="obchod"><th colspan="${sloupcu}">Koupit v: ${z ? `<a href="${esc(z.url)}" target="_blank" rel="noopener">${esc(o)}</a>` : esc(o)}`
        + ` <span class="pozn">· ${pocet}${soucet ? ` · ${cislo(soucet)} Kč` : ''}</span></th></tr>`;
      radky(rady);
    });
    h += '</tbody>';
    if (sCenou) {
      h += `<tfoot><tr><td colspan="3">Celkem materiál${bezCeny ? ' (materiál bez ceny nezapočten)' : ''}</td><td class="c">${cislo(celkem)} Kč</td>`
        + (v.zvlast ? '<td></td><td></td>' : '') + '</tr></tfoot>';
    }
    h += '</table>';
    const zdroje = pouziteZdroje(v);
    if (sCenou && zdroje.length) h += `<p class="pozn">Ceny podle katalogu ${zdroje.map(z => esc(z.nazev)).join(' a ')} bez DPH, bez slev za balení – ověř aktuální cenu na webu obchodu.</p>`;
    const n = T.materialy.nastaveni();
    h += '<p class="pozn">Čísla v nákresech = řádek v kusovníku (legenda pod každým nákresem).</p>';
    h += `<p class="pozn">Prořez pily ${n.prorez} mm · u řeziva přídavek ${n.pridavekDelka} mm na délku a ${n.pridavekSirka} mm na šířku slepovaného panelu (změníš v záložce Materiály).</p>`;

    v.desky.forEach(r => {
      h += `<h3>${esc(r.mat.nazev)} – nářezový plán</h3>`;
      if (r.formaty.length > 1) h += `<details class="pozn"><summary>Proč tenhle formát? Porovnáno ${r.formaty.length} formátů desky</summary>${r.formaty.map(f => `${f.formatD} × ${f.formatS}${f.cena ? ` (${cislo(f.cena)} Kč)` : ''}`).join(', ')}.</details>`;
      h += '<div class="desky">';
      r.listy.forEach((list, i) => {
        h += `<figure>${svgDeska(r.mat, list)}<figcaption>Deska ${i + 1} / ${r.listy.length} · ${list.format.formatD} × ${list.format.formatS}${r.mat.vlakno ? ' · vlákno vodorovně' : ''}</figcaption></figure>`;
      });
      h += '</div>' + legenda(r);
    });
    v.rezivo.forEach(r => {
      if (!r.prkna.length) return;
      h += `<h3>${esc(r.mat.nazev)} – řezání na délku</h3><figure>${svgRezivo(r)}</figure>${legenda(r)}`;
    });
    el.innerHTML = h;
  }

  // katalogy obchodů, ze kterých je něco v nákupu
  function pouziteZdroje(v) {
    const d = new Set();
    v.desky.concat(v.rezivo).forEach(r => r.nakup.forEach(n => d.add(n.format.dodavatel)));
    return T.materialy.zdroje().filter(z => d.has(z.nazev));
  }

  // Objednávka jako prostý text (do e-mailu nebo k pultu): položky po dodavatelích s kódem a cenou,
  // pod tím nářezový seznam desek pro formátování v obchodě. info = { projekt, vyrobek, pocet }
  function objednavka(v, info) {
    const kc = x => cislo(Math.round(x)) + ' Kč';
    const zarovnej = (s, n, vpravo) => { s = String(s); return s.length >= n ? s : vpravo ? ' '.repeat(n - s.length) + s : s + ' '.repeat(n - s.length); };
    const polozky = [];
    v.desky.forEach(r => r.nakup.forEach(n => polozky.push({ f: n.format, ks: n.ks })));
    v.rezivo.forEach(r => r.nakup.forEach(n => polozky.push({ f: n.format, ks: n.ks })));
    const dnes = new Date().toLocaleDateString('cs-CZ');
    const radky = [
      `OBJEDNÁVKA MATERIÁLU – ${info.projekt}`,
      `Výrobek: ${info.vyrobek}${info.pocet > 1 ? ` (${info.pocet} ks)` : ''}`,
      `Datum: ${dnes}`,
      '',
    ];
    const dodavatele = [...new Set(polozky.map(p => p.f.dodavatel || 'Vlastní materiál'))];
    let celkem = 0, bezCeny = false;
    dodavatele.forEach(d => {
      const ps = polozky.filter(p => (p.f.dodavatel || 'Vlastní materiál') === d);
      radky.push(`Dodavatel: ${d}`, '');
      radky.push(`${zarovnej('Kód', 8)} ${zarovnej('Ks', 4, true)}  ${zarovnej('Položka', 64)} ${zarovnej('Cena/ks', 11, true)} ${zarovnej('Celkem', 11, true)}`);
      radky.push('-'.repeat(102));
      let mezisoucet = 0;
      ps.forEach(({ f, ks }) => {
        const c = f.cena ? f.cena * ks : null;
        if (c !== null) mezisoucet += c; else bezCeny = true;
        radky.push(`${zarovnej(f.kod || '—', 8)} ${zarovnej(ks, 4, true)}  ${zarovnej(f.nazev, 64)} ${zarovnej(f.cena ? kc(f.cena) : '—', 11, true)} ${zarovnej(c !== null ? kc(c) : '—', 11, true)}`);
        if (f.puvodniNazev) radky.push(`${' '.repeat(15)}(${f.puvodniNazev})`);
      });
      radky.push('-'.repeat(102));
      if (mezisoucet) radky.push(`${zarovnej(`Mezisoučet ${d} bez DPH:`, 89, true)} ${zarovnej(kc(mezisoucet), 11, true)}`);
      radky.push('');
      celkem += mezisoucet;
    });
    if (celkem) radky.push(`CELKEM BEZ DPH: ${kc(celkem)}${bezCeny ? ' (bez položek bez ceny)' : ''}`, '');

    // nářezový seznam: rozměry čisté, vlákno po první délce
    if (v.desky.length) {
      radky.push('NÁŘEZOVÝ SEZNAM DESEK (prosím o formátování, rozměry čisté v mm, vlákno po délce)', '');
      v.desky.forEach(r => {
        radky.push(`${r.mat.nazev}:`);
        const dily = new Map();
        r.listy.forEach(l => l.kusy.forEach(k => {
          const key = `${k.nazev}|${k.d}|${k.s}`;
          dily.set(key, (dily.get(key) || 0) + 1);
        }));
        [...dily].forEach(([key, ks]) => {
          const [nazev, d, s] = key.split('|');
          radky.push(`  ${zarovnej(ks, 3, true)} ks  ${zarovnej(`${d} × ${s}`, 15)} ${nazev}`);
        });
        radky.push('');
      });
    }
    pouziteZdroje(v).forEach(z => radky.push(`Ceny podle katalogu ${z.nazev} staženého ${new Date(z.stazeno).toLocaleDateString('cs-CZ')}, bez DPH – orientační, prosím o potvrzení aktuální ceny a dostupnosti.`));
    return radky.join('\n') + '\n';
  }

  T.narez = { spocitej, vykresli, lamely, objednavka, rozdeleni };
})(window.Truhla);
