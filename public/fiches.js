/* ---------- Fiches CEE en vigueur, maison individuelle, PAC collectives, catalogue Pixel ----------
   Liste des fiches : catalogue officiel (84e arrêté), fiches abrogées ou échues retirées. Tout autre code reste saisissable.
   PAC collectives BAR-TH-179/180 (vA81-2) et BAT-TH-163/164 : forfaits officiels, facteur R et Coup de pouce
   « Chauffage des bâtiments résidentiels collectifs et tertiaires » (x3 air/eau, x4 eau/eau).
   Plafonds de revenus 2026 : arrêté du 22/12/2025, catégories renommées au 16/11/2026. */

const FICHES_CEE = {
  residentiel: [
    ['BAR-EN-101', 'Isolation de combles ou de toitures', 'mi'], ['BAR-EN-102', 'Isolation des murs', 'mi'], ['BAR-EN-103', 'Isolation d\'un plancher', 'mi'],
    ['BAR-EN-104', 'Fenêtre ou porte-fenêtre complète avec vitrage isolant', 'mi'], ['BAR-EN-105', 'Isolation des toitures terrasses', 'mi'],
    ['BAR-EN-106', 'Isolation de combles ou de toitures (outre-mer)'], ['BAR-EN-107', 'Isolation des murs (outre-mer)'], ['BAR-EN-108', 'Fermeture isolante', 'mi'],
    ['BAR-EN-109', 'Réduction des apports solaires par la toiture (outre-mer)'], ['BAR-EN-110', 'Fenêtre avec vitrage pariétodynamique', 'mi'],
    ['BAR-SE-104', 'Réglage des organes d\'équilibrage d\'une installation de chauffage'], ['BAR-SE-105', 'Contrat de performance énergétique Services'],
    ['BAR-EQ-115', 'Dispositif d\'affichage et d\'interprétation des consommations d\'énergie', 'mi'], ['BAR-SE-106', 'Service de suivi des consommations d\'énergie', 'mi'], ['BAR-SE-107', 'Abaissement de la température de retour vers un réseau de chaleur'],
    ['BAR-SE-108', 'Désembouage d\'un réseau hydraulique individuel de chauffage', 'mi'],
    ['BAR-TH-101', 'Chauffe-eau solaire individuel', 'mi'], ['BAR-TH-102', 'Chauffe-eau solaire collectif'], ['BAR-TH-110', 'Radiateur basse température', 'mi'],
    ['BAR-TH-111', 'Régulation par sonde de température extérieure'], ['BAR-TH-112', 'Appareil indépendant de chauffage au bois', 'mi'],
    ['BAR-TH-113', 'Chaudière biomasse individuelle', 'mi'], ['BAR-TH-116', 'Plancher chauffant hydraulique à basse température', 'mi'],
    ['BAR-TH-117', 'Robinet thermostatique', 'mi'], ['BAR-TH-122', 'Récupérateur de chaleur à condensation'], ['BAR-TH-123', 'Optimiseur de relance en chauffage collectif'],
    ['BAR-TH-124', 'Chauffe-eau solaire individuel (outre-mer)'], ['BAR-TH-125', 'Ventilation double flux', 'mi'], ['BAR-TH-127', 'Ventilation simple flux hygroréglable', 'mi'],
    ['BAR-TH-129', 'Pompe à chaleur air/air', 'mi'], ['BAR-TH-130', 'Surperformance énergétique d\'un bâtiment neuf'], ['BAR-TH-135', 'Chauffe-eau solaire collectif (outre-mer)'],
    ['BAR-TH-137', 'Raccordement d\'un bâtiment résidentiel à un réseau de chaleur'], ['BAR-TH-139', 'Variation électronique de vitesse sur une pompe'],
    ['BAR-TH-141', 'Climatiseur performant (outre-mer)'], ['BAR-TH-143', 'Système solaire combiné', 'mi'], ['BAR-TH-148', 'Chauffe-eau thermodynamique à accumulation', 'mi'],
    ['BAR-TH-155', 'Ventilation hybride hygroréglable', 'mi'], ['BAR-TH-158', 'Émetteur électrique à régulation électronique avancée', 'mi'],
    ['BAR-TH-159', 'Pompe à chaleur hybride individuelle', 'mi'], ['BAR-TH-161', 'Isolation de points singuliers d\'un réseau'],
    ['BAR-TH-162', 'Capteurs solaires hybrides photovoltaïques et thermiques', 'mi'], ['BAR-TH-165', 'Chaudière biomasse collective'],
    ['BAR-TH-168', 'Dispositif solaire thermique', 'mi'], ['BAR-TH-169', 'Pompe à chaleur collective pour l\'eau chaude sanitaire'],
    ['BAR-TH-171', 'Pompe à chaleur de type air/eau', 'mi'], ['BAR-TH-172', 'Pompe à chaleur de type eau/eau ou sol/eau', 'mi'],
    ['BAR-TH-173', 'Régulation par programmation horaire pièce par pièce', 'mi'], ['BAR-TH-174', 'Rénovation d\'ampleur d\'une maison individuelle', 'mi'],
    ['BAR-TH-175', 'Rénovation d\'ampleur d\'un appartement'], ['BAR-TH-176', 'Régulation d\'un chauffe-eau électrique à effet Joule', 'mi'],
    ['BAR-TH-177', 'Rénovation globale d\'un bâtiment résidentiel collectif'], ['BAR-TH-178', 'Système géothermique collectif'],
    ['BAR-TH-179', 'Pompe à chaleur collective de type air/eau'], ['BAR-TH-180', 'Pompe à chaleur collective de type eau/eau ou eau glycolée/eau']
  ],
  tertiaire: [
    ['BAT-EN-101', 'Isolation de combles ou de toitures'], ['BAT-EN-102', 'Isolation des murs'], ['BAT-EN-103', 'Isolation d\'un plancher'],
    ['BAT-EN-104', 'Fenêtre ou porte-fenêtre complète avec vitrage isolant'], ['BAT-EN-106', 'Isolation de combles ou de toitures (outre-mer)'],
    ['BAT-EN-107', 'Isolation des toitures terrasses'], ['BAT-EN-108', 'Isolation des murs (outre-mer)'], ['BAT-EN-109', 'Réduction des apports solaires par la toiture (outre-mer)'],
    ['BAT-EN-110', 'Protection des baies contre le rayonnement solaire (outre-mer)'], ['BAT-EN-111', 'Fenêtre avec vitrage pariétodynamique'], ['BAT-EN-112', 'Revêtement réflectif de toiture'],
    ['BAT-EQ-117', 'Installation frigorifique au CO2 subcritique ou transcritique'], ['BAT-EQ-123', 'Moto-variateur synchrone à aimants permanents ou à réluctance'],
    ['BAT-EQ-124', 'Fermeture des meubles frigorifiques à température positive'], ['BAT-EQ-125', 'Fermeture des meubles frigorifiques à température négative'],
    ['BAT-EQ-129', 'Lanterneaux d\'éclairage zénithal'], ['BAT-EQ-130', 'Système de condensation frigorifique à haute efficacité'], ['BAT-EQ-131', 'Conduits de lumière naturelle'],
    ['BAT-EQ-134', 'Meuble frigorifique de vente à groupe intégré'],
    ['BAT-SE-103', 'Réglage des organes d\'équilibrage d\'une installation de chauffage'], ['BAT-SE-104', 'Contrat de performance énergétique Services chauffage'],
    ['BAT-SE-105', 'Abaissement de la température de retour vers un réseau de chaleur'],
    ['BAT-TH-103', 'Plancher chauffant hydraulique à basse température'], ['BAT-TH-105', 'Radiateur basse température'], ['BAT-TH-108', 'Régulation par programmation d\'intermittence'],
    ['BAT-TH-109', 'Optimiseur de relance en chauffage collectif'], ['BAT-TH-110', 'Récupérateur de chaleur à condensation'], ['BAT-TH-111', 'Chauffe-eau solaire collectif'],
    ['BAT-TH-112', 'Variation électronique de vitesse sur un moteur asynchrone'], ['BAT-TH-115', 'Climatiseur performant (outre-mer)'], ['BAT-TH-116', 'Système de gestion technique du bâtiment'],
    ['BAT-TH-121', 'Chauffe-eau solaire (outre-mer)'], ['BAT-TH-122', 'Programmateur d\'intermittence pour la climatisation (outre-mer)'],
    ['BAT-TH-125', 'Ventilation simple flux à débit constant ou modulé'], ['BAT-TH-126', 'Ventilation double flux avec échangeur'],
    ['BAT-TH-127', 'Raccordement d\'un bâtiment tertiaire à un réseau de chaleur'], ['BAT-TH-134', 'Haute pression flottante sur groupe froid'],
    ['BAT-TH-135', 'Haute pression flottante sur groupe froid (outre-mer)'], ['BAT-TH-139', 'Récupération de chaleur sur groupe de production de froid'],
    ['BAT-TH-142', 'Système de déstratification d\'air'], ['BAT-TH-143', 'Ventilo-convecteurs haute performance'], ['BAT-TH-145', 'Basse pression flottante sur groupe froid'],
    ['BAT-TH-153', 'Confinement des allées froides et chaudes d\'un data center'], ['BAT-TH-154', 'Récupération instantanée de chaleur sur eaux grises'],
    ['BAT-TH-156', 'Freecooling par eau de refroidissement'], ['BAT-TH-157', 'Chaudière biomasse collective'], ['BAT-TH-158', 'Pompe à chaleur réversible air/air'],
    ['BAT-TH-159', 'Raccordement d\'un bâtiment tertiaire à un réseau de froid'], ['BAT-TH-162', 'Système géothermique'],
    ['BAT-TH-163', 'Pompe à chaleur de type air/eau'], ['BAT-TH-164', 'Pompe à chaleur de type eau/eau ou eau glycolée/eau']
  ],
  industriel: [
    ['IND-BA-110', 'Déstratificateur ou brasseur d\'air'], ['IND-BA-113', 'Lanterneaux d\'éclairage zénithal'], ['IND-BA-114', 'Conduits de lumière naturelle'],
    ['IND-BA-117', 'Chauffage décentralisé performant'], ['IND-EN-101', 'Isolation des murs (outre-mer)'], ['IND-EN-102', 'Isolation de combles ou de toitures (outre-mer)'],
    ['IND-UT-102', 'Variation électronique de vitesse sur un moteur asynchrone'], ['IND-UT-103', 'Récupération de chaleur sur un compresseur d\'air'],
    ['IND-UT-104', 'Économiseur sur les fumées d\'une chaudière vapeur'], ['IND-UT-105', 'Brûleur micromodulant sur chaudière industrielle'],
    ['IND-UT-113', 'Système de condensation frigorifique à haute efficacité'], ['IND-UT-114', 'Moto-variateur synchrone à aimants permanents ou à réluctance'],
    ['IND-UT-115', 'Basse pression flottante sur groupe froid'], ['IND-UT-116', 'Haute pression flottante sur groupe froid'],
    ['IND-UT-118', 'Brûleur avec récupération de chaleur sur four industriel'], ['IND-UT-120', 'Compresseur d\'air basse pression à vis ou centrifuge'],
    ['IND-UT-122', 'Sécheur d\'air comprimé à adsorption'], ['IND-UT-124', 'Séquenceur électronique de centrale d\'air comprimé'],
    ['IND-UT-125', 'Traitement d\'eau performant sur chaudière vapeur'], ['IND-UT-127', 'Système de transmission performant'],
    ['IND-UT-129', 'Presse à injecter tout électrique ou hybride'], ['IND-UT-130', 'Condenseur sur les fumées d\'une chaudière vapeur'],
    ['IND-UT-131', 'Isolation thermique de surfaces planes ou cylindriques'], ['IND-UT-132', 'Moteur asynchrone de classe IE4'],
    ['IND-UT-133', 'Pilotage électronique de moteur avec récupération d\'énergie'], ['IND-UT-134', 'Mesurage d\'indicateurs de performance énergétique'],
    ['IND-UT-135', 'Freecooling par eau de refroidissement'], ['IND-UT-137', 'Pompe à chaleur en rehausse de chaleur fatale'],
    ['IND-UT-138', 'Conversion de chaleur fatale en électricité ou en air comprimé'], ['IND-UT-139', 'Système de stockage de chaleur fatale']
  ],
  agricole: [
    ['AGRI-EQ-101', 'Module d\'intégration de température sur ordinateur climatique'], ['AGRI-EQ-102', 'Double écran thermique'], ['AGRI-EQ-104', 'Écrans thermiques latéraux'],
    ['AGRI-EQ-106', 'Régulation de la ventilation des silos de céréales'], ['AGRI-EQ-111', 'Simple écran thermique'], ['AGRI-EQ-112', 'Double paroi gonflable'],
    ['AGRI-TH-102', 'Dispositif de stockage d\'eau chaude'], ['AGRI-TH-103', 'Pré-refroidisseur de lait'], ['AGRI-TH-104', 'Récupération de chaleur sur groupe froid hors tank à lait'],
    ['AGRI-TH-105', 'Récupérateur de chaleur sur tank à lait'], ['AGRI-TH-108', 'Pompe à chaleur air/eau ou eau/eau (serres)'],
    ['AGRI-TH-113', 'Échangeur air/air en bâtiment d\'élevage de volailles'], ['AGRI-TH-118', 'Double tube de chauffage pour serres'],
    ['AGRI-UT-101', 'Moto-variateur synchrone à aimants permanents ou à réluctance'], ['AGRI-UT-102', 'Variation électronique de vitesse sur moteur asynchrone'],
    ['AGRI-UT-103', 'Basse pression flottante sur groupe froid'], ['AGRI-UT-104', 'Haute pression flottante sur groupe froid']
  ],
  reseaux: [
    ['RES-CH-103', 'Réhabilitation d\'un poste de livraison de chaleur (tertiaire)'], ['RES-CH-104', 'Réhabilitation d\'un poste de livraison de chaleur (résidentiel)'],
    ['RES-CH-105', 'Passage d\'un réseau de chaleur en basse température'], ['RES-CH-106', 'Calorifugeage des canalisations d\'un réseau de chaleur'],
    ['RES-CH-108', 'Récupération de chaleur fatale vers un réseau de chaleur'], ['RES-EC-104', 'Rénovation d\'éclairage extérieur']
  ]
};
FICHES_CEE.maison = FICHES_CEE.residentiel.filter(x => x[2] === 'mi');
const FICHE_TITRE = Object.fromEntries(Object.values(FICHES_CEE).flat().map(([k, l]) => [k, l]));

