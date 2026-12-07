/* ---------- Catalogue de l'opération dans le devis, et déstratificateurs intégrés au Catalogue général ----------
   Le devis garde ses scénarios ; en dessous, la liste des produits et prestations du catalogue qui concernent la fiche du dossier,
   à consulter et à ajouter au devis. Les modèles de déstratificateurs se modifient désormais dans Catalogue, onglet Déstratificateurs. */
const OP_RULES = [
  { re: /^(BAR-TH-(171|172|179|180|159)|BAT-TH-(163|164|158|141))$/, cats: ['Chauffage'], kw: /pompe\s*à\s*chaleur|\bPAC\b|air\s*\/\s*eau|eau\s*\/\s*eau|monobloc|hydrokit|module hydraulique|ballon tampon|bouteille de découplage/i },
  { re: /^(BAT-TH-142|IND-BA-110)$/, cats: [], kw: /déstrat|brasseur|coffret|thermostat|régulation/i, destrat: true },
  { re: /^(BAT-TH-134|IND-UT-116|BAT-TH-139|AGRI-TH-104)$/, cats: [], kw: /froid|HP flottante|haute pression|condenseur|détendeur électronique|régulat/i },
  { re: /^(BAR-TH-161|RES-CH-106|BAT-TH-146|IND-UT-121)$/, cats: ['Calorifuge'], kw: /calorifug|matelas|point singulier|vanne|bride/i },
  { re: /^(BAR-EN|BAT-EN|IND-EN)-/, cats: ['Isolation'], kw: /isolant|isolation|laine|polyur|polystyr/i },
  { re: /^(BAR-TH-125|BAR-TH-127|BAT-TH-125|BAT-TH-126)$/, cats: ['Ventilation'], kw: /ventilation|VMC|double flux|caisson/i },
  { re: /^(BAR-TH-(106|107|113|165)|BAT-TH-(102|157)|IND-UT-105)$/, cats: [], kw: /chaudière|brûleur|condensation/i }
];
const opRule = f => OP_RULES.find(r => r.re.test(f || ''));
function produitsOp(fiche) {
  const r = opRule(fiche), out = [];
  allProduits().forEach(p => {
    const bar = listOf(p.baremes).map(x => x.toUpperCase()), txt = [p.ref, p.mq, p.des, p.c].join(' ');
    let score = bar.includes(fiche) ? 3 : 0;
    if (!score && r && (r.cats.includes(p.c) || !r.cats.length) && r.kw.test(txt)) score = r.cats.includes(p.c) ? 2 : 1;
    if (score) out.push({ p, score });
  });
  return out.sort((a, b) => b.score - a.score || String(a.p.mq || '').localeCompare(String(b.p.mq || '')) || String(a.p.ref).localeCompare(String(b.p.ref)));
}
function prestationsOp(fiche) {
  const r = opRule(fiche);
  return allPrestations().filter(x => listOf(x.fiches).map(s => s.toUpperCase()).includes(fiche) || (r && r.kw.test(x.t + ' ' + (x.d || ''))));
}
const CD = { q: '', tab: 'produits', max: 60 };
function catOpCard() {
  const f = D.fiche; if (!f) return `<div class="card" id="catOp"><h2>Catalogue de l'opération</h2><p class="muted">Choisissez la fiche du dossier pour voir le matériel et les prestations qui s'y rattachent.</p></div>`;
  const words = CD.q.toLowerCase().split(/\s+/).filter(Boolean), hit = s => words.every(w => s.toLowerCase().includes(w));
  const P = produitsOp(f).filter(x => !words.length || hit([x.p.ref, x.p.mq, x.p.des].join(' ')));
  const X = prestationsOp(f).filter(x => !words.length || hit(x.t + ' ' + (x.d || '')));
  const rule = opRule(f), M = rule && rule.destrat ? (S.catalogue || []).filter(m => m.actif !== false) : [];
  const tabs = [['produits', `Matériel (${P.length})`], ['prestations', `Prestations (${X.length})`]].concat(M.length ? [['destrat', `Déstratificateurs (${M.length})`]] : []);
  let body = '';
  if (CD.tab === 'produits') body = P.length ? `<table class="tbl small"><thead><tr><th>Référence</th><th>Désignation</th><th class="r">Vente HT</th><th></th></tr></thead><tbody>${P.slice(0, CD.max).map(({ p }) => `<tr><td><a href="#/catalogue/p/${encodeURIComponent(p.ref)}" target="_blank" rel="noopener"><b>${esc(p.ref)}</b></a><div class="muted">${esc(p.mq || '')}</div></td><td><details><summary>${esc(String(p.des || '').slice(0, 100))}${String(p.des || '').length > 100 ? '…' : ''}</summary>${esc(p.des || '')}</details></td><td class="r num">${p.venteHT ? euro(pf(p.venteHT)) : '<span class="muted">à chiffrer</span>'}</td><td class="r"><button class="btn s" type="button" data-cop="${esc(p.ref)}">Ajouter</button></td></tr>`).join('')}</tbody></table>${P.length > CD.max ? `<button class="btn s" type="button" id="copMore">Afficher plus (${P.length - CD.max})</button>` : ''}` : '<p class="muted">Aucun matériel du catalogue ne se rattache à cette fiche.</p>';
  else if (CD.tab === 'prestations') body = X.length ? `<table class="tbl small"><thead><tr><th>Prestation</th><th class="r">Vente HT</th><th></th></tr></thead><tbody>${X.map(x => `<tr><td><b>${esc(x.t)}</b><details><summary class="muted">Désignation</summary>${esc(x.d || '')}</details></td><td class="r num">${x.venteHT ? euro(pf(x.venteHT)) : '<span class="muted">à chiffrer</span>'}</td><td class="r"><button class="btn s" type="button" data-cox="${esc(x.k)}">Ajouter</button></td></tr>`).join('')}</tbody></table>` : '<p class="muted">Aucune prestation rattachée à cette fiche. Une prestation se rattache depuis sa page dans le Catalogue.</p>';
  else body = `<table class="tbl small"><thead><tr><th>Modèle</th><th class="r">Débit V1</th><th class="r">Pose</th><th class="r">Prix achat HT</th><th></th></tr></thead><tbody>${M.map((m, i) => `<tr><td><b>${esc(modelKey(m))}</b></td><td class="r num">${m.debitV1 ? fnum(n(m.debitV1)) + ' m³/h' : '–'}</td><td class="r num">${esc([m.hMin, m.hMax].filter(Boolean).join(' à '))} m</td><td class="r num">${m.prix ? euro(pf(m.prix)) : '–'}</td><td class="r"><button class="btn s" type="button" data-com="${i}">Ajouter</button></td></tr>`).join('')}</tbody></table>`;
  return `<div class="card" id="catOp"><div class="row"><h2 style="flex:1">Catalogue de l'opération ${esc(f)}</h2><a class="btn s" href="#/catalogue">Tout le catalogue</a></div>
    <p class="sub">Le matériel et les prestations qui concernent ${esc(f)}, pour modifier le devis. Les lignes s'ajoutent avant la ligne de prime CEE.</p>
    <nav class="tabs">${tabs.map(([k, l]) => `<a href="#" data-cot="${k}" class="${CD.tab === k ? 'on' : ''}">${l}</a>`).join('')}</nav>
    <label class="f"><span class="sr">Filtrer</span><input id="copQ" type="search" value="${esc(CD.q)}" placeholder="Filtrer : référence, marque, mot de la désignation"></label>
    <div style="overflow-x:auto">${body}</div></div>`;
}
function bindCatOp() {
  const re = () => { const c = $('#catOp'); if (!c) return; c.outerHTML = catOpCard(); bindCatOp(); };
  $$('[data-cot]').forEach(a => a.onclick = e => { e.preventDefault(); CD.tab = a.dataset.cot; CD.max = 60; re(); });
  const q = $('#copQ'); if (q) q.oninput = () => { clearTimeout(q._t); q._t = setTimeout(() => { CD.q = q.value; re(); const x = $('#copQ'); if (x) { x.focus(); x.setSelectionRange(x.value.length, x.value.length); } }, 250); };
  const mo = $('#copMore'); if (mo) mo.onclick = () => { CD.max += 200; re(); };
  const done = nb => { dirtyD(); toast(nb > 1 ? `${nb} lignes ajoutées` : 'Ligne ajoutée au devis'); const y = window.scrollY; tabDevis().then(() => window.scrollTo(0, y)); };
  $$('[data-cop]').forEach(b => b.onclick = () => { const p = prodByRef(b.dataset.cop); if (!p || !D.devis) return; done(ajouterAuDevis(p, 1, false)); });
  $$('[data-cox]').forEach(b => b.onclick = () => { const x = allPrestations().find(y => y.k === b.dataset.cox); if (!x || !D.devis) return; const L = D.devis.lines, i = L.findIndex(l => l.kind === 'cee'); L.splice(i >= 0 ? i : L.length, 0, lignePrestation(x, 1)); done(1); });
  $$('[data-com]').forEach(b => b.onclick = () => { const m = (S.catalogue || []).filter(x => x.actif !== false)[+b.dataset.com]; if (!m || !D.devis) return; const L = D.devis.lines, i = L.findIndex(l => l.kind === 'cee'); L.splice(i >= 0 ? i : L.length, 0, { id: rid(8), kind: 'article', titre: modelKey(m), designation: `Déstratificateur caréné thermostaté ${modelKey(m)}${m.debitV1 ? ', débit ' + fnum(n(m.debitV1)) + ' m³/h' : ''}`, qte: '1', unite: 'U', puHT: '', achatHT: m.prix || '', tva: tvaDefaut() }); done(1); });
}
if (typeof tabDevis === 'function') {
  const _tdCat = tabDevis;
  tabDevis = async function () {
    await _tdCat.apply(this, arguments);
    const t = $('#tab'); if (!t || !D || !D.devis || $('#catOp')) return;
    const anchor = $('#formsCard');
    if (anchor) anchor.insertAdjacentHTML('beforebegin', catOpCard()); else t.insertAdjacentHTML('beforeend', catOpCard());
    bindCatOp();
  };
}

