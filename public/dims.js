/* Poids (à vide, en fonctionnement avec l'eau, d'expédition) et dimensions des machines (unité extérieure / groupe), sur chaque fiche produit.
   Sources : Midea Engineering Data Book Mars Large V11 (largeur x profondeur x hauteur), catalogue Panasonic Aquarea 2026 (H x L x P),
   fiche produit Carrier 61AQ décembre 2025 (poids en fonctionnement). Valeurs en mm et kg. Champs modifiables sur la fiche. */
(function () {
  // ref : [largeur, profondeur, hauteur, poids, précision]
  const D = {};
  // net : poids à vide, eau : volume d'eau dans la machine (L), fonct : poids en fonctionnement (avec eau), brut : poids d'expédition
  const set = (refs, l, p, h, kg, note, x) => refs.forEach(r => { D[r] = Object.assign({ l, p, h, net: kg, note: note || '' }, x || {}); });
  // Midea Mars Large : poids net
  ['B', 'C'].forEach(x => {
    set(['50', '60', '70'].map(s => `MHS-SVC${s}-RN7TL-${x}`), 2000, 960, 1880, 560, 'volume d\'eau non publié par Midea, à demander pour le poids en fonctionnement', { brut: 585 });
    set(['50', '60', '70'].map(s => `MHS-SVC${s}M-RN7TL-${x}`), 2000, 960, 1880, 615, 'avec kit hydraulique ; volume d\'eau non publié par Midea, à demander pour le poids en fonctionnement', { brut: 640 });
  });
  // Panasonic : poids net du groupe extérieur (hauteur x largeur x profondeur dans le catalogue)
  set(['WH-WXG09ME5', 'WH-WXG12ME5', 'WH-WXG09ME8', 'WH-WXG12ME8'], 1200, 430, 1520, 161, 'volume d\'eau non publié par Panasonic');
  set(['WH-WXG16ME8'], 1200, 430, 1520, 165, 'volume d\'eau non publié par Panasonic');
  set(['WH-WXG20ME8', 'WH-WXG25ME8', 'WH-WXG30ME8'], 1500, 460, 1645, 240, 'volume d\'eau non publié par Panasonic');
  set(['WH-MXC09J3E5-1', 'WH-MXC12J6E5-1', 'WH-MXC09J3E8-1', 'WH-MXC12J9E8-1'], 1283, 320, 1410, 140, 'volume d\'eau non publié par Panasonic');
  set(['WH-MXC16J9E8-1'], 1283, 320, 1410, 150, 'volume d\'eau non publié par Panasonic');
  set(['WH-WDG05LE5', 'WH-WDG07LE5'], 980, 430, 996, 98, 'volume d\'eau non publié par Panasonic');
  set(['WH-WDG09LE5'], 980, 430, 996, 97, 'volume d\'eau non publié par Panasonic');
  set(['WH-WDG12ME5', 'WH-WDG16ME5'], 1200, 370, 1520, 147, 'volume d\'eau non publié par Panasonic');
  set(['WH-WDG09ME8', 'WH-WDG12ME8', 'WH-WDG16ME8'], 1200, 370, 1520, 151, 'volume d\'eau non publié par Panasonic');
  set(['WH-UXZ09KE5', 'WH-UXZ12KE5', 'WH-UDZ12KE5', 'WH-UDZ16KE5'], 900, 320, 1340, 88, 'groupe extérieur seul, hors unité intérieure ; volume d\'eau non publié');
  set(['WH-UXZ09KE8', 'WH-UXZ12KE8', 'WH-UDZ09KE8', 'WH-UDZ12KE8'], 900, 320, 1340, 90, 'groupe extérieur seul, hors unité intérieure ; volume d\'eau non publié');
  set(['WH-UXZ16KE8', 'WH-UDZ16KE8'], 900, 320, 1340, 103, 'groupe extérieur seul, hors unité intérieure ; volume d\'eau non publié');
  set(['WH-UQZ09KE8', 'WH-UQZ12KE8'], 1284, 322, 1410, 131, 'groupe extérieur seul, hors unité intérieure ; volume d\'eau non publié');
  set(['WH-UQZ16KE8'], 1284, 322, 1410, 145, 'groupe extérieur seul, hors unité intérieure ; volume d\'eau non publié');
  set(['WH-UDZ03KE5'], 824, 298, 622, 37, 'groupe extérieur seul, hors unité intérieure ; volume d\'eau non publié');
  set(['WH-UDZ05KE5', 'WH-UDZ07KE5', 'WH-UDZ09KE5'], 875, 380, 795, 55, 'groupe extérieur seul, hors unité intérieure ; volume d\'eau non publié');
  // Carrier 61AQ : Carrier publie le poids en fonctionnement et le volume d'eau de l'échangeur ; poids à vide = différence
  const CW = { '040': 527, '050': 536, '060': 580, '070': 596, '080': 1001, '100': 1020, '120': 1107, '140': 1138 };
  const CP = { '040': 555, '050': 564, '060': 608, '070': 623, '080': 1059, '100': 1078, '120': 1165, '140': 1196 };
  const CE = { '040': 5.33, '050': 5.33, '060': 8.13, '070': 8.13, '080': 10.66, '100': 10.66, '120': 16.26, '140': 16.26 };
  Object.entries(CW).forEach(([s, kg]) => set(['61AQ' + s + 'P'], +s >= 80 ? 2267 : 1145, 1815, 2045, Math.round(kg - CE[s]), `poids à vide calculé (fonctionnement - eau de l'échangeur). Avec l'option pompe 116V : ${CP[s]} kg en fonctionnement.` + (+s <= 140 ? ' Ballon tampon 400 L (accessoire 307) : 654 kg en fonctionnement (674 / 675 kg avec résistances 307D / 307E), posé en chaufferie, à compter sur la toiture seulement si la chaufferie y est.' : ''), { eau: CE[s], fonct: kg }));
  const MOD = { 160: ['060', '100'], 180: ['060', '120'], 200: ['060', '140'], 240: ['120', '120'], 260: ['120', '140'], 280: ['140', '140'],
    300: ['060', '120', '120'], 320: ['060', '120', '140'], 350: ['070', '140', '140'], 380: ['120', '120', '140'], 420: ['140', '140', '140'],
    440: ['060', '120', '120', '140'], 470: ['070', '120', '140', '140'], 490: ['070', '140', '140', '140'], 520: ['120', '120', '140', '140'], 560: ['140', '140', '140', '140'] };
  Object.entries(MOD).forEach(([s, m]) => {
    const sum = o => +m.reduce((a, x) => a + o[x], 0).toFixed(2);
    D['61AQ' + s + 'P'] = { l: '', p: 1815, h: 2045, eau: sum(CE), fonct: sum(CW), net: Math.round(sum(CW) - sum(CE)), note: `total des ${m.length} modules (${m.map(x => '61AQ' + x + 'P').join(' + ')}), largeur selon l'implantation ; avec l'option pompe 116V : ${sum(CP)} kg en fonctionnement` };
  });
  if (typeof PRODUITS_SEED !== 'undefined') PRODUITS_SEED.forEach(p => { const d = D[p.ref]; if (d) Object.assign(p, { dimL: String(d.l), dimP: String(d.p), dimH: String(d.h), poids: String(d.net ?? ''), eauL: String(d.eau ?? ''), poidsF: String(d.fonct ?? ''), poidsB: String(d.brut ?? ''), poidsNote: d.note }); });

  // champs sur la fiche produit (toutes les fiches, Pixel compris)
  const _rp = renderProduit;
  renderProduit = function (ref) {
    _rp(ref);
    const card = document.querySelector('#app .card'); if (!card || !ref) return;
    const p = prodByRef(ref); if (!p) return;
    const v = k => esc(p[k] || ''), box = document.createElement('div');
    box.innerHTML = `<h3>Poids et dimensions</h3><div class="grid g3">
      <label class="f">Poids à vide (kg)<input data-pd="poids" inputmode="decimal" value="${v('poids')}"></label>
      <label class="f">Volume d'eau dans la machine (L)<input data-pd="eauL" inputmode="decimal" value="${v('eauL')}"></label>
      <label class="f">Poids en fonctionnement (kg)<input data-pd="poidsF" inputmode="decimal" value="${v('poidsF')}" placeholder="${pf(p.poids) && pf(p.eauL) ? Math.round(pf(p.poids) + pf(p.eauL)) + ' (à vide + eau)' : ''}"></label>
      <label class="f">Poids d'expédition (kg)<input data-pd="poidsB" inputmode="decimal" value="${v('poidsB')}"></label>
      <label class="f">Largeur (mm)<input data-pd="dimL" inputmode="decimal" value="${v('dimL')}"></label>
      <label class="f">Profondeur (mm)<input data-pd="dimP" inputmode="decimal" value="${v('dimP')}"></label>
      <label class="f">Hauteur (mm)<input data-pd="dimH" inputmode="decimal" value="${v('dimH')}"></label>
      <label class="f wide">Précision<input data-pd="poidsNote" value="${v('poidsNote')}" placeholder="source, option, accessoire…"></label></div>`;
    box.querySelectorAll('[data-pd]').forEach(i => i.addEventListener('input', () => {
      const ov = prodOv(); ov[ref] = Object.assign(ov[ref] || { ref }, { [i.dataset.pd]: i.value }); dirtyS();
    }));
    const h = [...card.querySelectorAll('h3')].find(x => x.textContent === 'Documents'); if (h) h.before(box); else card.appendChild(box);
  };
})();
