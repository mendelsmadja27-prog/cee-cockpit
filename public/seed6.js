/* Carrier AquaSnap 61AQ : fiche produit Carrier 61AQ (PSD Short, décembre 2025, version française), machine de base.
   Puissance nominale pleine charge EN 14511 à +7 °C extérieur : HA1 30/35, HA2 40/45, HA3 47/55, HA4 55/65 °C.
   Modulaires 160P à 560P : assemblage de 2 à 4 unités de base (tableau « Combinaison »), puissance nominale = somme des modules. */
(function () {
  const S = ['040', '050', '060', '070', '080', '100', '120', '140'];
  const NOM = { '040': [38, 3.97, 3.31, 2.88, 2.48], '050': [48, 3.67, 3.08, 2.71, 2.35], '060': [57.5, 4.04, 3.35, 2.92, 2.5], '070': [62.5, 3.98, 3.29, 2.87, 2.46],
    '080': [76, 4, 3.33, 2.9, 2.5], '100': [96, 3.69, 3.1, 2.71, 2.36], '120': [115, 4.08, 3.38, 2.94, 2.51], '140': [125, 3.97, 3.28, 2.85, 2.44] };
  const LW = [73, 76.5, 78, 80.5, 76, 79.5, 81, 83.5], LP = [41.5, 44.5, 46.5, 49, 44.5, 47.5, 49.5, 52];
  const LARG = [1145, 1145, 1145, 1145, 2267, 2267, 2267, 2267], POIDS = [527, 536, 580, 596, 1001, 1020, 1107, 1138];
  const R290 = [3, 3, 3.9, 3.9, 6, 6, 7.8, 7.8], PMAX = [23, 29, 34, 43, 43, 56, 68, 84];
  S.forEach((s, i) => {
    const p = PRODUITS_SEED.find(x => x.ref === '61AQ' + s + 'P'); if (!p) return;
    const n = NOM[s];
    p.fab = { lw: LW[i], lp10: LP[i], dim: `1815 x ${LARG[i]} x 2045`, poids: POIDS[i], charge: R290[i], pmax: PMAX[i], nom: n || null };
    if (n) {
      p.pac.pnom = String(n[0]); p.pac.cop = String(n[3]);
      [['r35', 1], ['r45', 2], ['r55', 3], ['r65', 4]].forEach(([r]) => { (p.pac.grid[r] = p.pac.grid[r] || {}).t7 = String(n[0]); });
    }
    p.pac.lw = String(LW[i]);
    p.source += '. Puissance nominale à +7 °C, COP, bruit, dimensions, poids et charge : fiche produit Carrier 61AQ (décembre 2025)';
  });
  // modulaires : composition en unités de base
  const MOD = { 160: ['060', '100'], 180: ['060', '120'], 200: ['060', '140'], 240: ['120', '120'], 260: ['120', '140'], 280: ['140', '140'],
    300: ['060', '120', '120'], 320: ['060', '120', '140'], 350: ['070', '140', '140'], 380: ['120', '120', '140'], 420: ['140', '140', '140'],
    440: ['060', '120', '120', '140'], 470: ['070', '120', '140', '140'], 490: ['070', '140', '140', '140'], 520: ['120', '120', '140', '140'], 560: ['140', '140', '140', '140'] };
  Object.entries(MOD).forEach(([s, m]) => {
    const p = PRODUITS_SEED.find(x => x.ref === '61AQ' + s + 'P'); if (!p) return;
    const cap = +m.reduce((a, x) => a + NOM[x][0], 0).toFixed(1), cnt = {};
    m.forEach(x => cnt[x] = (cnt[x] || 0) + 1);
    const comp = Object.entries(cnt).map(([x, k]) => `${k} x 61AQ${x}P`).join(' + ');
    p.fab = { modulaire: comp, nomSum: cap, n: m.length };
    p.pac.pnom = String(cap);
    ['r35', 'r45', 'r55', 'r65'].forEach(r => { (p.pac.grid[r] = p.pac.grid[r] || {}).t7 = String(cap); });
    p.des = p.des.replace('monobloc', `modulaire (${comp})`);
    p.construction = 'monobloc';
    p.source += `. Modulaire ${comp} (fiche produit Carrier, décembre 2025) : puissance nominale à +7 °C = somme des modules`;
  });
  const _rp = renderProduit;
  renderProduit = function (ref) {
    _rp(ref);
    const p = ref && prodByRef(ref), card = document.querySelector('#app .card'); if (!p || !p.fab || !card) return;
    const f = p.fab, v = x => String(x).replace('.', ','), n = f.nom;
    const box = document.createElement('div');
    if (f.modulaire) box.innerHTML = `<h3>Données fabricant</h3><p class="small">Système modulaire de ${f.n} unités : ${f.modulaire}. Puissance nominale à +7 °C extérieur (somme des modules) : ${v(f.nomSum)} kW, quel que soit le régime d'eau. Bruit, dimensions et données électriques : voir chaque unité de base.</p>`;
    else box.innerHTML = `<h3>Données fabricant</h3>
      ${n ? `<table class="tbl"><thead><tr><th>Pleine charge à +7 °C extérieur</th><th>30/35 °C</th><th>40/45 °C</th><th>47/55 °C</th><th>55/65 °C</th></tr></thead><tbody>
      <tr><th>Puissance nominale (kW)</th>${[1, 2, 3, 4].map(() => `<td>${v(n[0])}</td>`).join('')}</tr>
      <tr><th>COP EN 14511</th>${[1, 2, 3, 4].map(k => `<td>${v(n[k])}</td>`).join('')}</tr></tbody></table>` : '<p class="small muted">Carrier ne publie pas de puissance nominale pour cette taille.</p>'}
      <p class="small">Puissance acoustique ${v(f.lw)} dB(A), pression acoustique à 10 m ${v(f.lp10)} dB(A). Dimensions (L x l x h) ${f.dim} mm, poids en service ${f.poids} kg. Charge R290 ${v(f.charge)} kg. Puissance électrique maximale ${f.pmax} kW.</p>`;
    box.insertAdjacentHTML('beforeend', '<p class="small muted">Carrier : pleine charge autorisée jusqu\'à -17 °C extérieur, en dessous la machine fonctionne à charge partielle (jusqu\'à -25 °C).</p>');
    const h = [...card.querySelectorAll('h3')].find(x => x.textContent === 'Données Ecodesign, climat moyen'); if (h) h.parentElement.before(box); else card.appendChild(box);
  };
})();
