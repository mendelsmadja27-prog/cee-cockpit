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
  const lieu = d.groupe ? lieuOf(d) : 'Site du dossier principal';
  const ttc = d.devis && d.devis.lines ? euro(mdDevisTTC(d)) : '<span class="muted">pas de devis</span>';
  return `<tr${cur ? ' class="tot"' : ''}><td>${cur ? `<b>${esc(d.ref)}</b>` : `<a href="#/d/${d.id}/client">${esc(d.ref)}</a>`}</td>
    <td>${esc(lieu)}<div class="small muted">${esc(t.adresse || 'adresse à saisir')}</div></td>
    <td>${esc(d.fiche || (d.secteur === 'libre' ? 'devis libre' : 'à choisir'))}</td>
    <td>${q ? (q.dans ? `<span class="pill g">QPV</span>` : '<span class="small muted">hors QPV</span>') : '<span class="small muted">–</span>'}</td>
    <td>${st}</td><td class="r num">${ttc}</td>
    <td class="r" style="white-space:nowrap">${cur ? '' : `<a class="btn s" href="#/d/${d.id}/client">Ouvrir</a>`}</td></tr>`;
}

async function sitesCard() {
  const group = await mdGroup();
  const sites = group.filter(d => d.groupe || ownSite(d));
  return { group, html: `<div class="card" id="sitesCard"><div class="row"><h2 style="flex:1">Dossiers de travaux</h2><button class="btn p" type="button" id="siteNew">Nouveau dossier de travaux</button></div>
    <p class="sub">Un dossier par adresse ou bâtiment et par opération, avec son devis, sa visite technique, son dossier CEE, sa carte et ses vérifications (BDNB, QPV).</p>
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
  $('#siteNew').onclick = () => siteNewForm(group);
}

// Onglet Site & travaux : l'adresse, l'opération et toutes les vérifications du site
function tabSite() {
  $$('#tab .card').forEach(c => { if (/^Entreprise cliente/.test(((c.querySelector('h2') || {}).textContent || '').trim())) c.remove(); });
  const tab = $('#tab'); if (!tab || $('#siteHead')) return;
  const c = D.client || {}, t = D.travaux || {};
  tab.insertAdjacentHTML('afterbegin', `<div class="card" id="siteHead"><div class="row"><div style="flex:1"><h2>${esc(D.groupe ? lieuOf(D) : 'Site du dossier principal')}</h2>
    <p class="sub" style="margin:0">Client : <a href="#/d/${mainIdOf(D)}/fiche">${esc(c.raison || 'fiche client')}</a>${c.siren ? ', SIREN ' + esc(c.siren) : ''}. ${t.adresse ? esc(t.adresse) : 'Saisissez l\'adresse des travaux ci-dessous.'}</p></div></div>
    ${sitesLinks(D) ? `<div class="row" style="margin-top:8px">${sitesLinks(D)}</div>` : ''}</div>`);
  const qc = $('#qpvCard'), sh = $('#siteHead'); if (qc && sh) sh.insertAdjacentElement('afterend', qc);
  // adresse saisie sans géolocalisation (dossier créé depuis la fiche client) : on la retrouve dans la Base Adresse Nationale
  if (t.adresse && !t.lat && !t._geo) { t._geo = 1; applyAddressText(t.adresse); }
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
