/* ---------- Autorisations par utilisateur (comme dans Pixel) ----------
   Le rôle donne des valeurs par défaut ; l'administrateur coche ou décoche chaque autorisation, choisit les dossiers
   que le compte voit (tous, les siens, ceux où il est assigné, ceux de son apporteur) et peut limiter à des secteurs
   ou à des fiches. Le serveur applique les mêmes règles (api/_perms.js) : masquer un bouton ici n'est qu'un confort. */
const PERM_DEF = {
  admin: { voir: 'tous', creer: 1, modifier: 1, annuler: 1, supprimer: 1, corbeille: 1, finances: 1, devis: 1, vt: 1, fichiers: 1, fichiersSuppr: 1, taches: 1, prospection: 1, parametres: 1, utilisateurs: 1 },
  commercial: { voir: 'tous', creer: 1, modifier: 1, annuler: 1, supprimer: 0, corbeille: 0, finances: 1, devis: 1, vt: 1, fichiers: 1, fichiersSuppr: 1, taches: 1, prospection: 1, parametres: 0, utilisateurs: 0 },
  technicien: { voir: 'assignes', creer: 0, modifier: 0, annuler: 0, supprimer: 0, corbeille: 0, finances: 0, devis: 0, vt: 0, fichiers: 1, fichiersSuppr: 0, taches: 1, prospection: 0, parametres: 0, utilisateurs: 0 },
  apporteur: { voir: 'apporteur', creer: 0, modifier: 0, annuler: 0, supprimer: 0, corbeille: 0, finances: 0, devis: 0, vt: 0, fichiers: 0, fichiersSuppr: 0, taches: 0, prospection: 0, parametres: 0, utilisateurs: 0 }
};
const PERM_GROUPS = [
  ['Dossiers', [['creer', 'Créer des dossiers et des devis'], ['modifier', 'Modifier les dossiers (sinon lecture seule)'], ['annuler', 'Annuler ou réactiver un dossier'], ['supprimer', 'Supprimer des dossiers (mise à la corbeille)'], ['corbeille', 'Voir la corbeille, restaurer et effacer définitivement']]],
  ['Contenu des dossiers', [['finances', 'Voir les finances : coûts, marges, apporteurs'], ['devis', 'Modifier les devis'], ['vt', 'Envoyer et gérer les visites techniques'], ['fichiers', 'Joindre des fichiers (rapports, notes, pièces)'], ['fichiersSuppr', 'Supprimer des fichiers joints'], ['taches', 'Mettre à jour les tâches']]],
  ['Outil', [['prospection', 'Prospection'], ['parametres', 'Paramètres'], ['utilisateurs', 'Gérer les utilisateurs et leurs autorisations']]]
];
const PERM_VOIR = [['tous', 'Tous les dossiers'], ['miens', 'Ses dossiers : créés par lui ou où il intervient'], ['assignes', 'Seulement ceux où il a une tâche ou une visite'], ['apporteur', 'Ceux de son apporteur d\'affaires']];
const PERM_SECT = [['residentiel', 'Résidentiel'], ['tertiaire', 'Tertiaire'], ['industriel', 'Industrie'], ['reseaux', 'Réseaux'], ['agricole', 'Agriculture'], ['transport', 'Transport']];
const permsFor = (role, custom) => Object.assign({ secteurs: [], fiches: '' }, PERM_DEF[role] || PERM_DEF.apporteur, custom || {});
function canP(k) { if (typeof ME === 'undefined' || !ME) return true; const p = ME.perms || permsFor(ME.role); return !!p[k]; }

/* ---------- Ce que le compte voit dans l'interface ---------- */
function permClasses() {
  const b = document.body; if (!b || typeof ME === 'undefined' || !ME) return;
  [['p-nodel', 'supprimer'], ['p-nofin', 'finances'], ['p-nodevis', 'devis'], ['p-ro', 'modifier'], ['p-nocreate', 'creer'], ['p-noup', 'fichiers'], ['p-nounlink', 'fichiersSuppr'], ['p-novt', 'vt']].forEach(([c, k]) => b.classList.toggle(c, !canP(k)));
}
if (typeof navRoles === 'function') {
  const _nrP = navRoles;
  navRoles = function () {
    _nrP.apply(this, arguments);
    const top = $('#top'); if (!top || !ME) return;
    const tog = (sel, k) => top.querySelectorAll(sel).forEach(a => a.classList.toggle('hide', !canP(k)));
    tog('[data-nav=settings]', 'parametres'); tog('[data-nav=new]', 'creer'); tog('[data-nav=prospection]', 'prospection');
    const set = top.querySelector('[data-nav=settings]');
    const add = (nav, label) => { if (top.querySelector(`[data-nav=${nav}]`) || !set) return; const a = document.createElement('a'); a.href = '#/' + nav; a.dataset.nav = nav; a.dataset.x = '1'; a.textContent = label; set.insertAdjacentElement('beforebegin', a); };
    if (canP('utilisateurs')) add('users', 'Utilisateurs'); else tog('[data-nav=users]', 'utilisateurs');
    if (canP('corbeille')) add('corbeille', 'Corbeille'); else tog('[data-nav=corbeille]', 'corbeille');
    permClasses();
  };
}
// lecture seule : on n'envoie rien au serveur, on prévient une fois
if (typeof saveD === 'function') {
  const _saveP = saveD; let warned = 0;
  saveD = async function () {
    if (D && !canP('modifier') && !(canP('creer') && !D.updatedAt)) { if (Date.now() - warned > 8000) { warned = Date.now(); toast('Lecture seule : vos modifications ne sont pas enregistrées'); } return; }
    return _saveP.apply(this, arguments);
  };
}

