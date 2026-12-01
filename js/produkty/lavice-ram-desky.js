window.Truhla = window.Truhla || {};

// Rámová lavice jen z hranolů 40 × 40: 4 sloupky + 8 příček na tupo, spoj 1 vrutem zvenku skrz sloupek (zátka)
// a klížením čela. Bez čepů, bez lubů, bez vzpěr – tuhost dávají jen desky vlepené do drážek.
// Každý trámek má drážku po celé délce (průběžnou, frézuje se na jeden tah od vnějšího líce):
// sloupek 2 drážky na obou vnitřních stranách, horní příčka 1 zespodu, dolní příčka 1 shora (stěna) a 1 z vnitřního
// líce (dno). Drážka pro dno leží celá pod drážkou pro stěnu, takže se v průřezu nikde nepotkají.
// Souřadnice v mm: x = délka (zleva), y = výška (od podlahy), z = hloubka (0 = záda, roste dopředu).
(function (T) {
  'use strict';
  const { zaokr, SMRK, OSB12, sadaDreva, vPricce } = T.truhla;
  const HRANOL40 = 'hranol-smrk-40x40', PREKLIZKA12 = 'demos-161040';
  const MEZERA = 4;                                // dřevo mezi drážkou pro stěnu a drážkou pro dno (svisle)
  const VRUT = '5 × 80';                           // skrz sloupek 40 do čela příčky, hlava 10 mm pod zátkou

  T.produkty['lavice-ram-desky'] = {
    id: 'lavice-ram-desky',
    nazev: 'Rámová lavice – hranoly a desky v drážkách',
    podtitul: 'hranoly 40 × 40 bez čepů a lubů, stěny a dno vlepené do drážek po celé délce',
    narocnost: 1,
    kategorie: 'lavice',
    predvolby: [
      { skupina: 'Výplně', moznosti: [
        { nazev: 'Překližka', popis: 'stěny i dno z vodovzdorné obalové překližky 12 mm – jedna šířka drážky pro všechno, lepí se pevně', params: { matStena: PREKLIZKA12, matDno: PREKLIZKA12 } },
        { nazev: 'OSB', popis: 'stěny i dno z OSB 12 mm – nejlevnější; hrany v drážce se drolí, drážku dělej spíš těsnější', params: { matStena: OSB12, matDno: OSB12 } },
      ] },
      Object.assign(sadaDreva(['matSedak']), { skupina: 'Sedák' }),
    ],
    parametry: [
      { skupina: 'Rozměry', klic: 'delka', nazev: 'Délka', napoveda: 'vnější rozměr rámu', typ: 'cislo', min: 500, max: 2500, krok: 10, vychozi: 1340 },
      { klic: 'hloubka', nazev: 'Hloubka', napoveda: 'vnější rozměr rámu', typ: 'cislo', min: 300, max: 700, krok: 10, vychozi: 400 },
      { klic: 'vyska', nazev: 'Výška sezení', napoveda: 'včetně sedáku', typ: 'cislo', min: 300, max: 700, krok: 5, vychozi: 480 },
      { skupina: 'Drážky', sekce: 'provedeni', klic: 'drazkaHloubka', nazev: 'Hloubka drážky', typ: 'cislo', min: 6, max: 16, krok: 1, vychozi: 10 },
      { klic: 'drazkaOdLice', nazev: 'Drážka od vnějšího líce', napoveda: 'tloušťka dřeva před drážkou', typ: 'cislo', min: 6, max: 20, krok: 1, vychozi: 10 },
      { klic: 'drazkaVule', nazev: 'Vůle v drážce', napoveda: 'na stranu', typ: 'cislo', min: 0, max: 2, krok: 0.5, vychozi: 0.5 },
      { pokrocile: true, klic: 'nozky', nazev: 'Dolní příčka nad podlahou', skupina: 'Rám', typ: 'cislo', min: 0, max: 200, krok: 5, vychozi: 50 },

      { skupina: 'Materiál', pokrocile: true, klic: 'matSloupek', nazev: 'Sloupky', napoveda: 'hranol 40 × 40', typ: 'material', vychozi: HRANOL40 },
      { pokrocile: true, klic: 'matPricka', nazev: 'Příčky', napoveda: 'hranol 40 × 40', typ: 'material', vychozi: HRANOL40 },
      { pokrocile: true, klic: 'matStena', nazev: 'Stěny', napoveda: 'vlepené do drážek', typ: 'material', vychozi: PREKLIZKA12 },
      { pokrocile: true, klic: 'matDno', nazev: 'Dno', napoveda: 'vlepené do drážek', typ: 'material', vychozi: PREKLIZKA12 },
      { pokrocile: true, klic: 'matSedak', nazev: 'Sedák', napoveda: 'masiv', typ: 'material', vychozi: SMRK },

      { skupina: 'Sedák', pokrocile: true, klic: 'vikoPevna', nazev: 'Pevný pás sedáku u zad', napoveda: 'nese pant', typ: 'cislo', min: 60, max: 400, krok: 5, vychozi: 120 },
      { pokrocile: true, klic: 'presahPredni', nazev: 'Přesah vpředu', typ: 'cislo', min: 0, max: 60, krok: 1, vychozi: 30 },
      { pokrocile: true, klic: 'presahZadni', nazev: 'Přesah vzadu', typ: 'cislo', min: 0, max: 60, krok: 1, vychozi: 0 },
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
      const mS = mat(p.matSloupek, 'sloupky'), mP = mat(p.matPricka, 'příčky'), mW = mat(p.matStena, 'stěny');
      const mD = mat(p.matDno, 'dno'), mT = mat(p.matSedak, 'sedák');
      const cs = x => zaokr(x).toLocaleString('cs-CZ');

      const dily = [];
      const dil = (nazev, m, delka, sirka, pocet, boxy, extra) => dily.push(Object.assign({
        nazev, material: m.id, delka: zaokr(delka), sirka: zaokr(sirka), tloustka: m.tloustka, pocet, boxy,
      }, extra || {}));

      const L = p.delka, D = p.hloubka, H = p.vyska;
      const s = Math.min(mS.tloustka, sir(mS));      // sloupek čtvercový
      const lt = Math.min(mP.tloustka, sir(mP)), lh = Math.max(mP.tloustka, sir(mP));   // příčka: tloušťka ve stěně, výška
      const Tw = mW.tloustka, Td = mD.tloustka, Ts = mT.tloustka;
      const hd = p.drazkaHloubka, oG = p.drazkaOdLice, v = p.drazkaVule;
      const gw = Tw + 2 * v, gd = Td + 2 * v;        // šířka drážky pro stěnu a pro dno

      if (s !== 40 || lt !== 40 || lh !== 40) varuj(['matSloupek', 'matPricka'], `Výrobek je navržený na hranoly 40 × 40 – zvolené jsou ${s} × ${s} (sloupek) a ${lt} × ${lh} (příčka); zkontroluj drážky a vruty ve výkresech.`);
      if (lt > s) varuj(['matSloupek', 'matPricka'], `Příčka (${lt} mm) je tlustší než sloupek (${s} mm) – přečnívala by dovnitř.`);
      if (hd > 0.4 * Math.min(s, lt)) varuj('drazkaHloubka', `Drážka ${hd} mm je hlubší než 4/10 trámku (${cs(0.4 * Math.min(s, lt))} mm) – trámek zeslabí.`);
      if (oG < 8) varuj('drazkaOdLice', `Vnější stěna drážky má jen ${oG} mm – při frézování nebo lepení se může vylomit.`);
      if (oG + gw > s - hd) varuj(['drazkaOdLice', 'drazkaHloubka', 'matStena'], `Drážky na dvou vnitřních stranách sloupku by se v rohu protnuly – posuň drážku blíž k líci, zmenši hloubku nebo zvol tenčí stěny.`);
      if (oG + gw > lt - 6) varuj(['drazkaOdLice', 'matStena'], `Za drážkou pro stěnu zbývá uvnitř příčky jen ${cs(lt - oG - gw)} mm dřeva.`);

      // dolní příčka: drážka pro dno na vnitřním líci, celá pod drážkou pro stěnu (MEZERA mm dřeva mezi nimi)
      const dr1 = lh - hd - MEZERA, dr0 = dr1 - gd;  // od spodní plochy dolní příčky
      if (dr0 < 8) varuj(['matDno', 'drazkaHloubka'], `Pod drážkou pro dno zůstane v dolní příčce jen ${cs(dr0)} mm dřeva – zvol tenčí dno nebo mělčí drážku.`);

      // vruty: 1 na spoj, v ose drážky (t od vnějšího líce), výšky mimo drážky příčky; podélné a boční
      // v jiné výšce, aby se ve sloupku nesrazily
      const t = oG + gw / 2;
      const vH = { x: hd + 8, z: lh - 8 }, vD = { x: 8, z: lh - hd - 8 };   // od spodní plochy příčky
      if (vH.z - vH.x < 10 || vD.z - vD.x < 10) varuj(['matPricka', 'drazkaHloubka'], `Příčka ${lh} mm je na dva vystřídané vruty mimo drážky nízká – vruty z obou stran sloupku by se srazily.`);

      // --- Výšky ---
      const yS = H - Ts;                              // vršek sloupků a horních příček = spodní plocha sedáku
      const yL0 = p.nozky, yL1 = yL0 + lh, yH0 = yS - lh;
      const hSvetla = yH0 - yL1;
      if (hSvetla < 80) varuj(['vyska', 'nozky'], `Mezi příčkami zbývá jen ${cs(hSvetla)} mm – zvyš výšku sedáku nebo zmenši nožky.`);
      const yDno = yL0 + dr0 + v;

      // --- Sloupky: 2 průběžné drážky na vnitřních stranách ---
      const sL = L - 2 * s, sD = D - 2 * s;
      const sloupky = [0, L - s].flatMap(x => [0, D - s].map(z => {
        const vl = x < 1, vz = z < 1;
        return { pos: [x, 0, z], size: [s, yS, s], odebrat: [
          { pos: [vl ? s - hd : x, 0, vz ? oG : D - oG - gw], size: [hd, yS, gw] },   // k přední / zadní stěně
          { pos: [vl ? oG : L - oG - gw, 0, vz ? s - hd : z], size: [gw, yS, hd] },   // k boční stěně
        ] };
      }));
      dil('Sloupek', mS, yS, s, 4, sloupky, { poznamka: `2 drážky ${cs(gw)} × ${hd} mm po celé délce na obou vnitřních stranách, ${oG} mm od vnějšího líce; 2 otvory pro vruty se zahloubením pro zátku` });

      // --- Příčky ---
      const pricky = (y, dlouhe) => dlouhe
        ? [{ pos: [s, y, 0], size: [sL, lh, lt] }, { pos: [s, y, D - lt], size: [sL, lh, lt] }]
        : [{ pos: [0, y, s], size: [lt, lh, sD] }, { pos: [L - lt, y, s], size: [lt, lh, sD] }];
      const a = b => (b.size[0] > b.size[2] ? 0 : 2);
      const drHorni = b => [vPricce(b, b.pos[a(b)], b.size[a(b)], oG, gw, yH0, hd)];
      const drDolni = b => [vPricce(b, b.pos[a(b)], b.size[a(b)], oG, gw, yL1 - hd, hd),
        vPricce(b, b.pos[a(b)], b.size[a(b)], lt - hd, hd, yL0 + dr0, gd)];
      const pozn = (co, h) => `${co}; čela na tupo do sloupku, klížit + 1 vrut ${VRUT} zvenku skrz sloupek (do čela ${h} mm od spodní plochy, ${cs(t)} mm od vnějšího líce)`;
      const hX = pricky(yH0, true), hZ = pricky(yH0, false), dX = pricky(yL0, true), dZ = pricky(yL0, false);
      [...hX, ...hZ].forEach(b => { b.odebrat = drHorni(b); });
      [...dX, ...dZ].forEach(b => { b.odebrat = drDolni(b); });
      dil('Horní příčka – přední a zadní', mP, sL, lh, 2, hX, { poznamka: pozn('drážka pro stěnu zespodu po celé délce; zadní nese pevnou část sedáku', vH.x) });
      dil('Horní příčka – boční', mP, sD, lh, 2, hZ, { poznamka: pozn('drážka pro stěnu zespodu po celé délce', vH.z) });
      dil('Dolní příčka – přední a zadní', mP, sL, lh, 2, dX, { poznamka: pozn('drážka pro stěnu shora a pro dno z vnitřního líce, obě po celé délce', vD.x) });
      dil('Dolní příčka – boční', mP, sD, lh, 2, dZ, { poznamka: pozn('drážka pro stěnu shora a pro dno z vnitřního líce, obě po celé délce', vD.z) });

      // --- Stěny: v drážkách sloupků (svisle) a příček (vodorovně), vlepené ---
      const wF = sL + 2 * (hd - v), wB = sD + 2 * (hd - v), hW = hSvetla + 2 * (hd - v), yW = yL1 - hd + v, zW = oG + v;
      dil('Stěna přední a zadní', mW, wF, hW, 2, [
        { pos: [s - hd + v, yW, zW], size: [wF, hW, Tw] }, { pos: [s - hd + v, yW, D - zW - Tw], size: [wF, hW, Tw] }],
        { poznamka: `v drážkách po celém obvodu, vlepit – zavětruje rám` });
      dil('Stěna boční', mW, wB, hW, 2, [
        { pos: [zW, yW, s - hd + v], size: [Tw, hW, wB] }, { pos: [L - zW - Tw, yW, s - hd + v], size: [Tw, hW, wB] }],
        { poznamka: `v drážkách po celém obvodu, vlepit – zavětruje rám` });

      // --- Dno: v drážkách všech čtyř dolních příček, rohy vyříznuté kolem sloupků ---
      const d0 = lt - hd + v, dL = L - 2 * d0, dD = D - 2 * d0, roh = s - d0;
      dil('Dno', mD, dL, dD, 1, [{ pos: [d0, yDno, d0], size: [dL, Td, dD],
        odebrat: roh > 0 ? [[d0, d0], [L - d0 - roh, d0], [d0, D - d0 - roh], [L - d0 - roh, D - d0 - roh]].map(([x, z]) => ({ pos: [x, yDno, z], size: [roh, Td, roh] })) : [] }],
        { poznamka: `v drážkách dolních příček, vlepit${roh > 0 ? `; rohy vyříznout ${cs(roh)} × ${cs(roh)} mm kolem sloupků` : ''}` });

      // --- Sedák ---
      const { vD: sedD, pred, zad, uhel } = T.truhla.viko(dil, varovani, p, mT, L, D, yS, 0, { Tc: lt });
      const sedS = D + p.presahPredni + (p.presahZadni || 0);
      const vrutP = Math.max(10, Math.min(16, Ts - 4));
      dily[dily.length - 2].nazev = 'Sedák – zadní pevná část';
      dily[dily.length - 1].nazev = 'Sedák – přední sklopná část';
      dily[dily.length - 2].poznamka = `masiv, vlákno po délce; leží na zadní a bočních horních příčkách, přišroubovat zespodu skrz příčky šikmo (předvrtat), nelepit – masiv pracuje`;
      dily[dily.length - 1].poznamka = `masiv, vlákno po délce; klavírový pant ${zaokr(sedD)} mm na spáru 2 mm (vruty 3 × ${vrutP}), nůžkový výklopník na ${uhel}°`;
      if (mT.typ === 'deska' && mT.formatS && Math.max(zad, pred) > mT.formatS - 2 * (mT.orez || 0))
        varovani.push(`Sedák je hlubší než deska ${mT.nazev} – slep ho ze dvou dílů na pero a drážku.`);
      if (zad < lt + 20) varuj('vikoPevna', `Pevná část sedáku (${zaokr(zad)} mm) sotva přesahuje zadní příčku (${lt} mm) – dej ji aspoň ${lt + 20} mm.`);

      // ================= Výkresy =================
      // Každý trámek: hlavní pohled = plocha, ve které je drážka (dole na výkrese vnější líc), k tomu průřez.
      const vykresy = [];
      const frezovani = [
        'Na každém trámku si tužkou označ vnější líc (u sloupku obě vnější strany, které jsou vidět zvenku) – od nich se měří všechny drážky, nic se pak nesplete.',
        `Drážky frézuj horní frézkou s paralelním dorazem opřeným o vnější líc (nebo na stolní kotoučovce na několik průchodů): šířka ${cs(gw)} mm, hloubka ${hd} mm, ${oG} mm od vnějšího líce, po celé délce trámku z konce do konce.`,
        `Šířku nejdřív vyzkoušej na odřezku s kusem desky – deska ${Tw} mm má jít do drážky ztuha rukou (vůle ${v} mm na stranu je pro lepidlo).`,
        'Trámky nařež na délku až po frézování – drážka je průběžná, takže je jedno, ze které strany se řeže.',
      ];
      const kotyDr = [0, oG, oG + gw, s];

      // Sloupek
      const otvorySloupku = osa => [{ x: yL0 + vD[osa], y: t, d: 10 }, { x: yH0 + vH[osa], y: t, d: 10 }];
      const stranaSloupku = (osa, nazev) => ({
        nazev, W: yS, H: s, otvory: otvorySloupku(osa),
        kotyX: [0, yL0 + vD[osa], yH0 + vH[osa], yS], kotyY: [0, t, s],
      });
      vykresy.push({
        nazev: 'Sloupek', ks: 4, W: yS, H: s, barva: mS.barva, odpad: [], dlaby: [], vyrezu: 0, dlabu: 0, pocetDrazek: 2,
        drazky: [{ x: 0, y: oG, w: yS, h: gw, co: 'stěnu' }],
        detail: { w: Math.min(yS, 160), h: s }, detailPopis: `Detail spodního konce – drážka ${oG} mm od hrany s vnější stranou`,
        kotyX: [0, yS], kotyY: kotyDr,
        pohledy: [
          { nazev: `Průřez (pohled na konec): vlevo a dole vnější strany, vpravo a nahoře vnitřní strany – na každé jedna drážka ${cs(gw)} × ${hd} mm, ${oG} mm od vnější strany`,
            W: s, H: s, drazky: [{ x: s - hd, y: oG, w: hd, h: gw }, { x: oG, y: s - hd, w: gw, h: hd }],
            kotyX: [0, oG, oG + gw, s - hd, s], kotyY: [0, oG, oG + gw, s - hd, s] },
          stranaSloupku('x', `Vnější strana viditelná z boku lavice: otvory pro vruty do přední a zadní příčky – zahloubit Ø10 × 10 mm pro zátku, dál předvrtat Ø5 skrz; ${cs(t)} mm od hrany s přední/zadní vnější stranou`),
          stranaSloupku('z', `Vnější strana viditelná zepředu/zezadu: otvory pro vruty do bočních příček – stejně, ${cs(t)} mm od hrany s boční vnější stranou`),
        ],
        postup: frezovani,
        popis: [
          `Délka ${cs(yS)} mm (od podlahy po spodní plochu sedáku), oba konce kolmo. Hlavní pohled = jedna vnitřní strana, dole hrana s vnější stranou.`,
          `Dvě drážky ${cs(gw)} × ${hd} mm po celé délce, na obou vnitřních stranách (těch, kam přijdou příčky a stěny), každá ${oG} mm od protější vnější strany. Všechny 4 sloupky jsou stejné.`,
          `Příčky dosedají na tupo: dolní ${cs(yL0)}–${cs(yL1)} mm, horní ${cs(yH0)}–${cs(yS)} mm od spodního konce.${yL0 > 0 ? ` Pod dolní příčkou (${cs(yL0)} mm u podlahy) zůstane drážka zevnitř vidět – můžeš do ní vlepit odřezek desky.` : ''}`,
          `Vruty ${VRUT}: z boční vnější strany ve výšce ${cs(yL0 + vD.x)} a ${cs(yH0 + vH.x)} mm (do přední/zadní příčky), z přední/zadní vnější strany ve výšce ${cs(yL0 + vD.z)} a ${cs(yH0 + vH.z)} mm (do boční příčky) – výšky jsou schválně jiné, aby se vruty ve sloupku nesrazily.`,
        ],
      });

      // Příčky
      for (const [dole, nazev, sv, osa] of [[false, 'přední a zadní', sL, 'x'], [false, 'boční', sD, 'z'], [true, 'přední a zadní', sL, 'x'], [true, 'boční', sD, 'z']]) {
        const hv = (dole ? vD : vH)[osa];
        const prurez = dole
          ? [{ x: oG, y: lh - hd, w: gw, h: hd }, { x: lt - hd, y: dr0, w: hd, h: gd }]
          : [{ x: oG, y: 0, w: gw, h: hd }];
        const pohledy = [{
          nazev: `Průřez = čelo (oba konce stejně): vlevo vnější líc, dole spodní plocha; kroužek = otvor Ø3 pro vrut ze sloupku, hloubka 50 mm`,
          W: lt, H: lh, drazky: prurez, otvory: [{ x: t, y: hv, d: 5 }],
          kotyX: [0, oG, t, oG + gw, ...(dole ? [lt - hd] : []), lt],
          kotyY: dole ? [0, hv, dr0, dr1, lh - hd, lh] : [0, hd, hv, lh],
        }];
        if (dole) pohledy.push({ nazev: `Vnitřní líc, levý konec (dál stejně po celé délce): drážka pro dno ${cs(gd)} × ${hd} mm, ${cs(dr0)}–${cs(dr1)} mm od spodní plochy`,
          W: Math.min(sv, 4 * lh), H: lh, drazky: [{ x: 0, y: dr0, w: sv, h: gd, co: 'dno' }], kotyX: [0], kotyY: [0, dr0, dr1, lh] });
        vykresy.push({
          nazev: `${dole ? 'Dolní' : 'Horní'} příčka – ${nazev}`, ks: 2, W: sv, H: lt, barva: mP.barva, odpad: [], dlaby: [], vyrezu: 0, dlabu: 0, pocetDrazek: dole ? 2 : 1,
          drazky: [{ x: 0, y: oG, w: sv, h: gw, co: 'stěnu' }],
          detail: { w: Math.min(sv, 160), h: lt }, detailPopis: `Detail levého konce – pohled ${dole ? 'shora' : 'zespodu'}, dole vnější líc`,
          kotyX: [0, sv], kotyY: [0, oG, oG + gw, lt],
          pohledy,
          popis: [
            `Délka ${cs(sv)} mm = světlost mezi sloupky, oba konce kolmo. Hlavní pohled ${dole ? 'shora' : 'zespodu'} na plochu s drážkou, dole vnější líc.`,
            `Drážka pro stěnu ${dole ? 'na horní ploše' : 'na spodní ploše'}: ${cs(gw)} mm široká, ${hd} mm hluboká, ${oG} mm od vnějšího líce, po celé délce.`,
            ...(dole ? [`Drážka pro dno na vnitřním líci: ${cs(gd)} mm široká, ${hd} mm hluboká, ${cs(dr0)}–${cs(dr1)} mm od spodní plochy, po celé délce – leží ${MEZERA} mm pod drážkou pro stěnu, nepotkají se.`] : []),
            `Spoj se sloupkem: čelo na tupo, klížit, 1 vrut ${VRUT} zvenku skrz sloupek. Do čela předvrtat Ø3 ${cs(t)} mm od vnějšího líce a ${hv} mm od spodní plochy (mimo drážky).`,
          ],
        });
      }

      // Dno + postup sestavení
      vykresy.push({
        nazev: 'Dno (pohled shora)', ks: 1, W: dL, H: dD, barva: mD.barva, vyrezu: roh > 0 ? 4 : 0, dlabu: 0, dlaby: [], drazky: [],
        odpad: roh > 0 ? [{ x: 0, y: 0, w: roh, h: roh }, { x: dL - roh, y: 0, w: roh, h: roh }, { x: 0, y: dD - roh, w: roh, h: roh }, { x: dL - roh, y: dD - roh, w: roh, h: roh }] : [],
        detail: { w: Math.min(dL, 4 * Math.max(roh, 10) + 40), h: Math.min(dD, 4 * Math.max(roh, 10) + 40) }, kotyX: [0, roh, dL - roh, dL], kotyY: [0, roh, dD - roh, dD],
        postup: [
          'Nejdřív všechno na sucho: slož celou lavici bez lepidla, ověř, že desky jdou do drážek a čela dosednou. Pak rozeber.',
          `Bok: 2 sloupky, horní a dolní boční příčku a boční stěnu (lepidlo do drážek na stěny drážky, ne na dno). Čela klížit a stáhnout vruty ${VRUT}. Úhlopříčky stejné. Stejně druhý bok.`,
          'Jeden bok polož na stůl vnitřkem nahoru. Do jeho sloupků zasuň zadní horní a dolní příčku se zadní stěnou, přední dolní příčku a dno (dno jde do drážek všech čtyř dolních příček – zasouvá se teď, později už ne), pak přední stěnu a přední horní příčku.',
          'Nasaď druhý bok shora, stáhni svěrkami, zašroubuj zbylé vruty. Zkontroluj úhlopříčky a rovinu – po zaschnutí lepidla už rám neopravíš. Lepidlo s delší otevřenou dobou (D3, PUR) ti dá čas.',
          'Do otvorů vlep zátky a zařízni je. Nakonec přišroubuj pevnou část sedáku zespodu skrz příčky a připoj sklopnou část pantem.',
        ],
        popis: [`Deska ${cs(dL)} × ${cs(dD)} mm – sahá ${cs(hd - v)} mm do drážek všech čtyř dolních příček.${roh > 0 ? ` Sloupky přečnívají dovnitř, proto rohy vyříznout ${cs(roh)} × ${cs(roh)} mm.` : ''}`,
          `Stěny přední a zadní ${cs(wF)} × ${cs(hW)} mm, boční ${cs(wB)} × ${cs(hW)} mm – obdélníky bez výřezů, po obvodu ${cs(hd - v)} mm v drážkách.`],
      });

      const kde = [
        [/^Sloupek/, 'čtyři rohy lavice, od podlahy po spodní plochu sedáku – všechny stejné'],
        [/^Horní příčka – přední/, 'nahoře pod sedákem, vpředu a vzadu mezi sloupky – drážkou dolů'],
        [/^Horní příčka – boční/, 'nahoře pod sedákem, na levém a pravém boku – drážkou dolů'],
        [/^Dolní příčka – přední/, `dole ${p.nozky} mm nad podlahou, vpředu a vzadu – drážka pro stěnu nahoru, pro dno dovnitř`],
        [/^Dolní příčka – boční/, `dole ${p.nozky} mm nad podlahou, na bocích – drážka pro stěnu nahoru, pro dno dovnitř`],
        [/^Dno/, 'uvnitř dole, v drážkách dolních příček'],
      ];
      vykresy.forEach(vk => { const k = kde.find(([re]) => re.test(vk.nazev)); if (k) vk.kde = k[1]; });

      const objem = (L - 2 * lt) * (D - 2 * lt) * (yS - yDno - Td) / 1e6;
      const souhrn = `${zaokr(sedD)} × ${zaokr(sedS)} × ${zaokr(H)} mm (D × H × V) · hranoly ${s} × ${s} mm na tupo, 1 vrut ${VRUT} na spoj · bez čepů a lubů, stěny a dno ${Tw} mm vlepené do drážek ${cs(gw)} × ${hd} mm po celé délce trámků · úložný prostor ≈ ${Math.round(objem)} l · kování: klavírový pant ${zaokr(sedD)} mm, nůžkový výklopník`;
      return { dily, varovani, souhrn, vykresy };
    },
  };
})(window.Truhla);
