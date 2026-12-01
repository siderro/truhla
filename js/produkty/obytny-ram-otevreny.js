window.Truhla = window.Truhla || {};

// Obytný rám s otevřeným pravým bokem – pracovní místo u rozvaděče. Varianta obytného rámu do předsíně pro zeď,
// na které je vpravo napevno skříň s jističi: rám má jen strop a levý bok přes celou výšku, vpravo je bočnice
// nízká – od podlahy po spodní plochu pracovní desky (deska na ní leží a kryje její horní hranu). Nad deskou je
// vpravo volno pro skříň s jističi. Pravý konec stropu nenese bok, ale zadní nosné prkno na stojato u zdi,
// přišroubované do zdi (kotvení je tu nutné, ne volitelné). Šatní oddíl může být jen vlevo (za mezistěnou).
// Skříň s jističi je v 3D jen naznačená (`jen3d`) a slouží ke kontrole kolizí se stropem, deskou a lištami.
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
  const ROZTEC_KOTEV = 400;                        // největší rozteč vrutů do zdi na zadním prkně
  const ZASUVKA = '#f2f2f0', KOV = '#4a4a4a', CHROM = '#b8bcc2', ROZVADEC = '#e4e6e8', ROZVADEC_DVIRKA = '#9aa0a6';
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
  const prekryv = (a0, a1, b0, b1) => a0 < b1 && a1 > b0;
  const vrutu = n => `${n} ${n === 1 ? 'vrut' : n >= 2 && n <= 4 ? 'vruty' : 'vrutů'}`;

  T.produkty['obytny-ram-otevreny'] = {
    id: 'obytny-ram-otevreny',
    nazev: 'Obytný rám s otevřeným pravým bokem – pracovní místo u rozvaděče',
    podtitul: 'jen strop a levý bok; vpravo nízká bočnice do výšky desky a nad ní volno pro skříň s jističi; strop nese zadní prkno kotvené do zdi',
    narocnost: 1,
    kategorie: 'predsin',
    predvolby: [{ skupina: 'Materiál a cena', moznosti: [
      { nazev: 'Smrk', popis: 'rám i deska smrková spárovka 27 mm, police 18 mm – nejlevnější, měkčí (deska se otlačí)',
        params: { matRam: SMRK27, matDeska: SMRK27, matPolice: SMRK18, matPrkno: SMRK27 } },
      { nazev: 'Smrk + dubová deska', popis: 'rám a police smrk, pracovní deska a konzola z dubové spárovky 27 mm – odolná tam, kde se pracuje',
        params: { matRam: SMRK27, matDeska: DUB27, matPolice: SMRK18, matPrkno: SMRK27 } },
      { nazev: 'Borovice', popis: 'borovicová spárovka 27/18 mm – levná, víc suků',
        params: { matRam: BOROVICE27, matDeska: BOROVICE27, matPolice: BOROVICE18, matPrkno: BOROVICE27 } },
      { nazev: 'Buk', popis: 'buková spárovka 27/18 mm – tvrdá a odolná',
        params: { matRam: BUK27, matDeska: BUK27, matPolice: BUK18, matPrkno: BUK27 } },
      { nazev: 'Dub', popis: 'dubová spárovka 27/18 mm – nejodolnější a nejdražší',
        params: { matRam: DUB27, matDeska: DUB27, matPolice: DUB18, matPrkno: DUB27 } },
      { nazev: 'Překližka', popis: 'březová vodovzdorná překližka MULTI 21/18 mm – moderní vzhled s vrstvenou hranou, nekroutí se',
        params: { matRam: PREKLIZKA21, matDeska: PREKLIZKA21, matPolice: PREKLIZKA18, matPrkno: PREKLIZKA21 } },
    ] }],
    parametry: [
      { skupina: 'Rozměry', klic: 'sirka', nazev: 'Šířka', napoveda: 'vnější, od levého boku po pravý konec stropu', typ: 'cislo', min: 600, max: 2400, krok: 10, vychozi: 1400 },
      { klic: 'vyska', nazev: 'Výška', napoveda: 'vnější, od podlahy', typ: 'cislo', min: 1500, max: 2700, krok: 10, vychozi: 2000 },
      { klic: 'hloubka', nazev: 'Hloubka rámu', napoveda: 'od zdi', typ: 'cislo', min: 150, max: 400, krok: 5, vychozi: 200 },

      { skupina: 'Uspořádání', klic: 'usporadani', nazev: 'Uspořádání', napoveda: 'pracovní místo je vždy vpravo u otevřeného boku', typ: 'volba', vychozi: 'satna-vlevo',
        moznosti: [['satna-vlevo', 'Šatní oddíl vlevo + pracovní místo vpravo'], ['cely', 'Celý rám = pracovní místo']] },
      { klic: 'sirkaSatny', nazev: 'Šířka šatního oddílu', napoveda: 'světlost', typ: 'cislo', min: 300, max: 900, krok: 10, vychozi: 450, kdyz: p => p.usporadani === 'satna-vlevo' },

      { skupina: 'Pracovní deska', klic: 'sezeni', nazev: 'Sezení u desky', typ: 'volba', vychozi: 'barova',
        moznosti: [['barova', 'Barová stolička – deska 105 cm'], ['pult', 'Pultová stolička – deska 92 cm'], ['stolova', 'Obyčejná židle – deska 75 cm'], ['vlastni', 'Vlastní výška desky']] },
      { klic: 'vyskaDesky', nazev: 'Výška desky', napoveda: 'horní plocha = horní hrana nízkého boku + deska', typ: 'cislo', min: 650, max: 1200, krok: 5, vychozi: 1050, kdyz: p => p.sezeni === 'vlastni' },
      { klic: 'deska', nazev: 'Deska', typ: 'volba', vychozi: 'pevna',
        moznosti: [['pevna', 'Pevná, přesahuje rám – vlevo konzola, vpravo nese nízký bok'], ['sklopna', 'Sklopná – přední díl se sklopí dolů'], ['vramu', 'Jen v hloubce rámu (odkládací pult)']] },
      { klic: 'hloubkaDesky', nazev: 'Hloubka desky', napoveda: 'od zdi; nízký bok je stejně hluboký', typ: 'cislo', min: 250, max: 600, krok: 10, vychozi: 400, kdyz: p => p.deska !== 'vramu' },
      { klic: 'operka', nazev: 'Opěrka na nohy', napoveda: 'hranol vpředu mezi mezistěnou (bokem) a nízkým bokem', typ: 'prepinac', vychozi: true, kdyz: p => p.sezeni !== 'stolova' },

      { skupina: 'Skříň s jističi', klic: 'jistice', nazev: 'Zobrazit skříň s jističi', napoveda: 'náznak v 3D + kontrola, že ji rám nezakryje', typ: 'prepinac', vychozi: true },
      { klic: 'jisticeStena', nazev: 'Skříň je na', typ: 'volba', vychozi: 'zadni', kdyz: p => p.jistice,
        moznosti: [['zadni', 'Zadní zdi – nad deskou vpravo'], ['bocni', 'Boční zdi vpravo – rám se jí dotýká pravým koncem']] },
      { klic: 'jisticeX', nazev: 'Levá hrana skříně od pravého konce rámu', napoveda: 'záporně = skříň zasahuje nad desku, kladně = je vpravo vedle rámu', typ: 'cislo', min: -1500, max: 1000, krok: 10, vychozi: -150,
        kdyz: p => p.jistice && p.jisticeStena === 'zadni' },
      { klic: 'jisticeZ', nazev: 'Skříň od zadní zdi', napoveda: 'na boční zdi, k bližší hraně skříně', typ: 'cislo', min: 0, max: 1500, krok: 10, vychozi: 50,
        kdyz: p => p.jistice && p.jisticeStena === 'bocni' },
      { klic: 'jisticeSpodek', nazev: 'Spodní hrana skříně od podlahy', typ: 'cislo', min: 300, max: 2500, krok: 10, vychozi: 1250, kdyz: p => p.jistice },
      { klic: 'jisticeSirka', nazev: 'Šířka skříně', typ: 'cislo', min: 150, max: 1200, krok: 10, vychozi: 350, kdyz: p => p.jistice },
      { klic: 'jisticeVyska', nazev: 'Výška skříně', typ: 'cislo', min: 150, max: 1500, krok: 10, vychozi: 500, kdyz: p => p.jistice },
      { klic: 'jisticeHloubka', nazev: 'Hloubka skříně', napoveda: 'kolik trčí ze zdi', typ: 'cislo', min: 20, max: 300, krok: 5, vychozi: 110, kdyz: p => p.jistice },

      { skupina: 'Elektřina', klic: 'elektro', nazev: 'Zásuvky a nabíjení', typ: 'volba', vychozi: 'lista',
        moznosti: [['lista', 'Zásuvková lišta pod deskou + průchodka'], ['box', 'Vestavný zásuvkový blok v desce'], ['policka', 'Nabíjecí polička nad deskou'],
          ['kombinace', 'Lišta pod deskou + nabíjecí polička'], ['zadne', 'Bez elektřiny']] },

      { skupina: 'Věšáky a ukládání', klic: 'hackyVne', nazev: 'Háčky zvenku na levém boku', typ: 'prepinac', vychozi: true },
      { klic: 'pocetVne', nazev: 'Háčků na levém boku', typ: 'cislo', min: 1, max: 4, krok: 1, vychozi: 2, jednotka: 'ks', kdyz: p => p.hackyVne },
      { klic: 'vesakUvnitr', nazev: 'Věšení uvnitř', napoveda: 've šatním oddílu, jinak nad deskou (tyč jen v šatním oddílu)', typ: 'volba', vychozi: 'hacky',
        moznosti: [['hacky', 'Věšáková lišta s háčky'], ['tyc', 'Tyč na ramínka (podél zdi)'], ['zadne', 'Nic']] },
      { klic: 'botnik', nazev: 'Botník – polic nad dnem', napoveda: 've šatním oddílu, jinak pod deskou', typ: 'cislo', min: 0, max: 3, krok: 1, vychozi: 1, jednotka: 'ks' },
      { klic: 'horniPolice', nazev: 'Horní police v šatním oddílu', napoveda: 'nad pracovním místem nejde – vpravo chybí bok', typ: 'prepinac', vychozi: true, kdyz: p => p.usporadani === 'satna-vlevo' },

      { skupina: 'Rám', pokrocile: true, klic: 'spoj', nazev: 'Spoj boků se stropem a dnem', typ: 'volba', vychozi: 'konfirmaty',
        moznosti: [['konfirmaty', 'Konfirmáty 7 × 50 – rozebíratelné'], ['koliky', 'Kolíky Ø8 + lepidlo – neviditelné'], ['vruty', 'Vruty zvenku + zátky']] },
      { pokrocile: true, klic: 'sokl', nazev: 'Výška soklu', napoveda: 'dno nad podlahou', typ: 'cislo', min: 0, max: 150, krok: 5, vychozi: 60 },
      { pokrocile: true, klic: 'prknoVyska', nazev: 'Výška zadního prkna pod stropem', napoveda: 'na stojato u zdi, nese pravý konec stropu', typ: 'cislo', min: 80, max: 250, krok: 5, vychozi: 120 },

      { skupina: 'Pracovní deska', pokrocile: true, klic: 'konzolaVyska', nazev: 'Výška konzoly', typ: 'cislo', min: 150, max: 400, krok: 5, vychozi: 250, kdyz: p => p.deska === 'pevna' },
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
      { pokrocile: true, klic: 'horniOdstup', nazev: 'Horní police pod stropem', napoveda: 'mezera', typ: 'cislo', min: 150, max: 500, krok: 5, vychozi: 250, kdyz: p => p.usporadani === 'satna-vlevo' && p.horniPolice },

      { skupina: 'Materiál', pokrocile: true, klic: 'matRam', nazev: 'Boky, strop, dno, mezistěna', typ: 'material', vychozi: SMRK27 },
      { pokrocile: true, klic: 'matPrkno', nazev: 'Zadní prkno pod stropem', napoveda: 'nosné – stejně silné jako rám', typ: 'material', vychozi: SMRK27 },
      { pokrocile: true, klic: 'matDeska', nazev: 'Pracovní deska a konzola', typ: 'material', vychozi: SMRK27 },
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
      const mL = mat(p.matLista, 'lišty u zdi'), mN = mat(p.matNosna, 'nosné lišty'), mZ = mat(p.matPrkno, 'zadní prkno');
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
      // kování, elektro a skříň s jističi jen do 3D (barva místo materiálu), do kusovníku a nářezu nejdou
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
      const tz = mZ.tloustka, hz = p.prknoVyska;       // zadní nosné prkno pod stropem: tloušťka od zdi, výška
      const sokl = p.sokl >= 20 ? p.sokl : 0;
      if (p.sokl > 0 && !sokl) varuj('sokl', `Sokl ${p.sokl} mm je moc nízký – dno leží na podlaze bez soklu.`);
      const yDno = sokl + t, yStrop = H - t, yPrkno = yStrop - hz;

      // --- Pracovní deska: výška určuje i nízký pravý bok ---
      const yT = p.sezeni === 'vlastni' ? p.vyskaDesky : SEZENI[p.sezeni].vyska;
      const td = mD.tloustka, yD0 = yT - td;
      const Dd = p.deska === 'vramu' ? D : Math.max(D, p.hloubkaDesky);
      const Db = p.deska === 'pevna' ? Dd : D;         // hloubka nízkého boku: pod pevnou deskou stejně hluboký jako deska

      // --- Oddíly: [x0, x1] světlost; pracovní místo je vždy vpravo u nízkého boku ---
      const satna = p.usporadani === 'satna-vlevo';
      const Ss = satna ? p.sirkaSatny : 0;
      const Sp = W - 2 * t - (satna ? Ss + t : 0);      // světlost pracovního místa (mezi mezistěnou/bokem a nízkým bokem)
      let prac, sat = null, xMez = null;
      if (!satna) prac = [t, W - t];
      else { sat = [t, t + Ss]; xMez = t + Ss; prac = [xMez + t, W - t]; }
      if (Sp < 300) {
        varuj(['sirka', 'sirkaSatny'], `Na pracovní místo zbývá jen ${cs(Sp)} mm – rozšiř rám nebo zuž šatní oddíl.`);
        return { dily, varovani, souhrn: `${W} × ${H} × ${D} mm – pracovní místo se nevejde`, vykresy: [], kovani };
      }
      if (Sp < 600) varuj(['sirka', 'sirkaSatny'], `Pracovní místo široké ${cs(Sp)} mm je na sezení těsné – doporučeno aspoň 600 mm (kolena, lokty).`);
      const oddily = [prac].concat(sat ? [sat] : []);
      const ulozne = sat || prac;                       // oddíl pro věšení uvnitř a botník
      const [px0, px1] = prac;

      // --- Rám: levý bok přes celou výšku, strop přes celou šířku, dno a sokl mezi levým a nízkým pravým bokem ---
      const spoj = { konfirmaty: 'konfirmáty 7 × 50 skrz bok do čela', koliky: 'kolíky Ø8 × 35 + lepidlo', vruty: 'vruty 5 × 60 zvenku skrz bok, zahloubit a zakrýt zátkami' }[p.spoj];
      const nosice = p.botnik > 0 && !sat ? '; řada otvorů Ø5 pro nosiče polic botníku' : '';
      kus('Bok levý', mR, H, D, { pos: [0, 0, 0], size: [t, H, D] },
        { poznamka: `přes celou výšku; strop a dno do něj – ${spoj}${p.botnik > 0 && sat ? '; řada otvorů Ø5 pro nosiče polic botníku' : nosice}` });
      kus('Bok pravý – nízký', mR, yD0, Db, { pos: [W - t, 0, 0], size: [t, yD0, Db] },
        { poznamka: `od podlahy po spodní plochu desky (${cs(yD0)} mm), hloubka ${Db === D ? 'jako rám' : 'jako deska – nese její přesah'}; deska na něm leží – 3 kolíky Ø8 × 35 + lepidlo do horní hrany; dno do něj ${spoj}${nosice}` });
      kus('Strop', mR, W - t, D, { pos: [t, yStrop, 0], size: [W - t, t, D] },
        { poznamka: `vlevo do boku ${spoj}; po celé délce leží na zadním prkně u zdi – shora ${vrutu(Math.max(3, Math.ceil((W - t) / 250)))} 4,5 × 50 do jeho horní hrany; pravý konec je volný, nese ho jen prkno` });
      kus('Dno', mR, W - 2 * t, D, { pos: [t, sokl, 0], size: [W - 2 * t, t, D] }, { poznamka: `mezi levý a nízký bok${sokl ? ' na soklu' : ' na podlaze'}, ${spoj}; zároveň spodní police na boty` });
      if (sokl) {
        kus('Sokl', mR, W - 2 * t, sokl, { pos: [t, 0, D - 20 - t], size: [W - 2 * t, sokl, t] }, { poznamka: 'přední, ustoupený 20 mm za líc rámu; přišroubovat shora skrz dno' });
        kus('Sokl', mR, W - 2 * t, sokl, { pos: [t, 0, 0], size: [W - 2 * t, sokl, t] }, { poznamka: 'zadní u zdi' });
      }
      if (satna) kus('Mezistěna', mR, yStrop - yDno, D, { pos: [xMez, yDno, 0], size: [t, yStrop - yDno, D] },
        { poznamka: `mezi stropem a dnem, ${p.spoj === 'koliky' ? 'kolíky Ø8 + lepidlo' : 'vruty 5 × 60 skrz strop a dno'}; vlevo od ní šatní oddíl, vpravo pracovní místo` });
      const naSpoj = D >= 300 ? 3 : 2;
      const spojuBok = 3;                               // levý bok – strop, levý bok – dno, nízký bok – dno
      if (p.spoj === 'konfirmaty') kov('Konfirmát 7 × 50 + krytka', spojuBok * naSpoj, 'boky se stropem a dnem; předvrtat stupňovitým vrtákem');
      if (p.spoj === 'koliky') kov('Kolík Ø8 × 35 (buk)', (spojuBok + (satna ? 2 : 0)) * (naSpoj + 1), 'boky a mezistěna se stropem a dnem, lepit');
      if (p.spoj === 'vruty') kov('Vrut 5 × 60 + dřevěná zátka Ø10', spojuBok * naSpoj, 'zahloubit, zátky zalepit a zabrousit');
      else if (satna) kov('Vrut 5 × 60', 2 * naSpoj, 'mezistěna skrz strop a dno');
      kov('Kolík Ø8 × 35 (buk)', 3, 'deska na horní hranu nízkého boku, lepit');
      if (sokl) kov('Vrut 4 × 40', 2 * Math.max(3, Math.ceil((W - 2 * t) / 300)), 'sokly přišroubovat shora skrz dno');

      // --- Zadní nosné prkno pod stropem: v každém oddílu, kotvené do zdi; vpravo nese volný konec stropu ---
      let kotev = 0, listUZdi = 0;
      oddily.forEach(([x0, x1]) => {
        const kotevni = Math.max(x1 === px1 ? 3 : 2, Math.ceil((x1 - x0) / ROZTEC_KOTEV) + 1);
        kotev += kotevni;
        const konecVpravo = x1 === px1;
        kus('Zadní prkno pod stropem', mZ, x1 - x0 + (konecVpravo ? t : 0), hz, { pos: [x0, yPrkno, 0], size: [x1 - x0 + (konecVpravo ? t : 0), hz, tz] },
          { poznamka: `na stojato u zdi pod stropem, vlevo 2 vruty skrz ${x0 === t ? 'bok' : 'mezistěnu'} do čela (předvrtat); ${vrutu(kotevni)} 6 × 80 + hmoždinky do zdi po max. ${ROZTEC_KOTEV} mm`
            + (konecVpravo ? `, poslední max. 100 mm od pravého konce – prkno tu nese strop místo boku, pravý konec v líci se stropem (${cs(W)} mm)` : '') });
      });
      kov('Vrut 4,5 × 50', Math.max(3, Math.ceil((W - t) / 250)), 'strop shora do zadního prkna');
      if (D >= 300) varuj('hloubka', `Strop hluboký ${D} mm bez pravého boku: na pravý konec dej zespodu kovovou konzolu do zdi nebo zmenši hloubku rámu – zadní prkno drží strop hlavně u zdi.`);
      if (hz < 100 && W - (satna ? xMez + t : t) > 900) varuj('prknoVyska', `Zadní prkno vysoké jen ${hz} mm nese ${cs(W - (satna ? xMez + t : t))} mm stropu bez pravého boku – dej ho aspoň 120 mm.`);

      // --- Pracovní deska: vlevo mezi mezistěnu (bok), vpravo leží na nízkém boku a kryje jeho horní hranu ---
      const Sd = Sp + t;                               // délka desky: světlost + tloušťka nízkého boku
      if (p.sezeni === 'vlastni' && yT > 800 && yT < 880) varuj(['vyskaDesky', 'sezeni'], `Deska ve výšce ${yT} mm je moc vysoko na židli a moc nízko na barovou stoličku – na židli 72–76 cm, na pultovou stoličku 90–95 cm, na barovou 100–110 cm.`);
      if (Dd < 350) varuj(p.deska === 'vramu' ? ['deska', 'hloubkaDesky'] : 'hloubkaDesky', `Na desce hluboké ${cs(Dd)} mm se s MacBookem Air (hloubka ${MACBOOK} mm) nedá pohodlně psát – zápěstí nemají kde ležet; na práci aspoň 350–400 mm. `
        + (p.deska === 'vramu'
          ? 'Deska je teď jen v hloubce rámu – v Provedení → Deska přepni na „Pevná, přesahuje rám“ nebo „Sklopná“, pod ní se objeví pole Hloubka desky.'
          : 'Zvětši ji v Provedení → Hloubka desky (pod volbou Deska).'));
      if (p.deska !== 'vramu' && p.hloubkaDesky < D) varuj(['hloubkaDesky', 'hloubka'], `Hloubka desky ${p.hloubkaDesky} mm je menší než hloubka rámu – deska počítána v hloubce rámu ${D} mm.`);
      kus('Zadní nosná lišta pod deskou', mL, Sp, hl, { pos: [px0, yD0 - hl, 0], size: [Sp, hl, tl] },
        { poznamka: `na stojato u zdi těsně pod deskou mezi ${satna ? 'mezistěnou' : 'bokem'} a nízkým bokem, 2 vruty skrz každý do čela; 2 vruty 6 × 80 do zdi – nese zadní hranu desky` });
      listUZdi++;
      let spodekDesky = yD0 - hl;                       // nejnižší díl pod deskou (pro kontrolu botníku)
      const vykresy = [];
      const levy = satna ? 'mezistěny' : 'levého boku';
      if (p.deska === 'pevna') {
        // konzola jen vlevo: deska stojící na hraně podél mezistěny (boku), šikmá hrana dole vpředu; vpravo nese přesah nízký bok
        const hK = p.konzolaVyska, Lk = Dd - tl - 30, z0 = tl;
        const dz = Lk - RYSKA, dy = hK - RYSKA, y1 = yD0 - hK, z1 = z0 + RYSKA;
        const rez = [[0, -dz, dy, dy * z1 - dz * y1]];
        kus('Konzola', mD, Lk, hK, { pos: [px0, yD0 - hK, z0], size: [td, hK, Lk], rez },
          { poznamka: `na hranu k pravé straně ${levy}, šikmá hrana dole vpředu (viz výkres); lepit + 4 vruty 5 × 50 skrz ${satna ? 'mezistěnu' : 'bok'}` });
        spodekDesky = Math.min(spodekDesky, yD0 - hK);
        const uvnitr = D - z0, venku = Dd - D;
        if (venku > 1.5 * uvnitr) varuj(['hloubka', 'hloubkaDesky'], `Deska přesahuje rám o ${cs(venku)} mm, ale konzola je přišroubovaná jen na ${cs(uvnitr)} mm – vlevo by se při opření vylamovala; prohlub rám nebo zmenši hloubku desky.`);
        if (hK < 0.5 * venku) varuj('konzolaVyska', `Konzola vysoká ${hK} mm je na přesah ${cs(venku)} mm nízká – dej ji aspoň ${Math.ceil(venku / 2 / 10) * 10} mm.`);
        kus('Pracovní deska', mD, Sd, Dd, { pos: [px0, yD0, 0], size: [Sd, td, Dd] },
          { poznamka: `vlevo doráží na ${satna ? 'mezistěnu' : 'bok'}, vpravo leží na nízkém boku v líci s jeho vnější plochou; ${cs(Dd - D)} mm přes přední líc rámu; zespodu vruty 4 × 40 přes konzolu a zadní lištu, na nízký bok 3 kolíky Ø8 + lepidlo` });
        kov('Vrut 5 × 50', 4, 'konzola skrz mezistěnu nebo bok, lepit');
        // výkres konzoly: x po horní hraně od zdi, y od spodní plošky
        const alfa = Math.atan2(dy, dz);
        vykresy.push({
          nazev: 'Konzola pod desku (pohled z boku)', ks: 1, W: Lk, H: hK, barva: mD.barva,
          odpad: [{ pts: [[RYSKA, 0], [Lk, 0], [Lk, hK - RYSKA]] }], dlaby: [], vyrezu: 0, dlabu: 0, sikmych: 1,
          uhly: [{ x: RYSKA, y: 0, od: 0, do: alfa * 180 / Math.PI, text: st(alfa) }],
          detail: { w: Lk, h: hK }, detailPopis: 'Celá konzola – vlevo zadní hrana k zdi, nahoře hrana pod deskou',
          kotyX: [0, RYSKA, Lk], kotyY: [0, hK - RYSKA, hK],
          kde: `pod pracovní deskou u pravé strany ${levy}; zadní část (u zdi) je přišroubovaná, přední nese levý přesah desky – vpravo přesah nese nízký bok, konzola tam není`,
          postup: [
            `Přířez ${cs(Lk)} × ${hK} mm, vlákno po délce (vodorovně pod deskou).`,
            `Na spodní hraně odměř od zadního rohu ${RYSKA} mm, na přední hraně od horního rohu ${hK - RYSKA} mm dolů (zbyde ${RYSKA} mm svislé plošky). Body spoj ryskou.`,
            'Řež přímočarou nebo okružní pilou v odpadu těsně vedle rysky, hranu dorovnej hoblíkem a srazit hrany.',
          ],
          popis: [
            `Šikmá hrana svírá se spodní ploškou ${st(alfa)}; plošky ${RYSKA} mm na koncích jsou proti odštípnutí a otlačení.`,
            `Konzolu přilož k ${levy === 'mezistěny' ? 'pravé straně mezistěny' : 'vnitřní straně levého boku'}, horní hrana v rovině ${cs(yD0)} mm od podlahy, zadní konec u zadní nosné lišty. Lepit a 4 vruty 5 × 50 z druhé strany do části uvnitř rámu (${cs(D - tl)} mm).`,
          ],
          tabulky: [{ nazev: 'Nastavení řezu', sloupce: SLOUPCE_REZU, radky: [
            ['Šikmá hrana', `${st(alfa)} od spodní plošky`, 'přímočará / okružní podél rysky', `na spodní hraně ${RYSKA} mm od zadního rohu, na přední hraně ${hK - RYSKA} mm od horního rohu`]] }],
        });
      } else {
        // boční nosná lišta jen vlevo; vpravo deska leží na nízkém boku
        const Ln = D - tl - 20;
        kus('Boční nosná lišta pod deskou', mN, Ln, nh, { pos: [px0, yD0 - nh, tl], size: [nt, nh, Ln] },
          { poznamka: `na stojato k pravé straně ${levy}, lepit + 3 vruty 5 × 70 skrz lištu` });
        kov('Vrut 5 × 70', 3, 'boční nosná lišta do mezistěny nebo boku');
        if (p.deska === 'sklopna') {
          const Dk = Dd - D;
          kus('Pracovní deska – pevný pás', mD, Sd, D, { pos: [px0, yD0, 0], size: [Sd, td, D] },
            { poznamka: 'v hloubce rámu, vlevo doráží na mezistěnu (bok), vpravo leží na nízkém boku; zespodu přišroubovat přes nosné lišty, na nízký bok kolíky; na přední hraně zespodu panty' });
          if (Dk >= 50) {
            kus('Pracovní deska – sklopný díl', mD, Sd, Dk, { pos: [px0, yD0, D], size: [Sd, td, Dk], pant: { y: yD0, z: D, uhel: -90 } },
              { poznamka: 'na pantech zespodu přes spáru, sklápí se dolů před rám i před nízký bok; v rozloženém stavu ho drží 2 lomené vzpěry' });
            kov('Pant pro sklopnou desku (stolový, zespodu přes spáru)', Sd > 900 ? 3 : 2, 'nebo jeden klavírový pant na celou šířku');
            kov('Lomená sklopná vzpěra (sekretářová), nosnost ≥ 15 kg', 2, 'vlevo na mezistěnu (bok), vpravo na vnitřní stranu nízkého boku, zespodu ke sklopnému dílu');
            if (Dk > yD0 - 50) varuj(['hloubkaDesky', 'hloubka'], `Sklopný díl ${cs(Dk)} mm by po sklopení narazil do podlahy.`);
          } else varuj(['hloubkaDesky', 'deska'], 'Sklopný díl je užší než 50 mm – deska je celá v rámu.');
        } else {
          kus('Pracovní deska', mD, Sd, D, { pos: [px0, yD0, 0], size: [Sd, td, D] },
            { poznamka: 'v hloubce rámu, vlevo doráží na mezistěnu (bok), vpravo leží na nízkém boku; zespodu přišroubovat přes nosné lišty, na nízký bok kolíky' });
        }
        spodekDesky = Math.min(spodekDesky, yD0 - nh);
      }
      kov('Vrut 4 × 40', Math.max(2, Math.ceil(Sp / 300)) + 2, 'deska zespodu přes lišty a konzolu');

      // --- Opěrka na nohy ---
      let operkaY = null;
      if (p.sezeni !== 'stolova' && p.operka) {
        operkaY = p.operkaVyska;
        kus('Opěrka na nohy', mN, Sp, nh, { pos: [px0, operkaY - nt, D - nh - 10], size: [Sp, nt, nh] },
          { poznamka: `na plocho vpředu mezi ${satna ? 'mezistěnou' : 'bokem'} a nízkým bokem, 2 vruty 5 × 70 skrz každý do čela (předvrtat) nebo kolíky` });
        kov('Vrut 5 × 70', 4, 'opěrka na nohy skrz bok a mezistěnu');
        const sedak = yT - 300;
        if (operkaY > sedak - 300) varuj('operkaVyska', `Opěrka ve výšce ${operkaY} mm je moc blízko sedáku (asi ${sedak} mm) – kolena budou nahoře; dej ji níž.`);
      }

      // --- Elektřina ---
      const cx = (px0 + px1) / 2;
      const lista = p.elektro === 'lista' || p.elektro === 'kombinace', policka = p.elektro === 'policka' || p.elektro === 'kombinace';
      const elektro = [];
      if (lista) {
        elektro.push({ pos: [cx - 160, yD0 - 42, tl + 4], size: [320, 40, 45] });
        elektro.push({ pos: [px0 + 80, yT, 30], size: [60, 2, 60] });      // průchodka vzadu vlevo (vpravo bývá rozvaděč)
        kov('Zásuvková lišta 3–4 × 230 V + USB-C (≥ 30 W), s vypínačem, přívod 3 m', 1, 'zespodu na desku k zadní liště, kabel podél mezistěny nebo boku k zásuvce ve zdi');
        kov('Průchodka kabelů Ø60 do desky', 1, `vzadu vlevo, otvor Ø60 vrtat korunkou${p.deska === 'sklopna' ? ' v pevném pásu' : ''}`);
        kov('Příchytka kabelů', 6, 'pod deskou a po boku');
      }
      if (p.elektro === 'box') {
        const hloubkaBoxu = 30 + 110;
        elektro.push({ pos: [cx - 130, yT - 70, 30], size: [260, 72, 110] });
        kov('Vestavný zásuvkový blok do desky 2 × 230 V + USB-A/USB-C', 1, 'výřez podle výrobce (asi 250 × 100 mm) vzadu uprostřed, kabel pod deskou k zásuvce ve zdi');
        if (p.deska === 'sklopna' && hloubkaBoxu > D) varuj(['elektro', 'deska'], `Zásuvkový blok potřebuje asi ${hloubkaBoxu} mm hloubky v pevném pásu desky, ten má ${D} mm – zvol lištu pod deskou.`);
      }
      let policka0 = null;
      const ph = p.polickaHloubka;
      if (policka) {
        policka0 = yT + p.polickaNad;
        kus('Nabíjecí polička', mP, Sp, ph, { pos: [px0, policka0, 0], size: [Sp, tP, ph] },
          { poznamka: `u zdi, vlevo 2 vruty skrz ${satna ? 'mezistěnu' : 'bok'} do čela (předvrtat); vpravo není bok – zespodu 2 vruty 6 × 80 šikmo do zdi nebo kovová konzolka; do přední části drážka 12 × 8 mm na mobily nastojato` });
        elektro.push({ pos: [cx - 150, policka0 + tP, 6], size: [300, 40, 45] });
        kov(p.elektro === 'kombinace' ? 'USB nabíjecí lišta (4 × USB-C/A) na poličku' : 'Zásuvková lišta 2 × 230 V + USB-C na poličku', 1, 'na poličku u zdi, kabel za poličkou a deskou k zásuvce');
        kov('Vrut do zdi 6 × 80 + hmoždinka (podle zdi)', 2, 'pravý konec nabíjecí poličky');
        if (p.polickaNad < 280) varuj('polickaNad', `Polička ${p.polickaNad} mm nad deskou je nízko – otevřený displej MacBooku Air má asi 230 mm, ať se o ni neopírá.`);
        if (ph > Dd - 220) varuj(['polickaHloubka', 'hloubkaDesky'], `Polička hluboká ${ph} mm nechává na desce před sebou jen ${cs(Dd - ph)} mm – displej se o ni může opírat.`);
      }
      naznak('Zásuvky (náznak)', ZASUVKA, elektro);

      // --- Háčky zvenku: jen na levém boku (vpravo bok nad deskou není) ---
      const hackyBoxy = [];
      if (p.hackyVne) {
        const n = p.pocetVne;
        for (let i = 0; i < n; i++) hackyBoxy.push(...hacek(0, p.vyskaVne, D * (i + 0.5) / n, 0, -1));
        kov('Věšákový háček (kovový nebo dřevěný kolík)', n, `zvenku na levém boku ve výšce ${p.vyskaVne} mm, přišroubovat zevnitř nebo vruty do boku`);
        if (p.vyskaVne > H - 50) varuj(['vyskaVne', 'vyska'], `Háčky zvenku ve výšce ${p.vyskaVne} mm jsou nad rámem.`);
        if (D / n < 70) varuj(['pocetVne', 'hloubka'], `${n} háčky na boku hlubokém ${D} mm jsou moc nahusto – kabáty se nevejdou vedle sebe.`);
      }

      // --- Horní police: jen v šatním oddílu (nad pracovním místem chybí pravá opora) ---
      let horni = null;
      if (satna && p.horniPolice) {
        horni = yStrop - p.horniOdstup - tP;
        kus('Horní police', mP, Ss, D - 10, { pos: [sat[0], horni, 0], size: [Ss, tP, D - 10] },
          { poznamka: 'v šatním oddílu na 4 nosičích polic Ø5 nebo vruty skrz bok a mezistěnu; pod zadním prknem' });
        kov('Nosič polic Ø5', 4, 'horní police');
        if (horni + tP > yPrkno - 20) varuj('horniOdstup', `Horní police ve výšce ${cs(horni)} mm naráží do zadního prkna pod stropem (od ${cs(yPrkno)} mm) – zvětši mezeru pod stropem.`);
      }

      // --- Věšení uvnitř: věšáková lišta s háčky nebo tyč (tyč jen v šatním oddílu) ---
      const [ux0, ux1] = ulozne, Su = ux1 - ux0, yV = p.vyskaVesaku;
      let vesak = p.vesakUvnitr, tyc = [];
      if (vesak === 'tyc' && !sat) { vesak = 'hacky'; varuj(['vesakUvnitr', 'usporadani'], 'Tyč na ramínka potřebuje držák na obou stranách a nad pracovním místem vpravo bok není – místo tyče je věšáková lišta s háčky. Tyč dej do šatního oddílu vlevo.'); }
      if (vesak === 'hacky') {
        kus('Věšáková lišta', mL, Su, hl, { pos: [ux0, yV - hl / 2, 0], size: [Su, hl, tl] },
          { poznamka: `na stojato u zdi, vlevo 2 vruty skrz ${ux0 === t ? 'bok' : 'mezistěnu'} do čela; ${sat ? 'vpravo 2 vruty skrz mezistěnu do čela; ' : 'pravý konec je volný u nízkého boku; '}vruty 6 × 80 do zdi` });
        listUZdi++;
        const n = Math.max(2, Math.floor((Su - 60) / p.roztecHacku) + 1);
        for (let i = 0; i < n; i++) hackyBoxy.push(...hacek(ux0 + 30 + (Su - 60) * i / (n - 1), yV, tl, 2, 1));
        kov('Věšákový háček (kovový nebo dřevěný kolík)', n, `na věšákovou lištu, rozteč asi ${cs((Su - 60) / (n - 1))} mm`);
        if (horni !== null && yV + hl / 2 > horni - 20) varuj(['vyskaVesaku', 'horniOdstup'], 'Věšáková lišta zasahuje do horní police – sniž ji nebo zvětši mezeru pod stropem.');
        if (yV + hl / 2 > yPrkno - 20) varuj(['vyskaVesaku', 'prknoVyska'], `Věšáková lišta ve výšce ${yV} mm naráží do zadního prkna pod stropem (od ${cs(yPrkno)} mm) – sniž ji.`);
      } else if (vesak === 'tyc') {
        tyc = [{ pos: [ux0, yV - 12.5, D / 2 - 12.5], size: [Su, 25, 25] }];
        kov('Šatní tyč Ø25 (oválná nebo kulatá)', 1, `délka ${cs(Su - 2)} mm (zkrátit), uprostřed hloubky rámu`);
        kov('Držák šatní tyče', 2, 'na vnitřní stranu boku a mezistěny');
        if (Su < 450) varuj(['sirkaSatny', 'vesakUvnitr'], `Do oddílu širokého ${cs(Su)} mm se ramínko (asi 450 mm) podél zdi nevejde – rozšiř oddíl nebo zvol háčky.`);
        if (horni !== null && yV + 60 > horni) varuj(['vyskaVesaku', 'horniOdstup'], 'Nad tyčí musí zbýt aspoň 60 mm na háček ramínka – sniž tyč nebo zvětši mezeru pod stropem.');
        if (yV - 1000 < yDno + (p.botnik * p.roztecBotniku)) varuj(['vyskaVesaku', 'botnik'], 'Kabáty na tyči budou ležet na botech – zvyš tyč nebo uber police botníku.');
      }
      if (!sat && vesak !== 'zadne' && yV < yT + 350) varuj('vyskaVesaku', `Věšení uvnitř ve výšce ${yV} mm je moc blízko desky – bez šatního oddílu dej lištu výš.`);
      naznak('Háčky (náznak)', KOV, hackyBoxy);
      naznak('Šatní tyč (náznak)', CHROM, tyc);

      // --- Botník: police nad dnem ---
      if (p.botnik > 0) {
        const r = p.roztecBotniku;
        for (let i = 1; i <= p.botnik; i++) {
          const y = yDno + i * r - tP;
          const hp = !sat && operkaY !== null ? D - nh - 20 : D - 10;     // pod deskou kratší, ať nenarazí do opěrky
          kus('Police botníku', mP, Su, hp, { pos: [ux0, y, 0], size: [Su, tP, hp] },
            { poznamka: `na 4 nosičích polic Ø5 ${sat ? 'v boku a mezistěně' : 'v mezistěně (boku) a nízkém boku'} – výšku jde přestavit` });
        }
        kov('Nosič polic Ø5', 4 * p.botnik, 'botník');
        const vrch = yDno + p.botnik * r;
        if (!sat) {
          if (vrch > spodekDesky - 80) varuj(['botnik', 'roztecBotniku'], `Botník pod deskou sahá do ${cs(vrch)} mm a narazí do lišt nebo konzoly pod deskou (od ${cs(spodekDesky)} mm) – uber police nebo zmenši rozteč.`);
          if (operkaY !== null && vrch > operkaY - nt - 150) varuj(['botnik', 'operkaVyska'], 'Horní police botníku je hned pod opěrkou na nohy – boty se tam špatně vkládají.');
          if (p.sezeni === 'stolova') varuj(['usporadani', 'botnik'], 'Botník pod deskou překáží nohám u obyčejné židle – dej botník do šatního oddílu nebo ho uber.');
        }
        if (D < 180) varuj('hloubka', `Do hloubky ${D} mm se boty nevejdou ani podélně se zdí (pár potřebuje asi 180–200 mm).`);
      }

      // --- Skříň s jističi: náznak + kontrola, že ji rám nezakryje ---
      let jisticeText = '';
      if (p.jistice) {
        const sJ = p.jisticeSirka, vJ = p.jisticeVyska, hJ = p.jisticeHloubka, by0 = p.jisticeSpodek, by1 = by0 + vJ;
        const skrin = [];
        if (p.jisticeStena === 'zadni') {
          const bx0 = W + p.jisticeX, bx1 = bx0 + sJ;
          skrin.push({ pos: [bx0, by0, 0], size: [sJ, vJ, hJ] }, { pos: [bx0 + 15, by0 + 15, hJ], size: [sJ - 30, vJ - 30, 3] });
          const nadRamem = prekryv(bx0, bx1, 0, W);
          if (nadRamem) {
            if (by1 > yPrkno - 20) varuj(['vyska', 'jisticeX'], `Skříň s jističi sahá do ${cs(by1)} mm a zasahuje do zadního prkna a stropu (od ${cs(yPrkno)} mm) – zvyš rám, nebo ho posuň doleva (skříň vpravo mimo rám).`);
            if (by0 < yT + 50) varuj([p.sezeni === 'vlastni' ? 'vyskaDesky' : 'sezeni', 'jisticeX'], `Spodní hrana skříně ${cs(by0)} mm je pod horní plochou desky nebo těsně nad ní (${cs(yT)} mm) – deska a nízký bok by skříň zakryly; sniž desku, nebo rám posuň doleva.`);
            if (bx0 < px0) varuj(['sirkaSatny', 'jisticeX', 'sirka'], `Skříň začíná ${cs(px0 - bx0)} mm vlevo od pracovního místa – za ${satna ? 'mezistěnou nebo šatním oddílem' : 'levým bokem'} není přístupná; zuž šatní oddíl, posuň rám doleva nebo rám zkrať.`);
            if (!sat && vesak === 'hacky' && prekryv(bx0, bx1, ux0, ux1) && prekryv(by0, by1, yV - hl / 2 - 20, yV + hl / 2 + 20)) varuj(['vyskaVesaku', 'vesakUvnitr'], `Věšáková lišta ve výšce ${yV} mm prochází přes skříň s jističi (${cs(by0)}–${cs(by1)} mm) – dej ji níž, nebo věšení vypni.`);
            if (policka0 !== null && prekryv(bx0, bx1, px0, px1) && prekryv(by0, by1, policka0 - 20, policka0 + tP + 60)) varuj('polickaNad', `Nabíjecí polička ve výšce ${cs(policka0)} mm prochází přes skříň s jističi – posuň ji výš nebo níž.`);
            if (hJ > D) varuj('hloubka', `Skříň trčí ze zdi ${hJ} mm a rám je hluboký jen ${D} mm – skříň vystupuje ${cs(hJ - D)} mm před líc rámu.`);
            if (hJ > D - 30 && hJ <= D) varovani.push(`Skříň trčí ze zdi ${hJ} mm, téměř do líce rámu (${D} mm) – dvířka půjdou otevřít, ale nic vedle ní na stropě nepřesahuj.`);
            jisticeText = ` · skříň s jističi ${cs(Math.min(bx1, W) - Math.max(bx0, 0))} mm nad deskou vpravo`;
          } else {
            if (bx0 >= W && bx0 - W < 60 && by1 > yPrkno) varuj(['jisticeX', 'sirka'], `Skříň začíná jen ${cs(bx0 - W)} mm za pravým koncem stropu a sahá nad něj – nechej aspoň 60 mm na otevření dvířek, nebo rám zkrať.`);
            jisticeText = bx0 >= W ? ` · skříň s jističi ${cs(bx0 - W)} mm vpravo vedle rámu` : ' · skříň s jističi vlevo mimo rám';
          }
        } else {
          const bz0 = p.jisticeZ, bz1 = bz0 + sJ;
          skrin.push({ pos: [W, by0, bz0], size: [hJ, vJ, sJ] }, { pos: [W + hJ, by0 + 15, bz0 + 15], size: [3, vJ - 30, sJ - 30] });
          if (by0 < yT + 50 && bz0 < Db) varuj([p.sezeni === 'vlastni' ? 'vyskaDesky' : 'sezeni', 'jisticeSpodek'], `Skříň na boční zdi začíná ${cs(by0)} mm nad podlahou, deska s nízkým bokem sahají do ${cs(yT)} mm a stojí před ní – dvířka nepůjdou otevřít; sniž desku, nebo skříň měj aspoň 50 mm nad deskou.`);
          if (by1 > yPrkno && bz0 < D) varuj(['vyska', 'jisticeZ'], `Skříň sahá do ${cs(by1)} mm, do výšky stropu (od ${cs(yPrkno)} mm) hned vedle jeho pravého konce – dvířka se o strop zarazí; sniž rám nebo odsuň rám od boční zdi.`);
          jisticeText = ` · skříň s jističi na boční zdi vpravo (${cs(bz0)} mm od zadní zdi)`;
        }
        naznak('Skříň s jističi (náznak)', ROZVADEC, [skrin[0]]);
        naznak('Dvířka skříně (náznak)', ROZVADEC_DVIRKA, [skrin[1]]);
      }

      // --- Kotvení do zdi: u této varianty nutné, zadní prkno nese strop ---
      kov('Vrut do zdi 6 × 80 + hmoždinka (podle zdi)', kotev + 2 * listUZdi, 'zadní prkno pod stropem a lišty u zdi – do zdiva hmoždinky, do sádrokartonu kotvy do dutin nebo do profilu; bez kotvení rám nestojí (vpravo nemá bok)');
      if (H > 2500) varuj('vyska', `Rám vysoký ${H} mm se v předsíni špatně staví nastojato (úhlopříčka ${cs(Math.hypot(H, D))} mm) – změř výšku stropu.`);

      const sez = p.sezeni === 'vlastni' ? 'vlastní výška' : SEZENI[p.sezeni].popis;
      const souhrn = `${W} × ${H} × ${D} mm (Š × V × H) · deska ${yT} mm nad podlahou (${sez}), hloubka ${cs(Dd)} mm · pracovní místo vpravo ${cs(Sp)} mm, nízký bok ${cs(yD0)} mm`
        + (sat ? ` · šatní oddíl vlevo ${cs(Ss)} mm` : '') + jisticeText;
      const vysledek = { dily, varovani, souhrn, vykresy, kovani };
      if (p.deska === 'sklopna') vysledek.kloub = ['Sklopit desku', 'Rozložit desku'];
      return vysledek;
    },
  };
})(window.Truhla);