/* ---------- Dossier annulé ---------- */
function annulBanner() {
  if (!D || !$('#tab')) return;
  const old = $('#annulBar'); if (old) old.remove();
  const a = D.annule;
  const html = a ? `<div class="alert bad" id="annulBar" data-nogo><b>Dossier annulé</b>${a.le ? ' le ' + frDate(a.le) : ''}${a.par ? ' par ' + esc(a.par) : ''}${a.motif ? ' : ' + esc(a.motif) : ''}.${canP('annuler') ? ' <button class="btn s" type="button" id="annulOff">Réactiver le dossier</button>' : ''}</div>` : '';
  if (html) $('#tab').insertAdjacentHTML('beforebegin', html);
  const off = $('#annulOff'); if (off) off.onclick = () => { delete D.annule; dirtyD(); rerender(); toast('Dossier réactivé'); };
}
function annulButton() {
  if (!D || D.annule || !canP('annuler') || !$('#tab') || $('#annulCard')) return;
  $('#tab').insertAdjacentHTML('beforeend', `<div class="card" id="annulCard"><h2>Annuler le dossier</h2><p class="sub">Le client renonce, l'opération n'est pas éligible… Le dossier reste consultable et peut être réactivé.</p><div class="row"><label class="f" style="flex:1">Motif<input id="annulMotif" placeholder="ex. client injoignable, devis refusé"></label><button class="btn d" type="button" id="annulOn">Annuler le dossier</button></div></div>`);
  $('#annulOn').onclick = () => { if (!confirm('Annuler ce dossier ? Il pourra être réactivé.')) return; D.annule = { le: today(), par: (ME && ME.nom) || '', motif: $('#annulMotif').value.trim() }; dirtyD(); rerender(); toast('Dossier annulé'); };
}
if (typeof renderDossier === 'function') {
  const _rdP = renderDossier;
  renderDossier = function (tab) {
    const r = _rdP.apply(this, arguments);
    const after = () => {
      permClasses(); annulBanner();
      if ((tab || '') === 'suivi') annulButton();
      if (!canP('finances') && tab === 'finances' && $('#tab')) $('#tab').innerHTML = '<div class="alert info">Votre compte n\'a pas accès aux finances des dossiers.</div>';
      if (!canP('modifier') && D && $('#tab') && !$('#roBar')) $('#tab').insertAdjacentHTML('beforebegin', '<div class="alert info small" id="roBar" data-nogo>Lecture seule : votre compte peut consulter ce dossier sans le modifier.</div>');
    };
    if (r && typeof r.then === 'function') return r.then(v => { after(); return v; });
    after(); return r;
  };
}

