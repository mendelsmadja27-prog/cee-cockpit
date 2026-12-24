/* ---------- Chaque dossier suit sa propre opération ----------
   Le CRM est né sur la déstratification : pièces, contrôles, ordre de mission et lien de VT y étaient calés pour tous les
   dossiers. Ici, un dossier qui n'est pas en BAT-TH-142 / IND-BA-110 a ses propres pièces (dont l'attestation sur
   l'honneur de SA fiche), ses contrôles, son ordre de mission. Chaque devis ayant son dossier (multidevis.js), chaque
   devis a donc sa liste de pièces pour son dépôt. Un dossier déstrat garde exactement le fonctionnement d'avant. */
const famOf = fiche => {
  const f = String(fiche || '');
  if (!f) return '';
  if (typeof isDestrat === 'function' && isDestrat(f)) return 'destrat';
  if (/^(BAR-TH-179|BAR-TH-180|BAT-TH-163|BAT-TH-164|BAR-TH-178|BAT-TH-162|BAR-TH-150|BAT-TH-140|BAT-TH-141)$/.test(f)) return 'pacColl';
  if (/^(BAR-TH-171|BAR-TH-172|BAR-TH-129|BAR-TH-148|BAR-TH-112|BAR-TH-113|BAR-TH-143|BAR-TH-101)$/.test(f)) return 'equipIndiv';
  if (/^(BAR-EQ-115|BAR-SE-106)$/.test(f)) return 'suiviConso';
  if (/^(BAR-TH-137|BAT-TH-127)$/.test(f)) return 'reseau';
  if (/^(BAR-TH-161|BAT-TH-155|IND-UT-121|BAR-TH-160|BAT-TH-146|IND-UT-131)$/.test(f)) return 'calorif';
  if (/^(BAT-TH-134|IND-UT-116|BAT-TH-139|IND-UT-117|IND-BA-112)$/.test(f)) return 'froid';
  if (/-EN-/.test(f)) return 'isolation';
  return 'autre';
};
const FAM_LAB = { pacColl: 'pompe à chaleur collective', equipIndiv: 'équipement de chauffage individuel', suiviConso: 'suivi des consommations', reseau: 'raccordement à un réseau de chaleur', calorif: 'isolation de points singuliers ou de réseau', froid: 'froid et récupération de chaleur', isolation: 'isolation', autre: '' };
const ficheTitre = f => (typeof ficheLab === 'function' && ficheLab(f)) || (typeof FICHE_TITRE !== 'undefined' && FICHE_TITRE[f]) || '';
function vtObjet(d) { d = d || D; if (!d || !d.fiche) return ''; const fam = famOf(d.fiche); if (fam === 'destrat') return 'déstratification'; const t = ficheTitre(d.fiche); return (t ? t.charAt(0).toLowerCase() + t.slice(1) : FAM_LAB[fam] || d.fiche) + ' (' + d.fiche + ')'; }

