/* ---------- Réglementation CEE : fiches transport en vigueur, fiches supprimées en 2026, bonifications et textes de référence ----------
   À jour au 7 décembre 2026 : catalogue du ministère (arrêté du 22/12/2014 modifié), arrêtés du 18/05, 16/07, 10/08, 18/09,
   26/10, 18/11 et 20/11/2026. Les montants et coefficients sont ceux des arrêtés ; la fiche officielle reste la référence. */
const REG_MAJ = '2026-12-07';
const MIN_URL = 'https://www.ecologie.gouv.fr/politiques-publiques/operations-standardisees-deconomies-denergie';

// fiches transport en vigueur : [code, intitulé, version, applicable à compter du, note]
const TRA_FICHES = [
  ['TRA-EQ-101', 'Unité de transport intermodal pour le transport combiné rail-route', 'A14-1', '', ''],
  ['TRA-EQ-103', 'Télématique embarquée pour le suivi de la conduite d\'un véhicule', 'A14-1', '', ''],
  ['TRA-EQ-106', 'Pneus de véhicules légers à basse résistance au roulement', 'A14-1', '', ''],
  ['TRA-EQ-107', 'Unité de transport intermodal pour le transport combiné fluvial-route', 'A17-1', '', ''],
  ['TRA-EQ-108', 'Wagon d\'autoroute ferroviaire', 'A37-6', '2020-04-01', ''],
  ['TRA-EQ-109', 'Barge fluviale', 'A17-1', '', ''],
  ['TRA-EQ-110', 'Automoteur fluvial', 'A19-1', '', ''],
  ['TRA-EQ-114', 'Achat ou location d\'un véhicule léger électrique neuf ou rétrofit électrique d\'un véhicule léger, par une collectivité locale ou une autre personne morale', 'A83-5', '2026-06-01', 'Opérations engagées avant le 1er janvier 2030. Véhicule acheté ou loué entre 3 et 12 mois après sa première immatriculation.'],
  ['TRA-EQ-117', 'Achat ou location d\'un véhicule léger électrique neuf ou rétrofit électrique d\'un véhicule léger par des personnes physiques', 'A83-6', '2026-06-01', 'Durée de vie conventionnelle : 16 ans pour un véhicule léger électrique neuf. Support du Coup de pouce « Véhicules particuliers électriques ».'],
  ['TRA-EQ-118', 'Lubrifiant économiseur d\'énergie pour la pêche professionnelle', 'A15-1', '', ''],
  ['TRA-EQ-120', 'Hélice avec tuyère sur une unité de transport fluvial', 'A27-1', '', ''],
  ['TRA-EQ-121', 'Vélo à assistance électrique', 'A54-2', '2024-01-01', ''],
  ['TRA-EQ-124', 'Branchement électrique des navires et bateaux à quai', 'A35-1', '2020-08-03', ''],
  ['TRA-EQ-126', 'Remotorisation en propulsion électrique ou hybride d\'un bateau naviguant en eaux intérieures', 'A43-1', '2022-02-23', 'Annexe 2 (tableau récapitulatif) mise à jour au 1er juillet 2026.'],
  ['TRA-EQ-127', 'Acquisition d\'un bateau neuf à propulsion électrique ou hybride, naviguant en eaux intérieures', 'A54-1', '2023-10-01', 'Annexe 2 (tableau récapitulatif) mise à jour au 1er juillet 2026.'],
  ['TRA-EQ-128', 'Achat ou location d\'un autocar ou d\'un autobus électrique neuf ou rétrofit électrique d\'autocar ou d\'autobus', 'A83-4', '2026-06-01', 'Détention minimale de 60 mois pour un achat, véhicules de démonstration exclus (arrêté du 18/05/2026).'],
  ['TRA-EQ-129', 'Achat ou location d\'un véhicule lourd électrique neuf de transport de marchandises ou issu d\'un rétrofit électrique', 'A83-4', '2026-06-01', 'Opérations engagées avant le 1er janvier 2030. Détention minimale de 60 mois.'],
  ['TRA-EQ-130', 'Achat ou location d\'un quadricycle électrique neuf', 'A73-3', '2025-09-01', 'Catégories L6e-B et L7e-C. Personne physique : 2 véhicules au plus.'],
  ['TRA-EQ-131', 'Achat ou location longue durée de vélos-cargos à assistance électrique neufs par une personne morale', 'A73-2', '2025-08-23', 'Fiche abrogée au 22/02/2025 puis recréée par le 73e arrêté.'],
  ['TRA-EQ-132', 'Appareil de mesure, d\'analyse et d\'optimisation de la consommation de carburant d\'un navire de pêche', 'A65-1', '2025-01-01', ''],
  ['TRA-EQ-133', 'Achat ou location d\'une voiture particulière électrique d\'occasion', 'A85-1', '2026-09-01', '42 200 kWh cumac par véhicule. Première immatriculation en France entre le 01/01/2017 et le 31/12/2023, batterie à 80 % au moins, achat chez un professionnel, conservation 3 ans, location de 36 mois au moins. Personne physique : 5 primes au plus. Fiche ouverte quatre ans.'],
  ['TRA-SE-105', 'Recreusage des pneumatiques', 'A14-1', '', ''],
  ['TRA-SE-106', 'Mesure et optimisation des consommations de carburant pour une unité de transport fluvial', 'A19-2', '', ''],
  ['TRA-SE-108', 'Gestion externalisée de la globalité du poste pneumatique (véhicules de transport de marchandises)', 'A14-1', '', ''],
  ['TRA-SE-109', 'Gestion externalisée de la globalité du poste pneumatique (véhicules de transport de personnes)', 'A14-1', '', ''],
  ['TRA-SE-110', 'Gestion optimisée de la globalité du poste pneumatique (véhicules de transport de marchandises)', 'A14-1', '', ''],
  ['TRA-SE-116', 'Fret ferroviaire', 'A65-2', '2025-01-01', ''],
  ['TRA-SE-117', 'Fret fluvial', 'A65-1', '2025-01-01', '']
];

