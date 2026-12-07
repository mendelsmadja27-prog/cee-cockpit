/* ---------- Vitesse de fonctionnement des déstratificateurs ----------
   Le taux de brassage reste toujours 1 vol/h ; la vitesse (1, 2 ou 3) se choisit selon le chantier, dossier par dossier.
   Le calcul prend le débit et la puissance de la vitesse choisie (catalogue : debitV1..3, puissanceV1..3). */
const VIT_DEF = { 'Teddington ONSEN-DS7': { debitV2: 4600, puissanceV2: 320, debitV3: 6500, puissanceV3: 410 } }; // fiche technique Teddington
const vitOf = d => Math.min(3, Math.max(1, parseInt(((d || {}).materiel || {}).vitesse, 10) || 1));
const vitVal = (m, k, v) => { const x = m[k + v]; if (x !== '' && x != null) return x; const def = VIT_DEF[modelKey(m)]; return def && def[k + v] != null ? def[k + v] : ''; };
let VIT_CUR = 1;

const _dimAll_v = CEE.dimAll;
CEE.dimAll = function (cells, catalog, fiche) {
  const v = VIT_CUR;
  if (v === 1) return _dimAll_v(cells, catalog, fiche);
  // même méthode, avec le débit et la puissance de la vitesse retenue ; le modèle d'origine reste accessible
  const mapped = (catalog || []).map(m => Object.assign({}, m, { debitV1: vitVal(m, 'debitV', v), puissanceV1: vitVal(m, 'puissanceV', v), _src: m }));
  return _dimAll_v(cells, mapped, fiche);
};
const _comp_v = comp;
comp = function (d) { const dd = d === undefined ? D : d; VIT_CUR = vitOf(dd); try { return _comp_v(dd); } finally { VIT_CUR = 1; } };

const vitLabel = (html, v) => v === 1 ? html : String(html).replace(/vitesse 1/g, 'vitesse ' + v).replace(/débits en vitesse 1/g, 'débits en vitesse ' + v);
const _dimResult_v = dimResult;
dimResult = function (c) { return vitLabel(_dimResult_v(c), vitOf(D)); };

// Onglet Technique & CEE : choix de la vitesse, au-dessus du dimensionnement
const _tabTech_v = tabTech;
tabTech = function () {
  _tabTech_v.apply(this, arguments);
  const box = $('[data-c="dimRes"]'); if (!box) return;
  const card = box.closest('.card'), v = vitOf(D), sub = card.querySelector('.sub');
  if (!sub) return;
  sub.textContent = `Q = 1 volume/h × V, quelle que soit la vitesse ; N = E(Q / débit unitaire à la vitesse retenue) + 1 ; hauteur d'aspiration = 0,8 × H. Les modèles sont classés du moins d'appareils au plus.`;
  sub.insertAdjacentHTML('afterend', `<div class="row" style="margin:0 0 12px;align-items:end;gap:12px"><label style="max-width:260px"><span class="small muted">Vitesse de fonctionnement retenue</span>
    <select id="vitSel">${[1, 2, 3].map(x => `<option value="${x}" ${x === v ? 'selected' : ''}>Vitesse ${x}</option>`).join('')}</select></label>
    <span class="small muted" style="flex:1">À apprécier selon le chantier : hauteur, niveau sonore et vitesse d'air au sol. Le brassage reste calculé à 1 vol/h.</span></div>`);
  $('#vitSel').onchange = e => { D.materiel = D.materiel || {}; D.materiel.vitesse = +e.target.value; dirtyD(); rerender(); };
};

// Documents imprimés (NDD, devis, pré-dimensionnement) : la vitesse retenue au lieu de « vitesse 1 »
const _docT_v = window.__docTransform;
window.__docTransform = html => { if (typeof _docT_v === 'function' && !html.includes('class="hmdoc"')) html = _docT_v(html); return D ? vitLabel(html, vitOf(D)) : html; };

// Paramètres : débits et puissances par vitesse pour chaque modèle du catalogue
if (typeof renderSettings === 'function') {
  const _rs_v = renderSettings;
  renderSettings = function () {
    _rs_v.apply(this, arguments);
    if (!S || !S.catalogue || $('#vitCard')) return;
    const anchor = $('#artCard') || [...$$('#app > .card')].pop(); if (!anchor) return;
    const inp = (i, k) => { const m = S.catalogue[i]; const val = m[k] !== '' && m[k] != null ? m[k] : ((VIT_DEF[modelKey(m)] || {})[k] ?? ''); return `<input data-vit="${i}.${k}" value="${esc(val)}" style="width:80px" aria-label="${k}">`; };
    anchor.insertAdjacentHTML('beforebegin', `<div class="card" id="vitCard"><h2>Débits par vitesse des déstratificateurs</h2><p class="sub">La vitesse se choisit dans chaque dossier (onglet Technique & CEE). Renseignez ici le débit et la puissance absorbée de chaque vitesse, d'après la fiche technique. La vitesse 1 se règle dans le catalogue ci-dessus.</p>
      <div style="overflow-x:auto"><table class="tbl small"><thead><tr><th>Modèle</th><th class="r">Vitesse 1</th><th class="r">Débit V2 (m³/h)</th><th class="r">Puissance V2 (W)</th><th class="r">Débit V3 (m³/h)</th><th class="r">Puissance V3 (W)</th></tr></thead><tbody>
      ${S.catalogue.map((m, i) => `<tr><td>${esc(modelKey(m))}</td><td class="r num">${m.debitV1 ? fnum(n(m.debitV1)) + ' m³/h' : '–'}</td><td class="r">${inp(i, 'debitV2')}</td><td class="r">${inp(i, 'puissanceV2')}</td><td class="r">${inp(i, 'debitV3')}</td><td class="r">${inp(i, 'puissanceV3')}</td></tr>`).join('')}
      </tbody></table></div></div>`);
    $$('[data-vit]').forEach(el => el.addEventListener('change', () => { const [i, k] = el.dataset.vit.split('.'); S.catalogue[+i][k] = el.value; dirtyS(); }));
  };
}