// secteurs : maison individuelle et réseaux de chaleur en plus
if (!SECTEURS.some(s => s[0] === 'maison')) SECTEURS.splice(2, 0, ['maison', 'Maison individuelle']);
if (!SECTEURS.some(s => s[0] === 'reseaux')) SECTEURS.push(['reseaux', 'Réseau de chaleur ou de froid']);
SECTEURS.forEach(([k, l]) => { SECT_LAB[k] = l; });
SECT_PREFIX.maison = 'BAR-'; SECT_PREFIX.reseaux = 'RES-';
Object.keys(FICHES_CEE).forEach(k => { FICHES_LISTE[k] = FICHES_CEE[k].map(([c, l]) => [c, c + ' ' + l]); });

/* ---------- Revenus du ménage (CEE 2026) ---------- */
const PLAFONDS_2026 = {
  // [1, 2, 3, 4, 5 personnes, par personne en plus]
  tresModeste: { idf: [24031, 35270, 42357, 49455, 56580, 7116], autres: [17363, 25393, 30540, 35676, 40835, 5151] },
  precarite: { idf: [29253, 42933, 51564, 60208, 68877, 8663], autres: [22259, 32553, 39148, 45735, 52348, 6598] },
  // revenus intermédiaires (profil Anah), catégorie créée par l'arrêté du 8/12/2026 pour les PAC BAR-TH-171/172
  intermediaire: { idf: [40851, 60051, 71846, 84562, 96817, 12257], autres: [31185, 45842, 55196, 64550, 73907, 9357] }
};
const CAT_LAB = { tresModeste: 'Très modeste', precarite: 'Précarité énergétique (modeste)', intermediaire: 'Revenus intermédiaires', autres: 'Autres ménages' };
const isPrecaire = c => c === 'tresModeste' || c === 'precarite';
const IDF = ['75', '77', '78', '91', '92', '93', '94', '95'];
function plafond(t, idf, nb) { const a = PLAFONDS_2026[t][idf ? 'idf' : 'autres']; nb = Math.max(1, Math.round(n(nb) || 1)); return nb <= 5 ? a[nb - 1] : a[4] + (nb - 5) * a[5]; }
function categorieMenage(m, cp) {
  if (!m || !n(m.personnes) || m.rfr === '' || m.rfr === undefined) return '';
  const idf = IDF.includes(CEE.depFromCP(cp || '')), r = n(m.rfr);
  if (r <= plafond('tresModeste', idf, m.personnes)) return 'tresModeste';
  if (r <= plafond('precarite', idf, m.personnes)) return 'precarite';
  if (r <= plafond('intermediaire', idf, m.personnes)) return 'intermediaire';
  return 'autres';
}
const cpOf = d => (d.travaux || {}).cp || (((d.travaux || {}).adresse || '').match(/\b\d{5}\b/) || [''])[0];
function menageRetenu(d) { const m = d.menage || {}; return m.statut === 'bailleur' ? m.locataire : m.proprietaire; }