// fiches supprimées en 2026 : code -> [intitulé, texte, date d'effet, recensement]
const REG_SUPPR = {};
const _sup = (codes, txt, eff, rec) => codes.split(' ').forEach(c => { REG_SUPPR[c] = { txt, eff, rec }; });
_sup('BAR-SE-109', 'Arrêté du 5 février 2026', '2026-02-09', '');
_sup('BAT-EQ-127', 'Arrêté du 23 février 2026', '2026-02-25', '');
_sup('TRA-SE-104 AGRI-EQ-110', 'Arrêté du 18 septembre 2026', '2026-09-24', 'Liste des opérations engagées à transmettre dans les 10 jours suivant la publication.');
_sup('AGRI-EQ-105 AGRI-EQ-106 BAR-EN-110 BAR-SE-105 BAR-TH-122 BAT-EN-111 BAT-SE-104 IND-BA-114 IND-BA-117 IND-UT-104 IND-UT-105 IND-UT-118 IND-UT-130 TRA-EQ-104 TRA-EQ-111 TRA-EQ-113 TRA-EQ-115 TRA-EQ-119 TRA-EQ-122 TRA-EQ-123 TRA-EQ-125 TRA-SE-101 TRA-SE-102 TRA-SE-107 TRA-SE-111 TRA-SE-112 TRA-SE-113',
  'Arrêté du 26 octobre 2026 (JO du 28/10/2026, NOR ECOR2621263A)', '2026-10-29', 'Opérations engagées au plus tard le 28/10/2026 : liste de recensement à transmettre avant le 17/11/2026 pour garder les anciennes règles.');
