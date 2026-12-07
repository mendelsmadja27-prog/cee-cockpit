/* Catalogue sans doublons.
   1. Produits Pixel importés en double (même référence, même catégorie) : une seule ligne.
   2. Appareil présent à la fois dans Pixel et dans les fiches fabricant intégrées au CRM : la fiche fabricant est prioritaire,
      le produit Pixel est retiré. Les dossiers et les prix qui pointaient vers le produit Pixel sont rebasculés sur la fiche fabricant. */
window.SEED_ALIAS = Object.assign(window.SEED_ALIAS || {}, { 'AQUAREA T-CAP SÉRIE K 16 KW TRIPHASÉ WH-UXZ16KE8 + WH-SXC16K9E8': 'WH-UXZ16KE8' });
(function () {
  const seedRefs = () => new Set((typeof PRODUITS_SEED !== 'undefined' ? PRODUITS_SEED : []).map(p => p.ref));
  const alias = () => { const s = seedRefs(); return Object.fromEntries(Object.entries(window.SEED_ALIAS || {}).filter(([, t]) => s.has(t))); };
  let ovFait = false;
  const _ap = allProduits;
  allProduits = function () {
    const A = alias();
    // prix et réglages saisis sur le produit Pixel : repris sur la fiche fabricant (une fois)
    if (!ovFait && typeof S !== 'undefined' && S && S.produits) {
      ovFait = true; const ov = prodOv(); let ch = false;
      // seuls les prix et réglages commerciaux sont repris : les données techniques de la fiche fabricant restent prioritaires
      const tech = ['pac', 'eco', 'fab', 'sel', 'des', 'mq', 'construction', 'source', 'baremes'];
      Object.entries(A).forEach(([src, t]) => {
        if (!ov[src]) return;
        if (ov[t] && ov[t].pac && JSON.stringify(ov[t].pac) === JSON.stringify(ov[src].pac)) { tech.forEach(k => delete ov[t][k]); ch = true; }
        const com = Object.fromEntries(Object.entries(ov[src]).filter(([k]) => !tech.includes(k) && k !== 'ref'));
        if (Object.keys(com).length) { ov[t] = Object.assign({ ref: t }, com, ov[t] || {}); ch = true; }
      });
      if (ch) dirtyS();
    }
    const vus = new Set();
    return _ap().filter(p => {
      if (A[p.ref]) return false;
      const k = p.ref + '|' + (p.c || p.cat || '');
      if (vus.has(k)) return false;
      vus.add(k); return true;
    });
  };
  // dossiers : références Pixel remplacées par la fiche fabricant
  const _site = siteOf;
  siteOf = function (d) {
    const A = alias(), pac = (d && d.pac) || {}; let ch = false;
    if (A[pac.produit]) { pac.produit = A[pac.produit]; ch = true; }
    (pac.variantes || []).forEach(v => ['pacs', 'captage', 'neuves', 'conservees'].forEach(k => (v[k] || []).forEach(x => { if (x && A[x.ref]) { x.ref = A[x.ref]; ch = true; } })));
    if (ch && typeof dirtyD === 'function') dirtyD();
    return _site(d);
  };
})();
