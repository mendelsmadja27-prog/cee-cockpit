/* Panasonic Big Aquarea T-CAP M Series : rapports Heat Pump Keymark (base Keymark, 03/12/2026).
   011-1W0925 (WXG20 et WXG25) et 011-1W1146 (WXG30), climat moyen.
   Puissance à -10 °C = Pdh au TOL, puissance pleine charge mesurée. */
(function () {
  const KM = {
    'WH-WXG20ME8': { keymark: '011-1W0925', prated35: '20', prated55: '20', etas35: '171', etas55: '141', scop35: '4.36', scop55: '3.59', tbiv: '-10', tol: '-10', pdh7_35: '8.7', pdh7_55: '8.7', p10: ['22.5', '22.5'] },
    'WH-WXG25ME8': { keymark: '011-1W0925', prated35: '25', prated55: '25', etas35: '167', etas55: '140', scop35: '4.25', scop55: '3.57', tbiv: '-10', tol: '-10', pdh7_35: '8.7', pdh7_55: '9.8', p10: ['26.1', '27.1'] },
    'WH-WXG30ME8': { keymark: '011-1W1146', prated35: '30', prated55: '30', etas35: '155', etas55: '140', scop35: '3.95', scop55: '3.58', tbiv: '-10', tol: '-10', pdh7_35: '10.4', pdh7_55: '10.39', p10: ['26.5', '30'] }
  };
  PRODUITS_SEED.forEach(p => {
    const k = KM[p.ref]; if (!k) return;
    const { p10, ...v } = k;
    Object.assign(p.pac, v);
    p.pac.grid.r35['t-10'] = p10[0]; p.pac.grid.r55['t-10'] = p10[1];
    // uniquement le climat moyen. WXG30 à 35 °C : Keymark mesure 26,5 kW à -7 °C (Tbiv -7), le catalogue annonce 30
    if (p.ref === 'WH-WXG30ME8') p.pac.grid.r35['t-7'] = '26.5';
    p.source = 'Puissances à +7, +2 et -7 °C : catalogue Panasonic Aquarea 2026. Prated, ETAS, SCOP, Tbiv, TOL et puissance à -10 °C : rapport Heat Pump Keymark ' + k.keymark + ', climat moyen (unité seule ou avec module WH-CME8L, mêmes valeurs)' + (p.ref === 'WH-WXG30ME8' ? '. Tbiv à 35 °C : -7 °C. À 35 °C et -7 °C : 26,5 kW mesurés par Keymark (le catalogue annonce 30)' : '');
  });
})();
