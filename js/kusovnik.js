window.Truhla = window.Truhla || {};

(function (T) {
  'use strict';

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cislo = (x, des = 0) => x.toLocaleString('cs-CZ', { minimumFractionDigits: des, maximumFractionDigits: des });
  const lamelySklon = n => (n >= 2 && n <= 4 ? 'lamely' : 'lamel');

  // přířez řeziva (případně slepení z lamel); u desek null
  function prirez(d, mat, nast) {
    return mat && mat.typ === 'rezivo' ? T.narez.lamely(d, mat, nast) : null;
  }
  const prirezText = l => (l.n > 1 ? `slepit z ${l.n} ${lamelySklon(l.n)} × ${l.delka} mm` : `přířez ${l.delka} mm`);
  // poznámky dílu: směr vlákna u desek (pokud ho neuvádí už výrobek) a poznámka výrobku
  function poznamky(d, mat) {
    const pozn = [];
    if (mat && mat.typ !== 'rezivo' && mat.vlakno && !/vlákn/.test(d.poznamka || '')) pozn.push('vlákno po délce');
    const r = mat && mat.typ !== 'rezivo' && T.narez.rozdeleni(d, mat);
    if (r) pozn.push(`v nářezu dělený na ${r.nd * r.ns} ${r.nd * r.ns < 5 ? "kusy" : "kusů"} (spáry na tupo)`);
    if (d.poznamka) pozn.push(d.poznamka);
    return pozn;
  }

  // kovani = [{nazev, ks, pozn}] na jeden výrobek (volitelně)
  function vykresli(el, dily, M, pocetVyrobku = 1, kovani, souhrn) {
    const nast = M.nastaveni(), n = pocetVyrobku;
    let ks = 0, plocha = 0, bm = 0; // celkem za všechny výrobky
    let h = '<p><button type="button" class="primarni" data-akce="kusovnik-txt" title="Kusovník jako textový soubor – k vytištění nebo do dílny">Stáhnout kusovník (TXT)</button> <button type="button" data-akce="kusovnik-pdf" title="Kusovník jako PDF – uloží se rovnou do Stažených souborů">Stáhnout PDF</button></p>';
    if (souhrn) h += `<p class="kusovnik-souhrn"><strong>Konstrukce:</strong> ${esc(souhrn)}</p>`;
    if (n > 1) h += `<p><strong>Počty kusů jsou pro ${n} ${n < 5 ? 'výrobky' : 'výrobků'} dohromady.</strong></p>`;
    h += '<table class="tabulka"><thead><tr><th>#</th><th>Díl</th><th>Materiál</th>'
      + '<th class="c">Délka</th><th class="c">Šířka</th><th class="c">Tl.</th><th class="c" title="Délka přířezu v mm (s přídavkem na zkrácení)">Přířez</th><th class="c">Ks</th><th class="c">Plocha / délka</th><th>Poznámka</th></tr></thead><tbody>';
    dily.forEach((d, i) => {
      const mat = M.najdi(d.material), kusu = d.pocet * n, p = prirez(d, mat, nast);
      const rezivo = mat && mat.typ === 'rezivo';
      const mnozstvi = rezivo ? d.delka * kusu / 1000 : d.delka * d.sirka * kusu / 1e6;
      ks += kusu;
      if (rezivo) bm += mnozstvi; else plocha += mnozstvi;
      h += `<tr><td>${i + 1}</td><td>${esc(d.nazev)}</td><td><span class="vzorek" style="background:${esc(mat ? mat.barva : '#ccc')}"></span>${esc(mat ? mat.nazev : '?')}</td>`
        + `<td class="c">${d.delka}</td><td class="c">${d.sirka}</td><td class="c">${d.tloustka}</td><td class="c" title="${p ? prirezText(p) : ''}">${p ? (p.n > 1 ? `${p.n} × ${p.delka}` : p.delka) : '—'}</td><td class="c"><strong>${kusu}</strong></td>`
        + `<td class="c">${cislo(mnozstvi, rezivo ? 1 : 2)} ${rezivo ? 'bm' : 'm²'}</td><td>${esc(poznamky(d, mat).join(' · '))}</td></tr>`;
    });
    const celkem = [plocha && `${cislo(plocha, 2)} m²`, bm && `${cislo(bm, 1)} bm`].filter(Boolean).join('<br>');
    h += `</tbody><tfoot><tr><td></td><td colspan="6">Celkem</td><td class="c">${ks}</td><td class="c">${celkem}</td><td></td></tr></tfoot></table>`;
    h += '<p class="pozn">Rozměry v mm, délka = směr vlákna. Rozměry jsou čisté, přířez řeziva je s přídavkem na zkrácení.</p>';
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
      const p = prirez(d, mat, nast);
      [...(p ? [prirezText(p)] : []), ...poznamky(d, mat)].forEach(t => radky.push(`${' '.repeat(5)}– ${t}`));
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