/* ---------- Page Utilisateurs : panneau d'autorisations ---------- */
function permPanel(role, custom) {
  const p = permsFor(role, custom), def = permsFor(role);
  const diff = k => !!p[k] !== !!def[k];
  return `<div id="permBox"><h3 style="margin-top:var(--space-4)">Autorisations</h3>
    <p class="sub">Préréglées selon le rôle. Cochez ou décochez pour ce compte ; une case différente du rôle est marquée.</p>
    <label class="f">Dossiers visibles<select id="pVoir">${PERM_VOIR.map(([k, l]) => `<option value="${k}" ${p.voir === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <fieldset class="pfs"><legend>Limiter aux secteurs (aucune case : tous)</legend><div class="pgrid">${PERM_SECT.map(([k, l]) => `<label class="pchk"><input type="checkbox" data-psect="${k}" ${(p.secteurs || []).includes(k) ? 'checked' : ''}> ${l}</label>`).join('')}</div></fieldset>
    <label class="f">Limiter à des fiches ou familles<input id="pFiches" value="${esc(p.fiches || '')}" placeholder="ex. BAT-TH-142, IND-BA-110 ou BAR-TH (vide : toutes)"></label>
    ${PERM_GROUPS.map(([g, L]) => `<fieldset class="pfs"><legend>${g}</legend><div class="pgrid">${L.map(([k, l]) => `<label class="pchk${diff(k) ? ' pdiff' : ''}"><input type="checkbox" data-perm="${k}" ${p[k] ? 'checked' : ''}> ${l}</label>`).join('')}</div></fieldset>`).join('')}
    <button class="btn s" type="button" id="pReset">Rétablir les valeurs du rôle</button></div>`;
}
function permRead() {
  const o = { voir: $('#pVoir').value, secteurs: $$('[data-psect]').filter(x => x.checked).map(x => x.dataset.psect), fiches: $('#pFiches').value.trim() };
  $$('[data-perm]').forEach(x => o[x.dataset.perm] = x.checked);
  return o;
}
if (typeof renderUsers === 'function') {
  const _ruP = renderUsers;
  renderUsers = async function (newKey) {
    await _ruP.apply(this, arguments);
    const save = $('#uSave'); if (!save) return;
    let users = []; try { users = (await api('users')).users || []; } catch (_) { }
    const u = EDIT_U ? users.find(x => x.id === EDIT_U) || {} : {};
    const desc = $('#uDesc'); if (desc && !$('#permBox')) desc.insertAdjacentHTML('afterend', permPanel(u.role || $('#uRole').value, u.perms));
    let custom = !!u.perms;
    const redraw = () => { const box = $('#permBox'); box.outerHTML = permPanel($('#uRole').value, custom ? permRead() : null); bindP(); };
    const bindP = () => {
      $$('#permBox input, #permBox select').forEach(el => el.addEventListener('change', () => { custom = true; const def = permsFor($('#uRole').value); $$('[data-perm]').forEach(x => x.closest('label').classList.toggle('pdiff', x.checked !== !!def[x.dataset.perm])); }));
      $('#pReset').onclick = () => { custom = false; redraw(); };
    };
    bindP();
    const role = $('#uRole'); const _rc = role.onchange; role.onchange = () => { if (_rc) _rc(); custom = false; redraw(); };
    save.onclick = async () => {
      const body = { id: u.id, nom: $('#uNom').value.trim(), role: $('#uRole').value, email: $('#uMail').value.trim(), tel: $('#uTel').value.trim(), apporteur: $('#uApp').value, actif: u.actif !== false, perms: custom ? permRead() : null };
      if (!body.nom) { toast('Indique le nom'); $('#uNom').focus(); return; }
      if ((body.role === 'apporteur' || (body.perms && body.perms.voir === 'apporteur')) && !body.apporteur) { toast('Choisis l\'apporteur lié'); return; }
      try { const r = await api('user-save', { body }); EDIT_U = null; TEAM = null; toast(u.id ? 'Compte enregistré' : 'Compte créé'); renderUsers(r.key ? { key: r.key, nom: r.user.nom, email: r.user.email } : null); } catch (e) { toast(e.message); }
    };
    // liste des comptes : autorisations personnalisées signalées
    users.forEach(x => { if (!x.perms) return; const b = $(`[data-ued="${x.id}"]`); const td = b && b.closest('tr') && b.closest('tr').children[1]; if (td && !td.querySelector('.pill')) td.insertAdjacentHTML('beforeend', ' <span class="pill w">Personnalisé</span>'); });
  };
}

document.head.insertAdjacentHTML('beforeend', `<style>
#permBox .pfs{border:1px solid var(--color-rule);border-radius:8px;padding:var(--space-2) var(--space-3);margin:var(--space-3) 0 0}
#permBox legend{font-weight:600;font-size:14px;padding:0 4px}
#permBox .pgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:6px var(--space-3)}
#permBox .pchk{display:flex;gap:8px;align-items:flex-start;font-size:14px;line-height:1.35}
#permBox .pchk input{margin-top:3px}
#permBox .pdiff{color:var(--color-brand);font-weight:600}
#permBox #pReset{margin-top:var(--space-3)}
body.p-nodel #delD, body.p-nodel [data-hdel], body.p-nodel [data-mdx], body.p-nodel #cliDel{display:none !important}
body.p-nofin .tabs a[href$="/finances"]{display:none}
body.p-nodevis .tabs a[href$="/devis"]{display:none}
body.p-noup [data-rpu], body.p-noup [data-rpext]{pointer-events:none}
body.p-noup #rpCard label.btn{display:none}
body.p-nounlink [data-rpx], body.p-nounlink [data-rpxe]{display:none}
</style>`);
