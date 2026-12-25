/* ---------- QPV et part précarité des CEE (résidentiel collectif) ----------
   Arrêté du 29 décembre 2014 modifié (version au 16/11/2026), art. 3-1 :
   - IV : logements sociaux (bailleur social) : part précarité = % de l'annexe I bis du département, à défaut de justificatifs ;
   - VI : syndicat d'une copropriété située en QPV : part précarité = % de l'annexe I bis du département.
   Périmètres QPV 2024 (ANCT, data.gouv.fr), vérifiés depuis les coordonnées de l'adresse des travaux. */
const PREC_DEP = { '01': 88, '02': 91, '03': 93, '04': 92, '05': 88, '06': 80, '07': 94, '08': 93, '09': 95, '10': 92, '11': 95, '12': 94, '13': 89, '14': 91, '15': 93, '16': 93, '17': 93, '18': 91, '19': 93, '21': 90, '22': 95, '23': 92, '24': 93, '25': 91, '26': 94, '27': 90, '28': 87, '29': 95, '2A': 87, '2B': 89, '30': 95, '31': 90, '32': 91, '33': 88, '34': 93, '35': 92, '36': 92, '37': 93, '38': 90, '39': 91, '40': 92, '41': 92, '42': 92, '43': 93, '44': 91, '45': 91, '46': 94, '47': 94, '48': 89, '49': 87, '50': 90, '51': 85, '52': 90, '53': 92, '54': 89, '55': 92, '56': 94, '57': 89, '58': 92, '59': 92, '60': 87, '61': 92, '62': 93, '63': 90, '64': 90, '65': 93, '66': 94, '67': 89, '68': 90, '69': 89, '70': 93, '71': 91, '72': 92, '73': 87, '74': 85, '75': 80, '76': 87, '77': 92, '78': 87, '79': 93, '80': 91, '81': 96, '82': 96, '83': 90, '84': 94, '85': 94, '86': 92, '87': 92, '88': 91, '89': 93, '90': 90, '91': 89, '92': 82, '93': 90, '94': 86, '95': 89 };
const PREC_SRC = 'Arrêté du 29 décembre 2014, art. 3-1 et annexe I bis (version en vigueur depuis le 16/11/2026)';
const precDepPct = dep => { dep = String(dep || '').toUpperCase(); if (/^97/.test(dep)) return 94; return PREC_DEP[dep] ?? null; };
const QPV_POLY = {};
// Liens externes pré-remplis avec l'adresse du site
function sigUrl(t) { t = t || {}; const q = t.qpv; if (q && q.dans && q.code) return `https://sig.ville.gouv.fr/territoire/${q.code}`; return 'https://sig.ville.gouv.fr/page/174/oappartenance-d-une-adresse-a-un-quartier-prioritaire-de-la-politique-de-la-ville'; }
function fcuUrl(t) { t = t || {}; return t.lat ? `https://france-chaleur-urbaine.beta.gouv.fr/carte?coord=${(+t.lon).toFixed(6)},${(+t.lat).toFixed(6)}&zoom=17` : 'https://france-chaleur-urbaine.beta.gouv.fr/carte'; }
// SIG Ville et France Chaleur Urbaine n'acceptent pas l'adresse dans le lien : on la copie pour la coller dans leur recherche
document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[data-copyadr]'); if (!a) return; const v = a.dataset.copyadr; if (v && navigator.clipboard) navigator.clipboard.writeText(v).then(() => toast('Adresse du site copiée : collez-la dans la recherche (Cmd+V)')).catch(() => { }); });

function precBenef(d) {
  const c = d.client || {}, tb = c.typeBenef || '', ty = d.typologie || '';
  if (tb === 'Bailleur social' || ty === 'Logement social') return 'bailleur';
  if (/copropri/i.test(tb) || /copropriété/i.test(ty)) return 'copro';
  if (tb === 'Particulier' || ty === 'Maison individuelle' || c.particulier || (typeof isB2C === 'function' && isB2C(d))) return 'menage';
  return 'autre';
}
const precResid = d => /^BAR-/.test(d.fiche || '') || d.typeOp === 'residentiel' || d.secteur === 'residentiel';

