/* Midea Mars Large : valeurs du rapport Heat Pump Keymark ICIM-PDC-000312 (base Keymark, 03/12/2026).
   Prated, ETAS, SCOP, Tbiv et TOL en climat moyen ; références -C identiques aux -B. */
(function () {
  const KM = {
    50: { prated35: '50', prated55: '50', etas35: '185', etas55: '153', scop35: '4.7', scop55: '3.9', pdh7_35: '45.18', pdh7_55: '44.14' },
    60: { prated35: '60', prated55: '60', etas35: '181', etas55: '151', scop35: '4.6', scop55: '3.86', pdh7_35: '52.46', pdh7_55: '51.15' },
    70: { prated35: '65', prated55: '65', etas35: '177', etas55: '147', scop35: '4.5', scop55: '3.76', pdh7_35: '57.34', pdh7_55: '57.95' }
  };
  PRODUITS_SEED.forEach(p => {
    const m = /^MHS-SVC(\d+)M?-RN7TL-B$/.exec(p.ref); if (!m || !KM[m[1]]) return;
    Object.assign(p.pac, KM[m[1]], { tbiv: '-7', tol: '-10', keymark: 'ICIM-PDC-000312' });
    p.source = 'Puissances par régime : Engineering Data Book Midea Mars Large V11 (19/08/2025), dégivrage inclus. Prated, ETAS, SCOP, Tbiv et TOL : rapport Heat Pump Keymark ICIM-PDC-000312, climat moyen';
  });
  PRODUITS_SEED.slice().forEach(p => {
    if (!/^MHS-SVC\d+M?-RN7TL-B$/.test(p.ref)) return;
    PRODUITS_SEED.push(Object.assign(JSON.parse(JSON.stringify(p)), { ref: p.ref.replace(/-B$/, '-C') }));
  });
})();
