/* ---------- Mentions des fiches CEE sur les devis et dans le catalogue, trame de note de dimensionnement ----------
   Chaque fiche impose des mentions sur la preuve de réalisation (devis, facture) : marque, référence, performances…
   FICHE_MENTIONS les donne pour les fiches suivies ; pour toutes les autres, les mentions communes et un renvoi à la
   rubrique « Preuve de réalisation » de la fiche officielle. Les valeurs connues du dossier sont reprises. */
const MENTIONS_COMMUNES = [
  'Identité et adresse du bénéficiaire, adresse des travaux',
  'Date du devis, antérieure au début des travaux et postérieure à l\'engagement du rôle actif et incitatif',
  'Référence de la fiche CEE et intitulé de l\'opération',
  'Montant de la prime CEE et nom de l\'organisme qui la verse (obligé ou délégataire)'
];
// [mention, clé de valeur facultative]
const FICHE_MENTIONS = {
  'BAR-TH-171': [['Mise en place d\'une pompe à chaleur air/eau, marque et référence', 'pac'], ['Type d\'application : basse température ou moyenne / haute température', 'app'], ['Usage : chauffage seul, ou chauffage et eau chaude sanitaire', 'usage'], ['Efficacité énergétique saisonnière (ETAS, règlement 813/2013, climat moyen) selon l\'application', 'etas'], ['Présence d\'un régulateur et sa classe (IV à VIII)', 'regul'], ['Système déporté d\'eau chaude sanitaire le cas échéant : mise en place, marque et référence (même marque que la PAC)'], ['Numéro d\'agrément qualité et résilience industrielle (bonification)', 'agr'], ['Surface habitable chauffée par la PAC', 'surface'], ['Qualification RGE de l\'entreprise (chauffage, et eau chaude si la PAC la produit)', 'rge']],
  'BAR-TH-172': [['Mise en place d\'une pompe à chaleur eau/eau ou eau glycolée/eau, marque et référence', 'pac'], ['Type d\'application : basse température ou moyenne / haute température', 'app'], ['Usage : chauffage seul, ou chauffage et eau chaude sanitaire', 'usage'], ['Efficacité énergétique saisonnière (ETAS, règlement 813/2013, climat moyen)', 'etas'], ['Présence d\'un régulateur et sa classe', 'regul'], ['Numéro d\'agrément qualité et résilience industrielle (bonification)', 'agr'], ['Surface habitable chauffée par la PAC', 'surface'], ['Qualification RGE de l\'entreprise', 'rge']],
  'BAR-TH-179': [['Mise en place d\'une ou plusieurs PAC collectives air/eau, marque et référence', 'pacColl'], ['Puissance thermique nominale de chaque PAC et puissance totale de la chaufferie après travaux', 'pColl'], ['ETAS selon l\'application de température (ou COP selon la fiche)', 'etasColl'], ['Usage : chauffage, ou chauffage et eau chaude sanitaire'], ['Nombre de logements desservis', 'nbApp'], ['Générateurs conservés en appoint le cas échéant (hybridation)']],
  'BAR-TH-180': [['Mise en place d\'une ou plusieurs PAC collectives eau/eau ou eau glycolée/eau, marque et référence', 'pacColl'], ['Puissance thermique nominale et puissance totale de la chaufferie après travaux', 'pColl'], ['ETAS selon l\'application de température (ou COP selon la fiche)', 'etasColl'], ['Usage : chauffage, ou chauffage et eau chaude sanitaire'], ['Nombre de logements desservis', 'nbApp']],
  'BAT-TH-163': [['Mise en place d\'une ou plusieurs PAC air/eau, marque et référence', 'pacColl'], ['Puissance thermique nominale et puissance totale après travaux', 'pColl'], ['ETAS ou COP selon la fiche', 'etasColl'], ['Secteur d\'activité et surface chauffée (entrepôts et stockage exclus)', 'surfColl'], ['Usage : chauffage, ou chauffage et eau chaude sanitaire']],
  'BAT-TH-164': [['Mise en place d\'une ou plusieurs PAC eau/eau ou eau glycolée/eau, marque et référence', 'pacColl'], ['Puissance thermique nominale et puissance totale après travaux', 'pColl'], ['ETAS ou COP selon la fiche', 'etasColl'], ['Secteur d\'activité et surface chauffée (entrepôts et stockage exclus)', 'surfColl']],
  'BAT-TH-142': [['Mise en place de déstratificateurs d\'air carénés, marque et référence'], ['Nombre d\'appareils et débit unitaire'], ['Hauteur du local et volume traité'], ['Puissance nominale du système de chauffage convectif ou radiatif'], ['Surface chauffée hors entrepôts et stockage']],
  'IND-BA-110': [['Mise en place de déstratificateurs d\'air carénés, marque et référence'], ['Nombre d\'appareils et débit unitaire'], ['Hauteur du local et volume traité'], ['Puissance nominale du système de chauffage convectif ou radiatif']],
  'BAR-TH-161': [['Isolation de points singuliers d\'un réseau de chauffage ou d\'eau chaude sanitaire'], ['Nombre de points isolés par type (vanne, bride, filtre…) et par diamètre'], ['Marque et référence des isolants (housses ou matelas)'], ['Température du fluide et local non chauffé où se trouvent les points']],
  'BAR-EN-101': [['Isolation de combles ou de toitures, surface isolée'], ['Marque et référence de l\'isolant, épaisseur'], ['Résistance thermique R de l\'isolant (au moins 7 m².K/W en combles perdus, 6 en rampants)']],
  'BAR-EN-102': [['Isolation des murs, surface isolée'], ['Marque et référence de l\'isolant, épaisseur'], ['Résistance thermique R (au moins 3,7 m².K/W)']],
  'BAR-EN-103': [['Isolation d\'un plancher bas, surface isolée'], ['Marque et référence de l\'isolant, épaisseur'], ['Résistance thermique R (au moins 3 m².K/W)']],
  'BAR-TH-148': [['Mise en place d\'un chauffe-eau thermodynamique, marque et référence'], ['Efficacité énergétique pour le chauffage de l\'eau et profil de soutirage'], ['Capacité du ballon']],
  'BAR-TH-129': [['Mise en place d\'une pompe à chaleur air/air, marque et référence'], ['Coefficient de performance saisonnier (SCOP) et puissance']],
  'BAR-EQ-115': [['Mise en place d\'un dispositif d\'affichage et d\'interprétation des consommations, marque et référence'], ['Énergies suivies (électricité, gaz) et service associé'], ['Type de logement et surface habitable']],
  'BAR-SE-106': [['Service de suivi des consommations : énergie suivie, durée du service'], ['Type de logement']],
  'BAT-TH-134': [['Mise en place d\'un système de régulation haute pression flottante, marque et référence'], ['Puissance électrique des compresseurs concernés'], ['Fluide frigorigène et type d\'installation']],
  'IND-UT-116': [['Mise en place d\'un système de régulation haute pression flottante, marque et référence'], ['Puissance électrique des compresseurs concernés']],
  'BAR-TH-137': [['Raccordement à un réseau de chaleur, nom du réseau'], ['Puissance souscrite ou de la sous-station'], ['Surface chauffée ou nombre de logements raccordés']],
  'BAT-TH-127': [['Raccordement à un réseau de chaleur, nom du réseau'], ['Puissance de la sous-station'], ['Surface chauffée raccordée (entrepôts et stockage exclus)']]
};
function mentionVals(d) {
  const P = d.pacIndiv || {}, s = P.sel || {}, pc = d.pac || {}, temp = P.temp || 'mt', E = (typeof S !== 'undefined' && S.entreprise) || {};
  return {
    pac: s.marque ? [s.marque, s.gamme, s.modele, s.ref].filter(Boolean).join(' ') : '',
    app: P.sel ? (temp === 'bt' ? 'basse température' : 'moyenne / haute température') : '',
    usage: s.usages || '', etas: s.marque ? (temp === 'bt' ? s.etas35 : s.etas55) + ' %' : '',
    regul: P.regulClasse ? 'classe ' + P.regulClasse : '', agr: s.agr || '', surface: P.surface ? P.surface + ' m²' : '', rge: E.rge || '',
    pacColl: pc.produit || '', pColl: pc.pPac ? pc.pPac + ' kW PAC' + (pc.pChauff ? ', ' + pc.pChauff + ' kW au total' : '') : '', etasColl: pc.etas ? pc.etas + ' %' : '', nbApp: pc.nbApp || '', surfColl: pc.surface ? pc.surface + ' m²' : ''
  };
}
function mentionsOf(d) {
  const f = d.fiche || ''; const L = FICHE_MENTIONS[f]; const v = mentionVals(d);
  const spec = L ? L.map(([t, k]) => ({ t, v: k ? v[k] || '' : '', k })) : [{ t: `Caractéristiques exigées par la rubrique « Preuve de réalisation » de la fiche ${f} : marque, référence et performances de l'équipement ou du matériau` }];
  return { communes: MENTIONS_COMMUNES, spec, connue: !!L };
}

