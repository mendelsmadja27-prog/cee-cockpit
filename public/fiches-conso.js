/* Fiches de suivi des consommations : BAR-EQ-115 (vA28-1, dispositif d'affichage et d'interprétation)
   et BAR-SE-106 (vA32-1, service de suivi des consommations). Forfaits du texte officiel.
   Outre-mer : zone H3 (Saint-Pierre-et-Miquelon : H1), arrêté du 22/12/2014 ; zones non interconnectées
   (Corse, outre-mer) : volume multiplié par 2. */
(function () {
  const CONSO = ['BAR-EQ-115', 'BAR-SE-106'];
  const EQ = {
    maison: { base: { H1: 4400, H2: 3700, H3: 2700 }, fixe: 650, f: [[35, 0.3], [60, 0.5], [70, 0.6], [90, 0.7], [110, 1], [130.0001, 1.1], [Infinity, 1.6]] },
    appartement: { base: { H1: 2600, H2: 2200, H3: 1700 }, fixe: 410, f: [[35, 0.5], [60, 0.7], [70, 1], [90, 1.2], [110, 1.5], [130.0001, 1.9], [Infinity, 2.5]] }
  };
  const SE = {
    maison: { elec: { H1: 400, H2: 340, H3: 250 }, gaz: { H1: 620, H2: 510, H3: 380 }, spec: 90 },
    appartement: { elec: { H1: 160, H2: 140, H3: 110 }, gaz: { H1: 340, H2: 290, H3: 220 }, spec: 60 }
  };
  const SE_USAGES = [['elec', 'Toute l\'électricité : chauffage électrique et électricité spécifique'], ['gaz', 'Gaz (chauffage) et électricité spécifique'], ['spec', 'Électricité spécifique seule']];
  const ZNI = d => /^(2A|2B|97\d)$/.test(d);
  const OUTREMER = d => /^97\d$/.test(d);

  function siteZone(d) {
    const cp = cpOf(d), dep = CEE.depFromCP(cp);
    if (OUTREMER(dep)) return { zone: dep === '975' ? 'H1' : 'H3', dep, auto: true, outremer: true, zni: true };
    return { zone: (d.travaux || {}).zone || CEE.zoneOf(dep) || '', dep, auto: false, outremer: false, zni: ZNI(dep) };
  }

  function calc(d) {
    const c = d.conso = d.conso || {}, sz = siteZone(d), zone = c.zone || sz.zone, type = c.logement || (d.secteur === 'maison' ? 'maison' : 'appartement');
    const out = { zone, type, alerts: [], base: 0, detail: '', zni: c.zni === undefined ? sz.zni : !!c.zni };
    if (!zone) { out.alerts.push(['warn', 'Zone climatique à choisir (adresse des travaux à compléter).']); return out; }
    if (d.fiche === 'BAR-EQ-115') {
      const T = EQ[type], S = n(c.surface), conf = c.confort === 'non' ? 0.8 : 1, N = type === 'appartement' ? Math.max(1, Math.round(n(c.nb) || 1)) : 1;
      if (!S) { out.alerts.push(['warn', 'Surface habitable à renseigner.']); return out; }
      const f = T.f.find(([lim]) => S < lim)[1];
      const one = T.base[zone] * conf * f + T.fixe;
      out.base = one * N;
      out.detail = `(${fnum(T.base[zone])} × ${String(conf).replace('.', ',')} × ${String(f).replace('.', ',')} + ${fnum(T.fixe)})${N > 1 ? ' × ' + N + ' appartements' : ''}`;
      if (c.chauffage === 'collectif' && c.individualise !== 'oui') out.alerts.push(['bad', 'Chauffage collectif au combustible : seuls les logements équipés de compteurs individuels ou de répartiteurs sont éligibles.']);
      if (c.mode === 'location') out.alerts.push(['info', 'Location du dispositif : contrat de 24 mois minimum.']);
    } else {
      const T = SE[type], u = c.usage || 'elec', N = Math.max(1, Math.round(n(c.nbMenages) || 1));
      const ch = u === 'elec' ? T.elec[zone] : u === 'gaz' ? T.gaz[zone] : 0;
      out.base = (ch + T.spec) * N;
      out.detail = `(${ch ? fnum(ch) + ' + ' : ''}${fnum(T.spec)})${N > 1 ? ' × ' + N + ' ménages' : ''}`;
      if (u === 'gaz' && sz.outremer) out.alerts.push(['bad', 'Pas de réseau de gaz naturel en outre-mer : choisissez un suivi de l\'électricité.']);
      if (c.eq115 === 'oui') out.alerts.push(['bad', 'Ménage ayant déjà bénéficié de BAR-EQ-113, BAR-EQ-114 ou BAR-EQ-115 : BAR-SE-106 n\'est pas applicable.']);
      if (n(c.renouv) > 3) out.alerts.push(['bad', 'Au plus trois renouvellements de souscription pour un même ménage dans un même logement.']);
    }
    out.coef = out.zni ? 2 : 1;
    out.kwh = Math.round(out.base * out.coef);
    return out;
  }

  function sync(d) {
    if (!CONSO.includes(d.fiche)) return;
    const r = calc(d);
    d.kwhBase = r.base ? String(Math.round(r.base)) : '';
    d.bonifCoef = r.coef > 1 ? '2' : ''; d.bonifMotif = r.coef > 1 ? 'Zone non interconnectée (× 2)' : '';
    syncKwh(d);
  }

  const opt = (id, opts, v) => sel(id, opts, v);
  function card() {
    const c = D.conso = D.conso || {}, r = calc(D), sz = siteZone(D), eq = D.fiche === 'BAR-EQ-115';
    const zLab = sz.zone ? `${sz.zone} (${sz.outremer ? (sz.dep === '975' ? 'Saint-Pierre-et-Miquelon' : 'outre-mer') : 'adresse des travaux'})` : 'à choisir';
    const commun = `<label class="f">Type de logement${opt('csLog', [['maison', 'Maison individuelle'], ['appartement', 'Appartement']], r.type)}</label>
      <label class="f">Zone climatique${opt('csZone', [['', zLab], ['H1', 'H1'], ['H2', 'H2'], ['H3', 'H3']], c.zone || '')}</label>
      <label class="f">Zone non interconnectée (× 2)${opt('csZni', [['', sz.zni ? 'Oui (Corse ou outre-mer)' : 'Non (réseau métropolitain)'], ['1', 'Oui'], ['0', 'Non']], c.zni === undefined ? '' : c.zni ? '1' : '0')}</label>`;
    const champs = eq ? `${commun}
      <label class="f">Surface habitable (m²)${inp('csS', c.surface)}</label>
      <label class="f">Option « suivi du confort »${opt('csConf', [['oui', 'Oui : température et hygrométrie intérieures et extérieures'], ['non', 'Non (coefficient 0,8)']], c.confort || 'oui')}</label>
      ${r.type === 'appartement' ? `<label class="f">Nombre d'appartements de même surface${inp('csNb', c.nb, '1')}</label>` : ''}
      <label class="f">Acquisition ou location${opt('csMode', [['achat', 'Acquisition'], ['location', 'Location (24 mois minimum)']], c.mode || 'achat')}</label>
      <label class="f">Chauffage du logement${opt('csCh', [['elec', 'Électrique'], ['individuel', 'Combustible, individuel'], ['collectif', 'Combustible, collectif']], c.chauffage || 'elec')}</label>
      ${c.chauffage === 'collectif' ? `<label class="f">Compteurs individuels ou répartiteurs${opt('csInd', [['oui', 'Oui'], ['non', 'Non']], c.individualise || 'non')}</label>` : ''}`
      : `${commun}
      <label class="f">Consommations suivies${opt('csUsage', SE_USAGES, c.usage || 'elec')}</label>
      <label class="f">Nombre de ménages${inp('csNbM', c.nbMenages, '1')}</label>
      <label class="f">Renouvellement n°${inp('csRen', c.renouv, '0 pour une première souscription')}</label>
      <label class="f">Ménage déjà équipé (BAR-EQ-113, 114 ou 115)${opt('csEq', [['non', 'Non'], ['oui', 'Oui']], c.eq115 || 'non')}</label>`;
    const conds = eq ? ['Dispositif qui collecte toutes les consommations du logement, affichées au pas d\'une heure au plus, en kWh ou m³ et en euros.', 'Cumuls heure, jour, semaine, mois, année ; historique de 3 mois, et de 2 ans glissants pour les cumuls d\'un jour ou plus.', 'Comparaison à des consommations types et à des seuils, avec une alerte explicite (SMS, mail, notification).', 'Affichage sur écran dédié, site web, application ou télévision ; bilan envoyé au moins une fois par mois et conseils adaptés.', 'Justificatif : descriptif du fabricant reprenant chacune de ces fonctions. Durée de vie conventionnelle : 4 ans.']
      : ['Service internet ou application qui suit les consommations en kWh et en euros, au pas de 30 min pour l\'électricité et d\'une journée pour le gaz, avec une décomposition par usage.', 'Comparaison à des foyers similaires, alerte de dépassement de seuil, conseils personnalisés, historique de 3 mois et de 2 ans glissants.', 'Engagement à la souscription (autorisation du ménage à transmettre ses données), souscription d\'un an au moins, achèvement au premier anniversaire.', 'Au moins quatre consultations en moyenne, espacées d\'un mois au moins.', 'Justificatifs : descriptif du prestataire et attestation du nombre de connexions. Un seul service par énergie et par logement. Durée de vie conventionnelle : 1 an.'];
    return `<div class="card" id="csCard"><h2>Calcul ${esc(D.fiche)} : ${esc(eq ? 'Dispositif d\'affichage et d\'interprétation des consommations' : 'Service de suivi des consommations d\'énergie')}</h2>
      <div class="grid g3">${champs}</div>
      ${r.alerts.map(([l, t]) => `<div class="alert ${l === 'bad' ? 'bad' : l === 'info' ? 'info' : 'warn'} small">${esc(t)}</div>`).join('')}
      ${r.base ? `<p class="small">${esc(r.detail)} = ${fnum(Math.round(r.base))} kWh cumac${r.coef > 1 ? ', × 2 en zone non interconnectée' : ''}.</p><p><b>${fnum(r.kwh)} kWh cumac</b>, prime ${euro(comp().fin.primeTTC)} TTC avec le délégataire du devis.</p>` : ''}
      ${sz.outremer ? `<div class="alert info small">Outre-mer : la fiche se calcule en zone ${sz.dep === '975' ? 'H1 (Saint-Pierre-et-Miquelon)' : 'H3'}, et le volume est doublé en zone non interconnectée.</div>` : ''}
      <details><summary class="small">Conditions de la fiche (version ${eq ? 'A28-1' : 'A32-1'})</summary><ul class="small">${conds.map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>
      <p class="small muted">${eq ? 'BAR-EQ-115 et BAR-SE-106 ne se cumulent pas pour un même ménage.' : 'Pas de BAR-SE-106 pour un ménage déjà équipé au titre de BAR-EQ-115.'} Le doublement en zone non interconnectée est une bonification réglementaire : à faire confirmer par le délégataire.</p></div>`;
  }

  const _td = tabDevis;
  tabDevis = async function () {
    if (D && CONSO.includes(D.fiche)) { const b = D.kwhManuel; sync(D); if (b !== D.kwhManuel) { refreshCeeLine(); dirtyD(); } }
    await _td.apply(this, arguments);
    if (!D || !CONSO.includes(D.fiche)) return;
    const bn = $('#bnCard'); if (!bn) return;
    bn.outerHTML = card();
    const c = D.conso;
    const redo = () => { sync(D); refreshCeeLine(); dirtyD(); tabDevis(); };
    const on = (id, fn) => { const el = $('#' + id); if (el) el.onchange = () => { fn(el.value); redo(); }; };
    on('csLog', v => c.logement = v); on('csZone', v => c.zone = v); on('csZni', v => { if (v === '') delete c.zni; else c.zni = v === '1'; });
    on('csS', v => c.surface = v); on('csConf', v => c.confort = v); on('csNb', v => c.nb = v); on('csMode', v => c.mode = v);
    on('csCh', v => c.chauffage = v); on('csInd', v => c.individualise = v);
    on('csUsage', v => c.usage = v); on('csNbM', v => c.nbMenages = v); on('csRen', v => c.renouv = v); on('csEq', v => c.eq115 = v);
  };
  window.consoCalc = calc;
})();
