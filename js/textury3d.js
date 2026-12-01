window.Truhla = window.Truhla || {};

// Textury materiálů pro 3D náhled: kreslí se kódem do canvasu (bez obrázků ke stažení), šedotónově –
// výsledná barva = barva materiálu × textura, takže barvy z katalogu zůstávají. Každý vzor má texturu
// plochy (kresba po vlákně) a hrany (čela s letokruhy, vrstvy překližky, třísky…). Pevné semínko náhody,
// aby se kresba při přepočtu neměnila.
(function (T) {
  'use strict';
  const PX = 512;

  // vzor podle názvu a kategorie materiálu
  const VZORY = [
    [/lamino/i, 'lamino'], [/spárovk/i, 'sparovka'], [/osb/i, 'osb'],
    [/překližk|laťovk|biodesk/i, 'preklizka'], [/mdf|hdf|sololit|sololak/i, 'mdf'], [/dtd/i, 'dtd'],
  ];
  function vzor(mat) {
    const text = `${mat.nazev} ${mat.kategorie || ''}`;
    for (const [re, v] of VZORY) if (re.test(text)) return v;
    return mat.typ === 'rezivo' ? 'masiv' : 'mdf';
  }

  // velikost dlaždice v mm [po vlákně (u), napříč (v)]; hrana: v = po tloušťce desky
  const DLAZDICE = {
    masiv: { plocha: [700, 160], hrana: [160, 160] },
    sparovka: { plocha: [700, 200], hrana: [200, 200] },
    preklizka: { plocha: [600, 400], hrana: [200, 18] },
    osb: { plocha: [350, 350], hrana: [120, 24] },
    lamino: { plocha: [500, 500], hrana: [200, 18] },
    mdf: { plocha: [300, 300], hrana: [100, 18] },
    dtd: { plocha: [300, 300], hrana: [100, 18] },
  };
  const LESK = { lamino: 0.4, mdf: 0.75, dtd: 0.85 };

  function nahoda(semeno) {
    let a = semeno >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const seda = (g, a = 1) => `rgba(${g | 0},${g | 0},${g | 0},${a})`;

  // podélná kresba: vlnité čáry po celé šířce (x = po vlákně), opakovatelné na šířku i výšku
  function kresba(c, r, { y0 = 0, h = PX, hustota = 1, sila = 1 } = {}) {
    const n = Math.round(26 * hustota);
    for (let i = 0; i < n; i++) {
      const y = y0 + (i + r() * 0.6) * h / n;
      const amp = 1 + r() * 4, faze = r() * Math.PI * 2, vln = 1 + Math.floor(r() * 3);
      const tl = 1 + r() * 3, a = (0.08 + r() * 0.22) * sila;
      c.strokeStyle = seda(90, a);
      c.lineWidth = tl;
      c.beginPath();
      for (let x = 0; x <= PX; x += 8) {
        const yy = y + amp * Math.sin(faze + x / PX * Math.PI * 2 * vln);
        x ? c.lineTo(x, yy) : c.moveTo(x, yy);
      }
      c.stroke();
    }
    // jemná vlákna
    for (let i = 0; i < 900 * hustota; i++) {
      c.fillStyle = seda(r() < 0.5 ? 120 : 255, 0.06 * sila);
      c.fillRect(r() * PX, y0 + r() * h, 10 + r() * 60, 1);
    }
  }

  // letokruhy na čele: soustředné kružnice kolem dřeně mimo dlaždici
  function letokruhy(c, r, cx, cy, krok) {
    const max = Math.hypot(PX, PX) + Math.hypot(cx, cy);
    for (let rad = krok * (0.5 + r()); rad < max; rad += krok * (0.7 + r() * 0.6)) {
      c.strokeStyle = seda(100, 0.18 + r() * 0.15);
      c.lineWidth = 1.5 + r() * 2.5;
      c.beginPath();
      c.arc(cx, cy, rad, 0, Math.PI * 2);
      c.stroke();
    }
  }

  function sum(c, r, n, a, vel = 1) {
    for (let i = 0; i < n; i++) {
      c.fillStyle = seda(r() < 0.5 ? 110 : 255, a);
      c.fillRect(r() * PX, r() * PX, vel, vel);
    }
  }

  const KRESLIT = {
    masiv: {
      plocha(c, r) {
        kresba(c, r, { hustota: 0.9, sila: 1.8 });
        // suk
        const x = PX * (0.25 + r() * 0.5), y = PX * (0.3 + r() * 0.4);
        for (let k = 6; k > 0; k--) {
          c.fillStyle = seda(90 + k * 15, 0.35);
          c.beginPath(); c.ellipse(x, y, k * 4, k * 2.4, 0, 0, Math.PI * 2); c.fill();
        }
      },
      hrana(c, r) { letokruhy(c, r, -PX * 0.4, PX * 1.3, 14); sum(c, r, 3000, 0.08); },
    },
    sparovka: {
      plocha(c, r) {
        const n = 5;                                          // lamely po 40 mm napříč
        for (let i = 0; i < n; i++) {
          c.fillStyle = seda(205 + r() * 50);
          c.fillRect(0, i * PX / n, PX, PX / n);
          kresba(c, r, { y0: i * PX / n, h: PX / n, hustota: 0.35, sila: 1.6 });
          c.fillStyle = seda(120, 0.25);
          c.fillRect(0, i * PX / n, PX, 1);                   // spára
        }
      },
      hrana(c, r) {
        const n = 5;
        for (let i = 0; i < n; i++) {
          c.save();
          c.beginPath(); c.rect(i * PX / n, 0, PX / n, PX); c.clip();
          c.fillStyle = seda(225 + r() * 30); c.fillRect(i * PX / n, 0, PX / n, PX);
          letokruhy(c, r, i * PX / n + (r() - 0.5) * PX, PX * (1.2 + r()), 10);
          c.restore();
          c.fillStyle = seda(120, 0.3); c.fillRect(i * PX / n, 0, 1, PX);
        }
      },
    },
    preklizka: {
      plocha(c, r) { kresba(c, r, { hustota: 0.6, sila: 0.9 }); },
      hrana(c, r) {
        // vrstvy po ~1,5 mm (dlaždice 18 mm po tloušťce = 12 vrstev), střídavě podélné a příčné
        const n = 12;
        for (let i = 0; i < n; i++) {
          c.fillStyle = seda(i % 2 ? 205 : 245);
          c.fillRect(0, i * PX / n, PX, PX / n);
          c.fillStyle = seda(110, 0.35);
          c.fillRect(0, i * PX / n, PX, 2);                    // lepená spára
        }
        sum(c, r, 4000, 0.1, 2);
      },
    },
    osb: {
      plocha(c, r) {
        sum(c, r, 6000, 0.12, 2);
        for (let i = 0; i < 900; i++) {
          const x = r() * PX, y = r() * PX, d = 30 + r() * 70, s = 8 + r() * 16, uhel = (r() - 0.5) * 0.9;
          const odstin = seda(150 + r() * 105, 0.55);
          // každou třísku i posunutou o dlaždici, aby kresba přes okraj navazovala
          for (const [ox, oy] of [[0, 0], [-PX, 0], [0, -PX], [-PX, -PX]]) {
            c.save();
            c.translate(x + ox, y + oy); c.rotate(uhel);
            c.fillStyle = odstin;
            c.fillRect(-d / 2, -s / 2, d, s);
            c.strokeStyle = seda(80, 0.25); c.lineWidth = 1;
            c.strokeRect(-d / 2, -s / 2, d, s);
            c.restore();
          }
        }
      },
      hrana(c, r) {
        for (let i = 0; i < 1500; i++) {
          c.fillStyle = seda(120 + r() * 135, 0.6);
          c.fillRect(r() * PX, r() * PX, 4 + r() * 24, 2 + r() * 6);
        }
      },
    },
    lamino: {
      plocha(c, r) { sum(c, r, 5000, 0.03); },
      hrana(c, r) { sum(c, r, 3000, 0.05); },                // ABS hrana
    },
    mdf: {
      plocha(c, r) { sum(c, r, 12000, 0.05, 2); },
      hrana(c, r) { sum(c, r, 12000, 0.1, 2); },
    },
    dtd: {
      plocha(c, r) { sum(c, r, 9000, 0.12, 3); },
      hrana(c, r) { sum(c, r, 8000, 0.25, 4); },
    },
  };

  const cache = new Map();
  function textura(THREE, renderer, v, druh) {
    const klic = v + ':' + druh;
    if (cache.has(klic)) return cache.get(klic);
    const cv = document.createElement('canvas');
    cv.width = cv.height = PX;
    const c = cv.getContext('2d');
    c.fillStyle = '#fff';
    c.fillRect(0, 0, PX, PX);
    KRESLIT[v][druh](c, nahoda(klic.length * 7919 + v.charCodeAt(0) * 31 + (druh === 'hrana' ? 17 : 3)));
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    cache.set(klic, t);
    return t;
  }

  // materiály [plocha, hrana] pro daný materiál a barvu; sdílené mezi díly
  const materialy = new Map();
  function pro(THREE, renderer, mat, barva) {
    const v = mat ? vzor(mat) : null;
    const klic = v + ':' + barva;
    if (materialy.has(klic)) return materialy.get(klic);
    let vysl;
    if (!v) {
      const m = new THREE.MeshStandardMaterial({ color: barva, roughness: 0.8 });
      vysl = { materialy: [m, m], dlazdice: null };
    } else {
      const drsnost = LESK[v] || 0.8;
      vysl = {
        vzor: v,
        dlazdice: DLAZDICE[v],
        materialy: ['plocha', 'hrana'].map(d => new THREE.MeshStandardMaterial({
          color: barva, map: textura(THREE, renderer, v, d), roughness: d === 'hrana' ? Math.min(0.95, drsnost + 0.15) : drsnost,
        })),
      };
    }
    vysl.materialy.forEach(m => { m.userData.sdileny = true; });
    materialy.set(klic, vysl);
    return vysl;
  }

  // vzory, u kterých je „hrana“ každá plocha kolmá na líc (desky), ne jen čelo napříč vláknem
  const DESKOVE = new Set(['preklizka', 'osb', 'lamino', 'mdf', 'dtd']);

  // UV v mm podle os dílu a rozdělení trojúhelníků do skupin 0 = plocha, 1 = hrana.
  // velikost = rozměr kvádru (osa vlákna = nejdelší, tloušťka = nejkratší); posun = poloha v mm, aby různé
  // díly neměly stejnou kresbu; geometrie je v metrech relativně ke středu kvádru.
  function mapuj(THREE, geo, velikost, posun, info, MM) {
    if (!info.dlazdice) return;
    const osy = [0, 1, 2];
    const vlakno = osy.reduce((a, b) => (velikost[b] > velikost[a] ? b : a));
    const tloustka = osy.filter(i => i !== vlakno).reduce((a, b) => (velikost[b] < velikost[a] ? b : a));
    const deskovy = DESKOVE.has(info.vzor);
    const pos = geo.getAttribute('position'), nor = geo.getAttribute('normal');
    const n = pos.count, uv = new Float32Array(n * 2), hranaV = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const nv = [nor.getX(i), nor.getY(i), nor.getZ(i)].map(Math.abs);
      const osaN = osy.reduce((a, b) => (nv[b] > nv[a] ? b : a));
      const hrana = deskovy ? osaN !== tloustka : osaN === vlakno;
      const roviny = osy.filter(o => o !== osaN);
      // u = po vlákně, když leží v ploše, jinak osa, která není tloušťkou; v = zbývající
      const u = roviny.includes(vlakno) ? vlakno : roviny.find(o => o !== tloustka) ?? roviny[0];
      const v = roviny.find(o => o !== u);
      const p = [pos.getX(i), pos.getY(i), pos.getZ(i)].map((x, k) => x / MM + velikost[k] / 2);
      const [du, dv] = hrana ? info.dlazdice.hrana : info.dlazdice.plocha;
      const svetU = p[u] + posun[u] * 0.37, svetV = v === tloustka ? p[v] : p[v] + posun[v] * 0.61;
      uv[i * 2] = svetU / du;
      uv[i * 2 + 1] = svetV / dv;
      hranaV[i] = hrana ? 1 : 0;
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    // skupiny: index setřídit na plochy a hrany
    const index = geo.index ? Array.from(geo.index.array) : Array.from({ length: n }, (_, i) => i);
    const plochy = [], hrany = [];
    for (let t = 0; t < index.length; t += 3) (hranaV[index[t]] ? hrany : plochy).push(index[t], index[t + 1], index[t + 2]);
    geo.setIndex(plochy.concat(hrany));
    geo.clearGroups();
    geo.addGroup(0, plochy.length, 0);
    geo.addGroup(plochy.length, hrany.length, 1);
  }

  T.textury = { pro, mapuj, vzor };
})(window.Truhla);
