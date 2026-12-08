/* ---------- Réseaux du site : électricité (poste de quartier, puissance, contacts) et réseau de chaleur ----------
   Postes HTA/BT : Agence ORE (position et gestionnaire seulement : la capacité du transformateur n'est pas publique).
   Réseau de chaleur : France Chaleur Urbaine (réseau le plus proche, gestionnaire, taux EnR&R, CO2, classement). */
const RES_CACHE = {};
const resKey = t => t && t.lat ? (+t.lat).toFixed(6) + '|' + (+t.lon).toFixed(6) : '';
const resKw = x => fnum(Math.round(n(x) * 10) / 10, n(x) % 1 ? 1 : 0) + ' kW';
const ELEC_SEUILS = [[36, 'Basse tension jusqu\'à 36 kVA (C5)'], [250, 'Basse tension de 36 à 250 kVA, tarif jaune (C4)'], [Infinity, 'Au-delà de 250 kVA : raccordement HTA avec poste de livraison privé']];
const elecCat = p => (ELEC_SEUILS.find(s => p <= s[0]) || ELEC_SEUILS[2])[1];

async function resLoad(force) {
  const t = D && D.travaux, k = resKey(t); if (!k) return;
  if (!force && RES_CACHE[k]) return;
  RES_CACHE[k] = { busy: 1 };
  const [p, r] = await Promise.all([lookup('postes', { lon: t.lon, lat: t.lat }).catch(e => ({ err: e.message })), lookup('rdc', { lon: t.lon, lat: t.lat }).catch(e => ({ err: e.message }))]);
  RES_CACHE[k] = { postes: p, rdc: r };
  if (r && !r.err) { t.rdc = { id: r.id, nom: r.nom, gestionnaire: r.gestionnaire, distance: r.distance, enr: r.enr, classe: r.classe, pdp: r.pdp, at: new Date().toISOString().slice(0, 10) }; dirtyD(); }
  if (p && p.postes && p.postes[0]) { t.grd = p.postes[0].grd; t.posteDist = p.postes[0].distance; dirtyD(); }
  resPut(true);
}

// Puissance électrique ajoutée par la variante PAC retenue (absorbée à Tbase), sinon saisie
function elecBesoin(d) {
  const e = d.elec || {};
  if (e.ajout !== undefined && e.ajout !== '') return { v: n(e.ajout), src: 'saisie' };
  try {
    const P = d.pac || {}, v = (P.variantes || []).find(x => x.id === P.active) || (P.variantes || [])[0];
    if (v && typeof varCalc === 'function') { const r = varCalc(d, v); if (r && r.pPac) return { v: r.pPac / 2.5, src: `estimation : ${resKw(r.pPac)} de PAC à Tbase avec un COP de 2,5, à remplacer par la puissance absorbée de la fiche technique` }; }
  } catch (_) { }
  return { v: 0, src: '' };
}