/* ---------- Devis : bloc « Mentions de la fiche » dans l'onglet et sur le devis imprimé ---------- */
function mentionsCard(d) {
  if (!d.fiche || (typeof isDestrat === 'function' && isDestrat(d.fiche))) return '';
  const m = mentionsOf(d), miss = m.spec.filter(x => x.k && !x.v).length;
  return `<div class="card" id="mtCard"><h2>Mentions obligatoires ${esc(d.fiche)}</h2><p class="sub">À faire figurer sur le devis et la facture (preuve de réalisation). Elles sont imprimées sous la ligne CEE du devis, avec les valeurs du dossier.${m.connue ? '' : ' Fiche sans liste détaillée dans le CRM : reportez-vous à la fiche officielle.'}</p>
    <ul class="mtl">${m.spec.map(x => `<li>${x.v ? '<span class="pill g">renseigné</span>' : x.k ? '<span class="pill w">à compléter</span>' : '<span class="pill">à vérifier</span>'} ${esc(x.t)}${x.v ? ` : <b>${esc(x.v)}</b>` : ''}</li>`).join('')}</ul>
    ${/BAR-TH-17[12]/.test(d.fiche) ? `<div class="grid g3"><label class="f">Classe du régulateur${sel('mtRegul', [['', '—'], ['IV', 'IV'], ['V', 'V'], ['VI', 'VI'], ['VII', 'VII'], ['VIII', 'VIII']], (d.pacIndiv || {}).regulClasse || '')}</label></div>` : ''}
    <details><summary class="small">Mentions communes à tous les devis CEE</summary><ul class="small">${m.communes.map(t => `<li>${esc(t)}</li>`).join('')}</ul></details>
    ${miss ? `<p class="small muted">${miss} valeur(s) à compléter dans le dossier.</p>` : ''}</div>`;
}
if (typeof dpLots === 'function') {
  const _dpLM = dpLots;
  dpLots = function (d) {
    const r = _dpLM.apply(this, arguments);
    if (!d || !d.fiche || (typeof isDestrat === 'function' && isDestrat(d.fiche)) || !r.cee.length) return r;
    const m = mentionsOf(d);
    const txt = 'Mentions de la fiche ' + d.fiche + ' :\n' + m.spec.map(x => '– ' + x.t + (x.v ? ' : ' + x.v : '')).join('\n');
    r.cee = r.cee.map((l, i) => i === r.cee.length - 1 ? Object.assign({}, l, { designation: (l.designation ? l.designation + '\n' : '') + txt }) : l);
    return r;
  };
}

