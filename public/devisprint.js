/* ---------- Devis imprimé : A4 paginé, lots par opération, pied de page sur chaque feuille ----------
   La pagination est faite ici (pages A4 de 297 mm mesurées dans la fenêtre d'impression) : chaque feuille a
   son pied de page avec les mentions de l'entreprise et « n/N », quel que soit le navigateur ou la marge choisie.
   Un devis peut regrouper plusieurs opérations d'un même site (« devis groupé ») : chaque opération forme un lot,
   avec ses fournitures et ses prestations, son sous-total et sa prime CEE. */
const DP_MAT = /^(article|appareil|materiel|matériel|fourniture)$/i;
const dpLines = d => ((d.devis || {}).lines || []);
const dpTot = d => { const L = dpLines(d).filter(l => l.kind !== 'cee'); const ht = L.reduce((s, l) => s + r2(n(l.qte) * n(l.puHT)), 0), tva = L.reduce((s, l) => s + r2(n(l.qte) * n(l.puHT)) * n(l.tva) / 100, 0); return { ht: r2(ht), tva: r2(tva), ttc: r2(ht + tva) }; };
const dpNl = s => esc(s || '').replace(/\n/g, '<br>');
const dpEur = v => euro(v);

function dpFooter(E) {
  const L1 = [E.nom, E.adresse, E.email && 'E-mail : ' + E.email, E.tel && 'Tél : ' + E.tel].filter(Boolean).join(' - ');
  const L2 = [E.forme && E.capital ? `${E.forme} au capital de ${E.capital} €` : E.forme, E.rcs && 'RCS : ' + E.rcs, E.siret && 'SIRET : ' + E.siret, E.tva && 'N° TVA intra. : ' + E.tva].filter(Boolean).join(' - ');
  const L3 = [E.rge && 'RGE : ' + E.rge, E.decennale && 'Assurance décennale : ' + E.decennale, E.web].filter(Boolean).join(' - ');
  return [L1, L2, L3].filter(Boolean).map(esc).join('<br>');
}

// lignes d'un devis rangées en lots : description CEE, fournitures, prestations
function dpLots(d) {
  const L = dpLines(d), cee = L.filter(l => l.kind === 'cee'), rest = L.filter(l => l.kind !== 'cee');
  const g = {};
  rest.forEach(l => { const k = l.lot || (DP_MAT.test(l.kind || '') ? 'Fournitures et matériel' : 'Main-d\'œuvre et prestations'); (g[k] = g[k] || []).push(l); });
  const order = Object.keys(g).sort((a, b) => (a === 'Fournitures et matériel' ? -1 : b === 'Fournitures et matériel' ? 1 : a.localeCompare(b)));
  return { cee, lots: order.map(k => ({ nom: k, lines: g[k] })) };
}