// Part des CEE précarité retenue pour le dossier, avec sa justification
function precOf(d = D) {
  if (!d) return { r: 0 };
  const t = d.travaux || {}, q = t.qpv || null, dep = t.dep || (typeof CEE !== 'undefined' && CEE.depFromCP ? CEE.depFromCP(t.cp || '') : '');
  const pct = precDepPct(dep), b = precBenef(d), P = d.prec || {};
  const o = { r: 0, pct, dep, benef: b, qpv: q, auto: 0, motif: '', note: '' };
  if (!precResid(d)) { o.note = 'Hors résidentiel : pas de part précarité.'; }
  else if (b === 'bailleur') { o.auto = pct || 0; o.motif = `Bailleur social : l'adresse des travaux suffit, la part précarité suit le ratio du département ${dep || ''}, QPV ou non (art. 3-1 IV).`; }
  else if (b === 'copro' && q && q.dans) { o.auto = pct || 0; o.motif = `Copropriété en QPV (${q.nom}) : la part précarité suit le ratio du département ${dep || ''} (art. 3-1 VI).`; }
  else if (b === 'copro') { o.note = q ? 'Copropriété hors QPV : CEE classiques, sauf justificatifs de ressources des occupants.' : 'Copropriété : la vérification QPV attend l\'adresse des travaux.'; }
  else if (q && q.dans) { o.note = `Immeuble en QPV (${q.nom}), mais l'art. 3-1 VI vise le syndicat d'une copropriété : pour un propriétaire unique, à valider avec le délégataire avant d'appliquer le ratio.`; }
  else if (b === 'menage') {
    const cat = typeof categorieMenage === 'function' && typeof menageRetenu === 'function' ? categorieMenage(menageRetenu(d), (d.travaux || {}).cp || ((d.client || {}).adrGeo || {}).cp) : '';
    o.cat = cat;
    if (cat && isPrecaire(cat)) { o.auto = 100; o.motif = `Ménage ${CAT_LAB[cat].toLowerCase()} : tout le volume est en CEE précarité, valorisé au prix précarité du délégataire.`; }
    else if (cat) o.note = `Ménage aux ${cat === 'intermediaire' ? 'revenus intermédiaires' : 'revenus « autres »'} : CEE classiques, valorisés au prix classique.`;
    else o.note = 'Ménage : renseignez ses revenus (avis d\'imposition) pour savoir si le volume est en précarité ou en classique.';
  }
  if (P.mode === 'manuel' && P.pct !== '' && P.pct != null) { o.r = Math.max(0, Math.min(100, n(P.pct))) / 100; o.manuel = true; }
  else o.r = o.auto / 100;
  return o;
}

// Valorisation : part classique au prix classique, part précarité au prix précarité du délégataire
const _comp_qpv = comp;
comp = function (d) {
  const dd = d === undefined ? D : d, c = _comp_qpv(dd);
  if (!dd || !c || !c.fin || dd.secteur === 'libre') return c;
  const P = precOf(dd); if (!P.r) return c;
  const del = c.del || findDel(dd.delegataire), f = Object.assign({}, dd.fin || {});
  const pCl = n(f.prixMWh !== undefined && f.prixMWh !== '' ? f.prixMWh : del.prixMWh);
  const pPrRaw = f.prixMWhPrec !== undefined && f.prixMWhPrec !== '' ? f.prixMWhPrec : del.prixMWhPrec;
  const pPr = pPrRaw === undefined || pPrRaw === '' ? pCl : n(pPrRaw);
  if (f.plancherPct === undefined || f.plancherPct === '') f.plancherPct = del.plancherPct === undefined ? 50 : del.plancherPct;
  const kwh = c.fin.kwh;
  f.prixMWh = (1 - P.r) * pCl + P.r * pPr;
  c.fin = CEE.finance(f, { kwh });
  c.fin.prec = { r: P.r, kwhPr: kwh * P.r, kwhCl: kwh * (1 - P.r), pCl, pPr, prixManquant: pPrRaw === undefined || pPrRaw === '', valoCl: kwh * (1 - P.r) / 1000 * pCl, valoPr: kwh * P.r / 1000 * pPr };
  return c;
};

// Vérification automatique à partir des coordonnées de l'adresse des travaux
let QPV_BUSY = '';
async function qpvCheck(force) {
  const t = D && D.travaux; if (!t || !t.lat || !t.lon) return;
  const key = (+t.lat).toFixed(6) + '|' + (+t.lon).toFixed(6);
  if (!force && t.qpv && t.qpv.key === key && (QPV_POLY[key] || !t.qpv.dans && !t.qpv.proche)) return;
  if (QPV_BUSY === key) return; QPV_BUSY = key;
  try {
    const r = await lookup('qpv', { lon: t.lon, lat: t.lat });
    const qp = r.dans ? r.qp : r.proche;
    QPV_POLY[key] = qp ? qp.polys : null;
    const nv = { key, dans: !!r.dans, code: r.dans ? qp.code : '', nom: r.dans ? qp.nom : '', commune: r.dans ? qp.commune : '', proche: !r.dans && qp ? { code: qp.code, nom: qp.nom, distance: qp.distance } : null, at: new Date().toISOString().slice(0, 10) };
    const chg = JSON.stringify(Object.assign({}, t.qpv, { at: '' })) !== JSON.stringify(Object.assign({}, nv, { at: '' }));
    t.qpv = nv; if (chg) dirtyD();
    if (curTab() === 'client' || curTab() === 'devis') qpvPut(true);
  } catch (e) { t.qpvErr = String(e.message || e); qpvPut(true); }
  finally { QPV_BUSY = ''; }
}

