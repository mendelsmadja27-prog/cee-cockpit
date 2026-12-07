/* Panasonic Aquarea : catalogue général 2026 (Aquarea GEN 26), une fiche par unité extérieure.
   Colonnes : réf | gamme | fluide | P A7W35 | P A7W55 | P A2W35 | P A2W55 | P A-7W35 | P A-7W55 | COP A7W35 | SCOP 35 | SCOP 55 | ETAS 35 | ETAS 55 | T ext. mini | eau maxi | unités intérieures */
(function () {
  const GAMME = {"WXG": ["T-CAP M Series", "monobloc"], "WDGL": ["High Performance L Series", "monobloc"], "WDGM": ["High Performance M Series", "monobloc"], "MXC": ["T-CAP J Series", "monobloc"], "MDC": ["High Performance J Series", "monobloc"], "UXZ": ["T-CAP K Series", "bibloc"], "UQZ": ["T-CAP K Series Quiet", "bibloc"], "UDZ": ["High Performance K Series", "bibloc"]};
  const ROWS = `
WH-WXG09ME5|WXG|R290|9|9|9|9|9|9|5.23|4.96|3.57|195|140|-28|75|
WH-WXG12ME5|WXG|R290|12|12|12|12|12|12|5.06|5.00|3.46|197|135|-28|75|
WH-WXG09ME8|WXG|R290|9|9|9|9|9|9|5.23|5.00|3.50|197|137|-28|75|
WH-WXG12ME8|WXG|R290|12|12|12|12|12|12|5.06|4.73|3.65|186|143|-28|75|
WH-WXG16ME8|WXG|R290|16|16|16|16|16|16|4.89|4.75|3.70|187|115|-28|75|
WH-WXG20ME8|WXG|R290|20|20|20|20|20|20|4.8|4.36|3.59|171|141|-25|75|
WH-WXG25ME8|WXG|R290|25|25|25|25|25|25|4.5|4.25|3.57|167|140|-25|75|
WH-WXG30ME8|WXG|R290|30|30|30|30|30|30|4.4|3.95|3.46|155|135|-25|75|
WH-MXC09J3E5-1|MXC|R32|9|9|9|9|9|9|5.08|4.96|3.57|195|140|-20||
WH-MXC12J6E5-1|MXC|R32|12|12|12|12|12|12|4.8|4.96|3.57|195|140|-20||
WH-MXC09J3E8-1|MXC|R32|9|9|9|9|9|9|5.08|4.96|3.57|195|140|-20||
WH-MXC12J9E8-1|MXC|R32|12|12|12|12|12|12|4.8|4.96|3.57|195|140|-20||
WH-MXC16J9E8-1|MXC|R32|16|16|16|16|16|16|4.52|4.46|3.31|176|129|-20||
WH-WDG05LE5|WDGL|R290|5|5|5|5|5|5|5.05|5.06|3.63|200|142|-25|75|
WH-WDG07LE5|WDGL|R290|7|7|6.85|6.25|5.8|5.8|4.93|4.96|3.62|195|142|-25|75|
WH-WDG09LE5|WDGL|R290|9|8.9|7|7|7|7|4.55|4.84|3.67|190|144|-25|75|
WH-WDG12ME5|WDGM|R290|12|12|12|12|10.5|10|4.88|4.65|3.50|183|137|-25||
WH-WDG16ME5|WDGM|R290|16|14.7|13|12|11.7|10.8|4.65|4.58|3.58|180|140|-25||
WH-WDG09ME8|WDGM|R290|9|9|9|9|9|9|5.1|4.84|3.57|191|140|-25||
WH-WDG12ME8|WDGM|R290|12|12|12|12|10.5|10|4.88|4.65|3.58|183|140|-25||
WH-WDG16ME8|WDGM|R290|16|14.7|13|12|11.7|10.8|4.65|4.58|3.58|180|140|-25||
WH-UXZ09KE5|UXZ|R32|9|9|9|9|9|9|5.03|4.96|3.57|195|140|-28|60|WH-ADC0912K6E5 WH-ADC0912K6E53
WH-UXZ12KE5|UXZ|R32|12.1|12.1|12|12|12|12|4.84|4.96|3.57|195|140|-28|60|WH-ADC0912K6E5 WH-ADC0912K6E53
WH-UXZ09KE8|UXZ|R32|9|9|9|9|9|9|5.03|4.96|3.57|195|140|-28|60|WH-ADC0912K9E8 WH-ADC0912K9E83
WH-UXZ12KE8|UXZ|R32|12.1|12.1|12|12|12|12|4.84|4.58|3.46|180|135|-28|60|WH-ADC0912K9E8 WH-ADC0912K9E83
WH-UXZ16KE8|UXZ|R32|16|16|16|16|16|16|4.38|4.46|3.31|176|129|-28|60|WH-ADC16K9E8 WH-ADC16K9E83
WH-UQZ09KE8|UQZ|R32|9|9|9|9|9|9|5.03|4.44|3.20|175|125|-28|60|WH-ADC0912K9E8 WH-ADC0912K9E8AN WH-ADC0912K9E83 WH-ADC0912K9E8AN3
WH-UQZ12KE8|UQZ|R32|12.1|12.1|12|12|12|12|4.84|4.44|3.34|175|131|-28|60|WH-ADC0912K9E8 WH-ADC0912K9E8AN WH-ADC0912K9E83 WH-ADC0912K9E8AN3
WH-UQZ16KE8|UQZ|R32|16|16|16|16|16|16|4.38|4.46|3.31|176|129|-28|60|WH-ADC16K9E8 WH-ADC16K9E8AN WH-ADC16K9E83 WH-ADC16K9E8AN3
WH-UDZ03KE5|UDZ|R32|3.2|3.2|3.2|3.2|3.3|3.2|5.33|5.07|3.47|200|136|-20|60|WH-ADC0309K3E5B
WH-UDZ05KE5|UDZ|R32|5|5|5|5|5|5|5.1|5.12|3.63|202|142|-25|60|WH-ADC0309K3E5B
WH-UDZ07KE5|UDZ|R32|7|7|6.85|6.25|5.75|5.35|4.86|4.90|3.62|193|142|-25|60|WH-ADC0309K3E5B
WH-UDZ09KE5|UDZ|R32|9|8.9|7|6.3|6.25|5.9|4.55|4.44|3.41|175|133|-25|60|WH-ADC0309K3E5B
WH-UDZ12KE5|UDZ|R32|12.1|12|11.5|9.2|10.1|8.4|4.78|4.58|3.33|180|130|-25|60|WH-ADC0912K6E53 WH-ADC0912K6E5AN3
WH-UDZ16KE5|UDZ|R32|16|14.7|13|10|11.7|9.1|4.31|4.46|3.40|176|133|-25|60|WH-ADC16K6E53 WH-ADC16K6E5AN3
WH-UDZ09KE8|UDZ|R32|9|9|9|9|9|8.1|4.9|4.96|3.57|195|140|-25|60|WH-ADC0912K9E8 WH-ADC0912K9E8AN WH-ADC0912K9E83 WH-ADC0912K9E8AN3
WH-UDZ12KE8|UDZ|R32|12.1|12|11.5|9.2|10.1|8.4|4.78|4.58|3.33|180|130|-25|60|WH-ADC0912K9E8 WH-ADC0912K9E8AN WH-ADC0912K9E83 WH-ADC0912K9E8AN3
WH-UDZ16KE8|UDZ|R32|16|14.7|13.2|10|11.6|9.1|4.31|4.46|3.40|176|133|-25|60|WH-ADC16K9E8 WH-ADC16K9E8AN WH-ADC16K9E83 WH-ADC16K9E8AN3
`;
  ROWS.trim().split('\n').forEach(l => {
    const [ref, f, fl, p735, p755, p235, p255, pm735, pm755, cop, s35, s55, e35, e55, tmin, wmax, ins] = l.split('|');
    const [nom, constr] = GAMME[f], tcap = /T-CAP/.test(nom), big = f === 'WXG' && +p735 >= 20;
    const grid = { r35: { 't-7': pm735, t2: p235, t7: p735 }, r55: { 't-7': pm755, t2: p255, t7: p755 } };
    if (f === 'WXG') { grid.r35['t-15'] = pm735; grid.r55['t-15'] = pm755; }
    PRODUITS_SEED.push({
      c: 'Chauffage', ref, mq: 'PANASONIC', construction: constr, baremes: big ? 'BAR-TH-179, BAT-TH-163' : 'BAR-TH-171',
      des: `Pompe à chaleur air/eau ${constr} Panasonic ${big ? 'Big ' : ''}Aquarea ${nom}, ${p735} kW (A7W35), ${fl}${wmax ? ', eau jusqu\'à ' + wmax + ' °C' : ''}${tmin ? ', chauffage jusqu\'à ' + tmin + ' °C extérieur' : ''}${tcap ? ', puissance maintenue par grand froid (T-CAP)' : ''}.${ins ? ' Unités intérieures : ' + ins.split(' ').join(', ') + '.' : ''}`,
      pac: { type: 'air_eau', usage: 'ch_ecs', temp: +wmax >= 65 ? 'ht' : 'mt', prated35: '', prated55: '', pnom: p735, etas35: e35, etas55: e55, scop35: s35, scop55: s55, cop, tol: '', tarret: tmin, tmax: wmax, fluide: fl, grid },
      source: 'Catalogue Panasonic Aquarea 2026 (Aquarea GEN 26) : puissances aux points A7, A2 et A-7' + (f === 'WXG' ? ', puissance maintenue jusqu\'à -15 °C annoncée par Panasonic' : '') + '. Prated à reprendre du rapport Keymark' + (ref === 'WH-WXG16ME8' ? '. Attention : le catalogue indique une ETAS à 55 °C de 115 pour cent, valeur à vérifier sur Keymark' : '')
    });
  });
  // produits Pixel déjà utilisés dans les dossiers : ils reçoivent les données de la référence Panasonic
  window.SEED_ALIAS = Object.assign(window.SEED_ALIAS || {}, { 'Big Aquarea T-CAP Série M - R290 - WH-WXG20ME8': 'WH-WXG20ME8', 'Big Aquarea T-CAP Série M- R290': 'WH-WXG30ME8', 'Big Aquarea T-CAP Série M': 'WH-WXG30ME8' });
})();
// produits Pixel alias : reprennent les données de la référence fabricant
(function () {
  const _load = loadCat;
  loadCat = async function () {
    const c = await _load();
    if (c && !c._alias) {
      c.produits.forEach(p => { const t = (window.SEED_ALIAS || {})[p.ref], src = t && PRODUITS_SEED.find(x => x.ref === t); if (src && !p.pac) { p.pac = JSON.parse(JSON.stringify(src.pac)); p.construction = src.construction; p.mq = p.mq || src.mq; p.source = 'Données reprises de la fiche ' + t + '. ' + src.source; } });
      c._alias = true;
    }
    return c;
  };
  // champ Construction (monobloc ou bibloc) sur la fiche produit
  const _rp = renderProduit;
  renderProduit = function (ref) {
    _rp(ref);
    const sel = document.querySelector('[data-pf="pac.type"]'); if (!sel || !ref) return;
    const p = prodByRef(ref) || {}, v = p.construction || '';
    const lab = document.createElement('label'); lab.className = 'f';
    lab.innerHTML = `Construction<select id="prConstr"><option value="">–</option><option value="monobloc" ${v === 'monobloc' ? 'selected' : ''}>Monobloc</option><option value="bibloc" ${v === 'bibloc' ? 'selected' : ''}>Bibloc (split)</option></select>`;
    sel.closest('label').insertAdjacentElement('afterend', lab);
    lab.querySelector('select').onchange = e => { const ov = prodOv(); ov[ref] = Object.assign(ov[ref] || { ref }, { construction: e.target.value }); dirtyS(); };
  };
})();
