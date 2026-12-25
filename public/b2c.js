/* ---------- Clients particuliers (B2C) ----------
   Un particulier n'a ni SIRET ni Kbis : on lui demande nom, prénom, e-mail, téléphone, adresse. Les revenus se calculent à
   partir d'un ou plusieurs avis d'imposition (couple non marié, plusieurs foyers fiscaux dans le logement), avec la catégorie
   CEE qui en découle. On coche propriétaire ou locataire et la résidence principale. Justificatifs : justificatif de domicile
   pour tout le monde (indispensable si l'avis n'est pas à l'adresse des travaux), acte notarié pour un propriétaire en lieu-dit,
   taxe foncière pour les autres propriétaires. Les fichiers vont dans les pièces du dossier (D.docs). */
const isB2C = d => !!d && (!!(d.client || {}).particulier || d.secteur === 'maison' || ['maison', 'renov_maison', 'ampleur'].includes(d.typeOp));

/* ---------- Fiche client : particulier ---------- */
async function b2cAdrTrav() {
  const g = D.client.adrGeo; if (!g) return;
  await applyAddress({ label: D.client.adressePostale, rue: g.rue, cp: g.cp, ville: g.ville, insee: g.insee, lat: g.lat, lon: g.lon });
  dirtyD(); toast('Adresse des travaux : celle du client'); rerender();
}
function b2cClientCard() {
  const c = D.client = D.client || {};
  const fld = (k, l, o = {}) => `<label class="f${o.wide ? ' wide' : ''}">${l}<input data-pc="${k}" value="${esc(c[k] || '')}"${o.type ? ` type="${o.type}"` : ''} autocomplete="off"></label>`;
  return `<div class="card" id="b2cCard"><div class="row"><h2 style="flex:1">Client particulier</h2><button class="btn s" type="button" id="b2cOff">C'est une entreprise ou une copropriété</button></div>
    <p class="sub">Pas de SIRET pour un particulier : coordonnées du bénéficiaire, puis ses revenus dans l'onglet Devis.</p>
    <div class="grid">
      <label class="f">Civilité${sel('pcCiv', [['', '—'], ['Mme', 'Madame'], ['M.', 'Monsieur'], ['Mme et M.', 'Madame et Monsieur']], c.civilite || '')}</label>
      ${fld('prenom', 'Prénom')}${fld('nom', 'Nom')}
      ${fld('email', 'E-mail', { type: 'email' })}${fld('tel', 'Téléphone', { type: 'tel' })}${fld('tel2', 'Autre téléphone', { type: 'tel' })}
      <label class="f wide">Adresse du client<div class="sug"><input id="pcAdr" data-pc="adressePostale" value="${esc(c.adressePostale || '')}" placeholder="Tapez l'adresse : la Base Adresse Nationale propose les résultats" autocomplete="off"><div class="list hide" id="pcAdrS"></div></div></label>
      ${fld('coBenef', 'Co-bénéficiaire (conjoint, indivisaire)', { wide: 1 })}
    </div>
    <label class="small" style="display:flex;gap:8px;align-items:center;margin-top:var(--space-3)"><input type="checkbox" id="pcMeme" style="width:auto" ${c.memeAdrTravaux ? 'checked' : ''}> Les travaux ont lieu à l'adresse principale du client</label>
    ${c.memeAdrTravaux ? `<p class="small muted" style="margin:4px 0 0">${(D.travaux || {}).adresse ? 'Adresse des travaux : ' + esc(D.travaux.adresse) + '.' : 'Choisissez l\'adresse dans la liste proposée : elle sera reprise comme adresse des travaux.'}</p>` : ''}
    <div class="row" style="margin-top:var(--space-3);align-items:center"><button class="btn p" type="button" id="pcSave">Enregistrer le client</button><span class="small muted" id="pcSaved"></span></div></div>`;
}
function b2cSyncRaison() { const c = D.client; const nm = [c.civilite, c.prenom, (c.nom || '').toUpperCase()].filter(Boolean).join(' ').trim(); if (nm) c.raison = nm; }
function b2cPutClient() {
  if (!D || !$('#tab')) return;
  const ent = $$('#tab .card').find(c => /^Entreprise cliente/.test(((c.querySelector('h2') || {}).textContent || '').trim()));
  if (!ent) return;
  if (!isB2C(D)) {
    if (!ent.querySelector('#b2cOn')) ent.querySelector('h2').insertAdjacentHTML('afterend', '<p class="small"><button class="btn s" type="button" id="b2cOn">Le client est un particulier</button></p>');
    $('#b2cOn').onclick = () => { D.client.particulier = true; dirtyD(); rerender(); };
    return;
  }
  ent.outerHTML = b2cClientCard();
  const cc = $('#cliContact'); if (cc) cc.remove(); // l'interlocuteur est le particulier lui-même
  $$('[data-pc]').forEach(el => el.oninput = () => { D.client[el.dataset.pc] = el.value; b2cSyncRaison(); dirtyD(); });
  $('#pcCiv').onchange = e => { D.client.civilite = e.target.value; b2cSyncRaison(); dirtyD(); };
  sugBox('#pcAdr', '#pcAdrS', async q => (await lookup('adresse', { q })).map(a => ({ label: `${esc(a.label)}<div class="small muted">${esc(a.context || '')}</div>`, v: a })), a => {
    D.client.adressePostale = a.label; D.client.adrGeo = { cp: a.cp, ville: a.ville, insee: a.insee, lat: a.lat, lon: a.lon, rue: a.rue }; $('#pcAdr').value = a.label; dirtyD();
    if (D.client.memeAdrTravaux) b2cAdrTrav(); else rerender();
  });
  $('#pcAdr').addEventListener('input', e => { D.client.adressePostale = e.target.value; delete D.client.adrGeo; dirtyD(); });
  $('#pcMeme').onchange = e => { D.client.memeAdrTravaux = e.target.checked; dirtyD(); if (e.target.checked && D.client.adrGeo) b2cAdrTrav(); else rerender(); };
  $('#pcSave').onclick = async () => { b2cSyncRaison(); if (!D.client.nom) { toast('Indiquez au moins le nom du client'); $('[data-pc="nom"]').focus(); return; } await saveD(); const ok = /Enregistré/.test(($('#saveState') || {}).textContent || ''); $('#pcSaved').textContent = ok ? 'Client enregistré à ' + new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : 'Échec de l\'enregistrement, réessayez'; if (ok) toast('Client enregistré'); };
  b2cFoyerFiche();
  $('#b2cOff').onclick = () => { D.client.particulier = false; if (D.secteur === 'maison') toast('Le secteur du dossier reste « maison individuelle » : changez l\'opération si besoin.'); dirtyD(); rerender(); };
}

