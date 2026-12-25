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
    if (typeof FPAC !== 'undefined' && FPAC[d.fiche] && typeof pacPuissTxt === 'function') {
      const pw = pacPuissTxt(d);
      if (pw.length) {
        let done = false;
        r.lots = r.lots.map(g => Object.assign({}, g, { lines: g.lines.map(l => { if (done || !/pompe à chaleur/i.test(l.titre || '')) return l; done = true; return Object.assign({}, l, { designation: (l.designation ? l.designation + '\n' : '') + pw.join('\n') }); }) }));
        if (!done) r.cee = r.cee.map((l, i) => i === r.cee.length - 1 ? Object.assign({}, l, { designation: l.designation + '\n' + pw.join('\n') }) : l);
      }
    }
    return r;
  };
}

/* ---------- BAR-TH-171 / BAR-TH-172 : volume CEE calculé automatiquement ----------
   Forfait de la fiche (versions en vigueur, montants identiques à la vA78.4 du 15/12/2025) :
   - BAR-TH-171 : maison 90 900 (111 ≤ ETAS < 140 %) ou 109 200 (ETAS ≥ 140 %), appartement 48 700 ou 58 900 ;
   - BAR-TH-172 (maisons seulement) : 101 400 (111 ≤ ETAS < 170 %) ou 119 400 (ETAS ≥ 170 %) ;
   × facteur de surface (maison : < 70 m² 0,5 ; 70 à 90 m² 0,7 ; ≥ 90 m² 1 — appartement : < 35 m² 0,5 ; 35 à 60 m² 0,7 ; ≥ 60 m² 1)
   × facteur de zone (H1 1,2 ; H2 1 ; H3 0,7). ETAS au climat moyen de la PAC seule.
   Bonification Coup de pouce (arrêté du 8/12/2026, engagées depuis le 11/12/2026) seulement si une chaudière au charbon, au fioul
   ou au gaz est remplacée, en résidence principale, avec un modèle agréé ; sinon le forfait seul. */