/* ---------- Pièces du dossier selon sa fiche ---------- */
function docsFor(d, c) {
  const fam = famOf(d.fiche);
  if (fam === 'destrat' || !d.fiche) return DOCS;
  const f = d.fiche, bar = f.startsWith('BAR-'), bat = f.startsWith('BAT-');
  const cat = bar && typeof categorieMenage === 'function' && typeof menageRetenu === 'function' ? categorieMenage(menageRetenu(d), typeof cpOf === 'function' ? cpOf(d) : '') : '';
  const precaire = cat === 'tresModeste' || cat === 'precarite' || cat === 'intermediaire' || !!String(d.bonifMotif || '').match(/modeste|précar|intermédiaire/i);
  const cdp = !!((d.pac && d.pac.cdp) || /coup de pouce/i.test(d.bonifMotif || ''));
  const L = [];
  const add = (k, lab, when) => L.push([k, lab, when]);
  // avant travaux
  if (!(d.menage && d.secteur === 'maison')) add('kbis', 'Kbis ou justificatif du bénéficiaire (SIRET, syndicat de copropriété immatriculé)', 'avant');
  add('cadre', 'Cadre de contribution : preuve du rôle actif et incitatif, signée avant le devis', 'avant');
  if (fam === 'pacColl' || fam === 'reseau' || fam === 'froid' || fam === 'calorif') add('vt', 'Rapport de visite technique', 'avant');
  if (fam === 'pacColl') add('ndd', 'Note de dimensionnement du bureau d\'études (déperditions, puissance, taux de couverture)', 'avant');
  if (fam === 'calorif') add('ndd', 'Relevé des points singuliers ou métré du réseau isolé', 'avant');
  if (fam === 'pacColl' && cdp) add('cdpCadre', 'Engagement Coup de pouce Chauffage (offre du signataire de la charte)', 'avant');
  if (bar && /BAR-TH-17[89]|BAR-TH-180/.test(f) && !(d.menage && d.secteur === 'maison')) add('pvAG', 'PV d\'assemblée générale votant les travaux (copropriété)', 'avant');
  if (precaire) add('avisImpo', 'Avis d\'imposition du ménage (catégorie de revenus pour la bonification)', 'avant');
  if (bat) add('surface', 'Justificatif de la surface chauffée, entrepôts et stockage exclus (depuis le 28/11/2026)', 'avant');
  add('devis', 'Devis (même non signé)', 'avant');
  // après travaux
  add('devisSigne', 'Devis signé', 'apres');
  add('facture', 'Facture (mentions de la fiche : marque, référence, performances)', 'apres');
  add('ah', `Attestation sur l'honneur ${f} (partie A de la fiche, signée par le bénéficiaire et le professionnel)`, 'apres');
  if (fam === 'pacColl' || fam === 'equipIndiv') add('ftEquip', 'Fiche technique de l\'équipement (ETAS, puissance, COP)', 'apres');
  if (/BAR-TH-17[12]/.test(f)) { add('agrement', 'Preuve d\'agrément qualité et résilience industrielle de la PAC', 'apres'); add('numSerie', 'Numéros de série des PAC installées sur la preuve de réalisation', 'apres'); }
  if (fam === 'suiviConso') add('miseService', 'Preuve de mise en service du dispositif ou du service de suivi', 'apres');
  if (bar && fam !== 'suiviConso') add('rge', 'Qualification RGE de l\'entreprise qui réalise les travaux', 'apres');
  if (fam === 'pacColl' || fam === 'reseau') add('pv', 'PV de réception des travaux', 'apres');
  if (fam === 'pacColl' || /BAR-TH-17[12]|BAR-EN-|BAT-EN-/.test(f)) add('cofrac', 'Rapport de contrôle COFRAC (contrôle sur site ou par contact)', 'apres');
  return L;
}

// liste des pièces de l'onglet Suivi & pièces
const _docsTableOp = docsTable;
docsTable = function (c) {
  if (!D || famOf(D.fiche) === 'destrat' || !D.fiche) return _docsTableOp.apply(this, arguments);
  const L = docsFor(D, c);
  const html = _docsTableOp.call(this, c); // garde la mise en forme et les boutons « Joindre »
  const tmp = document.createElement('div'); tmp.innerHTML = html;
  const proto = tmp.querySelector('tr'); if (!proto) return html;
  const mk = d => { const st = D.docs[d[0]] || {}; const tr = proto.cloneNode(true);
    tr.innerHTML = proto.innerHTML.replace(/data-b="docs\.[^."]+\.statut"/g, `data-b="docs.${d[0]}.statut"`).replace(/data-up="[^"]*"/g, `data-up="${d[0]}"`);
    tr.children[0].textContent = d[1];
    const sel = tr.querySelector('select'); if (sel) { [...sel.options].forEach(o => o.removeAttribute('selected')); const o = [...sel.options].find(o => o.value === (st.statut || '') || o.textContent === st.statut); if (o) o.setAttribute('selected', ''); }
    const cell = tr.children[2]; if (cell) cell.innerHTML = st.url ? `<a href="${esc(st.url)}" target="_blank" rel="noopener">ouvrir</a>` : '';
    return tr.outerHTML; };
  return `<p class="small muted">Pièces propres à ${esc(D.fiche)}${FAM_LAB[famOf(D.fiche)] ? ', ' + esc(FAM_LAB[famOf(D.fiche)]) : ''}. La fiche officielle et votre délégataire font foi.</p><h3>Avant travaux (pré-validation)</h3><table class="tbl small">${L.filter(d => d[2] === 'avant').map(mk).join('')}</table><h3>Après travaux (dépôt)</h3><table class="tbl small">${L.filter(d => d[2] === 'apres').map(mk).join('')}</table>`;
};

