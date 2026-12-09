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
  if (!PR.team) { try { PR.team = (await api('team')).users || []; } catch (_) { PR.team = [{ id: (ME || {}).id || 'owner', nom: (ME || {}).nom || 'Moi' }]; } }
}
const prNorm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const prStat = k => PR_STATUTS.find(s => s[0] === k) || PR_STATUTS[0];
const prWho = id => ((PR.team || []).find(u => u.id === id) || {}).nom || '–';
const prCsv = (name, rows) => { const b = new Blob(['﻿' + rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); };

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
    </div>
    <label class="small" style="display:flex;gap:6px;align-items:center;margin-top:6px"><input type="checkbox" id="pfPdp" style="width:auto" ${f.pdp ? 'checked' : ''}> Seulement dans le périmètre de développement prioritaire d'un réseau de chaleur classé</label>
    <div class="row" style="margin-top:10px;gap:8px"><button class="btn p" type="button" id="pfGo">Rechercher</button>${(ME || {}).role === 'admin' ? '<button class="btn s" type="button" id="pfBuild" title="Télécharge la dernière version du registre (environ 2 minutes, une fois par trimestre)">Charger ou mettre à jour le registre</button>' : ''}<span class="small muted" id="pfStep"></span></div></div>
    <div id="prRes"></div>`;
  prApi('info').then(i => { const el = $('#prInfo'); if (el && i.at) el.insertAdjacentHTML('beforeend', ` <b>Version chargée : ${esc(i.source || '')}, ${fnum(i.total)} copropriétés (chargée le ${new Date(i.at).toLocaleDateString('fr-FR')}).</b>`); else if (el) el.insertAdjacentHTML('beforeend', ' <b>Le registre n\'est pas encore chargé.</b>'); }).catch(() => { });
  const go = async () => {
    Object.assign(PR.f, { dep: $('#pfDep').value.trim(), ville: $('#pfVille').value.trim(), cp: $('#pfCp').value.trim(), qpv: $('#pfQpv').value, lotsMin: $('#pfMin').value.trim(), lotsMax: $('#pfMax').value.trim(), syndType: $('#pfSt').value, synd: $('#pfSynd').value.trim(), periode: $('#pfPer').value, q: $('#pfQ').value.trim(), pdp: $('#pfPdp').checked ? '1' : '' });
    try { localStorage.setItem('pr-f', JSON.stringify(PR.f)); } catch (_) { }
    if (!PR.f.dep) return toast('Indiquez au moins un département');
    $('#pfStep').textContent = 'Recherche…';
    try { PR.res = await prApi('search', Object.fromEntries(Object.entries(PR.f).filter(([, v]) => v))); PR.periodes = PR.res.periodes; PR.sel = new Set(); $('#pfStep').textContent = ''; prResults(); }
    catch (e) { $('#pfStep').textContent = ''; toast(e.message); }
  };
  $('#pfGo').onclick = go; $$('#ptab .card input').forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') go(); }));
  const b = $('#pfBuild'); if (b) b.onclick = async () => {
    if (!confirm('Télécharger la dernière version du registre des copropriétés (environ 450 Mo, 1 à 3 minutes) ?')) return;
    b.disabled = true; $('#pfStep').textContent = 'Chargement du registre, ne fermez pas la page…';
    try { const r = await prApi('build'); toast(`Registre chargé : ${fnum(r.total)} copropriétés`); renderProspection(); } catch (e) { toast(e.message); b.disabled = false; $('#pfStep').textContent = ''; }
  };
  if (PR.res) prResults();
}

function prResults() {
  const R = PR.res, rows = R.rows || [], ids = new Set(PR.items.map(x => x.id));
  const nq = rows.filter(r => r.qpv).length, lots = rows.reduce((s, r) => s + r.lotsHab, 0);
  $('#prRes').innerHTML = `<div class="card"><div class="row" style="align-items:center;gap:10px;flex-wrap:wrap"><h2 style="flex:1;margin:0">${fnum(R.total)} copropriété${R.total > 1 ? 's' : ''}${R.total > rows.length ? ` (les ${fnum(rows.length)} plus grandes affichées)` : ''}</h2>
      <span class="pill i">${fnum(nq)} en QPV</span><span class="pill">${fnum(lots)} logements</span>
      <button class="btn s" type="button" id="prCsv">Exporter (CSV)</button></div>
    <div id="prMap" style="height:340px;border-radius:8px;margin:10px 0"></div>
    <div class="row" style="gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px"><span class="small" id="prSelN">0 sélectionnée</span>
      <label class="small">Attribuer à <select id="prWho">${(PR.team || []).map(u => `<option value="${esc(u.id)}" ${u.id === (ME || {}).id ? 'selected' : ''}>${esc(u.nom)}</option>`).join('')}</select></label>
      <button class="btn p s" type="button" id="prAdd" disabled>Ajouter aux prospects</button></div>
    <div style="overflow-x:auto"><table class="tbl small"><thead><tr><th><input type="checkbox" id="prAll" style="width:auto" aria-label="Tout sélectionner"></th><th>Copropriété</th><th>Adresse</th><th class="r">Lots hab.</th><th>Construction</th><th>Syndic</th><th>Repères</th></tr></thead><tbody>
    ${rows.map((r, i) => `<tr><td><input type="checkbox" class="prS" value="${i}" style="width:auto" ${ids.has(r.id) ? 'disabled title="Déjà dans les prospects"' : ''}></td>
      <td><b>${esc(r.nom || 'Copropriété ' + r.id)}</b><div class="muted">${esc(r.id)}</div></td><td>${esc(r.adr)}<div class="muted">${esc(r.cp)} ${esc(r.ville)}</div></td>
      <td class="r num">${fnum(r.lotsHab)}<div class="muted">${fnum(r.lots)} lots</div></td><td>${esc(r.periode || '–')}</td>
      <td>${esc(r.synd || '–')}<div class="muted">${esc(r.syndType || '')}${r.syndVille ? ', ' + esc(r.syndVille) : ''}</div></td>
      <td>${r.qpv ? `<span class="pill i" title="${esc(r.qpvNom)}">QPV</span> ` : ''}${r.pdp ? '<span class="pill w" title="Périmètre de développement prioritaire d\'un réseau de chaleur classé">Réseau chaleur</span> ' : ''}${r.aidee ? '<span class="pill">Aidée</span> ' : ''}${ids.has(r.id) ? '<span class="pill g">Prospect</span>' : ''}</td></tr>`).join('')}
    </tbody></table></div></div>
    ${(R.syndics || []).length ? `<div class="card"><h2>Syndics de cette recherche</h2><p class="sub">Les gestionnaires qui ont le plus de copropriétés dans la zone : un seul rendez-vous peut ouvrir plusieurs immeubles.</p>
      <div style="overflow-x:auto"><table class="tbl small"><thead><tr><th>Syndic</th><th>SIRET</th><th class="r">Copropriétés</th><th class="r">dont en QPV</th><th class="r">Logements</th><th></th></tr></thead><tbody>
      ${R.syndics.map((s, i) => `<tr><td><b>${esc(s.synd)}</b><div class="muted">${esc(s.ville || '')}</div></td><td>${s.siret ? `<a target="_blank" rel="noopener" href="https://annuaire-entreprises.data.gouv.fr/etablissement/${esc(s.siret)}">${esc(s.siret)}</a>` : '–'}</td><td class="r num">${s.n}</td><td class="r num">${s.qpv}</td><td class="r num">${fnum(s.lots)}</td><td class="r"><button class="btn s" type="button" data-psy="${i}">Sélectionner ses copropriétés</button></td></tr>`).join('')}
      </tbody></table></div></div>` : ''}`;
  const upd = () => { const n = PR.sel.size; $('#prSelN').textContent = `${n} sélectionnée${n > 1 ? 's' : ''}`; $('#prAdd').disabled = !n; };
  $$('.prS').forEach(c => c.onchange = () => { c.checked ? PR.sel.add(+c.value) : PR.sel.delete(+c.value); upd(); });
  $('#prAll').onchange = e => { $$('.prS:not(:disabled)').forEach(c => { c.checked = e.target.checked; e.target.checked ? PR.sel.add(+c.value) : PR.sel.delete(+c.value); }); upd(); };
  $$('[data-psy]').forEach(b => b.onclick = () => { const s = R.syndics[+b.dataset.psy]; $$('.prS:not(:disabled)').forEach(c => { if (rows[+c.value].synd === s.synd) { c.checked = true; PR.sel.add(+c.value); } }); upd(); $('#prAdd').scrollIntoView({ block: 'center', behavior: 'smooth' }); });
  $('#prAdd').onclick = async () => {
    const who = $('#prWho').value, now = new Date().toISOString();
    const add = [...PR.sel].map(i => rows[i]).map(r => Object.assign({}, r, { statut: 'afaire', assigne: who, creeLe: now, creePar: (ME || {}).nom || '', notes: '', relance: '' }));
    try { PR.items = (await prApi('prospects-save', {}, { items: add })).items; toast(`${add.length} prospect${add.length > 1 ? 's' : ''} ajouté${add.length > 1 ? 's' : ''} pour ${prWho(who)}`); PR.sel = new Set(); prResults(); const t = $$('[data-pt=prospects]')[0]; if (t) t.textContent = `Prospects de l'équipe (${PR.items.length})`; }
    catch (e) { toast(e.message); }
  };
  $('#prCsv').onclick = () => prCsv('coproprietes.csv', [['Immatriculation', 'Copropriété', 'Adresse', 'CP', 'Ville', 'Lots habitation', 'Lots total', 'Construction', 'Syndic', 'Type syndic', 'SIRET syndic', 'QPV', 'PDP réseau de chaleur']].concat(rows.map(r => [r.id, r.nom, r.adr, r.cp, r.ville, r.lotsHab, r.lots, r.periode, r.synd, r.syndType, r.syndSiret, r.qpvNom, r.pdp])));
  // carte des résultats
  const m = $('#prMap'); if (m && window.L) {
    const map = L.map(m, { scrollWheelZoom: false }); L.tileLayer('https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2&STYLE=normal&TILEMATRIXSET=PM&FORMAT=image/png&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}', { maxZoom: 19, attribution: '© IGN' }).addTo(map);
    const g = L.featureGroup().addTo(map);
    rows.filter(r => r.lat && r.lon).forEach(r => L.circleMarker([r.lat, r.lon], { radius: Math.min(12, 3 + Math.sqrt(r.lotsHab) / 2), color: '#fff', weight: 1, fillColor: r.qpv ? '#7c3aed' : '#2563eb', fillOpacity: .85 }).bindTooltip(`${esc(r.nom || r.adr)} : ${r.lotsHab} logements${r.qpv ? ', QPV' : ''}<br>${esc(r.synd || '')}`).addTo(g));
    if (g.getLayers().length) map.fitBounds(g.getBounds().pad(0.05)); else map.setView([46.6, 2.4], 6);
  }
  upd();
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
      <td class="r num">${fnum(x.lotsHab)}</td><td>${esc(x.synd || '–')}<div class="muted">${esc(x.syndType || '')}</div></td>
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
  $$('[data-pclient]').forEach(b => b.onclick = () => prToClient(PR.items.find(p => p.id === b.closest('tr').dataset.pid)));
  $('#ppCsv').onclick = () => prCsv('prospects.csv', [['Copropriété', 'Adresse', 'CP', 'Ville', 'Logements', 'Syndic', 'Type syndic', 'SIRET syndic', 'QPV', 'Commercial', 'Statut', 'Relance', 'Notes']].concat(list.map(x => [x.nom, x.adr, x.cp, x.ville, x.lotsHab, x.synd, x.syndType, x.syndSiret, x.qpvNom || '', prWho(x.assigne), prStat(x.statut)[1], x.relance, x.notes])));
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
