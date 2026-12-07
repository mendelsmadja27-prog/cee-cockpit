/* ---------- Catalogue : fiches fabricant pré-remplies, prix d'achat et de vente, prestations liées aux produits,
   sélection du matériel dans le devis et report d'une variante de chaufferie dans le devis ---------- */
TEXTS.splice(0, TEXTS.length, -25, -20, -15, -10, -7, -5, -2, 0, 2, 5, 7);

// fiches fabricant ajoutées au catalogue Pixel (sans écraser un produit du même nom)
const _loadCat_c2 = loadCat;
loadCat = async function () {
  let c = await _loadCat_c2();
  if (!c) { CAT = window.CAT = c = { maj: '', produits: [], prestations: [], marques: [], vide: true }; }
  if (!c._seeded && typeof PRODUITS_SEED !== 'undefined') {
    const have = new Set(c.produits.map(p => p.ref));
    PRODUITS_SEED.forEach(p => { if (!have.has(p.ref)) c.produits.push(JSON.parse(JSON.stringify(p))); });
    if (!c.marques.includes('MIDEA')) c.marques.push('MIDEA');
    c._seeded = true;
  }
  return c;
};

/* ---------- Prestations : compléments CRM (prix, opérations et produits liés) ---------- */
const prestKey = x => (x.t + '|' + String(x.d || '').slice(0, 60)).replace(/\s+/g, ' ');
function prestOv() { S.prestas = S.prestas || {}; return S.prestas; }
function allPrestations() {
  const base = (window.CAT && CAT.prestations) || [], ov = prestOv(), seen = new Set();
  const out = base.map(x => { const k = prestKey(x); seen.add(k); return Object.assign({ k }, x, ov[k] || {}); });
  Object.entries(ov).forEach(([k, x]) => { if (!seen.has(k) && x.t) out.push(Object.assign({ k }, x)); });
  return out.filter(x => !x.supprime);
}
const listOf = s => String(s || '').split(/[,;\n]/).map(x => x.trim()).filter(Boolean);
const prestationsDuProduit = ref => allPrestations().filter(x => listOf(x.produits).includes(ref));
const prixHT = v => v === '' || v == null ? '' : euro(pf(v));