/* ---------- Revenus : un ou plusieurs avis d'imposition ---------- */
function foyerOf(d) {
  const m = d.menage = d.menage || {};
  const k = m.statut === 'bailleur' || m.statut === 'locataire' ? 'locataire' : 'proprietaire';
  const x = m[k] = m[k] || {}; x.avis = x.avis || [];
  return { m, k, x };
}
function b2cTotal(x) { const L = x.avis || []; if (!L.length) return; x.rfr = String(L.reduce((s, a) => s + n(a.rfr), 0)); }
const _menageCardB = typeof menageCard === 'function' ? menageCard : null;
menageCard = function () {
  const { m, k, x } = foyerOf(D), cpT = cpOf(D) || ((D.client || {}).adrGeo || {}).cp || (((D.client || {}).adressePostale || '').match(/\b\d{5}\b/) || [''])[0];
  if (!x.avis.length && (x.rfr || x.nom)) x.avis.push({ nom: x.nom || '', annee: '', rfr: x.rfr || '', parts: '', memeAdresse: true });
  if (!x.avis.length) x.avis.push({ nom: '', annee: String(new Date().getFullYear() - 1), rfr: '', parts: '', memeAdresse: true });
  b2cTotal(x);
  const cat = categorieMenage(x, cpT), idf = IDF.includes(CEE.depFromCP(cpT));
  const st = m.statut || 'occupant', proprio = st !== 'locataire';
  const docs = D.docs = D.docs || {};
  const up = (key, lab) => { const d = docs[key] || {}; return `<div class="b2cdoc"><span>${lab}</span>${d.url ? `<a class="btn s" href="${esc(d.url)}" target="_blank" rel="noopener">Ouvrir</a>` : '<span class="pill w">à fournir</span>'}<label class="btn s">${d.url ? 'Remplacer' : 'Téléverser'}<input type="file" class="hide" data-b2cup="${key}" accept=".pdf,image/*"></label></div>`; };
  const d13 = v => /^\d{13}$/.test(String(v || '').replace(/\s/g, ''));
  const r13 = v => /^[0-9A-Z]{13}$/i.test(String(v || '').replace(/\s/g, '')); // la référence de l'avis peut contenir des lettres
  const avisRows = x.avis.map((a, i) => { const ok13 = d13(a.numFiscal) && r13(a.refAvis), av = docs['avis' + i] || {};
    return `<div class="avb"><div class="grid g3">
      <label class="f">Déclarant(s)<input data-av="${i}.nom" value="${esc(a.nom || '')}" placeholder="Nom et prénom"></label>
      <label class="f">Numéro fiscal (13 chiffres)<input data-av="${i}.numFiscal" value="${esc(a.numFiscal || '')}" inputmode="numeric" maxlength="16" autocomplete="off" class="${a.numFiscal && !d13(a.numFiscal) ? 'bad' : ''}">${a.numFiscal && !d13(a.numFiscal) ? `<span class="small" style="color:var(--color-red,#b42318)">${String(a.numFiscal).replace(/\s/g, '').length} chiffre(s) saisi(s) sur 13</span>` : ''}</label>
      <label class="f">Référence de l'avis (13 caractères)<input data-av="${i}.refAvis" value="${esc(a.refAvis || '')}" inputmode="numeric" maxlength="16" autocomplete="off" class="${a.refAvis && !r13(a.refAvis) ? 'bad' : ''}"></label>
      <label class="f">Revenu fiscal de référence (€)<input data-av="${i}.rfr" value="${esc(a.rfr ?? '')}" inputmode="decimal"></label>
      <label class="f">Nombre de parts<input data-av="${i}.parts" value="${esc(a.parts || '')}" inputmode="decimal"></label>
      <label class="f">Revenus de l'année<input data-av="${i}.annee" value="${esc(a.annee || '')}" inputmode="numeric"></label></div>
      <div class="row avact"><label class="pchk"><input type="checkbox" data-av="${i}.memeAdresse" ${a.memeAdresse !== false ? 'checked' : ''}> Avis à l'adresse des travaux</label>
        <button class="btn s" type="button" data-avverif="${i}" ${ok13 ? '' : 'disabled title="Saisissez le numéro fiscal (13 chiffres) et la référence de l\'avis (13 caractères)"'}>Vérifier sur impots.gouv.fr</button>
        ${a.verifie ? `<span class="pill g">Vérifié conforme le ${frDate(a.verifie)}${a.verifiePar ? ' par ' + esc(a.verifiePar) : ''}</span> <button class="btn s" type="button" data-avunverif="${i}">Annuler</button>` : `<button class="btn s" type="button" data-avok="${i}" ${ok13 && a.rfr ? '' : 'disabled'}>Marquer conforme</button>`}
        ${av.url ? `<a class="btn s" href="${esc(av.url)}" target="_blank" rel="noopener">Avis joint</a>` : ''}<label class="btn s">${av.url ? 'Remplacer l\'avis' : 'Joindre l\'avis'}<input type="file" class="hide" data-b2cup="avis${i}" accept=".pdf,image/*"></label>
        ${x.avis.length > 1 ? `<button class="btn s d" type="button" data-avdel="${i}" aria-label="Retirer cet avis">Retirer</button>` : ''}</div></div>`; }).join('');
  const horsAdresse = x.avis.some(a => a.memeAdresse === false);
  return `<div class="card" id="mnCard"><h2>Bénéficiaire particulier : logement et revenus</h2>
    <p class="sub">Plafonds 2026 ${idf ? 'Île-de-France' : 'hors Île-de-France'}${cpT ? ' (code postal ' + esc(cpT) + ')' : ' (code postal à renseigner)'}. Un logement loué : ce sont les revenus du locataire qui comptent.</p>
    <div class="grid g3"><label class="f">Le bénéficiaire est${sel('mnStatut', [['occupant', 'Propriétaire occupant'], ['locataire', 'Locataire'], ['bailleur', 'Propriétaire bailleur (logement loué)']], st)}</label>
      <label class="f">Résidence principale${sel('mnRP', [['oui', 'Oui, résidence principale'], ['non', 'Non, résidence secondaire']], m.rp || 'oui')}</label>
      <label class="f">Logement de plus de 2 ans${sel('mnAge', [['oui', 'Oui'], ['non', 'Non']], m.plus2ans || 'oui')}</label>
      <label class="f">Personnes dans le foyer<input data-mn="${k}.personnes" inputmode="numeric" value="${esc(x.personnes || '')}"></label>
      ${proprio ? `<label class="f">Adresse en lieu-dit (sans numéro de voie)${sel('mnLieuDit', [['', 'Non'], ['1', 'Oui']], m.lieuDit ? '1' : '')}</label>` : ''}</div>
    ${m.rp === 'non' ? '<div class="alert bad small">Résidence secondaire : la plupart des fiches résidentielles et toutes les bonifications PAC exigent une résidence principale.</div>' : ''}
    <h3>Avis d'imposition ${st === 'bailleur' ? 'du locataire' : ''}</h3>
    <p class="small muted">Un avis par foyer fiscal vivant dans le logement (ex. couple non marié : deux avis). Le revenu fiscal de référence retenu est la somme des avis.</p>
    <p class="small muted">Vérification : saisissez le numéro fiscal et la référence de l'avis, cliquez sur « Vérifier sur impots.gouv.fr » (les deux numéros sont copiés, le service officiel s'ouvre), collez-les, comparez le revenu fiscal de référence et les parts affichés, puis « Marquer conforme ». Le service confirme aussi qu'il s'agit du dernier avis émis.</p>
    ${avisRows}
    <button class="btn s" type="button" id="avAdd" style="margin-top:6px">Ajouter un avis d'imposition</button>
    <div class="alert ${cat ? (isPrecaire(cat) ? 'ok' : 'info') : 'warn'} small" style="margin-top:var(--space-3)">${cat ? `Revenu fiscal de référence total : <b>${fnum(n(x.rfr))} €</b> pour ${x.personnes} personne(s). Catégorie CEE : <b>${CAT_LAB[cat]}</b>${x.avis.some(a => !a.verifie) ? ' <span class="pill w">avis non vérifié</span>' : ' <span class="pill g">avis vérifiés</span>'} (plafonds ${fnum(plafond('tresModeste', idf, x.personnes))} € très modeste, ${fnum(plafond('precarite', idf, x.personnes))} € modeste, ${fnum(plafond('intermediaire', idf, x.personnes))} € intermédiaire).` : (!n(x.personnes) ? 'Renseignez le nombre de personnes dans le foyer (champ au-dessus des avis) pour connaître la catégorie.' : 'Renseignez le revenu fiscal de référence de chaque avis pour connaître la catégorie.')}</div>
    <h3>Justificatifs</h3>
    ${horsAdresse ? '<div class="alert warn small">Un avis n\'est pas à l\'adresse des travaux : le justificatif de domicile à cette adresse est indispensable.</div>' : ''}
    <div class="b2cdocs">${up('justifDomicile', 'Justificatif de domicile à l\'adresse des travaux (moins de 3 mois)')}
      ${proprio ? (m.lieuDit ? up('acteNotarie', 'Acte notarié (propriété en lieu-dit)') : up('taxeFonciere', 'Dernier avis de taxe foncière')) : up('bail', 'Bail ou quittance de loyer (locataire)')}</div>
  </div>`;
};
// liaisons propres à la carte (les champs data-mn sont déjà liés par l'onglet Devis)
document.addEventListener('change', async e => {
  const t = e.target; if (!D || !t.closest) return;
  if (t.matches('[data-av]')) {
    const { x } = foyerOf(D), [i, f] = t.dataset.av.split('.');
    x.avis[+i][f] = t.type === 'checkbox' ? t.checked : f === 'numFiscal' ? t.value.replace(/\s/g, '') : f === 'refAvis' ? t.value.replace(/\s/g, '').toUpperCase() : t.value;
    if (['numFiscal', 'refAvis', 'rfr', 'parts'].includes(f)) { delete x.avis[+i].verifie; delete x.avis[+i].verifiePar; }
    b2cTotal(x);
    if (typeof syncKwh === 'function') syncKwh(D); dirtyD(); b2cRefresh(); return;
  }
  if (t.id === 'mnLieuDit') { D.menage.lieuDit = !!t.value; dirtyD(); b2cRefresh(); return; }
  if ($('#b2cCard') && t.closest('#mnCard')) { // fiche client : champs du foyer
    if (t.matches('[data-mn]')) setP(D.menage = D.menage || {}, t.dataset.mn, t.value);
    else if (t.id === 'mnStatut') D.menage.statut = t.value; else if (t.id === 'mnRP') D.menage.rp = t.value; else if (t.id === 'mnAge') D.menage.plus2ans = t.value; else return;
    dirtyD(); b2cRefresh(); return;
  }
  if (t.matches('[data-b2cup]')) {
    const file = t.files[0], key = t.dataset.b2cup; t.value = ''; if (!file) return;
    toast('Envoi de ' + file.name + '…');
    try { const url = await upFile(file, key + '-' + file.name, D.id); D.docs[key] = { url, statut: 'reçu', nom: file.name, at: new Date().toISOString() }; if (/^avis\d/.test(key)) D.docs.avisImpo = Object.assign({}, D.docs[key]); dirtyD(); toast('Fichier enregistré'); b2cRefresh(); }
    catch (err) { toast(err.message); }
  }
});
document.addEventListener('click', e => {
  const t = e.target; if (!D || !t.closest) return;
  const vf = t.closest('[data-avverif]');
  if (vf) { const { x } = foyerOf(D), a = x.avis[+vf.dataset.avverif], nf = String(a.numFiscal || '').replace(/\s/g, ''), ra = String(a.refAvis || '').replace(/\s/g, '');
    try { navigator.clipboard.writeText(nf + '\t' + ra); toast('Numéro fiscal ' + nf + ' et référence ' + ra + ' copiés'); } catch (_) { toast('Numéro fiscal ' + nf + ', référence ' + ra); }
    window.open('https://www.impots.gouv.fr/verifavis2-api/front', '_blank', 'noopener'); return; }
  const okb = t.closest('[data-avok]'); if (okb) { const { x } = foyerOf(D), a = x.avis[+okb.dataset.avok]; a.verifie = today(); a.verifiePar = (typeof ME !== 'undefined' && ME && ME.nom) || ''; dirtyD(); b2cRefresh(); return; }
  const un = t.closest('[data-avunverif]'); if (un) { const { x } = foyerOf(D), a = x.avis[+un.dataset.avunverif]; delete a.verifie; delete a.verifiePar; dirtyD(); b2cRefresh(); return; }
  if (t.id === 'avAdd') { const { x } = foyerOf(D); x.avis.push({ nom: '', annee: String(new Date().getFullYear() - 1), rfr: '', parts: '', memeAdresse: true }); dirtyD(); b2cRefresh(); }
  const del = t.closest('[data-avdel]'); if (del) { const { x } = foyerOf(D); x.avis.splice(+del.dataset.avdel, 1); b2cTotal(x); if (typeof syncKwh === 'function') syncKwh(D); dirtyD(); b2cRefresh(); }
});
// le statut « locataire » se range comme un logement loué pour le calcul (revenus du locataire)
if (typeof menageRetenu === 'function') {
  const _mrB = menageRetenu;
  menageRetenu = function (d) { const m = (d && d.menage) || {}; if (m.statut === 'locataire') return m.locataire; return _mrB(d); };
}