_sup('BAR-TH-159', 'Arrêté du 20 novembre 2026 (JO du 27/11/2026)', '2026-11-28', 'Opérations engagées avant le 27/11/2026 : liste à envoyer à cee@developpement-durable.gouv.fr avant le 12/12/2026.');
_sup('TRA-SE-114 TRA-SE-115', 'Covoiturage : TRA-SE-115 abrogée début 2025, TRA-SE-114 absente du catalogue en vigueur, Coups de pouce Covoiturage terminés', '2025-02-01', '');

// bonifications en vigueur : [fiches, nom, détail, période, texte]
const REG_BONIF = [
  ['TRA-EQ-114, TRA-EQ-117', 'Véhicules utilitaires légers électriques', 'Masse en ordre de marche ≤ 1,55 t : × 3 ; de 1,55 à 2 t : × 6 ; plus de 2 t : × 7. Véhicule assemblé dans l\'Espace économique européen, sur un site de la liste ADEME (un seul site hors EEE suffit à exclure le véhicule). Lieu d\'assemblage indiqué dans la preuve de réalisation. Point d\'avancement mensuel des opérations bonifiées à la DGEC.', 'Engagées du 01/06/2026 au 30/06/2029', 'Arrêtés du 18/05/2026 et du 16/07/2026'],
  ['TRA-EQ-117', 'Coup de pouce « Véhicules particuliers électriques » (forfait M1, personnes physiques)', 'Montants indicatifs 2026 : 5 700 € (précaires), 4 700 € (modestes), 3 500 € (autres ménages). Score environnemental d\'au moins 60 points. Prime supplémentaire si le véhicule et sa batterie sont fabriqués en Europe (depuis le 01/10/2025). Charte d\'engagement obligatoire, non cumulable avec les autres aides CEE dont le leasing social.', 'Prolongé par l\'arrêté du 24/12/2025', 'Arrêté du 29/12/2014, art. 3-7-3'],
  ['TRA-EQ-117', 'Gros rouleurs (déciles 6 à 8, plus de 12 000 km par an pour le travail)', 'Coefficient 15 sur le forfait véhicule léger neuf M1 : score environnemental minimal, coût d\'acquisition ≤ 47 000 €, masse < 2 400 kg. Coefficient 20 si le véhicule et la batterie sont fabriqués dans l\'EEE. Fixe aussi les plafonds de revenus par décile pour le secteur transport (précarité : déciles 1 à 3 ; modestes : déciles 1 à 5).', 'À compter du 01/09/2026', 'Arrêté du 16/07/2026 (JO du 22/07/2026)'],
  ['TRA-EQ-114, TRA-EQ-117', 'Taxis', 'TRA-EQ-114 : niveau 1 × 6, niveau 2 × 9. TRA-EQ-117 : ménage précaire (déciles 1 à 3, revenu ≤ 11 249 €) × 5 ou × 8 ; modeste hors précaire (déciles 4 et 5, revenu ≤ 16 881 €) × 9 ou × 14. Justificatifs : autorisation de stationnement, facture du taximètre, certificat d\'immatriculation portant la mention taxi. Non cumulable avec une autre bonification CEE.', 'Engagées du 01/09/2026 au 31/12/2026, achevées avant le 30/09/2027', 'Arrêté du 10/08/2026'],
  ['TRA-EQ-128', 'Autobus et autocars électriques', 'Autobus, agglomération ≤ 250 000 habitants : × 5 ; plus de 250 000 habitants : × 4. Autocars : × 4 jusqu\'au 31/12/2026, × 6 à compter du 01/01/2027. Autocar rétrofité : × 4 depuis le 01/10/2026. Véhicule neuf : carrosserie, châssis, peinture et assemblage dans l\'EEE (autobus neufs depuis le 01/10/2026, autocars au 01/01/2027). Rétrofit : depuis le 20/11/2026 seul le site de fabrication du kit doit être dans l\'EEE (autobus du 01 au 19/11/2026 : véhicule et kit ; autocars au 01/01/2027). Reporting mensuel à la DGEC.', 'Engagées avant le 31/12/2029', 'Arrêtés du 18/09/2026 (JO du 24/09/2026) et du 18/11/2026'],
  ['TRA-EQ-129', 'Poids lourds électriques', '3,5 à 12 t : × 7 ; 12 à 26 t : × 9 ; 26 t et plus, tracteurs routiers : × 7 ; bennes à ordures ménagères : × 4. Depuis le 20/11/2026 (hors bennes à ordures) : cabine, châssis, chaque essieu et assemblage fabriqués dans l\'EEE. Détention de 60 mois, reporting mensuel.', 'Engagées du 01/06/2026 au 30/06/2029', 'Arrêtés du 18/05/2026 et du 18/11/2026'],
  ['TRA-EQ-133', 'Aides à domicile et services autonomie à domicile', 'Prime d\'environ 2 000 à 2 360 € par véhicule (forfait de base d\'environ 340 €). Voiture de moins de 25 000 € et de moins de 1 800 kg.', 'Engagées avant le 01/01/2027', 'Arrêté du 10/08/2026 (JO du 12/08/2026)'],
  ['TRA-SE-117', 'Fret fluvial', 'Volume total de certificats multiplié par quatre.', 'Depuis le 01/01/2025', '65e arrêté'],
  ['Toutes fiches', 'Zones non interconnectées (ZNI) et contrats de performance énergétique (CPE)', 'Bonifications prévues par l\'arrêté « modalités » ; le ministère les suit à part dans ses statistiques, avec les Coups de pouce.', '', 'Arrêté du 29/12/2014 modifié']
];