/* ---------- PAC collectives BAR-TH-179/180, BAT-TH-163/164 ---------- */
const PAC_FICHES = ['BAR-TH-179', 'BAR-TH-180', 'BAT-TH-163', 'BAT-TH-164'];
const PAC_USAGES = [['ch', 'Chauffage seul'], ['ch_ecs', 'Chauffage et eau chaude sanitaire'], ['ch_ecs_froid', 'Chauffage, eau chaude sanitaire et refroidissement']];
const BAR_PAC = { // montant par appartement, [chauffage seul, chauffage + ECS], [H1, H2, H3]
  c1: [[100000, 84000, 60000], [146000, 127000, 100000]], c2: [[107000, 89000, 64000], [155000, 135000, 107000]],
  c3: [[112000, 93000, 67000], [163000, 142000, 112000]], c4: [[115000, 96000, 69000], [167000, 146000, 115000]], c5: [[117000, 97000, 70000], [170000, 148000, 117000]]
};
const BAT_SECT = [['hotel', 'Hôtellerie, restauration', 0.7], ['sante', 'Santé', 1.1], ['ens', 'Enseignement', 0.8], ['bureaux', 'Bureaux', 1.2], ['commerce', 'Commerces', 0.9], ['autres', 'Autres secteurs', 0.7]];
const ZI = { H1: 0, H2: 1, H3: 2 };
function pacCalc(d) {
  const p = d.pac || {}, fiche = d.fiche, bar = fiche.startsWith('BAR'), out = { kwh: 0, base: 0, R: 1, coef: 1, alerts: [], detail: '' };
  const zone = p.zone || (d.travaux || {}).zone || CEE.zoneOf(CEE.depFromCP(cpOf(d))) || '', zi = ZI[zone];
  if (zi === undefined) { out.alerts.push(['warn', 'Zone climatique inconnue : renseignez le code postal des travaux ou choisissez la zone.']); return out; }
  const ppac = n(p.pPac), pch = n(p.pChauff), etas = n(p.etas), cop = n(p.cop), usage = p.usage || 'ch_ecs';
  const ratio = pch > 0 && ppac > 0 ? ppac / pch : 1; out.R = ratio < 0.4 ? Math.round(ratio * 1000) / 1000 : 1;
  const etasMin = p.temp === 'bt' ? 126 : 111;
  if (bar) {
    if (ppac > 400) out.alerts.push(['bad', 'BAR-TH-179/180 : puissance de la PAC limitée à 400 kW.']);
    if (!etas) { out.alerts.push(['warn', 'Renseignez l\'ETAS de la PAC.']); return out; }
    if (etas < etasMin) { out.alerts.push(['bad', `ETAS ${etas} % inférieure au minimum de ${etasMin} % (${p.temp === 'bt' ? 'basse température, ETAS à 35 °C' : 'moyenne ou haute température, ETAS à 55 °C'}).`]); return out; }
    const cls = etas < 126 ? 'c1' : etas < 150 ? 'c2' : etas < 175 ? 'c3' : etas < 190 ? 'c4' : 'c5';
    const amt = BAR_PAC[cls][usage === 'ch' ? 0 : 1][zi], nb = n(p.nbApp);
    if (!nb) { out.alerts.push(['warn', 'Renseignez le nombre d\'appartements chauffés.']); return out; }
    out.base = amt * nb * out.R;
    out.detail = `${fnum(amt)} kWh cumac par appartement (${usage === 'ch' ? 'chauffage seul' : 'chauffage et ECS'}, ETAS ${etas} %, zone ${zone}) × ${fnum(nb)} appartements × R ${fnum(out.R, out.R < 1 ? 3 : 0)}`;
  } else {
    const S = n(p.surface), sect = BAT_SECT.find(x => x[0] === (p.secteurBat || 'bureaux')) || BAT_SECT[3];
    let v = 0, cl = '';
    if (ppac > 400) {
      if (!cop) { out.alerts.push(['warn', 'PAC de plus de 400 kW : renseignez le COP (EN 14511-2).']); return out; }
      if (cop < 3.4) { out.alerts.push(['bad', `COP ${cop} inférieur au minimum de 3,4.`]); return out; }
      v = (cop < 4.5 ? [1100, 900, 600] : [1200, 1000, 700])[zi]; cl = `COP ${cop}`;
    } else {
      if (!etas) { out.alerts.push(['warn', 'Renseignez l\'ETAS de la PAC.']); return out; }
      if (etas < etasMin) { out.alerts.push(['bad', `ETAS ${etas} % inférieure au minimum de ${etasMin} %.`]); return out; }
      v = (etas < 126 ? [1100, 900, 600] : etas < 175 ? [1200, 1000, 700] : [1300, 1000, 700])[zi]; cl = `ETAS ${etas} %`;
    }
    if (!S) { out.alerts.push(['warn', 'Renseignez la surface chauffée par la PAC.']); return out; }
    out.base = v * S * sect[2] * out.R;
    out.detail = `${fnum(v)} kWh cumac par m² (${cl}, zone ${zone}) × ${fnum(S)} m² × secteur ${sect[1].toLowerCase()} ${fnum(sect[2], 1)} × R ${fnum(out.R, out.R < 1 ? 3 : 0)}`;
  }
  if (usage === 'ch_ecs_froid') out.alerts.push(['info', bar ? 'Le refroidissement ne change pas le forfait : la fiche distingue seulement chauffage seul et chauffage avec ECS.' : 'La fiche BAT ne distingue pas les usages : le forfait est le même.']);
  if (p.cdp && ['gaz', 'fioul', 'charbon'].includes(p.energie)) out.coef = /180|164/.test(fiche) ? 4 : 3;
  else if (p.cdp) out.alerts.push(['warn', 'Coup de pouce : la PAC doit remplacer une chaudière au charbon, au fioul ou au gaz.']);
  out.kwh = Math.round(out.base * out.coef);
  return out;
}

