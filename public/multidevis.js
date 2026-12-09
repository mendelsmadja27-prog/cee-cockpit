/* ---------- Plusieurs devis par client ----------
   Chaque devis supplémentaire (bâtiment 2, autre adresse, autre opération) crée son propre dossier CEE, rattaché au
   dossier principal du client (champ groupe) : sa fiche, son délégataire, ses kWh cumac, sa prime, son suivi, ses pièces.
   Le délégataire se choisit sur chaque devis, plus dans la fiche client. */
const SECTEURS = [['libre', 'Devis libre (sans CEE)'], ['residentiel', 'Bâtiment résidentiel'], ['tertiaire', 'Bâtiment tertiaire'], ['industriel', 'Industriel'], ['agricole', 'Agricole']];
const SECT_LAB = Object.fromEntries(SECTEURS);
const SECT_PREFIX = { residentiel: 'BAR-', tertiaire: 'BAT-', industriel: 'IND-', agricole: 'AGRI-' };
// fiches courantes proposées par secteur ; tout autre code de fiche peut être saisi
const FICHES_LISTE = {
  residentiel: [['BAR-TH-104', 'Pompe à chaleur air/eau ou eau/eau'], ['BAR-TH-129', 'Pompe à chaleur air/air'], ['BAR-TH-148', 'Chauffe-eau thermodynamique'], ['BAR-TH-159', 'Pompe à chaleur hybride individuelle'], ['BAR-TH-161', 'Isolation de points singuliers d\'un réseau'], ['BAR-TH-179', 'Pompe à chaleur collective'], ['BAR-EN-101', 'Isolation de combles ou de toitures'], ['BAR-EN-102', 'Isolation des murs'], ['BAR-EN-103', 'Isolation d\'un plancher'], ['BAR-EN-104', 'Fenêtre ou porte-fenêtre']],
  tertiaire: [['BAT-TH-142', 'Déstratification d\'air'], ['BAT-TH-116', 'Système de gestion technique du bâtiment'], ['BAT-EN-101', 'Isolation de combles ou de toitures'], ['BAT-EN-102', 'Isolation des murs']],
  industriel: [['IND-BA-110', 'Déstratification d\'air'], ['IND-UT-102', 'Variation électronique de vitesse sur moteur'], ['IND-UT-117', 'Récupération de chaleur sur groupe de froid']],
  agricole: []
};
const isDestrat = fiche => !!FICHES[fiche];
const groupOf = d => (d && (d.groupe || d.id)) || '';

// kWh cumac hors déstratification : saisis sur le devis ; la prime se calcule avec le prix du délégataire du devis
const _comp_md = comp;
comp = function (d) {
  const dd = d === undefined ? D : d, c = _comp_md(dd);
  if (!dd || isDestrat(dd.fiche)) return c;
  const kwh = dd.secteur === 'libre' ? 0 : n(dd.kwhManuel);
  c.kwh = { total: kwh, lines: [], fConv: 0, fRad: 0 };
  const del = findDel(dd.delegataire), f = Object.assign({}, dd.fin || {});
  if (f.prixMWh === undefined || f.prixMWh === '') f.prixMWh = del.prixMWh || '';
  if (f.plancherPct === undefined || f.plancherPct === '') f.plancherPct = del.plancherPct === undefined ? 50 : del.plancherPct;
  c.fin = CEE.finance(f, { kwh }); c.del = del;
  return c;
};

const lieuOf = d => d.batiment ? d.batiment : (d.groupe ? 'Autre adresse' : 'Bâtiment principal');
let MD_LIST = null, MD_AT = 0;
async function mdGroup() {
  if (!MD_LIST || Date.now() - MD_AT > 20000) { try { MD_LIST = (await api('list')).dossiers || []; MD_AT = Date.now(); } catch (_) { MD_LIST = MD_LIST || []; } }
  const g = groupOf(D);
  const all = MD_LIST.filter(d => d.id !== D.id && groupOf(d) === g);
  return [D, ...all].sort((a, b) => (a.groupe ? 1 : 0) - (b.groupe ? 1 : 0) || String(a.ref).localeCompare(String(b.ref)));
}
function mdDevisTTC(d) { const L = ((d.devis || {}).lines || []).filter(l => l.kind !== 'cee'); return L.reduce((s, l) => s + r2(n(l.qte) * n(l.puHT)) * (1 + n(l.tva) / 100), 0); }

