window.Truhla = window.Truhla || {};

(function (T) {
  'use strict';

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cislo = (x, des = 0) => x.toLocaleString('cs-CZ', { minimumFractionDigits: des, maximumFractionDigits: des });
  const lamelySklon = n => (n >= 2 && n <= 4 ? 'lamely' : 'lamel');

  // poznámky dílu: přířez / slepení lamel u řeziva, směr vlákna u desek, poznámka výrobku
  function poznamky(d, mat, nast) {
    const pozn = [];
    if (mat && mat.typ === 'rezivo') {
      const l = T.narez.lamely(d, mat, nast);
      pozn.push(l.n > 1 ? `slepit z ${l.n} ${lamelySklon(l.n)} × ${l.delka} mm` : `přířez ${l.delka} mm`);
    } else if (mat && mat.vlakno) {
      pozn.push('vlákno po délce');
    }
    if (d.poznamka) pozn.push(d.poznamka);
    return pozn;
  }

  // kovani = [{nazev, ks, pozn}] na jeden výrobek (volitelně)
  function vykresli(el, dily, M, pocetVyrobku = 1, kovani) {
    const nast = M.nastaveni();
    let ks = 0, plocha = 0; // na jeden výrobek
    let h = '<p><button type="button" class="primarni" data-akce="kusovnik-txt" title="Kusovník jako textový soubor – k vytištění nebo do dílny">Stáhnout kusovník (TXT)</button> <button type="button" data-akce="kusovnik-pdf" title="Kusovník jako PDF – uloží se rovnou do Stažených souborů">Stáhnout PDF</button></p>';
    h += '<table class="tabulka"><thead><tr><th>#</th><th>Díl</th><th>Materiál</th>'
      + '<th class="c">Délka</th><th class="c">Šířka</th><th class="c">Tl.</th><th class="c">Ks</th>' + (pocetVyrobku > 1 ? `<th class="c">Ks × ${pocetVyrobku}</th>` : '') + '<th class="c">m²</th><th>Poznámka</th></tr></thead><tbody>';
    dily.forEach((d, i) => {
      const mat = M.najdi(d.material);
      const m2 = d.delka * d.sirka * d.pocet * pocetVyrobku / 1e6;
      ks += d.pocet; plocha += m2 / pocetVyrobku;
      const pozn = poznamky(d, mat, nast);
      h += `<tr><td>${i + 1}</td><td>${esc(d.nazev)}</td><td><span class="vzorek" style="background:${esc(mat ? mat.barva : '#ccc')}"></span>${esc(mat ? mat.nazev : '?')}</td>`
        + `<td class="c">${d.delka}</td><td class="c">${d.sirka}</td><td class="c">${d.tloustka}</td><td class="c">${d.pocet}</td>${pocetVyrobku > 1 ? `<td class="c"><strong>${d.pocet * pocetVyrobku}</strong></td>` : ''}`
        + `<td class="c">${cislo(m2, 2)}</td><td>${esc(pozn.join(' · '))}</td></tr>`;
    });
    h += `</tbody><tfoot><tr><td></td><td colspan="5">Celkem</td><td class="c">${ks}</td>${pocetVyrobku > 1 ? `<td class="c">${ks * pocetVyrobku}</td>` : ''}<td class="c">${cislo(plocha * pocetVyrobku, 2)}</td><td></td></tr></tfoot></table>`;
    h += '<p class="pozn">Rozměry v mm, délka = směr vlákna. Rozměry jsou čisté (bez přídavků).</p>';
    if (kovani && kovani.length) {
      h += '<h3>Kování a elektro</h3><table class="tabulka"><thead><tr><th>Položka</th><th class="c">Ks</th><th>Poznámka</th></tr></thead><tbody>'
        + kovani.map(k => `<tr><td>${esc(k.nazev)}</td><td class="c">${k.ks * pocetVyrobku}</td><td>${esc(k.pozn)}</td></tr>`).join('')
        + '</tbody></table><p class="pozn">Počty jsou orientační, kup pár kusů navíc. V 3D náhledu jsou háčky a zásuvky jen naznačené.</p>';
    }
    el.innerHTML = h;
  }

  // Kusovník jako prostý text (do dílny, k vytištění): tabulka dílů, pod každým poznámky. info = { projekt, vyrobek, souhrn, pocet }
  function text(dily, M, info) {
    const nast = M.nastaveni(), n = info.pocet || 1;
    const zarovnej = (s, k, vpravo) => { s = String(s); return s.length >= k ? s : vpravo ? ' '.repeat(k - s.length) + s : s + ' '.repeat(k - s.length); };
    const radky = [
      `KUSOVNÍK – ${info.projekt}`,
      `Výrobek: ${info.vyrobek}${n > 1 ? ` (${n} ks)` : ''}`,
      ...(info.souhrn ? [`Rozměry: ${info.souhrn}`] : []),
      `Datum: ${new Date().toLocaleDateString('cs-CZ')}`,
      '',
    ];
    const sNazev = Math.max(4, ...dily.map(d => d.nazev.length));
    const sMat = Math.max(8, ...dily.map(d => (M.najdi(d.material) || {}).nazev?.length || 1));
    const hlava = `${zarovnej('#', 3, true)}  ${zarovnej('Díl', sNazev)}  ${zarovnej('Materiál', sMat)}  ${zarovnej('Délka', 6, true)} ${zarovnej('Šířka', 6, true)} ${zarovnej('Tl.', 4, true)} ${zarovnej('Ks', 4, true)}${n > 1 ? ` ${zarovnej(`Ks×${n}`, 6, true)}` : ''}`;
    radky.push(hlava, '-'.repeat(hlava.length));
    let ks = 0;
    dily.forEach((d, i) => {
      const mat = M.najdi(d.material);
      ks += d.pocet;
      radky.push(`${zarovnej(i + 1, 3, true)}  ${zarovnej(d.nazev, sNazev)}  ${zarovnej(mat ? mat.nazev : '?', sMat)}  ${zarovnej(d.delka, 6, true)} ${zarovnej(d.sirka, 6, true)} ${zarovnej(d.tloustka, 4, true)} ${zarovnej(d.pocet, 4, true)}${n > 1 ? ` ${zarovnej(d.pocet * n, 6, true)}` : ''}`);
      poznamky(d, mat, nast).forEach(t => radky.push(`${' '.repeat(5)}– ${t}`));
    });
    radky.push('-'.repeat(hlava.length), `Celkem ${ks} dílů${n > 1 ? ` na kus, ${ks * n} na ${n} ks` : ''}.`, '',
      'Rozměry v mm, délka = směr vlákna. Rozměry jsou čisté (bez přídavků).');
    if (info.kovani && info.kovani.length) {
      radky.push('', 'KOVÁNÍ A ELEKTRO', '');
      info.kovani.forEach(k => radky.push(`${zarovnej(k.ks * n, 4, true)} ks  ${k.nazev}${k.pozn ? ` – ${k.pozn}` : ''}`));
    }
    return radky.join('\n') + '\n';
  }

  T.kusovnik = { vykresli, text };
})(window.Truhla);