const FPAC = {
  'BAR-TH-171': { maison: { base: [[140, 109200], [111, 90900]], surf: [[90, 1], [70, 0.7], [0, 0.5]] }, appartement: { base: [[140, 58900], [111, 48700]], surf: [[60, 1], [35, 0.7], [0, 0.5]] }, palier: 140 },
  'BAR-TH-172': { maison: { base: [[170, 119400], [111, 101400]], surf: [[90, 1], [70, 0.7], [0, 0.5]] }, palier: 170 },
  zone: { H1: 1.2, H2: 1, H3: 0.7 }
};
function forfaitPac(fiche, logement, etas, surface, zone) {
  const F = FPAC[fiche]; if (!F) return null;
  const T = F[logement] || F.maison; if (!n(etas) || !n(surface) || !FPAC.zone[zone]) return null;
  const b = T.base.find(([min]) => n(etas) >= min); if (!b) return { k: 0, motif: 'ETAS sous 111 % : opération non éligible' };
  const fs = T.surf.find(([min]) => n(surface) >= min)[1], fz = FPAC.zone[zone];
  return { k: Math.round(b[1] * fs * fz), base: b[1], palier: b[0], fs, fz, logement: F[logement] ? logement : 'maison' };
}
const forfait171 = (logement, etas, surface, zone) => forfaitPac('BAR-TH-171', logement, etas, surface, zone);
function pacEtas(d) { const P = d.pacIndiv || {}, s = P.sel || {}; return P.etasManuel || (s.marque ? ((P.temp || 'mt') === 'bt' ? s.etas35 : s.etas55) : ''); }
function pacZone(d) { return (d.travaux || {}).zone || (typeof CEE !== 'undefined' ? CEE.zoneOf(CEE.depFromCP(cpOf(d))) : ''); }
// calcul complet : forfait, puis bonification si toutes les conditions sont réunies
function pacVolume(d) {
  const P = d.pacIndiv = d.pacIndiv || {}, f = forfaitPac(d.fiche, P.logement || 'maison', pacEtas(d), P.surface, pacZone(d));
  if (!f || !f.k) return { f, total: 0 };
  const cat = typeof categorieMenage === 'function' ? categorieMenage(menageRetenu(d), cpOf(d) || ((d.client || {}).adrGeo || {}).cp) : '';
  const m = d.menage || {}, manque = [];
  if ((P.remplace || '') !== 'fossile') manque.push('chaudière au charbon, au fioul ou au gaz remplacée');
  if (m.rp === 'non') manque.push('résidence principale');
  if (!(P.sel && P.sel.agr)) manque.push('modèle agréé ADEME choisi');
  if (!cat) manque.push('revenus du ménage renseignés');
  const engage = ((d.devis || {}).date || today());
  const bar = engage >= '2026-12-11' ? PAC_INDIV_BAREME[d.fiche] : PAC_INDIV_AVANT;
  if (manque.length) return { f, cat, manque, total: f.k, coef: 1, motif: '' };
  const b = bar[cat] || bar.autres; let total = f.k * b[0] + b[1]; if (b[2]) total = Math.min(total, b[2]);
  return { f, cat, b, total: Math.round(total), coef: b[0], engage, motif: `Coup de pouce ${engage >= '2026-12-11' ? 'barème du 11/12/2026' : 'barème antérieur au 11/12/2026'}, ménage ${CAT_LAB[cat].toLowerCase()}` };
}
function pacAuto(d) {
  if (!FPAC[d.fiche]) return false;
  const v = pacVolume(d); if (!v.f || !v.f.k) return false;
  const k = String(v.total), base = String(v.f.k), coef = String(v.total / v.f.k);
  if (d.kwhBase === base && d.kwhManuel === k) return false;
  d.kwhBase = base; d.bonifCoef = coef; d.kwhManuel = k; d.bonifMotif = v.motif || 'Forfait de la fiche (sans bonification)';
  return true;
}
function f171Card(d) {
  const P = d.pacIndiv = d.pacIndiv || {}, temp = P.temp || 'mt', bt = temp === 'bt', F = FPAC[d.fiche];
  const etas = pacEtas(d), zone = pacZone(d), log = F.appartement ? (P.logement || 'maison') : 'maison', v = pacVolume(d), r = v.f;
  const etasN = n(etas), seuil = bt ? 126 : 111;
  const T = F[log], palierTxt = `${fnum(T.base[1][1])} kWh cumac de 111 à ${F.palier} %, ${fnum(T.base[0][1])} à partir de ${F.palier} %`;
  return `<div class="card" id="f171Card"><h2>Volume CEE ${esc(d.fiche)} : calcul automatique</h2>
    <p class="sub">Forfait de la fiche en vigueur (${log === 'maison' ? 'maison' : 'appartement'} : ${palierTxt}) × facteur de surface × facteur de zone, puis bonification Coup de pouce si ses conditions sont réunies. ETAS du climat moyen.</p>
    <div class="grid g3">${F.appartement ? `<label class="f">Logement${sel('f1Log', [['maison', 'Maison individuelle'], ['appartement', 'Appartement']], log)}</label>` : '<div class="f"><span class="small muted">BAR-TH-172 : maisons individuelles seulement</span></div>'}
      <label class="f">Surface habitable chauffée par la PAC (m²)<input id="f1S" inputmode="decimal" value="${esc(P.surface || '')}"></label>
      <label class="f">ETAS ${bt ? '35' : '55'} °C, climat moyen (%)<input id="f1E" inputmode="decimal" value="${esc(etas || '')}" placeholder="repris de la PAC choisie"></label>
      <label class="f">Équipement remplacé${sel('f1Rem', [['', '— à préciser —'], ['fossile', 'Chaudière au gaz, au fioul ou au charbon'], ['autre', 'Autre (électrique, bois, aucun)']], P.remplace || '')}</label>
      <label class="f">Zone climatique<input value="${esc(zone || '')}" readonly></label></div>
    ${(() => { const o = pacPuiss(d); return `<div class="grid g3" style="margin-top:var(--space-2)">
      <label class="f">Puissance PAC à Tbase sans appoint (kW)<input id="f1Pt" inputmode="decimal" value="${esc(P.pTbase || '')}" placeholder="${o.p !== null && !n(P.pTbase) ? fnum(o.p, 1) + ' (estimation)' : 'doc. fabricant (Pdh)'}"></label>
      <label class="f">Appoint intégré d'origine (kW)<input id="f1Ai" inputmode="decimal" value="${esc(P.appointInt || '')}" placeholder="0 si aucun"></label>
      <label class="f">Appoint ajouté (kW)<input id="f1Aa" inputmode="decimal" value="${esc(P.appointAj || '')}" placeholder="${o.appAjAuto ? fnum(o.appAj, 1) + ' (lu sur le devis)' : '0 si aucun'}"></label></div>
      <p class="small muted" style="margin:4px 0 0">${o.tb === null ? 'Température de base du site non renseignée (onglet Site & travaux).' : o.p === null ? `Tbase ${String(o.tb).replace('.', ',')} °C : saisissez la puissance à Tbase de la documentation du fabricant.` : `Tbase ${String(o.tb).replace('.', ',')} °C : ${fnum(o.p, 1)} kW, ${esc(o.src)}${o.sousTbiv ? ' ; Tbase sous la T bivalente, valeur à Tbiv, à confirmer par la doc fabricant' : ''}.`}${o.p !== null && (o.appInt || o.appAj) ? ` Avec appoint : <b>${fnum(o.p + o.appInt + o.appAj, 1)} kW</b>.` : ''} Ces puissances sont reprises sur le devis, sous la PAC.</p>`; })()}
    ${etasN && etasN < seuil ? `<div class="alert bad small">ETAS de ${etasN} % sous le seuil de ${seuil} % (${bt ? 'basse' : 'moyenne ou haute'} température) : non éligible.</div>` : ''}
    ${r && r.k && etasN < F.palier ? `<div class="alert info small">ETAS de ${etasN} % : palier 111 à ${F.palier} %. Une PAC à ${F.palier} % ou plus donnerait ${fnum(Math.round((T.base[0][1] - T.base[1][1]) * r.fs * r.fz))} kWh cumac de plus avant bonification.</div>` : ''}
    ${!r ? '<p class="small muted">Renseignez la surface chauffée et l\'ETAS (ou choisissez une PAC agréée) pour calculer le volume.</p>' : !r.k ? `<div class="alert bad small">${esc(r.motif)}</div>` : `
    <table class="kv small"><tr><td>Forfait de la fiche</td><td>${fnum(r.base)} (palier ${r.palier === F.palier ? '≥ ' + F.palier + ' %' : '111 à ' + F.palier + ' %'}) × ${String(r.fs).replace('.', ',')} (surface) × ${String(r.fz).replace('.', ',')} (zone ${esc(zone)}) = <b>${fnum(r.k)} kWh cumac</b></td></tr>
    <tr><td>Bonification</td><td>${v.manque ? `<span class="pill w">non appliquée</span> manque : ${esc(v.manque.join(', '))}` : `${esc(CAT_LAB[v.cat])} : × ${v.b[0]}${v.b[1] ? ' + ' + fnum(v.b[1]) : ''}${v.b[2] ? ', plafond ' + fnum(v.b[2]) : ''}${v.engage < '2026-12-11' ? ' (devis antérieur au 11/12/2026 : ancien barème)' : ''}`}</td></tr>
    <tr class="tot"><td><b>Volume retenu</b></td><td><b>${fnum(v.total)} kWh cumac</b> (${fnum(Math.round(v.total / 1000))} MWh cumac), reporté automatiquement sur le devis et dans la marge</td></tr>
    ${(() => { const F = comp(d).fin || {}, pr = F.prec, del = findDel(d.delegataire) || {}, prec = v.cat && isPrecaire(v.cat);
      const prix = prec ? (pr ? pr.pPr : '') : n((d.fin || {}).prixMWh || del.prixMWh);
      return `<tr><td>Valorisation</td><td>${!v.cat ? 'Catégorie du ménage inconnue : renseignez les avis d\'imposition.' : prec ? `<span class="pill g">CEE précarité</span> ménage ${esc(CAT_LAB[v.cat].toLowerCase())}` : `<span class="pill">CEE classiques</span> ménage ${esc(CAT_LAB[v.cat].toLowerCase())}`}${F.valo ? ` : ${fnum(Math.round(v.total / 1000))} MWhc × ${fnum(prix || F.prixMWh, 2)} € = <b>${euro(F.valo)} TTC</b>` : ''}${prec && pr && pr.prixManquant ? ` <span class="pill w">prix précarité du délégataire non renseigné : prix classique utilisé</span>` : ''}</td></tr>
      ${F.valo ? `<tr><td>Prime au devis</td><td><b>${euro(F.primeTTC)} TTC</b>${F.primeAuto === 'devis' ? ` (ramenée au total du devis, ${euro(F.devisTTC)} TTC : pas de reste à charge)` : F.primeAuto === 'valo' ? ' (toute la valorisation)' : ' (saisie dans Finances)'} · reste à charge client <b>${euro(F.resteCharge)}</b>${F.resteCharge > 0 ? ` : le devis fait ${euro(F.devisTTC)} TTC pour ${euro(F.primeTTC)} de prime TTC. <button class="btn s p" type="button" id="f1Ajust">Ramener le devis à la prime (reste à charge 0 €)</button>` : ''}</td></tr>` : ''}`; })()}</table>`}
    <p class="small muted">Surface = pièces équipées d'un émetteur alimenté par la PAC. Basse température : plancher, plafond, mur chauffant ou ventilo-convecteurs ; moyenne ou haute température pour les autres émetteurs ou si la PAC produit l'eau chaude.</p></div>`;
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
    if (FPAC[D.fiche] && !$('#f171Card') && host) {
      if (pacAuto(D)) { if (typeof refreshCeeLine === 'function') refreshCeeLine(); dirtyD(); return tabDevis(); }
      const corr = $('#piCorr'); (corr || host).insertAdjacentHTML('beforebegin', f171Card(D));
      const P = D.pacIndiv;
      const on = (id, fn) => { const el = $('#' + id); if (el) el.onchange = () => { fn(el.value.replace(',', '.')); pacAuto(D); if (typeof refreshCeeLine === 'function') refreshCeeLine(); dirtyD(); tabDevis(); }; };
      const aj = $('#f1Ajust'); if (aj) aj.onclick = () => { const r = devisSurPrime(D); if (r) { dirtyD(); tabDevis(); toast(`Devis ramené à ${euro(r)} TTC : reste à charge 0 €`); } };
      on('f1Log', v => P.logement = v); on('f1S', v => P.surface = v); on('f1E', v => P.etasManuel = v); on('f1Rem', v => P.remplace = v); on('f1Pt', v => P.pTbase = v); on('f1Ai', v => P.appointInt = v); on('f1Aa', v => P.appointAj = v);
      if (typeof CA !== 'undefined' && !CA.km && !CA.kmLoading) { CA.kmLoading = 1; lookup('keymark', {}).then(r => { CA.km = r.data || {}; CA.kmSrc = r.source; if ($('#f171Card') && curTab() === 'devis') { $('#f171Card').remove(); tabDevis(); } }).catch(() => { CA.km = {}; }); }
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


/* Particuliers : sans saisie manuelle, la prime au devis reprend toute la valorisation (pas le plancher de 50 %) */
if (typeof comp === 'function') {
  const _compB2C = comp;
  comp = function (d) {
    const dd = d === undefined ? D : d, c = _compB2C(dd);
    if (!dd || !c || !c.fin || !(typeof isB2C === 'function' && isB2C(dd))) return c;
    const f0 = dd.fin || {}; if (f0.primeTTC !== undefined && f0.primeTTC !== '') return c;
    // prime TTC = valorisation, ramenée au TTC du devis s'il est plus bas : pas de reste à charge tant que le prix de vente ne dépasse pas les CEE
    const L = ((dd.devis || {}).lines || []).filter(l => l.kind !== 'cee');
    const ttc = Math.round(L.reduce((s, l) => s + Math.round(n(l.qte) * n(l.puHT) * 100) / 100 * (1 + n(l.tva) / 100), 0) * 100) / 100;
    const valo = Math.round(c.fin.valo * 100) / 100, prime = ttc > 0 ? Math.min(valo, ttc) : valo;
    const prec = c.fin.prec, f = Object.assign({}, f0, { prixMWh: c.fin.prixMWh, plancherPct: c.fin.plancherPct, primeTTC: String(prime) });
    if (ttc > 0) f.devisTTC = String(ttc);
    c.fin = CEE.finance(f, { kwh: c.fin.kwh }); if (prec) c.fin.prec = prec; c.fin.primeAuto = ttc > 0 && ttc < valo ? 'devis' : 'valo';
    return c;
  };
}

/* Ramène le TTC du devis sur la prime CEE : le forfait de main d'œuvre absorbe l'écart s'il existe, sinon tous les prix baissent dans la même proportion */
function devisSurPrime(d) {
  const L = ((d.devis || {}).lines || []).filter(l => l.kind !== 'cee' && n(l.qte) && n(l.puHT));
  const F = comp(d).fin, cible = Math.round(n(F.valo) * 100) / 100;
  const ttcOf = l => Math.round(n(l.qte) * n(l.puHT) * 100) / 100 * (1 + n(l.tva) / 100);
  const tot = () => Math.round(L.reduce((s, l) => s + ttcOf(l), 0) * 100) / 100;
  if (!L.length || !cible || tot() <= cible) return 0;
  const fo = L.find(l => l.kind === 'forfait'), autres = L.filter(l => l !== fo).reduce((s, l) => s + ttcOf(l), 0);
  if (fo && cible - autres > 0) fo.puHT = Math.round((cible - autres) / (1 + n(fo.tva) / 100) / n(fo.qte) * 100) / 100;
  else { const k = cible / tot(); L.forEach(l => l.puHT = Math.round(n(l.puHT) * k * 100) / 100); }
  // reliquat d'arrondi sur la ligne la plus chère
  const big = L.reduce((a, l) => ttcOf(l) > ttcOf(a) ? l : a, L[0]);
  for (let i = 0; i < 3 && Math.abs(tot() - cible) >= 0.01; i++) big.puHT = Math.round((n(big.puHT) + (cible - tot()) / (1 + n(big.tva) / 100) / n(big.qte)) * 100) / 100;
  return tot();
}

/* ---------- BAR-TH-171 / 172 : puissance de la PAC à Tbase sans appoint, appoints ----------
   Ordre des sources : valeur saisie (documentation du fabricant, Pdh à Tbase) ; sinon estimation Keymark (Pdesign, T bivalente, climat moyen) ;
   sinon interpolation des puissances EPREL. EPREL et Keymark ne publient pas la puissance réelle à Tbase. */
const kwOf = t => { const m = String(t || '').match(/(\d+(?:[.,]\d+)?)\s*kW\b/i); return m ? n(m[1].replace(',', '.')) : 0; };
function pacPuiss(d) {
  const P = d.pacIndiv || {}, s = P.sel || {}, k = (P.temp || 'mt') === 'bt' ? '35' : '55';
  const tbRaw = (d.travaux || {}).tbase, tb = tbRaw === undefined || tbRaw === '' || !isFinite(+tbRaw) ? null : +tbRaw;
  const o = { tb, k, p: null, src: '' };
  if (n(P.pTbase)) { o.p = n(P.pTbase); o.src = 'documentation du fabricant'; }
  else if (tb !== null && typeof CA !== 'undefined' && CA.km && s.agr && CA.km[s.agr] && CA.km[s.agr].p[k + 'A']) {
    const [pd, tbiv] = CA.km[s.agr].p[k + 'A'];
    if (pd != null && tbiv != null) { const t = Math.max(tb, tbiv); o.p = Math.round(pd * (16 - t) / 26 * 10) / 10; o.src = `estimation Keymark (Pdesign ${pd} kW, T bivalente ${tbiv} °C)`; o.sousTbiv = tb < tbiv; }
  }
  if (o.p === null && tb !== null && P.eprel && typeof piPAtTbase === 'function') { const r = piPAtTbase(P.eprel, P.temp || 'mt', tb); if (r) { o.p = r.p; o.src = 'estimation EPREL'; } }
  // appoints : intégré d'origine (saisi) ; ajouté : saisi, sinon lu sur une ligne du devis (appoint, résistance, thermoplongeur, chaudière… avec « x kW »)
  o.appInt = n(P.appointInt) || 0;
  const la = ((d.devis || {}).lines || []).find(l => l.kind !== 'cee' && /appoint|r[ée]sistance|thermoplongeur|chaudi[eè]re|kit [ée]lectrique/i.test((l.titre || '') + ' ' + (l.designation || '')) && kwOf((l.titre || '') + ' ' + (l.designation || '')));
  o.appAj = n(P.appointAj) || (la ? kwOf((la.titre || '') + ' ' + la.designation) : 0); o.appAjAuto = !n(P.appointAj) && !!la;
  return o;
}
function pacPuissTxt(d) {
  const o = pacPuiss(d), L = [];
  if (o.p !== null) L.push(`Puissance de la PAC seule à la température de base du site (${String(o.tb ?? '').replace('.', ',')} °C), sans appoint : ${fnum(o.p, 1)} kW`);
  if (o.appInt) L.push(`Appoint électrique intégré d'origine à la PAC : ${fnum(o.appInt, 1)} kW`);
  if (o.appAj) L.push(`Appoint ajouté : ${fnum(o.appAj, 1)} kW`);
  if (o.p !== null && (o.appInt || o.appAj)) L.push(`Puissance totale disponible à Tbase avec appoint : ${fnum(o.p + o.appInt + o.appAj, 1)} kW`);
  return L;
}
