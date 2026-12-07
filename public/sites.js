/* ---------- Fiche client et dossiers de travaux ----------
   Le dossier principal (sans groupe) porte la fiche client : entreprise, signataire, notes, et la liste de ses dossiers de travaux.
   Chaque dossier de travaux (une adresse ou un bâtiment, une opération) a son onglet « Site & travaux » : adresse, opération,
   carte cadastre, BDNB, QPV et précarité, liens Google Maps, Géoportail, SIG Ville, Pappers, Annuaire des entreprises.
   Les données de l'entreprise se saisissent sur la fiche client et sont recopiées dans chaque dossier de travaux. */
const SITE_CARDS = /^(Adresse des travaux|Opération|Contact sur site et signataire|Cadastre et bâtiments|QPV et précarité|Formulaires)/;
const isMainD = d => !!d && !d.groupe;
const ownSite = d => !!(d && (d.fiche || (d.travaux || {}).adresse || d.devis || (d.cells || []).length || d.secteur));
const mainIdOf = d => (d && (d.groupe || d.id)) || '';
let SITES_SYNC = '';

// Recopie l'entreprise de la fiche client dans le dossier de travaux ouvert
async function sitesSync() {
  if (!D || isMainD(D) || SITES_SYNC === D.id) return; SITES_SYNC = D.id;
  try {
    const m = await api('get', { q: { id: D.groupe } }); if (!m || !m.client) return;
    if (JSON.stringify(m.client) !== JSON.stringify(D.client)) { D.client = JSON.parse(JSON.stringify(m.client)); dirtyD(); rerender(); }
  } catch (_) { }
}

function sitesLinks(d) {
  const t = d.travaux || {}, c = d.client || {}, b = [];
  if (t.lat) {
    b.push(`<a class="btn s" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${t.lat},${t.lon}">Google Maps</a>`);
    b.push(`<a class="btn s" target="_blank" rel="noopener" href="https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${t.lat},${t.lon}">Street View</a>`);
    b.push(`<a class="btn s" target="_blank" rel="noopener" href="https://www.geoportail.gouv.fr/carte?c=${t.lon},${t.lat}&z=19&l0=ORTHOIMAGERY.ORTHOPHOTOS::GEOPORTAIL:OGC:WMTS(1)&permalink=yes">Géoportail</a>`);
  }
  if (t.adresse) b.push(`<a class="btn s" target="_blank" rel="noopener" href="https://sig.ville.gouv.fr/">SIG Ville (QPV)</a>`);
  if (c.siren) {
    b.push(`<a class="btn s" target="_blank" rel="noopener" href="https://www.pappers.fr/entreprise/${esc(c.siren)}">Pappers</a>`);
    b.push(`<a class="btn s" target="_blank" rel="noopener" href="https://annuaire-entreprises.data.gouv.fr/entreprise/${esc(c.siren)}">Annuaire des entreprises</a>`);
  }
  return b.join('');
}

function siteRow(d) {
  const t = d.travaux || {}, q = t.qpv, cur = d.id === D.id, st = typeof statutOf === 'function' ? statutPill(statutOf(d)) : '';
  const lieu = d.batiment || (d.groupe ? lieuOf(d) : 'Site du dossier principal');
  const ttc = d.devis && d.devis.lines ? euro(mdDevisTTC(d)) : '<span class="muted">pas de devis</span>';
  return `<tr${cur ? ' class="tot"' : ''}><td>${cur ? `<b>${esc(d.ref)}</b>` : `<a href="#/d/${d.id}/client">${esc(d.ref)}</a>`}</td>
    <td>${esc(lieu)}<div class="small muted">${esc(t.adresse || 'adresse à saisir')}</div></td>
    <td>${esc(d.fiche || (d.secteur === 'libre' ? 'devis libre' : 'à choisir'))}</td>
    <td>${q ? (q.dans ? `<span class="pill g">QPV</span>` : '<span class="small muted">hors QPV</span>') : '<span class="small muted">–</span>'}</td>
    <td>${st}</td><td class="r num">${ttc}</td>
    <td class="r" style="white-space:nowrap"><button class="btn s" type="button" data-siteop="${esc(d.id)}" title="Nouvelle opération à la même adresse">+ Opération</button> ${cur ? '' : `<a class="btn s" href="#/d/${d.id}/client">Ouvrir</a>`}</td></tr>`;
}