/* ---------- BAR-TH-171 : forfait de la fiche (vA78.4, opérations engagées depuis le 01/01/2026) ----------
   Montant de base selon le logement et l'ETAS (palier à 140 %), × facteur de surface × facteur de zone. */
const F171 = {
  appartement: { base: [[140, 58900], [111, 48700]], surf: [[60, 1], [35, 0.7], [0, 0.5]] },
  maison: { base: [[140, 109200], [111, 90900]], surf: [[90, 1], [70, 0.7], [0, 0.5]] },
  zone: { H1: 1.2, H2: 1, H3: 0.7 }
};
function forfait171(logement, etas, surface, zone) {
  const T = F171[logement]; if (!T || !n(etas) || !n(surface) || !F171.zone[zone]) return null;
  const b = T.base.find(([min]) => n(etas) >= min); if (!b) return { k: 0, motif: 'ETAS sous 111 % : opération non éligible' };
  const fs = T.surf.find(([min]) => n(surface) >= min)[1], fz = F171.zone[zone];
  return { k: Math.round(b[1] * fs * fz), base: b[1], palier: b[0], fs, fz };
}
function f171Card(d) {
  const P = d.pacIndiv = d.pacIndiv || {}, s = P.sel || {}, temp = P.temp || 'mt';
  const etas = P.etasManuel || (s.marque ? (temp === 'bt' ? s.etas35 : s.etas55) : '');
  const zone = (d.travaux || {}).zone || (typeof CEE !== 'undefined' ? CEE.zoneOf(CEE.depFromCP(cpOf(d))) : '');
  const log = P.logement || 'maison', r = forfait171(log, etas, P.surface, zone);
  const etasN = n(etas), bt = temp === 'bt';
  return `<div class="card" id="f171Card"><h2>Forfait BAR-TH-171 (version A78.4)</h2>
    <p class="sub">Montant de base selon l'ETAS, avec un palier à 140 % : ${log === 'maison' ? '90 900 kWh cumac de 111 à 140 %, 109 200 au-delà' : '48 700 kWh cumac de 111 à 140 %, 58 900 au-delà'} ; × facteur de surface × facteur de zone (H1 1,2, H2 1, H3 0,7).</p>
    <div class="grid g3"><label class="f">Logement${sel('f1Log', [['maison', 'Maison individuelle'], ['appartement', 'Appartement']], log)}</label>
      <label class="f">Surface habitable chauffée par la PAC (m²)<input id="f1S" inputmode="decimal" value="${esc(P.surface || '')}"></label>
      <label class="f">ETAS ${bt ? '35' : '55'} °C (%)<input id="f1E" inputmode="decimal" value="${esc(etas || '')}" placeholder="repris de la PAC choisie"></label>
      <label class="f">Zone climatique<input value="${esc(zone || '')}" readonly></label></div>
    ${etasN && etasN < 140 && etasN >= 111 ? `<div class="alert info small">ETAS de ${etasN} % : palier 111 à 140 %. Une PAC à 140 % ou plus donnerait ${fnum(Math.round((F171[log].base[0][1] - F171[log].base[1][1]) * (r ? r.fs * r.fz : 1)))} kWh cumac de plus avant bonification.</div>` : ''}
    ${etasN && bt && etasN < 126 ? '<div class="alert bad small">Basse température : ETAS 35 °C d\'au moins 126 % exigé.</div>' : ''}
    ${r ? (r.k ? `<p>Forfait : ${fnum(r.base)} (palier ${r.palier === 140 ? '≥ 140 %' : '111 à 140 %'}) × ${String(r.fs).replace('.', ',')} × ${String(r.fz).replace('.', ',')} = <b>${fnum(r.k)} kWh cumac</b> avant bonification. <button class="btn s p" type="button" id="f1Apply">Reporter dans le dossier</button></p>` : `<div class="alert bad small">${esc(r.motif)}</div>`) : '<p class="small muted">Renseignez la surface et l\'ETAS pour calculer le forfait.</p>'}
    <p class="small muted">Surface = pièces équipées d'un émetteur alimenté par la PAC. Application basse température : plancher, plafond, mur chauffant ou ventilo-convecteurs ; moyenne ou haute température pour les autres émetteurs, ou si la PAC produit l'eau chaude sanitaire.</p></div>`;
}