function mdCeeLine(d) {
  const F = comp(d).fin;
  return { id: rid(8), kind: 'cee', titre: `Opération ${d.fiche}`, designation: `Opération entrant dans le dispositif de prime C.E.E. (Certificat d'Économie d'Énergie), conforme aux recommandations de la fiche technique ${d.fiche} des C.E.E. décrites par le ministère de la Transition énergétique.\n\nKwh Cumac : ${fnum(n(d.kwhManuel))}\nPrime CEE : ${euro(F.primeTTC)}\n- Matériel(s) fourni(s) et mis en place par notre société ${S.entreprise.nom || ''}, SIRET ${S.entreprise.siret || ''}`, qte: '', unite: '', puHT: '', tva: '' };
}

async function mdCreate(form) {
  const secteur = form.secteur, fiche = secteur === 'libre' ? '' : String(form.fiche || '').trim().toUpperCase();
  if (secteur !== 'libre' && !fiche) return toast('Choisissez ou saisissez la fiche de l\'opération');
  if (form.lieu === 'adresse' && !String(form.adresse || '').trim()) return toast('Saisissez l\'adresse des travaux');
  const list = MD_LIST && MD_LIST.length ? MD_LIST : ((await api('list').catch(() => ({}))).dossiers || []);
  const y = new Date().getFullYear(), pre = (S.entreprise.prefixe || 'DST') + '-' + y + '-';
  const nums = list.concat([D]).map(d => parseInt(String(d.ref || '').replace(pre, ''), 10)).filter(x => !isNaN(x));
  const tr = form.lieu === 'adresse'
    ? { adresse: [form.adresse, [form.cp, form.ville].filter(Boolean).join(' ')].filter(Boolean).join(', '), cp: form.cp || '', ville: form.ville || '', zone: CEE.zoneOf(CEE.depFromCP(form.cp || '')) || (D.travaux || {}).zone || '' }
    : Object.assign({}, D.travaux || {});
  const del = findDel(form.delegataire);
  const nd = {
    id: rid(16), ref: pre + String((nums.length ? Math.max(...nums) : 1000) + 1), createdAt: new Date().toISOString(),
    groupe: groupOf(D), secteur, batiment: form.lieu === 'batiment' ? (String(form.batiment || '').trim() || 'Bâtiment 2') : '',
    fiche, typologie: D.typologie || '', client: JSON.parse(JSON.stringify(D.client || {})), travaux: tr, contact: JSON.parse(JSON.stringify(D.contact || {})), signataire: JSON.parse(JSON.stringify(D.signataire || {})),
    apporteur: D.apporteur || '', cells: [], materiel: {}, kwhManuel: '',
    fin: { primeRate: (D.fin || {}).primeRate ?? 20, costs: [], secs: [], ppPct: (D.fin || {}).ppPct ?? '', retMode: 'none', prixMWh: del.prixMWh ?? '', plancherPct: del.plancherPct ?? 50 },
    suivi: { steps: { qualif: { date: today() } }, prevals: [], cofrac: [] }, docs: {}, decl: { ndd: {}, devis: {} }, delegataire: secteur === 'libre' ? '' : (form.delegataire || ''), be: D.be || ''
  };
  if (!isDestrat(fiche)) nd.devis = { num: nd.ref.replace(/^[A-Z]+-/, ''), date: today(), lines: secteur === 'libre' ? [] : [mdCeeLine(nd)] };
  try { await api('save', { body: nd }); MD_LIST = null; toast('Devis créé, avec son dossier ' + nd.ref); location.hash = `#/d/${nd.id}/${isDestrat(fiche) ? 'technique' : 'devis'}`; }
  catch (e) { toast(e.message); }
}

