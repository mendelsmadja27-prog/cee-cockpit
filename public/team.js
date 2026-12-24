/* Équipe : comptes et rôles, corbeille, tâches d'intervention et agenda.
   Chargé après ui.js : complète renderHome, renderDossier et saveD sans toucher aux données existantes. */
let ME = null, TEAM = null, AG_START = null, AG_WHO = '';
const ROLES = { admin: 'Administrateur', commercial: 'Commercial', technicien: 'Technicien / prévisiteur', apporteur: 'Apporteur d\'affaires' };
const ROLE_DESC = {
  admin: 'Tout voir et tout modifier, supprimer un dossier, gérer les comptes et les paramètres.',
  commercial: 'Crée et suit les dossiers, voit les marges, demande des interventions. Ne supprime pas, pas de paramètres.',
  technicien: 'Voit uniquement les dossiers où il a une tâche ou une visite, sans les finances. Marque ses tâches faites.',
  apporteur: 'Voit en lecture ses propres dossiers : avancement, valorisation et sa commission.'
};
const ITYPES = ['Rendez-vous commercial', 'Prévisite technique', 'Administratif', 'Note de dimensionnement (BE)', 'Devis', 'Pré-validation délégataire', 'Ouverture de chantier', 'Pose', 'Fin de pose', 'Contrôle chantier (COFRAC)', 'Dépôt du dossier', 'Facturation', 'S.A.V', 'Autre'];
const STEP_TASK = { qualif: 'Rendez-vous commercial', preaudit: 'Devis', engage: 'Administratif', vtplan: 'Prévisite technique', vtrecue: 'Note de dimensionnement (BE)', ndd: 'Devis', devis: 'Pré-validation délégataire', prevalid: 'Ouverture de chantier', go: 'Pose', travaux: 'Contrôle chantier (COFRAC)', cofrac: 'Dépôt du dossier', depot: 'Facturation', facture: 'Administratif', paye: 'Administratif', apporteurs: 'Administratif' };
const DROLES = [['commercial', 'Commercial'], ['previsiteur', 'Prévisiteur'], ['poseur', 'Poseur'], ['administratif', 'Administratif'], ['confirmateur', 'Confirmateur']];
const TYPE_ROLE = { 'Rendez-vous commercial': 'commercial', 'Devis': 'commercial', 'Prévisite technique': 'previsiteur', 'Ouverture de chantier': 'poseur', 'Pose': 'poseur', 'Fin de pose': 'poseur', 'S.A.V': 'poseur', 'Administratif': 'administratif', 'Pré-validation délégataire': 'administratif', 'Dépôt du dossier': 'administratif', 'Facturation': 'administratif' };
const METIERS = ['Bureau d\'études', 'Bureau de contrôle', 'Poseur / sous-traitant', 'Prestataire VT', 'Administratif', 'Autre'];
const DEFAULT_EXT = ['BUREAU VERITAS', 'COGF', 'COPRAUDIT', 'DEKRA', 'DIAGNOSTEAM', 'Elite Quality Inspection', 'EXPERT CONTROLE ENERGIE', 'NOAL MESURE & CONTROLE', 'PREVENTEC', 'QUALICONSULT', 'SMART ENVIRONNEMENT', 'SOCOTEC'].map(n => ({ nom: n, societe: '', metier: 'Bureau de contrôle', email: '', tel: '' })).concat([{ nom: 'SEPTECH', societe: '', metier: 'Poseur / sous-traitant', email: '', tel: '' }]);

const isAdm = () => ME && ME.role === 'admin';
const isStaff = () => ME && (ME.role === 'admin' || ME.role === 'commercial');
async function whoami() { if (!ME) { try { ME = (await api('ping')).me || { role: 'admin' }; } catch (e) { ME = { role: 'admin', nom: '' }; } navRoles(); } return ME; }
async function team(force) { if (!TEAM || force) { try { TEAM = (await api('team')).users || []; } catch (e) { TEAM = []; } } return TEAM; }
const userById = id => (TEAM || []).find(u => u.id === id);
const extList = () => (S && S.intervenants) || [];
function personOf(t) {
  if (t.assigne) { const u = userById(t.assigne) || {}; return { nom: u.nom || 'Compte supprimé', email: u.email || '', tel: u.tel || '' }; }
  return t.externe || { nom: 'Non attribuée', email: '', tel: '' };
}
const late = t => t.statut !== 'fait' && t.date && t.date < today();
const dueTxt = t => t.date ? frDate(t.date) + (t.heure ? ' à ' + t.heure : '') : 'Sans date';
const tasksOf = list => list.flatMap(d => (d.taches || []).map(t => Object.assign({}, t, { d })));
const byDate = (a, b) => (a.date || '9999') .localeCompare(b.date || '9999') || (a.heure || '').localeCompare(b.heure || '');