/* ---------- Trame de note de dimensionnement ---------- */
function trameNDD() {
  const d = D, f = d.fiche || '', P = d.pacIndiv || {}, s = P.sel || {}, pc = d.pac || {}, site = pc.site || {}, t = d.travaux || {}, c = d.client || {}, E = S.entreprise || {};
  const indiv = /BAR-TH-17[12]/.test(f), coll = /BAR-TH-1(79|80)|BAT-TH-16[34]/.test(f);
  const tb = t.tbase ?? site.tbase ?? '';
  const L = (lab, v) => `<tr><td>${lab}</td><td>${v ? esc(v) : '<span class="blank"></span>'}</td></tr>`;
  const rooms = indiv ? `<h2>3. Déperditions par pièce desservie à T = Tbase</h2><p class="muted">Calcul des pièces chauffées par la PAC uniquement, sans tenir compte des autres générateurs (exigence de la fiche).</p>
    <table class="grid"><thead><tr><th>Pièce</th><th>Surface (m²)</th><th>Volume (m³)</th><th>Émetteur</th><th>Déperditions (W)</th></tr></thead><tbody>${Array.from({ length: 9 }, () => '<tr><td></td><td></td><td></td><td></td><td></td></tr>').join('')}<tr><td><b>Total</b></td><td></td><td></td><td></td><td></td></tr></tbody></table>
    <table class="kv">${L('Méthode de calcul (NF EN 12831, méthode simplifiée, logiciel…)', '')}${L('Température intérieure de consigne', '19 °C')}${L('Déperditions totales à Tbase (kW)', '')}</table>` :
    `<h2>3. Besoins et déperditions</h2><table class="kv">${L('Déperditions du bâtiment à Tbase (kW)', site.besoin || '')}${L('Méthode (calcul, calage sur consommations, DJU)', site.besoinSrc || '')}${L('Consommations des 3 dernières années (MWh)', '')}${L('Régime d\'eau de dimensionnement', site.regime ? site.regime + ' °C' : '')}${L('Production d\'eau chaude sanitaire', '')}</table>`;
  const gen = indiv ? `<h2>4. Pompe à chaleur proposée</h2><table class="kv">${L('Marque, modèle, référence', [s.marque, s.gamme, s.modele, s.ref].filter(Boolean).join(' '))}${L('Numéro d\'agrément qualité et résilience industrielle', s.agr || '')}${L('Référence EPREL', s.eprel || '')}${L('Application', P.sel ? ((P.temp || 'mt') === 'bt' ? 'Basse température (35 °C)' : 'Moyenne / haute température (55 °C)') : '')}${L('ETAS (climat moyen)', s.marque ? ((P.temp || 'mt') === 'bt' ? s.etas35 : s.etas55) + ' %' : '')}${L('Puissance calorifique de la PAC à Tbase, documentation du fabricant (kW)', '')}${L('Appoint électrique intégré (kW)', '')}${L('Régulateur et classe', P.regulClasse ? 'classe ' + P.regulClasse : '')}${L('Eau chaude sanitaire : par la PAC ou système déporté (même marque)', s.usages || '')}</table>
    <h2>5. Comparaison puissance / déperditions</h2><table class="kv">${L('Puissance PAC à Tbase / déperditions à Tbase', '')}${L('Taux de couverture à Tbase (%)', '')}${L('Température de bivalence (°C)', '')}${L('Conclusion : la PAC installée respecte les préconisations de la présente note', '')}</table>`
    : `<h2>4. Installation proposée</h2><table class="kv">${L('PAC : marque, modèle, nombre', [pc.produit, pc.nb ? '× ' + pc.nb : ''].filter(Boolean).join(' '))}${L('Puissance thermique PAC à Tbase (kW)', pc.pPac || '')}${L('Puissance totale de la chaufferie après travaux (kW)', pc.pChauff || '')}${L('ETAS / COP', pc.etas ? pc.etas + ' %' : '')}${L('Générateurs conservés en appoint', '')}${L('Taux de couverture et facteur R', '')}${L('Emplacement (toiture, sol), charge en fonctionnement', '')}${L('Hydraulique : ballon tampon, découplage, régulation', '')}</table>`;
  const body = `<div class="hd"><div><b>${esc(E.nom || '')}</b><br>${esc(E.adresse || '')}<br>${E.rge ? 'Qualification ' + esc(E.rge) : ''}</div><div style="text-align:right">Dossier ${esc(d.ref || '')}<br>${esc(f)}<br>Édité le ${new Date().toLocaleDateString('fr-FR')}</div></div>
    <h1>Note de dimensionnement ${esc(f)}</h1><p>${esc(typeof ficheTitre === 'function' ? ficheTitre(f) : '')}</p>
    <h2>1. Bénéficiaire et logement</h2><table class="kv">${L('Bénéficiaire', c.raison || '')}${L('Adresse des travaux', t.adresse || '')}${L(indiv ? 'Type de logement' : 'Type de bâtiment', indiv ? (P.logement === 'appartement' ? 'Appartement' : 'Maison individuelle') : d.typologie || '')}${L(indiv ? 'Surface habitable chauffée par la PAC (m²)' : 'Surface chauffée ou nombre de logements', indiv ? P.surface || '' : (pc.surface || pc.nbApp || ''))}${L('Année de construction', '')}</table>
    <h2>2. Données climatiques</h2><table class="kv">${L('Zone climatique', t.zone || '')}${L('Altitude (m)', t.altitude || '')}${L('Température extérieure de base Tbase (°C)', tb === '' ? '' : String(tb))}</table>
    ${rooms}${gen}
    <h2>${indiv ? '6' : '5'}. Générateur existant remplacé</h2><table class="kv">${L('Énergie (charbon, fioul, gaz)', '')}${L('Marque, modèle, puissance', '')}</table>
    <h2>${indiv ? '7' : '6'}. Remise et signatures</h2><table class="kv">${L('Note remise au bénéficiaire le (à l\'engagement de l\'opération)', '')}${L('Mise à jour à l\'achèvement des travaux le (si modification)', '')}</table>
    <div class="sig"><div>Le professionnel<br><br>Nom, date, signature et cachet</div><div>Le bénéficiaire<br><br>Nom, date, signature</div></div>
    <p class="muted">${indiv ? 'Exigence de la fiche : comparer la puissance du générateur aux déperditions calculées à Tbase pour les pièces desservies, sans tenir compte des autres générateurs ; la PAC installée respecte les préconisations de la note, remise au bénéficiaire à l\'engagement. Pièce à archiver avec la qualification du professionnel et la fiche d\'information produit.' : 'Note établie par le bureau d\'études. La fiche officielle et le délégataire font foi sur son contenu.'}</p>`;
  const w = window.open('', '_blank'); if (!w) return toast('Autorisez les fenêtres pour ouvrir la trame');
  w.document.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Note de dimensionnement ${esc(f)}</title><style>body{font:13px/1.45 -apple-system,Segoe UI,Roboto,sans-serif;color:#111;max-width:800px;margin:24px auto;padding:0 20px}h1{font-size:20px;margin:8px 0 2px}h2{font-size:14px;margin:18px 0 6px}.hd{display:flex;justify-content:space-between;gap:20px;border-bottom:2px solid #333;padding-bottom:8px;font-size:11px}table{width:100%;border-collapse:collapse;margin:4px 0}td,th{border:1px solid #bbb;padding:5px 7px;vertical-align:top;text-align:left}table.kv td:first-child{width:52%;color:#333}table.grid td{height:22px}.blank{display:inline-block;min-width:160px}.muted{color:#555;font-size:11px}.sig{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:16px}.sig div{border:1px solid #bbb;min-height:90px;padding:8px}@media print{body{margin:0}}</style></head><body>${body}</body></html>`);
  w.document.close();
}

/* ---------- Branchements ---------- */
if (typeof tabDevis === 'function') {
  const _tdM = tabDevis;
  tabDevis = async function () {
    await _tdM.apply(this, arguments);
    if (!D || !D.fiche) return;
    const host = $('#piCard') || $('#bnCard') || $('#pacCard') || $('#mdOp');
    if (D.fiche === 'BAR-TH-171' && !$('#f171Card') && host) {
      const corr = $('#piCorr'); (corr || host).insertAdjacentHTML('beforebegin', f171Card(D));
      const P = D.pacIndiv;
      const on = (id, fn) => { const el = $('#' + id); if (el) el.onchange = () => { fn(el.value); dirtyD(); tabDevis(); }; };
      on('f1Log', v => P.logement = v); on('f1S', v => P.surface = v); on('f1E', v => P.etasManuel = v);
      const ap = $('#f1Apply'); if (ap) ap.onclick = () => { const s = P.sel || {}, etas = P.etasManuel || ((P.temp || 'mt') === 'bt' ? s.etas35 : s.etas55); const zone = (D.travaux || {}).zone || CEE.zoneOf(CEE.depFromCP(cpOf(D))); const r = forfait171(P.logement || 'maison', etas, P.surface, zone); if (!r || !r.k) return; D.kwhBase = String(r.k); if (typeof syncKwh === 'function') syncKwh(D); if (typeof refreshCeeLine === 'function') refreshCeeLine(); dirtyD(); toast('Forfait reporté : ' + fnum(r.k) + ' kWh cumac'); tabDevis(); };
    }
    if (!$('#mtCard')) { const last = [...$$('#tab .card')].pop(); const h = mentionsCard(D); if (h && last) last.insertAdjacentHTML('afterend', h); }
    const rg = $('#mtRegul'); if (rg) rg.onchange = () => { (D.pacIndiv = D.pacIndiv || {}).regulClasse = rg.value; dirtyD(); tabDevis(); };
  };
}
if (typeof tabDocs === 'function') {
  const _tdocM = tabDocs;
  tabDocs = function () {
    const r = _tdocM.apply(this, arguments);
    if (!D || !/BAR-TH-17[129]|BAR-TH-180|BAT-TH-16[34]/.test(D.fiche || '')) return r;
    const tb = [...$$('#tab .card')].find(c => /Documents générés/.test((c.querySelector('h2') || {}).textContent || ''));
    const body = tb && tb.querySelector('tbody');
    if (body && !$('#nddTrame')) body.insertAdjacentHTML('afterbegin', `<tr id="nddTrame"><td><b>Trame de note de dimensionnement ${esc(D.fiche)}</b><div class="small muted">Reprend ce que la fiche exige (déperditions à Tbase des pièces desservies, puissance de la PAC, préconisations, remise au bénéficiaire), préremplie avec le dossier.</div></td><td class="r"><button class="btn" type="button" onclick="trameNDD()">Ouvrir</button></td></tr>`);
    return r;
  };
}
// Catalogue : onglet « Mentions des fiches »
if (typeof renderCatalogue === 'function') {
  const _rcM = renderCatalogue;
  renderCatalogue = async function () {
    if (typeof CQ !== 'undefined' && CQ.tab === 'mentions') {
      await _rcM.apply(this, arguments);
      const nav = $('#app nav.tabs'); if (!nav) return;
      let x = nav.nextElementSibling; while (x) { const nx = x.nextElementSibling; x.remove(); x = nx; }
      const q = (CQ.mtq || '').toLowerCase(), lab = f => (typeof ficheLab === 'function' ? ficheLab(f) : '') || '';
      const all = typeof allFicheCodes === 'function' ? allFicheCodes() : Object.keys(FICHE_MENTIONS);
      const rows = all.filter(f => !q || (f + ' ' + lab(f)).toLowerCase().includes(q)).map(f => { const L = FICHE_MENTIONS[f]; return `<tr><td class="nw"><b>${esc(f)}</b></td><td>${esc(lab(f))}</td><td>${L ? `<ul class="small" style="margin:0;padding-left:16px">${L.map(m => `<li>${esc(m[0])}</li>`).join('')}</ul>` : '<span class="small muted">Rubrique « Preuve de réalisation » de la fiche officielle : marque, référence et performances exigées.</span>'}</td></tr>`; }).join('');
      nav.insertAdjacentHTML('afterend', `<div id="mtCat"><p class="sub" style="margin-top:var(--space-3)">Mentions à faire figurer sur les devis et les factures, fiche par fiche : à reprendre dans la désignation des produits. Communes à toutes les fiches : ${MENTIONS_COMMUNES.map(esc).join(' ; ')}.</p><label class="f" style="max-width:340px">Rechercher une fiche<input id="mtQ" type="search" value="${esc(CQ.mtq || '')}"></label><div style="overflow-x:auto"><table class="tbl small"><thead><tr><th>Fiche</th><th>Intitulé</th><th>Mentions de la preuve de réalisation</th></tr></thead><tbody>${rows}</tbody></table></div></div>`);
      const mq = $('#mtQ'); mq.oninput = () => { clearTimeout(mq._t); mq._t = setTimeout(() => { CQ.mtq = mq.value; renderCatalogue().then(() => { const y = $('#mtQ'); y.focus(); y.setSelectionRange(y.value.length, y.value.length); }); }, 300); };
      addMtTab(); return;
    }
    await _rcM.apply(this, arguments);
    addMtTab();
  };
}
function addMtTab() {
  const nav = $('#app nav.tabs'); if (!nav) return;
  if (!nav.querySelector('[data-ctab=mentions]')) nav.insertAdjacentHTML('beforeend', '<a href="#/catalogue" data-ctab="mentions">Mentions des fiches</a>');
  const a = nav.querySelector('[data-ctab=mentions]'); a.classList.toggle('on', CQ.tab === 'mentions');
  a.onclick = e => { e.preventDefault(); CQ.tab = 'mentions'; renderCatalogue(); };
}
// catalogue de l'opération (onglet Devis) : rappel des mentions à reprendre dans la désignation
document.head.insertAdjacentHTML('beforeend', `<style>
.mtl{list-style:none;margin:0 0 var(--space-2);padding:0;display:grid;gap:6px;font-size:14px}
.mtl .pill{margin-right:4px}
</style>`);

/* ---------- Catalogue : onglet « PAC agréées ADEME » (liste officielle en direct + fiche EPREL) ---------- */
const CA = { q: '', type: 'air', rows: [], total: 0, open: null, ep: {} };
async function catAdeme() {
  const nav = $('#app nav.tabs'); if (!nav) return;
  let x = nav.nextElementSibling; while (x) { const nx = x.nextElementSibling; x.remove(); x = nx; }
  const etat = CA.loading ? '<p class="small muted">Recherche dans la liste ADEME…</p>' : CA.err ? `<div class="alert bad small">${esc(CA.err)}</div>` : '';
  const T = (c, k) => { const e = CA.ep[CA.open] || {}; return `<td class="r">${e['seasonalSpaceHeatingEnergyEfficiency' + c + k] ?? '—'} %</td>`; };
  const P = (c, k) => { const e = CA.ep[CA.open] || {}; return `<td class="r">${e['ratedHeatOutput' + c + k] ?? '—'} kW</td>`; };
  const detail = r => { const e = CA.ep[r.eprel]; if (!r.eprel) return '<div class="small muted">Pas de référence EPREL dans la liste ADEME.</div>'; if (!e) return '<div class="small muted">Lecture de la fiche EPREL…</div>'; if (e.err) return `<div class="small muted">Fiche EPREL indisponible : ${esc(e.err)}</div>`;
    return `<table class="tbl small"><thead><tr><th>Climat (T de conception)</th><th class="r">ETAS 35 °C</th><th class="r">ETAS 55 °C</th><th class="r">Prated 35 °C</th><th class="r">Prated 55 °C</th></tr></thead><tbody>
      <tr><td>Moyen, référence CEE (−10 °C)</td>${T('Average', '35')}${T('Average', '55')}${P('Average', '35')}${P('Average', '55')}</tr><tr><td>Froid (−22 °C)</td>${T('Cold', '35')}${T('Cold', '55')}${P('Cold', '35')}${P('Cold', '55')}</tr><tr><td>Chaud (+2 °C)</td>${T('Warm', '35')}${T('Warm', '55')}${P('Warm', '35')}${P('Warm', '55')}</tr></tbody></table>
      <p class="small">Classes ${esc(String(e.energyClass55 || '').replace(/P/g, '+'))} à 55 °C, ${esc(String(e.energyClass35 || '').replace(/P/g, '+'))} à 35 °C${e.noise ? ` · bruit intérieur ${e.noise} dB(A)` : ''}${e.outdoorNoise ? `, extérieur ${e.outdoorNoise} dB(A)` : ''}${e.waterHeatingEnergyEfficiency ? ` · ECS ${e.waterHeatingEnergyEfficiency} %, profil ${esc(e.loadProfile || '')}` : ''} · <a href="${esc(e.fiche)}" target="_blank" rel="noopener">fiche EPREL</a></p>`; };
  const rows = CA.rows.map((r, i) => `<tr><td><b>${esc([r.marque, r.gamme].filter(Boolean).join(' '))}</b><div>${esc(r.modele || '')}</div><div class="muted">${esc(r.ref || '')}</div></td><td class="nw">${esc(r.agr || '')}${r.transitoire ? '<div><span class="pill w">transitoire</span></div>' : ''}</td><td>${esc(r.type || '')}<div class="muted">${esc(r.fluide || '')}</div></td><td class="r nw">${r.p35 ?? '—'} / ${r.p55 ?? '—'} kW</td><td class="r nw">${r.etas35 ?? '—'} / ${r.etas55 ?? '—'} %${n(r.etas55) >= 140 ? '<div><span class="pill g">palier 140 % à 55 °C</span></div>' : n(r.etas35) >= 140 ? '<div><span class="pill i">palier 140 % à 35 °C seulement</span></div>' : ''}</td><td class="r nw">${r.scop35 ?? '—'} / ${r.scop55 ?? '—'}</td><td class="small">${esc(r.pays || '')}</td>
    <td class="r nw"><button class="btn s" type="button" data-caopen="${i}">${CA.open === r.eprel && r.eprel ? 'Masquer' : 'EPREL'}</button>${D && D.devis ? ` <button class="btn s p" type="button" data-caadd="${i}">Ajouter au devis</button>` : ''}</td></tr>${CA.open && CA.open === r.eprel ? `<tr><td colspan="8">${detail(r)}</td></tr>` : ''}`).join('');
  nav.insertAdjacentHTML('afterend', `<div id="caAdeme"><p class="sub" style="margin-top:var(--space-3)">Liste officielle des pompes à chaleur agréées qualité et résilience industrielle, tenue par l'ADEME et mise à jour chaque mois (data.ademe.fr), lue en direct. Seuls ces modèles ouvrent droit à la bonification des fiches BAR-TH-171 et BAR-TH-172. Le bouton EPREL affiche l'ETAS et la puissance par climat.</p>
    <div class="grid g3"><label class="f">Rechercher (marque, gamme, modèle, référence, n° d'agrément)<input id="caQ" type="search" value="${esc(CA.q)}" placeholder="ex. Atlantic Alfea, Daikin, Strateo"></label>
      <label class="f">Type${sel('caType', [['air', 'Air/eau (BAR-TH-171)'], ['eau', 'Eau/eau, eau glycolée, sol/eau (BAR-TH-172)']], CA.type)}</label>
      <div class="f" style="align-self:end"><button class="btn" type="button" id="caGo">Rechercher</button></div></div>
    ${etat}${CA.rows.length ? `<p class="small muted">${fnum(CA.total)} modèle(s)${CA.total > CA.rows.length ? ', 60 premiers affichés : précisez la recherche' : ''}.</p>
    <div style="overflow-x:auto"><table class="tbl small"><thead><tr><th>Marque, modèle, référence</th><th>Agrément</th><th>Type</th><th class="r">Prated 35 / 55 °C</th><th class="r">ETAS 35 / 55 °C</th><th class="r">SCOP 35 / 55</th><th>Assemblage</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>` : (!CA.loading && !CA.err && CA.done ? '<p class="small muted">Aucun modèle ne correspond.</p>' : '')}</div>`);
  const go = async () => { CA.q = $('#caQ').value.trim(); CA.loading = true; CA.err = ''; catAdeme(); try { const r = await lookup('pacagr', { q: CA.q, pac: CA.type }); CA.rows = r.rows; CA.total = r.total; } catch (e) { CA.err = e.message; CA.rows = []; } CA.loading = false; CA.done = true; CA.open = null; catAdeme(); };
  $('#caGo').onclick = go; $('#caQ').onkeydown = e => { if (e.key === 'Enter') go(); };
  $('#caType').onchange = e => { CA.type = e.target.value; go(); };
  $$('[data-caopen]').forEach(b => b.onclick = async () => { const r = CA.rows[+b.dataset.caopen]; if (!r.eprel) return; CA.open = CA.open === r.eprel ? null : r.eprel; catAdeme(); if (CA.open && !CA.ep[r.eprel]) { try { CA.ep[r.eprel] = await lookup('eprel', { id: r.eprel }); } catch (e) { CA.ep[r.eprel] = { err: e.message }; } catAdeme(); } });
  $$('[data-caadd]').forEach(b => b.onclick = () => { const r = CA.rows[+b.dataset.caadd]; D.devis.lines.push({ id: rid(8), kind: 'article', ref: r.ref || r.modele || '', titre: `Pompe à chaleur ${(r.type || '').toLowerCase()} ${[r.marque, r.gamme, r.modele].filter(Boolean).join(' ')}`, designation: [`Référence ${r.ref || r.modele || ''}`, `Agrément qualité et résilience industrielle n° ${r.agr || ''}`, r.etas55 ? `ETAS ${r.etas55} % à 55 °C (climat moyen)` : '', r.etas35 ? `ETAS ${r.etas35} % à 35 °C` : '', r.p55 ? `Puissance nominale ${r.p55} kW à 55 °C` : '', r.usages ? `Usage : ${r.usages}` : '', r.eprel ? `Référence EPREL ${r.eprel}` : ''].filter(Boolean).join('\n'), qte: 1, unite: 'U', puHT: '', achatHT: '', tva: 5.5 }); if (D.pacIndiv) { D.pacIndiv.sel = r; delete D.pacIndiv.eprel; } else D.pacIndiv = { sel: r }; dirtyD(); toast('PAC ajoutée au devis ' + D.ref); });
  if (!CA.done && !CA.loading) go();
  addMtTab(); addCaTab();
}
function addCaTab() {
  const nav = $('#app nav.tabs'); if (!nav) return;
  if (!nav.querySelector('[data-ctab=ademe]')) { const m = nav.querySelector('[data-ctab=mentions]'); const h = '<a href="#/catalogue" data-ctab="ademe">PAC agréées ADEME</a>'; if (m) m.insertAdjacentHTML('beforebegin', h); else nav.insertAdjacentHTML('beforeend', h); }
  const a = nav.querySelector('[data-ctab=ademe]'); a.classList.toggle('on', CQ.tab === 'ademe');
  a.onclick = e => { e.preventDefault(); CQ.tab = 'ademe'; renderCatalogue(); };
}
if (typeof renderCatalogue === 'function') {
  const _rcA = renderCatalogue;
  renderCatalogue = async function () {
    await _rcA.apply(this, arguments);
    addCaTab();
    if (CQ.tab === 'ademe') { const s = $('#cqQ'); if (s) s.closest('label').remove(); catAdeme(); }
  };
}