/* ---------- Catalogue : déstratificateurs modifiables sur place ---------- */
const DST_COLS = [['marque', 'Marque'], ['modele', 'Modèle'], ['debitV1', 'Débit V1 (m³/h)'], ['puissanceV1', 'Puiss. V1 (W)'], ['debitV2', 'Débit V2'], ['puissanceV2', 'Puiss. V2'], ['debitV3', 'Débit V3'], ['puissanceV3', 'Puiss. V3'], ['hMin', 'Pose min (m)'], ['hMax', 'Pose max (m)'], ['bruit', 'Bruit dB(A)'], ['prix', 'Achat HT'], ['actif', 'Actif', 'chk'], ['note', 'Note']];
if (typeof renderCatalogue === 'function') {
  const _rcDst = renderCatalogue;
  renderCatalogue = async function () {
    await _rcDst.apply(this, arguments);
    const h = location.hash.replace(/^#\/?/, '').split('/');
    if (h[1] || CQ.tab !== 'destrat') return;
    const tbl = $('#app .tbl'); if (!tbl) return;
    const box = tbl.parentElement, prev = tbl.previousElementSibling;
    if (prev && prev.tagName === 'P') prev.remove();
    S.catalogue = S.catalogue || [];
    const vd = (m, k) => m[k] !== '' && m[k] != null ? m[k] : ((typeof VIT_DEF !== 'undefined' && VIT_DEF[modelKey(m)]) || {})[k] ?? '';
    tbl.outerHTML = `<p class="small muted">Modèles carénés et thermostatés utilisés par le dimensionnement BAT-TH-142 et IND-BA-110, et proposés dans les devis de déstratification. Les modifications s'enregistrent aussitôt.</p>
      <div style="overflow-x:auto"><table class="tbl small" id="dstTbl"><thead><tr>${DST_COLS.map(c => `<th>${c[1]}</th>`).join('')}<th></th></tr></thead><tbody>
      ${S.catalogue.map((m, i) => `<tr>${DST_COLS.map(([k, , t]) => `<td>${t === 'chk' ? `<input type="checkbox" data-dst="${i}.${k}" ${m.actif !== false ? 'checked' : ''} aria-label="Actif">` : `<input data-dst="${i}.${k}" value="${esc(vd(m, k))}" style="min-width:${k === 'modele' || k === 'note' ? 140 : k === 'marque' ? 110 : 70}px" aria-label="${esc(k)}">`}</td>`).join('')}<td><button class="btn s d" type="button" data-dstdel="${i}">Supprimer</button></td></tr>`).join('')}
      </tbody></table></div><button class="btn s" type="button" id="dstAdd" style="margin-top:8px">Ajouter un modèle</button>`;
    $$('[data-dst]').forEach(el => el.addEventListener(el.type === 'checkbox' ? 'change' : 'input', () => { const [i, k] = el.dataset.dst.split('.'); S.catalogue[+i][k] = el.type === 'checkbox' ? el.checked : el.value; dirtyS(); }));
    $$('[data-dstdel]').forEach(b => b.onclick = () => { if (!confirm('Supprimer ce modèle de déstratificateur ?')) return; S.catalogue.splice(+b.dataset.dstdel, 1); dirtyS(); renderCatalogue(); });
    $('#dstAdd').onclick = () => { S.catalogue.push(JSON.parse(JSON.stringify(BLANKS.catalogue))); dirtyS(); renderCatalogue(); };
    void box;
  };
}