/* ---------- Contrôles d'un dossier hors déstratification ---------- */
const _controlsOp = controls;
controls = function (c) {
  if (!D || famOf(D.fiche) === 'destrat') return _controlsOp.apply(this, arguments);
  const out = [], add = (lvl, t) => out.push({ lvl, t }), decl = D.decl || {}, ndd = decl.ndd || {}, dv = decl.devis || {}, fam = famOf(D.fiche);
  if (!D.fiche) add('bad', 'Fiche CEE non choisie');
  if (!(D.travaux || {}).adresse) add('warn', 'Adresse des travaux non renseignée');
  const kwh = n(D.kwhManuel) || (c.kwh && c.kwh.total) || 0;
  if (D.fiche && !kwh && D.secteur !== 'libre') add('bad', 'kWh cumac de l\'opération non calculés (onglet Devis)');
  if (fam === 'pacColl' && !D.be) add('warn', 'Bureau d\'études non choisi pour la note de dimensionnement');
  const cmp = (lab, a, b, tol) => { if (a === '' || a == null || !b) return; if (Math.abs(n(a) - n(b)) > tol) add('bad', `${lab} : ${fnum(n(a))} déclaré contre ${fnum(n(b))} calculé`); else add('ok', `${lab} cohérent`); };
  cmp('NDD – kWh cumac', ndd.kwh, kwh, 1); cmp('Devis – kWh cumac', dv.kwh, kwh, 1);
  if (fam === 'pacColl' && D.pac) { cmp('NDD – puissance PAC (kW)', ndd.puissance, D.pac.pPac, 1); cmp('Devis – puissance PAC (kW)', dv.puissance, D.pac.pPac, 1); }
  if (dv.primeTTC !== undefined && dv.primeTTC !== '') cmp('Devis – prime CEE TTC', dv.primeTTC, c.fin.primeTTC, 0.01);
  if (ndd.ref || ndd.date) { if (ndd.signeeBE !== true) add('bad', 'Note de dimensionnement non signée par le bureau d\'études'); if (ndd.signeeBenef !== true) add('warn', 'Note de dimensionnement non signée par le bénéficiaire'); }
  const dVT = D.vt && D.vt.date || ((D.suivi.steps || {}).vtrecue || {}).date;
  if (dv.date && dVT && dv.date < dVT) add('bad', `Devis daté du ${frDate(dv.date)}, avant la VT (${frDate(dVT)})`);
  if (dv.date && ndd.date && dv.date < ndd.date) add('bad', `Devis daté du ${frDate(dv.date)}, avant la note de dimensionnement (${frDate(ndd.date)})`);
  if (typeof REG_SUPPR !== 'undefined' && REG_SUPPR[D.fiche]) add('bad', `${D.fiche} est supprimée depuis le ${frDate(REG_SUPPR[D.fiche].eff)}`);
  if (D.annule) add('info', 'Dossier annulé');
  (c.fin.alerts || []).forEach(a => add(a.lvl, a.t));
  const stageAfter = typeof STEPS !== 'undefined' && c.step >= STEPS.findIndex(s => s[0] === 'travaux');
  docsFor(D, c).filter(d => d[2] === 'avant' || stageAfter).forEach(d => { const st = (D.docs[d[0]] || {}).statut; if (st !== 'reçu' && st !== 'na') add('warn', `Pièce manquante : ${d[1]}`); });
  return out;
};
const _tabCtrlOp = tabCtrl;
tabCtrl = function () {
  if (!D || famOf(D.fiche) === 'destrat') return _tabCtrlOp.apply(this, arguments);
  const pac = famOf(D.fiche) === 'pacColl';
  $('#tab').innerHTML = `<div class="two"><div class="card"><h2>Contrôle de cohérence</h2><div data-c="ctrlList">${ctrlHtml(comp())}</div></div>
  <div><div class="card"><h2>Valeurs relevées sur la note de dimensionnement</h2><p class="sub">Recopiez les valeurs de la note : l'outil les compare au dossier.</p>
    <div class="grid g3">${f('decl.ndd.ref', 'Référence')}${f('decl.ndd.date', 'Date', { type: 'date' })}${f('decl.ndd.kwh', 'kWh cumac (si indiqué)', { num: 1 })}${pac ? f('decl.ndd.puissance', 'Puissance PAC (kW)', { num: 1 }) : ''}</div>
    <div class="row" style="margin-top:8px">${f('decl.ndd.signeeBE', 'Signée et tamponnée par le BE', { chk: 1 })}${f('decl.ndd.signeeBenef', 'Signée par le bénéficiaire', { chk: 1 })}</div></div>
  <div class="card"><h2>Valeurs relevées sur le devis</h2>
    <div class="grid g3">${f('decl.devis.num', 'Numéro')}${f('decl.devis.date', 'Date', { type: 'date' })}${f('decl.devis.kwh', 'kWh cumac', { num: 1 })}${pac ? f('decl.devis.puissance', 'Puissance PAC (kW)', { num: 1 }) : ''}${f('decl.devis.primeTTC', 'Prime CEE (TTC)', { num: 1 })}</div></div></div></div>`;
  bindFields();
};

