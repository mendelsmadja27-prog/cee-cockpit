/* ---------- Formulaires de visite technique (Paramètres) et opportunités détectées sur site ----------
   S.formulaires : types de formulaires de VT, avec les fiches CEE qu'ils couvrent ; envoi depuis la fiche client et le devis.
   D.opps : opportunités repérées pendant une visite (groupe froid, chauffage à remplacer, etc.), transformables en dossier. */
const FORM_DEFAULTS = [
  { id: 'vt-destrat', nom: 'VT déstratification', url: '/visite.html', fiches: 'BAT-TH-142, IND-BA-110', statut: 'actif', crm: true, note: 'Formulaire du CRM : lien pré-rempli créé dans l\'onglet Visite technique, réponses importées dans le dossier.' },
  { id: 'vt-destrat-v1', nom: 'VT déstratification, première version', url: '/vt.html', fiches: 'BAT-TH-142, IND-BA-110', statut: 'archive', crm: true, note: 'Ancien formulaire, gardé pour les liens déjà envoyés.' },
  { id: 'vt-destrat-netlify', nom: 'VT déstratification, formulaire externe', url: 'https://beamish-custard-9e106e.netlify.app', fiches: 'BAT-TH-142, IND-BA-110', statut: 'externe', crm: false, note: 'Formulaire hébergé hors du CRM : les réponses ne reviennent pas dans le dossier.' },
  { id: 'vt-pac-coll', nom: 'VT PAC collective', url: '', fiches: 'BAR-TH-179, BAR-TH-180', statut: 'a-creer', crm: false, note: 'Chaufferie, émetteurs, ECS, régimes d\'eau, emplacement de la PAC (toiture ou sol).' },
  { id: 'vt-pac-tert', nom: 'VT PAC tertiaire', url: '', fiches: 'BAT-TH-163, BAT-TH-164', statut: 'a-creer', crm: false, note: 'Surface chauffée, générateur existant, émetteurs, emplacement de la PAC.' },
  { id: 'vt-froid', nom: 'VT froid, HP flottante', url: '', fiches: 'BAT-TH-134, IND-UT-116', statut: 'a-creer', crm: false, note: 'Groupe froid, compresseurs, condenseur, régulation, puissance frigorifique.' },
  { id: 'vt-isol-ps', nom: 'VT points singuliers', url: '', fiches: 'BAR-TH-161', statut: 'a-creer', crm: false, note: 'Vannes, brides, points singuliers en chaufferie et sous-stations.' }
];
const FORM_ST = { actif: ['Actif', 'g'], externe: ['Externe', 'i'], archive: ['Archivé', ''], 'a-creer': ['À créer', 'w'] };
function formulaires() { if (!S.formulaires) { S.formulaires = JSON.parse(JSON.stringify(FORM_DEFAULTS)); } return S.formulaires; }
const fichesOfForm = x => listOf(x.fiches).map(s => s.toUpperCase());
const opsOf = d => [d.fiche, ...(d.opps || []).filter(o => o.statut !== 'ecartee').map(o => o.fiche)].filter(Boolean);
const formsFor = d => { const ops = opsOf(d); return formulaires().filter(x => x.statut !== 'archive' && fichesOfForm(x).some(f => ops.includes(f))); };
const ficheLab = code => { for (const k of Object.keys(FICHES_CEE || {})) { const x = FICHES_CEE[k].find(y => y[0] === code); if (x) return x[1]; } return ''; };
const allFicheCodes = () => [...new Set(Object.values(FICHES_CEE || {}).flat().map(x => x[0]))].sort();