function renderPrestation(k) {
  const isNew = !k, x = isNew ? { t: '', d: '', unite: 'forfait' } : allPrestations().find(p => p.k === k);
  if (!x) { $('#app').innerHTML = '<div class="card"><p>Prestation introuvable.</p><a class="btn s" href="#/catalogue">Retour au catalogue</a></div>'; return; }
  const ed = JSON.parse(JSON.stringify(x)); let key = isNew ? '' : k;
  const refs = allProduits().map(p => p.ref);
  $('#app').innerHTML = `<div class="card"><a class="small" href="#/catalogue">Catalogue</a><div class="row"><h1 style="flex:1">${isNew ? 'Nouvelle prestation' : esc(x.t)}</h1>${isNew ? '' : '<button class="btn s d" type="button" id="psDel">Masquer du catalogue</button>'}</div>
    <p class="sub">Les modifications s'enregistrent toutes seules.</p>
    <div class="grid g3"><label class="f">Titre<input data-ps="t" value="${esc(ed.t)}"></label><label class="f">Unité<input data-ps="unite" value="${esc(ed.unite || '')}" placeholder="forfait, U, m²…"></label><label class="f">TVA (%)<input data-ps="tva" inputmode="decimal" value="${esc(ed.tva ?? '')}" placeholder="selon le devis"></label>
    <label class="f">Prix d'achat HT (€)<input data-ps="achatHT" inputmode="decimal" value="${esc(ed.achatHT || '')}"></label><label class="f">Prix de vente HT (€)<input data-ps="venteHT" inputmode="decimal" value="${esc(ed.venteHT || '')}"></label></div>
    <label class="f wide">Désignation<textarea data-ps="d" rows="6">${esc(ed.d || '')}</textarea></label>
    <h3>Opérations liées</h3><label class="f wide">Codes de fiches, séparés par des virgules<input data-ps="fiches" value="${esc(ed.fiches || '')}" placeholder="BAR-TH-179, BAT-TH-163" list="psFiches"><datalist id="psFiches">${Object.keys(FICHE_TITRE).map(c => `<option value="${c}">${esc(FICHE_TITRE[c])}</option>`).join('')}</datalist></label>
    <h3>Produits liés</h3><p class="small muted">Quand un de ces produits est ajouté à un devis, la prestation est proposée avec lui.</p>
    <div id="psProds">${listOf(ed.produits).map((r, i) => `<div class="row" style="gap:8px;margin:4px 0"><span style="flex:1"><a href="#/catalogue/p/${encodeURIComponent(r)}">${esc(r)}</a></span><button class="btn s d" type="button" data-psx="${i}">Retirer</button></div>`).join('') || '<p class="small muted">Aucun produit lié.</p>'}</div>
    <div class="row" style="gap:8px"><input id="psAddRef" list="psRefs" placeholder="Référence du produit" style="flex:1" autocomplete="off"><datalist id="psRefs">${refs.slice(0, 2500).map(r => `<option value="${esc(r)}">`).join('')}</datalist><button class="btn s" type="button" id="psAdd">Lier ce produit</button></div></div>`;
  const save = () => {
    if (!ed.t) return toast('Renseignez le titre');
    const ov = prestOv(), base = ((window.CAT && CAT.prestations) || []).find(p => prestKey(p) === key);
    if (!key) key = 'crm-' + rid(8);
    const diff = {}; Object.keys(ed).forEach(f => { if (f !== 'k' && (!base || JSON.stringify(ed[f]) !== JSON.stringify(base[f]))) diff[f] = ed[f]; });
    ov[key] = diff; dirtyS();
    if (isNew) history.replaceState(null, '', '#/catalogue/s/' + encodeURIComponent(key));
  };
  $$('[data-ps]').forEach(el => el.onchange = () => { ed[el.dataset.ps] = el.value; save(); });
  $$('[data-psx]').forEach(b => b.onclick = () => { const L = listOf(ed.produits); L.splice(+b.dataset.psx, 1); ed.produits = L.join(', '); save(); renderPrestation(key); });
  $('#psAdd').onclick = () => { const r = $('#psAddRef').value.trim(); if (!r) return; const L = listOf(ed.produits); if (!L.includes(r)) L.push(r); ed.produits = L.join(', '); save(); renderPrestation(key); };
  const dl = $('#psDel'); if (dl) dl.onclick = () => { if (!confirm('Masquer cette prestation du catalogue du CRM ?')) return; ed.supprime = true; save(); location.hash = '#/catalogue'; };
}

/* ---------- Fiche produit : prix et prestations liées ---------- */
const _renderProduit_c2 = renderProduit;
renderProduit = function (ref) {
  _renderProduit_c2(ref);
  const card = $('#app .card'); if (!card || !ref) return;
  const p = prodByRef(ref) || {}, ps = prestationsDuProduit(ref);
  const box = document.createElement('div');
  box.innerHTML = `<h3>Prix</h3><div class="grid g3"><label class="f">Prix d'achat HT (€)<input data-pp="achatHT" inputmode="decimal" value="${esc(p.achatHT || '')}"></label><label class="f">Prix de vente HT (€)<input data-pp="venteHT" inputmode="decimal" value="${esc(p.venteHT || '')}"></label><label class="f">Unité<input data-pp="unite" value="${esc(p.unite || '')}" placeholder="U"></label></div>
    ${pf(p.achatHT) && pf(p.venteHT) ? `<p class="small">Marge : ${euro(pf(p.venteHT) - pf(p.achatHT))} HT par unité (${fnum((pf(p.venteHT) - pf(p.achatHT)) / pf(p.venteHT) * 100)} % du prix de vente).</p>` : ''}
    <h3>Prestations liées</h3>${ps.length ? ps.map(x => `<div><a href="#/catalogue/s/${encodeURIComponent(x.k)}">${esc(x.t)}</a> <span class="small muted">${prixHT(x.venteHT)}</span></div>`).join('') : '<p class="small muted">Aucune. Liez une prestation à ce produit depuis sa fiche dans l\'onglet Prestations.</p>'}
    ${p.source ? `<p class="small muted">Source des données : ${esc(p.source)}.</p>` : ''}`;
  const h = [...card.querySelectorAll('h3')].find(x => x.textContent === 'Documents'); if (h) h.before(box); else card.appendChild(box);
  box.querySelectorAll('[data-pp]').forEach(el => el.onchange = () => { const ov = prodOv(); ov[ref] = Object.assign(ov[ref] || { ref }, { [el.dataset.pp]: el.value }); dirtyS(); renderProduit(ref); });
};