function qpvCard(d) {
  const t = d.travaux || {}, q = t.qpv, P = precOf(d), F = comp(d).fin, pr = F.prec, del = findDel(d.delegataire);
  const sig = sigUrl(t);
  let st;
  if (!t.lat) st = `<div class="alert info small">Renseignez l'adresse des travaux : le CRM vérifie alors tout seul si le bâtiment est en QPV.</div>`;
  else if (!q) st = `<div class="alert info small">${t.qpvErr ? 'Vérification QPV impossible pour le moment (' + esc(t.qpvErr) + ').' : 'Vérification QPV en cours…'}</div>`;
  else if (q.dans) st = `<div class="alert ok small"><b>Bâtiment en QPV</b> : ${esc(q.nom)} (${esc(q.code)}), ${esc(q.commune || '')}.</div>`;
  else st = `<div class="alert ${q.proche ? 'warn' : 'info'} small"><b>Hors QPV</b>${q.proche ? ` : le QPV ${esc(q.proche.nom)} (${esc(q.proche.code)}) est à ${q.proche.distance} m de l'adresse. Vérifiez sur la carte ou SIG Ville que le bâtiment est bien dehors.` : '.'}</div>`;
  const man = (d.prec || {}).mode === 'manuel';
  const ratio = P.pct != null ? `${P.pct} %` : 'inconnu';
  const pPrDel = del.prixMWhPrec;
  return `<div class="card" id="qpvCard"><div class="row"><h2 style="flex:1">QPV et précarité</h2>${t.lat ? '<button class="btn s" type="button" id="qpvRe">Revérifier</button>' : ''}<a class="btn s" target="_blank" rel="noopener" href="${sig}" ${t.qpv && t.qpv.dans ? '' : `data-copyadr="${esc(t.adresse || '')}"`} title="${t.qpv && t.qpv.dans ? 'Fiche du quartier sur SIG Ville' : 'Vérification d\'adresse SIG Ville : l\'adresse du site est copiée, collez-la'}">${t.qpv && t.qpv.dans ? 'Fiche du QPV (SIG Ville)' : 'Vérifier sur SIG Ville'}</a></div>
    ${st}
    ${t.lat ? '<div id="qpvMap" style="height:260px;border-radius:8px;margin:8px 0"></div>' : ''}
    ${t.lat ? '<p class="small muted" style="margin:0 0 6px">Point bleu : adresse des travaux. Zone violette : périmètre du QPV. Points orange : postes électriques de quartier. Traits verts : réseaux de chaleur.</p>' : ''}
    ${P.motif ? `<div class="alert ok small">${esc(P.motif)}</div>` : ''}${P.note ? `<p class="small muted">${esc(P.note)}</p>` : ''}
    ${precResid(d) ? `    <div class="grid g3">
      <label class="f">Ratio précarité du département ${esc(P.dep || '')}<input disabled value="${ratio}"></label>
      <label class="f">Part précarité retenue (%)<input data-prec="pct" inputmode="decimal" value="${man ? esc((d.prec || {}).pct) : Math.round(P.auto)}" ${man ? '' : 'disabled'}></label>
      <label class="f">Prix précarité (€ / MWhc)<input data-precp="1" inputmode="decimal" value="${esc((d.fin || {}).prixMWhPrec ?? '')}" placeholder="${pPrDel !== undefined && pPrDel !== '' ? esc(pPrDel) + ' (délégataire)' : 'à renseigner'}"></label>
    </div>
    <label class="small" style="display:flex;gap:6px;align-items:center;margin-top:6px"><input type="checkbox" data-prec="manuel" ${man ? 'checked' : ''} style="width:auto"> Saisir la part précarité à la main (justificatifs de ressources, propriétaire unique validé par le délégataire…)</label>
    ${pr ? `<dl class="figs compact" style="margin-top:10px"><div><dt>CEE classiques (${fnum(Math.round((1 - pr.r) * 100))} %)</dt><dd class="num">${fnum(Math.round(pr.kwhCl))} kWhc · ${euro(pr.valoCl)}</dd></div><div><dt>CEE précarité (${fnum(Math.round(pr.r * 100))} %)</dt><dd class="num">${fnum(Math.round(pr.kwhPr))} kWhc · ${euro(pr.valoPr)}</dd></div><div class="pos"><dt>Valorisation CEE totale</dt><dd class="num">${euro(F.valo)}</dd></div></dl>
      ${pr.prixManquant ? `<div class="alert warn small">Prix précarité non renseigné pour ${esc(del.nom || 'le délégataire')} : la part précarité est valorisée au prix classique. Renseignez-le dans Paramètres, Délégataires et obligés.</div>` : ''}` : ''}
` : ''}
    <p class="small muted" style="margin-top:6px">${esc(PREC_SRC)}. Périmètres QPV 2024, ANCT (data.gouv.fr).</p></div>`;
}