// fiche client : le foyer et ses avis d'imposition, sous les coordonnées (recopiés dans chaque site)
function b2cFoyerFiche() {
  const old = $('#mnCard'); if (old) old.remove();
  const card = $('#b2cCard'); if (!card) return;
  card.insertAdjacentHTML('afterend', menageCard());
  const h = $('#mnCard h2'); if (h) h.textContent = 'Foyer et revenus du client';
}
function b2cRefresh() { if ($('#b2cCard')) b2cFoyerFiche(); else if (typeof tabDevis === 'function') tabDevis(); }

/* ---------- Pièces d'un particulier ---------- */
if (typeof docsFor === 'function') {
  const _dfB = docsFor;
  docsFor = function (d, c) {
    const L = _dfB(d, c);
    if (!isB2C(d) || L === DOCS) return L;
    const m = d.menage || {}, proprio = m.statut !== 'locataire', out = L.filter(x => x[0] !== 'kbis');
    const i = out.findIndex(x => x[0] === 'devis');
    const add = [['justifDomicile', 'Justificatif de domicile à l\'adresse des travaux', 'avant'], ['avisImpo', 'Avis d\'imposition de chaque foyer fiscal du logement', 'avant']];
    if (proprio) add.push(m.lieuDit ? ['acteNotarie', 'Acte notarié (propriétaire en lieu-dit)', 'avant'] : ['taxeFonciere', 'Avis de taxe foncière (propriétaire)', 'avant']);
    else add.push(['bail', 'Bail ou quittance de loyer (locataire)', 'avant']);
    add.forEach(a => { if (!out.some(x => x[0] === a[0])) out.splice(i < 0 ? out.length : i, 0, a); });
    return out;
  };
}