// textes de référence du dispositif
const REG_TEXTES = [
  ['Arrêté du 22 décembre 2014', 'Définit les opérations standardisées : c\'est le catalogue des fiches, modifié par chaque arrêté de création, de révision ou de suppression.'],
  ['Arrêté du 29 décembre 2014 « modalités »', 'Modalités d\'application du dispositif. Son article 3-7-3 porte les bonifications des fiches véhicules et les Coups de pouce.'],
  ['Arrêté du 4 septembre 2014', 'Liste des éléments d\'une demande de certificats et des documents à archiver par le demandeur.'],
  ['Arrêté du 28 septembre 2021', 'Contrôles : référentiels de contrôle par fiche, dont ceux des fiches véhicules (annexe III).'],
  ['6e période (2026-2030)', 'Le catalogue est révisé en continu : fiches créées, révisées ou supprimées par arrêté ; la date d\'engagement de l\'opération détermine la version applicable.'],
  ['Doctrine fiches et bonifications', 'Document du ministère qui fixe les principes de création et de révision des fiches et des bonifications.']
];

/* ---------- Intégration au catalogue des fiches du CRM ---------- */
(function () {
  if (typeof FICHES_CEE === 'undefined') return;
  FICHES_CEE.transport = TRA_FICHES.map(([c, l]) => [c, l]);
  Object.keys(FICHES_CEE).forEach(k => { FICHES_CEE[k] = FICHES_CEE[k].filter(x => !REG_SUPPR[x[0]]); });
  if (typeof SECTEURS !== 'undefined' && !SECTEURS.some(s => s[0] === 'transport')) SECTEURS.push(['transport', 'Transport']);
  if (typeof SECT_LAB !== 'undefined') SECT_LAB.transport = 'Transport';
  if (typeof SECT_PREFIX !== 'undefined') SECT_PREFIX.transport = 'TRA-';
  if (typeof FICHES_LISTE !== 'undefined') Object.keys(FICHES_CEE).forEach(k => { FICHES_LISTE[k] = FICHES_CEE[k].map(([c, l]) => [c, c + ' ' + l]); });
  if (typeof FICHE_TITRE !== 'undefined') TRA_FICHES.forEach(([c, l]) => { FICHE_TITRE[c] = l; });
})();
const regFiche = code => TRA_FICHES.find(x => x[0] === code);
const regBonifs = code => REG_BONIF.filter(b => b[0].split(/,\s*/).includes(code));