function qpvBind(d) {
  const re = $('#qpvRe'); if (re) re.onclick = () => { d.travaux.qpv = null; qpvPut(true); qpvCheck(true); };
  $$('[data-prec]').forEach(el => el.onchange = () => {
    d.prec = d.prec || {};
    if (el.dataset.prec === 'manuel') { d.prec.mode = el.checked ? 'manuel' : 'auto'; if (el.checked && (d.prec.pct === undefined || d.prec.pct === '')) d.prec.pct = Math.round(precOf(d).auto); }
    else d.prec.pct = el.value;
    dirtyD(); qpvPut(true);
  });
  const pp = $('[data-precp]'); if (pp) pp.onchange = () => { d.fin = d.fin || {}; d.fin.prixMWhPrec = pp.value; dirtyD(); qpvPut(true); };
  const m = $('#qpvMap'), t = d.travaux, polys = t.qpv && QPV_POLY[t.qpv.key];
  if (m && window.L) {
    const map = L.map(m, { zoomControl: true, attributionControl: false, scrollWheelZoom: false }); window.QPV_MAP = map;
    L.tileLayer('https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2&STYLE=normal&TILEMATRIXSET=PM&FORMAT=image/png&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}', { maxZoom: 19 }).addTo(map);
    L.circleMarker([t.lat, t.lon], { radius: 6, color: tok('color-surface'), weight: 2, fillColor: tok('color-map-a'), fillOpacity: 1 }).bindTooltip('Adresse des travaux').addTo(map);
    if (polys) {
      const g = L.geoJSON({ type: 'MultiPolygon', coordinates: polys }, { style: { color: tok('color-qpv'), weight: 2, fillOpacity: 0.15 } }).bindTooltip('QPV ' + ((t.qpv.dans ? t.qpv.nom : (t.qpv.proche || {}).nom) || '')).addTo(map);
      map.fitBounds(g.getBounds().extend([t.lat, t.lon]), { padding: [16, 16], maxZoom: 17 });
    } else map.setView([t.lat, t.lon], 15);
  }
}

function qpvPut(replace) {
  if (!D || curTab() === 'fiche') { const o = $('#qpvCard'); if (o) o.remove(); return; }
  const old = $('#qpvCard'); if (old && !replace) return;
  const y = scrollY, h = qpvCard(D);
  if (old) old.outerHTML = h;
  else {
    const tab = curTab(), adr = $('#qAdr'), host = tab === 'client' && adr ? adr.closest('.card') : $('#mdOpCard') || null;
    if (host) host.insertAdjacentHTML('afterend', h); else { const t = $('#tab'); if (!t) return; t.insertAdjacentHTML('beforeend', h); }
  }
  qpvBind(D); scrollTo(0, y);
  const t = D.travaux || {}, key = t.lat ? (+t.lat).toFixed(6) + '|' + (+t.lon).toFixed(6) : '';
  if (key && (!t.qpv || t.qpv.key !== key || !QPV_POLY[key] && (t.qpv.dans || t.qpv.proche))) qpvCheck();
}

const _dossierQpv = renderDossier;
renderDossier = function (tab) { _dossierQpv(tab); if (D && (tab === 'client' || !tab)) try { qpvPut(); } catch (e) { console.error(e); } };
if (typeof tabDevis === 'function') { const _tdQpv = tabDevis; tabDevis = async function () { await _tdQpv.apply(this, arguments); try { qpvPut(); } catch (e) { console.error(e); } }; }
