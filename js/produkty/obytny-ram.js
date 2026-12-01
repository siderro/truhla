window.Truhla = window.Truhla || {};

// Obytný rám do předsíně: mělký otevřený korpus u zdi – 2 boky přes celou výšku, strop a dno mezi nimi, dno na soklu,
// bez zad (záda tvoří zeď, do které se rám kotví přes kotevní, nosnou a věšákovou lištu). Uvnitř pracovní koutek
// s deskou pro notebook (pevná přes rám na konzolách, sklopná, nebo jen v hloubce rámu), zásuvky, háčky zvenku na
// bocích a volitelně šatní oddíl za mezistěnou (háčky nebo tyč, botník, horní police).
// Kování a elektro (háčky, zásuvky, tyč) jsou v 3D jen naznačené – díly `jen3d` nejdou do kusovníku ani nářezu,
// soupis je ve `kovani`.
// Souřadnice v mm: x = šířka (zleva), y = výška (od podlahy), z = hloubka (0 = zeď, roste dopředu).
(function (T) {
  'use strict';
  const { zaokr } = T.truhla;
  const SMRK27 = 'demos-76259', BOROVICE27 = 'demos-02823', BUK27 = 'demos-76340', DUB27 = 'demos-76256';
  const SMRK18 = 'demos-71349', BOROVICE18 = 'demos-02822', BUK18 = 'demos-76252', DUB18 = 'demos-76255';
  const PREKLIZKA21 = 'demos-02184', PREKLIZKA18 = 'demos-02264';
  const PRKNO18 = 'demos-276396', KVH40x60 = 'demos-361760';
  const SEZENI = {
    barova: { vyska: 1050, popis: 'barová stolička (sedák asi 75 cm)' },
    pult: { vyska: 920, popis: 'pultová stolička (sedák asi 65 cm)' },
    stolova: { vyska: 750, popis: 'obyčejná židle (sedák asi 45 cm)' },
  };
  const MACBOOK = 215;                             // hloubka MacBooku Air
  const RYSKA = 30;                                // rovné plošky na koncích konzoly (žádná ostrá špička)
  const ZASUVKA = '#f2f2f0', KOV = '#4a4a4a', CHROM = '#b8bcc2';
  const SLOUPCE_REZU = ['Řez', 'Úhel', 'Pila', 'Rýsování bez úhloměru (posun rysky)'];

  // háček: rozeta, rameno a zvednutá špička; osa 0 = trčí po x, 2 = po z; zn = směr
  function hacek(x, y, z, osa, zn) {
    const pricna = 2 - osa, b = osa === 0 ? x : z, c = osa === 0 ? z : x;
    const krab = (a0, a1, y0, y1, w) => {
      const pos = [0, y0, 0], size = [0, y1 - y0, 0];
      pos[osa] = Math.min(a0, a1); size[osa] = Math.abs(a1 - a0);
      pos[pricna] = c - w / 2; size[pricna] = w;
      return { pos, size };
    };
    return [krab(b, b + zn * 6, y - 18, y + 18, 30), krab(b + zn * 6, b + zn * 55, y - 5, y + 5, 10), krab(b + zn * 45, b + zn * 55, y + 5, y + 22, 10)];
  }

  T.produkty['obytny-ram'] = {
    id: 'obytny-ram',
    nazev: 'Obytný rám – pracovní koutek do předsíně',
    podtitul: 'mělký otevřený rám u zdi: deska na notebook, zásuvky, háčky zvenku i uvnitř, botník, šatní oddíl',
    narocnost: 1,
    kategorie: 'predsin',
    predvolby: [{ skupina: 'Materiál a cena', moznosti: [
      { nazev: 'Smrk', popis: 'rám i deska smrková spárovka 27 mm, police 18 mm – nejlevnější, měkčí (deska se otlačí)',
        params: { matRam: SMRK27, matDeska: SMRK27, matPolice: SMRK18 } },
      { nazev: 'Smrk + dubová deska', popis: 'rám a police smrk, pracovní deska a konzoly z dubové spárovky 27 mm – odolná tam, kde se pracuje',
        params: { matRam: SMRK27, matDeska: DUB27, matPolice: SMRK18 } },
      { nazev: 'Borovice', popis: 'borovicová spárovka 27/18 mm – levná, víc suků',
        params: { matRam: BOROVICE27, matDeska: BOROVICE27, matPolice: BOROVICE18 } },
      { nazev: 'Buk', popis: 'buková spárovka 27/18 mm – tvrdá a odolná',
        params: { matRam: BUK27, matDeska: BUK27, matPolice: BUK18 } },
      { nazev: 'Dub', popis: 'dubová spárovka 27/18 mm – nejodolnější a nejdražší',
        params: { matRam: DUB27, matDeska: DUB27, matPolice: DUB18 } },
      { nazev: 'Překližka', popis: 'březová vodovzdorná překližka MULTI 21/18 mm – moderní vzhled s vrstvenou hranou, nekroutí se',
        params: { matRam: PREKLIZKA21, matDeska: PREKLIZKA21, matPolice: PREKLIZKA18 } },
    ] }],
    parametry: [
      { skupina: 'Rozměry', klic: 'sirka', nazev: 'Šířka', napoveda: 'vnější, přes boky', typ: 'cislo', min: 600, max: 2400, krok: 10, vychozi: 1400 },
      { klic: 'vyska', nazev: 'Výška', napoveda: 'vnější, od podlahy', typ: 'cislo', min: 1500, max: 2700, krok: 10, vychozi: 2000 },
      { klic: 'hloubka', nazev: 'Hloubka rámu', napoveda: 'od zdi', typ: 'cislo', min: 150, max: 400, krok: 5, vychozi: 200 },

      { skupina: 'Uspořádání', klic: 'usporadani', nazev: 'Uspořádání', typ: 'volba', vychozi: 'satna-vpravo',
        moznosti: [['cely', 'Celý rám = pracovní koutek'], ['satna-vpravo', 'Pracovní koutek + šatní oddíl vpravo'], ['satna-vlevo', 'Šatní oddíl vlevo + pracovní koutek']] },
      { klic: 'sirkaSatny', nazev: 'Šířka šatního oddílu', napoveda: 'světlost', typ: 'cislo', min: 300, max: 900, krok: 10, vychozi: 450, kdyz: p => p.usporadani !== 'cely' },

      { skupina: 'Pracovní deska', klic: 'sezeni', nazev: 'Sezení u desky', typ: 'volba', vychozi: 'barova',
        moznosti: [['barova', 'Barová stolička – deska 105 cm'], ['pult', 'Pultová stolička – deska 92 cm'], ['stolova', 'Obyčejná židle – deska 75 cm'], ['vlastni', 'Vlastní výška desky']] },
      { klic: 'vyskaDesky', nazev: 'Výška desky', napoveda: 'horní plocha', typ: 'cislo', min: 650, max: 1200, krok: 5, vychozi: 1050, kdyz: p => p.sezeni === 'vlastni' },
      { klic: 'deska', nazev: 'Deska', typ: 'volba', vychozi: 'pevna',
        moznosti: [['pevna', 'Pevná, přesahuje rám – na konzolách'], ['sklopna', 'Sklopná – přední díl se sklopí dolů'], ['vramu', 'Jen v hloubce rámu (odkládací pult)']] },
      { klic: 'hloubkaDesky', nazev: 'Hloubka desky', napoveda: 'od zdi', typ: 'cislo', min: 250, max: 600, krok: 10, vychozi: 400, kdyz: p => p.deska !== 'vramu' },
      { klic: 'operka', nazev: 'Opěrka na nohy', napoveda: 'hranol vpředu mezi boky', typ: 'prepinac', vychozi: true, kdyz: p => p.sezeni !== 'stolova' },

      { skupina: 'Elektřina', klic: 'elektro', nazev: 'Zásuvky a nabíjení', typ: 'volba', vychozi: 'lista',
        moznosti: [['lista', 'Zásuvková lišta pod deskou + průchodka'], ['box', 'Vestavný zásuvkový blok v desce'], ['policka', 'Nabíjecí polička nad deskou'],
          ['kombinace', 'Lišta pod deskou + nabíjecí polička'], ['zadne', 'Bez elektřiny']] },

      { skupina: 'Věšáky a ukládání', klic: 'hackyVne', nazev: 'Háčky zvenku na bocích', typ: 'prepinac', vychozi: true },
      { klic: 'pocetVne', nazev: 'Háčků na každém boku', typ: 'cislo', min: 1, max: 4, krok: 1, vychozi: 2, jednotka: 'ks', kdyz: p => p.hackyVne },
      { klic: 'vesakUvnitr', nazev: 'Věšení uvnitř', napoveda: 've šatním oddílu, jinak nad deskou', typ: 'volba', vychozi: 'hacky',
        moznosti: [['hacky', 'Věšáková lišta s háčky'], ['tyc', 'Tyč na ramínka (podél zdi)'], ['zadne', 'Nic']] },
      { klic: 'botnik', nazev: 'Botník – polic nad dnem', napoveda: 've šatním oddílu, jinak pod deskou', typ: 'cislo', min: 0, max: 3, krok: 1, vychozi: 1, jednotka: 'ks' },
      { klic: 'horniPolice', nazev: 'Horní police', napoveda: 'čepice, rukavice, krabice', typ: 'prepinac', vychozi: true },

      { skupina: 'Rám', pokrocile: true, klic: 'spoj', nazev: 'Spoj boků se stropem a dnem', typ: 'volba', vychozi: 'konfirmaty',
        moznosti: [['konfirmaty', 'Konfirmáty 7 × 50 – rozebíratelné'], ['koliky', 'Kolíky Ø8 + lepidlo – neviditelné'], ['vruty', 'Vruty zvenku + zátky']] },
      { pokrocile: true, klic: 'sokl', nazev: 'Výška soklu', napoveda: 'dno nad podlahou', typ: 'cislo', min: 0, max: 150, krok: 5, vychozi: 60 },
      { pokrocile: true, klic: 'kotveni', nazev: 'Kotvit do zdi', napoveda: 'přes lišty u zdi', typ: 'prepinac', vychozi: true },

      { skupina: 'Pracovní deska', pokrocile: true, klic: 'konzolaVyska', nazev: 'Výška konzol', typ: 'cislo', min: 150, max: 400, krok: 5, vychozi: 250, kdyz: p => p.deska === 'pevna' },
      { pokrocile: true, klic: 'operkaVyska', nazev: 'Opěrka na nohy od podlahy', napoveda: 'horní plocha', typ: 'cislo', min: 150, max: 500, krok: 5, vychozi: 300,
        kdyz: p => p.sezeni !== 'stolova' && p.operka },
      { skupina: 'Elektřina', pokrocile: true, klic: 'polickaNad', nazev: 'Nabíjecí polička nad deskou', napoveda: 'spodní plocha', typ: 'cislo', min: 150, max: 600, krok: 5, vychozi: 320,
        kdyz: p => p.elektro === 'policka' || p.elektro === 'kombinace' },
      { pokrocile: true, klic: 'polickaHloubka', nazev: 'Hloubka nabíjecí poličky', typ: 'cislo', min: 80, max: 200, krok: 5, vychozi: 120,
        kdyz: p => p.elektro === 'policka' || p.elektro === 'kombinace' },
      { skupina: 'Věšáky a ukládání', pokrocile: true, klic: 'vyskaVne', nazev: 'Háčky zvenku – výška', typ: 'cislo', min: 900, max: 2200, krok: 10, vychozi: 1650, kdyz: p => p.hackyVne },
      { pokrocile: true, klic: 'vyskaVesaku', nazev: 'Lišta nebo tyč uvnitř – výška', napoveda: 'osa', typ: 'cislo', min: 900, max: 2300, krok: 10, vychozi: 1600, kdyz: p => p.vesakUvnitr !== 'zadne' },
      { pokrocile: true, klic: 'roztecHacku', nazev: 'Rozteč háčků na liště', typ: 'cislo', min: 80, max: 300, krok: 5, vychozi: 120, kdyz: p => p.vesakUvnitr === 'hacky' },
      { pokrocile: true, klic: 'roztecBotniku', nazev: 'Rozteč polic botníku', typ: 'cislo', min: 120, max: 400, krok: 5, vychozi: 200, kdyz: p => p.botnik > 0 },
      { pokrocile: true, klic: 'horniOdstup', nazev: 'Horní police pod stropem', napoveda: 'mezera', typ: 'cislo', min: 150, max: 500, krok: 5, vychozi: 250, kdyz: p => p.horniPolice },

      { skupina: 'Materiál', pokrocile: true, klic: 'matRam', nazev: 'Boky, strop, dno, mezistěna', typ: 'material', vychozi: SMRK27 },
      { pokrocile: true, klic: 'matDeska', nazev: 'Pracovní deska a konzoly', typ: 'material', vychozi: SMRK27 },
      { pokrocile: true, klic: 'matPolice', nazev: 'Police', typ: 'material', vychozi: SMRK18 },
      { pokrocile: true, klic: 'matLista', nazev: 'Lišty u zdi', napoveda: 'prkno na stojato', typ: 'material', vychozi: PRKNO18 },
      { pokrocile: true, klic: 'matNosna', nazev: 'Nosné lišty a opěrka', typ: 'material', vychozi: KVH40x60 },
    ],

    generuj(p, M) {
      const varovani = [], kovani = [];
      const varuj = (klic, text) => varovani.push({ text, klic });
      const mat = (id, co) => {
        const m = M.najdi(id);
        if (m) return m;
        varovani.push(`Materiál pro ${co} nenalezen – použit „${M.vse()[0].nazev}“.`);
        return M.vse()[0];
      };
      const sir = m => m.sirka || m.tloustka;
      const mR = mat(p.matRam, 'rám'), mD = mat(p.matDeska, 'desku'), mP = mat(p.matPolice, 'police');
      const mL = mat(p.matLista, 'lišty u zdi'), mN = mat(p.matNosna, 'nosné lišty');
      const cs = x => zaokr(x).toLocaleString('cs-CZ');
      const st = r => `${cs(r * 180 / Math.PI)}°`;

      // díly stejného názvu, materiálu a rozměru se sčítají
      const dily = [];
      const skupiny = new Map();
      function kus(nazev, m, delka, sirka, box, extra) {
        const k = [nazev, m.id, zaokr(delka), zaokr(sirka)].join('|');
        let d = skupiny.get(k);
        if (!d) {
          d = Object.assign({ nazev, material: m.id, delka: zaokr(delka), sirka: zaokr(sirka), tloustka: m.tloustka, pocet: 0, boxy: [] }, extra || {});
          skupiny.set(k, d);
          dily.push(d);
        }
        d.pocet++;
        d.boxy.push(box);
      }
      // kování a elektro jen do 3D (barva místo materiálu), do kusovníku a nářezu nejdou
      const naznak = (nazev, barva, boxy) => { if (boxy.length) dily.push({ nazev, jen3d: true, barva, material: '', delka: 0, sirka: 0, tloustka: 0, pocet: boxy.length, boxy }); };
      // stejné kování z více míst se sečte, poznámky se spojí
      const kov = (nazev, ks, pozn) => {
        if (!(ks > 0)) return;
        const k = kovani.find(x => x.nazev === nazev);
        if (!k) kovani.push({ nazev, ks, pozn: pozn || '' });
        else { k.ks += ks; if (pozn) k.pozn = k.pozn ? `${k.pozn}; ${pozn}` : pozn; }
      };

      const W = p.sirka, H = p.vyska, D = p.hloubka;
      const t = mR.tloustka, tP = mP.tloustka;
      const tl = mL.tloustka, hl = sir(mL);            // lišta u zdi na stojato: tloušťka od zdi, výška
      const nt = mN.tloustka, nh = sir(mN);            // nosná lišta na stojato: tloušťka, výška
      const sokl = p.sokl >= 20 ? p.sokl : 0;
      if (p.sokl > 0 && !sokl) varuj('sokl', `Sokl ${p.sokl} mm je moc nízký – dno leží na podlaze bez soklu.`);
      const yDno = sokl + t, yStrop = H - t;

      // --- Oddíly: [x0, x1] světlost ---
      const satna = p.usporadani !== 'cely';
      const Ss = satna ? p.sirkaSatny : 0;
      const Sp = W - 2 * t - (satna ? Ss + t : 0);      // světlost pracovního oddílu
      let prac, sat = null, xMez = null;
      if (!satna) prac = [t, W - t];
      else if (p.usporadani === 'satna-vpravo') { prac = [t, t + Sp]; xMez = t + Sp; sat = [xMez + t, W - t]; }
      else { sat = [t, t + Ss]; xMez = t + Ss; prac = [xMez + t, W - t]; }
      if (Sp < 300) {
        varuj(['sirka', 'sirkaSatny'], `Na pracovní oddíl zbývá jen ${cs(Sp)} mm – rozšiř rám nebo zuž šatní oddíl.`);
        return { dily, varovani, souhrn: `${W} × ${H} × ${D} mm – pracovní oddíl se nevejde`, vykresy: [], kovani };
      }
      if (Sp < 600) varuj(['sirka', 'sirkaSatny'], `Pracovní oddíl široký ${cs(Sp)} mm je na sezení těsný – doporučeno aspoň 600 mm (kolena, lokty).`);
      const oddily = [prac].concat(sat ? [sat] : []);
      const ulozne = sat || prac;                       // oddíl pro věšení uvnitř a botník

      // --- Rám: boky přes celou výšku, strop a dno mezi nimi, sokl, mezistěna ---
      const spoj = { konfirmaty: 'konfirmáty 7 × 50 skrz bok do čela', koliky: 'kolíky Ø8 × 35 + lepidlo', vruty: 'vruty 5 × 60 zvenku skrz bok, zahloubit a zakrýt zátkami' }[p.spoj];
      [0, W - t].forEach(x => kus('Bok', mR, H, D, { pos: [x, 0, 0], size: [t, H, D] },
        { poznamka: `přes celou výšku; strop a dno mezi boky – ${spoj}${p.botnik > 0 ? '; řada otvorů Ø5 pro nosiče polic botníku' : ''}` }));
      kus('Strop', mR, W - 2 * t, D, { pos: [t, yStrop, 0], size: [W - 2 * t, t, D] }, { poznamka: `mezi boky, ${spoj}` });
      kus('Dno', mR, W - 2 * t, D, { pos: [t, sokl, 0], size: [W - 2 * t, t, D] }, { poznamka: `mezi boky${sokl ? ' na soklu' : ' na podlaze'}, ${spoj}; zároveň spodní police na boty` });
      if (sokl) {
        kus('Sokl', mR, W - 2 * t, sokl, { pos: [t, 0, D - 20 - t], size: [W - 2 * t, sokl, t] }, { poznamka: 'přední, ustoupený 20 mm za líc rámu; přišroubovat shora skrz dno' });
        kus('Sokl', mR, W - 2 * t, sokl, { pos: [t, 0, 0], size: [W - 2 * t, sokl, t] }, { poznamka: 'zadní u zdi' });
      }
      if (satna) kus('Mezistěna', mR, yStrop - yDno, D, { pos: [xMez, yDno, 0], size: [t, yStrop - yDno, D] },
        { poznamka: `mezi stropem a dnem, ${p.spoj === 'koliky' ? 'kolíky Ø8 + lepidlo' : 'vruty 5 × 60 skrz strop a dno'}` });
      const spoju = 4 + (satna ? 2 : 0), naSpoj = D >= 300 ? 3 : 2;
      if (p.spoj === 'konfirmaty') kov('Konfirmát 7 × 50 + krytka', 4 * naSpoj, 'boky se stropem a dnem; předvrtat stupňovitým vrtákem');
      if (p.spoj === 'koliky') kov('Kolík Ø8 × 35 (buk)', spoju * (naSpoj + 1), 'boky a mezistěna se stropem a dnem, lepit');
      if (p.spoj === 'vruty') kov('Vrut 5 × 60 + dřevěná zátka Ø10', spoju * naSpoj, 'zahloubit, zátky zalepit a zabrousit');
      else if (satna) kov('Vrut 5 × 60', 2 * naSpoj, 'mezistěna skrz strop a dno');
      if (sokl) kov('Vrut 4 × 40', 2 * Math.max(3, Math.ceil((W - 2 * t) / 300)), 'sokly přišroubovat shora skrz dno');

      // --- Lišty u zdi: kotevní pod stropem v každém oddílu ---
      let listUZdi = 0;
      oddily.forEach(([x0, x1]) => {
        kus('Kotevní lišta pod stropem', mL, x1 - x0, hl, { pos: [x0, yStrop - hl, 0], size: [x1 - x0, hl, tl] },
          { poznamka: 'na stojato u zdi pod stropem, 2 vruty skrz bok do čela (předvrtat), shora vruty skrz strop' + (p.kotveni ? '; vruty do zdi' : '') });
        listUZdi++;
      });

      // --- Pracovní deska ---
      const yT = p.sezeni === 'vlastni' ? p.vyskaDesky : SEZENI[p.sezeni].vyska;
      const td = mD.tloustka, yD0 = yT - td;
      const Dd = p.deska === 'vramu' ? D : Math.max(D, p.hloubkaDesky);
      const [px0, px1] = prac;
      if (p.sezeni === 'vlastni' && yT > 800 && yT < 880) varuj(['vyskaDesky', 'sezeni'], `Deska ve výšce ${yT} mm je moc vysoko na židli a moc nízko na barovou stoličku – na židli 72–76 cm, na pultovou stoličku 90–95 cm, na barovou 100–110 cm.`);
      if (Dd < 350) varuj(p.deska === 'vramu' ? ['deska', 'hloubkaDesky'] : 'hloubkaDesky', `Na desce hluboké ${cs(Dd)} mm se s MacBookem Air (hloubka ${MACBOOK} mm) nedá pohodlně psát – zápěstí nemají kde ležet; na práci aspoň 350–400 mm. `
        + (p.deska === 'vramu'
          ? 'Deska je teď jen v hloubce rámu – v Provedení → Deska přepni na „Pevná, přesahuje rám“ nebo „Sklopná“, pod ní se objeví pole Hloubka desky.'
          : 'Zvětši ji v Provedení → Hloubka desky (pod volbou Deska).'));
      if (p.deska !== 'vramu' && p.hloubkaDesky < D) varuj(['hloubkaDesky', 'hloubka'], `Hloubka desky ${p.hloubkaDesky} mm je menší než hloubka rámu – deska počítána v hloubce rámu ${D} mm.`);
      kus('Zadní nosná lišta pod deskou', mL, Sp, hl, { pos: [px0, yD0 - hl, 0], size: [Sp, hl, tl] },
        { poznamka: 'na stojato u zdi těsně pod deskou, 2 vruty skrz bok do čela' + (p.kotveni ? '; vruty do zdi – nese zadní hranu desky' : '') });
      listUZdi++;
      let spodekDesky = yD0 - hl;                       // nejnižší díl pod deskou (pro kontrolu botníku)
      const vykresy = [];
      if (p.deska === 'pevna') {
        // konzola: deska stojící na hraně podél boku, zadní část přišroubovaná k boku, šikmá hrana dole vpředu
        const hK = p.konzolaVyska, Lk = Dd - tl - 30, z0 = tl;
        const dz = Lk - RYSKA, dy = hK - RYSKA, y1 = yD0 - hK, z1 = z0 + RYSKA;
        const rez = [[0, -dz, dy, dy * z1 - dz * y1]];
        [px0, px1 - td].forEach(x => kus('Konzola', mD, Lk, hK, { pos: [x, yD0 - hK, z0], size: [td, hK, Lk], rez },
          { poznamka: `na hranu k vnitřní straně boku, šikmá hrana dole vpředu (viz výkres); lepit + 4 vruty 5 × 50 skrz bok` }));
        spodekDesky = Math.min(spodekDesky, yD0 - hK);
        const uvnitr = D - z0, venku = Dd - D;
        if (venku > 1.5 * uvnitr) varuj(['hloubka', 'hloubkaDesky'], `Deska přesahuje rám o ${cs(venku)} mm, ale konzola je k boku přišroubovaná jen na ${cs(uvnitr)} mm – při opření by se vylamovala; prohlub rám nebo zmenši hloubku desky.`);
        if (hK < 0.5 * venku) varuj('konzolaVyska', `Konzola vysoká ${hK} mm je na přesah ${cs(venku)} mm nízká – dej ji aspoň ${Math.ceil(venku / 2 / 10) * 10} mm.`);
        kus('Pracovní deska', mD, Sp, Dd, { pos: [px0, yD0, 0], size: [Sp, td, Dd] },
          { poznamka: `mezi boky, ${cs(Dd - D)} mm přes přední líc rámu; zespodu přišroubovat přes konzoly a zadní lištu (vruty 4 × 40)` });
        kov('Vrut 5 × 50', 8, 'konzoly skrz bok, lepit');
        // výkres konzoly: x po horní hraně od zdi, y od spodní plošky
        const alfa = Math.atan2(dy, dz);
        vykresy.push({
          nazev: 'Konzola pod desku (pohled z boku)', ks: 2, W: Lk, H: hK, barva: mD.barva,
          odpad: [{ pts: [[RYSKA, 0], [Lk, 0], [Lk, hK - RYSKA]] }], dlaby: [], vyrezu: 0, dlabu: 0, sikmych: 1,
          uhly: [{ x: RYSKA, y: 0, od: 0, do: alfa * 180 / Math.PI, text: st(alfa) }],
          detail: { w: Lk, h: hK }, detailPopis: 'Celá konzola – vlevo zadní hrana k zdi, nahoře hrana pod deskou',
          kotyX: [0, RYSKA, Lk], kotyY: [0, hK - RYSKA, hK],
          kde: 'pod pracovní deskou u vnitřní strany každého boku; zadní část (u zdi) je přišroubovaná k boku, přední nese přesah desky',
          postup: [
            `Přířez ${cs(Lk)} × ${hK} mm, vlákno po délce (vodorovně pod deskou).`,
            `Na spodní hraně odměř od zadního rohu ${RYSKA} mm, na přední hraně od horního rohu ${hK - RYSKA} mm dolů (zbyde ${RYSKA} mm svislé plošky). Body spoj ryskou.`,
            'Řež přímočarou nebo okružní pilou v odpadu těsně vedle rysky, hranu dorovnej hoblíkem a srazit hrany.',
            'Obě konzoly jsou stejné – levá a pravá se jen otočí. Druhou rýsuj podle první.',
          ],
          popis: [
            `Šikmá hrana svírá se spodní ploškou ${st(alfa)}; plošky ${RYSKA} mm na koncích jsou proti odštípnutí a otlačení.`,
            `Konzolu přilož k vnitřní straně boku, horní hrana v rovině ${cs(yD0)} mm od podlahy, zadní konec u zadní nosné lišty. Lepit a 4 vruty 5 × 50 zvenku skrz bok do části uvnitř rámu (${cs(D - tl)} mm).`,
          ],
          tabulky: [{ nazev: 'Nastavení řezu', sloupce: SLOUPCE_REZU, radky: [
            ['Šikmá hrana', `${st(alfa)} od spodní plošky`, 'přímočará / okružní podél rysky', `na spodní hraně ${RYSKA} mm od zadního rohu, na přední hraně ${hK - RYSKA} mm od horního rohu`]] }],
        });
      } else {
        // boční nosné lišty na stojato k bokům
        const Ln = D - tl - 20;
        [px0, px1 - nt].forEach(x => kus('Boční nosná lišta pod deskou', mN, Ln, nh, { pos: [x, yD0 - nh, tl], size: [nt, nh, Ln] },
          { poznamka: 'na stojato k vnitřní straně boku, lepit + 3 vruty 5 × 70 skrz lištu do boku' }));
        kov('Vrut 5 × 70', 6, 'boční nosné lišty do boků');
        if (p.deska === 'sklopna') {
          const Dk = Dd - D;
          kus('Pracovní deska – pevný pás', mD, Sp, D, { pos: [px0, yD0, 0], size: [Sp, td, D] },
            { poznamka: 'mezi boky v hloubce rámu, zespodu přišroubovat přes nosné lišty; na přední hraně zespodu panty' });
          if (Dk >= 50) {
            kus('Pracovní deska – sklopný díl', mD, Sp, Dk, { pos: [px0, yD0, D], size: [Sp, td, Dk], pant: { y: yD0, z: D, uhel: -90 } },
              { poznamka: 'na pantech zespodu přes spáru, sklápí se dolů před rám; v rozloženém stavu ho drží 2 lomené vzpěry' });
            kov('Pant pro sklopnou desku (stolový, zespodu přes spáru)', Sp > 900 ? 3 : 2, 'nebo jeden klavírový pant na celou šířku');
            kov('Lomená sklopná vzpěra (sekretářová), nosnost ≥ 15 kg', 2, 'na vnitřní stranu boků a zespodu ke sklopnému dílu');
            if (Dk > yD0 - 50) varuj(['hloubkaDesky', 'hloubka'], `Sklopný díl ${cs(Dk)} mm by po sklopení narazil do podlahy.`);
          } else varuj(['hloubkaDesky', 'deska'], 'Sklopný díl je užší než 50 mm – deska je celá v rámu.');
        } else {
          kus('Pracovní deska', mD, Sp, D, { pos: [px0, yD0, 0], size: [Sp, td, D] }, { poznamka: 'mezi boky v hloubce rámu, zespodu přišroubovat přes nosné lišty' });
        }
        spodekDesky = Math.min(spodekDesky, yD0 - nh);
      }
      kov('Vrut 4 × 40', 2 * Math.max(2, Math.ceil(Sp / 300)) + 4, 'deska zespodu přes lišty a konzoly');

      // --- Opěrka na nohy ---
      let operkaY = null;
      if (p.sezeni !== 'stolova' && p.operka) {
        operkaY = p.operkaVyska;
        kus('Opěrka na nohy', mN, Sp, nh, { pos: [px0, operkaY - nt, D - nh - 10], size: [Sp, nt, nh] },
          { poznamka: 'na plocho vpředu mezi boky, 2 vruty 5 × 70 skrz každý bok do čela (předvrtat) nebo kolíky' });
        kov('Vrut 5 × 70', 4, 'opěrka na nohy skrz boky');
        const sedak = yT - 300;
        if (operkaY > sedak - 300) varuj('operkaVyska', `Opěrka ve výšce ${operkaY} mm je moc blízko sedáku (asi ${sedak} mm) – kolena budou nahoře; dej ji níž.`);
      }

      // --- Elektřina ---
      const cx = (px0 + px1) / 2;
      const lista = p.elektro === 'lista' || p.elektro === 'kombinace', policka = p.elektro === 'policka' || p.elektro === 'kombinace';
      const elektro = [];
      if (lista) {
        elektro.push({ pos: [cx - 160, yD0 - 42, tl + 4], size: [320, 40, 45] });
        elektro.push({ pos: [px1 - 140, yT, 30], size: [60, 2, 60] });      // průchodka vzadu vpravo
        kov('Zásuvková lišta 3–4 × 230 V + USB-C (≥ 30 W), s vypínačem, přívod 3 m', 1, 'zespodu na desku k zadní liště, kabel podél boku k zásuvce ve zdi');
        kov('Průchodka kabelů Ø60 do desky', 1, `vzadu vpravo, otvor Ø60 vrtat korunkou${p.deska === 'sklopna' ? ' v pevném pásu' : ''}`);
        kov('Příchytka kabelů', 6, 'pod deskou a po boku');
      }
      if (p.elektro === 'box') {
        const hloubkaBoxu = 30 + 110;
        elektro.push({ pos: [cx - 130, yT - 70, 30], size: [260, 72, 110] });
        kov('Vestavný zásuvkový blok do desky 2 × 230 V + USB-A/USB-C', 1, 'výřez podle výrobce (asi 250 × 100 mm) vzadu uprostřed, kabel pod deskou k zásuvce ve zdi');
        if (p.deska === 'sklopna' && hloubkaBoxu > D) varuj(['elektro', 'deska'], `Zásuvkový blok potřebuje asi ${hloubkaBoxu} mm hloubky v pevném pásu desky, ten má ${D} mm – zvol lištu pod deskou.`);
      }
      let policka0 = null;
      if (policka) {
        const ph = p.polickaHloubka;
        policka0 = yT + p.polickaNad;
        kus('Nabíjecí polička', mP, Sp, ph, { pos: [px0, policka0, 0], size: [Sp, tP, ph] },
          { poznamka: 'u zdi mezi boky, 2 vruty skrz každý bok do čela (předvrtat) nebo kolíky; do přední části drážka 12 × 8 mm na mobily nastojato' });
        elektro.push({ pos: [cx - 150, policka0 + tP, 6], size: [300, 40, 45] });
        kov(p.elektro === 'kombinace' ? 'USB nabíjecí lišta (4 × USB-C/A) na poličku' : 'Zásuvková lišta 2 × 230 V + USB-C na poličku', 1, 'na poličku u zdi, kabel za poličkou a deskou k zásuvce');
        if (p.polickaNad < 280) varuj('polickaNad', `Polička ${p.polickaNad} mm nad deskou je nízko – otevřený displej MacBooku Air má asi 230 mm, ať se o ni neopírá.`);
        if (ph > Dd - 220) varuj(['polickaHloubka', 'hloubkaDesky'], `Polička hluboká ${ph} mm nechává na desce před sebou jen ${cs(Dd - ph)} mm – displej se o ni může opírat.`);
      }
      naznak('Zásuvky (náznak)', ZASUVKA, elektro);

      // --- Háčky zvenku na bocích ---
      const hackyBoxy = [];
      if (p.hackyVne) {
        const n = p.pocetVne;
        for (let i = 0; i < n; i++) {
          const z = D * (i + 0.5) / n;
          hackyBoxy.push(...hacek(0, p.vyskaVne, z, 0, -1), ...hacek(W, p.vyskaVne, z, 0, 1));
        }
        kov('Věšákový háček (kovový nebo dřevěný kolík)', 2 * n, `zvenku na bocích ve výšce ${p.vyskaVne} mm, přišroubovat zevnitř nebo vruty do boku`);
        if (p.vyskaVne > H - 50) varuj(['vyskaVne', 'vyska'], `Háčky zvenku ve výšce ${p.vyskaVne} mm jsou nad rámem.`);
        if (D / n < 70) varuj(['pocetVne', 'hloubka'], `${n} háčky na boku hlubokém ${D} mm jsou moc nahusto – kabáty se nevejdou vedle sebe.`);
      }

      // --- Horní police ---
      let horni = null;
      if (p.horniPolice) {
        horni = yStrop - p.horniOdstup - tP;
        oddily.forEach(([x0, x1]) => kus('Horní police', mP, x1 - x0, D - 10, { pos: [x0, horni, 0], size: [x1 - x0, tP, D - 10] },
          { poznamka: 'na 4 nosičích polic Ø5 nebo vruty skrz bok' }));
        kov('Nosič polic Ø5', 4 * oddily.length, 'horní police');
        if (horni < yT + 450) varuj(['horniOdstup', 'vyska'], `Horní police ve výšce ${cs(horni)} mm je moc nízko nad deskou – zvětši mezeru pod stropem nebo zvyš rám.`);
        if (policka0 !== null && horni < policka0 + tP + 150) varuj(['horniOdstup', 'polickaNad'], 'Horní police je moc blízko nabíjecí poličky.');
      }

      // --- Věšení uvnitř: věšáková lišta s háčky nebo tyč ---
      const [ux0, ux1] = ulozne, Su = ux1 - ux0, yV = p.vyskaVesaku;
      let tyc = [];
      if (p.vesakUvnitr === 'hacky') {
        kus('Věšáková lišta', mL, Su, hl, { pos: [ux0, yV - hl / 2, 0], size: [Su, hl, tl] },
          { poznamka: 'na stojato u zdi, 2 vruty skrz bok do čela' + (p.kotveni ? '; vruty do zdi' : '') });
        listUZdi++;
        const n = Math.max(2, Math.floor((Su - 60) / p.roztecHacku) + 1);
        for (let i = 0; i < n; i++) hackyBoxy.push(...hacek(ux0 + 30 + (Su - 60) * i / (n - 1), yV, tl, 2, 1));
        kov('Věšákový háček (kovový nebo dřevěný kolík)', n, `na věšákovou lištu, rozteč asi ${cs((Su - 60) / (n - 1))} mm`);
        if (horni !== null && yV + hl / 2 > horni - 20) varuj(['vyskaVesaku', 'horniOdstup'], 'Věšáková lišta zasahuje do horní police – sniž ji nebo zvětši mezeru pod stropem.');
      } else if (p.vesakUvnitr === 'tyc') {
        tyc = [{ pos: [ux0, yV - 12.5, D / 2 - 12.5], size: [Su, 25, 25] }];
        kov('Šatní tyč Ø25 (oválná nebo kulatá)', 1, `délka ${cs(Su - 2)} mm (zkrátit), uprostřed hloubky rámu`);
        kov('Držák šatní tyče', 2, 'na vnitřní stranu boku a mezistěny');
        if (Su < 450) varuj(['sirkaSatny', 'vesakUvnitr'], `Do oddílu širokého ${cs(Su)} mm se ramínko (asi 450 mm) podél zdi nevejde – rozšiř oddíl nebo zvol háčky.`);
        if (horni !== null && yV + 60 > horni) varuj(['vyskaVesaku', 'horniOdstup'], 'Nad tyčí musí zbýt aspoň 60 mm na háček ramínka – sniž tyč nebo zvětši mezeru pod stropem.');
        if (yV - 1000 < yDno + (p.botnik * p.roztecBotniku)) varuj(['vyskaVesaku', 'botnik'], 'Kabáty na tyči budou ležet na botech – zvyš tyč nebo uber police botníku.');
      }
      if (!sat && p.vesakUvnitr !== 'zadne' && yV < yT + 350) varuj('vyskaVesaku', `Věšení uvnitř ve výšce ${yV} mm je moc blízko desky – bez šatního oddílu dej lištu výš.`);
      if (!sat && p.vesakUvnitr === 'tyc') varuj(['vesakUvnitr', 'usporadani'], 'Kabáty na tyči by visely přes pracovní desku – tyč dává smysl hlavně v šatním oddílu.');
      naznak('Háčky (náznak)', KOV, hackyBoxy);
      naznak('Šatní tyč (náznak)', CHROM, tyc);

      // --- Botník: police nad dnem ---
      if (p.botnik > 0) {
        const r = p.roztecBotniku;
        for (let i = 1; i <= p.botnik; i++) {
          const y = yDno + i * r - tP;
          const hp = !sat && operkaY !== null ? D - nh - 20 : D - 10;     // pod deskou kratší, ať nenarazí do opěrky
          kus('Police botníku', mP, Su, hp, { pos: [ux0, y, 0], size: [Su, tP, hp] }, { poznamka: 'na 4 nosičích polic Ø5 – výšku jde přestavit' });
        }
        kov('Nosič polic Ø5', 4 * p.botnik, 'botník');
        const vrch = yDno + p.botnik * r;
        if (!sat) {
          if (vrch > spodekDesky - 80) varuj(['botnik', 'roztecBotniku'], `Botník pod deskou sahá do ${cs(vrch)} mm a narazí do lišt nebo konzol pod deskou (od ${cs(spodekDesky)} mm) – uber police nebo zmenši rozteč.`);
          if (operkaY !== null && vrch > operkaY - nt - 150) varuj(['botnik', 'operkaVyska'], 'Horní police botníku je hned pod opěrkou na nohy – boty se tam špatně vkládají.');
          if (p.sezeni === 'stolova') varuj(['usporadani', 'botnik'], 'Botník pod deskou překáží nohám u obyčejné židle – dej botník do šatního oddílu nebo ho uber.');
        }
        if (D < 180) varuj('hloubka', `Do hloubky ${D} mm se boty nevejdou ani podélně se zdí (pár potřebuje asi 180–200 mm).`);
      }

      // --- Kotvení do zdi ---
      if (p.kotveni) kov('Vrut do zdi 6 × 80 + hmoždinka (podle zdi)', 2 * listUZdi, 'přes lišty u zdi – do zdiva hmoždinky, do sádrokartonu kotvy do dutin nebo do profilu');
      else varuj('kotveni', `Rám vysoký ${H} mm a hluboký jen ${D} mm se bez kotvení do zdi převrhne – stačí se opřít o desku nebo pověsit kabát na boční háček. Kotvení zapni v Podrobném nastavení → Rám.`);
      if (H > 2500) varuj('vyska', `Rám vysoký ${H} mm se v předsíni špatně staví nastojato (úhlopříčka ${cs(Math.hypot(H, D))} mm) – změř výšku stropu.`);

      const sez = p.sezeni === 'vlastni' ? 'vlastní výška' : SEZENI[p.sezeni].popis;
      const souhrn = `${W} × ${H} × ${D} mm (Š × V × H) · deska ${yT} mm nad podlahou (${sez}), hloubka ${cs(Dd)} mm · pracovní oddíl ${cs(Sp)} mm`
        + (sat ? ` · šatní oddíl ${cs(Ss)} mm` : '');
      const vysledek = { dily, varovani, souhrn, vykresy, kovani };
      if (p.deska === 'sklopna') vysledek.kloub = ['Sklopit desku', 'Rozložit desku'];
      return vysledek;
    },
  };
})(window.Truhla);
