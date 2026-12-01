window.Truhla = window.Truhla || {};

// Rámová lavice: samonosný rám ze 4 sloupků a horních a dolních lubů na čep a dlab, v každé stěně šikmá
// vzpěra (zavětrování). Stěny a dno z desek zasunutých do drážek v sloupcích a lubech, sedák = dva
// masivní díly (zadní pevný na lubech, přední sklopný) spojené klavírovým pantem.
// Drážky pro stěny jsou posunuté k vnějšímu líci, takže za deskou (uvnitř) zůstane kapsa, ve které leží vzpěra
// zarovnaná s vnitřním lícem lubů – zvenku je vidět jen rám a výplň. Dlouhé nízké stěny mají dvě vzpěry do A.
// Souřadnice v mm: x = délka (zleva), y = výška (od podlahy), z = hloubka (0 = záda, roste dopředu).
(function (T) {
  'use strict';
  const { zaokr, SMRK, OSB18, OSB12, sadaDreva } = T.truhla;
  const PREKLIZKA18 = 'demos-161042', PREKLIZKA12 = 'demos-161040';
  const RAMENO = 10;                               // osazení čepu lubu nahoře a dole
  const DNO_POD_HORNI = 10;                        // drážka pro dno pod horní plochou dolního lubu

  // 3D spoje pro rozložený pohled (viz viewer3d: b.cepy, b.odebrat). Příčka b leží v líci se sloupky zvenku:
  // kvádr v jejích souřadnicích – po délce a0 + da, od vnějšího líce t0 + dt, světová výška y0 + dy.
  function vPricce(b, a0, da, t0, dt, y0, dy) {
    const a = b.size[0] > b.size[2] ? 0 : 2, t = 2 - a, pos = [], size = [];
    pos[a] = a0; size[a] = da;
    pos[t] = b.pos[t] < 1 ? b.pos[t] + t0 : b.pos[t] + b.size[t] - t0 - dt; size[t] = dt;   // vnější líc na 0 nebo na L / D
    pos[1] = y0; size[1] = dy;
    return { pos, size };
  }
  const prekryva = (k, b) => [0, 1, 2].every(i => k.pos[i] < b.pos[i] + b.size[i] && k.pos[i] + k.size[i] > b.pos[i]);
  const vyrez = (boxy, k) => boxy.forEach(b => { if (prekryva(k, b)) (b.odebrat = b.odebrat || []).push(k); });
  // čepy (o.cep, o.hl, o.tc, o.oC, o.rameno) nebo kolíky (o.kolik = { d, zK, hK: { x, z } }) na obou koncích
  // příček, dlaby / otvory v sloupcích; vruty nic
  function spojeRamu(sloupky, pricky, o) {
    for (const b of pricky) {
      const a = b.size[0] > b.size[2] ? 0 : 2;
      for (const [x, ven] of [[b.pos[a], -1], [b.pos[a] + b.size[a], 1]]) {
        const od = d => (ven < 0 ? [x - d, d] : [x, d]);
        b.cepy = b.cepy || [];
        if (o.cep) {
          b.cepy.push(vPricce(b, ...od(o.cep), o.oC, o.tc, b.pos[1] + o.rameno, b.size[1] - 2 * o.rameno));
          vyrez(sloupky, vPricce(b, ...od(o.hl), o.oC, o.tc, b.pos[1] + o.rameno, b.size[1] - 2 * o.rameno));
        } else if (o.kolik) {
          const { d, zK, hK } = o.kolik;
          hK[a === 0 ? 'x' : 'z'].forEach(h => {
            b.cepy.push(vPricce(b, ...od(15), zK - d / 2, d, b.pos[1] + h - d / 2, d));
            vyrez(sloupky, vPricce(b, ...od(17), zK - d / 2, d, b.pos[1] + h - d / 2, d));
          });
        }
      }
    }
  }
  Object.assign(T.truhla, { vPricce, vyrez, spojeRamu });

  T.produkty['lavice-ram'] = {
    id: 'lavice-ram',
    nazev: 'Rámová lavice – čep a dlab',
    podtitul: 'sloupky a luby na čep a dlab, šikmé vzpěry, výplně v drážkách',
    narocnost: 3,
    kategorie: 'lavice',
    predvolby: [
      { skupina: 'Výplně', moznosti: [
        { nazev: 'Překližka', popis: 'stěny a dno z vodovzdorné obalové překližky – drží tvar, hrany se nedrolí', params: { matStena: PREKLIZKA12, matDno: PREKLIZKA18 } },
        { nazev: 'OSB', popis: 'stěny a dno z OSB – nejlevnější, hrany v drážce se drolí', params: { matStena: OSB12, matDno: OSB18 } },
      ] },
      Object.assign(sadaDreva(['matSedak']), { skupina: 'Sedák' }),
    ],
    parametry: [
      { skupina: 'Rozměry', klic: 'delka', nazev: 'Délka', napoveda: 'vnější rozměr rámu', typ: 'cislo', min: 500, max: 2500, krok: 10, vychozi: 1340 },
      { klic: 'hloubka', nazev: 'Hloubka', napoveda: 'vnější rozměr rámu', typ: 'cislo', min: 300, max: 700, krok: 10, vychozi: 400 },
      { klic: 'vyska', nazev: 'Výška sezení', napoveda: 'včetně sedáku', typ: 'cislo', min: 300, max: 700, krok: 5, vychozi: 480 },
      { klic: 'zavetrovani', nazev: 'Zavětrování', typ: 'volba', vychozi: 'vsechny',
        moznosti: [['vsechny', 'Šikmé vzpěry uvnitř všech stěn'], ['bokyZada', 'Jen boky a záda (vpředu víc místa uvnitř)'], ['zadne', 'Bez vzpěr']] },
      { pokrocile: true, klic: 'nozky', nazev: 'Dolní lub nad podlahou', skupina: 'Rám', typ: 'cislo', min: 0, max: 200, krok: 5, vychozi: 50 },

      { skupina: 'Materiál', pokrocile: true, klic: 'matSloupek', nazev: 'Sloupky', typ: 'material', vychozi: 'demos-262545' },
      { pokrocile: true, klic: 'matLub', nazev: 'Luby', napoveda: 'horní a dolní', typ: 'material', vychozi: 'demos-262545' },
      { pokrocile: true, klic: 'matVzpera', nazev: 'Vzpěry', napoveda: 'na plocho', typ: 'material', vychozi: 'demos-262646', kdyz: p => p.zavetrovani !== 'zadne' },
      { pokrocile: true, klic: 'matStena', nazev: 'Výplně stěn', typ: 'material', vychozi: PREKLIZKA12 },
      { pokrocile: true, klic: 'matDno', nazev: 'Dno', typ: 'material', vychozi: PREKLIZKA18 },
      { pokrocile: true, klic: 'matSedak', nazev: 'Sedák', napoveda: 'masiv', typ: 'material', vychozi: SMRK },

      { skupina: 'Drážky a čepy', pokrocile: true, klic: 'drazkaHloubka', nazev: 'Hloubka drážky', typ: 'cislo', min: 5, max: 20, krok: 1, vychozi: 12 },
      { pokrocile: true, klic: 'drazkaVule', nazev: 'Vůle v drážce', napoveda: 'na stranu', typ: 'cislo', min: 0, max: 3, krok: 0.5, vychozi: 1 },
      { pokrocile: true, klic: 'cepDelka', nazev: 'Délka čepu lubu', typ: 'cislo', min: 15, max: 50, krok: 1, vychozi: 30 },

      { skupina: 'Sedák', pokrocile: true, klic: 'vikoPevna', nazev: 'Pevný pás sedáku u zad', napoveda: 'nese pant', typ: 'cislo', min: 60, max: 400, krok: 5, vychozi: 120 },
      { pokrocile: true, klic: 'presahPredni', nazev: 'Přesah vpředu', typ: 'cislo', min: 0, max: 60, krok: 1, vychozi: 50 },
      { pokrocile: true, klic: 'presahBoky', nazev: 'Přesah na bocích', typ: 'cislo', min: 0, max: 60, krok: 1, vychozi: 0 },
    ],

    generuj(p, M) {
      const varovani = [];
      const varuj = (klic, text) => varovani.push({ text, klic });
      const mat = (id, co) => {
        const m = M.najdi(id);
        if (m) return m;
        varovani.push(`Materiál pro ${co} nenalezen – použit „${M.vse()[0].nazev}“.`);
        return M.vse()[0];
      };
      const sir = m => m.sirka || m.tloustka;
      const mS = mat(p.matSloupek, 'sloupky'), mL = mat(p.matLub, 'luby'), mW = mat(p.matStena, 'stěny');
      const mD = mat(p.matDno, 'dno'), mT = mat(p.matSedak, 'sedák');
      const mV = p.zavetrovani !== 'zadne' ? mat(p.matVzpera, 'vzpěry') : null;

      const dily = [];
      const dil = (nazev, m, delka, sirka, pocet, boxy, extra) => dily.push(Object.assign({
        nazev, material: m.id, delka: zaokr(delka), sirka: zaokr(sirka), tloustka: m.tloustka, pocet, boxy,
      }, extra || {}));

      const L = p.delka, D = p.hloubka, H = p.vyska;
      const s = Math.min(mS.tloustka, sir(mS));      // sloupek čtvercový (bere se menší strana)
      const lt = mL.tloustka, lh = sir(mL);          // lub: tloušťka ve stěně, výška
      const Tw = mW.tloustka, Td = mD.tloustka, Ts = mT.tloustka;
      // tupy = jednoduchá varianta: luby na tupo mezi sloupky, spoj kolíky nebo vruty (bez čepů a dlabů)
      const tupy = !!p.tupy, koliky = tupy && p.spoj !== 'vruty';
      const hd = p.drazkaHloubka, v = p.drazkaVule, cep = tupy ? 0 : p.cepDelka;
      const bt = mV ? mV.tloustka : 0, bw = mV ? Math.min(p.sirkaPrkna || sir(mV), sir(mV)) : 0;
      if (mV && Math.max(p.sirkaPrkna || 0, p.sirkaPrknaZadni || 0) > sir(mV)) varuj(['sirkaPrkna', 'sirkaPrknaZadni', 'matVzpera'], `Prkno ${mV.nazev} je široké jen ${sir(mV)} mm – výztuha počítána s touto šířkou.`);
      const bwZ = mV ? Math.min(p.sirkaPrknaZadni || bw, sir(mV)) : 0;   // zadní lub z prkna (vyšší)
      const gw = Tw + 2 * v;                          // šířka drážky pro stěnu
      const gd = Td + 2 * v;                          // šířka drážky pro dno

      const rozmitnout = Math.max(mS.tloustka, sir(mS)) !== s ? `; rozmítnout z ${mS.tloustka} × ${sir(mS)} na ${s} × ${s} mm` : '';
      if (lt > s) varuj(['matSloupek', 'matLub'], `Lub (${lt} mm) je tlustší než sloupek (${s} mm) – bude přečnívat dovnitř.`);
      if (hd > 0.4 * Math.min(s, lh)) varuj('drazkaHloubka', `Drážka ${hd} mm je hlubší než 4/10 trámku (${zaokr(0.4 * Math.min(s, lh))} mm) – trámek zeslabí; zmenši hloubku drážky.`);

      // drážka pro stěnu: u vnějšího líce, za ní (uvnitř) kapsa pro vzpěru; bez vzpěr doprostřed lubu
      const oG = mV ? lt - bt - gw : Math.round((lt - gw) / 2);   // vnější stěna drážky
      if (oG < (tupy ? 6 : 10)) varuj(['matLub', 'matVzpera'], `Vnější stěna drážky v lubu má jen ${zaokr(oG)} mm – vzpěra ${bt} mm + deska ${Tw} mm se do lubu ${lt} mm nevejdou; zvol silnější lub nebo tenčí vzpěru.`);
      // rybinový čep zadního lubu z prkna: hloubka c do sloupku (mimo drážku pro boční stěnu), rameno R, zúžení k
      const c = Math.round(Math.min(s / 2, s - oG - gw - 4)), R = 10, k = Math.max(3, Math.round(c / 4));
      const tc = Math.max(gw, Math.round(lt / 3));   // čep lubu kryje drážku (drážka v sloupku pak zmizí v dlabu)
      const oC = Math.max(0, Math.min(lt - tc, oG + gw / 2 - tc / 2));
      if (!tupy && oC < 10) varuj(['matSloupek', 'matLub', 'matVzpera'], `Dlab v sloupku je jen ${zaokr(oC)} mm od vnějšího líce – stěna dlabu se může vylomit; zvol silnější sloupek a lub nebo tenčí vzpěru.`);

      // kolíky Ø8 × 35 (20 mm v příčce, 15 + 2 v sloupku) uprostřed tloušťky, výškově mimo drážku pro stěnu
      // (stejné výšky u horní i dolní příčky); podélné a boční vystřídané, aby se ve sloupku nesrazily
      const KOL = 8, zK = lt / 2;
      const kLo = hd + 2 + KOL / 2, kHi = lh - hd - 2 - KOL / 2, kKrok = (kHi - kLo) / 3;
      const hK = { x: [kLo, kLo + 2 * kKrok], z: [kLo + kKrok, kHi] };   // mm od spodní plochy příčky
      if (koliky && kKrok < KOL) varuj(['matLub', 'drazkaHloubka', 'spoj'], `Příčka ${lh} mm je na kolíky mezi drážkami nízká – zvol vyšší příčku, mělčí drážku nebo spoj vruty.`);
      if (koliky && zK + KOL / 2 > lt - hd) varuj(['matLub', 'drazkaHloubka', 'spoj'], `Kolík v dolní příčce by zasáhl drážku pro dno – zvol silnější příčku, mělčí drážku nebo spoj vruty.`);

      // --- Výšky ---
      const yS = H - Ts;                              // vršek sloupků a horních lubů
      const yL0 = p.nozky, yL1 = yL0 + lh;            // dolní lub
      const yH0 = yS - lh;                            // horní lub
      const hSvetla = yH0 - yL1;
      if (hSvetla < 80) varuj(['vyska', 'nozky'], `Mezi dolním a horním lubem zbývá jen ${zaokr(hSvetla)} mm – zvyš výšku sedáku nebo zmenši nožky.`);
      // drážka pro stěnu (shora) a pro dno (z vnitřního líce) se v dolní příčce nesmí přiblížit – je-li mezi nimi
      // po tloušťce méně než 3 mm dřeva, dno jde níž, pod dno drážky pro stěnu
      const dph = oG + gw + 3 > lt - hd ? hd + v + 3 : DNO_POD_HORNI;
      const yDno = yL1 - dph - Td;

      // --- Sloupky ---
      const sx = [0, L - s], sz = [0, D - s];
      dil('Sloupek', mS, yS, s, 4, sx.flatMap(x => sz.map(z => ({ pos: [x, 0, z], size: [s, yS, s] }))),
        { poznamka: (tupy ? `${koliky ? 'otvory pro kolíky' : 'předvrtat pro vruty'} ze dvou stran, drážky pro stěny${mV ? "; zadní navíc lůžko pro čep zadního lubu" : ""}` : 'dlaby pro čepy lubů ze dvou stran, drážky pro stěny') + rozmitnout });

      // --- Luby: v líci se sloupky zvenku ---
      const sL = L - 2 * s, sD = D - 2 * s;           // světlost mezi sloupky
      const lubX = (nazev, y, pozn) => dil(nazev, mL, sL + 2 * cep, lh, 2, [
        { pos: [s, y, 0], size: [sL, lh, lt] }, { pos: [s, y, D - lt], size: [sL, lh, lt] }], { poznamka: pozn });
      const lubZ = (nazev, y, pozn) => dil(nazev, mL, sD + 2 * cep, lh, 2, [
        { pos: [0, y, s], size: [lt, lh, sD] }, { pos: [L - lt, y, s], size: [lt, lh, sD] }], { poznamka: pozn });
      const pH = 'drážka pro stěnu zespodu; zadní a boční nesou pevnou část sedáku', pD = 'drážka pro stěnu shora, pro dno z vnitřní strany';
      const nT = tupy ? 'příčka' : 'lub';
      lubX(`Horní ${nT} – přední a zadní`, yH0, pH);
      lubZ(`Horní ${nT} – boční`, yH0, 'drážka pro stěnu zespodu');
      lubX(`Dolní ${nT} – přední a zadní`, yL0, pD);
      lubZ(`Dolní ${nT} – boční`, yL0, pD);

      // 3D spoje: čepy / kolíky, dlaby, drážky pro stěny v lubech (horní zespodu, dolní shora) a v sloupcích mezi
      // luby, drážka pro dno na vnitřním líci dolních lubů
      const sloupky = dily[0].boxy, [hX, hZ, dX, dZ] = dily.slice(1, 5).map(d => d.boxy);
      spojeRamu(sloupky, [...hX, ...hZ, ...dX, ...dZ], { cep, hl: cep + 2, tc, oC, rameno: RAMENO, kolik: koliky && { d: KOL, zK, hK } });
      const a = b => (b.size[0] > b.size[2] ? 0 : 2);
      [...hX, ...hZ].forEach(b => { b.odebrat = [vPricce(b, b.pos[a(b)] - cep, b.size[a(b)] + 2 * cep, oG, gw, yH0, hd)]; });
      [...dX, ...dZ].forEach(b => {
        b.odebrat = [vPricce(b, b.pos[a(b)] - cep, b.size[a(b)] + 2 * cep, oG, gw, yL1 - hd, hd),
          vPricce(b, b.pos[a(b)], b.size[a(b)], lt - hd, hd, yDno - v, gd)];
      });
      sloupky.forEach(b => {
        const vlevo = b.pos[0] < 1, vzadu = b.pos[2] < 1, y0 = yL1 - hd, dy = hSvetla + 2 * hd;
        b.odebrat = (b.odebrat || []).concat([
          { pos: [vlevo ? s - hd : b.pos[0], y0, vzadu ? oG : D - oG - gw], size: [hd, dy, gw] },   // k přední / zadní stěně
          { pos: [vlevo ? oG : L - oG - gw, y0, vzadu ? s - hd : b.pos[2]], size: [gw, dy, hd] },   // k boční stěně
        ]);
      });

      // --- Stěny: desky v drážkách ---
      const zW = oG + v;                              // vnější líc desky od vnějšího líce rámu
      const hW = hSvetla + 2 * (hd - v);
      const yW = yL1 - hd + v;
      dil('Stěna přední a zadní', mW, sL + 2 * (hd - v), hW, 2, [
        { pos: [s - hd + v, yW, zW], size: [sL + 2 * (hd - v), hW, Tw] },
        { pos: [s - hd + v, yW, D - zW - Tw], size: [sL + 2 * (hd - v), hW, Tw] }],
        { poznamka: `volně v drážkách ${zaokr(gw)} × ${hd} mm, nelepit` });
      dil('Stěna boční', mW, sD + 2 * (hd - v), hW, 2, [
        { pos: [zW, yW, s - hd + v], size: [Tw, hW, sD + 2 * (hd - v)] },
        { pos: [L - zW - Tw, yW, s - hd + v], size: [Tw, hW, sD + 2 * (hd - v)] }],
        { poznamka: `volně v drážkách ${zaokr(gw)} × ${hd} mm, nelepit` });

      // --- Dno: v drážkách dolních lubů, rohy zastřižené kolem sloupků ---
      const dL = L - 2 * lt + 2 * (hd - v), dD = D - 2 * lt + 2 * (hd - v);
      const roh = s - lt + hd - v;
      const d0 = lt - hd + v;
      dil('Dno', mD, dL, dD, 1, [{ pos: [d0, yDno, d0], size: [dL, Td, dD],
        odebrat: [[d0, d0], [d0 + dL - roh, d0], [d0, d0 + dD - roh], [d0 + dL - roh, d0 + dD - roh]].map(([x, z]) => ({ pos: [x, yDno, z], size: [roh, Td, roh] })) }],
        { poznamka: `v drážkách ${zaokr(gd)} × ${hd} mm v dolních ${tupy ? 'příčkách' : 'lubech'}, ${zaokr(dph)} mm pod horní plochou; rohy vyříznout ${zaokr(roh)} × ${zaokr(roh)} mm kolem sloupků` });
      if (yDno - yL0 < 10) varuj(['matLub', 'matDno'], 'Pod drážkou pro dno zůstane v dolním lubu méně než 10 mm dřeva – zvol vyšší lub nebo tenčí dno.');

      // --- Zavětrování: šikmá vzpěra na plocho v kapse za deskou (uvnitř), konce svisle na sraz do sloupků ---
      // vzpěra šířky bw mezi svislými řezy vzdálenými w: tg θ = (h − bw / cos θ) / w; rohy dosedají na luby
      const sklon = (w, h) => {
        let th = Math.atan(h / w);
        for (let i = 0; i < 20; i++) th = Math.atan(Math.max(0, h - bw / Math.cos(th)) / w);
        return th;
      };
      const vzpery = [];
      if (mV && p.zavetrovani !== 'prkna') {
        const steny = [
          { nazev: 'zadní', w: sL, bok: false, z: lt - bt, znam: 1 },
          { nazev: 'přední', w: sL, bok: false, z: D - lt, znam: -1 },
          { nazev: 'boční', w: sD, bok: true, x: lt - bt, znam: 1 },
          { nazev: 'boční', w: sD, bok: true, x: L - lt, znam: -1 },
        ].filter(st => p.zavetrovani === 'vsechny' || st.nazev !== 'přední');
        steny.forEach(st => {
          // plochá vzpěra přes celou stěnu vyztuží málo → dvě vzpěry do A (vrchol uprostřed horního lubu)
          const n = sklon(st.w, hSvetla) < 25 * Math.PI / 180 && sklon(st.w / 2, hSvetla) >= sklon(st.w, hSvetla) ? 2 : 1;
          const w = st.w / n, th = sklon(w, hSvetla), delka = w / Math.cos(th);
          for (let i = 0; i < n; i++) {
            // do A: první stoupá ke středu, druhá zrcadlově (rotace kolem x stoupá k −z)
            const zn = n > 1 ? (st.bok ? -1 : 1) * (i ? -1 : 1) : st.znam;
            const a0 = s + i * w, a1 = a0 + w;        // svislé řezy (po délce stěny)
            const yc = yL1 + hSvetla / 2, dl = delka + bw;
            const box = st.bok
              ? { pos: [st.x, yc - bw / 2, (a0 + a1) / 2 - dl / 2], size: [bt, bw, dl], rot: [zn * th, 0, 0], rez: [[0, 0, -1, -a0], [0, 0, 1, a1]] }
              : { pos: [(a0 + a1) / 2 - dl / 2, yc - bw / 2, st.z], size: [dl, bw, bt], rot: [0, 0, zn * th], rez: [[-1, 0, 0, -a0], [1, 0, 0, a1]] };
            vzpery.push({ st, n, th, delka, box });
          }
        });
        const pozn = (th, n) => `na plocho v kapse za deskou (uvnitř), ${n > 1 ? 'dvě do A, ' : ''}oba konce rovnoběžně svisle – pokos ${zaokr(th * 180 / Math.PI)}°, na sraz do sloupků${n > 1 ? ' a k sobě' : ''}, rohy dosednou na luby; 2 vruty šikmo do sloupku a 1 přes roh do lubu, předvrtat; k desce nelepit`;
        for (const nazev of ['zadní', 'přední', 'boční']) {
          const vs = vzpery.filter(x => x.st.nazev === nazev);
          if (vs.length) dil(`Vzpěra ${nazev}`, mV, vs[0].delka, bw, vs.length, vs.map(x => x.box), { poznamka: pozn(vs[0].th, vs[0].n) });
        }
        if (hSvetla < 2 * bw) varuj(['matVzpera', 'vyska'], `Stěna mezi luby (${zaokr(hSvetla)} mm) je na vzpěru ${bw} mm nízká – vzpěra by byla skoro vodorovná a nevyztužila by; zvol užší vzpěru nebo vyšší lavici.`);
      } else if (mV) {
        // luby z prken na stojato v kapse za deskou, jeden na stranu těsně pod horní příčkou; s příčkou slepené
        // a sešroubované → vysoký skrytý nosník a zavětrování bez šikmin. Přední a boční čely na sraz do sloupků,
        // zadní je vyšší a na koncích má rybinový čep zapuštěný do zadních sloupků (lůžko otevřené dovnitř lavice).
        const yP = yH0 - bw, yPZ = yH0 - bwZ;
        if (bw + 20 > hSvetla || bwZ + 20 > hSvetla) varuj([bwZ >= bw ? 'sirkaPrknaZadni' : 'sirkaPrkna', 'vyska'], `Lub z prkna ${Math.max(bw, bwZ)} mm se mezi příčkami (${zaokr(hSvetla)} mm) nevejde – zvol užší prkno nebo vyšší lavici.`);
        if (c < 8) varuj(['matSloupek', 'matStena'], `Na čep zadního lubu zbývá ve sloupku jen ${zaokr(c)} mm – zvol silnější sloupek nebo tenčí stěny.`);
        const pozn = 'na stojato v kapse za deskou (uvnitř), těsně pod horní příčkou; k příčce nalepit a přišroubovat skrz příčku vruty á 150 mm (předvrtat); k desce nelepit';
        dil('Lub (prkno) – přední', mV, sL, bw, 1, [{ pos: [s, yP, D - lt], size: [sL, bw, bt] }],
          { poznamka: `${pozn}; čela na sraz do sloupků + 2 vruty šikmo do sloupku z každého konce` });
        dil('Lub (prkno) – boční', mV, sD, bw, 2, [{ pos: [lt - bt, yP, s], size: [bt, bw, sD] }, { pos: [L - lt, yP, s], size: [bt, bw, sD] }],
          { poznamka: `${pozn}; čela na sraz do sloupků + 2 vruty šikmo do sloupku z každého konce` });
        // rybinový čep: u konce (hluboko v sloupku) R od hran, u ramene R + k → šikmé roviny nahoře a dole;
        // lůžko v sloupku otevřené dovnitř lavice (od roviny prkna po vnitřní líc sloupku)
        const yb = yPZ + R, yt = yPZ + bwZ - R;
        const rybina = (xR, ven) => ({ pos: [ven < 0 ? xR - c : xR, yb, lt - bt], size: [c, yt - yb, bt],
          rez: [[-ven * k, c, 0, -ven * k * xR + c * (yt - k)], [-ven * k, -c, 0, -ven * k * xR - c * (yb + k)]] });
        vyrez(sloupky, { pos: [s - c, yb, lt - bt], size: [c, yt - yb, s - lt + bt] });
        vyrez(sloupky, { pos: [L - s, yb, lt - bt], size: [c, yt - yb, s - lt + bt] });
        dil('Lub (prkno) – zadní, vyšší', mV, sL + 2 * c, bwZ, 1, [{ pos: [s, yPZ, lt - bt], size: [sL, bwZ, bt], cepy: [rybina(s, -1), rybina(L - s, 1)] }],
          { poznamka: `${pozn}; na koncích rybinový čep ${zaokr(c)} mm zapuštěný do zadních sloupků, klížit – drží zadní sloupky u sebe` });
      }

      // --- Sedák: zadní pevná část na lubech + přední sklopná, spojené klavírovým pantem po celé délce ---
      const { vD: sedD, pred, zad, uhel } = T.truhla.viko(dil, varovani, p, mT, L, D, yS, 0, { Tc: lt });
      const sedS = D + p.presahPredni + (p.presahZadni || 0);
      const vrutP = Math.max(10, Math.min(16, Ts - 4));
      dily[dily.length - 2].nazev = 'Sedák – zadní pevná část';
      dily[dily.length - 1].nazev = 'Sedák – přední sklopná část';
      dily[dily.length - 2].poznamka = `masiv, vlákno po délce; leží na zadním a bočních horních ${tupy ? 'příčkách' : 'lubech'}${p.presahZadni ? `, vzadu přesahuje ${p.presahZadni} mm` : ''}, přišroubovat zespodu skrz ${tupy ? 'příčky' : 'luby'} (vruty šikmo, předvrtat), nelepit – masiv pracuje`;
      dily[dily.length - 1].poznamka = `masiv, vlákno po délce; klavírový pant ${zaokr(sedD)} mm po celé délce na spáru 2 mm (vruty 3 × ${vrutP} do obou dílů), nůžkový výklopník na ${uhel}°`;
      if (mT.typ === 'deska' && mT.formatS && Math.max(zad, pred) > mT.formatS - 2 * (mT.orez || 0))
        varovani.push(`Sedák je hlubší než deska ${mT.nazev} – slep ho ze dvou dílů na pero a drážku.`);
      if (zad < lt + 20) varuj('vikoPevna', `Pevná část sedáku (${zaokr(zad)} mm) sotva přesahuje zadní lub (${lt} mm) – dej ji aspoň ${lt + 20} mm, ať se pant má kam přišroubovat.`);

      // --- Výkresy: luby (čepy + drážka pro dno), sloupek (dlaby, drážky) ---
      const cs = x => zaokr(x).toLocaleString('cs-CZ');
      const vykresy = [];
      const popisDr = kde => `Drážka pro stěnu ${kde}: ${cs(gw)} mm široká, ${hd} mm hluboká, ${cs(oG)} mm od vnějšího líce (${mV ? `za ní uvnitř kapsa ${bt} mm pro ${p.zavetrovani === 'prkna' ? 'lub z prkna' : 'vzpěru'}` : 'uprostřed'}), po celé délce – vyjde v čepu.`;
      if (tupy) {
        // luby na tupo: pohled na vnitřní líc + čelo lubu (otvory pro kolíky a průřez drážek)
        const otv = (y0, osa) => hK[osa].map(h => ({ x: y0 + h - KOL / 2, y: zK - KOL / 2, w: KOL, h: KOL }));
        const spojLub = koliky
          ? osa => `Na každém čele 2 otvory pro kolíky Ø${KOL} × 35 mm, hloubka 20 mm, ${cs(zK)} mm od vnějšího líce, ve výšce ${hK[osa].map(cs).join(' a ')} mm od spodní plochy (${osa === 'x' ? 'přední a zadní příčky níž' : 'boční příčky výš'} než ${osa === 'x' ? 'boční' : 'přední a zadní'} – ve sloupku se nesrazí). Kolíky i čela klížit.`
          : () => `Spoj se sloupkem 2 vruty 6 × 120 mm zvenku skrz sloupek do čela příčky (předvrtat Ø4, hlavu zapustit a zakrýt zátkou), čela klížit. Horní příčka navíc drží lub z prkna přišroubovaný do sloupků.`;
        for (const [nazev, sv, osa] of [['přední a zadní', sL, 'x'], ['boční', sD, 'z']]) {
          for (const dole of [false, true]) {
            const yDr = yDno - yL0 - v;
            const drazky = dole ? [{ x: 0, y: yDr, w: sv, h: gd, co: 'dno' }] : [];
            const cela = [
              ...(koliky ? otv(0, osa).map(o => ({ x: o.y, y: o.x, w: o.h, h: o.w })) : []),
              { x: oG, y: dole ? lh - hd : 0, w: gw, h: hd },
              ...(dole ? [{ x: lt - hd, y: yDr, w: hd, h: gd }] : []),
            ];
            vykresy.push({
              nazev: `${dole ? 'Dolní' : 'Horní'} příčka – ${nazev}`, ks: 2, W: sv, H: lh, barva: mL.barva, odpad: [], dlaby: [], drazky, vyrezu: 0, dlabu: 0,
              detail: { w: Math.min(sv, 4 * lh), h: lh }, kotyX: [0, sv], kotyY: dole ? [0, yDr, yDr + gd, lh] : [0, lh],
              pohledy: [{ nazev: `Čelo příčky (oba konce stejně): vlevo vnější líc, ${koliky ? 'otvory pro kolíky, ' : ''}drážka pro stěnu${dole ? ' a pro dno' : ''} v průřezu`, W: lt, H: lh,
                drazky: cela, kotyX: [0, oG, oG + gw, ...(koliky ? [zK] : []), ...(dole ? [lt - hd] : []), lt], kotyY: [0, ...(koliky ? hK[osa] : []), ...(dole ? [yDr, yDr + gd, lh - hd] : [hd]), lh].sort((a, b) => a - b) }],
              popis: [`Délka ${cs(sv)} mm = světlost mezi sloupky, oba konce kolmo. Pohled na vnitřní líc.`, spojLub(osa), popisDr(dole ? 'na horní ploše' : 'na spodní ploše').replace(' – vyjde v čepu', ', průběžná'),
                ...(dole ? [`Drážka pro dno na vnitřním líci: ${cs(gd)} mm široká, ${hd} mm hluboká, ${cs(dph)} mm pod horní plochou, průběžná (konce zakryje sloupek).`] : [])],
            });
          }
        }
        const drazky = [{ x: yL1 - hd, y: oG, w: hSvetla + 2 * hd, h: gw, co: 'stěnu' }];
        const strana = osa => ({ nazev: `Strana k ${osa === 'x' ? 'přední a zadní' : 'boční'} příčce: ${koliky ? `otvory pro kolíky Ø${KOL}, hloubka 17 mm, ${cs(zK)} mm od vnějšího líce` : 'bez otvorů'} – kóty od spodního konce`,
          W: yS, H: s, drazky: drazky.concat(koliky ? [...otv(yL0, osa), ...otv(yH0, osa)] : []),
          kotyX: [0, ...(koliky ? [yL0, yH0].flatMap(y0 => hK[osa].map(h => y0 + h)) : [yL0, yL1, yH0]), yL1 - hd, yH0 + hd, yS], kotyY: [0, oG, oG + gw, ...(koliky ? [zK] : []), s] });
        vykresy.push({
          nazev: 'Sloupek (pohled na stranu ke stěně)', ks: 4, W: yS, H: s, barva: mS.barva, odpad: [], dlaby: [], drazky, vyrezu: 0, dlabu: 0,
          detail: { w: Math.min(yS, yL1 + 60), h: s }, kotyX: [0, yL0, yL1 - hd, yL1, yH0, yH0 + hd, yS], kotyY: [0, oG, oG + gw, s],
          pohledy: [strana('x'), strana('z')],
          popis: [
            `Délka ${cs(yS)} mm (od podlahy po spodní plochu sedáku), oba konce kolmo. Příčky dosedají na tupo: dolní ${cs(yL0)}–${cs(yL1)} mm, horní ${cs(yH0)}–${cs(yS)} mm od spodního konce.`,
            koliky ? `Na obou vnitřních stranách (k příčkám) otvory pro kolíky Ø${KOL}, hloubka 17 mm, ${cs(zK)} mm od vnějšího líce – výšky viz pohledy; na každé straně jinak (vystřídané). Nejlíp vrtat podle lubu se značkovači kolíků.`
              : 'Pro vruty zvenku předvrtat Ø6 skrz sloupek a zahloubit pro zátku (Ø12–15); vnější strany pak zůstanou čisté.',
            `Drážka pro stěnu ${cs(gw)} × ${hd} mm, ${cs(oG)} mm od vnějšího líce, od ${cs(yL1 - hd)} do ${cs(yH0 + hd)} mm (zastavená, ${hd} mm zajede za příčku).`,
          ],
        });

        // zadní lub z prkna: rybinový čep na obou koncích (pohled na vnitřní líc) + lůžko v zadním sloupku
        if (mV) {
          const W = sL + 2 * c, y0 = yH0 - bwZ, yR0 = y0 + R, yR1 = yH0 - R, zP = lt - bt;
          const konce = (x0, x1) => [
            { pts: [[x0, bwZ], [x1, bwZ], [x1, bwZ - R - k], [x0, bwZ - R]] },
            { pts: [[x0, 0], [x1, 0], [x1, R + k], [x0, R]] },
          ];
          const sklon = `1 : ${cs(c / k)} (${cs(Math.atan(k / c) * 180 / Math.PI)}°)`;
          vykresy.push({
            nazev: 'Lub (prkno) – zadní, vyšší', ks: 1, W, H: bwZ, barva: mV.barva, dlaby: [], drazky: [], vyrezu: 4, dlabu: 0, sikmych: 4,
            odpad: [...konce(0, c), ...konce(W, W - c)],
            detail: { w: Math.min(W, 6 * c), h: bwZ }, detailPopis: 'Detail levého konce – rybinový čep (pravý konec zrcadlově)',
            kotyX: [0, c, W - c, W], kotyY: [0, R, R + k, bwZ - R - k, bwZ - R, bwZ],
            postup: [
              `Na obou koncích odměř ${cs(c)} mm a obkresli rameno dokola.`,
              `Narýsuj rybinu: u konce ${cs(R)} mm od horní i spodní hrany, u ramene ${cs(R + k)} mm (sklon ${sklon}).`,
              'Řízni pilkou po rysce k rameni, odpad u ramene odřízni napříč.',
              `Čep obkresli na zadní sloupek a vydlab lůžko ${cs(c)} mm hluboké – viz výkres sloupku.`,
              'Čepy klížit a lub zasunout zevnitř lavice do obou zadních sloupků najednou, pak ho přilepit a přišroubovat k horní příčce.',
            ],
            popis: [`Délka ${cs(W)} mm = světlost ${cs(sL)} mm + 2 čepy ${cs(c)} mm, celá tloušťka prkna ${bt} mm. Pohled na vnitřní líc.`,
              `Čep u konce ${cs(bwZ - 2 * R)} mm vysoký, u ramene ${cs(bwZ - 2 * R - 2 * k)} mm – rybina nejde ze sloupku vytáhnout do strany, drží zadní sloupky u sebe.`],
            tabulky: [{ nazev: 'Rybinový čep', sloupce: ['Rozměr', 'mm'], radky: [
              ['Hloubka do sloupku', cs(c)], ['Výška u konce', cs(bwZ - 2 * R)], ['Výška u ramene', cs(bwZ - 2 * R - 2 * k)], ['Sklon boků', sklon]] }],
          });
          // lůžko: na straně dovnitř lavice je vidět tvar rybiny, na straně k zadnímu lubu jen ústí
          const luzko = { pts: [[yR0, s - c], [yR1, s - c], [yR1 - k, s], [yR0 + k, s]], popis: 'lůžko rybinového čepu' };
          vykresy.push({
            nazev: 'Zadní sloupky navíc – lůžko čepu zadního lubu', ks: 2, W: yS, H: s, barva: mS.barva, odpad: [], dlaby: [], drazky: [luzko], vyrezu: 0, dlabu: 1, sikmych: 2,
            detail: { w: Math.min(yS, yR1 + 40), h: s }, kotyX: [0, yR0, yR0 + k, yR1 - k, yR1, yS], kotyY: [0, s - c, s],
            pohledy: [{ nazev: `Strana k zadní příčce: ústí lůžka ${cs(zP)}–${cs(s)} mm od zadního líce`, W: yS, H: s,
              drazky: [{ x: yR0 + k, y: zP, w: yR1 - yR0 - 2 * k, h: s - zP }], kotyX: [0, yR0 + k, yR1 - k, yS], kotyY: [0, zP, s] }],
            popis: [
              `Kresleno na straně dovnitř lavice (k boční příčce), svislá osa = vzdálenost od vnějšího boku. Pravý sloupek zrcadlově.`,
              `Lůžko v rohu mezi stranou k zadní příčce a stranou dovnitř: ${cs(c)} mm hluboké od strany k zadní příčce, od vnitřního líce ${cs(s - zP)} mm (tloušťka prkna), od ${cs(yR0)} do ${cs(yR1)} mm od spodního konce, k zadní příčce se zužuje o ${cs(k)} mm nahoře i dole. Zvenku není vidět.`,
              `Nejlíp obkreslit podle hotového čepu; navazuje na drážku pro zadní stěnu.`,
            ],
          });
        }
      } else {
        const ramena = W => [{ x: 0, y: 0, w: cep, h: RAMENO }, { x: 0, y: lh - RAMENO, w: cep, h: RAMENO },
          { x: W - cep, y: 0, w: cep, h: RAMENO }, { x: W - cep, y: lh - RAMENO, w: cep, h: RAMENO }];
        // čepy z obou stran sloupku: dlab do hloubky cep + 2 od líce, druhý čep leží oC … oC + tc od vnějšího líce
        const prekryv = Math.max(0, oC + tc - (s - cep - 2));
        const popisCep = `Čep ${cep} mm dlouhý, ${tc} mm tlustý (posunutý k drážce, ${cs(oC)} mm od vnějšího líce) a ${cs(lh - 2 * RAMENO)} mm vysoký, osazení ${RAMENO} mm nahoře a dole; ${prekryv > 0 ? `konec čepu seříznout na pokos 45° – v sloupku by se o ${cs(prekryv)} mm potkal s čepem z druhé strany (nebo čep zkrať na ${cs(cep - prekryv)} mm).` : 'čepy z obou stran se v sloupku nepotkají, konec kolmo.'}`;
        const rezCepu = prekryv > 0 ? [{ nazev: 'Nastavení řezu', sloupce: ['Řez', 'Pila – pokos', 'Pila – úkos listu', 'Rýsování bez úhloměru (posun rysky)'],
          radky: [['Konec čepu (vnitřní roh)', '45°', '0°', `na čele čepu odměř ${cs(Math.min(tc, prekryv + 2))} mm z obou stran rohu`]] }] : [];
        for (const [nazev, sv] of [['přední a zadní', sL], ['boční', sD]]) {
          const W = sv + 2 * cep;
          vykresy.push({
            nazev: `Horní lub – ${nazev}`, ks: 2, W, H: lh, barva: mL.barva, odpad: ramena(W), dlaby: [], vyrezu: 4, dlabu: 0,
            detail: { w: Math.min(W, cep * 4), h: lh }, kotyX: [0, cep, W - cep, W], kotyY: [0, RAMENO, lh - RAMENO, lh],
            popis: [`Délka ${cs(W)} mm = světlost ${cs(sv)} mm + 2 čepy ${cep} mm. Pohled na vnitřní líc.`, popisCep, popisDr('na spodní ploše')], tabulky: rezCepu, sikmych: prekryv > 0 ? 2 : 0,
          });
          const drDno = [{ x: cep, y: yDno - yL0 - v, w: sv, h: gd, co: 'dno' }];
          vykresy.push({
            nazev: `Dolní lub – ${nazev}`, ks: 2, W, H: lh, barva: mL.barva, odpad: ramena(W), dlaby: [], drazky: drDno, vyrezu: 4, dlabu: 0,
            detail: { w: Math.min(W, cep * 4), h: lh }, kotyX: [0, cep, W - cep, W], kotyY: [0, RAMENO, yDno - yL0 - v, yDno - yL0 - v + gd, lh - RAMENO, lh],
            popis: [`Délka ${cs(W)} mm = světlost ${cs(sv)} mm + 2 čepy ${cep} mm. Pohled na vnitřní líc.`, popisCep, popisDr('na horní ploše'),
              `Drážka pro dno na vnitřním líci: ${cs(gd)} mm široká, ${hd} mm hluboká, ${cs(dph)} mm pod horní plochou, mezi rameny čepů (zastavená).`],
            tabulky: rezCepu, sikmych: prekryv > 0 ? 2 : 0,
          });
        }
        {
          const dl = (y0, h) => ({ x: y0 + RAMENO, y: oC, w: h - 2 * RAMENO, h: tc });
          const dlaby = [dl(yL0, lh), dl(yH0, lh)];
          const drazky = [{ x: yL1 - hd, y: oG, w: hSvetla + 2 * hd, h: gw, co: 'stěnu' }];
          const kotyX = [0, yL0 + RAMENO, yL1 - RAMENO, yH0 + RAMENO, yS - RAMENO, yS], kotyY = [0, oC, oC + tc, oG, oG + gw, s];
          // průřez shora (levý zadní sloupek): x = k pravému sousedovi, y = dopředu; 0 = vnější líce
          const hl = cep + 2;
          vykresy.push({
            nazev: 'Sloupek (pohled na stranu ke stěně)', ks: 4, W: yS, H: s, barva: mS.barva, odpad: [], dlaby, drazky, vyrezu: 0, dlabu: 4,
            detail: { w: Math.min(yS, yL1 + 60), h: s }, kotyX, kotyY,
            pohledy: [
              { nazev: `Umístění dlabů po délce – dolní ${cs(yL0 + RAMENO)}–${cs(yL1 - RAMENO)} mm, horní ${cs(yH0 + RAMENO)}–${cs(yS - RAMENO)} mm od spodního konce`,
                W: yS, H: s, dlaby, drazky, kotyX, kotyY },
              { nazev: `Průřez ve výšce dlabu (shora): vlevo a dole vnější líce (vidět zvenku), vpravo a nahoře strany k lubům – dlaby ${cs(oC)} mm od vnějšího líce, hloubka ${hl} mm; drážka pro stěnu ústí do dlabu`,
                W: s, H: s,
                dlaby: [{ x: s - hl, y: oC, w: hl, h: tc }, { x: oC, y: s - hl, w: tc, h: hl }],
                drazky: [{ x: s - hd, y: oG, w: hd, h: gw }, { x: oG, y: s - hd, w: gw, h: hd }],
                kotyX: [0, oC, oC + tc, s - hl, s], kotyY: [0, oC, oC + tc, s - hl, s] },
            ],
            popis: [
              `Délka ${cs(yS)} mm (od podlahy po spodní plochu sedáku). Kreslena jedna ze dvou stran, kam míří luby – druhá je stejná (zrcadlově).`,
              `Na každé z obou vnitřních stran (k lubům) 2 dlaby ${cs(lh - 2 * RAMENO)} × ${tc} mm, hloubka ${hl} mm, ${cs(oC)} mm od vnějšího líce: dolní od ${cs(yL0 + RAMENO)} do ${cs(yL1 - RAMENO)} mm, horní od ${cs(yH0 + RAMENO)} do ${cs(yS - RAMENO)} mm od spodního konce. Vnější strany sloupku (vidět zvenku) zůstanou čisté.`,
              `Drážka pro stěnu ${cs(gw)} × ${hd} mm, ${cs(oG)} mm od vnějšího líce, mezi luby (od ${cs(yL1 - hd)} do ${cs(yH0 + hd)} mm) – zastavená, ústí do dlabů.`,
            ],
          });
        }

      }

      // vzpěry: rovnoběžník – oba konce svisle (v lavici), na díle šikmo pod θ; y = 0 spodní hrana
      for (const nazev of ['zadní', 'přední', 'boční']) {
        const vz = vzpery.find(x => x.st.nazev === nazev);
        if (!vz) continue;
        const ks = vzpery.filter(x => x.st.nazev === nazev).length, th = vz.th;
        const o = bw * Math.tan(th), W = vz.delka + o, deg = th * 180 / Math.PI;
        vykresy.push({
          nazev: `Vzpěra ${nazev}`, ks, W, H: bw, barva: mV.barva, dlaby: [], vyrezu: 0, dlabu: 0, sikmych: 2,
          odpad: [{ pts: [[0, 0], [o, bw], [0, bw]] }, { pts: [[vz.delka, 0], [W, 0], [W, bw]] }],
          uhly: [{ x: 0, y: 0, od: 90 - deg, do: 90, text: `${cs(deg)}°` }],
          detail: { w: Math.min(W, o + 2.5 * bw), h: bw }, detailPopis: 'Detail levého konce – šikmý řez (pravý konec rovnoběžně)', kotyX: [0, o, vz.delka, W], kotyY: [0, bw],
          postup: [
            `Nastav pokos ${cs(deg)}° (úkos listu 0°), vzpěru polož na plocho.`,
            `Seřízni první konec, odměř ${cs(vz.delka)} mm po hraně a druhý konec seřízni rovnoběžně (stejné nastavení, kus otoč) – vznikne rovnoběžník.`,
            `Bez pokosové pily: na šířce ${bw} mm posuň rysku o ${cs(o)} mm.`,
            `Vzpěru vlož do kapsy za deskou ${vz.n > 1 ? 'z dolního rohu u sloupku k vrcholu uprostřed horního lubu (dvě do A)' : 'z dolního rohu do protějšího horního'}; konce svisle na sraz${vz.n > 1 ? ' do sloupku a k druhé vzpěře' : ' do sloupků'}.`,
            'Upevni 2 vruty šikmo do sloupku a 1 vrutem přes roh do lubu, předvrtat. K desce nelepit – deska v drážce volně pracuje.',
          ],
          popis: [`Délka ${cs(vz.delka)} mm po každé dlouhé hraně (obě stejné), přířez aspoň ${cs(W)} mm. Sklon ve stěně ${cs(deg)}° od vodorovné.`],
          tabulky: [{ nazev: 'Nastavení řezu', sloupce: ['Řez', 'Pila – pokos', 'Pila – úkos listu', 'Rýsování bez úhloměru (posun rysky)'],
            radky: [['Oba konce (rovnoběžně)', `${cs(deg)}°`, '0°', `${cs(o)} mm přes šířku ${bw} mm`]] }],
        });
      }

      // kde díl v lavici sedí (výkresy ukazují jen samotný díl)
      const kde = [
        [/^Horní .* – přední a zadní/, 'nahoře pod sedákem, vpředu a vzadu mezi sloupky – vnější líc v rovině se sloupky'],
        [/^Horní .* – boční/, 'nahoře pod sedákem, na levém a pravém boku mezi sloupky'],
        [/^Dolní .* – přední a zadní/, `dole nad podlahou (${p.nozky} mm), vpředu a vzadu mezi sloupky – nese dno`],
        [/^Dolní .* – boční/, `dole nad podlahou (${p.nozky} mm), na levém a pravém boku mezi sloupky – nese dno`],
        [/^Sloupek/, 'čtyři rohy lavice, od podlahy po spodní plochu sedáku'],
        [/^Zadní sloupky/, 'dva zadní rohy lavice – lůžko je zevnitř pod horní příčkou'],
        [/^Lub \(prkno\) – zadní/, 'uvnitř u zadní stěny, těsně pod horní zadní příčkou, za deskou; konce zapuštěné v zadních sloupcích'],
        [/^Vzpěra zadní/, 'uvnitř za zadní stěnou, šikmo mezi příčkami'],
        [/^Vzpěra přední/, 'uvnitř za přední stěnou, šikmo mezi příčkami'],
        [/^Vzpěra boční/, 'uvnitř za levou a pravou boční stěnou, šikmo mezi příčkami'],
      ];
      vykresy.forEach(v => { const k = kde.find(([re]) => re.test(v.nazev)); if (k) v.kde = k[1]; });

      const kapsa = mV ? ` · ${p.zavetrovani === 'prkna' ? `4 luby z prken ${bt} × ${bw} mm (zadní ${bwZ} mm na rybinový čep)` : `vzpěry ${bt} × ${bw} mm`} uvnitř za deskou` : '';
      const objem = (L - 2 * lt) * (D - 2 * lt) * (yS - yDno - Td) / 1e6;
      const souhrn = `${zaokr(sedD)} × ${zaokr(sedS)} × ${zaokr(H)} mm (D × H × V) · rám ${s} × ${s} mm ${tupy ? (koliky ? 'příčky na tupo, kolíky' : 'příčky na tupo, vruty') : 'na čep a dlab'} · úložný prostor ≈ ${Math.round(objem)} l${kapsa} · kování: klavírový pant ${zaokr(sedD)} mm, nůžkový výklopník`;
      return { dily, varovani, souhrn, vykresy };
    },
  };

  // Jednoduchá varianta: rám z trámků 40 × 40 na tupo na kolíky (nebo vruty), bez čepů a dlabů. Místo šikmých vzpěr
  // luby z prken na stojato skryté v kapse za deskou, jeden na stranu pod horní příčkou; zadní je vyšší
  // a do sloupků jde na rybinový čep.
  const zakl = T.produkty['lavice-ram'];
  const KVH40 = 'demos-361760', PRKNO18 = 'demos-276396';   // KVH 40 × 60 (sloupek se rozmítne na 40 × 40), prkno hoblované 18 × 120
  T.produkty['lavice-ram-prkna'] = {
    id: 'lavice-ram-prkna',
    nazev: 'Rámová lavice – bez čepů, luby z prken',
    podtitul: 'příčky na tupo na kolíky, luby z prken místo šikmých vzpěr',
    narocnost: 1,
    kategorie: 'lavice',
    predvolby: zakl.predvolby,
    parametry: zakl.parametry
      .filter(x => x.klic !== 'zavetrovani' && x.klic !== 'cepDelka')
      .flatMap(x => {
        if (x.klic === 'matVzpera') return [Object.assign({}, x, { nazev: 'Luby (prkna)', napoveda: 'na stojato', vychozi: PRKNO18, kdyz: undefined })];
        if (x.klic === 'matSloupek') return [Object.assign({}, x, { napoveda: '40 × 40', vychozi: KVH40 })];
        if (x.klic === 'matLub') return [Object.assign({}, x, { nazev: 'Příčky rámu', napoveda: 'horní a dolní', vychozi: KVH40 })];
        if (x.klic === 'presahPredni') return [x, { pokrocile: true, klic: 'presahZadni', nazev: 'Přesah vzadu', typ: 'cislo', min: 0, max: 60, krok: 1, vychozi: 20 }];
        return [x];
      })
      .concat([
        { skupina: 'Spoje', sekce: 'provedeni', klic: 'spoj', nazev: 'Spoj příčky se sloupkem', typ: 'volba', vychozi: 'koliky',
          moznosti: [['koliky', 'Kolíky Ø8 (neviditelné, klížené)'], ['vruty', 'Vruty zvenku skrz sloupek, zátky']] },
        { pokrocile: true, skupina: 'Rám', klic: 'sirkaPrkna', nazev: 'Výška lubu z prkna', napoveda: 'přední a boční', typ: 'cislo', min: 50, max: 160, krok: 5, vychozi: 80 },
        { pokrocile: true, klic: 'sirkaPrknaZadni', nazev: 'Výška zadního lubu', napoveda: 'na rybinový čep', typ: 'cislo', min: 50, max: 200, krok: 5, vychozi: 120 },
      ]),
    generuj(p, M) {
      return zakl.generuj(Object.assign({}, p, { zavetrovani: 'prkna', tupy: true }), M);
    },
  };

})(window.Truhla);