/* ---------- Paramètres : onglet Formulaires de VT ---------- */
const _rsForm = renderSettings;
renderSettings = function () {
  const sub = location.hash.replace(/^#\/?/, '').split('/')[1] || '';
  if (sub === 'formulaires') return renderFormulaires();
  _rsForm.apply(this, arguments);
  // le catalogue des déstratificateurs vit maintenant dans le Catalogue général
  const dc = $('[data-sadd="catalogue"]'); if (dc) dc.closest('.card').remove();
  const vc = $('#vitCard'); if (vc) vc.remove();
  setTabs('');
};
function setTabs(on) {
  const app = $('#app'); if (!app || $('#setTabs')) return;
  const h1 = app.querySelector('h1');
  const html = `<nav class="tabs" id="setTabs" aria-label="Sections des paramètres"><a href="#/settings" class="${on ? '' : 'on'}">Général</a><a href="#/settings/formulaires" class="${on === 'formulaires' ? 'on' : ''}">Formulaires de VT</a><a href="#/catalogue">Catalogue (produits, prestations, déstratificateurs)</a></nav>`;
  if (h1) h1.insertAdjacentHTML('afterend', html); else app.insertAdjacentHTML('afterbegin', html);
}
function renderFormulaires() {
  D = null; const L = formulaires(), codes = allFicheCodes();
  $('#app').innerHTML = `<h1 style="margin-bottom:12px">Paramètres</h1>
  <div class="card"><h2>Formulaires de visite technique</h2>
    <p class="sub">Chaque formulaire couvre une ou plusieurs fiches CEE. Dans un dossier, la fiche client et le devis proposent les formulaires qui correspondent à la fiche du dossier et aux opportunités repérées sur le site.</p>
    <div class="forms">${L.map((x, i) => `<article class="form1">
      <div class="row" style="gap:8px;align-items:center"><input data-fm="${i}.nom" value="${esc(x.nom)}" aria-label="Nom du formulaire" style="flex:1;font-weight:700">
        <select data-fm="${i}.statut" aria-label="Statut">${Object.entries(FORM_ST).map(([k, [l]]) => `<option value="${k}" ${x.statut === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
        <button class="btn s d" type="button" data-fmdel="${i}">Supprimer</button></div>
      <div class="grid"><label class="f">Adresse du formulaire<input data-fm="${i}.url" value="${esc(x.url)}" placeholder="https://… ou /formulaire.html"></label>
        <label class="f">Fiches couvertes<input data-fm="${i}.fiches" value="${esc(x.fiches)}" list="fmCodes" placeholder="BAT-TH-163, BAR-TH-179"></label></div>
      <label class="chk"><input type="checkbox" data-fm="${i}.crm" ${x.crm ? 'checked' : ''}> Relié au CRM (lien pré-rempli, réponses importées dans le dossier)</label>
      <label class="f">Contenu, remarques<textarea data-fm="${i}.note" rows="2">${esc(x.note || '')}</textarea></label>
      <p class="small muted">${fichesOfForm(x).map(c => `<span class="pill">${esc(c)}</span> ${esc(ficheLab(c))}`).join(' · ') || 'Aucune fiche'}</p>
    </article>`).join('')}</div>
    <datalist id="fmCodes">${codes.map(c => `<option value="${c}">${esc(ficheLab(c))}</option>`).join('')}</datalist>
    <div class="row" style="margin-top:12px"><button class="btn p" type="button" id="fmAdd">Ajouter un type de formulaire</button><button class="btn s" type="button" id="fmReset">Remettre les types de départ manquants</button></div>
  </div>`;
  setTabs('formulaires');
  $$('[data-fm]').forEach(el => el.addEventListener(el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'input', () => {
    const [i, k] = el.dataset.fm.split('.'); L[+i][k] = el.type === 'checkbox' ? el.checked : el.value; dirtyS();
    if (el.tagName === 'SELECT' || el.type === 'checkbox') renderFormulaires();
  }));
  $$('[data-fmdel]').forEach(b => b.onclick = () => { if (!confirm('Supprimer ce type de formulaire ?')) return; L.splice(+b.dataset.fmdel, 1); dirtyS(); renderFormulaires(); });
  $('#fmAdd').onclick = () => { L.push({ id: rid(8), nom: 'Nouveau formulaire', url: '', fiches: '', statut: 'a-creer', crm: false, note: '' }); dirtyS(); renderFormulaires(); };
  $('#fmReset').onclick = () => { const have = new Set(L.map(x => x.id)); let n = 0; FORM_DEFAULTS.forEach(x => { if (!have.has(x.id)) { L.push(JSON.parse(JSON.stringify(x))); n++; } }); dirtyS(); toast(n ? n + ' type(s) remis' : 'Rien ne manquait'); renderFormulaires(); };
}

/* ---------- Carte « Formulaires à envoyer » (fiche client et devis) ---------- */
function formLink(x, d) {
  if (x.crm && d.vt && d.vt.id && /visite\.html|vt\.html/.test(x.url)) return location.origin + (x.url.startsWith('/') ? x.url : '/' + x.url) + '?t=' + d.vt.id;
  if (!x.url) return '';
  const u = x.url.startsWith('/') ? location.origin + x.url : x.url;
  const p = { ref: d.ref, client: d.client.raison || '', adresse: d.travaux.adresse || '', fiche: d.fiche || '', contact: d.contact.nom || '', tel: d.contact.tel || '' };
  return u + (u.includes('?') ? '&' : '?') + Object.entries(p).filter(([, v]) => v).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&');
}
function formsCard() {
  const L = formsFor(D), ops = opsOf(D);
  const other = formulaires().filter(x => x.statut !== 'archive' && !L.includes(x));
  return `<div class="card" id="formsCard"><h2>Formulaires à envoyer</h2>
    <p class="sub">${ops.length ? `Selon ${ops.length > 1 ? 'les opérations' : 'l\'opération'} ${ops.map(esc).join(', ')} du site.` : 'Choisissez la fiche du dossier pour voir les formulaires qui s\'appliquent.'}</p>
    ${L.length ? `<ul class="formsl">${L.map(x => formRow(x)).join('')}</ul>` : '<p class="muted">Aucun formulaire ne couvre encore ces opérations. Ajoutez-en un dans Paramètres, Formulaires de VT.</p>'}
    ${other.length ? `<details><summary class="small">Autres formulaires (${other.length})</summary><ul class="formsl">${other.map(x => formRow(x)).join('')}</ul></details>` : ''}</div>`;
}
function formRow(x) {
  const [stl, stc] = FORM_ST[x.statut] || ['', ''], link = formLink(x, D), mail = D.contact.email || '';
  const crmVT = x.crm && /visite\.html|vt\.html/.test(x.url);
  let act = '';
  if (x.statut === 'a-creer') act = '<span class="small muted">Formulaire à créer</span>';
  else if (crmVT && !(D.vt && D.vt.id)) act = `<a class="btn s p" href="#/d/${D.id}/vt">Créer le lien de VT</a>`;
  else if (link) act = `<button class="btn s" type="button" data-fcopy="${esc(link)}">Copier le lien</button><a class="btn s" href="mailto:${esc(mail)}?subject=${encodeURIComponent('Visite technique ' + (D.client.raison || D.ref))}&body=${encodeURIComponent('Bonjour,\n\nVoici le formulaire de visite technique pour ' + (D.client.raison || '') + ' (' + (D.travaux.adresse || '') + ') :\n' + link + '\n\nCordialement')}">Préparer l'e-mail</a><a class="btn s" href="${esc(link)}" target="_blank" rel="noopener">Ouvrir</a>`;
  return `<li><span><b>${esc(x.nom)}</b> <span class="pill ${stc}">${stl}</span><br><span class="small muted">${fichesOfForm(x).join(', ')}</span></span><span class="row" style="gap:6px">${act}</span></li>`;
}
function bindFormsCard() {
  $$('[data-fcopy]').forEach(b => b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.fcopy); toast('Lien copié'); } catch (_) { prompt('Lien du formulaire', b.dataset.fcopy); } });
}