/* ---------- Coefficient de bonification sur les autres fiches ---------- */
function bonifOf(d) { return n(d.bonifCoef) || 1; }
function syncKwh(d) {
  if (PAC_FICHES.includes(d.fiche)) { d.kwhManuel = String(pacCalc(d).kwh || ''); return; }
  if (d.kwhBase !== undefined && d.kwhBase !== '') d.kwhManuel = String(Math.round(n(d.kwhBase) * bonifOf(d)));
}
function refreshCeeLine() { const L = (D.devis || {}).lines || [], i = L.findIndex(l => l.kind === 'cee'); if (i >= 0) L[i] = Object.assign(mdCeeLine(D), { id: L[i].id }); }


/* ---------- Listes de suggestions (datalist) construites une seule fois par version du catalogue ----------
   Les listes de milliers de références ne sont plus reconstruites à chaque champ modifié. */
function dlKey() { const b = (window.CAT && CAT.produits) || [], ov = (S && S.produits) || {}; return b.length + '|' + Object.keys(ov).length + '|' + ((b[0] || {}).ref || '') + '|' + ((b[b.length - 1] || {}).ref || '') + '|' + (window.__prodStamp || 0); }
function dlCache(id, build) {
  let host = document.getElementById('dlHost'); if (!host) { host = document.createElement('div'); host.id = 'dlHost'; host.hidden = true; document.body.appendChild(host); }
  const key = dlKey(); let el = document.getElementById(id);
  if (el && el.parentNode !== host) { el.remove(); el = null; }
  if (!el || el.dataset.k !== key) { if (!el) { el = document.createElement('datalist'); el.id = id; host.appendChild(el); } el.innerHTML = build(); el.dataset.k = key; }
  return '';
}

