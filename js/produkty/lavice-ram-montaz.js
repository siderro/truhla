window.Truhla = window.Truhla || {};

// Rámová lavice pro montáž na místě: rám (4 sloupky + 8 příček + 4 luby z prken na stojato pod horními příčkami,
// vnějším lícem v rovině s rámem) se slepí celý v dílně a na místo se přenese prázdný. Lub s příčkou tvoří tuhý
// T-profil: nese sedák i u dlouhé lavice a drží prázdný rám v pravém úhlu při přenášení. Stěny z desek se pak přišroubují zevnitř na vnitřní líc příček (horní a dolní), dno se spustí shora
// na dvě lišty přišroubované skrz stěnu do dolních příček, nakonec sedák. Rám nemá žádné drážky ani polodrážky –
// přišroubované desky zároveň zavětrují (tuhá výplň místo šikmých vzpěr), takže se nic neoslabuje.
// Stěny jsou zapuštěné o tloušťku příčky za vnější líc rámu, všechny hrany desek schované za rámem.
// Souřadnice v mm: x = délka (zleva), y = výška (od podlahy), z = hloubka (0 = záda, roste dopředu).
(function (T) {
  'use strict';
  const { zaokr, SMRK, OSB18, OSB12, sadaDreva } = T.truhla;
  const PREKLIZKA18 = 'demos-161042', PREKLIZKA12 = 'demos-161040';
  const KVH60 = 'demos-262545', LAT30x50 = 'demos-262646', PRKNO18 = 'demos-276396';   // prkno hoblované 18 × 120
  const RAMENO = 10;                               // osazení čepu příčky nahoře a dole
  const POD_SEDAK = 2;                             // horní hrana stěny pod spodní plochou sedáku
  const KOL = 8;                                   // kolík Ø8 × 35
  const ROZTEC = 300;                              // největší rozteč vrutů
  const VRUTY = [30, 35, 40, 45, 50, 60, 70, 80, 90, 100, 120];
  const vrutu = n => `${n} ${n === 1 ? 'vrut' : n >= 2 && n <= 4 ? 'vruty' : 'vrutů'}`;
  const vrut = (min, max) => VRUTY.find(d => d >= min && d <= max) || VRUTY.filter(d => d <= max).pop() || VRUTY[0];
  // rovnoměrně rozmístěné vruty po délce E (od kraje aspoň `okraj`), vrací souřadnice od začátku
  function rozmistiVruty(E, okraj = 40) {
    const n = Math.max(2, Math.ceil((E - 2 * okraj) / ROZTEC) + 1);
    return Array.from({ length: n }, (_, i) => Math.round(okraj + (E - 2 * okraj) * i / (n - 1)));
  }

  T.produkty['lavice-ram-montaz'] = {
    id: 'lavice-ram-montaz',
    nazev: 'Rámová lavice – montáž na místě',
    podtitul: 'rám s luby slepený v dílně a přenesený prázdný, stěny přišroubované zevnitř, dno na lištách',
    narocnost: 1,
    kategorie: 'lavice',
    predvolby: [
      { skupina: 'Výplně', moznosti: [
        { nazev: 'Překližka', popis: 'stěny a dno z vodovzdorné obalové překližky – drží tvar, vruty v ní dobře drží', params: { matStena: PREKLIZKA12, matDno: PREKLIZKA18 } },
        { nazev: 'OSB', popis: 'stěny a dno z OSB – nejlevnější; vruty předvrtat, hrany jsou schované za rámem', params: { matStena: OSB12, matDno: OSB18 } },
      ] },
      Object.assign(sadaDreva(['matSedak']), { skupina: 'Sedák' }),
    ],
    parametry: [
      { skupina: 'Rozměry', klic: 'delka', nazev: 'Délka', napoveda: 'vnější rozměr rámu', typ: 'cislo', min: 500, max: 2500, krok: 10, vychozi: 1340 },
      { klic: 'hloubka', nazev: 'Hloubka', napoveda: 'vnější rozměr rámu', typ: 'cislo', min: 300, max: 700, krok: 10, vychozi: 400 },
      { klic: 'vyska', nazev: 'Výška sezení', napoveda: 'včetně sedáku', typ: 'cislo', min: 300, max: 700, krok: 5, vychozi: 480 },
      { skupina: 'Spoje', sekce: 'provedeni', klic: 'spoj', nazev: 'Spoj příčky se sloupkem', typ: 'volba', vychozi: 'koliky',
        moznosti: [['koliky', 'Kolíky Ø8 (neviditelné, klížené)'], ['cep', 'Čep a dlab (nejpevnější)'], ['vruty', 'Vruty zvenku skrz sloupek, zátky']] },
      { pokrocile: true, klic: 'nozky', nazev: 'Dolní příčka nad podlahou', skupina: 'Rám', typ: 'cislo', min: 0, max: 200, krok: 5, vychozi: 50 },
      { pokrocile: true, klic: 'lubVyska', nazev: 'Výška lubu', napoveda: 'prkno pod horní příčkou', typ: 'cislo', min: 60, max: 200, krok: 5, vychozi: 120 },
      { pokrocile: true, klic: 'cepDelka', nazev: 'Délka čepu příčky', typ: 'cislo', min: 15, max: 50, krok: 1, vychozi: 30, kdyz: p => p.spoj === 'cep' },
      { pokrocile: true, klic: 'vule', nazev: 'Vůle stěn a dna', napoveda: 'na každou stranu', typ: 'cislo', min: 0, max: 3, krok: 0.5, vychozi: 1 },

      { skupina: 'Materiál', pokrocile: true, klic: 'matSloupek', nazev: 'Sloupky', typ: 'material', vychozi: KVH60 },
      { pokrocile: true, klic: 'matPricka', nazev: 'Příčky rámu', napoveda: 'horní a dolní', typ: 'material', vychozi: KVH60 },
      { pokrocile: true, klic: 'matLub', nazev: 'Luby', napoveda: 'prkna na stojato', typ: 'material', vychozi: PRKNO18 },
      { pokrocile: true, klic: 'matStena', nazev: 'Stěny', napoveda: 'přišroubované zevnitř', typ: 'material', vychozi: PREKLIZKA12 },
      { pokrocile: true, klic: 'matDno', nazev: 'Dno', typ: 'material', vychozi: PREKLIZKA18 },
      { pokrocile: true, klic: 'matLista', nazev: 'Lišty pod dno', napoveda: 'na plocho', typ: 'material', vychozi: LAT30x50 },
      { pokrocile: true, klic: 'matSedak', nazev: 'Sedák', napoveda: 'masiv', typ: 'material', vychozi: SMRK },

      { skupina: 'Sedák', pokrocile: true, klic: 'vikoPevna', nazev: 'Pevný pás sedáku u zad', napoveda: 'nese pant', typ: 'cislo', min: 60, max: 400, krok: 5, vychozi: 120 },
      { pokrocile: true, klic: 'presahPredni', nazev: 'Přesah vpředu', typ: 'cislo', min: 0, max: 60, krok: 1, vychozi: 50 },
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
      const mD = mat(p.matDno, 'dno'), mLi = mat(p.matLista, 'lišty'), mT = mat(p.matSedak, 'sedák'), mLub = mat(p.matLub, 'luby');
      const cs = x => zaokr(x).toLocaleString('cs-CZ');

      const dily = [];
      const dil = (nazev, m, delka, sirka, pocet, boxy, extra) => dily.push(Object.assign({
        nazev, material: m.id, delka: zaokr(delka), sirka: zaokr(sirka), tloustka: m.tloustka, pocet, boxy,
      }, extra || {}));

      const L = p.delka, D = p.hloubka, H = p.vyska;
      const s = Math.min(mS.tloustka, sir(mS));      // sloupek čtvercový (bere se menší strana)
      const lt = mP.tloustka, lh = sir(mP);          // příčka: tloušťka ve stěně, výška
      const Tw = mW.tloustka, Td = mD.tloustka, Ts = mT.tloustka;
      const hLi = mLi.tloustka, bLi = sir(mLi);      // lišta na plocho: výška, šířka (ložná plocha)
      const bt = mLub.tloustka, bw = Math.min(p.lubVyska, sir(mLub));   // lub na stojato: tloušťka, výška
      if (p.lubVyska > sir(mLub)) varuj(['lubVyska', 'matLub'], `Prkno ${mLub.nazev} je široké jen ${sir(mLub)} mm – lub počítán s touto výškou.`);
      const v = p.vule;
      const cep = p.spoj === 'cep' ? p.cepDelka : 0, koliky = p.spoj === 'koliky';

      const rozmitnout = Math.max(mS.tloustka, sir(mS)) !== s ? `; rozmítnout z ${mS.tloustka} × ${sir(mS)} na ${s} × ${s} mm` : '';
      if (lt > s) varuj(['matSloupek', 'matPricka'], `Příčka (${lt} mm) je tlustší než sloupek (${s} mm) – příčky by se v rozích potkaly a přečnívaly dovnitř; zvol sloupek aspoň tak silný jako příčku.`);

      // --- Výšky ---
      const yS = H - Ts;                              // vršek sloupků a horních příček = spodní plocha sedáku
      const yL0 = p.nozky, yL1 = yL0 + lh;            // dolní příčka
      const yH0 = yS - lh;                            // horní příčka
      const hSvetla = yH0 - yL1;
      if (hSvetla < bw + 40) varuj(['vyska', 'nozky', 'lubVyska'], `Mezi dolní příčkou a lubem zbývá jen ${zaokr(hSvetla - bw)} mm – zvyš výšku sedáku, zmenši nožky nebo sniž lub.`);
      if (bt > lt) varuj('matLub', `Lub (${bt} mm) je tlustší než příčka (${lt} mm) – stěna by na něj narazila; zvol tenčí prkno.`);
      const yDno = yL1 - Td;                          // dno lícuje s horní plochou dolních příček
      const yLi = yDno - hLi;                         // spodní plocha lišty
      if (yLi < yL0 + 8) varuj(['matLista', 'matDno', 'matPricka'], `Lišta pod dnem (${hLi} mm) by sahala ${cs(yL0 + 8 - yLi)} mm pod dolní příčku – vruty by ji minuly; zvol nižší lištu, tenčí dno nebo vyšší příčku.`);

      // --- Sloupky ---
      const sx = [0, L - s], sz = [0, D - s];
      const spojSloupek = koliky ? 'otvory pro kolíky ze dvou stran' : cep ? 'dlaby pro čepy příček ze dvou stran' : 'předvrtat zvenku pro vruty do příček, zahloubit pro zátky';
      dil('Sloupek', mS, yS, s, 4, sx.flatMap(x => sz.map(z => ({ pos: [x, 0, z], size: [s, yS, s] }))),
        { poznamka: `${spojSloupek}; bez drážek${rozmitnout}` });

      // --- Příčky: v líci se sloupky zvenku, horní i dolní stejné ---
      const sL = L - 2 * s, sD = D - 2 * s;           // světlost mezi sloupky
      const spojPricka = koliky ? 'na obou čelech 2 kolíky Ø8, klížit' : cep ? `čepy ${cep} mm na obou koncích` : 'čela klížit, 2 vruty zvenku skrz sloupek';
      dil('Příčka – přední a zadní', mP, sL + 2 * cep, lh, 4, [yH0, yL0].flatMap(y => [
        { pos: [s, y, 0], size: [sL, lh, lt] }, { pos: [s, y, D - lt], size: [sL, lh, lt] }]),
        { poznamka: `${spojPricka}; horní nesou sedák a mají zespodu lub, dolní nesou dno (přes lištu)` });
      dil('Příčka – boční', mP, sD + 2 * cep, lh, 4, [yH0, yL0].flatMap(y => [
        { pos: [0, y, s], size: [lt, lh, sD] }, { pos: [L - lt, y, s], size: [lt, lh, sD] }]),
        { poznamka: `${spojPricka}; horní mají zespodu lub` });

      // --- Luby: prkna na stojato pod horními příčkami, vnější líc v rovině s rámem, slepené s rámem v dílně ---
      const yLub = yH0 - bw;
      const vrutLub = vrut(lt + 30, lt + bw - 10);
      const poznLub = `na stojato pod horní příčkou, vnější líc v rovině se sloupky a příčkou; k příčce nalepit a přišroubovat shora skrz příčku vruty 4 × ${vrutLub} á 150 mm (předvrtat, hlavy zakryje sedák); konce na sraz do sloupků + 2 vruty šikmo; lepí se v dílně s rámem`;
      dil('Lub – přední a zadní', mLub, sL, bw, 2, [{ pos: [s, yLub, 0], size: [sL, bw, bt] }, { pos: [s, yLub, D - bt], size: [sL, bw, bt] }], { poznamka: poznLub });
      dil('Lub – boční', mLub, sD, bw, 2, [{ pos: [0, yLub, s], size: [bt, bw, sD] }, { pos: [L - bt, yLub, s], size: [bt, bw, sD] }], { poznamka: poznLub });

      // --- Stěny: na vnitřním líci příček, od spodní hrany dolní příčky těsně pod sedák ---
      const hW = yS - POD_SEDAK - yL0;
      const xF = Math.max(s, lt);                     // přední/zadní stěna: od sloupku (nebo od boční příčky, je-li tlustší)
      const zB = Math.max(s, lt + Tw);                // boční stěna: mezi přední a zadní stěnou (nebo mezi sloupky)
      const wF = L - 2 * xF - 2 * v, wB = D - 2 * zB - 2 * v;
      const vrutStena = vrut(Tw + 25, Tw + lt - 6);  // do příčky, nesmí vyjít ven
      const vrutLista = vrut(hLi + Tw + 25, hLi + Tw + lt - 6);
      if (vrutStena < Tw + 20) varuj(['matPricka', 'matStena'], `Příčka ${lt} mm je na vruty skrz stěnu ${Tw} mm tenká – vrut ${vrutStena} mm drží jen ${vrutStena - Tw} mm.`);
      const vrF = rozmistiVruty(wF), vrB = rozmistiVruty(wB);
      const yHorni = yH0 + lh / 2 - yL0, yDolni = lh / 2;              // řady vrutů (od spodní hrany stěny)
      const yLista = yLi + hLi / 2 - yL0;                               // řada vrutů lišty
      dil('Stěna přední a zadní', mW, wF, hW, 2, [
        { pos: [xF + v, yL0, lt], size: [wF, hW, Tw] }, { pos: [xF + v, yL0, D - lt - Tw], size: [wF, hW, Tw] }],
        { poznamka: `zevnitř na líc příček, nahoře ${vrutu(vrF.length)} 4 × ${vrutStena} do horní příčky, dole drží vruty lišty; vnější hrany na sraz do sloupků (vůle ${v} mm)` });
      dil('Stěna boční', mW, wB, hW, 2, [
        { pos: [lt, yL0, zB + v], size: [Tw, hW, wB] }, { pos: [L - lt - Tw, yL0, zB + v], size: [Tw, hW, wB] }],
        { poznamka: `zevnitř na líc příček, mezi přední a zadní stěnu; ${vrutu(vrB.length)} 4 × ${vrutStena} nahoře i dole` });

      // --- Lišty pod dno: na plocho, skrz přední a zadní stěnu do dolních příček ---
      const xLi = Math.max(s, lt + Tw) + v, wLi = L - 2 * xLi;
      const vrLi = rozmistiVruty(wLi);
      dil('Lišta pod dno', mLi, wLi, bLi, 2, [
        { pos: [xLi, yLi, lt + Tw], size: [wLi, hLi, bLi] }, { pos: [xLi, yLi, D - lt - Tw - bLi], size: [wLi, hLi, bLi] }],
        { poznamka: `na plocho k přední a zadní stěně, horní plocha ${cs(yDno)} mm nad podlahou; ${vrutu(vrLi.length)} 5 × ${vrutLista} skrz stěnu do dolní příčky (předvrtat)` });

      // --- Dno: mezi stěnami, spustí se shora na lišty; rohy vyříznout, jen když sloupek přečnívá za stěny ---
      const dX = lt + Tw + v, dL = L - 2 * dX, dD = D - 2 * dX;
      const roh = Math.max(0, s - lt - Tw + v);
      if (dD <= 2 * bLi + 20) varuj('matLista', `Dno je úzké (${cs(dD)} mm) – lišty ${bLi} mm zabírají skoro celou šířku; zvol užší lištu.`);
      const dnoBoxy = [{ pos: [dX, yDno, dX], size: [dL, Td, dD],
        odebrat: roh ? [[dX, dX], [L - dX - roh, dX], [dX, D - dX - roh], [L - dX - roh, D - dX - roh]].map(([x, z]) => ({ pos: [x, yDno, z], size: [roh, Td, roh] })) : [] }];
      dil('Dno', mD, dL, dD, 1, dnoBoxy,
        { poznamka: `volně na lištách, nelepit, lícuje s horní plochou dolních příček${roh ? `; rohy vyříznout ${cs(roh)} × ${cs(roh)} mm kolem sloupků` : ''}` });

      // --- Sedák: zadní pevná část na příčkách + přední sklopná, klavírový pant ---
      const { vD: sedD, pred, zad, uhel } = T.truhla.viko(dil, varovani, p, mT, L, D, yS, 0, { Tc: lt + Tw });
      const sedS = D + p.presahPredni + (p.presahZadni || 0);
      const vrutP = Math.max(10, Math.min(16, Ts - 4));
      dily[dily.length - 2].nazev = 'Sedák – zadní pevná část';
      dily[dily.length - 1].nazev = 'Sedák – přední sklopná část';
      dily[dily.length - 2].poznamka = `masiv, vlákno po délce; leží na zadní a bočních horních příčkách${p.presahZadni ? `, vzadu přesahuje ${p.presahZadni} mm` : ''}, přišroubovat zespodu skrz příčky (vruty šikmo, předvrtat) ještě v dílně, dokud je rám prázdný a k příčkám je přístup zevnitř; nelepit – masiv pracuje`;
      dily[dily.length - 1].poznamka = `masiv, vlákno po délce; klavírový pant ${zaokr(sedD)} mm po celé délce na spáru 2 mm (vruty 3 × ${vrutP} do obou dílů), nůžkový výklopník na ${uhel}°`;
      if (mT.typ === 'deska' && mT.formatS && Math.max(zad, pred) > mT.formatS - 2 * (mT.orez || 0))
        varovani.push(`Sedák je hlubší než deska ${mT.nazev} – slep ho ze dvou dílů na pero a drážku.`);
      if (zad < lt + Tw + 20) varuj('vikoPevna', `Pevná část sedáku (${zaokr(zad)} mm) sotva přesahuje zadní příčku se stěnou (${lt + Tw} mm) – dej ji aspoň ${lt + Tw + 20} mm, ať se pant má kam přišroubovat.`);

      // ================= Výkresy =================
      const vykresy = [];
      const otv = (xs, y, d) => xs.map(x => ({ x, y, d }));
      const zK = lt / 2;                              // kolíky uprostřed tloušťky příčky
      const kLo = 4 + KOL, kHi = lh - 4 - KOL, kKrok = (kHi - kLo) / 3;
      const hK = { x: [kLo, kLo + 2 * kKrok], z: [kLo + kKrok, kHi] };   // výšky od spodní plochy příčky, vystřídané
      if (koliky && kKrok < KOL) varuj(['matPricka', 'spoj'], `Příčka ${lh} mm je na dva kolíky nízká – zvol vyšší příčku nebo spoj vruty.`);
      // 3D spoje (rozložený pohled): čepy a dlaby nebo kolíky a otvory
      const tcC = Math.max(8, 2 * Math.round(lt / 6));
      T.truhla.spojeRamu(dily[0].boxy, dily[1].boxy.concat(dily[2].boxy),
        { cep, hl: cep + 2, tc: tcC, oC: Math.round((lt - tcC) / 2), rameno: RAMENO, kolik: koliky && { d: KOL, zK, hK } });

      // --- Rám: příčky ---
      const popisPricka = sv => `Délka ${cs(sv + 2 * cep)} mm${cep ? ` = světlost ${cs(sv)} mm + 2 čepy ${cep} mm` : ' = světlost mezi sloupky, oba konce kolmo'}. Horní a dolní příčka jsou stejné, bez drážek. Pohled na vnitřní líc.`;
      if (cep) {
        const tc = tcC, oC = Math.round((lt - tc) / 2), hl = cep + 2;
        const prekryv = Math.max(0, oC + tc - (s - hl));
        const ramena = W => [{ x: 0, y: 0, w: cep, h: RAMENO }, { x: 0, y: lh - RAMENO, w: cep, h: RAMENO },
          { x: W - cep, y: 0, w: cep, h: RAMENO }, { x: W - cep, y: lh - RAMENO, w: cep, h: RAMENO }];
        const popisCep = `Čep ${cep} mm dlouhý, ${tc} mm tlustý (uprostřed tloušťky, ${cs(oC)} mm od líce) a ${cs(lh - 2 * RAMENO)} mm vysoký, osazení ${RAMENO} mm nahoře a dole. `
          + (prekryv > 0 ? `Konec čepu seříznout na pokos 45° – v sloupku by se o ${cs(prekryv)} mm potkal s čepem z druhé strany.` : 'Čepy z obou stran se v sloupku nepotkají.');
        const rezCepu = prekryv > 0 ? [{ nazev: 'Nastavení řezu', sloupce: ['Řez', 'Pila – pokos', 'Pila – úkos listu', 'Rýsování bez úhloměru (posun rysky)'],
          radky: [['Konec čepu (vnitřní roh)', '45°', '0°', `na čele čepu odměř ${cs(Math.min(tc, prekryv + 2))} mm z obou stran rohu`]] }] : [];
        for (const [nazev, sv] of [['přední a zadní', sL], ['boční', sD]]) {
          const W = sv + 2 * cep;
          vykresy.push({
            nazev: `Příčka – ${nazev}`, ks: 4, W, H: lh, barva: mP.barva, odpad: ramena(W), dlaby: [], vyrezu: 4, dlabu: 0, sikmych: prekryv > 0 ? 2 : 0,
            detail: { w: Math.min(W, cep * 4), h: lh }, kotyX: [0, cep, W - cep, W], kotyY: [0, RAMENO, lh - RAMENO, lh],
            popis: [popisPricka(sv), popisCep], tabulky: rezCepu,
          });
        }
        const dl = (y0, h) => ({ x: y0 + RAMENO, y: oC, w: h - 2 * RAMENO, h: tc });
        const dlaby = [dl(yL0, lh), dl(yH0, lh)];
        const kotyX = [0, yL0 + RAMENO, yL1 - RAMENO, yH0 + RAMENO, yS - RAMENO, yS], kotyY = [0, oC, oC + tc, s];
        vykresy.push({
          nazev: 'Sloupek (pohled na stranu k příčkám)', ks: 4, W: yS, H: s, barva: mS.barva, odpad: [], dlaby, drazky: [], vyrezu: 0, dlabu: 4,
          detail: { w: Math.min(yS, yL1 + 60), h: s }, kotyX, kotyY,
          pohledy: [
            { nazev: `Umístění dlabů po délce – dolní ${cs(yL0 + RAMENO)}–${cs(yL1 - RAMENO)} mm, horní ${cs(yH0 + RAMENO)}–${cs(yS - RAMENO)} mm od spodního konce`, W: yS, H: s, dlaby, kotyX, kotyY },
            { nazev: `Průřez ve výšce dlabu (shora): vlevo a dole vnější líce, vpravo a nahoře strany k příčkám – dlaby ${cs(oC)} mm od líce, hloubka ${hl} mm`, W: s, H: s,
              dlaby: [{ x: s - hl, y: oC, w: hl, h: tc }, { x: oC, y: s - hl, w: tc, h: hl }], kotyX: [0, oC, oC + tc, s - hl, s], kotyY: [0, oC, oC + tc, s - hl, s] },
          ],
          popis: [
            `Délka ${cs(yS)} mm (od podlahy po spodní plochu sedáku), oba konce kolmo. Kreslena jedna ze dvou stran, kam míří příčky – druhá je stejná.`,
            `Na každé z obou vnitřních stran 2 dlaby ${cs(lh - 2 * RAMENO)} × ${tc} mm, hloubka ${hl} mm, ${cs(oC)} mm od líce: dolní od ${cs(yL0 + RAMENO)} do ${cs(yL1 - RAMENO)} mm, horní od ${cs(yH0 + RAMENO)} do ${cs(yS - RAMENO)} mm od spodního konce. Žádné drážky – stěny se šroubují až na místě.`,
          ],
        });
      } else {
        const spoj = koliky
          ? osa => `Na každém čele 2 otvory pro kolíky Ø${KOL} × 35 mm, hloubka 20 mm, ${cs(zK)} mm od líce (uprostřed tloušťky), ve výšce ${hK[osa].map(cs).join(' a ')} mm od spodní plochy (${osa === 'x' ? 'přední a zadní příčky níž' : 'boční příčky výš'} než ${osa === 'x' ? 'boční' : 'přední a zadní'} – v sloupku se nesrazí). Kolíky i čela klížit, stáhnout svěrkami.`
          : () => 'Spoj se sloupkem 2 vruty 6 × 120 mm zvenku skrz sloupek do čela příčky (předvrtat Ø4, hlavu zapustit a zakrýt zátkou), čela klížit.';
        for (const [nazev, sv, osa] of [['přední a zadní', sL, 'x'], ['boční', sD, 'z']]) {
          vykresy.push({
            nazev: `Příčka – ${nazev}`, ks: 4, W: sv, H: lh, barva: mP.barva, odpad: [], dlaby: [], drazky: [], vyrezu: 0, dlabu: 0,
            detail: { w: Math.min(sv, 4 * lh), h: lh }, kotyX: [0, sv], kotyY: [0, lh],
            pohledy: koliky ? [{ nazev: 'Čelo příčky (oba konce stejně): otvory pro kolíky, vlevo vnější líc', W: lt, H: lh,
              otvory: hK[osa].map(y => ({ x: zK, y, d: KOL })), kotyX: [0, zK, lt], kotyY: [0, ...hK[osa], lh] }] : [],
            popis: [popisPricka(sv), spoj(osa)],
          });
        }
        const strana = osa => ({ nazev: `Strana k ${osa === 'x' ? 'přední a zadní' : 'boční'} příčce: otvory pro kolíky Ø${KOL}, hloubka 17 mm, ${cs(zK)} mm od líce – kóty od spodního konce`,
          W: yS, H: s, otvory: [yL0, yH0].flatMap(y0 => hK[osa].map(h => ({ x: y0 + h, y: zK, d: KOL }))),
          kotyX: [0, ...[yL0, yH0].flatMap(y0 => hK[osa].map(h => y0 + h)), yS], kotyY: [0, zK, s] });
        vykresy.push({
          nazev: 'Sloupek (pohled na stranu k příčkám)', ks: 4, W: yS, H: s, barva: mS.barva, odpad: [], dlaby: [], drazky: [], vyrezu: 0, dlabu: 0,
          otvory: koliky ? strana('x').otvory : [],
          detail: { w: Math.min(yS, yL1 + 60), h: s }, kotyX: [0, yL0, yL1, yH0, yS], kotyY: [0, ...(koliky ? [zK] : []), s],
          pohledy: koliky ? [strana('x'), strana('z')] : [],
          popis: [
            `Délka ${cs(yS)} mm (od podlahy po spodní plochu sedáku), oba konce kolmo. Příčky dosedají na tupo: dolní ${cs(yL0)}–${cs(yL1)} mm, horní ${cs(yH0)}–${cs(yS)} mm od spodního konce. Žádné drážky – stěny se šroubují až na místě.`,
            koliky ? `Na obou vnitřních stranách (k příčkám) otvory pro kolíky Ø${KOL}, hloubka 17 mm, ${cs(zK)} mm od líce – výšky viz pohledy, na každé straně jinak (vystřídané). Nejlíp vrtat podle příčky se značkovači kolíků.`
              : 'Pro vruty zvenku předvrtat Ø6 skrz sloupek a zahloubit pro zátku (Ø12–15); vnější strany pak zůstanou čisté.',
          ],
        });
      }

      // --- Stěny: rozmístění vrutů + postup montáže na místě ---
      const postupMontaz = [
        `V dílně slep celý rám: 4 sloupky + 8 příček, pod každou horní příčku nalep lub (prkno ${bt} × ${bw} mm na stojato, vnější líc v rovině s rámem) a přišroubuj ho shora skrz příčku vruty 4 × ${vrutLub} á 150 mm. Nech vytvrdit a zkontroluj úhlopříčky – luby drží prázdný rám v pravém úhlu při přenášení.`,
        'Ještě v dílně přišroubuj pevnou část sedáku zespodu skrz zadní a boční horní příčku (vruty šikmo, předvrtat) – dokud je rám prázdný, dosáhneš na příčky zevnitř; po přišroubování stěn už ne. Na místo nes rám s pevnou částí sedáku; stěny, lišty, dno a sklopnou část zvlášť.',
        `Na místě rám postav, kam patří. Nejdřív přední a zadní stěnu: přilož zevnitř na líc příček, spodní hranu zarovnej se spodní plochou dolní příčky, svislé hrany na sraz do sloupků, a nahoře přišroubuj ${vrF.length} vruty 4 × ${vrutStena} do horní příčky (předvrtat Ø3). U zadní stěny je nad řadou vrutů pevná část sedáku – šroubuj pod ní mírně šikmo shora.`,
        `Lištu pod dno přilož na plocho ke stěně, horní plochu ${cs(yDno)} mm nad podlahou (= ${cs(yDno - yL0)} mm nad spodní hranou stěny), a přišroubuj ${vrLi.length} vruty 5 × ${vrutLista} skrz stěnu do dolní příčky – ty drží stěnu dole i lištu.`,
        `Boční stěny vlož mezi přední a zadní, přišroubuj ${vrB.length} vruty 4 × ${vrutStena} nahoře do horní a dole do dolní příčky.`,
        'Dno spusť shora na lišty (volně, nelepit). Nakonec připoj sklopnou část sedáku klavírovým pantem k pevné části a nasaď výklopník.',
      ];
      const kotyVrutu = (xs, W) => [0, ...xs, W];
      vykresy.push({
        nazev: 'Stěna přední a zadní', ks: 2, W: wF, H: hW, barva: mW.barva, odpad: [], dlaby: [], drazky: [], vyrezu: 0, dlabu: 0,
        otvory: [...otv(vrF, yHorni, 4), ...otv(vrLi.map(x => x + xLi - xF - v), yLista, 5)],
        detail: { w: Math.min(wF, 3 * lh + 80), h: hW }, detailPopis: 'Detail levého konce – vruty nahoře do horní příčky, dole skrz lištu do dolní příčky',
        kotyX: kotyVrutu([...vrF, ...vrLi.map(x => x + xLi - xF - v)], wF), kotyY: [0, yLista, yHorni, hW],
        postup: postupMontaz,
        popis: [
          `Deska ${cs(wF)} × ${cs(hW)} mm, bez výřezů – šířka = světlost mezi sloupky minus 2 × ${v} mm vůle, výška od spodní hrany dolní příčky ${POD_SEDAK} mm pod sedák. Pohled zevnitř lavice; kreslená deska je zevnitř, z venku je zapuštěná ${lt} mm za líc rámu.`,
          `Řada: ${vrutu(vrF.length)} 4 × ${vrutStena} ve výšce ${cs(yHorni)} mm (střed horní příčky); řada: ${vrutu(vrLi.length)} 5 × ${vrutLista} ve výšce ${cs(yLista)} mm jde skrz lištu pod dno (${hLi} × ${bLi} mm na plocho, horní plocha ${cs(yDno - yL0)} mm od spodní hrany stěny) do dolní příčky.`,
          'Přišroubovaná deska zavětruje rám – žádné šikmé vzpěry nejsou potřeba. Vruty předvrtat, hlavy zapustit; k rámu nelepit, aby šla lavice později rozebrat.',
        ],
        tabulky: [{ nazev: 'Vruty', sloupce: ['Řada', 'Výška od spodní hrany', 'Vrut', 'Kusy', 'Polohy od levé hrany (mm)'],
          radky: [['Nahoře – do horní příčky', cs(yHorni), `4 × ${vrutStena}`, vrF.length, vrF.map(cs).join(', ')],
            ['Dole – skrz lištu do dolní příčky', cs(yLista), `5 × ${vrutLista}`, vrLi.length, vrLi.map(x => cs(x + xLi - xF - v)).join(', ')]] }],
      });
      vykresy.push({
        nazev: 'Stěna boční', ks: 2, W: wB, H: hW, barva: mW.barva, odpad: [], dlaby: [], drazky: [], vyrezu: 0, dlabu: 0,
        otvory: [...otv(vrB, yHorni, 4), ...otv(vrB, yDolni, 4)],
        detail: { w: wB, h: hW }, kotyX: kotyVrutu(vrB, wB), kotyY: [0, yDolni, yHorni, hW],
        popis: [
          `Deska ${cs(wB)} × ${cs(hW)} mm, bez výřezů – šířka = vzdálenost mezi přední a zadní stěnou${zB > lt + Tw ? ' (resp. mezi sloupky)' : ''} minus 2 × ${v} mm vůle. Pohled zevnitř lavice.`,
          `${vrutu(vrB.length)} 4 × ${vrutStena} ve výšce ${cs(yHorni)} mm do horní příčky a stejně ve výšce ${cs(yDolni)} mm do dolní příčky.`,
        ],
        tabulky: [{ nazev: 'Vruty', sloupce: ['Řada', 'Výška od spodní hrany', 'Vrut', 'Kusy', 'Polohy od levé hrany (mm)'],
          radky: [['Nahoře – do horní příčky', cs(yHorni), `4 × ${vrutStena}`, vrB.length, vrB.map(cs).join(', ')],
            ['Dole – do dolní příčky', cs(yDolni), `4 × ${vrutStena}`, vrB.length, vrB.map(cs).join(', ')]] }],
      });
      if (roh) {
        const r = roh, rohy = [{ x: 0, y: 0, w: r, h: r }, { x: dL - r, y: 0, w: r, h: r }, { x: 0, y: dD - r, w: r, h: r }, { x: dL - r, y: dD - r, w: r, h: r }];
        vykresy.push({
          nazev: 'Dno (pohled shora)', ks: 1, W: dL, H: dD, barva: mD.barva, odpad: rohy, dlaby: [], drazky: [], vyrezu: 4, dlabu: 0,
          detail: { w: Math.min(dL, 4 * r + 40), h: Math.min(dD, 4 * r + 40) }, kotyX: [0, r, dL - r, dL], kotyY: [0, r, dD - r, dD],
          popis: [`Deska ${cs(dL)} × ${cs(dD)} mm mezi stěnami (vůle ${v} mm na stranu). Sloupky přečnívají za stěny o ${cs(roh - v)} mm, proto rohy vyříznout ${cs(r)} × ${cs(r)} mm. Spustí se shora na lišty.`],
        });
      }

      // kde díl v lavici sedí
      const kde = [
        [/^Příčka – boční/, 'na levém a pravém boku mezi sloupky, nahoře pod sedákem (s lubem zespodu) a dole nad podlahou'],
        [/^Sloupek/, 'čtyři rohy lavice, od podlahy po spodní plochu sedáku'],
        [/^Příčka – přední a zadní/, 'vpředu a vzadu mezi sloupky, nahoře pod sedákem (s lubem zespodu) a dole nad podlahou – vnější líc v rovině se sloupky'],
        [/^Stěna přední a zadní/, `zevnitř na líci přední a zadní příčky, ${lt} mm za vnějším lícem rámu; montuje se na místě`],
        [/^Stěna boční/, `zevnitř na líci bočních příček, mezi přední a zadní stěnou; montuje se na místě`],
        [/^Dno/, 'uvnitř na dvou lištách, horní plocha v rovině s horní plochou dolních příček'],
      ];
      vykresy.forEach(vk => { const k = kde.find(([re]) => re.test(vk.nazev)); if (k) vk.kde = k[1]; });

      const objem = dL * dD * (yS - yDno - Td) / 1e6;
      const spojText = koliky ? 'příčky na kolíky' : cep ? 'příčky na čep a dlab' : 'příčky na vruty se zátkami';
      const souhrn = `${zaokr(sedD)} × ${zaokr(sedS)} × ${zaokr(H)} mm (D × H × V) · rám ${s} × ${s} mm, ${spojText}, luby ${bt} × ${bw} mm pod horními příčkami, slepený v dílně · stěny ${Tw} mm přišroubované zevnitř na místě (zavětrují) · dno na lištách · úložný prostor ≈ ${Math.round(objem)} l · kování: klavírový pant ${zaokr(sedD)} mm, nůžkový výklopník, vruty 4 × ${vrutLub}, 4 × ${vrutStena} a 5 × ${vrutLista}`;
      return { dily, varovani, souhrn, vykresy };
    },
  };
})(window.Truhla);
