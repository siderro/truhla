window.Truhla = window.Truhla || {};

// Záložka (kusovník, nákup a nářez) jako PDF ke stažení – bez tiskového dialogu. Obsah záložky se převede na
// dokument pdfmake: odstavce, tabulky .tabulka, nadpisy, nářezové plány (SVG) s popisky a legendy. Text zůstane
// vektorový s diakritikou (písmo Roboto z pdfmake). Knihovna se načte z CDN až při prvním stažení.
(function (T) {
  'use strict';
  const CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.2.10/';
  let nacitani = null;
  const skript = src => new Promise((ok, chyba) => {
    const s = document.createElement('script');
    s.src = src; s.onload = ok; s.onerror = () => chyba(new Error('knihovna PDF se nenačetla (internet?)'));
    document.head.append(s);
  });
  const nacti = () => (nacitani = nacitani || skript(CDN + 'pdfmake.min.js').then(() => skript(CDN + 'vfs_fonts.min.js'))
    .catch(e => { nacitani = null; throw e; }));

  // pdfmake bere jen #rrggbb, prohlížeč vrací rgb(r, g, b)
  const hex = c => { const m = String(c).match(/\d+/g); return m && m.length >= 3 ? '#' + m.slice(0, 3).map(x => (+x).toString(16).padStart(2, '0')).join('') : '#cccccc'; };
  const SEDA = '#6f675e', ZELENA = '#2e7d32', SIRKA = 782;   // A4 na šířku bez okrajů (pt)

  // vložený obsah (strong, br, vzorek barvy) → pole kousků textu pdfmake
  function radek(uzel, styl = {}) {
    const ven = [];
    uzel.childNodes.forEach(n => {
      if (n.nodeType === 3) { if (n.textContent) ven.push(Object.assign({ text: n.textContent.replace(/\s+/g, ' ') }, styl)); return; }
      if (n.nodeType !== 1) return;
      if (n.tagName === 'BR') { ven.push({ text: '\n' }); return; }
      // vzorek barvy materiálu jako tečka (Roboto nemá ■ ani ●)
      if (n.classList.contains('vzorek')) { ven.push({ text: '• ', color: hex(n.style.backgroundColor), bold: true }); return; }
      const s = Object.assign({}, styl);
      if (n.tagName === 'STRONG' || n.tagName === 'B') s.bold = true;
      if (n.classList.contains('uspora')) s.color = ZELENA;
      if (n.classList.contains('pozn')) Object.assign(s, { color: SEDA, fontSize: 8 });
      ven.push(...radek(n, s));
    });
    return ven;
  }

  function tabulka(el) {
    const body = [];
    let sloupcu = 0;
    const radky = [...el.querySelectorAll('tr')];
    radky.forEach(tr => {
      const r = [];
      const hlava = tr.parentElement.tagName === 'THEAD', pata = tr.parentElement.tagName === 'TFOOT';
      [...tr.children].forEach(td => {
        const span = +td.getAttribute('colspan') || 1;
        r.push({ text: radek(td), colSpan: span > 1 ? span : undefined, alignment: td.classList.contains('c') ? 'right' : 'left',
          bold: pata || undefined, color: hlava ? SEDA : undefined, fontSize: hlava ? 8 : undefined });
        for (let i = 1; i < span; i++) r.push({});
      });
      sloupcu = Math.max(sloupcu, r.length);
      body.push(r);
    });
    body.forEach(r => { while (r.length < sloupcu) r.push({ text: '' }); });
    // nejdelší text dostane zbytek šířky, ostatní sloupce podle obsahu
    const delky = Array.from({ length: sloupcu }, (_, i) => Math.max(...radky.map(tr => (tr.children[i] && !tr.children[i].hasAttribute('colspan') ? tr.children[i].textContent.length : 0))));
    const nej = delky.indexOf(Math.max(...delky));
    return {
      table: { headerRows: el.tHead ? 1 : 0, dontBreakRows: true, widths: delky.map((_, i) => (i === nej ? '*' : 'auto')), body },
      layout: { hLineWidth: (i, n) => (i === 0 || i === n.table.body.length ? 0 : 0.5), vLineWidth: () => 0, hLineColor: () => '#ddd6cc',
        paddingTop: () => 3, paddingBottom: () => 3 },
      fontSize: 9, margin: [0, 4, 0, 8],
    };
  }

  // SVG s třídami z CSS → samostatné SVG s barvami v atributech (pdfmake CSS nezná); světlý motiv
  function svg(el, sirka) {
    const kopie = el.cloneNode(true);
    const puvodni = [el, ...el.querySelectorAll('*')], nove = [kopie, ...kopie.querySelectorAll('*')];
    puvodni.forEach((p, i) => {
      const n = nove[i], cs = getComputedStyle(p);
      if (n.tagName === 'title') return;
      for (const v of ['fill', 'stroke', 'stroke-width', 'stroke-dasharray']) {
        const h = cs.getPropertyValue(v);
        if (h && h !== 'none' && !n.getAttribute(v)) n.setAttribute(v, v === 'stroke-width' ? parseFloat(h) : h);
      }
      if (n.tagName === 'text') {
        // svisle na střed bez dominant-baseline (renderer PDF ho nezná)
        const fs = parseFloat(n.getAttribute('font-size')) || 16;
        if (n.getAttribute('dominant-baseline') === 'middle') { n.setAttribute('y', parseFloat(n.getAttribute('y')) + 0.35 * fs); n.removeAttribute('dominant-baseline'); }
        n.setAttribute('font-family', 'Roboto');
      }
    });
    kopie.querySelectorAll('title').forEach(t => t.remove());
    kopie.removeAttribute('class');
    return { svg: kopie.outerHTML, width: sirka };
  }

  function obrazek(fig, sirka) {
    const s = fig.querySelector('svg'), pop = fig.querySelector('figcaption');
    return { stack: [s ? svg(s, sirka) : '', pop ? { text: radek(pop), fontSize: 8, color: SEDA, margin: [0, 2, 0, 0] } : ''], unbreakable: true, margin: [0, 0, 0, 8] };
  }

  function obsah(el) {
    const ven = [];
    for (const n of el.children) {
      if (n.querySelector('[data-akce]')) continue;
      if (n.tagName === 'TABLE') ven.push(tabulka(n));
      else if (n.tagName === 'H3') ven.push({ text: n.textContent, bold: true, fontSize: 12, margin: [0, 10, 0, 4] });
      else if (n.tagName === 'FIGURE') ven.push(obrazek(n, SIRKA));
      else if (n.classList.contains('desky')) {
        // nářezové plány po dvou vedle sebe
        const fig = [...n.querySelectorAll('figure')], w = (SIRKA - 16) / 2;
        for (let i = 0; i < fig.length; i += 2) ven.push({ columns: [obrazek(fig[i], w), fig[i + 1] ? obrazek(fig[i + 1], w) : { text: '' }], columnGap: 16 });
      } else if (n.tagName === 'UL') ven.push({ ul: [...n.children].map(li => ({ text: radek(li) })), fontSize: 9, margin: [0, 0, 0, 6] });
      else if (n.textContent.trim()) ven.push({ text: radek(n), fontSize: n.classList.contains('pozn') ? 8 : 10, color: n.classList.contains('pozn') ? SEDA : undefined, margin: [0, 0, 0, 4] });
    }
    return ven;
  }

  // el = záložka; info = { nadpis, radky: [text…], soubor }
  async function stahni(el, info) {
    await nacti();
    // barvy SVG brát ze světlého motivu
    const koren = document.documentElement, motiv = koren.getAttribute('data-theme');
    koren.setAttribute('data-theme', 'light');
    let telo;
    try { telo = obsah(el); } finally { if (motiv === null) koren.removeAttribute('data-theme'); else koren.setAttribute('data-theme', motiv); }
    const dok = {
      pageSize: 'A4', pageOrientation: 'landscape', pageMargins: [30, 30, 30, 34],
      info: { title: info.nadpis },
      defaultStyle: { font: 'Roboto', fontSize: 10, color: '#2a2622' },
      footer: (str, n) => ({ text: `${info.nadpis} · ${str} / ${n}`, alignment: 'right', fontSize: 7, color: SEDA, margin: [30, 10] }),
      content: [{ text: info.nadpis, bold: true, fontSize: 16, margin: [0, 0, 0, 2] },
        { text: info.radky.join('\n'), fontSize: 8, color: SEDA, margin: [0, 0, 0, 10] }, ...telo],
    };
    await new Promise(ok => window.pdfMake.createPdf(dok).download(info.soubor, ok));
  }

  T.pdf = { stahni };
})(window.Truhla);