async function mdDelete(d) {
  const isMain = !d.groupe;
  if (isMain || ME.role !== 'admin') {
    if (!d.devis) return toast('Ce dossier n\'a pas encore de devis');
    if (!confirm(`Supprimer le devis ${d.devis.num || ''} de ${lieuOf(d)} ? Le dossier est conservé et le devis pourra être refait.`)) return;
    if (d.id === D.id) { delete D.devis; await saveD(); tabDevis(); return; }
    const full = await api('get', { q: { id: d.id } }); delete full.devis; await api('save', { body: full }); MD_LIST = null; tabDevis(); return;
  }
  if (!confirm(`Supprimer le devis de ${lieuOf(d)} (${d.ref}) ? Son dossier CEE part à la corbeille (récupérable 30 jours).`)) return;
  try { await api('delete', { q: { id: d.id }, body: {} }); MD_LIST = null; toast('Devis et dossier mis à la corbeille'); if (d.id === D.id) location.hash = `#/d/${d.groupe}/devis`; else tabDevis(); } catch (e) { toast(e.message); }
}

function mdFicheOpts(secteur) { return (FICHES_LISTE[secteur] || []).map(([k, l]) => `<option value="${k}">${esc(l)}</option>`).join(''); }
function mdForm(group) {
  const nb = group.filter(d => d.batiment || !d.groupe).length + 1;
  return `<div class="card" id="mdForm"><h2>Nouveau devis</h2><p class="sub">Le devis crée son propre dossier CEE, rattaché à ce client : fiche, délégataire, kWh cumac, prime, suivi et pièces.</p>
    <div class="grid g3">
      <label class="f">Type de devis<select id="mdSect">${SECTEURS.map(([k, l]) => `<option value="${k}">${esc(l)}</option>`).join('')}</select></label>
      <label class="f" id="mdFicheL">Fiche CEE de l'opération<input id="mdFiche" list="mdFiches" placeholder="ex. BAT-TH-142" autocomplete="off"><datalist id="mdFiches"></datalist></label>
      <label class="f" id="mdDelL">Délégataire<select id="mdDel">${['', ...S.delegataires.map(x => x.nom)].map(x => `<option ${x === D.delegataire ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>
    </div>
    <div class="row" style="gap:18px;margin:6px 0 10px"><label class="small"><input type="radio" name="mdLieu" value="batiment" checked> Même adresse, autre bâtiment</label><label class="small"><input type="radio" name="mdLieu" value="adresse"> Autre adresse des travaux</label></div>
    <div class="grid g3" id="mdBat"><label class="f">Nom du bâtiment<input id="mdBatN" value="Bâtiment ${nb}"></label></div>
    <div class="grid g3 hide" id="mdAdr"><label class="f">Adresse<input id="mdA" autocomplete="street-address"></label><label class="f">Code postal<input id="mdCP" inputmode="numeric" maxlength="5"></label><label class="f">Ville<input id="mdV"></label></div>
    <div class="row" style="margin-top:10px"><button class="btn p" type="button" id="mdGo">Créer le devis</button><button class="btn s" type="button" id="mdCancel">Annuler</button></div></div>`;
}
function mdBindForm() {
  const sect = $('#mdSect'), upd = () => { const s = sect.value; $('#mdFiches').innerHTML = mdFicheOpts(s); $('#mdFicheL').classList.toggle('hide', s === 'libre'); $('#mdDelL').classList.toggle('hide', s === 'libre'); const fi = $('#mdFiche'); if (fi.value && SECT_PREFIX[s] && !fi.value.toUpperCase().startsWith(SECT_PREFIX[s])) fi.value = ''; fi.placeholder = SECT_PREFIX[s] ? 'ex. ' + ((FICHES_LISTE[s] || [])[0] || [SECT_PREFIX[s] + '…'])[0] : ''; };
  sect.onchange = upd; upd();
  $$('[name=mdLieu]').forEach(r => r.onchange = () => { const a = $('[name=mdLieu]:checked').value === 'adresse'; $('#mdAdr').classList.toggle('hide', !a); $('#mdBat').classList.toggle('hide', a); });
  $('#mdCancel').onclick = () => $('#mdForm').remove();
  $('#mdGo').onclick = () => mdCreate({ secteur: sect.value, fiche: $('#mdFiche').value, delegataire: $('#mdDel').value, lieu: $('[name=mdLieu]:checked').value, batiment: $('#mdBatN').value, adresse: $('#mdA').value, cp: $('#mdCP').value, ville: $('#mdV').value });
}

function mdOpCard() {
  const F = comp().fin, libre = D.secteur === 'libre', destrat = isDestrat(D.fiche);
  return `<div class="card" id="mdOp"><h2>Opération et délégataire de ce devis</h2>
    <div class="grid g3">
      <label class="f">Type de devis<select id="mdOpSect">${SECTEURS.map(([k, l]) => `<option value="${k}" ${(D.secteur || (destrat ? (D.fiche === 'IND-BA-110' ? 'industriel' : 'tertiaire') : '')) === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
      ${libre ? '' : `<label class="f">Délégataire<select id="mdOpDel">${['', ...S.delegataires.map(x => x.nom)].map(x => `<option ${x === D.delegataire ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>`}
      ${libre || destrat ? '' : `<label class="f">kWh cumac de l'opération<input id="mdOpKwh" inputmode="decimal" value="${esc(D.kwhManuel || '')}"></label>`}
    </div>
    ${libre ? '<p class="sub" style="margin:4px 0 0">Devis libre : pas de prime CEE.</p>' : `<p class="sub" style="margin:4px 0 0">Fiche ${esc(D.fiche || 'à choisir')}${destrat ? ', kWh cumac calculés dans Technique & CEE' : ''}. Prix du délégataire : ${F.prixMWh ? fnum(n(F.prixMWh), 2) + ' € le MWh cumac' : 'à renseigner dans Paramètres'}. Prime au devis : <b>${euro(F.primeTTC)}</b> TTC.</p><dl class="figs compact" style="margin-top:10px"><div><dt>Valorisation CEE totale</dt><dd class="num">${euro(F.valo)}</dd></div><div class="pos"><dt>Prime minimum au devis (${fnum(F.plancherPct)} %)</dt><dd class="num">${euro(F.plancher)}</dd></div></dl>`}
  </div>`;
}

function mdListCard(group) {
  return `<div class="card" id="mdList"><div class="row"><h2 style="flex:1">Devis du client</h2><button class="btn p" type="button" id="mdNew">Nouveau devis</button></div>
    <div style="overflow-x:auto"><table class="tbl"><thead><tr><th>Dossier</th><th>Bâtiment ou adresse</th><th>Type</th><th>Fiche</th><th>Délégataire</th><th class="r">Devis TTC</th><th class="r">Prime CEE</th><th></th></tr></thead><tbody>
    ${group.map(d => { const c = comp(d), cur = d.id === D.id; return `<tr${cur ? ' class="tot"' : ''}><td class="nw">${cur ? `<b>${esc(d.ref)}</b>` : `<a href="#/d/${d.id}/devis">${esc(d.ref)}</a>`}</td><td>${esc(lieuOf(d))}${d.groupe && !d.batiment ? `<div class="small muted">${esc((d.travaux || {}).adresse || '')}</div>` : ''}</td><td>${esc(SECT_LAB[d.secteur] || (isDestrat(d.fiche) ? 'Déstratification' : '–'))}</td><td class="nw">${esc(d.fiche || '–')}</td><td>${esc(d.secteur === 'libre' ? '–' : (d.delegataire || 'à choisir'))}</td>
      <td class="r num">${d.devis && d.devis.lines ? euro(mdDevisTTC(d)) : '<span class="muted">pas de devis</span>'}</td><td class="r num">${d.secteur === 'libre' ? '–' : euro(c.fin.primeTTC)}</td>
      <td class="r" style="white-space:nowrap">${cur ? '' : `<a class="btn s" href="#/d/${d.id}/devis">Ouvrir</a> `}<button class="btn s d" type="button" data-mdx="${esc(d.id)}">Supprimer</button></td></tr>`; }).join('')}
    </tbody></table></div></div>`;
}

const _tabDevis_md = tabDevis;
tabDevis = async function () {
  // devis libre ou opération hors déstratification : devis vide prêt à remplir (pas de génération depuis les cellules)
  if (!isDestrat(D.fiche) && (D.secteur || D.groupe) && !(D.devis && D.devis.lines)) D.devis = { num: String(D.ref || '').replace(/^[A-Z]+-/, ''), date: today(), lines: D.secteur === 'libre' || !D.fiche ? [] : [mdCeeLine(D)] };
  _tabDevis_md();
  const tab = $('#tab'); if (!tab) return;
  if (!isDestrat(D.fiche)) {
    // pas de génération depuis les cellules ni de zones de régulation, et pas d'écart avec la cible déstrat
    $$('#dvRegen, #dvAdj').forEach(b => b.remove());
    const z = $('[data-dv="zones"]'); if (z) z.closest('label').remove();
    $$('#tab .alert').forEach(a => { if (/total visé|coût de revient/.test(a.textContent)) a.remove(); });
  }
  tab.insertAdjacentHTML('afterbegin', mdOpCard());
  const sel = $('#mdOpSect'); if (sel) sel.onchange = () => { D.secteur = sel.value; if (sel.value === 'libre') D.delegataire = ''; dirtyD(); tabDevis(); };
  const del = $('#mdOpDel'); if (del) del.onchange = () => { D.delegataire = del.value; const d = findDel(del.value); D.fin = D.fin || {}; D.fin.prixMWh = d.prixMWh ?? ''; D.fin.plancherPct = d.plancherPct ?? 50; dirtyD(); tabDevis(); };
  const kw = $('#mdOpKwh'); if (kw) kw.onchange = () => { D.kwhManuel = kw.value; const L = (D.devis || {}).lines || [], i = L.findIndex(l => l.kind === 'cee'); if (i >= 0) L[i] = Object.assign(mdCeeLine(D), { id: L[i].id }); dirtyD(); tabDevis(); };
  const group = await mdGroup();
  if (!$('#tab') || $('#mdList')) return;
  $('#tab').insertAdjacentHTML('afterbegin', mdListCard(group));
  $('#mdNew').onclick = () => { if ($('#mdForm')) return; $('#mdList').insertAdjacentHTML('afterend', mdForm(group)); mdBindForm(); $('#mdForm').scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  $$('[data-mdx]').forEach(b => b.onclick = () => mdDelete(group.find(d => d.id === b.dataset.mdx)));
};

// Le délégataire se choisit sur le devis : retiré de l'onglet Client & site
const _tabClient_md = tabClient;
tabClient = function () {
  _tabClient_md.apply(this, arguments);
  const s = $('#tab select[data-b="delegataire"]'); if (!s) return;
  const lab = s.closest('label'); if (lab) lab.outerHTML = `<div class="f small muted">Délégataire : ${esc(D.delegataire || 'à choisir')}, sur le <a href="#/d/${D.id}/devis">devis</a></div>`;
};

// En-tête du dossier : bâtiment ou adresse du devis
const _renderDossier_md = renderDossier;
renderDossier = function () {
  const r = _renderDossier_md.apply(this, arguments);
  const h = $('#app h1'); if (h && D && (D.groupe || D.batiment) && !$('#mdTag')) h.insertAdjacentHTML('afterend', `<div id="mdTag" class="small" style="margin-top:2px"><span class="pill i">${esc(lieuOf(D))}${D.secteur ? ', ' + esc(D.secteur === 'libre' ? 'devis libre' : (SECT_LAB[D.secteur] || '').toLowerCase()) : ''}</span> <a class="small" href="#/d/${D.groupe}/devis">Dossier principal du client</a></div>`);
  return r;
};

// Devis imprimé : bâtiment dans l'adresse des travaux, sans bloc CEE pour un devis libre
const _printDevis_md = printDevis;
printDevis = function () {
  const _w = window.open;
  window.open = function () {
    const w = _w.apply(window, arguments); if (!w) return w;
    const wr = w.document.write.bind(w.document);
    w.document.write = html => {
      if (D.batiment) html = html.replace('<div class="lab">Adresse des travaux</div>', `<div class="lab">Adresse des travaux, ${esc(D.batiment)}</div>`);
      if (D.secteur === 'libre' || !n(comp().fin.primeTTC)) html = html.replace(/<div class="cee">[\s\S]*?<\/div>/, '<div></div>').replace(/<tr class="prime">[\s\S]*?<\/tr>/, '').replace('<td>Reste à charge</td>', '<td>Total à payer</td>');
      return wr(html);
    };
    return w;
  };
  try { return _printDevis_md.apply(this, arguments); } finally { window.open = _w; }
};