// blocs à paginer : 'b' bloc insécable, 'row' ligne de tableau (l'en-tête du tableau est répété)
function dpBlocks(ds, opt) {
  const E = S.entreprise || {}, d0 = ds[0], C = d0.client || {}, T = d0.travaux || {}, K = d0.contact || {}, Sg = d0.signataire || {};
  const num = opt.num, B = [];
  const typo = [d0.batiment, d0.typologie].filter(Boolean).join(', ');
  B.push({ t: 'b', h: `<header class="dp-top"><div class="dp-logo"><img src="${esc(E.logo || location.origin + '/logo.png')}" alt="${esc(E.nom || '')}"></div></header>
    <div class="dp-head"><div><div class="dp-band">DEVIS ${esc(num)}</div>
      <div class="dp-meta">Numéro client : ${esc(d0.ref || '')}<br>Date : ${esc(frDate(opt.date))}${opt.validite ? `<br>Validité : ${esc(opt.validite)}` : ''}</div>
      <div class="dp-box"><div class="dp-lab">Adresse des travaux</div><b>${esc(d0.batiment || C.raison || '')}</b><br>${esc(T.adresse || '')}${K.nom ? `<br>Contact sur site : ${esc(K.nom)}${K.tel ? ', ' + esc(K.tel) : ''}` : ''}</div></div>
      <div class="dp-box dp-cli"><div class="dp-lab">Client</div><b class="dp-cn">${esc(C.raison || '')}</b><br>${C.coBenef ? esc(C.coBenef) + '<br>' : ''}${C.siret ? 'SIRET : ' + esc(C.siret) + '<br>' : ''}${esc(C.adressePostale || C.siege || '')}${C.tel || K.tel || C.contactTel ? '<br>Tél : ' + esc(C.tel || C.contactTel || K.tel) : ''}${C.email || C.contactEmail || K.email ? '<br>E-mail : ' + esc(C.email || C.contactEmail || K.email) : ''}${Sg.nom ? `<br>Représenté par : ${esc(Sg.nom)}${Sg.fonction ? ', ' + esc(Sg.fonction) : ''}` : ''}${typo ? `<br><span class="dp-tag">${esc(typo)}</span>` : ''}${dpCliExtra(d0)}</div></div>` });
  if (ds.length > 1) B.push({ t: 'b', h: `<div class="dp-sum-ops"><b>Ce devis regroupe ${ds.length} opérations :</b> ${ds.map((d, i) => `Lot ${i + 1}, ${esc(d.fiche || 'travaux')}`).join(' ; ')}.</div>` });
  const totals = { ht: 0, tva: 0, ttc: 0, prime: 0, tvaBy: {} };
  ds.forEach((d, i) => {
    const F = comp(d).fin, t = dpTot(d), { cee, lots } = dpLots(d), lib = d.secteur === 'libre' || !n(F.primeTTC);
    const lot = ds.length > 1 ? `Lot ${i + 1}` : '';
    B.push({ t: 'row', h: `<tr class="dp-op"><td colspan="5">${lot ? `<span class="dp-lotn">${lot}</span>` : ''}${esc(d.fiche ? `Opération ${d.fiche}` : 'Travaux')}${(typeof FICHE_TITRE !== 'undefined' && FICHE_TITRE[d.fiche]) ? ' : ' + esc(FICHE_TITRE[d.fiche]) : ''}</td></tr>` });
    cee.forEach(l => B.push({ t: 'row', h: `<tr class="dp-cee"><td colspan="5"><b>${esc(l.titre || '')}</b>${l.designation ? '<br>' + dpNl(l.designation) : ''}</td></tr>` }));
    lots.forEach((g, j) => {
      B.push({ t: 'row', h: `<tr class="dp-lot"><td colspan="5">${lot ? `${i + 1}.${j + 1} ` : ''}${esc(g.nom)}</td></tr>`, lot: true });
      g.lines.forEach(l => {
        const ht = r2(n(l.qte) * n(l.puHT));
        totals.tvaBy[n(l.tva)] = (totals.tvaBy[n(l.tva)] || 0) + ht * n(l.tva) / 100;
        B.push({ t: 'row', h: `<tr><td><b>${esc(l.titre || '')}</b>${l.designation ? `<div class="dp-d">${dpNl(l.designation)}</div>` : ''}</td><td class="r">${fnum(n(l.qte), 2)}${l.unite ? ' ' + esc(l.unite) : ''}</td><td class="r">${dpEur(n(l.puHT))}</td><td class="r">${dpEur(ht)}</td><td class="r">${fnum(n(l.tva), 1)} %</td></tr>` });
      });
    });
    B.push({ t: 'row', h: `<tr class="dp-st"><td colspan="3">${lot ? `Sous-total ${lot}` : 'Sous-total'} HT${!lib ? ` <span class="dp-prime">Prime CEE de l'opération : ${dpEur(F.primeTTC)} TTC</span>` : ''}</td><td class="r">${dpEur(t.ht)}</td><td></td></tr>` });
    totals.ht += t.ht; totals.tva += t.tva; totals.ttc += t.ttc; if (!lib) totals.prime += n(F.primeTTC);
  });
  const del = (S.delegataires || []).find(x => x.nom === d0.delegataire) || {};
  if (totals.prime) B.push({ t: 'b', h: `<div class="dp-terms"><div class="dp-h">Termes et conditions CEE</div>La présente offre comprend une prime d'un montant de ${dpEur(totals.prime)}${ds.length > 1 ? ` (${ds.filter(d => n(comp(d).fin.primeTTC)).map(d => `${esc(d.fiche)} : ${dpEur(comp(d).fin.primeTTC)}`).join(', ')})` : ''}, qui vous est offerte par ${esc(d0.delegataire || '')}${del.siren ? ' (SIREN : ' + esc(del.siren) + ')' : ''} dans le cadre de son rôle actif et incitatif, au titre du dispositif des certificats d'économies d'énergie.</div>` });
  const tvaRows = Object.entries(totals.tvaBy).filter(([, v]) => v).map(([k, v]) => `<tr><td>Total TVA ${fnum(+k, 1)} %</td><td>${dpEur(r2(v))}</td></tr>`).join('') || `<tr><td>Total TVA</td><td>${dpEur(totals.tva)}</td></tr>`;
  const rac = Math.max(0, r2(totals.ttc - totals.prime));
  B.push({ t: 'b', h: `<div class="dp-end"><div class="dp-sign"><b>Signature, date, cachet commercial et mention « Bon pour accord » :</b><div class="small">Nom, prénom et fonction du signataire</div></div>
    <table class="dp-tot"><tbody><tr><td>Total HT</td><td>${dpEur(r2(totals.ht))}</td></tr>${tvaRows}<tr class="ttc"><td>Total TTC</td><td>${dpEur(r2(totals.ttc))}</td></tr>
    ${totals.prime ? `<tr><td>Prime CEE</td><td>− ${dpEur(r2(totals.prime))}</td></tr><tr class="rac"><td>Reste à payer</td><td>${dpEur(rac)}</td></tr>` : `<tr class="rac"><td>Total à payer</td><td>${dpEur(r2(totals.ttc))}</td></tr>`}</tbody></table></div>
    <div class="dp-pay">Mode de paiement : ${esc(E.paiement || 'chèque ou virement')}</div>` });
  return B;
}

const DP_CSS = `
@page{size:A4;margin:0}
*{box-sizing:border-box}
html,body{margin:0;background:#E9EDF2;font:9pt/1.38 "Helvetica Neue",Helvetica,Arial,sans-serif;color:#13233D;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.pb{position:fixed;top:12px;right:12px;z-index:5;font:600 10pt Arial,sans-serif;background:#2A5499;color:#fff;border:0;border-radius:8px;padding:8px 16px;cursor:pointer}
.pb:focus-visible{outline:2px solid #8DBE3F;outline-offset:2px}
.dp-page{width:210mm;height:296.5mm;margin:8mm auto;background:#fff;padding:12mm 13mm 0;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 1px 6px rgba(19,35,61,.18)}
.dp-body{flex:1;min-height:0}
.dp-foot{height:21mm;flex:none;display:grid;grid-template-columns:1fr auto;gap:6mm;align-items:start;border-top:1.2pt solid #8DBE3F;padding-top:2.2mm;font-size:7pt;line-height:1.4;color:#5F6E84;text-align:center}
.dp-foot .pg{font-weight:700;color:#13233D;font-size:8pt;white-space:nowrap}
@media print{html,body{background:#fff}.pb{display:none}.dp-page{margin:0;box-shadow:none;break-after:page}.dp-page:last-child{break-after:auto}}
.dp-top{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:4mm}
.dp-logo img{max-height:22mm;max-width:70mm;display:block}
.dp-head{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6mm;margin-bottom:5mm}
.dp-band{background:#2A5499;color:#fff;font-weight:700;font-size:12.5pt;padding:2.2mm 4mm;border-radius:1.5mm;letter-spacing:.01em}
.dp-meta{margin:2.5mm 0 3mm;font-size:8.6pt;color:#33435A}
.dp-box{border:0.8pt solid #C3CDD8;border-radius:2mm;padding:3mm 3.5mm;font-size:8.6pt;line-height:1.45;overflow-wrap:break-word;min-width:0}
.dp-cli{border-left:3pt solid #2A5499}
.dp-cn{font-size:11pt}
.dp-lab{font-size:7.6pt;font-weight:700;color:#2A5499;margin-bottom:1mm}
.dp-tag{display:inline-block;margin-top:1.5mm;background:#EEF6E3;color:#3C7A1E;border-radius:1mm;padding:.4mm 2mm;font-size:7.8pt}
.dp-sum-ops{background:#EBF1F9;border-left:3pt solid #2A5499;padding:2.5mm 3.5mm;margin-bottom:4mm;font-size:8.6pt;border-radius:0 1.5mm 1.5mm 0}
table.dp-lines{width:100%;border-collapse:collapse;table-layout:fixed}
.dp-lines th{background:#2A5499;color:#fff;font-weight:700;font-size:8.4pt;text-align:left;padding:2mm 2.2mm}
.dp-lines th.r,.dp-lines td.r{text-align:right;white-space:nowrap}
.dp-lines td{padding:1.8mm 2.2mm;border-bottom:0.6pt solid #DCE3EA;vertical-align:top;font-size:8.6pt;overflow-wrap:break-word}
.dp-lines col.c1{width:auto}.dp-lines col.c2{width:20mm}.dp-lines col.c3{width:23mm}.dp-lines col.c4{width:25mm}.dp-lines col.c5{width:14mm}
.dp-op td{background:#2A5499;background:#EBF1F9;color:#21457F;font-weight:700;font-size:9.6pt;border-top:1.4pt solid #2A5499;border-bottom:0;padding-top:2.4mm}
.dp-lotn{display:inline-block;background:#2A5499;color:#fff;border-radius:1mm;padding:.3mm 2mm;margin-right:2mm;font-size:8.2pt}
.dp-cee td{background:#F6F9FC;color:#33435A;font-size:8.2pt;line-height:1.45}
.dp-lot td{font-weight:700;color:#3C7A1E;font-size:8.6pt;border-bottom:0.8pt solid #8DBE3F;padding-top:2.4mm}
.dp-d{color:#5F6E84;font-size:8pt;margin-top:.6mm}
.dp-st td{font-weight:700;background:#F5F7F4;border-bottom:1pt solid #C3CDD8}
.dp-prime{font-weight:600;color:#3C7A1E;margin-left:3mm;font-size:8pt}
.dp-terms{border:0.8pt solid #C3CDD8;border-left:3pt solid #8DBE3F;border-radius:0 2mm 2mm 0;padding:2.8mm 3.5mm;margin:5mm 0 4mm;font-size:8.2pt;color:#33435A}
.dp-h{font-weight:700;color:#13233D;font-size:9.4pt;margin-bottom:1mm}
.dp-end{display:grid;grid-template-columns:minmax(0,1fr) 72mm;gap:0;border:0.8pt solid #C3CDD8;border-radius:2mm;overflow:hidden;background:#F3F5FC}
.dp-sign{padding:3mm 3.5mm;min-height:38mm;font-size:8.4pt}
.dp-tot{border-collapse:collapse;width:100%;background:#fff;border-left:0.8pt solid #C3CDD8}
.dp-tot td{padding:1.6mm 3mm;font-size:8.8pt;border-bottom:0.6pt solid #DCE3EA}
.dp-tot td:last-child{text-align:right;white-space:nowrap}
.dp-tot .ttc td{font-weight:700}
.dp-tot .rac td{background:#2A5499;color:#fff;font-weight:800;font-size:10pt;border-bottom:0}
.dp-pay{font-size:8pt;color:#5F6E84;margin-top:2mm}
.small{font-size:7.6pt;color:#5F6E84}
`;

// mise en pages dans la fenêtre d'impression
async function dpPaginate(w, blocks, footHTML) {
  const doc = w.document;
  try { await doc.fonts.ready; } catch (_) { }
  const arr = x => Array.prototype.slice.call(x);
  const imgs = arr(doc.querySelectorAll('img')); await Promise.all(imgs.map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
  const root = doc.getElementById('pages'); root.innerHTML = '';
  const thead = '<colgroup><col class="c1"><col class="c2"><col class="c3"><col class="c4"><col class="c5"></colgroup><thead><tr><th>Détail</th><th class="r">Quantité</th><th class="r">P.U. HT</th><th class="r">Total HT</th><th class="r">TVA</th></tr></thead>';
  let page, body, table, lastOp = null, lastLot = null;
  const newPage = () => {
    page = doc.createElement('section'); page.className = 'dp-page';
    page.innerHTML = `<div class="dp-body"></div><footer class="dp-foot"><div>${footHTML}</div><div class="pg"></div></footer>`;
    root.appendChild(page); body = page.querySelector('.dp-body'); table = null;
  };
  const fits = () => { const last = body.lastElementChild; return !last || last.getBoundingClientRect().bottom <= body.getBoundingClientRect().bottom - 2; };
  const ensureTable = () => { if (!table) { table = doc.createElement('table'); table.className = 'dp-lines'; table.innerHTML = thead + '<tbody></tbody>'; body.appendChild(table); } return table.tBodies[0]; };
  newPage();
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (b.t === 'b') {
      table = null; const div = doc.createElement('div'); div.innerHTML = b.h; body.appendChild(div);
      if (!fits() && body.children.length > 1) { div.remove(); newPage(); body.appendChild(div); }
      continue;
    }
    // une ligne de tableau ; un titre d'opération ou de lot ne reste jamais seul en bas de page
    const tmp = doc.createElement('tbody'); tmp.innerHTML = b.h; const tr = tmp.firstElementChild;
    const isOp = tr.classList.contains('dp-op'), isLot = tr.classList.contains('dp-lot') || tr.classList.contains('dp-cee');
    if (isOp) { lastOp = tr.cloneNode(true); lastLot = null; } else if (tr.classList.contains('dp-lot')) lastLot = tr.cloneNode(true);
    const tb = ensureTable(); tb.appendChild(tr);
    let ok = fits();
    if (ok && (isOp || isLot) && i + 1 < blocks.length && blocks[i + 1].t === 'row') {
      const t2 = doc.createElement('tbody'); t2.innerHTML = blocks[i + 1].h; const nx = t2.firstElementChild; tb.appendChild(nx); ok = fits(); nx.remove();
    }
    if (!ok && tb.children.length > 1) {
      tr.remove(); newPage(); const tb2 = ensureTable();
      if (!isOp && lastOp) { const c = lastOp.cloneNode(true); c.cells[0].insertAdjacentHTML('beforeend', ' <span style="font-weight:400">(suite)</span>'); tb2.appendChild(c); }
      if (!isOp && !tr.classList.contains('dp-lot') && lastLot) { const c = lastLot.cloneNode(true); c.cells[0].insertAdjacentHTML('beforeend', ' <span style="font-weight:400">(suite)</span>'); tb2.appendChild(c); }
      tb2.appendChild(tr);
    }
  }
  const pages = arr(root.querySelectorAll('.dp-page'));
  pages.forEach((p, i) => { p.querySelector('.pg').textContent = `${i + 1}/${pages.length}`; });
  const bt = doc.querySelector('.pb'); if (bt) { bt.disabled = false; bt.textContent = `Imprimer ou enregistrer en PDF (${pages.length} page${pages.length > 1 ? 's' : ''})`; }
}

function dpOpen(ds, opt) {
  const E = S.entreprise || {}, C = (ds[0].client || {});
  // la page générée se met en pages elle-même au chargement (elle s'ouvre dans un nouvel onglet)
  const data = JSON.stringify({ blocks: dpBlocks(ds, opt), foot: dpFooter(E) }).replace(/</g, '\\u003c');
  const w = window.open('', '_blank'); if (!w) return toast('Autorisez l\'ouverture des fenêtres pour imprimer le devis');
  w.document.write(`<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Devis ${esc(opt.num)} ${esc(C.raison || '')}</title>
    <style>${DP_CSS}</style></head>
    <body class="hmdoc" data-doc="devis"><button class="pb" type="button" disabled onclick="print()">Mise en page…</button><div id="pages"></div>
    <script>${dpPaginate.toString()}
    const DP = ${data};
    window.addEventListener('load', () => { dpPaginate(window, DP.blocks, DP.foot); setTimeout(() => dpPaginate(window, DP.blocks, DP.foot), 700); });<\/script></body></html>`);
  w.document.close();
}

// devis de ce dossier
printDevis = function () {
  if (!D || !D.devis) return toast('Aucun devis à imprimer');
  return dpOpen([D], { num: D.devis.num || D.ref, date: D.devis.date || new Date().toISOString(), validite: (S.entreprise || {}).validite || '' });
};
// devis groupé : toutes les opérations du même site qui ont un devis
async function printDevisSite() {
  const g = (typeof sitesGroup === 'function' ? await sitesGroup() : [D]).map(d => d.id === D.id ? D : d);
  const key = typeof siteKeyOf === 'function' ? siteKeyOf(D) : '';
  const ds = g.filter(d => (key ? siteKeyOf(d) === key : d.id === D.id) && dpLines(d).length).sort((a, b) => String(a.ref).localeCompare(String(b.ref)));
  if (!ds.length) return toast('Aucun devis sur ce site');
  return dpOpen(ds, { num: (D.devis && D.devis.num ? D.devis.num : D.ref) + (ds.length > 1 ? '-G' : ''), date: new Date().toISOString(), validite: (S.entreprise || {}).validite || '' });
}

// bouton « devis groupé du site » dans l'onglet Devis
if (typeof tabDevis === 'function') {
  const _tdPrint = tabDevis;
  tabDevis = async function () {
    const r = await _tdPrint.apply(this, arguments);
    try {
      const b = $('#dvPrint'); if (b) b.onclick = printDevis;
      if (b && !$('#dvPrintSite') && typeof sitesGroup === 'function') {
        const g = await sitesGroup(), key = siteKeyOf(D), nb = g.filter(d => siteKeyOf(d) === key && dpLines(d.id === D.id ? D : d).length).length;
        if (nb > 1 && !$('#dvPrintSite')) { b.insertAdjacentHTML('afterend', `<button class="btn s" type="button" id="dvPrintSite" title="Un seul devis avec un lot par opération du site">Devis groupé du site (${nb} opérations)</button>`); $('#dvPrintSite').onclick = printDevisSite; }
      }
    } catch (e) { console.error(e); }
    return r;
  };
}

// zone climatique et catégorie du ménage dans l'encadré du client (particuliers)
function dpCliExtra(d) {
  const T = d.travaux || {}, z = T.zone || (typeof CEE !== 'undefined' && T.cp ? CEE.zoneOf(CEE.depFromCP(T.cp)) : ''), out = [];
  if (z) out.push('Zone climatique : ' + z);
  if (typeof isB2C === 'function' && isB2C(d) && typeof categorieMenage === 'function' && typeof menageRetenu === 'function') {
    const cat = categorieMenage(menageRetenu(d), T.cp || ((d.client || {}).adrGeo || {}).cp);
    if (cat) out.push('Catégorie du ménage : ' + CAT_LAB[cat]);
  }
  return out.length ? '<br>' + out.map(esc).join('<br>') : '';
}