/* ---------- Page Réglementation ---------- */
const RQ = { q: '' };
function renderReglementation() {
  D = null;
  const words = RQ.q.toLowerCase().split(/\s+/).filter(Boolean), hit = s => words.every(w => s.toLowerCase().includes(w));
  const F = TRA_FICHES.filter(x => !words.length || hit(x.join(' ') + ' ' + regBonifs(x[0]).map(b => b.join(' ')).join(' ')));
  const B = REG_BONIF.filter(b => !words.length || hit(b.join(' ')));
  const Sup = Object.entries(REG_SUPPR).filter(([c, s]) => !words.length || hit(c + ' ' + s.txt)).sort((a, b) => a[0].localeCompare(b[0]));
  $('#app').innerHTML = `<div class="pagehead"><h1>Réglementation CEE</h1><div class="row"><label class="sr" for="rgQ">Rechercher</label><input id="rgQ" type="search" value="${esc(RQ.q)}" placeholder="Fiche, mot, texte" autocomplete="off"></div></div>
  <p class="sub">À jour au ${frDate(REG_MAJ)}. Fiches transport en vigueur, bonifications et fiches supprimées en 2026. La fiche officielle publiée par le ministère reste la référence : <a href="${MIN_URL}" target="_blank" rel="noopener">catalogue des fiches</a>.</p>
  <div class="card"><h2>Bonifications en vigueur</h2><div style="overflow-x:auto"><table class="tbl small"><thead><tr><th>Fiches</th><th>Bonification</th><th>Règle</th><th>Période</th><th>Texte</th></tr></thead><tbody>
    ${B.map(b => `<tr><td><b>${esc(b[0])}</b></td><td>${esc(b[1])}</td><td>${esc(b[2])}</td><td>${esc(b[3])}</td><td>${esc(b[4])}</td></tr>`).join('') || '<tr><td colspan="5" class="muted">Aucune bonification ne correspond.</td></tr>'}</tbody></table></div></div>
  <div class="card"><h2>Fiches transport en vigueur (${F.length}${words.length ? ' sur ' + TRA_FICHES.length : ''})</h2><div style="overflow-x:auto"><table class="tbl small"><thead><tr><th>Fiche</th><th>Intitulé</th><th>Version</th><th>À compter du</th><th>Points à retenir</th></tr></thead><tbody>
    ${F.map(([c, l, v, d, note]) => { const bb = regBonifs(c); return `<tr><td><b>${c}</b></td><td>${esc(l)}</td><td>v${esc(v)}</td><td>${d ? frDate(d) : ''}</td><td>${esc(note)}${bb.length ? `<div>${bb.map(b => `<span class="pill w">${esc(b[1])}</span>`).join(' ')}</div>` : ''}</td></tr>`; }).join('') || '<tr><td colspan="5" class="muted">Aucune fiche ne correspond.</td></tr>'}</tbody></table></div></div>
  <div class="card"><h2>Fiches supprimées en 2026</h2><p class="sub">Elles ne sont plus proposées à la création d'un dossier. Un dossier déjà ouvert sur une de ces fiches affiche une alerte.</p><div style="overflow-x:auto"><table class="tbl small"><thead><tr><th>Fiche</th><th>Texte</th><th>Effet</th><th>Opérations déjà engagées</th></tr></thead><tbody>
    ${Sup.map(([c, s]) => `<tr><td><b>${c}</b></td><td>${esc(s.txt)}</td><td>${frDate(s.eff)}</td><td>${esc(s.rec)}</td></tr>`).join('')}</tbody></table></div></div>
  <div class="card"><h2>Textes de référence</h2><dl class="regtx">${REG_TEXTES.map(([t, d]) => `<dt>${esc(t)}</dt><dd>${esc(d)}</dd>`).join('')}</dl></div>`;
  const q = $('#rgQ'); q.oninput = () => { clearTimeout(q._t); q._t = setTimeout(() => { RQ.q = q.value; renderReglementation(); const x = $('#rgQ'); x.focus(); x.setSelectionRange(x.value.length, x.value.length); }, 250); };
}
const _homeReg = renderHome;
renderHome = async function () { if (location.hash.replace(/^#\/?/, '').split('/')[0] === 'reglementation') { await whoami(); return renderReglementation(); } return _homeReg(); };

// lien dans la barre du haut et dans les onglets des paramètres
(function () {
  const add = () => { const top = $('#top'); if (!top || top.querySelector('[data-nav=reglementation]')) return; const set = top.querySelector('[data-nav=settings]'); if (!set) return; const a = document.createElement('a'); a.href = '#/reglementation'; a.dataset.nav = 'reglementation'; a.textContent = 'Réglementation'; set.insertAdjacentElement('beforebegin', a); };
  add(); if (typeof navRoles === 'function') { const _nr = navRoles; navRoles = function () { _nr.apply(this, arguments); add(); const h = location.hash.replace(/^#\/?/, '').split('/')[0]; const a = $('#top [data-nav=reglementation]'); if (a) a.classList.toggle('on', h === 'reglementation'); }; }
  window.addEventListener('hashchange', () => { const a = $('#top [data-nav=reglementation]'); if (a) a.classList.toggle('on', location.hash.startsWith('#/reglementation')); });
})();
if (typeof setTabs === 'function') {
  const _st = setTabs;
  setTabs = function (on) { _st(on); const n = $('#setTabs'); if (n && !n.querySelector('[href="#/reglementation"]')) n.insertAdjacentHTML('beforeend', '<a href="#/reglementation">Réglementation CEE</a>'); };
}

/* ---------- Dossier : fiche supprimée, réglementation et bonifications de la fiche ---------- */
function regCard(d) {
  const f = d.fiche; if (!f) return '';
  const s = REG_SUPPR[f], r = regFiche(f), bb = regBonifs(f);
  if (!s && !r && !bb.length) return '';
  return `<div class="card" id="regCard">${s ? `<div class="alert bad"><b>${esc(f)} est supprimée</b> : ${esc(s.txt)}, effet au ${frDate(s.eff)}. ${esc(s.rec)} Une opération engagée après cette date ne peut plus être valorisée avec cette fiche.</div>` : ''}
    ${r ? `<h2>Réglementation ${esc(f)}</h2><p class="small">${esc(r[1])}, version ${esc(r[2])}${r[3] ? ' applicable aux opérations engagées à compter du ' + frDate(r[3]) : ''}. ${esc(r[4])}</p>` : ''}
    ${bb.length ? `<h3>Bonifications possibles</h3><ul class="regb">${bb.map(b => `<li><b>${esc(b[1])}</b> (${esc(b[3])}) : ${esc(b[2])} <span class="muted">${esc(b[4])}</span></li>`).join('')}</ul>` : ''}
    <p class="small"><a href="#/reglementation">Toute la réglementation</a></p></div>`;
}
const _dossierReg = renderDossier;
renderDossier = function (tab) {
  _dossierReg(tab);
  if (D && (tab === 'client' || !tab)) regPut();
};
function regPut() { const t = $('#tab'); if (t && D && !$('#regCard')) { const h = regCard(D); if (h) t.insertAdjacentHTML('afterbegin', h); } }
if (typeof tabDevis === 'function') { const _tdReg = tabDevis; tabDevis = async function () { await _tdReg.apply(this, arguments); regPut(); }; }

document.head.insertAdjacentHTML('beforeend', `<style>
.regtx{display:grid;grid-template-columns:minmax(180px,260px) minmax(0,1fr);gap:var(--space-2) var(--space-4);margin:0}
.regtx dt{font-weight:700}.regtx dd{margin:0}
.regb{margin:0 0 var(--space-2);padding-left:18px}.regb li{margin-bottom:6px;font-size:14px}
@media (max-width:900px){.regtx{grid-template-columns:1fr}}
</style>`);