/* ---------- Documents générés ---------- */
const _tabDocsOp = tabDocs;
tabDocs = function () {
  const r = _tabDocsOp.apply(this, arguments);
  if (!D || famOf(D.fiche) === 'destrat') return r;
  // l'attestation de puissance et le pré-dimensionnement sont propres à la déstratification
  $$('#tab button[onclick="printDoc(\'attest\')"], #tab button[onclick="printDoc(\'predim\')"]').forEach(b => { const tr = b.closest('tr'); if (tr) tr.remove(); });
  const tb = [...$$('#tab .card')].find(c => /Documents générés/.test((c.querySelector('h2') || {}).textContent || ''));
  const body = tb && tb.querySelector('tbody');
  if (body && !$('#opPieces')) body.insertAdjacentHTML('afterbegin', `<tr id="opPieces"><td><b>Pièces à réunir pour le dépôt ${esc(D.fiche || '')}</b><div class="small muted">Liste propre à ce dossier, avec l'état de chaque pièce. À cocher avec le client ou à joindre au dossier délégataire.</div></td><td class="r"><button class="btn" type="button" onclick="printDoc('pieces')">Ouvrir</button></td></tr>`);
  return r;
};
const _printOp = printDoc;
printDoc = function (kind) {
  if (!D || famOf(D.fiche) === 'destrat' || (kind !== 'om' && kind !== 'pieces')) return _printOp.apply(this, arguments);
  const E = S.entreprise || {}, fam = famOf(D.fiche), w = window.open('', '_blank'); if (!w) return toast('Autorisez les fenêtres pour ouvrir le document');
  const head = `<div class="hd"><div><b>${esc(E.nom || '')}</b><br>${esc(E.adresse || '')}<br>SIRET ${esc(E.siret || '')}</div><div style="text-align:right">Dossier ${esc(D.ref)}<br>${esc(D.fiche || '')}<br>Édité le ${new Date().toLocaleDateString('fr-FR')}</div></div>`;
  const cl = `<table class="kv"><tr><td>Client</td><td><b>${esc(D.client.raison || '')}</b></td></tr><tr><td>Adresse des travaux</td><td>${esc((D.travaux || {}).adresse || '')}</td></tr><tr><td>Contact sur site</td><td>${esc((D.contact || {}).nom || '')} ${esc((D.contact || {}).tel || '')}</td></tr></table>`;
  let title, body;
  if (kind === 'pieces') {
    const L = docsFor(D, comp()), st = k => ((D.docs || {})[k] || {}).statut, lab = k => st(k) === 'reçu' ? 'Reçu' : st(k) === 'na' ? 'Non applicable' : 'À fournir';
    const tab = w2 => `<table class="kv">${L.filter(d => d[2] === w2).map(d => `<tr><td style="width:70%">${esc(d[1])}</td><td><b>${lab(d[0])}</b></td></tr>`).join('')}</table>`;
    title = 'Pièces à réunir ' + (D.fiche || '');
    body = `${head}<h1>Pièces à réunir pour le dépôt CEE ${esc(D.fiche || '')}</h1><p>${esc(ficheTitre(D.fiche))}</p>${cl}<h2>Avant travaux</h2>${tab('avant')}<h2>Après travaux</h2>${tab('apres')}<p class="muted">Liste indicative établie d'après la fiche et le dossier. La fiche officielle et les exigences du délégataire font foi.</p>`;
  } else {
    const R = {
      pacColl: ['Chaufferie : générateurs existants (marque, modèle, puissance, énergie, année), photo lisible de chaque plaque', 'Régime d\'eau, températures de départ et retour, loi d\'eau, régulation existante', 'Émetteurs (radiateurs, planchers chauffants), nombre de logements ou surface chauffée', 'Eau chaude sanitaire : production collective ou non, ballons, volumes', 'Emplacement possible de la PAC extérieure (toiture ou sol), distances, accès grue, charge admissible', 'Alimentation électrique : TGBT, puissance disponible, longueur de liaison', 'Hydraulique : diamètres, pompes, bouteille de découplage, vase d\'expansion, place en chaufferie', 'Factures de gaz ou de fioul des 3 dernières années si disponibles'],
      equipIndiv: ['Générateur existant (marque, modèle, énergie, puissance), photo de la plaque', 'Surface chauffée, émetteurs, régime d\'eau', 'Emplacement de l\'unité extérieure et du module intérieur', 'Tableau électrique et puissance souscrite', 'Revenus du ménage (avis d\'imposition) pour la bonification'],
      suiviConso: ['Compteurs : Linky ou gaz communicant, numéros PRM / PCE', 'Logement : type, surface, nombre de logements', 'Accès Internet ou réseau mobile pour le dispositif', 'Revenus du ménage si bonification'],
      reseau: ['Sous-station : emplacement, échangeur, comptage', 'Générateur existant remplacé (énergie, puissance)', 'Surface chauffée raccordée, nombre de logements'],
      calorif: ['Relevé des points singuliers (vannes, brides, filtres) par diamètre', 'Longueurs et diamètres des réseaux non isolés', 'Local non chauffé : chaufferie, sous-sol, sous-station', 'Photos avant travaux'],
      froid: ['Groupe froid : compresseurs, puissance frigorifique, fluide', 'Condenseur, régulation existante, pression de condensation', 'Besoins de chaleur à proximité pour la récupération'],
      isolation: ['Surfaces à isoler et leur nature', 'Isolant existant, épaisseurs', 'Accès et contraintes de chantier'],
      autre: ['Équipement ou installation existante concernée par l\'opération', 'Mesures et photos utiles au dimensionnement']
    }[fam] || [];
    title = 'Ordre de mission – visite technique';
    body = `${head}<h1>Ordre de mission – Visite technique ${esc(vtObjet())}</h1>${cl}
      <table class="kv"><tr><td>Intervenant</td><td>${esc(D.vt && D.vt.assignee || '')}</td></tr><tr><td>Date prévue</td><td>${esc(frDate(D.vt && D.vt.datePrevue))}</td></tr><tr><td>Fiche</td><td>${esc(D.fiche || '')} ${esc(ficheTitre(D.fiche))}</td></tr></table>
      ${D.vt && D.vt.instructions ? `<h2>Consignes</h2><p>${esc(D.vt.instructions)}</p>` : ''}
      <h2>Relevés attendus</h2><ul>${R.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
      <h2>Photos</h2><ul><li>Façade et accès, local technique, chaque équipement concerné et sa plaque signalétique</li></ul>
      <p class="muted">Contact bureau : ${esc(E.contact || '')} ${esc(E.tel || '')} ${esc(E.email || '')}</p>`;
  }
  w.document.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${esc(title)}</title><style>body{font:14px/1.5 -apple-system,Segoe UI,Roboto,sans-serif;color:#111;max-width:800px;margin:24px auto;padding:0 20px}h1{font-size:20px}h2{font-size:16px;margin-top:20px}.hd{display:flex;justify-content:space-between;gap:20px;border-bottom:2px solid #333;padding-bottom:10px;margin-bottom:16px;font-size:12px}table.kv{width:100%;border-collapse:collapse;margin:8px 0}table.kv td{border:1px solid #ccc;padding:6px 8px;vertical-align:top}.muted{color:#555;font-size:12px}@media print{body{margin:0}}</style></head><body>${body}</body></html>`);
  w.document.close();
};

/* ---------- Visite technique : pas de formulaire déstrat pour une autre opération ---------- */
if (typeof tabVT === 'function') {
  const _tvOp = tabVT;
  tabVT = async function () {
    const r = await _tvOp.apply(this, arguments);
    if (!D || !D.fiche || famOf(D.fiche) === 'destrat') return r;
    const ok = typeof formsFor === 'function' && formsFor(D).some(x => x.crm && x.statut === 'actif' && !/destrat/.test(x.id));
    const card = [...$$('#tab .card')].find(c => /Lien pour le technicien/.test((c.querySelector('h2') || {}).textContent || ''));
    if (card && !ok && !card.querySelector('#opNoForm')) {
      const keep = card.querySelector('h2');
      card.innerHTML = ''; card.appendChild(keep);
      keep.textContent = 'Visite par un technicien';
      card.insertAdjacentHTML('beforeend', `<div class="alert info" id="opNoForm">Le formulaire de visite en ligne du CRM est celui de la déstratification : il ne convient pas à ${esc(D.fiche)}. Pour cette opération, envoyez l'ordre de mission (onglet Documents) et joignez ou importez le rapport ci-dessus.</div>
        <div class="row"><button class="btn" type="button" onclick="printDoc('om')">Ouvrir l'ordre de mission ${esc(D.fiche)}</button></div>`);
    }
    return r;
  };
}