function resCard(d) {
  const t = d.travaux || {}, k = resKey(t), C = RES_CACHE[k] || {}, e = d.elec || {}, dep = String(t.dep || '').toUpperCase();
  if (!t.lat) return `<div class="card" id="resCard"><h2>Réseaux électrique et de chaleur</h2><div class="alert info small">Renseignez l'adresse du site pour trouver le poste électrique et le réseau de chaleur les plus proches.</div></div>`;
  const P = C.postes || {}, R = C.rdc || {}, ps = P.postes || [];
  const grd = (ps[0] || {}).grd || t.grd || '', enedis = /enedis/i.test(grd), ct = ((S.grdContacts || {})[dep]) || {};
  const b = elecBesoin(d), sous = n(e.souscrite), tot = sous + b.v;
  // électricité
  let el = `<h3>Électricité</h3>`;
  if (C.busy) el += '<p class="small muted">Recherche des postes électriques…</p>';
  else if (P.err) el += `<div class="alert warn small" data-nogo="1">Postes électriques momentanément indisponibles (${esc(P.err)}). <button class="btn s" type="button" data-resre="1">Réessayer</button></div>`;
  else if (!ps.length) el += '<div class="alert info small">Aucun poste de distribution publique à moins de 600 m dans les données ouvertes.</div>';
  else el += `<p class="small">Gestionnaire du réseau : <b>${esc(grd || '–')}</b>. Poste de quartier le plus proche à <b>${ps[0].distance} m</b>${ps.length > 1 ? `, puis ${ps.slice(1, 4).map(p => p.distance + ' m').join(', ')}` : ''}.</p>`;
  el += `<div class="grid g3"><label class="f">Puissance souscrite actuelle (kVA)<input data-el="souscrite" inputmode="decimal" value="${esc(e.souscrite ?? '')}" placeholder="voir la facture ou le compteur"></label>
    <label class="f">Puissance ajoutée par le projet (kW)<input data-el="ajout" inputmode="decimal" value="${esc(e.ajout ?? '')}" placeholder="${b.v ? esc(fnum(Math.round(b.v))) + ' (estimation)' : 'puissance absorbée des PAC'}"></label>
    <label class="f">Réponse du gestionnaire<select data-el="reponse">${['', 'Pré-étude demandée', 'Puissance disponible', 'Renforcement nécessaire', 'Refus'].map(x => `<option ${x === (e.reponse || '') ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label></div>
    ${b.src && b.src !== 'saisie' ? `<p class="small muted">${esc(b.src)}.</p>` : ''}`;
  if (b.v) {
    const cat0 = sous ? elecCat(sous) : '', cat1 = elecCat(tot), saut = sous && cat0 !== cat1;
    el += `<dl class="figs compact"><div><dt>Puissance après travaux (approx.)</dt><dd class="num">${sous ? resKw(tot) : 'souscrite à saisir'}</dd></div><div><dt>Catégorie de raccordement</dt><dd>${esc(sous ? cat1 : elecCat(b.v) + ' (pour le projet seul)')}</dd></div></dl>
      <div class="alert ${saut || tot > 250 ? 'bad' : 'warn'} small">${saut ? `Changement de catégorie (${esc(cat0)} vers ${esc(cat1)}) : ` : ''}la capacité du poste de quartier n'est pas publique. Demandez une pré-étude ou une étude de raccordement au gestionnaire du réseau avant de valider le devis${e.reponse ? ` (statut : ${esc(e.reponse)})` : ''}.</div>`;
  }
  el += `<p class="small" style="margin-top:6px"><b>Contacts ${esc(grd || 'du gestionnaire')}${dep ? ' (' + esc(dep) + ')' : ''}</b> : ${ct.nom || ct.tel || ct.email ? `${esc(ct.nom || '')} ${ct.tel ? '<a href="tel:' + esc(ct.tel.replace(/\s/g, '')) + '">' + esc(ct.tel) + '</a>' : ''} ${ct.email ? '<a href="mailto:' + esc(ct.email) + '">' + esc(ct.email) + '</a>' : ''}` : '<span class="muted">aucun interlocuteur enregistré pour ce département</span>'}
    <button class="btn s" type="button" id="grdEdit">${ct.nom || ct.tel ? 'Modifier' : 'Ajouter l\'interlocuteur du secteur'}</button>${enedis && dep ? ` · dépannage Enedis : 09 72 67 50 ${esc(dep)}` : ''}</p>
    <div id="grdForm" class="hide"><div class="grid g3"><label class="f">Nom / service<input id="grdN" value="${esc(ct.nom || '')}" placeholder="ex. Accueil raccordement, interlocuteur pro"></label><label class="f">Téléphone<input id="grdT" value="${esc(ct.tel || '')}"></label><label class="f">E-mail<input id="grdE" value="${esc(ct.email || '')}"></label></div><button class="btn p s" type="button" id="grdOk">Enregistrer pour le département ${esc(dep)}</button></div>`;
  // chaleur
  let ch = `<h3 style="margin-top:14px">Réseau de chaleur</h3>`;
  if (C.busy) ch += '<p class="small muted">Recherche du réseau de chaleur…</p>';
  else if (R.err) ch += `<div class="alert warn small" data-nogo="1">France Chaleur Urbaine momentanément indisponible (${esc(R.err)}). <button class="btn s" type="button" data-resre="1">Réessayer</button></div>`;
  else if (!R.id) ch += `<div class="alert info small">Aucun réseau de chaleur référencé à proximité. <a target="_blank" rel="noopener" href="${fcuUrl(d.travaux)}">Voir la carte autour du site</a></div>`;
  else {
    const dist = R.distance, lab = dist == null ? '' : dist < 1000 ? dist + ' m' : fnum(dist / 1000, 1) + ' km';
    ch += `<div class="alert ${dist != null && dist <= 100 ? 'ok' : dist <= 2000 ? 'warn' : 'info'} small">Réseau le plus proche : <b>${esc(R.nom)}</b> (${esc(R.id)}), à <b>${lab}</b> de l'adresse${R.eligible ? ', adresse raccordable selon France Chaleur Urbaine' : ''}${R.futur ? ' (réseau en construction)' : ''}.</div>
      <dl class="figs compact"><div><dt>Taux EnR&amp;R</dt><dd class="num">${R.enr != null ? fnum(R.enr, 1) + ' %' : '–'}</dd></div><div><dt>Contenu CO2</dt><dd class="num">${R.co2 != null ? fnum(R.co2 * 1000) + ' g/kWh' : '–'}</dd></div><div><dt>Prix moyen</dt><dd class="num">${esc(R.prix || '–')}</dd></div><div><dt>Puissance installée</dt><dd class="num">${esc(R.puissance || '–')}</dd></div></dl>
      <p class="small">Gestionnaire (exploitant) : <b>${esc(R.gestionnaire || '–')}</b>${R.mo ? ` · maître d'ouvrage : <b>${esc(R.mo)}</b>` : ''}${R.longueur ? ` · ${esc(R.longueur)} de réseau` : ''}${R.livraisons ? ` · ${esc(R.livraisons)} livrés par an` : ''}.</p>
      ${R.communes ? `<p class="small muted">Communes desservies : ${esc(R.communes)}</p>` : ''}
      ${R.classe ? `<div class="alert ${R.pdp ? 'bad' : 'warn'} small">Réseau classé${R.pdp ? ' et adresse dans son périmètre de développement prioritaire : le raccordement peut être obligatoire pour un bâtiment neuf ou un remplacement d\'installation de chauffage de plus de 30 kW (dérogations possibles). À vérifier avant de proposer une PAC.' : ' : vérifiez si l\'adresse entre dans son périmètre de développement prioritaire.'}</div>` : ''}
      <div class="row"><a class="btn s" target="_blank" rel="noopener" href="https://france-chaleur-urbaine.beta.gouv.fr/reseaux/${encodeURIComponent(R.id)}">Fiche du réseau (contacts)</a><a class="btn s" target="_blank" rel="noopener" href="${fcuUrl(d.travaux)}">Voir le site sur la carte des réseaux</a></div>`;
  }
  return `<div class="card" id="resCard"><div class="row"><h2 style="flex:1">Réseaux électrique et de chaleur</h2><button class="btn s" type="button" id="resRe">Actualiser</button></div>${el}${ch}
    <p class="small muted" style="margin-top:8px">Sources : Agence ORE (postes HTA/BT, position et gestionnaire) et France Chaleur Urbaine (tracés, gestionnaires, taux EnR&amp;R de l'arrêté DPE). Données indicatives.</p></div>`;
}

function resBind(d) {
  const re = $('#resRe'); if (re) re.onclick = () => resLoad(true);
  $$('[data-resre]').forEach(b => b.onclick = e => { e.stopPropagation(); resLoad(true); });
  $$('[data-el]').forEach(el => el.onchange = () => { d.elec = d.elec || {}; d.elec[el.dataset.el] = el.value; dirtyD(); resPut(true); });
  const ed = $('#grdEdit'); if (ed) ed.onclick = () => $('#grdForm').classList.toggle('hide');
  const ok = $('#grdOk'); if (ok) ok.onclick = () => {
    const dep = String((d.travaux || {}).dep || '').toUpperCase(); if (!dep) return toast('Département du site inconnu');
    S.grdContacts = S.grdContacts || {}; S.grdContacts[dep] = { nom: $('#grdN').value.trim(), tel: $('#grdT').value.trim(), email: $('#grdE').value.trim() };
    dirtyS(); resPut(true); toast('Interlocuteur enregistré pour le département ' + dep);
  };
}

function resPut(replace) {
  if (!D || curTab() !== 'client') return;
  const old = $('#resCard'); if (old && !replace) return;
  const h = resCard(D), y = scrollY;
  if (old) old.outerHTML = h; else { const a = $('#qpvCard') || $('#siteHead'); if (a) a.insertAdjacentHTML('afterend', h); else { const t = $('#tab'); if (t) t.insertAdjacentHTML('afterbegin', h); } }
  resBind(D); scrollTo(0, y);
  if (resKey(D.travaux) && !RES_CACHE[resKey(D.travaux)]) resLoad();
}

const _dossierRes = renderDossier;
renderDossier = function (tab) { _dossierRes(tab); if (D && tab === 'client') try { resPut(); } catch (e) { console.error(e); } };
// la carte QPV est reconstruite à chaque actualisation : on y remet les postes
if (typeof qpvBind === 'function') { const _qb = qpvBind; qpvBind = function (d) { _qb(d); const C = RES_CACHE[resKey(d.travaux)]; if (window.QPV_MAP && C && C.postes && C.postes.postes) C.postes.postes.slice(0, 4).forEach(p => L.circleMarker([p.lat, p.lon], { radius: 5, color: '#fff', weight: 1, fillColor: '#ea580c', fillOpacity: 1 }).bindTooltip(`Poste ${p.grd} à ${p.distance} m`).addTo(window.QPV_MAP)); }; }