/* ---------- Liste du catalogue : colonnes de prix, prestations cliquables ---------- */
const _renderCatalogue_c2 = renderCatalogue;
renderCatalogue = async function () {
  const h = location.hash.replace(/^#\/?/, '').split('/');
  if (h[1] === 's' || h[1] === 'nouvelle-prestation') { await whoami(); if (!isStaff()) { location.hash = '#/'; return; } await loadCat(); return renderPrestation(h[1] === 's' ? decodeURIComponent(h.slice(2).join('/')) : ''); }
  const c = await loadCat(), origP = c && c.prestations;
  if (c) c.prestations = allPrestations();
  try { await _renderCatalogue_c2(); } finally { if (c) c.prestations = origP; }
  if (h[1] === 'p' || h[1] === 'nouveau') return;
  const app = $('#app'), tbl = app && app.querySelector('.tbl'); if (!tbl) return;
  if (CQ.tab === 'produits') {
    const ths = tbl.querySelectorAll('thead th'); if (ths[4]) ths[4].insertAdjacentHTML('afterend', '<th class="r">Achat HT</th><th class="r">Vente HT</th>');
    tbl.querySelectorAll('tbody tr').forEach(tr => { const a = tr.querySelector('td:nth-child(2) a'), td = tr.querySelectorAll('td')[4]; if (!a || !td) return; const p = prodByRef(decodeURIComponent(a.getAttribute('href').split('/p/')[1])) || {}; td.insertAdjacentHTML('afterend', `<td class="r num small">${prixHT(p.achatHT)}</td><td class="r num small">${prixHT(p.venteHT)}</td>`); });
  }
  if (CQ.tab === 'prestations') {
    const L = allPrestations(), head = app.querySelector('.card .row'); if (head && isStaff()) head.insertAdjacentHTML('beforeend', '<a class="btn s" href="#/catalogue/nouvelle-prestation">Nouvelle prestation</a>');
    const ths = tbl.querySelectorAll('thead th'); if (ths[1]) ths[1].insertAdjacentHTML('afterend', '<th>Liée à</th><th class="r">Vente HT</th>');
    tbl.querySelectorAll('tbody tr').forEach(tr => {
      const b = tr.querySelector('td:first-child b'), tdD = tr.querySelectorAll('td')[1]; if (!b || !tdD) return;
      const sum = (tdD.querySelector('summary') || {}).textContent || '', x = L.find(p => p.t === b.textContent && String(p.d || '').startsWith(sum.replace(/…$/, '').slice(0, 40))) || L.find(p => p.t === b.textContent);
      if (!x) return;
      b.outerHTML = `<a href="#/catalogue/s/${encodeURIComponent(x.k)}"><b>${esc(x.t)}</b></a>`;
      const lies = listOf(x.fiches).concat(listOf(x.produits));
      tdD.insertAdjacentHTML('afterend', `<td class="small">${lies.length ? esc(lies.slice(0, 3).join(', ')) + (lies.length > 3 ? ` et ${lies.length - 3} autre(s)` : '') : '<span class="muted">rien</span>'}</td><td class="r num small">${prixHT(x.venteHT)}</td>`);
    });
  }
};

/* ---------- Devis : choisir le matériel et les prestations du catalogue ---------- */
const tvaDefaut = () => (D.secteur === 'maison' || D.secteur === 'residentiel' || /^BAR-/.test(D.fiche || '')) ? 5.5 : 20;
function ligneProduit(p, qte, extra) {
  return Object.assign({ id: rid(8), kind: 'article', ref: p.ref, titre: [p.mq, p.ref].filter(Boolean).join(' '), designation: p.des || '', qte: String(qte || 1), unite: p.unite || 'U', puHT: p.venteHT || '', achatHT: p.achatHT || '', tva: tvaDefaut() }, extra || {});
}
function lignePrestation(x, qte, extra) {
  return Object.assign({ id: rid(8), kind: 'article', titre: x.t, designation: x.d || '', qte: String(qte || 1), unite: x.unite || 'forfait', puHT: x.venteHT || '', achatHT: x.achatHT || '', tva: x.tva !== undefined && x.tva !== '' ? x.tva : tvaDefaut() }, extra || {});
}
function ajouterAuDevis(p, qte, avecPrest, extra) {
  const L = D.devis.lines, iCee = L.findIndex(l => l.kind === 'cee'), add = [ligneProduit(p, qte, extra)];
  if (avecPrest) prestationsDuProduit(p.ref).forEach(x => add.push(lignePrestation(x, /^u$/i.test(x.unite || '') ? qte : 1, extra)));
  L.splice(iCee >= 0 ? iCee : L.length, 0, ...add);
  return add.length;
}
const _tabDevis_c2 = tabDevis;
tabDevis = async function () {
  await loadCat();
  await _tabDevis_c2();
  const art = $('#dvArt'); if (!art || !D.devis || $('#dvPick')) return;
  const prods = allProduits(), prests = allPrestations();
  const opts = prods.slice(0, 2500).map(p => `<option value="${esc(p.ref)}">${esc([p.mq, p.c, p.venteHT ? euro(pf(p.venteHT)) + ' HT' : ''].filter(Boolean).join(', '))}</option>`).join('')
    + prests.map(x => `<option value="Prestation : ${esc(x.t)}">${esc(x.venteHT ? euro(pf(x.venteHT)) + ' HT' : 'prestation')}</option>`).join('');
  art.closest('.row').insertAdjacentHTML('afterend', `<div class="row" id="dvPick" style="gap:8px;margin-top:8px;align-items:flex-end"><label class="f" style="flex:2;margin:0">Matériel ou prestation du catalogue<input id="dvPickQ" list="dvPickL" placeholder="Tapez une référence, une marque ou un mot" autocomplete="off"><datalist id="dvPickL">${opts}</datalist></label><label class="f" style="width:90px;margin:0">Quantité<input id="dvPickN" inputmode="decimal" value="1"></label><label class="small" style="margin-bottom:10px"><input type="checkbox" id="dvPickP" checked> avec les prestations liées</label><button class="btn s p" type="button" id="dvPickGo">Ajouter au devis</button></div>`);
  $('#dvPickGo').onclick = () => {
    const v = $('#dvPickQ').value.trim(), q = pf($('#dvPickN').value) || 1; if (!v) return;
    let nb = 0;
    if (v.startsWith('Prestation : ')) { const x = prests.find(p => p.t === v.slice(13)); if (x) { const L = D.devis.lines, i = L.findIndex(l => l.kind === 'cee'); L.splice(i >= 0 ? i : L.length, 0, lignePrestation(x, q)); nb = 1; } }
    else { const p = prods.find(x => x.ref === v); if (p) nb = ajouterAuDevis(p, q, $('#dvPickP').checked); }
    if (!nb) return toast('Introuvable dans le catalogue');
    dirtyD(); toast(nb > 1 ? `${nb} lignes ajoutées (produit et prestations liées)` : 'Ligne ajoutée'); tabDevis();
  };
  // variante de chaufferie retenue : report du matériel dans le devis
  const P = D.pac || {}, v = (P.variantes || []).find(x => x.id === P.active);
  if (v && PAC_FICHES.includes(D.fiche)) {
    $('#dvPick').insertAdjacentHTML('afterend', `<div class="row" style="margin-top:8px"><button class="btn s" type="button" id="dvVar">Mettre le matériel de « ${esc(v.nom)} » dans le devis</button><span class="small muted">Remplace les lignes déjà reportées depuis une variante.</span></div>`);
    $('#dvVar').onclick = () => {
      D.devis.lines = D.devis.lines.filter(l => !l.fromVar);
      let nb = 0, miss = [];
      const put = (list, lab) => (list || []).forEach(l => { const p = prodByRef(l.ref); if (!p) { if (l.ref) miss.push(l.ref); return; } nb += ajouterAuDevis(p, pf(l.nb) || 1, true, { fromVar: v.id, ...(lab ? { titre: [p.mq, p.ref].filter(Boolean).join(' ') + lab } : {}) }); });
      put(v.pacs); if (v.config === 'ee_ae') put(v.captage, ' (captage, hors calcul de puissance)'); if (v.config === 'hyb_neuve') put(v.neuves);
      dirtyD(); toast(nb ? `${nb} ligne(s) reportée(s)` + (miss.length ? `, introuvable(s) : ${miss.join(', ')}` : '') : 'Aucun matériel dans la variante'); tabDevis();
    };
  }
};