/* ---------- Opportunités ---------- */
const OPP_QUICK = [
  { k: 'froid', l: 'Groupe froid sur le site', fiche: s => s === 'industriel' ? 'IND-UT-116' : 'BAT-TH-134' },
  { k: 'pac', l: 'Chauffage à remplacer par une PAC', fiche: s => s === 'residentiel' ? 'BAR-TH-179' : 'BAT-TH-163' },
  { k: 'destrat', l: 'Grand volume chauffé, air stratifié', fiche: s => s === 'industriel' ? 'IND-BA-110' : 'BAT-TH-142' },
  { k: 'recup', l: 'Chaleur perdue sur le groupe froid', fiche: s => s === 'agricole' ? 'AGRI-TH-104' : 'BAT-TH-139' },
  { k: 'compresseur', l: 'Compresseur d\'air comprimé', fiche: () => 'IND-UT-103' },
  { k: 'moteurs', l: 'Moteurs sans variateur de vitesse', fiche: () => 'IND-UT-102' },
  { k: 'gtb', l: 'Pas de gestion technique du bâtiment', fiche: () => 'BAT-TH-116' },
  { k: 'ps', l: 'Points singuliers non isolés en chaufferie', fiche: () => 'BAR-TH-161' }
];
const OPP_ST = { detectee: ['Détectée', 'i'], qualifier: ['À qualifier', 'w'], dossier: ['Dossier créé', 'g'], ecartee: ['Écartée', ''] };
const secteurOfFiche = f => /^IND-/.test(f) ? 'industriel' : /^BAT-/.test(f) ? 'tertiaire' : /^AGRI-/.test(f) ? 'agricole' : /^RES-/.test(f) ? 'reseaux' : /^BAR-/.test(f) ? (D.secteur === 'maison' ? 'maison' : 'residentiel') : (D.secteur || 'tertiaire');