/* ---------- Onglet client ---------- */
if (typeof renderDossier === 'function') {
  const _rdB = renderDossier;
  renderDossier = function (tab) {
    const r = _rdB.apply(this, arguments);
    const go = () => { if (tab === 'client' || tab === 'fiche' || !tab) b2cPutClient(); };
    if (r && typeof r.then === 'function') return r.then(v => { go(); return v; });
    go(); return r;
  };
}

document.head.insertAdjacentHTML('beforeend', `<style>
#mnCard table input{min-width:0}
#mnCard .avb{border:1px solid var(--color-rule);border-radius:8px;padding:var(--space-3);margin-bottom:var(--space-2)}
#mnCard .avact{gap:8px;flex-wrap:wrap;align-items:center;margin-top:6px}
#mnCard input.bad{border-color:var(--color-red,#b42318)}
#mnCard .pchk{display:flex;gap:6px;align-items:center;white-space:nowrap}
.b2cdocs{display:grid;gap:var(--space-2)}
.b2cdoc{display:flex;gap:var(--space-2);align-items:center;flex-wrap:wrap}
.b2cdoc>span:first-child{flex:1;min-width:220px}
</style>`);

// le foyer saisi sur la fiche client est repris dans chaque dossier de site qui n'a pas encore le sien
if (typeof sitesSync === 'function') {
  const _ssB = sitesSync; let doneB = '';
  sitesSync = async function () {
    const r = await _ssB.apply(this, arguments);
    if (!D || !D.groupe || doneB === D.id) return r; doneB = D.id;
    const own = (D.menage && ((D.menage.proprietaire || {}).rfr || (D.menage.locataire || {}).rfr));
    if (own) return r;
    try { const m = await api('get', { q: { id: D.groupe } }); if (m && m.menage && ((m.menage.proprietaire || {}).rfr || (m.menage.locataire || {}).rfr)) { D.menage = JSON.parse(JSON.stringify(m.menage)); ['justifDomicile', 'taxeFonciere', 'acteNotarie', 'bail', 'avisImpo'].concat(Object.keys(m.docs || {}).filter(k => /^avis\d/.test(k))).forEach(k => { if (m.docs && m.docs[k] && !(D.docs || {})[k]) { D.docs = D.docs || {}; D.docs[k] = m.docs[k]; } }); dirtyD(); rerender(); } } catch (_) { }
    return r;
  };
}