function navRoles() {
  const top = $('#top'); if (!top || !ME) return;
  top.querySelectorAll('[data-x]').forEach(a => a.remove());
  const set = top.querySelector('[data-nav=settings]'), nw = top.querySelector('[data-nav=new]');
  if (set) set.classList.toggle('hide', !(typeof canP === 'function' ? canP('parametres') : isAdm()));
  if (nw) nw.classList.toggle('hide', !(typeof canP === 'function' ? canP('creer') : isAdm()));
  const add = (nav, label) => { const a = document.createElement('a'); a.href = '#/' + nav; a.dataset.nav = nav; a.dataset.x = '1'; a.textContent = label; set.insertAdjacentElement('beforebegin', a); };
  if (ME.role !== 'apporteur') add('agenda', 'Agenda');
  if (isAdm()) { add('users', 'Utilisateurs'); add('corbeille', 'Corbeille'); }
  const lo = $('#logout');
  if (lo && !$('#meName')) lo.insertAdjacentHTML('beforebegin', `<span class="small muted" id="meName" data-x="1"></span>`);
  if ($('#meName')) $('#meName').textContent = ME.nom ? ME.nom + ', ' + (ROLES[ME.role] || '') : '';
  const h = location.hash.replace(/^#\/?/, '').split('/')[0] || 'home';
  top.querySelectorAll('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === h));
}
$('#logout').addEventListener('click', () => { ME = null; TEAM = null; });

/* ---------- Sauvegarde : résumé pour les apporteurs ---------- */
const _saveD = saveD;
saveD = async function () {
  try { if (D && D.vt && D.vt.assignee && TEAM) { const u = TEAM.find(x => x.nom === D.vt.assignee); D.vt.assigneeId = u ? u.id : ''; } if (D && isStaff()) { const c = comp(); D.cache = { valo: c.fin.valo, ppHT: c.fin.ppHT, ppTTC: c.fin.ppTTC, kwh: c.kwh.total, step: c.step }; } } catch (e) { }
  return _saveD();
};

/* ---------- Accueil selon le rôle ---------- */
const _home = renderHome;
renderHome = async function () {
  await whoami();
  const h = location.hash.replace(/^#\/?/, '').split('/')[0];
  if (h === 'agenda') return renderAgenda();
  if (h === 'users' && (typeof canP === 'function' ? canP('utilisateurs') : isAdm())) return renderUsers();
  if (h === 'corbeille' && (typeof canP === 'function' ? canP('corbeille') : isAdm())) return renderTrash();
  if (ME.role === 'technicien') return renderTechHome();
  if (ME.role === 'apporteur') return renderAppHome();
  await _home();
  await team();
  const mine = tasksOf(LIST).filter(t => t.statut !== 'fait' && (t.assigne === ME.id || (isAdm() && late(t)))).sort(byDate).slice(0, 6);
  const figs = $('.figs');
  if (figs && mine.length) figs.insertAdjacentHTML('afterend', `<section class="todo" aria-label="À faire"><h2>À faire${isAdm() ? ' et en retard' : ''}</h2>${taskList(mine, { dossier: true })}</section>`);
  bindTaskList();
};

function taskList(list, o = {}) {
  if (!list.length) return `<p class="muted">${o.empty || 'Aucune tâche.'}</p>`;
  return `<ul class="tasks">${list.map(t => { const p = personOf(t); return `<li class="${late(t) ? 'late' : ''} ${t.statut === 'fait' ? 'done' : ''}">
    <span class="when num">${esc(dueTxt(t))}</span>
    <span class="what"><b>${esc(t.titre || t.type)}</b>${o.dossier ? `<a href="#/d/${t.d.id}/${o.lite ? 'client' : 'taches'}">${esc(t.d.client && t.d.client.raison || t.d.ref)}</a>` : `<span class="muted">${esc(t.type || '')}</span>`}</span>
    <span class="who">${esc(p.nom)}</span>
    <span class="st">${t.statut === 'fait' ? '<span class="pill g">Fait</span>' : late(t) ? '<span class="pill b">En retard</span>' : '<span class="pill">À faire</span>'}</span>
    ${o.act && t.statut !== 'fait' ? `<button class="btn s" type="button" data-tdone="${esc(t.d ? t.d.id : D.id)}|${esc(t.id)}">Marquer fait</button>` : ''}</li>`; }).join('')}</ul>`;
}
function bindTaskList() {
  $$('[data-tdone]').forEach(b => b.onclick = async () => {
    const [did, tid] = b.dataset.tdone.split('|'); b.disabled = true;
    try { await api('task', { q: { id: did }, body: { id: tid, statut: 'fait' } }); toast('Tâche marquée faite'); route(); } catch (e) { b.disabled = false; toast(e.message); }
  });
}

/* ---------- Dossier : onglet Tâches, suppression, vues réduites ---------- */
const _dossier = renderDossier;
renderDossier = function (tab) {
  if (!ME) { whoami().then(() => renderDossier(tab)); return; }
  if (ME.role === 'technicien' || ME.role === 'apporteur') return renderLite();
  const isT = tab === 'taches';
  _dossier(isT ? 'suivi' : tab);
  const nav = $('nav.tabs');
  if (nav) {
    const a = document.createElement('a'); a.href = `#/d/${D.id}/taches`;
    const n = (D.taches || []).filter(t => t.statut !== 'fait').length;
    a.innerHTML = 'Tâches' + (n ? ` <span class="pill i">${n}</span>` : '');
    if (isT) { nav.querySelectorAll('a').forEach(x => { x.classList.remove('on'); x.removeAttribute('aria-current'); }); a.classList.add('on'); a.setAttribute('aria-current', 'page'); }
    const sv = [...nav.querySelectorAll('a')].find(x => x.getAttribute('href').endsWith('/suivi'));
    (sv || nav.lastElementChild).insertAdjacentElement('afterend', a);
  }
  if ((typeof canP === 'function' ? canP('supprimer') : isAdm()) && nav) {
    const sh = document.getElementById('siteHead'), btn = '<button class="btn s d delbtn" id="delD" type="button">Mettre à la corbeille</button>';
    if (sh) sh.insertAdjacentHTML('beforeend', btn); else nav.insertAdjacentHTML('afterend', '<div class="tabact">' + btn + '</div>');
    $('#delD').onclick = delDossier;
  }
  if (isT) tabTaches();
};
async function delDossier() {
  if (!confirm(`Mettre le dossier « ${D.client.raison || D.ref} » à la corbeille ?\nTu pourras le restaurer pendant 30 jours depuis Corbeille.`)) return;
  clearTimeout(saveT); saveT = null;
  try { await api('delete', { q: { id: D.id }, body: {} }); toast('Dossier mis à la corbeille'); D = null; location.hash = '#/'; } catch (e) { toast(e.message); }
}

async function tabTaches() {
  await team();
  D.taches = D.taches || []; D.equipe = D.equipe || {};
  const c = comp(); const cur = c.step < STEPS.length ? STEPS[c.step] : null;
  const opts = sel => `<option value="">Choisir…</option><optgroup label="Équipe">${TEAM.map(u => `<option value="u:${u.id}" ${sel === 'u:' + u.id ? 'selected' : ''}>${esc(u.nom)}, ${esc(ROLES[u.role] || u.role)}</option>`).join('')}</optgroup>${extList().length ? `<optgroup label="Intervenants extérieurs">${extList().map((x, i) => `<option value="x:${i}" ${sel === 'x:' + i ? 'selected' : ''}>${esc(x.nom)}${x.metier ? ', ' + esc(x.metier) : ''}</option>`).join('')}</optgroup>` : ''}`;
  const sugType = cur ? STEP_TASK[cur[0]] : '';
  const list = D.taches.map(t => Object.assign({}, t)).sort(byDate);
  $('#tab').innerHTML = `<div class="two"><div>
    <div class="card"><h2>Tâches du dossier</h2>
      ${list.length ? `<table class="tbl"><thead><tr><th>Échéance</th><th>Tâche</th><th>Intervenant</th><th>État</th><th class="r"><span class="sr">Actions</span></th></tr></thead><tbody>${list.map(t => { const p = personOf(t); return `<tr class="${late(t) ? 'late' : ''}">
        <td class="num">${esc(dueTxt(t))}</td><td><b>${esc(t.titre || t.type)}</b><div class="small muted">${esc(t.type || '')}${t.note ? ', ' + esc(t.note) : ''}</div></td>
        <td>${esc(p.nom)}${p.tel ? `<div class="small muted">${esc(p.tel)}</div>` : ''}</td>
        <td>${t.statut === 'fait' ? `<span class="pill g">Fait</span><div class="small muted">${esc(t.faitPar || '')}</div>` : late(t) ? '<span class="pill b">En retard</span>' : '<span class="pill">À faire</span>'}</td>
        <td class="r"><div class="row" style="justify-content:flex-end">${p.email ? `<a class="btn s" href="${mailtoFor(t, p)}">Prévenir</a>` : ''}<button class="btn s" type="button" data-tst="${esc(t.id)}">${t.statut === 'fait' ? 'Rouvrir' : 'Fait'}</button><button class="btn s d" type="button" data-tdel="${esc(t.id)}">Retirer</button></div></td></tr>`; }).join('')}</tbody></table>`
      : '<p class="muted">Aucune tâche pour l\'instant. Demande une intervention ci-dessous : elle apparaît dans l\'agenda de la personne choisie.</p>'}
    </div>
    <div class="card" id="newTask"><h2>Demander une intervention</h2>
      <div class="grid">
        <label class="f">Type<select id="tType">${ITYPES.map(x => `<option ${x === sugType ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>
        <label class="f">Intervenant<select id="tWho">${opts(D.equipe[TYPE_ROLE[sugType]] || '')}</select></label>
        <label class="f wide">Intitulé<input id="tTitre" value="${esc(sugType && cur ? sugType + ' : ' + cur[1] : '')}"></label>
        <label class="f">Date<input id="tDate" type="date"></label><label class="f">Heure<input id="tHeure" type="time"></label>
        <label class="f wide">Consignes<textarea id="tNote" placeholder="Ce que l'intervenant doit faire ou apporter"></textarea></label>
      </div>
      <div class="row" style="margin-top:12px"><button class="btn p" type="button" id="tAdd">Ajouter la tâche</button><span class="small muted">Après l'ajout, « Prévenir » ouvre un e-mail prêt à envoyer.</span></div>
    </div></div>
    <div>
    <div class="card"><h2>Équipe du dossier</h2><p class="sub">Qui s'occupe de quoi. Sert à proposer le bon intervenant à chaque demande.</p>
      <div class="grid">${DROLES.map(([k, l]) => `<label class="f">${l}<select data-eq="${k}">${opts(D.equipe[k] || '')}</select></label>`).join('')}</div></div>
    ${cur ? `<div class="card"><h2>Étape en cours</h2><p><b>${esc(cur[1])}</b></p><p class="sub">Intervention proposée : ${esc(sugType)}${D.equipe[TYPE_ROLE[sugType]] ? ', à ' + esc((personOf(eqTask(D.equipe[TYPE_ROLE[sugType]])) || {}).nom || '') : ''}.</p></div>` : ''}
    </div></div>`;
  $('#tType').onchange = () => { const ty = $('#tType').value; $('#tTitre').value = ty + (cur ? ' : ' + cur[1] : ''); const eq = D.equipe[TYPE_ROLE[ty]]; if (eq) $('#tWho').value = eq; };
  $$('[data-eq]').forEach(s => s.onchange = () => { D.equipe[s.dataset.eq] = s.value; dirtyD(); });
  $('#tAdd').onclick = () => {
    const w = $('#tWho').value, t = { id: rid(10), type: $('#tType').value, titre: $('#tTitre').value.trim() || $('#tType').value, etape: cur ? cur[0] : '', date: $('#tDate').value, heure: $('#tHeure').value, note: $('#tNote').value.trim(), statut: 'à faire', createdAt: new Date().toISOString(), createdBy: ME.nom || '' };
    Object.assign(t, eqTask(w));
    if (!w) { toast('Choisis l\'intervenant'); $('#tWho').focus(); return; }
    D.taches.push(t); dirtyD(); toast('Tâche ajoutée'); tabTaches(); refreshTabCount();
  };
  $$('[data-tst]').forEach(b => b.onclick = () => { const t = D.taches.find(x => x.id === b.dataset.tst); if (t.statut === 'fait') { t.statut = 'à faire'; delete t.faitLe; } else { t.statut = 'fait'; t.faitLe = new Date().toISOString(); t.faitPar = ME.nom || ''; } dirtyD(); tabTaches(); refreshTabCount(); });
  $$('[data-tdel]').forEach(b => b.onclick = () => { if (!confirm('Retirer cette tâche ?')) return; D.taches = D.taches.filter(x => x.id !== b.dataset.tdel); dirtyD(); tabTaches(); refreshTabCount(); });
}
function eqTask(v) { if (!v) return {}; if (v.startsWith('u:')) return { assigne: v.slice(2) }; const x = extList()[+v.slice(2)]; return x ? { externe: { nom: x.nom, email: x.email || '', tel: x.tel || '', metier: x.metier || '' } } : {}; }
function refreshTabCount() { const a = $('nav.tabs a[href$="/taches"]'); if (!a) return; const n = (D.taches || []).filter(t => t.statut !== 'fait').length; a.innerHTML = 'Tâches' + (n ? ` <span class="pill i">${n}</span>` : ''); }
function mailtoFor(t, p) {
  const subj = `${t.titre || t.type} : dossier ${D.ref}, ${D.client.raison || ''}`;
  const body = `Bonjour ${p.nom},\n\nPour le dossier ${D.ref} (${D.client.raison || ''}, ${D.travaux.adresse || ''}) :\n${t.titre || t.type}${t.date ? '\nÉchéance : ' + dueTxt(t) : ''}${t.note ? '\n\n' + t.note : ''}${D.contact && D.contact.nom ? `\n\nContact sur site : ${D.contact.nom}${D.contact.tel ? ', ' + D.contact.tel : ''}` : ''}\n\nLe dossier : ${location.origin}/#/d/${D.id}/taches\n\n${ME.nom || ''}`;
  return `mailto:${encodeURIComponent(p.email)}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`;
}

/* ---------- Vue réduite (technicien, apporteur) ---------- */
function renderLite() {
  const c = comp(); const app = ME.role === 'apporteur'; const k = D.cache || {};
  const mine = (D.taches || []).filter(t => t.assigne === ME.id).map(t => Object.assign({}, t, { d: D })).sort(byDate);
  $('#app').innerHTML = `<a class="back small" href="#/">${app ? 'Mes dossiers' : 'Mes interventions'}</a>
  <div class="dhead"><div class="dtitle"><h1>${esc(D.client.raison || D.ref)}</h1><p class="meta"><b>${esc(D.ref)}</b>, ${esc(D.fiche || '')}, ${esc(D.travaux.adresse || '')}</p></div>
  ${app ? `<dl class="figs compact"><div><dt>Valorisation</dt><dd class="num">${fmt(k.valo || 0, 0)}</dd></div><div class="pos"><dt>Ma commission HT</dt><dd class="num">${fmt(k.ppHT || 0, 0)}</dd></div></dl>` : ''}</div>
  ${trackFull(c)}
  <div class="two" style="margin-top:24px"><div>
  ${app ? '' : `<div class="card"><h2>Mes tâches sur ce dossier</h2>${taskList(mine, { act: true, empty: 'Aucune tâche ne t\'est attribuée ici.' })}</div>`}
  ${!app && D.vt && D.vt.id ? `<div class="card"><h2>Visite technique</h2><p class="sub">Prévue le ${esc(frDate(D.vt.datePrevue) || 'date à fixer')}.</p><a class="btn p" href="${esc(vtLink(D))}">Ouvrir le formulaire de visite</a></div>` : ''}
  </div><div>
  <div class="card"><h2>Site</h2><table class="tbl"><tbody>
    <tr><td class="muted">Adresse</td><td>${esc(D.travaux.adresse || '')}</td></tr>
    ${!app && D.contact ? `<tr><td class="muted">Contact</td><td>${esc(D.contact.nom || '')}${D.contact.tel ? `, <a href="tel:${esc(D.contact.tel)}">${esc(D.contact.tel)}</a>` : ''}</td></tr>` : ''}
    <tr><td class="muted">Cellules</td><td>${(D.cells || []).length}</td></tr></tbody></table>
    ${D.travaux.adresse ? `<p style="margin-top:12px"><a class="btn s" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(D.travaux.adresse)}">Itinéraire</a></p>` : ''}</div>
  </div></div>`;
  bindTaskList();
}
function vtLink(d) { return d.vt && d.vt.url ? d.vt.url : '/vt.html?t=' + encodeURIComponent(d.vt.id); }

async function loadList() { const r = await api('list'); LIST = r.dossiers || []; VTS = r.vts || []; return LIST; }
async function renderTechHome() {
  $('#app').innerHTML = '<div class="sk" aria-busy="true"><div class="sk-h"></div><div class="sk-row"></div><div class="sk-row"></div></div>';
  try { await loadList(); } catch (e) { $('#app').innerHTML = `<div class="alert bad">Impossible de charger tes dossiers : ${esc(e.message)}.</div>`; return; }
  await team();
  const all = tasksOf(LIST).filter(t => t.assigne === ME.id).sort(byDate);
  const open = all.filter(t => t.statut !== 'fait');
  $('#app').innerHTML = `<div class="pagehead"><h1>Mes interventions</h1><a class="btn" href="#/agenda">Voir mon agenda</a></div>
  <section class="todo"><h2>À faire</h2>${taskList(open, { dossier: true, lite: true, act: true, empty: 'Rien à faire pour l\'instant.' })}</section>
  <section class="todo"><h2>Faites récemment</h2>${taskList(all.filter(t => t.statut === 'fait').slice(-8).reverse(), { dossier: true, lite: true, empty: 'Aucune.' })}</section>`;
  bindTaskList();
}
async function renderAppHome() {
  $('#app').innerHTML = '<div class="sk" aria-busy="true"><div class="sk-h"></div><div class="sk-row"></div></div>';
  try { await loadList(); } catch (e) { $('#app').innerHTML = `<div class="alert bad">Impossible de charger tes dossiers : ${esc(e.message)}.</div>`; return; }
  const rows = LIST.map(d => ({ d, c: comp(d), k: d.cache || {} }));
  const tot = rows.reduce((s, r) => s + (r.k.ppHT || 0), 0);
  $('#app').innerHTML = `<div class="pagehead"><h1>Mes dossiers</h1></div>
  <dl class="figs"><div><dt>Dossiers</dt><dd class="num">${rows.length}</dd></div><div class="pos"><dt>Commissions prévues HT</dt><dd class="num">${fmt(tot, 0)}</dd></div></dl>
  ${rows.length ? `<table class="ledger"><thead><tr><th>Client</th><th>Étape</th><th class="r">Valorisation</th><th class="r">Ma commission HT</th></tr></thead><tbody>${rows.map(({ d, c, k }) => `<tr data-q="1" onclick="location.hash='#/d/${d.id}/client'"><td><a class="rowlink" href="#/d/${d.id}/client"><b>${esc(d.client && d.client.raison || d.ref)}</b></a><div class="small muted">${esc(d.ref || '')}</div></td><td>${c.step < STEPS.length ? esc(STEPS[c.step][1]) : 'Terminé'}${trackHTML(c, 1)}</td><td class="r num" data-l="Valorisation">${fmt(k.valo || 0, 0)}</td><td class="r num" data-l="Commission">${fmt(k.ppHT || 0, 0)}</td></tr>`).join('')}</tbody></table>` : '<div class="empty"><h2>Aucun dossier pour l\'instant</h2><p class="muted">Tes dossiers apparaîtront ici dès qu\'Inertium les aura créés à ton nom.</p></div>'}`;
}

/* ---------- Agenda ---------- */
function monday(d) { const x = new Date(d); const k = (x.getDay() + 6) % 7; x.setDate(x.getDate() - k); x.setHours(12, 0, 0, 0); return x; }
const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
async function renderAgenda() {
  $('#app').innerHTML = '<div class="sk" aria-busy="true"><div class="sk-h"></div><div class="sk-row"></div><div class="sk-row"></div></div>';
  try { await loadList(); } catch (e) { $('#app').innerHTML = `<div class="alert bad">Impossible de charger l'agenda : ${esc(e.message)}.</div>`; return; }
  await team();
  if (!AG_START) AG_START = monday(new Date());
  if (!AG_WHO) AG_WHO = ME.role === 'technicien' ? ME.id : 'all';
  const days = [...Array(7)].map((_, i) => { const d = new Date(AG_START); d.setDate(d.getDate() + i); return d; });
  const ev = tasksOf(LIST).filter(t => AG_WHO === 'all' || t.assigne === AG_WHO);
  LIST.forEach(d => { if (d.vt && d.vt.datePrevue && !(d.taches || []).some(t => t.type === 'Prévisite technique' && t.date === d.vt.datePrevue) && (AG_WHO === 'all')) ev.push({ id: 'vt' + d.id, type: 'Prévisite technique', titre: 'Visite technique', date: d.vt.datePrevue, statut: d.vt.status === 'soumise' ? 'fait' : 'à faire', externe: { nom: d.vt.assignee || '' }, d }); });
  const fr = { weekday: 'long', day: 'numeric', month: 'long' };
  const end = days[6];
  $('#app').innerHTML = `<div class="pagehead"><h1>Agenda</h1>
    <div class="row"><label class="sr" for="agWho">Personne</label><select id="agWho" style="width:auto"><option value="all">Toute l'équipe</option>${TEAM.map(u => `<option value="${u.id}" ${AG_WHO === u.id ? 'selected' : ''}>${esc(u.nom)}</option>`).join('')}</select>
    <button class="btn" type="button" id="agPrev">Semaine précédente</button><button class="btn" type="button" id="agNow">Cette semaine</button><button class="btn" type="button" id="agNext">Semaine suivante</button></div></div>
  <p class="meta">Du ${AG_START.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} au ${end.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
  <div class="week">${days.map(d => { const k = iso(d); const list = ev.filter(t => t.date === k).sort(byDate); return `<section class="day ${k === today() ? 'today' : ''}"><h2>${d.toLocaleDateString('fr-FR', fr)}</h2>${list.map(t => { const p = personOf(t); return `<a class="ev ${t.statut === 'fait' ? 'done' : ''} ${t.type === 'Prévisite technique' ? 'vt' : ''}" href="#/d/${t.d.id}/${isStaff() ? 'taches' : 'client'}"><span class="num">${esc(t.heure || '')}</span><b>${esc(t.titre || t.type)}</b><span>${esc(t.d.client && t.d.client.raison || t.d.ref)}</span><span class="muted">${esc(p.nom)}</span></a>`; }).join('') || '<p class="muted small">Rien de prévu</p>'}</section>`; }).join('')}</div>
  <section class="todo"><h2>Sans date ou en retard</h2>${taskList(ev.filter(t => t.statut !== 'fait' && (!t.date || late(t))).sort(byDate), { dossier: true, lite: !isStaff(), empty: 'Tout est planifié.' })}</section>`;
  const mv = n => { AG_START = new Date(AG_START); AG_START.setDate(AG_START.getDate() + n); renderAgenda(); };
  $('#agPrev').onclick = () => mv(-7); $('#agNext').onclick = () => mv(7); $('#agNow').onclick = () => { AG_START = monday(new Date()); renderAgenda(); };
  $('#agWho').onchange = e => { AG_WHO = e.target.value; renderAgenda(); };
}

/* ---------- Utilisateurs et intervenants (administrateur) ---------- */
let EDIT_U = null;
async function renderUsers(newKey) {
  let users = [];
  try { users = (await api('users')).users || []; } catch (e) { $('#app').innerHTML = `<div class="alert bad">${esc(e.message)}</div>`; return; }
  if (!S.intervenants) { S.intervenants = DEFAULT_EXT.map(x => Object.assign({}, x)); dirtyS(); }
  const u = EDIT_U ? users.find(x => x.id === EDIT_U) || {} : {};
  $('#app').innerHTML = `<div class="pagehead"><h1>Utilisateurs</h1></div>
  ${newKey ? `<div class="alert ok keybox"><b>Clé d'accès de ${esc(newKey.nom)}</b> (affichée une seule fois) : <code id="kv">${esc(newKey.key)}</code>
    <div class="row" style="margin-top:8px"><button class="btn s" type="button" id="kcp">Copier</button>${newKey.email ? `<a class="btn s" href="mailto:${encodeURIComponent(newKey.email)}?subject=${encodeURIComponent('Ton accès au CRM Inertium')}&body=${encodeURIComponent(`Bonjour ${newKey.nom},\n\nVoici ton accès au CRM des dossiers CEE :\n${location.origin}\nClé d'accès : ${newKey.key}\n\nGarde-la pour toi.`)}">Envoyer par e-mail</a>` : ''}</div></div>` : ''}
  <div class="two"><div>
  <div class="card"><h2>Comptes</h2>
    <table class="tbl"><thead><tr><th>Nom</th><th>Rôle</th><th>Contact</th><th>Accès</th><th class="r"><span class="sr">Actions</span></th></tr></thead><tbody>
    <tr><td><b>Administrateur</b><div class="small muted">clé principale de l'outil</div></td><td>Administrateur</td><td></td><td><span class="pill g">Actif</span></td><td></td></tr>
    ${users.map(x => `<tr><td><b>${esc(x.nom)}</b>${x.apporteur ? `<div class="small muted">${esc(x.apporteur)}</div>` : ''}</td><td>${esc(ROLES[x.role] || x.role)}</td><td class="small">${esc(x.email || '')}${x.tel ? '<br>' + esc(x.tel) : ''}</td><td>${x.actif === false ? '<span class="pill b">Désactivé</span>' : '<span class="pill g">Actif</span>'}</td>
      <td class="r"><div class="row" style="justify-content:flex-end"><button class="btn s" type="button" data-ued="${x.id}">Modifier</button><button class="btn s" type="button" data-ukey="${x.id}">Nouvelle clé</button><button class="btn s" type="button" data-uact="${x.id}">${x.actif === false ? 'Réactiver' : 'Désactiver'}</button><button class="btn s d" type="button" data-udel="${x.id}">Supprimer</button></div></td></tr>`).join('')}
    </tbody></table></div>
  <div class="card"><h2>${u.id ? 'Modifier ' + esc(u.nom) : 'Ajouter un compte'}</h2>
    <div class="grid">
      <label class="f">Nom et prénom<input id="uNom" value="${esc(u.nom || '')}" autocomplete="off"></label>
      <label class="f">Rôle<select id="uRole">${Object.entries(ROLES).map(([k, l]) => `<option value="${k}" ${u.role === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="f">E-mail<input id="uMail" type="email" value="${esc(u.email || '')}" autocomplete="off"></label>
      <label class="f">Téléphone<input id="uTel" type="tel" value="${esc(u.tel || '')}" autocomplete="off"></label>
      <label class="f wide ${u.role === 'apporteur' ? '' : 'hide'}" id="uAppBox">Apporteur lié (ses dossiers seulement)<select id="uApp"><option value="">Choisir…</option>${(S.apporteurs || []).map(a => `<option ${u.apporteur === a.nom ? 'selected' : ''}>${esc(a.nom)}</option>`).join('')}</select></label>
    </div>
    <p class="sub" id="uDesc" style="margin-top:12px">${esc(ROLE_DESC[u.role || 'admin'])}</p>
    <div class="row"><button class="btn p" type="button" id="uSave">${u.id ? 'Enregistrer' : 'Créer le compte'}</button>${u.id ? '<button class="btn" type="button" id="uCancel">Annuler</button>' : ''}</div>
  </div></div>
  <div><div class="card"><h2>Ce que chaque rôle peut faire</h2><table class="tbl"><tbody>${Object.entries(ROLES).map(([k, l]) => `<tr><td><b>${l}</b></td><td class="small">${esc(ROLE_DESC[k])}</td></tr>`).join('')}</tbody></table></div>
  <div class="card"><h2>Intervenants extérieurs</h2><p class="sub">Bureaux de contrôle, bureaux d'études, poseurs et prestataires sans compte : on peut leur attribuer une tâche et les prévenir par e-mail.</p>
    <table class="tbl"><thead><tr><th>Nom</th><th>Métier</th><th>E-mail</th><th>Téléphone</th><th></th></tr></thead><tbody>
    ${S.intervenants.map((x, i) => `<tr><td><input data-ix="${i}.nom" value="${esc(x.nom)}" aria-label="Nom"></td><td><select data-ix="${i}.metier" aria-label="Métier">${METIERS.map(m => `<option ${x.metier === m ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select></td><td><input data-ix="${i}.email" type="email" value="${esc(x.email || '')}" aria-label="E-mail"></td><td><input data-ix="${i}.tel" type="tel" value="${esc(x.tel || '')}" aria-label="Téléphone"></td><td><button class="btn s d" type="button" data-ixdel="${i}" aria-label="Retirer">Retirer</button></td></tr>`).join('')}
    </tbody></table><button class="btn s" type="button" id="ixAdd" style="margin-top:8px">Ajouter un intervenant</button></div></div></div>`;
  if ($('#kcp')) $('#kcp').onclick = async () => { try { await navigator.clipboard.writeText(newKey.key); toast('Clé copiée'); } catch (e) { toast('Sélectionne la clé pour la copier'); } };
  $('#uRole').onchange = () => { $('#uAppBox').classList.toggle('hide', $('#uRole').value !== 'apporteur'); $('#uDesc').textContent = ROLE_DESC[$('#uRole').value]; };
  if ($('#uCancel')) $('#uCancel').onclick = () => { EDIT_U = null; renderUsers(); };
  $('#uSave').onclick = async () => {
    const body = { id: u.id, nom: $('#uNom').value.trim(), role: $('#uRole').value, email: $('#uMail').value.trim(), tel: $('#uTel').value.trim(), apporteur: $('#uApp').value, actif: u.actif !== false };
    if (!body.nom) { toast('Indique le nom'); $('#uNom').focus(); return; }
    if (body.role === 'apporteur' && !body.apporteur) { toast('Choisis l\'apporteur lié'); return; }
    try { const r = await api('user-save', { body }); EDIT_U = null; TEAM = null; toast(u.id ? 'Compte enregistré' : 'Compte créé'); renderUsers(r.key ? { key: r.key, nom: r.user.nom, email: r.user.email } : null); } catch (e) { toast(e.message); }
  };
  const find = id => users.find(x => x.id === id);
  $$('[data-ued]').forEach(b => b.onclick = () => { EDIT_U = b.dataset.ued; renderUsers(); });
  $$('[data-ukey]').forEach(b => b.onclick = async () => { const x = find(b.dataset.ukey); if (!confirm(`Créer une nouvelle clé pour ${x.nom} ? L'ancienne ne fonctionnera plus.`)) return; const r = await api('user-save', { body: Object.assign({}, x, { resetKey: true }) }); renderUsers({ key: r.key, nom: x.nom, email: x.email }); });
  $$('[data-uact]').forEach(b => b.onclick = async () => { const x = find(b.dataset.uact); await api('user-save', { body: Object.assign({}, x, { actif: x.actif === false }) }); TEAM = null; toast(x.actif === false ? 'Compte réactivé' : 'Compte désactivé'); renderUsers(); });
  $$('[data-udel]').forEach(b => b.onclick = async () => { const x = find(b.dataset.udel); if (!confirm(`Supprimer le compte de ${x.nom} ? Ses tâches resteront dans les dossiers.`)) return; await api('user-delete', { body: { id: x.id } }); TEAM = null; toast('Compte supprimé'); renderUsers(); });
  $$('[data-ix]').forEach(el => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => { const [i, k] = el.dataset.ix.split('.'); S.intervenants[+i][k] = el.value; dirtyS(); }));
  $$('[data-ixdel]').forEach(b => b.onclick = () => { S.intervenants.splice(+b.dataset.ixdel, 1); dirtyS(); renderUsers(); });
  $('#ixAdd').onclick = () => { S.intervenants.push({ nom: '', metier: 'Autre', email: '', tel: '' }); dirtyS(); renderUsers(); };
}

/* ---------- Corbeille ---------- */
async function renderTrash() {
  let list = [];
  try { list = (await api('trash')).dossiers || []; } catch (e) { $('#app').innerHTML = `<div class="alert bad">${esc(e.message)}</div>`; return; }
  list.sort((a, b) => (b.deletedAt || '').localeCompare(a.deletedAt || ''));
  $('#app').innerHTML = `<div class="pagehead"><h1>Corbeille</h1></div>
  <p class="meta">Un dossier reste ici 30 jours, puis il est effacé définitivement.</p>
  ${list.length ? `<table class="ledger"><thead><tr><th>Dossier</th><th>Supprimé</th><th>Effacé le</th><th class="r"><span class="sr">Actions</span></th></tr></thead><tbody>${list.map(d => `<tr><td><b>${esc(d.raison || '(sans nom)')}</b><div class="small muted">${esc(d.ref || '')}${d.ville ? ', ' + esc(d.ville) : ''}</div></td><td>${esc(frDate(d.deletedAt))}${d.deletedBy ? `<div class="small muted">par ${esc(d.deletedBy)}</div>` : ''}</td><td>${esc(frDate(d.purgeLe))}</td><td class="r"><div class="row" style="justify-content:flex-end"><button class="btn s" type="button" data-rs="${d.id}">Restaurer</button><button class="btn s d" type="button" data-pg="${d.id}">Effacer définitivement</button></div></td></tr>`).join('')}</tbody></table>`
    : '<div class="empty"><h2>La corbeille est vide</h2><p class="muted">Les dossiers supprimés apparaîtront ici pendant 30 jours.</p></div>'}`;
  $$('[data-rs]').forEach(b => b.onclick = async () => { await api('restore', { q: { id: b.dataset.rs }, body: {} }); toast('Dossier restauré'); renderTrash(); });
  $$('[data-pg]').forEach(b => b.onclick = async () => { const d = list.find(x => x.id === b.dataset.pg); if (!confirm(`Effacer définitivement « ${d.raison || d.ref} » ? Cette action ne peut pas être annulée.`)) return; await api('purge', { q: { id: d.id }, body: {} }); toast('Dossier effacé'); renderTrash(); });
}

/* ---------- Visite technique : formulaire Inertium relié au CRM ---------- */
const streetOf = (a, cp, v) => { a = String(a || ''); const t = [cp, v].filter(Boolean).join(' '); return t && a.toUpperCase().endsWith(t.toUpperCase()) ? a.slice(0, a.length - t.length).trim().replace(/,$/, '') : a; };
const _vtPrefill = vtPrefill;
vtPrefill = function () {
  const p = _vtPrefill(), C = D.client || {}, T = D.travaux || {}, K = D.contact || {};
  const siege = String(C.siege || ''); const m = /^(.*?)[, ]+(\d{5})\s+(.+)$/.exec(siege);
  p.form = {
    typeSite: /IND-BA-110|BAT-TH-142/.test(D.fiche || '') ? D.fiche : '', client: C.raison || '', dossier: D.ref || '', technicien: (D.vt && D.vt.assignee) || '', date: (D.vt && D.vt.datePrevue) || '',
    siret: C.siret || '', raisonSociale: C.raison || '', siren: C.siren || '', formeJuridique: C.nature || '', naf: C.naf || '', dateCreation: C.dateCreation || '', tva: C.tva || '', effectif: C.effectif || '',
    dirigeants: [C.dirigeant, C.dirigeantQualite ? '(' + C.dirigeantQualite + ')' : ''].filter(Boolean).join(' '),
    siegeAdresse: m ? m[1] : siege, siegeCp: m ? m[2] : '', siegeVille: m ? m[3] : '',
    adresse: streetOf(T.adresse, T.cp, T.ville), cp: T.cp || '', ville: T.ville || '', siretTravaux: T.siretEtab && T.siretEtab !== C.siret ? T.siretEtab : '',
    contactNom: K.nom || '', contactFonction: K.fonction || '', contactTel: K.tel || '', contactMail: K.email || '', consignes: (D.vt && D.vt.instructions) || ''
  };
  return p;
};
vtLink = function () { return location.origin + '/visite.html?t=' + D.vt.id; };

const _tabVT = tabVT;
tabVT = async function () {
  await _tabVT();
  const a = (VTDATA && VTDATA.answers) || {};
  if (a.source !== 'formulaire-inertium') return;
  const card = $('#tab .card');
  if (card && a.pdf) card.insertAdjacentHTML('beforeend', `<p style="margin-top:12px"><a class="btn s" href="${esc(a.pdf)}">Rapport PDF de la visite</a></p>`);
  if ($('#imp')) $('#imp').onclick = async () => {
    if (D.cells.length && !confirm('Remplacer les cellules du dossier par celles de la visite ?')) return;
    D.cells = JSON.parse(JSON.stringify(a.cells));
    const vi = a.visite || {};
    ['nom', 'fonction', 'tel', 'email'].forEach(k => { const vk = 'contact' + k[0].toUpperCase() + k.slice(1); if (vi[vk]) D.contact[k] = vi[vk]; });
    const e = a.entreprise || {};
    // champs client et site : complétés seulement s'ils sont vides dans le dossier
    [['siret', 'siret'], ['raison', 'raison'], ['siren', 'siren'], ['nature', 'nature'], ['naf', 'naf'], ['dateCreation', 'dateCreation'], ['tva', 'tva'], ['effectif', 'effectif'], ['dirigeant', 'dirigeant'], ['siege', 'siege']].forEach(([k, s]) => { if (!D.client[k] && e[s]) D.client[k] = e[s]; });
    [['adresse', 'adresse'], ['cp', 'cp'], ['ville', 'ville'], ['siretEtab', 'siretEtab']].forEach(([k, s]) => { if (!D.travaux[k] && e[s]) D.travaux[k] = e[s]; });
    D.site = a.site || {};
    D.vt.importedAt = new Date().toISOString(); D.vt.date = vi.date || today(); D.vt.technicien = vi.technicien || '';
    setStep('vtrecue', D.vt.date);
    D.docs.vt = Object.assign(D.docs.vt || {}, { statut: 'reçu' }, a.pdf ? { url: a.pdf } : {});
    await saveD(); toast('Visite importée dans le dossier'); location.hash = '#/d/' + D.id + '/technique';
  };
};