/* ---------- Cartes de l'onglet devis ---------- */
function sel(id, opts, v) { return `<select id="${id}">${opts.map(([k, l]) => `<option value="${esc(k)}" ${String(v ?? '') === String(k) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`; }
function inp(id, v, ph) { return `<input id="${id}" inputmode="decimal" value="${esc(v ?? '')}" ${ph ? `placeholder="${esc(ph)}"` : ''}>`; }

function menageCard() {
  const m = D.menage = D.menage || {};
  const cpT = cpOf(D);
  const bloc = (k, t) => { const x = m[k] = m[k] || {}; const c = categorieMenage(x, cpT); return `<div><h3>${t}</h3><div class="grid g3"><label class="f">Nom<input data-mn="${k}.nom" value="${esc(x.nom || '')}"></label><label class="f">Personnes dans le foyer<input data-mn="${k}.personnes" inputmode="numeric" value="${esc(x.personnes || '')}"></label><label class="f">Revenu fiscal de référence (€)<input data-mn="${k}.rfr" inputmode="decimal" value="${esc(x.rfr ?? '')}"></label></div>${c ? `<p class="small">Catégorie : <span class="pill ${c === 'autres' ? 'i' : 'g'}">${CAT_LAB[c]}</span></p>` : ''}</div>`; };
  const ret = categorieMenage(menageRetenu(D), cpT);
  return `<div class="card" id="mnCard"><h2>Maison individuelle : occupants et revenus</h2>
    <p class="sub">Plafonds 2026 ${IDF.includes(CEE.depFromCP(cpT)) ? 'Île-de-France' : 'hors Île-de-France'}${cpT ? '' : ' (code postal des travaux à renseigner)'}. Pour un logement loué, ce sont les revenus du locataire qui comptent.</p>
    <div class="grid g3"><label class="f">Statut du propriétaire${sel('mnStatut', [['occupant', 'Propriétaire occupant'], ['bailleur', 'Propriétaire bailleur (logement loué)']], m.statut || 'occupant')}</label>
    <label class="f">Résidence principale${sel('mnRP', [['oui', 'Oui'], ['non', 'Non, résidence secondaire']], m.rp || 'oui')}</label>
    <label class="f">Logement de plus de 2 ans${sel('mnAge', [['oui', 'Oui'], ['non', 'Non']], m.plus2ans || 'oui')}</label></div>
    ${bloc('proprietaire', 'Propriétaire')}${m.statut === 'bailleur' ? bloc('locataire', 'Locataire') : ''}
    ${ret ? `<div class="alert ${!isPrecaire(ret) ? 'info' : 'ok'} small">Ménage retenu pour les CEE : <b>${CAT_LAB[ret]}</b>${ret === 'intermediaire' ? '. Hors précarité : seules les PAC BAR-TH-171/172 ont une bonification propre à cette catégorie.' : !isPrecaire(ret) ? '' : '. Les bonifications précarité s\'appliquent selon la fiche et le Coup de pouce'}.</div>` : ''}
    ${m.rp === 'non' ? '<div class="alert warn small">Résidence secondaire : plusieurs fiches et les Coups de pouce exigent une résidence principale.</div>' : ''}
    <details><summary class="small">Fiches ouvertes en maison individuelle (${FICHES_CEE.maison.length})</summary><p class="small">${FICHES_CEE.maison.map(([k, l]) => `<b>${k}</b> ${esc(l)}`).join('<br>')}</p></details></div>`;
}

function pacCard() {
  const p = D.pac = D.pac || { usage: 'ch_ecs', temp: 'mt', energie: 'gaz', cdp: true, secteurBat: 'bureaux' }, bar = D.fiche.startsWith('BAR'), r = pacCalc(D);
  const zone = p.zone || (D.travaux || {}).zone || CEE.zoneOf(CEE.depFromCP(cpOf(D))) || '';
  const prods = (window.CAT && CAT.produits || []).filter(x => x.etas || x.cop);
  return `<div class="card" id="pacCard"><h2>Calcul ${esc(D.fiche)} : ${esc(FICHE_TITRE[D.fiche] || '')}</h2>
    <div class="grid g3">
      <label class="f">Usage de la PAC${sel('pacUsage', PAC_USAGES, p.usage)}</label>
      <label class="f">Température de la PAC${sel('pacTemp', [['mt', 'Moyenne ou haute température'], ['bt', 'Basse température']], p.temp)}</label>
      <label class="f">Zone climatique${sel('pacZone', [['', zone ? `${zone} (adresse des travaux)` : 'à choisir'], ['H1', 'H1'], ['H2', 'H2'], ['H3', 'H3']], p.zone || '')}</label>
      ${prods.length ? `<label class="f">PAC du catalogue<input id="pacProd" list="pacProds" value="${esc(p.produit || '')}" placeholder="Référence Pixel" autocomplete="off">${dlCache('pacProds', () => prods.slice(0, 1500).map(x => `<option value="${esc(x.ref)}">${esc([x.mq, x.etas ? 'ETAS ' + x.etas : '', x.pth ? x.pth : ''].filter(Boolean).join(', '))}</option>`).join(''))}</label>` : ''}
      <label class="f">Nombre de PAC${inp('pacNb', p.nb, '1')}</label>
      <label class="f">ETAS de la PAC (%)${inp('pacEtas', p.etas, bar ? '≥ 111 %' : '')}</label>
      ${bar ? '' : `<label class="f">COP (PAC de plus de 400 kW)${inp('pacCop', p.cop)}</label>`}
      <label class="f">Puissance thermique totale des PAC (kW)${inp('pacP', p.pPac)}</label>
      <label class="f">Puissance totale de la chaufferie après travaux (kW)${inp('pacPch', p.pChauff, 'PAC + appoints')}</label>
      ${bar ? `<label class="f">Nombre d'appartements chauffés${inp('pacApp', p.nbApp)}</label>` : `<label class="f">Surface chauffée par la PAC (m²)${inp('pacS', p.surface)}</label><label class="f">Secteur d'activité${sel('pacSect', BAT_SECT.map(([k, l, f]) => [k, `${l} (${String(f).replace('.', ',')})`]), p.secteurBat)}</label>`}
      <label class="f">Énergie de la chaudière remplacée${sel('pacEn', [['gaz', 'Gaz'], ['fioul', 'Fioul'], ['charbon', 'Charbon'], ['aucune', 'Équipement non remplacé']], p.energie)}</label>
      <label class="f">Coup de pouce Chauffage collectif${sel('pacCdp', [['1', 'Oui, délégataire signataire de la charte'], ['', 'Non']], p.cdp ? '1' : '')}</label>
    </div>
    ${r.alerts.map(([l, t]) => `<div class="alert ${l === 'bad' ? 'bad' : l === 'info' ? 'info' : 'warn'} small">${esc(t)}</div>`).join('')}
    ${r.base ? `<p class="small">${esc(r.detail)} = ${fnum(Math.round(r.base))} kWh cumac${r.coef > 1 ? `, bonifié × ${r.coef} (Coup de pouce)` : ''}.</p><p><b>${fnum(r.kwh)} kWh cumac</b>, prime ${euro(comp().fin.primeTTC)} TTC avec le délégataire du devis.</p>` : ''}
    <details><summary class="small">Champs à renseigner dans Pixel pour cette opération</summary><p class="small">Produit : usage de PAC, type de PAC, température (basse, moyenne ou haute), efficacité énergétique saisonnière, puissance thermique nominale, COP. Opération : quantité, ${bar ? 'nombre d\'appartements' : 'surface chauffée'}, puissance nominale totale de la chaufferie après travaux, facteur R, énergie de la chaudière remplacée, marque et référence de la chaudière remplacée (c\'est elle qui ouvre le Coup de pouce).</p></details></div>`;
}

function bonifCard() {
  const v = D.kwhBase !== undefined && D.kwhBase !== '' ? D.kwhBase : (D.kwhManuel || '');
  const cat = D.secteur === 'maison' ? categorieMenage(menageRetenu(D), cpOf(D)) : '';
  return `<div class="card" id="bnCard"><h2>kWh cumac de l'opération</h2><div class="grid g3">
    <label class="f">kWh cumac du forfait de la fiche${inp('bnBase', v)}</label>
    <label class="f">Coefficient de bonification${inp('bnCoef', D.bonifCoef || '', '1')}</label>
    <label class="f">Motif de la bonification<input id="bnMotif" value="${esc(D.bonifMotif || '')}" placeholder="${isPrecaire(cat) || cat === 'intermediaire' ? 'ex. Coup de pouce, ménage ' + CAT_LAB[cat].toLowerCase() : 'ex. Coup de pouce'}"></label></div>
    ${pacIndivBareme(D, cat, v)}
    <p class="small">Total : <b>${fnum(n(D.kwhManuel))} kWh cumac</b>, prime ${euro(comp().fin.primeTTC)} TTC.</p></div>`;
}
/* Bonifications PAC individuelles BAR-TH-171/172 : arrêté du 8/12/2026 (JO 10/12), opérations engagées à compter du 11/12/2026
   (depuis le 28/11/2026 pour les personnes physiques et syndicats de copropriété si le rôle actif et incitatif le permet).
   Conditions : résidence principale, PAC agréée qualité et résilience industrielle, remplacement d'une chaudière charbon, fioul ou gaz,
   pas de dossier MaPrimeRénov' déposé avant le 01/01/2027 pour les mêmes travaux (sauf refus de l'Anah). */
const PAC_INDIV_BAREME = {
  'BAR-TH-171': { tresModeste: [5, 358000, 800000], precarite: [3, 358000, 800000], intermediaire: [5, 690000, 0], autres: [5, 0, 0] },
  'BAR-TH-172': { tresModeste: [5, 787000, 1215000], precarite: [3, 644000, 1215000], intermediaire: [5, 828000, 0], autres: [5, 0, 0] }
};
function pacIndivKwh(fiche, cat, base) { const b = (PAC_INDIV_BAREME[fiche] || {})[cat || 'autres']; if (!b || !n(base)) return null; let k = n(base) * b[0] + b[1]; if (b[2]) k = Math.min(k, b[2]); return { k: Math.round(k), b }; }
function pacIndivBareme(d, cat, base) {
  if (typeof FPAC !== 'undefined' && FPAC[d.fiche]) return '<p class="small muted">Volume calculé automatiquement dans le cadre « Volume CEE » ci-dessous (forfait de la fiche et bonification).</p>';
  if (!PAC_INDIV_BAREME[d.fiche]) return '';
  const r = pacIndivKwh(d.fiche, cat, base);
  if (!cat) return `<div class="alert info small">Bonification PAC (arrêté du 8/12/2026) : renseignez les revenus du ménage pour calculer le barème.</div>`;
  if (!r) return `<div class="alert info small">Bonification PAC (arrêté du 8/12/2026) : saisissez le forfait de la fiche pour calculer le barème.</div>`;
  const [c, f, cap] = r.b;
  return `<div class="alert ok small">Barème du 11/12/2026, ménage ${CAT_LAB[cat || 'autres'].toLowerCase()} : forfait × ${c}${f ? ' + ' + fnum(f) : ''}${cap ? ', plafonné à ' + fnum(cap) : ''} = <b>${fnum(r.k)} kWh cumac</b>. Conditions : résidence principale, PAC agréée qualité et résilience industrielle, chaudière charbon, fioul ou gaz remplacée, pas de dossier MaPrimeRénov' déposé avant le 01/01/2027. <button class="btn s" type="button" id="bnPacApply">Appliquer</button></div>`;
}

const _tabDevis_fc = tabDevis;
tabDevis = async function () {
  if (D && PAC_FICHES.includes(D.fiche) && D.pac) { const b = D.kwhManuel; syncKwh(D); if (b !== D.kwhManuel) { refreshCeeLine(); dirtyD(); } }
  await _tabDevis_fc();
  const op = $('#mdOp'); if (!op || D.secteur === 'libre' || isDestrat(D.fiche)) return;
  const k = $('#mdOpKwh'); if (k) k.closest('label').remove();
  let html = '';
  if (D.secteur === 'maison') html += menageCard();
  if (PAC_FICHES.includes(D.fiche)) { if (!window.CAT) loadCat().then(c => { if (c && $('#pacCard') && !$('#pacProd')) tabDevis(); }); html += pacCard(); }
  else if (D.fiche) html += bonifCard();
  op.insertAdjacentHTML('afterend', html);
  const redo = () => { syncKwh(D); refreshCeeLine(); dirtyD(); tabDevis(); };
  $$('[data-mn]').forEach(el => el.onchange = () => { setP(D.menage, el.dataset.mn, el.value); dirtyD(); tabDevis(); });
  const on = (id, fn) => { const el = $('#' + id); if (el) el.onchange = () => { fn(el.value); redo(); }; };
  on('mnStatut', v => D.menage.statut = v); on('mnRP', v => D.menage.rp = v); on('mnAge', v => D.menage.plus2ans = v);
  const P = D.pac || {};
  on('pacUsage', v => P.usage = v); on('pacTemp', v => P.temp = v); on('pacZone', v => P.zone = v); on('pacEtas', v => P.etas = v); on('pacCop', v => P.cop = v);
  on('pacP', v => P.pPac = v); on('pacPch', v => P.pChauff = v); on('pacApp', v => P.nbApp = v); on('pacS', v => P.surface = v); on('pacSect', v => P.secteurBat = v);
  on('pacEn', v => P.energie = v); on('pacCdp', v => P.cdp = !!v);
  on('pacNb', v => { const old = n(P.nb) || 1; P.nb = v; const pr = P.produit && ((CAT && CAT.produits) || []).find(x => x.ref === P.produit); if (pr && n(pr.pth)) P.pPac = String(Math.round(n(String(pr.pth).replace(',', '.')) * (n(v) || 1) * 10) / 10); else if (n(P.pPac)) P.pPac = String(Math.round(n(P.pPac) / old * (n(v) || 1) * 10) / 10); });
  on('pacProd', v => { P.produit = v; const pr = ((CAT && CAT.produits) || []).find(x => x.ref === v); if (!pr) return; const num = s => n(String(s || '').replace(/[^\d,.]/g, '').replace(',', '.')); if (pr.etas) P.etas = String(num(pr.etas)); if (pr.cop) P.cop = String(num(pr.cop)); if (pr.pth) P.pPac = String(Math.round(num(pr.pth) * (n(P.nb) || 1) * 10) / 10); if (/basse/i.test(pr.des)) P.temp = 'bt'; if (/\+ ?ecs|eau chaude/i.test(pr.des)) P.usage = P.usage || 'ch_ecs'; });
  on('bnBase', v => D.kwhBase = v); on('bnCoef', v => D.bonifCoef = v);
  const pa = $('#bnPacApply'); if (pa) pa.onclick = () => { const cat = categorieMenage(menageRetenu(D), cpOf(D)), r = pacIndivKwh(D.fiche, cat, D.kwhBase); if (!r) return; D.bonifCoef = String(r.k / n(D.kwhBase)); D.kwhManuel = String(r.k); D.bonifMotif = 'Barème PAC du 11/12/2026, ménage ' + CAT_LAB[cat || 'autres'].toLowerCase(); refreshCeeLine(); dirtyD(); tabDevis(); };
  const bm = $('#bnMotif'); if (bm) bm.onchange = () => { D.bonifMotif = bm.value; dirtyD(); };
};

/* ---------- Catalogue Pixel ---------- */
let CAT = null;
async function loadCat() {
  if (CAT) return CAT;
  const u = (S.pixelCat || {}).url; if (!u) return null;
  try { CAT = window.CAT = await (await fetch(u)).json(); } catch (_) { CAT = null; }
  return CAT;
}
function compactPixel(d) {
  if (d && d.produits && d.produits[0] && 'c' in d.produits[0]) return d; // déjà compact
  const M = [...new Set((d.marques || []).map(x => String(x).trim()).filter(x => x && x !== 'AUTRE'))].sort((a, b) => b.length - a.length);
  const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const marque = p => { const s = (p.ref + ' ' + p.des).toUpperCase(); const m = /MARQUE\s*:\s*([A-Z0-9&'. -]{2,30}?)\s*(?:-|,|RÉF|REF|MOD|$)/.exec(s); if (m) { const v = m[1].trim(); const x = M.find(x => x.toUpperCase() === v || v.startsWith(x.toUpperCase())); if (x) return x; } return M.find(x => x.length >= 3 && new RegExp('(^|[^A-Z])' + reEsc(x.toUpperCase()) + '($|[^A-Z])').test(s)) || ''; };
  const produits = (d.produits || []).filter(p => p.ref && !/Doublons/.test(p.cat)).map(p => { const o = { c: p.cat, ref: p.ref, des: String(p.des || '').slice(0, 600) }; const mq = marque(p); if (mq) o.mq = mq; ['etas', 'cop', 'scop', 'pth', 'ep', 'diam', 'r', 'caisson', 'pelec'].forEach(k => { if (p[k]) o[k] = p[k]; }); return o; });
  return { maj: String(d.extrait || new Date().toISOString()).slice(0, 10), produits, prestations: (d.prestations || []).map(x => ({ t: x.titre || x.t || '', d: String(x.designation || x.d || '').slice(0, 1200) })), marques: [...M].sort((a, b) => a.localeCompare(b, 'fr')) };
}
async function importCat(file) {
  try {
    const c = compactPixel(JSON.parse(await file.text()));
    if (!c.produits || !c.produits.length) return toast('Ce fichier ne contient pas de produits Pixel');
    const txt = JSON.stringify(c), dataUrl = 'data:application/json;base64,' + btoa(unescape(encodeURIComponent(txt)));
    if (dataUrl.length > 4.2e6) return toast('Catalogue trop lourd pour l\'envoi');
    toast('Envoi du catalogue…');
    const r = await api('upload', { body: { dataUrl, name: 'catalogue-pixel-' + Date.now() + '.json', dossierId: 'parametres' } });
    S.pixelCat = { url: r.url, maj: c.maj, produits: c.produits.length, prestations: c.prestations.length, marques: c.marques.length };
    await saveS(); CAT = window.CAT = c; toast('Catalogue importé : ' + c.produits.length + ' produits'); renderCatalogue();
  } catch (e) { toast('Import impossible : ' + e.message); }
}
const CQ = { tab: 'produits', q: '', cat: '', mq: '', max: 150 };
function perfOf(p) { return [p.etas && 'ETAS ' + p.etas, p.scop && 'SCOP ' + p.scop, p.cop && 'COP ' + p.cop, p.pth && 'P ' + p.pth, p.r && 'R ' + p.r, p.ep && 'ép. ' + p.ep, p.diam && 'Ø ' + p.diam, p.caisson && 'caisson ' + p.caisson].filter(Boolean).join(', '); }
async function renderCatalogue() {
  await whoami(); if (!isStaff()) { location.hash = '#/'; return; }
  const app = $('#app'); app.innerHTML = '<div class="card"><p class="muted">Chargement du catalogue…</p></div>';
  const c = await loadCat(), info = S.pixelCat || {}, dst = (S.catalogue || []);
  const prods = c ? c.produits : [], cats = [...new Set(prods.map(p => p.c))].sort(), mqs = c ? c.marques : [];
  const q = CQ.q.trim().toLowerCase(), words = q.split(/\s+/).filter(Boolean), hit = s => words.every(w => s.toLowerCase().includes(w));
  let body = '';
  if (CQ.tab === 'produits') {
    const L = prods.filter(p => (!CQ.cat || p.c === CQ.cat) && (!CQ.mq || p.mq === CQ.mq) && (!words.length || hit(p.ref + ' ' + p.des + ' ' + (p.mq || ''))));
    body = `<div class="grid g3"><label class="f">Catégorie<select id="cqCat"><option value="">Toutes</option>${cats.map(x => `<option ${x === CQ.cat ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label><label class="f">Marque<select id="cqMq"><option value="">Toutes</option>${mqs.map(x => `<option ${x === CQ.mq ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label></div>
      <p class="small muted">${fnum(L.length)} produit${L.length > 1 ? 's' : ''}${L.length > CQ.max ? `, ${CQ.max} affichés` : ''}</p>
      <div style="overflow-x:auto"><table class="tbl"><thead><tr><th>Catégorie</th><th>Référence</th><th>Marque</th><th>Désignation</th><th>Performances</th>${D && D.devis ? '<th></th>' : ''}</tr></thead><tbody>
      ${L.slice(0, CQ.max).map((p, i) => `<tr><td class="small">${esc(p.c)}</td><td><b>${esc(p.ref)}</b></td><td class="small">${esc(p.mq || '')}</td><td class="small"><details><summary>${esc(p.des.slice(0, 90))}${p.des.length > 90 ? '…' : ''}</summary>${esc(p.des)}</details></td><td class="small">${esc(perfOf(p))}</td>${D && D.devis ? `<td><button class="btn s" type="button" data-cadd="${esc(p.ref)}">Ajouter au devis</button></td>` : ''}</tr>`).join('')}</tbody></table></div>
      ${L.length > CQ.max ? '<button class="btn s" type="button" id="cqMore">Afficher plus</button>' : ''}`;
  } else if (CQ.tab === 'prestations') {
    const L = (c ? c.prestations : []).filter(x => !words.length || hit(x.t + ' ' + x.d));
    body = `<p class="small muted">${L.length} prestation${L.length > 1 ? 's' : ''}</p><div style="overflow-x:auto"><table class="tbl"><thead><tr><th>Titre</th><th>Désignation</th>${D && D.devis ? '<th></th>' : ''}</tr></thead><tbody>${L.map((x, i) => `<tr><td><b>${esc(x.t)}</b></td><td class="small"><details><summary>${esc(x.d.slice(0, 110))}${x.d.length > 110 ? '…' : ''}</summary>${esc(x.d)}</details></td>${D && D.devis ? `<td><button class="btn s" type="button" data-padd="${(c.prestations || []).indexOf(x)}">Ajouter au devis</button></td>` : ''}</tr>`).join('')}</tbody></table></div>`;
  } else if (CQ.tab === 'marques') {
    const cnt = {}; prods.forEach(p => { if (p.mq) cnt[p.mq] = (cnt[p.mq] || 0) + 1; });
    const L = mqs.filter(x => !words.length || hit(x));
    body = `<p class="small muted">${L.length} marques</p><table class="tbl"><thead><tr><th>Marque</th><th class="r">Produits reconnus</th></tr></thead><tbody>${L.map(x => `<tr><td><a href="#/catalogue" data-gomq="${esc(x)}">${esc(x)}</a></td><td class="r num">${cnt[x] || ''}</td></tr>`).join('')}</tbody></table>`;
  } else {
    body = `<p class="small muted">Modèles utilisés par le dimensionnement BAT-TH-142 et IND-BA-110. Ils se modifient dans <a href="#/settings">Paramètres</a>.</p><table class="tbl"><thead><tr><th>Marque</th><th>Modèle</th><th class="r">Débit V1 (m³/h)</th><th class="r">Puissance V1 (W)</th><th class="r">Pose (m)</th><th class="r">Bruit sol</th><th>Actif</th></tr></thead><tbody>${dst.map(m => `<tr><td>${esc(m.marque)}</td><td><b>${esc(m.modele)}</b></td><td class="r num">${fnum(n(m.debitV1))}</td><td class="r num">${fnum(n(m.puissanceV1))}</td><td class="r num">${esc([m.hMin, m.hMax].filter(Boolean).join(' à '))}</td><td class="r num">${esc(m.bruit || '')}</td><td>${m.actif === false ? 'non' : 'oui'}</td></tr>`).join('')}</tbody></table>`;
  }
  const tabs = [['produits', `Produits${c ? ' (' + fnum(prods.length) + ')' : ''}`], ['prestations', `Prestations${c ? ' (' + c.prestations.length + ')' : ''}`], ['marques', 'Marques'], ['destrat', 'Déstratificateurs']];
  app.innerHTML = `<div class="card"><div class="row"><h1 style="flex:1">Catalogue</h1>${isAdm() ? '<label class="btn s">Importer l\'export Pixel<input type="file" id="cqImp" accept=".json,application/json" hidden></label>' : ''}</div>
    <p class="sub">${c ? `Produits, prestations et marques de Pixel, mis à jour le ${frDate(info.maj || c.maj)}.` : 'Aucun catalogue Pixel importé. Importez le fichier catalogue-pixel.json (dossier Téléchargements).'}${D && D.devis ? ` Les boutons ajoutent la ligne au devis ${esc(D.ref)}.` : ''}</p>
    <nav class="tabs">${tabs.map(([k, l]) => `<a href="#/catalogue" data-ctab="${k}" class="${CQ.tab === k ? 'on' : ''}">${l}</a>`).join('')}</nav>
    ${CQ.tab === 'destrat' ? '' : `<label class="f">Rechercher<input id="cqQ" type="search" value="${esc(CQ.q)}" placeholder="Référence, marque, mot de la désignation"></label>`}
    ${c || CQ.tab === 'destrat' ? body : ''}</div>`;
  $$('[data-ctab]').forEach(a => a.onclick = e => { e.preventDefault(); CQ.tab = a.dataset.ctab; CQ.max = 150; renderCatalogue(); });
  const qi = $('#cqQ'); if (qi) { qi.oninput = () => { clearTimeout(qi._t); qi._t = setTimeout(() => { CQ.q = qi.value; CQ.max = 150; renderCatalogue().then(() => { const x = $('#cqQ'); if (x) { x.focus(); x.setSelectionRange(x.value.length, x.value.length); } }); }, 300); }; }
  const cc = $('#cqCat'); if (cc) cc.onchange = () => { CQ.cat = cc.value; renderCatalogue(); };
  const cm = $('#cqMq'); if (cm) cm.onchange = () => { CQ.mq = cm.value; renderCatalogue(); };
  const mo = $('#cqMore'); if (mo) mo.onclick = () => { CQ.max += 300; renderCatalogue(); };
  const im = $('#cqImp'); if (im) im.onchange = () => im.files[0] && importCat(im.files[0]);
  $$('[data-gomq]').forEach(a => a.onclick = e => { e.preventDefault(); CQ.tab = 'produits'; CQ.mq = a.dataset.gomq; CQ.q = ''; renderCatalogue(); });
  const addLine = l => { D.devis.lines.push(Object.assign({ id: rid(8), kind: 'article', qte: 1, unite: 'U', puHT: '', achatHT: '', tva: 20 }, l)); dirtyD(); toast('Ligne ajoutée au devis ' + D.ref); };
  $$('[data-cadd]').forEach(b => b.onclick = () => { const p = prods.find(x => x.ref === b.dataset.cadd); if (p) addLine({ ref: p.ref, titre: [p.mq, p.ref].filter(Boolean).join(' '), designation: p.des }); });
  $$('[data-padd]').forEach(b => b.onclick = () => { const x = c.prestations[+b.dataset.padd]; if (x) addLine({ titre: x.t, designation: x.d, unite: /FORFAIT/i.test(x.t) ? 'forfait' : 'U' }); });
}
const _home_fc = renderHome;
renderHome = async function () { if (location.hash.replace(/^#\/?/, '').split('/')[0] === 'catalogue') return renderCatalogue(); return _home_fc(); };
const _navRoles_fc = navRoles;
navRoles = function () {
  _navRoles_fc();
  const top = $('#top'), set = top && top.querySelector('[data-nav=settings]');
  if (!set || !isStaff() || top.querySelector('[data-nav=catalogue]')) return;
  const a = document.createElement('a'); a.href = '#/catalogue'; a.dataset.nav = 'catalogue'; a.dataset.x = '1'; a.textContent = 'Catalogue';
  const ag = top.querySelector('[data-nav=agenda]'); (ag || set).insertAdjacentElement('beforebegin', a);
  a.classList.toggle('on', location.hash.startsWith('#/catalogue'));
};
if (typeof ME !== 'undefined' && ME) navRoles();
