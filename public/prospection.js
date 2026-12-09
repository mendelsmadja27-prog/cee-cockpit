/* ---------- Prospection ----------
   Recherche dans le registre national des copropriétés (adresse, nom, lots, syndic, QPV 2024, périmètre de réseau de chaleur),
   fichier de prospects partagé par l'équipe (commercial, statut, relance, notes) et création de la fiche client en un clic. */
const PR_STATUTS = [['afaire', 'À contacter', ''], ['contacte', 'Contacté', 'i'], ['rdv', 'RDV pris', 'w'], ['devis', 'Devis envoyé', 'w'], ['gagne', 'Gagné', 'g'], ['perdu', 'Perdu', 'b']];
let PR = { tab: 'recherche', res: null, sel: new Set(), items: null, team: null, f: {}, pf: {} };
try { PR.f = JSON.parse(localStorage.getItem('pr-f') || '{}'); PR.pf = JSON.parse(localStorage.getItem('pr-pf') || '{}'); } catch (_) { }

async function prApi(a, q = {}, body) {
  const r = await fetch('/api/rnic?' + new URLSearchParams(Object.assign({ a }, q)), { method: body ? 'POST' : 'GET', headers: { 'x-key': KEY, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || 'Erreur serveur'); return d;
}
async function prLoad() {
  if (!PR.items) PR.items = ((await prApi('prospects')).items || []);
  if (!PR.contacts) { try { PR.contacts = (await prApi('contacts')).items || {}; } catch (_) { PR.contacts = {}; } }
  if (!PR.team) { try { PR.team = (await api('team')).users || []; } catch (_) { PR.team = [{ id: (ME || {}).id || 'owner', nom: (ME || {}).nom || 'Moi' }]; } }
}
const prNorm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const prStat = k => PR_STATUTS.find(s => s[0] === k) || PR_STATUTS[0];
const prWho = id => ((PR.team || []).find(u => u.id === id) || {}).nom || '–';
const prCsv = (name, rows) => { const b = new Blob(['﻿' + rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); };

// ---------- Coordonnées des syndics (carnet partagé de l'équipe + fiche officielle) ----------
const prAnon = r => !r.synd || /non partag|non connu/i.test(r.synd);
const prCKey = r => prAnon(r) ? 'copro:' + r.id : r.syndSiret && /^\d{14}$/.test(r.syndSiret) ? r.syndSiret.slice(0, 9) : 'nom:' + r.synd.slice(0, 55);
const prC = r => (PR.contacts || {})[prCKey(r)] || null;
function prSynCell(r, attr) {
  const c = prC(r);
  return `${esc(prAnon(r) ? (r.syndType === 'bénévole' ? 'Syndic bénévole' : 'Syndic non publié') : r.synd)}<div class="muted">${esc(r.syndType || '')}${r.syndVille ? ', ' + esc(r.syndVille) : ''}</div>
    ${c && (c.tel || c.email || c.interlocuteur) ? `<div class="small" style="margin-top:2px">${c.interlocuteur ? esc(c.interlocuteur) + (c.fonction ? ' (' + esc(c.fonction) + ')' : '') + '<br>' : ''}${c.tel ? `<a href="tel:${esc(c.tel.replace(/\s/g, ''))}">${esc(c.tel)}</a> ` : ''}${c.email ? `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>` : ''}</div>` : ''}
    <button class="btn s" type="button" ${attr} style="margin-top:4px">${c ? 'Coordonnées' : 'Trouver les coordonnées'}</button>`;
}
function prSynModal(r) {
  const key = prCKey(r), c = prC(r) || {}, anon = prAnon(r), siren = /^\d{9}$/.test(key) ? key : '';
  const where = [r.syndVille].filter(Boolean).join(' ');
  const q = encodeURIComponent, g = anon ? '' : `${r.synd} ${where}`.trim();
  const old = $('#synModal'); if (old) old.remove();
  document.body.insertAdjacentHTML('beforeend', `<div id="synModal" role="dialog" aria-modal="true" aria-labelledby="synT" style="position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:2000;display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:40px 12px">
    <div class="card" style="max-width:${anon || !siren ? 760 : 1120}px;width:100%;margin:0">
      <div class="row" style="align-items:flex-start;gap:10px"><div style="flex:1"><h2 id="synT" style="margin:0">${anon ? 'Contact de la copropriété' : esc(r.synd)}</h2>
        <p class="sub" style="margin:4px 0 0">${anon ? `${esc(r.nom || r.id)}, ${esc(r.adr)} ${esc(r.cp)} ${esc(r.ville)}. Syndic ${esc(r.syndType || 'non connu')} : son identité n'est pas publiée, le contact passe par le conseil syndical (panneau d'affichage du hall, gardien).` : `Syndic ${esc(r.syndType || '')}${r.syndSiret ? ', SIRET ' + esc(r.syndSiret) : ''}`}</p></div>
        <button class="btn s" type="button" id="synX" aria-label="Fermer">Fermer</button></div>
      ${anon ? '' : `<div id="synOff" class="small muted" style="margin-top:12px">Recherche de la fiche officielle…</div>
      <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:10px">
        <a class="btn s" target="_blank" rel="noopener" href="https://www.google.com/search?q=${q(g + ' syndic téléphone')}">Téléphone sur Google</a>
        <a class="btn s" target="_blank" rel="noopener" href="https://www.google.com/maps/search/${q(g)}">Agence sur Google Maps</a>
        ${siren ? `<a class="btn s" target="_blank" rel="noopener" href="https://www.pappers.fr/entreprise/${siren}">Pappers</a><a class="btn s" target="_blank" rel="noopener" href="https://annuaire-entreprises.data.gouv.fr/entreprise/${siren}">Annuaire des entreprises</a>` : ''}
        <a class="btn s" target="_blank" rel="noopener" href="https://www.google.com/search?q=${q(g + ' gestionnaire copropriété contact email')}">Email sur Google</a></div>`}
      ${!anon && siren ? `<div id="synParc" style="margin-top:16px"></div>` : ''}
      <h3 style="margin:16px 0 6px">Coordonnées enregistrées par l'équipe</h3>
      <div class="grid g2">
        <label class="f">Interlocuteur<input id="scI" value="${esc(c.interlocuteur || '')}" placeholder="${anon ? 'ex. président du conseil syndical' : 'ex. gestionnaire de la copropriété'}"></label>
        <label class="f">Fonction<input id="scF" value="${esc(c.fonction || '')}" placeholder="${anon ? 'Président du conseil syndical' : 'Gestionnaire, directeur d\'agence…'}"></label>
        <label class="f">Téléphone<input id="scT" type="tel" value="${esc(c.tel || '')}" placeholder="01 23 45 67 89"></label>
        <label class="f">Autre téléphone<input id="scT2" type="tel" value="${esc(c.tel2 || '')}"></label>
        <label class="f">Email<input id="scE" type="email" value="${esc(c.email || '')}"></label>
        <label class="f">Site internet<input id="scW" value="${esc(c.web || '')}" placeholder="https://"></label>
      </div>
      <label class="f" style="margin-top:8px">Notes<textarea id="scN" rows="3">${esc(c.notes || '')}</textarea></label>
      <div class="row" style="gap:8px;align-items:center;margin-top:10px"><button class="btn p" type="button" id="scSave">Enregistrer pour l'équipe</button>
        <span class="small muted">${c.maj ? 'Modifié le ' + new Date(c.maj).toLocaleDateString('fr-FR') + (c.majPar ? ' par ' + esc(c.majPar) : '') : (anon ? 'Partagé avec l\'équipe pour cette copropriété.' : 'Partagé avec l\'équipe pour toutes les copropriétés de ce syndic.')}</span></div>
    </div></div>`);
  const close = () => { const m = $('#synModal'); if (m) m.remove(); document.removeEventListener('keydown', esc_); };
  const esc_ = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', esc_);
  $('#synX').onclick = close; $('#synModal').onclick = e => { if (e.target.id === 'synModal') close(); };
  if (!anon && siren) prParc(siren, r.synd, String(PR.f.dep || '').toUpperCase());
  $('#synX').focus();
  $('#scSave').onclick = async () => {
    const data = { nom: anon ? (r.nom || r.id) : r.synd, interlocuteur: $('#scI').value, fonction: $('#scF').value, tel: $('#scT').value, tel2: $('#scT2').value, email: $('#scE').value, web: $('#scW').value, notes: $('#scN').value };
    try { PR.contacts = (await prApi('contacts-save', {}, { key, data })).items || {}; toast('Coordonnées enregistrées'); close(); if (PR.tab === 'prospects') prProspects(); else if (PR.res) prResults(); }
    catch (e) { toast(e.message); }
  };
  if (!anon) prApi('syndic', { siret: r.syndSiret || '', nom: r.synd || '' }).then(o => {
    const el = $('#synOff'); if (!el) return;
    if (!o || !o.nom) { el.textContent = 'Fiche officielle introuvable dans l\'annuaire des entreprises.'; return; }
    el.classList.remove('muted');
    el.innerHTML = `<div class="grid g2" style="gap:10px">
      <div><b>Siège</b><br>${esc(o.siege.adresse || '–')}${o.ferme ? ' <span class="pill b">Société fermée</span>' : ''}</div>
      ${o.etab ? `<div><b>Agence citée au registre</b><br>${esc(o.etab.adresse || '–')}${o.etab.ferme ? ' <span class="pill w">Établissement fermé</span>' : ''}</div>` : `<div><b>Établissements ouverts</b><br>${o.etabOuverts || 1}</div>`}
      <div><b>Dirigeants</b><br>${o.dirigeants.length ? o.dirigeants.map(d => esc(d.nom) + (d.qualite ? ' <span class="muted">(' + esc(d.qualite) + ')</span>' : '')).join('<br>') : '–'}</div>
      <div><b>Société</b><br>${esc(o.nom)}, SIREN ${esc(o.siren)}${o.creation ? '<br>créée le ' + new Date(o.creation).toLocaleDateString('fr-FR') : ''}</div></div>
      <p class="muted" style="margin:8px 0 0">Les numéros de téléphone et les emails ne sont pas publiés en open data : utilisez les liens ci-dessous puis enregistrez-les pour l'équipe.</p>`;
  }).catch(e => { const el = $('#synOff'); if (el) el.textContent = e.message; });
}

// ---------- Énergie de chauffage (DPE ADEME) ----------
const PR_EN = [['gaz', 'Gaz naturel'], ['elec', 'Électricité'], ['rcu', 'Réseau de chaleur'], ['fioul', 'Fioul'], ['bois', 'Bois'], ['gpl', 'GPL'], ['autre', 'Autre']];
const prEnName = (k, au) => { const n = (PR_EN.find(x => x[0] === k) || [k, k])[1]; return au ? ({ gaz: 'au gaz', elec: 'à l\'électricité', rcu: 'par réseau de chaleur', fioul: 'au fioul', bois: 'au bois', gpl: 'au GPL', autre: 'à une autre énergie' }[k] || n) : n; };
const prEnPill = x => !x || !x.n ? '' : `<span class="pill ${x.e === 'fioul' || x.e === 'gaz' ? 'w' : x.e === 'rcu' ? 'g' : ''}" title="D'après ${x.n} DPE à cette adresse (${x.part} % ${esc(prEnName(x.e))})${x.detail ? ' : ' + Object.entries(x.detail).map(([k, v]) => prEnName(k) + ' ' + v).join(', ') : ''}">${esc(prEnName(x.e))}${x.inst ? ' ' + esc(x.inst) : ''}</span>`;
async function prEnLoad() {
  const rows = ((PR.res || {}).rows || []).map(r => ({ id: r.id, adr: r.adr, cp: r.cp }));
  if (!rows.length) { PR.en = { energies: {}, cps: 0, cpsTotal: 0 }; return; }
  try { PR.en = await prApi('energie', {}, { rows }); } catch (e) { PR.en = { error: e.message, energies: {} }; }
  PR.sel = new Set();
  if ($('#prRes')) prResults();
}

async function renderProspection() {
  await whoami(); await prLoad();
  const n = PR.items.length;
  $('#app').innerHTML = `<p class="back"><a href="#/">Tous les dossiers</a></p><h1>Prospection</h1>
    <nav class="tabs" style="margin-top:8px"><a href="#/prospection" class="${PR.tab === 'recherche' ? 'on' : ''}" data-pt="recherche">Rechercher des copropriétés</a><a href="#/prospection" class="${PR.tab === 'prospects' ? 'on' : ''}" data-pt="prospects">Prospects de l'équipe (${n})</a><a href="#/prospection" class="${PR.tab === 'dossiers' ? 'on' : ''}" data-pt="dossiers">Mes sites en QPV</a></nav>
    <div id="ptab"></div>`;
  $$('[data-pt]').forEach(a => a.onclick = e => { e.preventDefault(); PR.tab = a.dataset.pt; renderProspection(); });
  if (PR.tab === 'prospects') return prProspects();
  if (PR.tab === 'dossiers') return prDossiersQpv();
  return prSearchForm();
}

// ---------- Recherche dans le registre ----------
function prSearchForm() {
  const f = PR.f;
  $('#ptab').innerHTML = `<div class="card"><h2>Rechercher dans le registre des copropriétés</h2>
    <p class="sub" id="prInfo">Registre national d'immatriculation des copropriétés (ANAH) : nom, adresse, nombre de lots, syndic, QPV 2024 et périmètre de développement prioritaire des réseaux de chaleur.</p>
    <div class="grid g3">
      <label class="f">Département(s)<input id="pfDep" value="${esc(f.dep || '')}" placeholder="ex. 93 ou 93,94,95"></label>
      <label class="f">Ville<input id="pfVille" value="${esc(f.ville || '')}" placeholder="ex. Pantin"></label>
      <label class="f">Codes postaux<input id="pfCp" value="${esc(f.cp || '')}" placeholder="ex. 93500,93000"></label>
      <label class="f">QPV<select id="pfQpv">${[['', 'Toutes les adresses'], ['1', 'En QPV uniquement'], ['0', 'Hors QPV']].map(([v, l]) => `<option value="${v}" ${f.qpv === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="f">Lots d'habitation, minimum<input id="pfMin" inputmode="numeric" value="${esc(f.lotsMin || '')}" placeholder="ex. 20"></label>
      <label class="f">Lots d'habitation, maximum<input id="pfMax" inputmode="numeric" value="${esc(f.lotsMax || '')}"></label>
      <label class="f">Type de syndic<select id="pfSt">${[['', 'Tous'], ['Professionnel', 'Professionnel'], ['Bénévole', 'Bénévole'], ['Non connu', 'Non connu']].map(([v, l]) => `<option value="${v}" ${f.syndType === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="f">Nom du syndic<input id="pfSynd" value="${esc(f.synd || '')}" placeholder="ex. Foncia"></label>
      <label class="f">Période de construction<select id="pfPer"><option value="">Toutes</option>${(PR.periodes || []).map(p => `<option ${f.periode === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select></label>
      <label class="f">Recherche libre<input id="pfQ" value="${esc(f.q || '')}" placeholder="nom, rue…"></label>
      <label class="f">Énergie de chauffage<select id="pfEn"><option value="">Toutes</option>${PR_EN.map(([k, l]) => `<option value="${k}" ${f.en === k ? 'selected' : ''}>${l}</option>`).join('')}<option value="inconnue" ${f.en === 'inconnue' ? 'selected' : ''}>Inconnue (aucun DPE trouvé)</option></select></label>
      <label class="f">Installation de chauffage<select id="pfInst">${[['', 'Toutes'], ['collectif', 'Collective'], ['individuel', 'Individuelle'], ['mixte', 'Mixte']].map(([v, l]) => `<option value="${v}" ${f.inst === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    </div>
    <label class="small" style="display:flex;gap:6px;align-items:center;margin-top:6px"><input type="checkbox" id="pfPdp" style="width:auto" ${f.pdp ? 'checked' : ''}> Seulement dans le périmètre de développement prioritaire d'un réseau de chaleur classé</label>
    <div class="row" style="margin-top:10px;gap:8px"><button class="btn p" type="button" id="pfGo">Rechercher</button><span class="small muted" id="pfStep"></span></div></div>
    <div id="prRes"></div>`;
  prApi('info').then(i => { const el = $('#prInfo'); if (el && i.total) el.insertAdjacentHTML('beforeend', ` <b>Interrogé en direct sur data.gouv.fr (mis à jour chaque jour) : ${fnum(i.total)} copropriétés.</b>`); }).catch(() => { });
  const go = async () => {
    Object.assign(PR.f, { dep: $('#pfDep').value.trim(), ville: $('#pfVille').value.trim(), cp: $('#pfCp').value.trim(), qpv: $('#pfQpv').value, lotsMin: $('#pfMin').value.trim(), lotsMax: $('#pfMax').value.trim(), syndType: $('#pfSt').value, synd: $('#pfSynd').value.trim(), periode: $('#pfPer').value, q: $('#pfQ').value.trim(), pdp: $('#pfPdp').checked ? '1' : '', en: $('#pfEn').value, inst: $('#pfInst').value });
    try { localStorage.setItem('pr-f', JSON.stringify(PR.f)); } catch (_) { }
    if (!PR.f.dep) return toast('Indiquez au moins un département');
    $('#pfStep').textContent = 'Recherche…';
    try { PR.res = await prApi('search', Object.fromEntries(Object.entries(PR.f).filter(([, v]) => v))); PR.periodes = PR.res.periodes; PR.sel = new Set(); $('#pfStep').textContent = ''; PR.syn = null; PR.en = null; prResults(); prSynLoad(); prEnLoad(); }
    catch (e) { $('#pfStep').textContent = ''; toast(e.message); }
  };
  $('#pfGo').onclick = go;
  ['#pfEn', '#pfInst'].forEach(id => $(id).addEventListener('change', () => { PR.f.en = $('#pfEn').value; PR.f.inst = $('#pfInst').value; try { localStorage.setItem('pr-f', JSON.stringify(PR.f)); } catch (_) { } if (PR.res) { PR.sel = new Set(); prResults(); } })); $$('#ptab .card input').forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') go(); }));
  if (PR.res) prResults();
}

function prResults() {
  const R = PR.res, all = R.rows || [], ids = new Set(PR.items.map(x => x.id));
  const EN = PR.en && PR.en.energies, fe = PR.f.en || '', fi = PR.f.inst || '', enF = !!(fe || fi);
  const rows = enF && EN ? all.filter(r => { const x = EN[r.id]; if (fe === 'inconnue') return !x || !x.n; if (!x || !x.n) return false; return (!fe || x.e === fe) && (!fi || x.inst === fi); }) : all;
  const enLbl = [fe && fe !== 'inconnue' ? (rows.length > 1 ? 'chauffées ' : 'chauffée ') + prEnName(fe, true) : fe === 'inconnue' ? 'sans DPE trouvé' : '', fi ? 'en chauffage ' + ({ collectif: 'collectif', individuel: 'individuel', mixte: 'mixte' }[fi]) : ''].filter(Boolean).join(', ');
  const nq = rows.filter(r => r.qpv).length, lots = rows.reduce((s, r) => s + r.lotsHab, 0);
  $('#prRes').innerHTML = `<div class="card" id="prSyn"></div><div class="card"><div class="row" style="align-items:center;gap:10px;flex-wrap:wrap"><h2 style="flex:1;margin:0">${enF && EN ? `${fnum(rows.length)} copropriété${rows.length > 1 ? 's' : ''} ${esc(enLbl)} <span class="small muted" style="font-weight:400">sur les ${fnum(all.length)} plus grandes de la recherche (${fnum(R.total)} au total)</span>` : `${fnum(R.total)} copropriété${R.total > 1 ? 's' : ''}${R.total > all.length ? ` (les ${fnum(all.length)} plus grandes affichées)` : ''}`}</h2>
      <span class="pill i">${fnum(nq)} en QPV</span><span class="pill">${fnum(lots)} logements</span>
      <button class="btn s" type="button" id="prCsv">Exporter (CSV)</button></div>
    ${!PR.en ? '<p class="small muted" style="margin:8px 0 0">Recherche de l\'énergie de chauffage dans les DPE de l\'ADEME…</p>' : PR.en.error ? `<p class="small" style="margin:8px 0 0">Énergie de chauffage indisponible : ${esc(PR.en.error)}</p>` : `<p class="small muted" style="margin:8px 0 0">Énergie de chauffage d'après les DPE de l'ADEME à la même adresse : trouvée pour ${fnum(all.filter(r => EN[r.id] && EN[r.id].n).length)} copropriétés sur ${fnum(all.length)}${PR.en.cps < PR.en.cpsTotal ? ` (${PR.en.cps} codes postaux analysés sur ${PR.en.cpsTotal} : précisez une ville ou des codes postaux pour tout couvrir)` : ''}.${PR.en.erreur ? ` <span style="color:var(--warn)">${esc(PR.en.erreur)}</span> <button class="btn s" type="button" id="prEnRetry" data-nogo="1">Relancer</button>` : ''}</p>`}
    <div id="prMap" style="height:340px;border-radius:8px;margin:10px 0"></div>
    <div class="row" style="gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px"><span class="small" id="prSelN">0 sélectionnée</span>
      <label class="small">Attribuer à <select id="prWho">${(PR.team || []).map(u => `<option value="${esc(u.id)}" ${u.id === (ME || {}).id ? 'selected' : ''}>${esc(u.nom)}</option>`).join('')}</select></label>
      <button class="btn p s" type="button" id="prAdd" disabled>Ajouter aux prospects</button></div>
    <div style="overflow-x:auto"><table class="tbl small"><thead><tr><th><input type="checkbox" id="prAll" style="width:auto" aria-label="Tout sélectionner"></th><th>Copropriété</th><th>Adresse</th><th class="r">Lots hab.</th><th>Construction</th><th>Syndic</th><th>Repères</th></tr></thead><tbody>
    ${rows.map((r, i) => `<tr><td><input type="checkbox" class="prS" value="${i}" style="width:auto" ${ids.has(r.id) ? 'disabled title="Déjà dans les prospects"' : ''}></td>
      <td><b>${esc(r.nom || 'Copropriété ' + r.id)}</b><div class="muted">${esc(r.id)}</div></td><td>${esc(r.adr)}<div class="muted">${esc(r.cp)} ${esc(r.ville)}</div></td>
      <td class="r num">${fnum(r.lotsHab)}<div class="muted">${fnum(r.lots)} lots</div></td><td>${esc(r.periode || '–')}</td>
      <td>${prSynCell(r, `data-synr="${i}"`)}</td>
      <td>${r.qpv ? `<span class="pill i" title="${esc(r.qpvNom)}">QPV</span> ` : ''}${r.pdp ? '<span class="pill w" title="Périmètre de développement prioritaire d\'un réseau de chaleur classé">Réseau chaleur</span> ' : ''}${r.aidee ? '<span class="pill">Aidée</span> ' : ''}${ids.has(r.id) ? '<span class="pill g">Prospect</span>' : ''}${prEnPill(EN && EN[r.id])}</td></tr>`).join('')}
    </tbody></table></div></div>
`;
  const upd = () => { const n = PR.sel.size; $('#prSelN').textContent = `${n} sélectionnée${n > 1 ? 's' : ''}`; $('#prAdd').disabled = !n; };
  $$('.prS').forEach(c => c.onchange = () => { c.checked ? PR.sel.add(+c.value) : PR.sel.delete(+c.value); upd(); });
  $('#prAll').onchange = e => { $$('.prS:not(:disabled)').forEach(c => { c.checked = e.target.checked; e.target.checked ? PR.sel.add(+c.value) : PR.sel.delete(+c.value); }); upd(); };
  $$('[data-synr]').forEach(b => b.onclick = () => prSynModal(rows[+b.dataset.synr]));
  PR.selSiren = siren => { $$('.prS:not(:disabled)').forEach(c => { if (String(rows[+c.value].syndSiret || '').startsWith(siren)) { c.checked = true; PR.sel.add(+c.value); } }); upd(); $('#prAdd').scrollIntoView({ block: 'center', behavior: 'smooth' }); };
  $('#prAdd').onclick = async () => {
    const who = $('#prWho').value, now = new Date().toISOString();
    const add = [...PR.sel].map(i => rows[i]).map(r => Object.assign({}, r, { statut: 'afaire', assigne: who, creeLe: now, creePar: (ME || {}).nom || '', notes: '', relance: '' }));
    try { PR.items = (await prApi('prospects-save', {}, { items: add })).items; toast(`${add.length} prospect${add.length > 1 ? 's' : ''} ajouté${add.length > 1 ? 's' : ''} pour ${prWho(who)}`); PR.sel = new Set(); prResults(); const t = $$('[data-pt=prospects]')[0]; if (t) t.textContent = `Prospects de l'équipe (${PR.items.length})`; }
    catch (e) { toast(e.message); }
  };
  $('#prCsv').onclick = () => prCsv('coproprietes.csv', [['Immatriculation', 'Copropriété', 'Adresse', 'CP', 'Ville', 'Lots habitation', 'Lots total', 'Construction', 'Syndic', 'Type syndic', 'SIRET syndic', 'Interlocuteur', 'Téléphone', 'Email', 'QPV', 'PDP réseau de chaleur', 'Énergie de chauffage', 'Installation', 'DPE trouvés']].concat(rows.map(r => { const c = prC(r) || {}, x = (EN && EN[r.id]) || {}; return [r.id, r.nom, r.adr, r.cp, r.ville, r.lotsHab, r.lots, r.periode, r.synd, r.syndType, r.syndSiret, c.interlocuteur, c.tel, c.email, r.qpvNom, r.pdp, x.e ? prEnName(x.e) : '', x.inst || '', x.n || 0]; })));
  // carte des résultats
  const m = $('#prMap'); if (m && window.L) {
    const map = L.map(m, { scrollWheelZoom: false }); L.tileLayer('https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2&STYLE=normal&TILEMATRIXSET=PM&FORMAT=image/png&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}', { maxZoom: 19, attribution: '© IGN' }).addTo(map);
    const g = L.featureGroup().addTo(map);
    rows.filter(r => r.lat && r.lon).forEach(r => L.circleMarker([r.lat, r.lon], { radius: Math.min(12, 3 + Math.sqrt(r.lotsHab) / 2), color: '#fff', weight: 1, fillColor: r.qpv ? '#7c3aed' : '#2563eb', fillOpacity: .85 }).bindTooltip(`${esc(r.nom || r.adr)} : ${r.lotsHab} logements${r.qpv ? ', QPV' : ''}<br>${esc(r.synd || '')}`).addTo(g));
    if (g.getLayers().length) map.fitBounds(g.getBounds().pad(0.05)); else map.setView([46.6, 2.4], 6);
  }
  upd();
  const er = $('#prEnRetry'); if (er) er.onclick = () => { PR.en = null; prResults(); prEnLoad(); };
  prSynRender();
}

// ---------- Classement des syndics (en haut des résultats) ----------
const PR_SYN_SORT = [['rech', 'Copropriétés dans votre recherche'], ['dep', 'Copropriétés dans le département'], ['france', 'Copropriétés en France'], ['lots', 'Logements dans votre recherche'], ['qpv', 'Copropriétés en QPV dans votre recherche']];
PR.synSort = PR.synSort || { by: 'rech', desc: true, hors: true, n: 12 };
async function prSynLoad() {
  PR.syn = { loading: true }; prSynRender();
  try { PR.syn = await prApi('syndics', Object.fromEntries(Object.entries(PR.f).filter(([, v]) => v))); }
  catch (e) { PR.syn = { error: e.message }; }
  prSynRender();
}
function prSynRender() {
  const el = $('#prSyn'); if (!el) return;
  const Y = PR.syn, o = PR.synSort;
  const head = `<div class="row" style="align-items:flex-end;gap:10px;flex-wrap:wrap"><div style="flex:1;min-width:260px"><h2 style="margin:0">Syndics de la zone</h2>
    <p class="sub" style="margin:4px 0 0">Les gestionnaires qui ont le plus de copropriétés : un seul rendez-vous peut ouvrir plusieurs immeubles. Comptés dans votre recherche, dans tout le département${Y && Y.deps && Y.deps.length > 1 ? 's ' + esc(Y.deps.join(', ')) : Y && Y.deps ? ' ' + esc(Y.deps[0]) : ''} et en France.</p></div>
    <label class="f" style="margin:0">Trier par<select id="psBy">${PR_SYN_SORT.map(([k, l]) => `<option value="${k}" ${o.by === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <label class="f" style="margin:0">Ordre<select id="psOrd"><option value="1" ${o.desc ? 'selected' : ''}>Du plus grand au plus petit</option><option value="0" ${!o.desc ? 'selected' : ''}>Du plus petit au plus grand</option></select></label>
    <label class="small" style="display:flex;gap:6px;align-items:center;padding-bottom:10px"><input type="checkbox" id="psHors" style="width:auto" ${o.hors ? 'checked' : ''}> Inclure les syndics absents de votre recherche</label></div>`;
  if (!Y) return prSynLoad();
  if (Y.loading) { el.innerHTML = head + '<p class="small muted" style="margin-top:12px">Classement des syndics en cours (recherche, département, France)…</p>'; return prSynBind(); }
  if (Y.error) { el.innerHTML = head + `<div class="alert warn small" style="margin-top:12px">Classement indisponible : ${esc(Y.error)} <button class="btn s" type="button" id="psRetry" data-nogo="1">Réessayer</button></div>`; prSynBind(); const r = $('#psRetry'); if (r) r.onclick = prSynLoad; return; }
  const val = c => o.by === 'dep' ? c.dep.n : o.by === 'france' ? (c.france ?? -1) : o.by === 'lots' ? c.rech.lots : o.by === 'qpv' ? c.rech.qpv : c.rech.n;
  let list = (Y.syndics || []).filter(c => o.hors || c.rech.n);
  if (o.by === 'france') list = list.filter(c => c.france != null);
  list.sort((x, y) => (o.desc ? val(y) - val(x) : val(x) - val(y)) || (y.dep.n - x.dep.n));
  const shown = list.slice(0, o.n);
  const stat = (n, l, strong) => `<div style="flex:1;min-width:84px"><div class="num" style="font-size:${strong ? '26px' : '20px'};font-weight:700;line-height:1.1">${n == null ? '–' : fnum(n)}</div><div class="small muted">${l}</div></div>`;
  el.innerHTML = head + `<p class="small muted" style="margin:10px 0">${fnum(list.length)} syndic${list.length > 1 ? 's' : ''}${Y.anonymes && Y.anonymes.recherche ? `, plus ${fnum(Y.anonymes.recherche)} copropriété${Y.anonymes.recherche > 1 ? 's' : ''} de votre recherche au syndic non publié (bénévole)` : ''}.${o.by === 'france' ? ' Total en France calculé pour les 25 syndics les plus présents.' : ''}</p>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr));gap:12px">
    ${shown.map(c => { const ag = c.agences[0] || {}; const sr = { synd: c.nom, syndSiret: ag.siret || '', syndVille: c.ville, syndType: 'professionnel' }; const k = prC(sr); const hors = !c.rech.n;
      return `<div style="border:1px solid var(--line,#e2e8f0);border-radius:10px;padding:14px;display:flex;flex-direction:column;gap:10px;${hors ? 'background:var(--bg2,#f8fafc)' : ''}">
        <div><button type="button" data-psc="${esc(c.siren)}" style="all:unset;cursor:pointer;font-weight:700;font-size:16px" title="Ouvrir la fiche du syndic">${esc(c.nom)}</button>
          <div class="small muted">${esc(c.ville || '')}${c.agences.length > 1 ? `, ${c.agences.length} agences dans la zone` : ''}, SIREN <a target="_blank" rel="noopener" href="https://annuaire-entreprises.data.gouv.fr/entreprise/${esc(c.siren)}">${esc(c.siren)}</a></div>
          ${hors ? '<span class="pill w" style="margin-top:6px;display:inline-block">Hors de votre recherche</span>' : ''}</div>
        <div class="row" style="gap:8px;flex-wrap:nowrap;align-items:flex-start">${stat(c.rech.n, 'dans votre recherche' + (c.rech.qpv ? `, dont ${fnum(c.rech.qpv)} en QPV` : ''), o.by === 'rech' || o.by === 'qpv' || o.by === 'lots')}${stat(c.dep.n, 'dans le département', o.by === 'dep')}${stat(c.france, 'en France', o.by === 'france')}</div>
        <div class="small muted">${fnum(c.rech.lots)} logements dans votre recherche, ${fnum(c.dep.lots)} dans le département</div>
        ${k && (k.tel || k.email || k.interlocuteur) ? `<div class="small">${k.interlocuteur ? esc(k.interlocuteur) + (k.fonction ? ' (' + esc(k.fonction) + ')' : '') + '<br>' : ''}${k.tel ? `<a href="tel:${esc(k.tel.replace(/\s/g, ''))}">${esc(k.tel)}</a> ` : ''}${k.email ? `<a href="mailto:${esc(k.email)}">${esc(k.email)}</a>` : ''}</div>` : ''}
        <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:auto"><button class="btn s" type="button" data-psc="${esc(c.siren)}">${k ? 'Fiche et coordonnées' : 'Fiche, copropriétés et coordonnées'}</button>${c.rech.n ? `<button class="btn s" type="button" data-pss="${esc(c.siren)}">Sélectionner ses copropriétés</button>` : ''}</div></div>`; }).join('')}
    </div>${list.length > o.n ? `<div style="text-align:center;margin-top:12px"><button class="btn s" type="button" id="psMore">Afficher ${Math.min(12, list.length - o.n)} syndics de plus (${fnum(list.length - o.n)} restants)</button></div>` : ''}`;
  prSynBind();
  $$('[data-psc]').forEach(b => b.onclick = () => { const c = Y.syndics.find(x => x.siren === b.dataset.psc); const ag = c.agences.find(a => a.rech) || c.agences[0] || {}; const row = ((PR.res || {}).rows || []).find(r => String(r.syndSiret || '').startsWith(c.siren)) || {}; prSynModal(Object.assign({}, row, { synd: c.nom, syndSiret: ag.siret || '', syndVille: ag.ville || c.ville, syndType: 'professionnel' })); });
  $$('[data-pss]').forEach(b => b.onclick = () => PR.selSiren && PR.selSiren(b.dataset.pss));
  const m = $('#psMore'); if (m) m.onclick = () => { o.n += 12; prSynRender(); };
}
// ---------- Parc d'un syndic : liste des copropriétés gérées + carte ----------
async function prParc(siren, nom, deps, scope) {
  const el = $('#synParc'); if (!el) return;
  scope = scope || (deps ? 'dep' : 'fr');
  const scopes = `<div class="row" style="gap:6px;flex-wrap:wrap;align-items:center"><h3 style="margin:0;flex:1">Copropriétés gérées</h3>
    ${deps ? `<button class="btn s ${scope === 'dep' ? 'p' : ''}" type="button" data-pscope="dep">Département${deps.includes(',') ? 's' : ''} ${esc(deps)}</button>` : ''}
    <button class="btn s ${scope === 'fr' ? 'p' : ''}" type="button" data-pscope="fr">Toute la France</button></div>`;
  el.innerHTML = scopes + '<p class="small muted">Chargement de la liste…</p>';
  const bind = () => $$('[data-pscope]').forEach(b => b.onclick = () => prParc(siren, nom, deps, b.dataset.pscope));
  bind();
  let P; try { P = await prApi('parc', { siren, dep: scope === 'dep' ? deps : '' }); } catch (e) { el.innerHTML = scopes + `<div class="alert warn small">${esc(e.message)}</div>`; bind(); return; }
  if (!$('#synParc')) return;
  const rows = P.rows || [], ids = new Set((PR.items || []).map(x => x.id)), sel = new Set();
  const lots = rows.reduce((t, r) => t + r.lotsHab, 0), nq = rows.filter(r => r.qpv).length, np = rows.filter(r => r.pdp).length;
  el.innerHTML = scopes + `<div class="row" style="gap:6px;flex-wrap:wrap;margin:8px 0"><span class="pill">${fnum(P.total)} copropriété${P.total > 1 ? 's' : ''}</span><span class="pill">${fnum(lots)} logements</span><span class="pill i">${fnum(nq)} en QPV</span>${np ? `<span class="pill w">${fnum(np)} en périmètre de réseau de chaleur</span>` : ''}${P.total > rows.length ? `<span class="small muted">les ${fnum(rows.length)} plus grandes affichées</span>` : ''}</div>
    <div id="parcMap" style="height:320px;border-radius:8px;margin-bottom:10px"></div>
    <div class="row" style="gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:6px"><span class="small" id="parcN">0 sélectionnée</span>
      <label class="small">Attribuer à <select id="parcWho">${(PR.team || []).map(u => `<option value="${esc(u.id)}" ${u.id === (ME || {}).id ? 'selected' : ''}>${esc(u.nom)}</option>`).join('')}</select></label>
      <button class="btn p s" type="button" id="parcAdd" disabled>Ajouter aux prospects</button><button class="btn s" type="button" id="parcCsv">Exporter (CSV)</button></div>
    <div style="max-height:360px;overflow:auto;border:1px solid var(--line,#e2e8f0);border-radius:8px"><table class="tbl small" style="margin:0"><thead style="position:sticky;top:0;background:var(--card,#fff)"><tr><th><input type="checkbox" id="parcAll" style="width:auto" aria-label="Tout sélectionner"></th><th>Copropriété</th><th>Adresse</th><th class="r">Logements</th><th>Construction</th><th>Repères</th></tr></thead><tbody>
    ${rows.map((r, i) => `<tr data-pi="${i}" style="cursor:pointer"><td><input type="checkbox" class="parcS" value="${i}" style="width:auto" ${ids.has(r.id) ? 'disabled title="Déjà dans les prospects"' : ''}></td><td><b>${esc(r.nom || 'Copropriété ' + r.id)}</b><div class="muted">${esc(r.id)}</div></td><td>${esc(r.adr)}<div class="muted">${esc(r.cp)} ${esc(r.ville)}</div></td><td class="r num">${fnum(r.lotsHab)}<div class="muted">${fnum(r.lots)} lots</div></td><td>${esc(r.periode || '–')}</td><td>${r.qpv ? `<span class="pill i" title="${esc(r.qpvNom)}">QPV</span> ` : ''}${r.pdp ? '<span class="pill w">Réseau chaleur</span> ' : ''}${ids.has(r.id) ? '<span class="pill g">Prospect</span>' : ''}</td></tr>`).join('') || '<tr><td colspan="6" class="muted">Aucune copropriété trouvée.</td></tr>'}
    </tbody></table></div>`;
  bind();
  const upd = () => { $('#parcN').textContent = `${sel.size} sélectionnée${sel.size > 1 ? 's' : ''}`; $('#parcAdd').disabled = !sel.size; };
  $$('.parcS').forEach(c => { c.onclick = e => e.stopPropagation(); c.onchange = () => { c.checked ? sel.add(+c.value) : sel.delete(+c.value); upd(); }; });
  $('#parcAll').onchange = e => { $$('.parcS:not(:disabled)').forEach(c => { c.checked = e.target.checked; e.target.checked ? sel.add(+c.value) : sel.delete(+c.value); }); upd(); };
  $('#parcCsv').onclick = () => prCsv(`copros-${siren}.csv`, [['Immatriculation', 'Copropriété', 'Adresse', 'CP', 'Ville', 'Lots habitation', 'Lots total', 'Construction', 'Syndic', 'SIRET agence', 'QPV', 'PDP réseau de chaleur']].concat(rows.map(r => [r.id, r.nom, r.adr, r.cp, r.ville, r.lotsHab, r.lots, r.periode, r.synd, r.syndSiret, r.qpvNom, r.pdp])));
  $('#parcAdd').onclick = async () => {
    const who = $('#parcWho').value, now = new Date().toISOString();
    const add = [...sel].map(i => Object.assign({}, rows[i], { statut: 'afaire', assigne: who, creeLe: now, creePar: (ME || {}).nom || '', notes: '', relance: '' }));
    try { PR.items = (await prApi('prospects-save', {}, { items: add })).items; toast(`${add.length} prospect${add.length > 1 ? 's' : ''} ajouté${add.length > 1 ? 's' : ''} pour ${prWho(who)}`); prParc(siren, nom, deps, scope); const t = $$('[data-pt=prospects]')[0]; if (t) t.textContent = `Prospects de l'équipe (${PR.items.length})`; }
    catch (e) { toast(e.message); }
  };
  const m = $('#parcMap'); if (m && window.L) {
    const map = L.map(m, { scrollWheelZoom: false }); L.tileLayer('https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2&STYLE=normal&TILEMATRIXSET=PM&FORMAT=image/png&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}', { maxZoom: 19, attribution: '© IGN' }).addTo(map);
    const g = L.featureGroup().addTo(map), mk = {};
    rows.forEach((r, i) => { if (!(r.lat && r.lon)) return; mk[i] = L.circleMarker([r.lat, r.lon], { radius: Math.min(12, 3 + Math.sqrt(r.lotsHab) / 2), color: '#fff', weight: 1, fillColor: r.qpv ? '#7c3aed' : '#2563eb', fillOpacity: .85 }).bindTooltip(`${esc(r.nom || r.adr)}<br>${esc(r.adr)}, ${esc(r.cp)} ${esc(r.ville)}<br>${r.lotsHab} logements${r.qpv ? ', QPV' : ''}`).addTo(g); mk[i].on('click', () => { const tr = el.querySelector(`tr[data-pi="${i}"]`); if (tr) { tr.scrollIntoView({ block: 'center', behavior: 'smooth' }); tr.style.background = 'var(--info-soft,#e0f2fe)'; setTimeout(() => { tr.style.background = ''; }, 1500); } }); });
    if (g.getLayers().length) map.fitBounds(g.getBounds().pad(0.05)); else map.setView([46.6, 2.4], 6);
    const lg = L.control({ position: 'bottomleft' }); lg.onAdd = () => { const d = L.DomUtil.create('div'); d.style.cssText = 'background:#fff;padding:4px 8px;border-radius:6px;font-size:12px'; d.innerHTML = '<span style="color:#7c3aed">●</span> en QPV <span style="color:#2563eb;margin-left:8px">●</span> hors QPV, taille selon le nombre de logements'; return d; }; lg.addTo(map);
    $$('#synParc tr[data-pi]').forEach(tr => tr.onclick = () => { const i = +tr.dataset.pi, k = mk[i]; if (k) { map.setView(k.getLatLng(), 17); k.openTooltip(); m.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } });
  }
  upd();
}
function prSynBind() {
  const o = PR.synSort, by = $('#psBy'), ord = $('#psOrd'), h = $('#psHors');
  if (by) by.onchange = () => { o.by = by.value; o.n = 12; prSynRender(); };
  if (ord) ord.onchange = () => { o.desc = ord.value === '1'; o.n = 12; prSynRender(); };
  if (h) h.onchange = () => { o.hors = h.checked; o.n = 12; prSynRender(); };
}

// ---------- Prospects de l'équipe ----------
function prProspects() {
  const f = PR.pf, me = (ME || {}).id;
  const list = PR.items.filter(x => (!f.who || (f.who === 'moi' ? x.assigne === me : x.assigne === f.who)) && (!f.st || x.statut === f.st) && (!f.qpv || !!x.qpv) && (!f.q || prNorm(x.nom + ' ' + x.adr + ' ' + x.ville + ' ' + x.synd).includes(prNorm(f.q))))
    .sort((a, b) => String(a.relance || '9999').localeCompare(String(b.relance || '9999')) || b.lotsHab - a.lotsHab);
  const cnt = k => PR.items.filter(x => x.statut === k && (!f.who || (f.who === 'moi' ? x.assigne === me : x.assigne === f.who))).length;
  const tdy = new Date().toISOString().slice(0, 10);
  $('#ptab').innerHTML = `<div class="card"><div class="row" style="gap:8px;flex-wrap:wrap;align-items:flex-end">
      <label class="f">Commercial<select id="ppWho"><option value="">Toute l'équipe</option><option value="moi" ${f.who === 'moi' ? 'selected' : ''}>Mes prospects</option>${(PR.team || []).map(u => `<option value="${esc(u.id)}" ${f.who === u.id ? 'selected' : ''}>${esc(u.nom)}</option>`).join('')}</select></label>
      <label class="f">Statut<select id="ppSt"><option value="">Tous</option>${PR_STATUTS.map(s => `<option value="${s[0]}" ${f.st === s[0] ? 'selected' : ''}>${s[1]} (${cnt(s[0])})</option>`).join('')}</select></label>
      <label class="f">Recherche<input id="ppQ" value="${esc(f.q || '')}" placeholder="nom, rue, ville, syndic"></label>
      <label class="small" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="ppQpv" style="width:auto" ${f.qpv ? 'checked' : ''}> En QPV</label>
      <span style="flex:1"></span><button class="btn s" type="button" id="ppCsv">Exporter (CSV)</button></div>
    <div class="row" style="gap:6px;margin-top:10px;flex-wrap:wrap">${PR_STATUTS.map(s => `<span class="pill ${s[2]}">${s[1]} : ${cnt(s[0])}</span>`).join('')}</div></div>
    <div class="card"><h2>${list.length} prospect${list.length > 1 ? 's' : ''}</h2>${list.length ? `<div style="overflow-x:auto"><table class="tbl small"><thead><tr><th>Copropriété</th><th class="r">Logements</th><th>Syndic</th><th>Commercial</th><th>Statut</th><th>Relance</th><th>Notes</th><th></th></tr></thead><tbody>
    ${list.map(x => `<tr data-pid="${esc(x.id)}"><td><b>${esc(x.nom || x.id)}</b>${x.qpv ? ' <span class="pill i">QPV</span>' : ''}${x.pdp ? ' <span class="pill w">Réseau chaleur</span>' : ''}<div class="muted">${esc(x.adr)}, ${esc(x.cp)} ${esc(x.ville)}</div></td>
      <td class="r num">${fnum(x.lotsHab)}</td><td>${prSynCell(x, `data-synp="${esc(x.id)}"`)}</td>
      <td><select data-pk="assigne">${(PR.team || []).map(u => `<option value="${esc(u.id)}" ${x.assigne === u.id ? 'selected' : ''}>${esc(u.nom)}</option>`).join('')}</select></td>
      <td><select data-pk="statut">${PR_STATUTS.map(s => `<option value="${s[0]}" ${x.statut === s[0] ? 'selected' : ''}>${s[1]}</option>`).join('')}</select></td>
      <td><input type="date" data-pk="relance" value="${esc(x.relance || '')}" style="${x.relance && x.relance <= tdy && !/gagne|perdu/.test(x.statut) ? 'border-color:#dc2626' : ''}"></td>
      <td><textarea data-pk="notes" rows="2" style="min-width:180px">${esc(x.notes || '')}</textarea><div class="muted">${x.maj ? 'modifié le ' + new Date(x.maj).toLocaleDateString('fr-FR') + (x.majPar ? ' par ' + esc(x.majPar) : '') : ''}</div></td>
      <td class="r" style="white-space:nowrap">${x.dossier ? `<a class="btn s" href="#/d/${esc(x.dossier)}/sites">Fiche client</a>` : '<button class="btn p s" type="button" data-pclient="1">Créer la fiche client</button>'} <button class="btn s d" type="button" data-pdel="1" title="Retirer des prospects">Retirer</button></td></tr>`).join('')}
    </tbody></table></div>` : '<div class="alert info small">Aucun prospect avec ces filtres. Ajoutez-en depuis « Rechercher des copropriétés ».</div>'}</div>`;
  const setF = () => { Object.assign(PR.pf, { who: $('#ppWho').value, st: $('#ppSt').value, q: $('#ppQ').value.trim(), qpv: $('#ppQpv').checked }); try { localStorage.setItem('pr-pf', JSON.stringify(PR.pf)); } catch (_) { } prProspects(); };
  ['#ppWho', '#ppSt', '#ppQpv'].forEach(s => $(s).onchange = setF); $('#ppQ').onchange = setF;
  const save = async x => { try { PR.items = (await prApi('prospects-save', {}, { items: [x] })).items; } catch (e) { toast(e.message); } };
  $$('[data-pk]').forEach(el => el.onchange = () => { const id = el.closest('tr').dataset.pid, x = PR.items.find(p => p.id === id); if (!x) return; x[el.dataset.pk] = el.value; save(x).then(() => { if (el.dataset.pk !== 'notes') prProspects(); }); });
  $$('[data-pdel]').forEach(b => b.onclick = async () => { const id = b.closest('tr').dataset.pid; if (!confirm('Retirer ce prospect du fichier ?')) return; try { PR.items = (await prApi('prospects-save', {}, { items: [{ id, _del: 1 }] })).items; prProspects(); } catch (e) { toast(e.message); } });
  $$('[data-synp]').forEach(b => b.onclick = () => prSynModal(PR.items.find(p => p.id === b.dataset.synp)));
  $$('[data-pclient]').forEach(b => b.onclick = () => prToClient(PR.items.find(p => p.id === b.closest('tr').dataset.pid)));
  $('#ppCsv').onclick = () => prCsv('prospects.csv', [['Copropriété', 'Adresse', 'CP', 'Ville', 'Logements', 'Syndic', 'Type syndic', 'SIRET syndic', 'Interlocuteur', 'Téléphone', 'Email', 'QPV', 'Commercial', 'Statut', 'Relance', 'Notes']].concat(list.map(x => { const c = prC(x) || {}; return [x.nom, x.adr, x.cp, x.ville, x.lotsHab, x.synd, x.syndType, x.syndSiret, c.interlocuteur, c.tel, c.email, x.qpvNom || '', prWho(x.assigne), prStat(x.statut)[1], x.relance, x.notes]; })));
}

// prospect gagné ou à suivre : fiche client (syndicat de copropriété) + site à l'adresse de la copropriété
async function prToClient(x) {
  if (!x || !confirm(`Créer la fiche client « ${x.nom || 'Copropriété ' + x.id} » avec son site au ${x.adr}, ${x.cp} ${x.ville} ?`)) return;
  try {
    const list = (await api('list')).dossiers || [], y = new Date().getFullYear(), pre = (S.entreprise.prefixe || 'DST') + '-' + y + '-';
    const nums = list.map(d => parseInt(String(d.ref || '').replace(pre, ''), 10)).filter(v => !isNaN(v)); let next = (nums.length ? Math.max(...nums) : 1000) + 1;
    const nom = x.nom ? (/^(sdc|syndicat)/i.test(x.nom) ? x.nom : 'SDC ' + x.nom) : 'Syndicat des copropriétaires ' + x.adr;
    const client = { raison: nom, siege: `${x.adr}, ${x.cp} ${x.ville}`, typeBenef: /b[ée]n[ée]vole/i.test(x.syndType) ? 'Syndic de copropriété bénévole' : 'Syndic de copropriété professionnel', qualite: 'Mandataire ou gestionnaire', syndic: x.synd || '', syndicSiret: x.syndSiret || '', immatRnic: x.id, contactNom: x.synd || '' };
    const base = { client, contact: {}, signataire: {}, apporteur: '', cells: [], materiel: {}, kwhManuel: '', fin: { costs: [], secs: [] }, suivi: { steps: { qualif: { date: today() } }, prevals: [], cofrac: [] }, docs: {}, decl: { ndd: {}, devis: {} }, delegataire: '', be: '', prospect: x.id };
    const main = Object.assign({ id: rid(16), ref: pre + (next++), createdAt: new Date().toISOString(), fiche: '', secteur: '', travaux: {} }, JSON.parse(JSON.stringify(base)));
    const tr = { adresse: `${x.adr} ${x.cp} ${x.ville}`.trim(), cp: x.cp, ville: x.ville, insee: x.insee, dep: String(x.cp || '').slice(0, 2), lat: x.lat, lon: x.lon, zone: CEE.zoneOf(String(x.cp || '').slice(0, 2)) || '' };
    tr.geoFor = typeof siteAdr === 'function' ? siteAdr(tr) : tr.adresse;
    const site = Object.assign({ id: rid(16), ref: pre + (next++), createdAt: new Date().toISOString(), groupe: main.id, batiment: x.nom || 'Copropriété', typeOp: 'residentiel', typologie: 'Immeuble collectif en copropriété', fiche: '', secteur: '', travaux: tr, rnic: { lots: x.lots, lotsHab: x.lotsHab, periode: x.periode, cad: x.cad } }, JSON.parse(JSON.stringify(base)));
    await api('save', { body: main }); await api('save', { body: site });
    x.dossier = main.id; if (x.statut === 'afaire') x.statut = 'contacte'; PR.items = (await prApi('prospects-save', {}, { items: [x] })).items;
    toast('Fiche client et site créés'); location.hash = `#/d/${main.id}/sites`;
  } catch (e) { toast(e.message); }
}

// ---------- Sites déjà au CRM qui sont en QPV ----------
async function prDossiersQpv() {
  const L = (typeof LIST !== 'undefined' && LIST.length ? LIST : ((await api('list')).dossiers || []));
  const q = L.filter(d => d.travaux && d.travaux.qpv && d.travaux.qpv.dans);
  const no = L.filter(d => d.travaux && d.travaux.lat && !d.travaux.qpv).length;
  $('#ptab').innerHTML = `<div class="card"><h2>${q.length} site${q.length > 1 ? 's' : ''} en QPV dans le CRM</h2>
    ${no ? `<p class="small muted">${no} site(s) avec une adresse n'ont pas encore été vérifiés : ouvrez leur onglet Site & travaux pour lancer la vérification.</p>` : ''}
    ${q.length ? `<div style="overflow-x:auto"><table class="tbl small"><thead><tr><th>Client</th><th>Site</th><th>Adresse</th><th>QPV</th><th>Fiche</th><th></th></tr></thead><tbody>
    ${q.map(d => `<tr><td><b>${esc((d.client || {}).raison || '')}</b></td><td>${esc(d.batiment || d.ref)}</td><td>${esc(d.travaux.adresse || '')}</td><td>${esc(d.travaux.qpv.nom || '')}</td><td>${esc(d.fiche || '–')}</td><td class="r"><a class="btn s" href="#/d/${d.id}/client">Ouvrir</a></td></tr>`).join('')}
    </tbody></table></div>` : '<div class="alert info small">Aucun site en QPV pour l\'instant.</div>'}</div>`;
}

// ---------- Route et lien dans la barre du haut ----------
const _homePr = renderHome;
renderHome = async function () { if (location.hash.replace(/^#\/?/, '').split('/')[0] === 'prospection') { await whoami(); if ((ME || {}).role === 'apporteur') return _homePr(); return renderProspection(); } return _homePr.apply(this, arguments); };
(function () {
  const add = () => { const top = $('#top'); if (!top || top.querySelector('[data-nav=prospection]') || ((typeof ME !== 'undefined' && ME) || {}).role === 'apporteur') return; const ref = top.querySelector('[data-nav=reglementation]') || top.querySelector('[data-nav=settings]'); if (!ref) return; const a = document.createElement('a'); a.href = '#/prospection'; a.dataset.nav = 'prospection'; a.textContent = 'Prospection'; ref.insertAdjacentElement('beforebegin', a); };
  add(); if (typeof navRoles === 'function') { const _nr = navRoles; navRoles = function () { _nr.apply(this, arguments); add(); const a = $('#top [data-nav=prospection]'); if (a) a.classList.toggle('on', location.hash.startsWith('#/prospection')); }; }
  window.addEventListener('hashchange', () => { const a = $('#top [data-nav=prospection]'); if (a) a.classList.toggle('on', location.hash.startsWith('#/prospection')); });
})();
document.head.insertAdjacentHTML('beforeend', '<style>#ptab select[data-pk]{min-width:140px}#ptab input[data-pk=relance]{min-width:140px}</style>');
