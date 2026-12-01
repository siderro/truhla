window.Truhla = window.Truhla || {};

// Zjednodušený 3D model: každý díl = kvádr (volitelně natočený kolem středu o rot = [x, y, z] v radiánech,
// volitelně seříznutý rovinami rez – šikmé konce). Spoje: b.cepy = [{pos, size, rez?}] výstupky (čepy, kolíky),
// b.odebrat = [{pos, size}] kapsy (drážky, dlaby; jen u kvádru bez rot/rez). Rozložený pohled posune každý kvádr
// i s jeho čepy od středu modelu. Three.js se načítá z CDN (viz index.html).
(function (T) {
  'use strict';
  const MM = 0.001;
  let THREE, renderer, scene, camera, controls, model, klouby = [], kusy = [], el;
  let vikoUhel = 0, vikoCil = 0, data = null, posledni = null;
  let rozlozeni = 0, rozlozeniCil = 0;
  const ROZLOZENI = 0.35;                          // rozložený pohled: kus na kraji se posune o 0,35 × největší poloviční rozměr
  let postavy = null, postavyVidet = true;
  const KLIC_POSTAVY = 'truhla.postavy.v1';
  try { postavyVidet = localStorage.getItem(KLIC_POSTAVY) !== '0'; } catch (e) { /* bez úložiště */ }
  // silueta pro měřítko (výška k temeni přesně): stojí vlevo od výrobku
  const POSTAVY = [
    { nazev: 'silueta člověka', vyska: 1800 },
  ];

  const css = (nazev, vychozi) => getComputedStyle(document.documentElement).getPropertyValue(nazev).trim() || vychozi;

  function init() {
    el = document.getElementById('scena');
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    el.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    scene.background = new THREE.Color(css('--scena', '#eef0f2'));
    camera = new THREE.PerspectiveCamera(35, 1, 0.01, 100);
    controls = new T.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.maxPolarAngle = Math.PI * 0.95;

    scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8070, 1.5));
    const s1 = new THREE.DirectionalLight(0xffffff, 1.6);
    s1.position.set(2, 4, 3);
    scene.add(s1);
    const s2 = new THREE.DirectionalLight(0xffffff, 0.5);
    s2.position.set(-3, 2, -2);
    scene.add(s2);
    const mrizka = new THREE.GridHelper(6, 60, 0x888888, 0xaaaaaa);
    mrizka.material.transparent = true;
    mrizka.material.opacity = 0.3;
    scene.add(mrizka);

    new ResizeObserver(velikost).observe(el);
    velikost();
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => scene.background.set(css('--scena', '#eef0f2')));
    renderer.setAnimationLoop(snimek);
  }

  function velikost() {
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function snimek() {
    vikoUhel += (vikoCil - vikoUhel) * 0.12;
    klouby.forEach(k => { k.rotation.x = -vikoUhel * k.userData.maxUhel; });
    if (Math.abs(rozlozeniCil - rozlozeni) > 1e-4) { rozlozeni += (rozlozeniCil - rozlozeni) * 0.1; rozloz(); }
    controls.update();
    renderer.render(scene, camera);
  }

  function uvolni(obj) {
    obj.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) [].concat(o.material).forEach(m => { if (!m.userData.sdileny) m.dispose(); });   // textury dílů jsou sdílené
    });
  }

  // natočený kvádr seříznutý rovinami b.rez = [[nx, ny, nz, d], …] (ponechá body n·p ≤ d, světové mm):
  // vrcholy průniku poloprostorů, relativně ke středu kvádru, bez natočení (je už v nich)
  function seriznuty(b, stred) {
    const R = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...(b.rot || [0, 0, 0])));
    const osy = [0, 1, 2].map(i => new THREE.Vector3().setFromMatrixColumn(R, i));
    const c = new THREE.Vector3(...stred);
    const roviny = [];
    osy.forEach((o, i) => {
      roviny.push([o, o.dot(c) + b.size[i] / 2]);
      roviny.push([o.clone().negate(), -o.dot(c) + b.size[i] / 2]);
    });
    b.rez.forEach(r => {
      const n = new THREE.Vector3(r[0], r[1], r[2]), l = n.length();
      roviny.push([n.divideScalar(l), r[3] / l]);
    });
    const body = [];
    for (let i = 0; i < roviny.length; i++) for (let j = i + 1; j < roviny.length; j++) for (let k = j + 1; k < roviny.length; k++) {
      const m = new THREE.Matrix3().set(...roviny[i][0].toArray(), ...roviny[j][0].toArray(), ...roviny[k][0].toArray());
      if (Math.abs(m.determinant()) < 1e-9) continue;
      const p = new THREE.Vector3(roviny[i][1], roviny[j][1], roviny[k][1]).applyMatrix3(m.invert());
      if (roviny.every(([n, d]) => n.dot(p) <= d + 1e-6)) body.push(p.sub(c).multiplyScalar(MM));
    }
    return body.length >= 4 ? new T.ConvexGeometry(body) : null;
  }

  // kusy rozestoupené od středu modelu podle stavu rozlozeni (0 = složeno, 1 = rozloženo)
  function rozloz() {
    kusy.forEach(k => k.position.copy(k.userData.zaklad).addScaledVector(k.userData.smer, rozlozeni));
    if (model) model.position.y = rozlozeni * (model.userData.zvednuti || 0);
  }

  // Kvádr c bez natočení s vyříznutými kapsami (osové kvádry, světové mm) → geometrie relativně k bodu rel.
  // Těleso = c minus kapsy rozložené na kvádry; hrany = obrys c bez úseků v kapsách + obrysy kapes (bez švů
  // mezi dílčími kvádry, ty by vypadaly jako další řezy).
  const OSY = [0, 1, 2];
  const meze = c => [c.pos, c.pos.map((v, i) => v + c.size[i])];
  function minus([a0, a1], [b0, b1]) {
    const i0 = OSY.map(i => Math.max(a0[i], b0[i])), i1 = OSY.map(i => Math.min(a1[i], b1[i]));
    if (OSY.some(i => i1[i] - i0[i] <= 1e-6)) return [[a0, a1]];
    const ven = [], lo = a0.slice(), hi = a1.slice();
    for (const i of OSY) {                          // plát před a za průnikem v ose i, pak zúžit
      if (i0[i] > lo[i]) { const h = hi.slice(); h[i] = i0[i]; ven.push([lo.slice(), h]); }
      if (i1[i] < hi[i]) { const l = lo.slice(); l[i] = i1[i]; ven.push([l, hi.slice()]); }
      lo[i] = i0[i]; hi[i] = i1[i];
    }
    return ven;
  }
  function pruniky(a, kapsy) {
    return kapsy.map(meze).map(([b0, b1]) => [OSY.map(i => Math.max(a[0][i], b0[i])), OSY.map(i => Math.min(a[1][i], b1[i]))])
      .filter(([l, h]) => OSY.every(i => h[i] - l[i] > 1e-6));
  }
  // 12 hran kvádru jako úsečky [osa, bod začátku, délka]
  const hranyKvadru = ([l, h]) => OSY.flatMap(o => {
    const [p, q] = OSY.filter(i => i !== o);
    return [[l[p], l[q]], [h[p], l[q]], [l[p], h[q]], [h[p], h[q]]].map(([u, w]) => {
      const z = []; z[o] = l[o]; z[p] = u; z[q] = w;
      return [o, z, h[o] - l[o]];
    });
  });
  // úsek hrany ležící v kvádru (vč. hranic, ostře = jen uvnitř) vypustit
  function orizni([o, z, d], boxy, ostre) {
    let useky = [[z[o], z[o] + d]];
    const e = 1e-6;
    for (const [l, h] of boxy) {
      const uvnitr = OSY.every(i => i === o || (ostre ? z[i] > l[i] + e && z[i] < h[i] - e : z[i] >= l[i] - e && z[i] <= h[i] + e));
      if (!uvnitr) continue;
      useky = useky.flatMap(([u, w]) => [[u, Math.min(w, l[o])], [Math.max(u, h[o]), w]]).filter(([u, w]) => w - u > e);
    }
    return useky.map(([u, w]) => { const a = z.slice(), b = z.slice(); a[o] = u; b[o] = w; return [a, b]; });
  }
  function sKapsami(c, kapsy, rel) {
    const a = meze(c);
    const pr = pruniky(a, kapsy);
    let casti = [a];
    pr.forEach(k => { casti = casti.flatMap(x => minus(x, k)); });
    if (!casti.length) return {};
    const geos = casti.map(([l, h]) => {
      const g = new THREE.BoxGeometry((h[0] - l[0]) * MM, (h[1] - l[1]) * MM, (h[2] - l[2]) * MM);
      g.translate(((l[0] + h[0]) / 2 - rel[0]) * MM, ((l[1] + h[1]) / 2 - rel[1]) * MM, ((l[2] + h[2]) / 2 - rel[2]) * MM);
      return g;
    });
    const geo = geos.length === 1 ? geos[0] : T.mergeGeometries(geos);
    if (geos.length > 1) geos.forEach(g => g.dispose());
    const usecky = hranyKvadru(a).flatMap(h => orizni(h, pr, false));
    pr.forEach((k, i) => hranyKvadru(k).forEach(h => usecky.push(...orizni(h, pr.filter((_, j) => j !== i), true))));
    const body = usecky.flatMap(([p, q]) => [...p, ...q].map((v, i) => (v - rel[i % 3]) * MM));
    const hrany = new THREE.BufferGeometry();
    hrany.setAttribute('position', new THREE.Float32BufferAttribute(body, 3));
    return { geo, hrany };
  }

  function postav() {
    if (model) { scene.remove(model); uvolni(model); }
    model = new THREE.Group();
    klouby = [];
    kusy = [];
    const { dily, M } = data;

    // střed půdorysu, aby se model točil kolem svého středu
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    dily.forEach(d => d.boxy.forEach(b => {
      minX = Math.min(minX, b.pos[0]); maxX = Math.max(maxX, b.pos[0] + b.size[0]);
      minZ = Math.min(minZ, b.pos[2]); maxZ = Math.max(maxZ, b.pos[2] + b.size[2]);
    }));
    const cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
    const barvaHran = new THREE.Color(css('--hrany3d', '#3a3226'));

    // kloub = skupina dílů otáčená kolem osy x (víko na pantech, rám skládací kozy); pant {y, z, uhel°}
    const kloubPro = pant => {
      let k = klouby.find(g => g.userData.pant === pant || JSON.stringify(g.userData.pant) === JSON.stringify(pant));
      if (!k) {
        k = new THREE.Group();
        k.position.set(0, pant.y * MM, (pant.z - cz) * MM);
        k.userData.pant = pant;
        k.userData.maxUhel = pant.uhel * Math.PI / 180;
        k.rotation.x = -vikoUhel * k.userData.maxUhel;
        model.add(k);
        klouby.push(k);
      }
      return k;
    };

    let minY = Infinity, maxY = -Infinity;
    dily.forEach(d => d.boxy.forEach(b => { minY = Math.min(minY, b.pos[1]); maxY = Math.max(maxY, b.pos[1] + b.size[1]); }));
    const cy = (minY + maxY) / 2;
    const pulX = (maxX - minX) / 2 || 1, pulY = (maxY - minY) / 2 || 1, pulZ = (maxZ - minZ) / 2 || 1;
    const rozestup = ROZLOZENI * Math.max(pulX, pulY, pulZ);
    let zvednuti = 0;                                // o kolik zvednout rozložený model, aby nic nebylo pod podlahou

    for (const d of dily) {
      const mat = M.najdi(d.material);
      const barva = d.barva || (mat ? mat.barva : '#cccccc');      // díly jen3d (kování) mají barvu samy
      const vzhled = T.textury.pro(THREE, renderer, d.barva ? null : mat, barva);   // kování bez textury
      for (const b of d.boxy) {
        if (b.size.some(v => v <= 0)) continue;
        const stred = [b.pos[0] + b.size[0] / 2, b.pos[1] + b.size[1] / 2, b.pos[2] + b.size[2] / 2];
        // kus = kvádr + jeho čepy; při rozložení se posouvá celý jako jeden
        const kus = new THREE.Group();
        const pridej = (geo, hrany, rot) => {
          T.textury.mapuj(THREE, geo, b.size, b.pos, vzhled, MM);
          const mesh = new THREE.Mesh(geo, vzhled.dlazdice ? vzhled.materialy : vzhled.materialy[0]);
          if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]);
          kus.add(mesh);
          const car = new THREE.LineSegments(hrany, new THREE.LineBasicMaterial({ color: barvaHran, transparent: true, opacity: 0.35 }));
          if (rot) car.rotation.set(rot[0], rot[1], rot[2]);
          kus.add(car);
        };
        // díl (bez natočení) nebo čep: odebrat = kapsy (drážky, dlaby) jen u kvádrů bez rot/rez
        const tvar = (c, rel) => {
          if (c.rez && c.rez.length) {
            const st = [c.pos[0] + c.size[0] / 2, c.pos[1] + c.size[1] / 2, c.pos[2] + c.size[2] / 2];
            const geo = seriznuty(c, st);
            if (geo) { geo.translate((st[0] - rel[0]) * MM, (st[1] - rel[1]) * MM, (st[2] - rel[2]) * MM); pridej(geo, new THREE.EdgesGeometry(geo)); }
          } else if (c.rot) {
            const geo = new THREE.BoxGeometry(c.size[0] * MM, c.size[1] * MM, c.size[2] * MM);
            pridej(geo, new THREE.EdgesGeometry(geo), c.rot);
          } else {
            const { geo, hrany } = sKapsami(c, b.odebrat || [], rel);
            if (geo) pridej(geo, hrany);
          }
        };
        tvar(b, stred);
        (b.cepy || []).forEach(c => tvar(c, stred));
        if (!kus.children.length) continue;

        const px = (stred[0] - cx) * MM, py = stred[1] * MM, pz = (stred[2] - cz) * MM;
        // poloha vůči středu jako podíl poloviční velikosti modelu v každé ose (−1 … 1) → stejně velký rozestup
        // do délky, výšky i hloubky (jinak by se dlouhá lavice rozestoupila jen do délky)
        const smer = new THREE.Vector3((stred[0] - cx) / pulX, (stred[1] - cy) / pulY, (stred[2] - cz) / pulZ).multiplyScalar(rozestup * MM);
        zvednuti = Math.max(zvednuti, -(b.pos[1] * MM + smer.y));
        const pant = b.pant || (d.skupina === 'viko' && d.pant);
        if (pant) {
          const k = kloubPro(pant);
          kus.position.set(px, py - k.position.y, pz - k.position.z);
          k.add(kus);
        } else {
          kus.position.set(px, py, pz);
          model.add(kus);
        }
        kus.userData.zaklad = kus.position.clone();
        kus.userData.smer = smer;
        kusy.push(kus);
      }
    }
    model.userData.zvednuti = zvednuti;
    rozloz();
    scene.add(model);
    postavPostavy((minX - cx) * MM);
    // nový výrobek = jiná velikost, kamera se přenastaví
    if (data.klic !== posledni) { vychoziPohled(); posledni = data.klic; }
  }

  // Silueta člověka pro měřítko: plochá deska 10 mm (jako postavička v architektonickém výkresu), temeno
  // přesně v H, chodidla na zemi, čelem dopředu (+z). Obrys jako podíl výšky H; vrací skupinu v metrech.
  function silueta(f) {
    const H = f.vyska * MM, g = new THREE.Group(), u = k => k * H;
    const MAT = new THREE.MeshStandardMaterial({ color: '#5b6470', roughness: 0.7 });
    // pravá polovina obrysu od krku dolů k rozkroku, levá zrcadlově
    const P = [[0, 0.88], [0.028, 0.88], [0.032, 0.83], [0.105, 0.815], [0.132, 0.785], [0.14, 0.6], [0.146, 0.445],
      [0.13, 0.425], [0.114, 0.46], [0.108, 0.74], [0.098, 0.74], [0.084, 0.62], [0.094, 0.5], [0.09, 0.04], [0.105, 0.012], [0.1, 0],
      [0.022, 0], [0.02, 0.04], [0.006, 0.47], [0, 0.47]];
    const obrys = P.concat(P.slice(1, -1).reverse().map(([x, y]) => [-x, y]));
    const tvar = new THREE.Shape(obrys.map(([x, y]) => new THREE.Vector2(u(x), u(y))));
    const hlava = new THREE.Shape();
    hlava.absellipse(0, u(0.935), u(0.055), u(0.065), 0, Math.PI * 2);
    const tl = 10 * MM;
    for (const t of [tvar, hlava]) {
      const geo = new THREE.ExtrudeGeometry(t, { depth: tl, bevelEnabled: false, curveSegments: 32 });
      geo.translate(0, 0, -tl / 2);
      g.add(new THREE.Mesh(geo, MAT));
    }
    g.userData.sirka = u(0.3);
    return g;
  }

  // vlevo od výrobku (xLevy = levý okraj modelu v m)
  function postavPostavy(xLevy) {
    if (postavy) { scene.remove(postavy); uvolni(postavy); }
    postavy = new THREE.Group();
    let x = xLevy - 0.35;
    POSTAVY.slice().reverse().forEach(f => {
      const fig = silueta(f);
      fig.rotation.y = 0.25;                       // natočení k výrobku
      fig.position.x = x - fig.userData.sirka / 2;
      x -= fig.userData.sirka + 0.25;
      postavy.add(fig);
    });
    postavy.visible = postavyVidet;
    scene.add(postavy);
  }

  function vychoziPohled() {
    if (!model) return;
    // pohled na cílový stav (složeno / rozloženo), ne na rozpracovanou animaci
    const ted = rozlozeni;
    rozlozeni = rozlozeniCil; rozloz();
    const box = new THREE.Box3().setFromObject(model);
    rozlozeni = ted; rozloz();
    if (postavy && postavy.visible) box.union(new THREE.Box3().setFromObject(postavy));
    const stred = box.getCenter(new THREE.Vector3());
    const vel = box.getSize(new THREE.Vector3());
    const dist = Math.max(vel.x, vel.y, vel.z) * 2.4 + 0.3;
    camera.position.set(stred.x + dist * 0.55, stred.y + dist * 0.45, stred.z + dist * 0.75);
    controls.target.copy(stred);
    controls.update();
  }

  T.viewer = {
    start() {
      THREE = T.THREE;
      init();
      if (data) postav();
    },
    update(d) {
      data = d;
      if (THREE) postav();
    },
    prepniViko() {
      vikoCil = vikoCil ? 0 : 1;
      return vikoCil === 1;
    },
    kloubOtevren: () => vikoCil === 1,
    prepniRozlozeni() {
      rozlozeniCil = rozlozeniCil ? 0 : 1;
      vychoziPohled();
      return rozlozeniCil === 1;
    },
    prepniPostavy() {
      postavyVidet = !postavyVidet;
      try { localStorage.setItem(KLIC_POSTAVY, postavyVidet ? '1' : '0'); } catch (e) { /* bez úložiště */ }
      if (postavy) postavy.visible = postavyVidet;
      vychoziPohled();
      return postavyVidet;
    },
    postavyVidet: () => postavyVidet,
    popisPostav: () => POSTAVY.map(f => `${f.nazev} ${f.vyska / 10} cm`).join(', '),
    vychoziPohled,
    pripraven: () => !!THREE,
  };
})(window.Truhla);