async function sitesCard() {
  const group = await mdGroup();
  const sites = group.filter(d => d.groupe || ownSite(d));
  return { group, html: `<div class="card" id="sitesCard"><div class="row"><h2 style="flex:1">Sites et dossiers de travaux</h2><button class="btn p" type="button" id="siteNew">Nouveau site</button></div>
    <p class="sub">Un dossier par site (adresse ou bâtiment) et par opération, avec son devis, sa visite technique, son fil d'actualités, ses documents, sa carte et ses vérifications (BDNB, QPV).</p>
    ${sites.length ? `<div style="overflow-x:auto"><table class="tbl"><thead><tr><th>Dossier</th><th>Adresse ou bâtiment</th><th>Fiche</th><th>QPV</th><th>Statut</th><th class="r">Devis TTC</th><th></th></tr></thead><tbody>${sites.map(siteRow).join('')}</tbody></table></div>`
      : '<div class="alert info small">Aucun dossier de travaux : créez le premier pour saisir l\'adresse des travaux et l\'opération.</div>'}</div>` };
}

function siteNewForm(group) {
  if ($('#mdForm')) return;
  $('#sitesCard').insertAdjacentHTML('afterend', mdForm(group)); mdBindForm();
  const f = $('#mdForm'), h = f.querySelector('h2'); if (h) h.textContent = 'Nouveau dossier de travaux';
  const p = f.querySelector('.sub'); if (p) p.textContent = 'Chaque dossier de travaux a sa propre adresse, son opération, son devis, sa visite technique et son dossier CEE, rattachés à cette fiche client.';
  const go = $('#mdGo'); if (go) go.textContent = 'Créer le dossier de travaux';
  if (!(D.travaux || {}).adresse) { const r = f.querySelector('[name=mdLieu][value=adresse]'); if (r) { r.checked = true; r.dispatchEvent(new Event('change')); } }
  f.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Onglet Fiche client : uniquement le client et ses dossiers de travaux
async function tabFiche() {
  const tab = $('#tab'); if (!tab) return;
  $$('#tab .card').forEach(c => { const h = (c.querySelector('h2') || {}).textContent || ''; if (SITE_CARDS.test(h.trim()) || ['regCard', 'qpvCard', 'formsCard', 'cadCard'].includes(c.id)) c.remove(); });
  if (!isMainD(D)) {
    const ent = $$('#tab .card').find(c => /^Entreprise cliente/.test(((c.querySelector('h2') || {}).textContent || '').trim()));
    if (ent) ent.innerHTML = `<div class="row"><h2 style="flex:1">Entreprise cliente</h2><a class="btn p" href="#/d/${D.groupe}/fiche">Modifier sur la fiche client</a></div>
      <p class="sub">Ce dossier de travaux fait partie de la fiche client ${esc(D.client.raison || '')}. Les informations de l'entreprise se modifient sur la fiche client et sont recopiées ici.</p>
      <dl class="figs compact"><div><dt>SIREN</dt><dd>${esc(D.client.siren || '–')}</dd></div><div><dt>NAF</dt><dd>${esc(D.client.naf || '–')}</dd></div><div><dt>Siège</dt><dd>${esc(D.client.siege || '–')}</dd></div><div><dt>Dirigeant</dt><dd>${esc(D.client.dirigeant || '–')}</dd></div></dl>
      <div class="row" style="margin-top:8px">${sitesLinks(D)}</div>`;
  }
  const { group, html } = await sitesCard();
  if (curTab() !== 'fiche' || !$('#tab') || $('#sitesCard')) return;
  $('#tab').insertAdjacentHTML('afterbegin', html);
  $('#siteNew').onclick = () => siteForm();
  $$('[data-siteop]').forEach(b => b.onclick = () => { const d = group.find(x => x.id === b.dataset.siteop); if (d) siteForm({ from: d.id, nom: d.batiment || (d.groupe ? '' : 'Site principal'), adresse: (d.travaux || {}).adresse || '', travaux: d.travaux }); });
}

// Onglet Site & travaux : l'adresse, l'opération et toutes les vérifications du site
function tabSite() {
  $$('#tab .card').forEach(c => { if (/^Entreprise cliente/.test(((c.querySelector('h2') || {}).textContent || '').trim())) c.remove(); });
  const tab = $('#tab'); if (!tab || $('#siteHead')) return;
  const c = D.client || {}, t = D.travaux || {};
  tab.insertAdjacentHTML('afterbegin', `<div class="card" id="siteHead"><div class="row"><div style="flex:1"><label class="f" style="max-width:420px">Nom du site<input id="siteNom" value="${esc(D.batiment || '')}" placeholder="${esc(D.groupe ? 'ex. Entrepôt de Lille, Bâtiment B' : 'Site du dossier principal')}"></label>
    <p class="sub" style="margin:0">Client : <a href="#/d/${mainIdOf(D)}/fiche">${esc(c.raison || 'fiche client')}</a>${c.siren ? ', SIREN ' + esc(c.siren) : ''}. ${t.adresse ? esc(t.adresse) : 'Saisissez l\'adresse des travaux ci-dessous.'}</p></div></div>
    ${sitesLinks(D) ? `<div class="row" style="margin-top:8px">${sitesLinks(D)}</div>` : ''}</div>`);
  const qc = $('#qpvCard'), sh = $('#siteHead'); if (qc && sh) sh.insertAdjacentElement('afterend', qc);
  siteGeo();
  $$('[data-b="travaux.adresse"],[data-b="travaux.cp"],[data-b="travaux.ville"]').forEach(el => el.addEventListener('change', () => siteGeo()));
  const nm = $('#siteNom'); if (nm) nm.onchange = () => { D.batiment = nm.value.trim(); dirtyD(); };
}

const _dossierSites = renderDossier;
renderDossier = function (tab) {
  if (typeof ME === 'undefined' || !ME) { whoami().then(() => renderDossier(tab)); return; }
  if (!isStaff()) return _dossierSites(tab);
  const main = isMainD(D), empty = main && !ownSite(D);
  if (!tab || (tab === 'client' && empty)) { tab = empty ? 'fiche' : (tab || 'client'); if (location.hash.split('/')[3] !== tab) { history.replaceState(null, '', `#/d/${D.id}/${tab}`); } }
  const isF = tab === 'fiche';
  _dossierSites(isF ? 'client' : tab);
  const nav = $('nav.tabs');
  if (nav && !nav.querySelector('[data-fiche]')) {
    const cl = [...nav.querySelectorAll('a')].find(x => x.getAttribute('href').endsWith('/client'));
    const a = document.createElement('a'); a.href = `#/d/${mainIdOf(D)}/fiche`; a.dataset.fiche = '1'; a.textContent = 'Fiche client';
    if (cl) { cl.textContent = 'Site & travaux'; cl.insertAdjacentElement('beforebegin', a); } else nav.prepend(a);
    if (isF) { nav.querySelectorAll('a').forEach(x => { x.classList.remove('on'); x.removeAttribute('aria-current'); }); a.classList.add('on'); a.setAttribute('aria-current', 'page'); }
    // fiche client sans site propre : seuls la fiche, le fil, les opportunités, les tâches et les documents ont un sens
    if (empty) nav.querySelectorAll('a').forEach(x => { const k = x.getAttribute('href').split('/')[3]; if (!['fiche', 'fil', 'opportunites', 'taches', 'documents'].includes(k)) x.remove(); });
  }
  // en-tête : fiche client ou dossier de travaux, avec le QPV
  const meta = $('#app .dhead .meta, #app h1 + div.small');
  if (meta && !$('#siteMeta')) {
    const q = (D.travaux || {}).qpv;
    if (empty) meta.innerHTML = `<b>${esc(D.ref)}</b>, fiche client`;
    meta.insertAdjacentHTML('beforeend', `<span id="siteMeta">${!empty && q ? (q.dans ? ` <span class="pill g">En QPV : ${esc(q.nom)}</span>` : ' <span class="pill">Hors QPV</span>') : ''}${!main && !$('#mdTag') ? ` <a class="small" href="#/d/${D.groupe}/fiche">Fiche client</a>` : ''}</span>`);
  }
  if (isF) tabFiche();
  else if (tab === 'client') tabSite();
  sitesSync();
};

// le contrôle « champ à compléter » cherche aussi dans la fiche client
document.head.insertAdjacentHTML('beforeend', '<style>#siteHead .btn{margin-right:4px}</style>');

// Coordonnées de la carte, du cadastre, de la BDNB et du QPV : toujours celles de l'adresse du site, jamais celles du siège.
// L'adresse géolocalisée est mémorisée (geoFor) ; si l'adresse saisie change, on la relocalise.
let SITE_GEO = '';
const siteAdr = t => [t.adresse, /\b\d{5}\b/.test(t.adresse || '') ? '' : t.cp, /\b\d{5}\b/.test(t.adresse || '') ? '' : t.ville].filter(Boolean).join(' ');
async function siteGeo() {
  const t = D && D.travaux; if (!t || !t.adresse) return;
  const want = siteAdr(t); if (t.geoFor === want || SITE_GEO === D.id + want) return; SITE_GEO = D.id + want;
  try {
    const r = await lookup('adresse', { q: want }); const a = r && r[0]; if (!a) return toast('Adresse du site introuvable dans la Base Adresse Nationale : choisissez-la dans la recherche');
    const dep = (a.context || '').split(',')[0].trim() || CEE.depFromCP(a.cp);
    Object.assign(t, { lat: a.lat, lon: a.lon, insee: a.insee, cle: a.id, cp: t.cp || a.cp, ville: t.ville || a.ville, dep, zone: CEE.zoneOf(dep) || t.zone, geoFor: want, qpv: null, bdnb: undefined });
    dirtyD();
    try { const al = await lookup('alti', { lon: a.lon, lat: a.lat }); if (al.altitude != null) t.altitude = Math.round(al.altitude); } catch (_) { }
    try { const b = await lookup('bdnb', { cle: a.id }); t.bdnb = b.found ? b.batiments : []; } catch (_) { t.bdnb = null; }
    dirtyD(); if (curTab() === 'client') rerender();
  } catch (e) { SITE_GEO = ''; }
}
// adresse choisie dans la recherche : elle devient l'adresse géolocalisée du site
const _applyAddress_site = applyAddress;
applyAddress = async function (a) { await _applyAddress_site(a); if (D && D.travaux) { D.travaux.geoFor = siteAdr(D.travaux); D.travaux.qpv = D.travaux.qpv && D.travaux.qpv.key === (+a.lat).toFixed(6) + '|' + (+a.lon).toFixed(6) ? D.travaux.qpv : null; dirtyD(); } };
// sur la fiche client, l'import de l'entreprise ne remplit plus l'adresse des travaux avec le siège
const _applyAddressText_site = applyAddressText;
applyAddressText = async function (q) { if (curTab() === 'fiche') return; return _applyAddressText_site(q); };

// ---------- Nouveau site : nom, adresse (Base Adresse Nationale), opération facultative ----------
function siteForm(pref) {
  const old = $('#siteForm'); if (old) old.remove();
  const p = pref || {};
  $('#sitesCard').insertAdjacentHTML('afterend', `<div class="card" id="siteForm"><h2>${p.from ? 'Nouvelle opération sur ' + esc(p.nom || 'ce site') : 'Nouveau site'}</h2>
    <p class="sub">Chaque site a son propre dossier : adresse, carte, BDNB, QPV, opération, devis, visite technique, fil d'actualités et documents. L'opération peut se choisir plus tard.</p>
    <div class="grid g3"><label class="f">Nom du site<input id="sfNom" value="${esc(p.nom || '')}" placeholder="ex. Entrepôt de Lille, Résidence Les Lilas"></label>
      <label class="f wide">Adresse du site<div class="sug"><input id="sfAdr" value="${esc(p.adresse || '')}" placeholder="Numéro, rue, ville" autocomplete="off"><div class="list hide" id="sfSug"></div></div></label></div>
    <div class="grid g3"><label class="f">Type d'opérations CEE<select id="sfType"><option value="">À choisir plus tard</option>${(typeof TYPES_OP !== 'undefined' ? TYPES_OP : []).map(x => `<option value="${esc(x[0])}">${esc(x[1])}</option>`).join('')}</select></label>
      <label class="f">Fiche CEE<select id="sfFiche"><option value="">À choisir plus tard</option></select></label>
      <label class="f">Délégataire<select id="sfDel">${['', ...S.delegataires.map(x => x.nom)].map(x => `<option ${x === D.delegataire ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label></div>
    <div class="row" style="margin-top:10px"><button class="btn p" type="button" id="sfGo">Créer le site</button><button class="btn s" type="button" id="sfNo">Annuler</button></div></div>`);
  let pick = p.travaux || null;
  sugBox('#sfAdr', '#sfSug', async q => (await lookup('adresse', { q })).map(a => ({ label: `${esc(a.label)}<div class="small muted">${esc(a.context || '')}</div>`, v: a })), a => { pick = a; $('#sfAdr').value = a.label; });
  $('#sfAdr').addEventListener('input', () => { pick = null; });
  const ty = $('#sfType'), fi = $('#sfFiche');
  ty.onchange = () => { fi.innerHTML = '<option value="">À choisir plus tard</option>' + (ty.value && typeof opFicheOptions === 'function' ? opFicheOptions(ty.value, '', '') : ''); };
  $('#sfNo').onclick = () => $('#siteForm').remove();
  $('#sfGo').onclick = () => siteCreate({ nom: $('#sfNom').value.trim(), adresse: $('#sfAdr').value.trim(), pick, typeOp: ty.value, fiche: fi.value, del: $('#sfDel').value, from: p.from });
  $('#siteForm').scrollIntoView({ behavior: 'smooth', block: 'start' }); $('#sfNom').focus();
}

async function siteCreate(o) {
  if (!o.nom) return toast('Donnez un nom au site');
  if (!o.adresse) return toast('Saisissez l\'adresse du site');
  const list = (await api('list').catch(() => ({}))).dossiers || [];
  const y = new Date().getFullYear(), pre = (S.entreprise.prefixe || 'DST') + '-' + y + '-';
  const nums = list.concat([D]).map(d => parseInt(String(d.ref || '').replace(pre, ''), 10)).filter(x => !isNaN(x));
  let tr;
  if (o.pick && o.pick.lat !== undefined && o.pick.label) {
    const a = o.pick, dep = (a.context || '').split(',')[0].trim() || CEE.depFromCP(a.cp);
    tr = { adresse: a.label, rue: a.rue, cp: a.cp, ville: a.ville, insee: a.insee, dep, lat: a.lat, lon: a.lon, cle: a.id, zone: CEE.zoneOf(dep) || '' };
    tr.geoFor = siteAdr(tr);
  } else if (o.pick && o.pick.adresse) tr = JSON.parse(JSON.stringify(o.pick));
  else tr = { adresse: o.adresse, cp: (o.adresse.match(/\b\d{5}\b/) || [''])[0], zone: '' };
  const fiche = String(o.fiche || '').split('|')[0];
  const del = findDel(o.del);
  const nd = {
    id: rid(16), ref: pre + String((nums.length ? Math.max(...nums) : 1000) + 1), createdAt: new Date().toISOString(),
    groupe: mainIdOf(D), batiment: o.nom, typeOp: o.typeOp || '', secteur: '', fiche: fiche || '', ficheDetail: o.fiche && o.fiche.includes('|') ? o.fiche.split('|')[1] : '',
    typologie: '', client: JSON.parse(JSON.stringify(D.client || {})), travaux: tr, contact: {}, signataire: JSON.parse(JSON.stringify(D.signataire || {})),
    apporteur: D.apporteur || '', cells: [], materiel: {}, kwhManuel: '',
    fin: { primeRate: (D.fin || {}).primeRate ?? 20, costs: [], secs: [], ppPct: '', retMode: 'none', prixMWh: del.prixMWh ?? '', plancherPct: del.plancherPct ?? 50 },
    suivi: { steps: { qualif: { date: today() } }, prevals: [], cofrac: [] }, docs: {}, decl: { ndd: {}, devis: {} }, delegataire: o.del || '', be: D.be || ''
  };
  if (typeof secteurOfFiche === 'function' && nd.fiche) nd.secteur = secteurOfFiche(nd.fiche);
  try { await api('save', { body: nd }); MD_LIST = null; toast('Site créé : ' + o.nom + ' (' + nd.ref + ')'); location.hash = `#/d/${nd.id}/client`; }
  catch (e) { toast(e.message); }
}