function tabOpps() {
  D.opps = D.opps || [];
  const sect = D.secteur || (/^IND-/.test(D.fiche || '') ? 'industriel' : 'tertiaire'), codes = allFicheCodes();
  $('#tab').innerHTML = `<div class="card"><h2>Détection d'opportunités</h2>
    <p class="sub">Ce qui a été repéré sur le site en plus de l'opération du dossier${D.fiche ? ' (' + esc(D.fiche) + ')' : ''}. Chaque opportunité peut devenir un dossier, rattaché à celui-ci avec le même client, le même site et les mêmes contacts.</p>
    <div class="oppq">${OPP_QUICK.map(q => { const f = q.fiche(sect); return `<button class="btn s" type="button" data-oq="${q.k}">${esc(q.l)}<span class="small muted"> ${f}</span></button>`; }).join('')}</div>
    <div class="row" style="gap:8px;align-items:flex-end;margin-top:12px"><label class="f" style="flex:1;margin:0">Autre opération<select id="oppF"><option value="">Choisir une fiche…</option>${codes.filter(c => c !== D.fiche).map(c => `<option value="${c}">${c} ${esc(ficheLab(c))}</option>`).join('')}</select></label>
      <label class="f" style="flex:2;margin:0">Constat<input id="oppC" placeholder="Ce qui a été vu sur place"></label><button class="btn p" type="button" id="oppAdd">Ajouter</button></div></div>
  <div class="card"><h2>Opportunités du site</h2>
    ${D.opps.length ? `<table class="tbl"><thead><tr><th>Opération</th><th>Constat</th><th>Repérée</th><th>Statut</th><th></th></tr></thead><tbody>${D.opps.map((o, i) => `<tr>
      <td><b>${esc(o.fiche)}</b><div class="small muted">${esc(ficheLab(o.fiche))}</div></td>
      <td><input data-op="${i}.constat" value="${esc(o.constat || '')}" aria-label="Constat"></td>
      <td class="small">${esc(frDate(d10(o.date)))}${o.par ? '<br>' + esc(o.par) : ''}</td>
      <td>${o.dossierId ? `<a href="#/d/${o.dossierId}/client" class="pill g">${esc(o.dossierRef || 'Dossier')}</a>` : `<select data-op="${i}.statut" aria-label="Statut">${Object.entries(OPP_ST).filter(([k]) => k !== 'dossier').map(([k, [l]]) => `<option value="${k}" ${o.statut === k ? 'selected' : ''}>${l}</option>`).join('')}</select>`}</td>
      <td class="r">${o.dossierId ? '' : `<button class="btn s p" type="button" data-omk="${i}">Créer le dossier</button> <button class="btn s d" type="button" data-odel="${i}">Retirer</button>`}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">Aucune opportunité notée pour ce site.</p>'}</div>
  ${formsCard()}`;
  const add = (fiche, constat) => { if (!fiche) return toast('Choisissez l\'opération'); if (D.opps.some(o => o.fiche === fiche && o.statut !== 'ecartee')) return toast(fiche + ' est déjà notée'); D.opps.push({ id: rid(8), fiche, constat: constat || '', statut: 'detectee', date: new Date().toISOString(), par: ME.nom || '' }); dirtyD(); toast('Opportunité ' + fiche + ' ajoutée'); tabOpps(); };
  $$('[data-oq]').forEach(b => b.onclick = () => { const q = OPP_QUICK.find(x => x.k === b.dataset.oq); add(q.fiche(sect), q.l); });
  $('#oppAdd').onclick = () => add($('#oppF').value, $('#oppC').value.trim());
  $$('[data-op]').forEach(el => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => { const [i, k] = el.dataset.op.split('.'); D.opps[+i][k] = el.value; dirtyD(); }));
  $$('[data-odel]').forEach(b => b.onclick = () => { if (!confirm('Retirer cette opportunité ?')) return; D.opps.splice(+b.dataset.odel, 1); dirtyD(); tabOpps(); });
  $$('[data-omk]').forEach(b => b.onclick = () => oppCreate(+b.dataset.omk, b));
  bindFormsCard();
}
async function oppCreate(i, btn) {
  const o = D.opps[i]; if (!o || o.dossierId) return;
  if (!confirm(`Créer un dossier ${o.fiche} pour ${D.client.raison || 'ce client'}, sur le même site ?`)) return;
  btn.disabled = true;
  const list = (await api('list').catch(() => ({}))).dossiers || LIST || [];
  const y = new Date().getFullYear(), pre = (S.entreprise.prefixe || 'DST') + '-' + y + '-';
  const nums = list.concat([D]).map(d => parseInt(String(d.ref || '').replace(pre, ''), 10)).filter(x => !isNaN(x));
  const del = findDel(D.delegataire), cp = x => JSON.parse(JSON.stringify(x || {}));
  const nd = {
    id: rid(16), ref: pre + String((nums.length ? Math.max(...nums) : 1000) + 1), createdAt: new Date().toISOString(),
    groupe: groupOf(D), secteur: secteurOfFiche(o.fiche), fiche: o.fiche, typologie: D.typologie || '',
    client: cp(D.client), travaux: cp(D.travaux), contact: cp(D.contact), signataire: cp(D.signataire), apporteur: D.apporteur || '',
    cells: [], materiel: {}, kwhManuel: '',
    fin: { primeRate: (D.fin || {}).primeRate ?? 20, costs: [], secs: [], ppPct: (D.fin || {}).ppPct ?? '', retMode: 'none', prixMWh: del.prixMWh ?? '', plancherPct: del.plancherPct ?? 50 },
    suivi: { steps: { qualif: { date: today() } }, prevals: [], cofrac: [] }, docs: {}, decl: { ndd: {}, devis: {} }, delegataire: D.delegataire || '', be: D.be || '',
    origine: { dossierId: D.id, ref: D.ref, opp: o.id },
    fil: [{ id: rid(8), date: new Date().toISOString(), type: 'note', texte: `Opportunité repérée sur le dossier ${D.ref} : ${o.constat || o.fiche}`, par: ME.nom || '' }]
  };
  if (typeof isDestrat === 'function' && !isDestrat(o.fiche) && typeof mdCeeLine === 'function') nd.devis = { num: nd.ref.replace(/^[A-Z]+-/, ''), date: today(), lines: [mdCeeLine(nd)] };
  try {
    await api('save', { body: nd });
    Object.assign(o, { statut: 'dossier', dossierId: nd.id, dossierRef: nd.ref, creeLe: new Date().toISOString() });
    if (!D.groupe) D.groupe = D.id;
    await saveD();
    toast('Dossier ' + nd.ref + ' créé'); tabOpps();
  } catch (e) { btn.disabled = false; toast(e.message); }
}

/* ---------- Dossier : onglet Opportunités, carte des formulaires sur la fiche client et le devis ---------- */
const _dossierOpp = renderDossier;
renderDossier = function (tab) {
  if (typeof ME === 'undefined' || !ME) { whoami().then(() => renderDossier(tab)); return; }
  if (!isStaff()) return _dossierOpp(tab);
  const isO = tab === 'opportunites';
  _dossierOpp(isO ? 'suivi' : tab);
  const nav = $('nav.tabs');
  if (nav && !nav.querySelector('[data-opp]')) {
    const a = document.createElement('a'); a.href = `#/d/${D.id}/opportunites`; a.dataset.opp = '1';
    const n = (D.opps || []).filter(o => o.statut === 'detectee' || o.statut === 'qualifier').length;
    a.innerHTML = 'Opportunités' + (n ? ` <span class="pill w">${n}</span>` : '');
    const vt = [...nav.querySelectorAll('a')].find(x => x.getAttribute('href').endsWith('/vt'));
    (vt || nav.lastElementChild).insertAdjacentElement('afterend', a);
    if (isO) { nav.querySelectorAll('a').forEach(x => { x.classList.remove('on'); x.removeAttribute('aria-current'); }); a.classList.add('on'); a.setAttribute('aria-current', 'page'); }
  }
  if (isO) return tabOpps();
  if (tab === 'client' || !tab) { const t = $('#tab'); if (t && !$('#formsCard')) { t.insertAdjacentHTML('beforeend', formsCard()); bindFormsCard(); } }
};
// carte aussi sous le devis (l'onglet se remplit de façon asynchrone)
if (typeof tabDevis === 'function') {
  const _tdOpp = tabDevis;
  tabDevis = async function () { await _tdOpp.apply(this, arguments); const t = $('#tab'); if (t && D && !$('#formsCard')) { t.insertAdjacentHTML('beforeend', formsCard()); bindFormsCard(); } };
}

document.head.insertAdjacentHTML('beforeend', `<style>
.forms{display:grid;gap:var(--space-4)}
.form1{border:1px solid var(--color-rule);border-radius:8px;padding:var(--space-4);background:var(--color-surface)}
.form1 .chk{display:flex;gap:8px;align-items:center;font-size:14px;margin:6px 0}
.formsl{list-style:none;margin:0;padding:0}
.formsl li{display:flex;justify-content:space-between;align-items:center;gap:var(--space-3);padding:var(--space-3) 0;border-bottom:1px solid var(--color-rule-2);flex-wrap:wrap}
.oppq{display:flex;flex-wrap:wrap;gap:var(--space-2)}
.oppq .btn{display:inline-flex;gap:6px;align-items:baseline}
</style>`);
