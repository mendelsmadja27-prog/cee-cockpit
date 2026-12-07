/* Carrier AquaSnap 61AQ : sélections du logiciel Carrier (« Rapport standard », projet SIMULATION NOVA ENERGY, juin 2026).
   Puissance calorifique EN 14511 dégivrage intégré (valeur (2) du rapport), sortie d'eau 35 °C (entrée 30) ou 55 °C (entrée 50), kW.
   Elles remplacent, pour les points fournis, les valeurs Ecodesign et catalogue. Fichier généré par data/carrier/gen7.py. */
(function () {
  const SEL = {"040": {"r35": {"t-15": 24.5, "t7": 38.0}, "r55": {"t-10": 28.8, "t-15": 25.2, "t-2": 29.5, "t-5": 29.9, "t-7": 30.7, "t0": 30.3}}, "050": {"r35": {"t7": 48.0}, "r55": {"t-10": 37.5, "t-15": 32.4, "t-2": 37.1, "t-5": 37.8, "t-7": 39.0, "t0": 38.0}}, "060": {"r35": {"t-15": 41.4, "t7": 57.5}, "r55": {"t-10": 44.4, "t-15": 42.4, "t-2": 43.0, "t-5": 43.5, "t-7": 45.8, "t0": 45.0}}, "070": {"r35": {"t7": 62.5}, "r55": {"t-10": 50.5, "t-15": 49.3, "t-2": 48.3, "t-5": 49.1, "t-7": 52.1, "t0": 50.4}}, "080": {"r35": {"t7": 76.0}, "r55": {"t-10": 57.7, "t-15": 50.5, "t-2": 59.2, "t-5": 59.9, "t-7": 61.6, "t0": 60.8}}, "100": {"r35": {"t7": 96.0}, "r55": {"t-10": 75.1, "t-15": 65.0, "t-2": 74.4, "t-5": 75.8, "t-7": 78.2, "t0": 76.2}}, "120": {"r35": {"t7": 115.0}, "r55": {"t-10": 97.5, "t-15": 87.5, "t-2": 85.1, "t-5": 88.7, "t-7": 94.3, "t0": 86.7}}, "140": {"r35": {"t7": 125.0}, "r55": {"t-10": 108.0, "t-15": 98.8, "t-2": 97.9, "t-5": 102.0, "t-7": 106.0, "t0": 98.6}}};
  const T12 = {"040": {"r55": 27.2}, "050": {"r55": 35.5}, "060": {"r55": 44.1}, "070": {"r55": 50.6}, "080": {"r55": 54.5}, "100": {"r55": 71.1}, "120": {"r55": 93.3}, "140": {"r55": 105.0}}; // points à -12 °C, gardés pour information (pas de colonne -12 dans la grille)
  Object.entries(SEL).forEach(([s, g]) => {
    const p = PRODUITS_SEED.find(x => x.ref === '61AQ' + s + 'P'); if (!p) return;
    Object.entries(g).forEach(([r, pts]) => Object.entries(pts).forEach(([t, v]) => { (p.pac.grid[r] = p.pac.grid[r] || {})[t] = String(v); }));
    p.sel = { pts: g, t12: T12[s] || null };
    p.source += '. Puissances ' + Object.entries(g).map(([r, o]) => 'eau ' + r.slice(1) + ' °C à ' + Object.keys(o).map(t => t.slice(1)).join(', ') + ' °C').join(' ; ') + ' : sélections du logiciel Carrier (juin 2026), dégivrage intégré';
  });
  // modulaires : puissance = somme des modules (sélections des unités de base), pour les températures connues sur tous les modules
  const MOD = { 160: ['060', '100'], 180: ['060', '120'], 200: ['060', '140'], 240: ['120', '120'], 260: ['120', '140'], 280: ['140', '140'],
    300: ['060', '120', '120'], 320: ['060', '120', '140'], 350: ['070', '140', '140'], 380: ['120', '120', '140'], 420: ['140', '140', '140'],
    440: ['060', '120', '120', '140'], 470: ['070', '120', '140', '140'], 490: ['070', '140', '140', '140'], 520: ['120', '120', '140', '140'], 560: ['140', '140', '140', '140'] };
  Object.entries(MOD).forEach(([s, m]) => {
    const p = PRODUITS_SEED.find(x => x.ref === '61AQ' + s + 'P'); if (!p) return;
    const done = [];
    ['r35', 'r55'].forEach(r => {
      const ts = Object.keys((SEL[m[0]] || {})[r] || {}).filter(t => t !== 't7' && m.every(x => SEL[x] && SEL[x][r] && SEL[x][r][t] != null));
      ts.forEach(t => { (p.pac.grid[r] = p.pac.grid[r] || {})[t] = String(+m.reduce((a, x) => a + SEL[x][r][t], 0).toFixed(1)); });
      if (ts.length) done.push('eau ' + r.slice(1) + ' °C à ' + ts.map(t => t.slice(1)).join(', ') + ' °C');
    });
    if (done.length) p.source += '. Puissances ' + done.join(' ; ') + ' : somme des sélections Carrier des modules (juin 2026), dégivrage intégré';
  });
})();
