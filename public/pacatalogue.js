/* ---------- Catalogue : PAC agréées ADEME, enrichies d'EPREL ----------
   Toute la liste ADEME est chargée (plus de limite à 60), filtrée et paginée dans le navigateur. Pour les modèles affichés,
   les données EPREL (ETAS et puissance par climat, classes, bruit, ECS) sont lues par lots et gardées 30 jours en base.
   Un clic sur un modèle ouvre sa fiche complète : toutes les données ADEME et toutes les données publiques EPREL. */
const CA = { all: null, maj: '', loading: false, err: '', page: 0, per: 100, ep: {}, km: null, f: { q: '', type: 'air', regime: '55', p140: false, kmOnly: false, etasMin: '', pMin: '', pMax: '', ecs: '', marque: '', fluide: '', tri: 'marque' } };
const caK = () => CA.f.regime === '35' ? '35' : '55';
const caNum = v => v === undefined || v === null || v === '' ? null : n(v);
function caFiltered() {
  const f = CA.f, k = caK(), words = f.q.toLowerCase().split(/\s+/).filter(Boolean);
  let L = (CA.all || []).filter(r => {
    const t = String(r.type || '').toLowerCase();
    if (f.type === 'air' ? t !== 'air/eau' : t === 'air/eau') return false;
    const etas = caNum(r['etas' + k]), p = caNum(r['p' + k]);
    if (f.p140 && !(etas >= 140)) return false;
    if (f.etasMin && !(etas >= n(f.etasMin))) return false;
    if (f.pMin && !(p >= n(f.pMin))) return false;
    if (f.pMax && !(p !== null && p <= n(f.pMax))) return false;
    if (f.ecs === 'oui' && !/sanitaire/i.test(r.usages || '')) return false;
    if (f.ecs === 'non' && /sanitaire/i.test(r.usages || '')) return false;
    if (f.marque && r.marque !== f.marque) return false;
    if (f.kmOnly && !(CA.km && CA.km[r.agr])) return false;
    if (f.fluide && r.fluide !== f.fluide) return false;
    if (words.length) { const s = [r.marque, r.gamme, r.modele, r.ref, r.agr, r.fab, r.eprel].join(' ').toLowerCase(); if (!words.every(w => s.includes(w))) return false; }
    return true;
  });
  const by = { marque: (a, b) => String(a.marque).localeCompare(String(b.marque)) || String(a.modele).localeCompare(String(b.modele)), etas: (a, b) => (caNum(b['etas' + k]) || 0) - (caNum(a['etas' + k]) || 0), p: (a, b) => (caNum(a['p' + k]) || 0) - (caNum(b['p' + k]) || 0), scop: (a, b) => (caNum(b['scop' + k]) || 0) - (caNum(a['scop' + k]) || 0) };
  return L.sort(by[f.tri] || by.marque);
}
async function caLoadEprel(rows) {
  const ids = [...new Set(rows.map(r => r.eprel).filter(id => id && !CA.ep[id]))];
  for (let i = 0; i < ids.length; i += 50) {
    try { Object.assign(CA.ep, await lookup('eprelbatch', { ids: ids.slice(i, i + 50).join(',') })); } catch (_) { }
    if ($('#caAdeme')) caDraw(true);
  }
}
const caCls = v => String(v || '').replace(/P/g, '+');
function caDraw(keepFocus) {
  const nav = $('#app nav.tabs'); if (!nav) return;
  const act = document.activeElement && document.activeElement.id, pos = act && document.activeElement.selectionStart;
  let x = nav.nextElementSibling; while (x) { const nx = x.nextElementSibling; x.remove(); x = nx; }
  const f = CA.f, k = caK(), L = CA.all ? caFiltered() : [], pages = Math.max(1, Math.ceil(L.length / CA.per)); if (CA.page >= pages) CA.page = pages - 1;
  const R = L.slice(CA.page * CA.per, (CA.page + 1) * CA.per);
  const typeRows = (CA.all || []).filter(r => (f.type === 'air') === (String(r.type).toLowerCase() === 'air/eau'));
  const marques = [...new Set(typeRows.map(r => r.marque).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const fluides = [...new Set(typeRows.map(r => r.fluide).filter(Boolean))].sort();
  const ep = id => CA.ep[id] || null;
  const row = (r, i) => { const e = ep(r.eprel), etas = caNum(r['etas' + k]);
    return `<tr class="carow" data-cai="${CA.page * CA.per + i}" tabindex="0"><td><b>${esc([r.marque, r.gamme].filter(Boolean).join(' '))}</b><div>${esc(r.modele || '')}</div><div class="muted">${esc(r.ref || '')}</div>${CA.km && CA.km[r.agr] ? '<span class="pill i" title="Données Keymark disponibles">Keymark</span>' : ''}</td>
      <td class="nw">${esc(r.agr || '')}${r.transitoire ? '<div><span class="pill w">transitoire</span></div>' : ''}</td>
      <td class="r nw">${r['p' + k] ?? '—'} kW${e && !e.absent ? `<div class="muted">froid ${e['ratedHeatOutputCold' + k] ?? '—'}, chaud ${e['ratedHeatOutputWarm' + k] ?? '—'}</div>` : ''}</td>
      <td class="r nw"><b>${etas ?? '—'} %</b>${etas >= 140 ? ' <span class="pill g">≥ 140</span>' : ''}${e && !e.absent ? `<div class="muted">froid ${e['seasonalSpaceHeatingEnergyEfficiencyCold' + k] ?? '—'}, chaud ${e['seasonalSpaceHeatingEnergyEfficiencyWarm' + k] ?? '—'}</div>` : ''}</td>
      <td class="r nw">${r['scop' + k] ?? '—'}</td>
      <td class="nw">${e && !e.absent ? `${caCls(e['energyClass' + k] || e.energyClass55)}${e.outdoorNoise ? `<div class="muted">${e.outdoorNoise} dB(A) ext.</div>` : ''}` : r.eprel ? '<span class="muted">…</span>' : '—'}</td>
      <td class="small">${esc(r.fluide || '')}<div class="muted">${/sanitaire/i.test(r.usages || '') ? 'chauffage + ECS' : 'chauffage'}</div></td>
      <td class="r nw">${typeof D !== 'undefined' && D && D.devis ? `<button class="btn s p" type="button" data-caadd="${CA.page * CA.per + i}">Ajouter au devis</button>` : ''}</td></tr>`; };
  nav.insertAdjacentHTML('afterend', `<div id="caAdeme"><p class="sub" style="margin-top:var(--space-3)">Liste officielle des PAC agréées qualité et résilience industrielle (ADEME${CA.maj ? ', données du ' + frDate(String(CA.maj).slice(0, 10)) : ''}, ${fnum((CA.all || []).length)} modèles), enrichie des données EPREL. Seuls ces modèles ouvrent droit à la bonification BAR-TH-171 / 172. Cliquez sur un modèle pour sa fiche complète.</p>
    <div class="grid g3">
      <label class="f">Rechercher (marque, modèle, référence, agrément)<input id="caQ" type="search" value="${esc(f.q)}" placeholder="ex. Alfea, Altherma, 25-2025"></label>
      <label class="f">Type${sel('caType', [['air', 'Air/eau (BAR-TH-171)'], ['eau', 'Eau/eau, eau glycolée, sol/eau (BAR-TH-172)']], f.type)}</label>
      <label class="f">Régime d'eau${sel('caReg', [['55', 'Moyenne / haute température (55 °C) : radiateurs, ECS'], ['35', 'Basse température (35 °C) : plancher chauffant, ventilo-convecteurs']], f.regime)}</label>
      <label class="f">Marque${sel('caMq', [['', 'Toutes']].concat(marques.map(m => [m, m])), f.marque)}</label>
      <label class="f">Puissance à ${k} °C (kW)<span class="row" style="gap:6px"><input id="caPmin" inputmode="decimal" value="${esc(f.pMin)}" placeholder="min" style="width:50%"><input id="caPmax" inputmode="decimal" value="${esc(f.pMax)}" placeholder="max" style="width:50%"></span></label>
      <label class="f">ETAS ${k} °C minimum (%)<input id="caEmin" inputmode="decimal" value="${esc(f.etasMin)}" placeholder="ex. 126"></label>
      <label class="f">Eau chaude sanitaire${sel('caEcs', [['', 'Indifférent'], ['oui', 'Chauffage + ECS'], ['non', 'Chauffage seul']], f.ecs)}</label>
      <label class="f">Fluide${sel('caFl', [['', 'Tous']].concat(fluides.map(m => [m, m])), f.fluide)}</label>
      <label class="f">Trier par${sel('caTri', [['marque', 'Marque et modèle'], ['etas', 'ETAS décroissant'], ['p', 'Puissance croissante'], ['scop', 'SCOP décroissant']], f.tri)}</label>
    </div>
    <div class="row" style="gap:var(--space-4);margin:var(--space-2) 0"><label class="pchk"><input type="checkbox" id="caP140" ${f.p140 ? 'checked' : ''}> ETAS d'au moins 140 % à ${k} °C, climat moyen (palier supérieur du forfait BAR-TH-171)</label>
      <label class="pchk"><input type="checkbox" id="caKm" ${f.kmOnly ? 'checked' : ''}> Seulement les modèles avec données Keymark${CA.km ? ' (' + fnum(Object.keys(CA.km).length) + ')' : ''}</label></div>
    ${CA.loading ? '<p class="small muted">Chargement de la liste ADEME…</p>' : CA.err ? `<div class="alert bad small">${esc(CA.err)}</div>` : `
    <div class="row" style="justify-content:space-between;align-items:center"><p class="small muted" style="margin:0">${fnum(L.length)} modèle(s)${L.length > CA.per ? `, ${CA.page * CA.per + 1} à ${Math.min(L.length, (CA.page + 1) * CA.per)}` : ''}</p>
      ${pages > 1 ? `<div class="row" style="gap:6px"><button class="btn s" type="button" id="caPrev" ${CA.page ? '' : 'disabled'}>Précédents</button><span class="small">Page ${CA.page + 1} / ${pages}</span><button class="btn s" type="button" id="caNext" ${CA.page < pages - 1 ? '' : 'disabled'}>Suivants</button></div>` : ''}</div>
    <div style="overflow-x:auto"><table class="tbl small catbl"><thead><tr><th>Marque, modèle, référence</th><th>Agrément</th><th class="r">Puissance ${k} °C</th><th class="r">ETAS ${k} °C<div class="muted" style="font-weight:400">climat moyen = valorisation</div></th><th class="r">SCOP ${k}</th><th>Classe, bruit</th><th>Fluide, usage</th><th></th></tr></thead><tbody>${R.map(row).join('') || '<tr><td colspan="8" class="muted">Aucun modèle ne correspond aux filtres.</td></tr>'}</tbody></table></div>`}
  </div>`);
  const set = (key, v) => { CA.f[key] = v; CA.page = 0; caDraw(); caLoadEprel(caFiltered().slice(0, CA.per)); };
  const q = $('#caQ'); q.oninput = () => { clearTimeout(q._t); q._t = setTimeout(() => set('q', q.value.trim()), 250); };
  [['caType', 'type'], ['caReg', 'regime'], ['caMq', 'marque'], ['caEcs', 'ecs'], ['caFl', 'fluide'], ['caTri', 'tri']].forEach(([id, key]) => { $('#' + id).onchange = e => { if (key === 'type') { CA.f.marque = ''; CA.f.fluide = ''; } set(key, e.target.value); }; });
  [['caPmin', 'pMin'], ['caPmax', 'pMax'], ['caEmin', 'etasMin']].forEach(([id, key]) => { $('#' + id).onchange = e => set(key, e.target.value.replace(',', '.')); });
  $('#caP140').onchange = e => set('p140', e.target.checked);
  $('#caKm').onchange = e => set('kmOnly', e.target.checked);
  const pv = $('#caPrev'), nx = $('#caNext');
  if (pv) pv.onclick = () => { CA.page--; caDraw(); caLoadEprel(caFiltered().slice(CA.page * CA.per, (CA.page + 1) * CA.per)); $('#caAdeme').scrollIntoView(); };
  if (nx) nx.onclick = () => { CA.page++; caDraw(); caLoadEprel(caFiltered().slice(CA.page * CA.per, (CA.page + 1) * CA.per)); $('#caAdeme').scrollIntoView(); };
  $$('.carow').forEach(tr => { const open = e => { if (e.target.closest('button')) return; caSheet(L[+tr.dataset.cai]); }; tr.onclick = open; tr.onkeydown = e => { if (e.key === 'Enter') open(e); }; });
  $$('[data-caadd]').forEach(b => b.onclick = e => { e.stopPropagation(); caAddDevis(L[+b.dataset.caadd]); });
  if (keepFocus && act && $('#' + act)) { const el = $('#' + act); el.focus(); try { if (pos != null) el.setSelectionRange(pos, pos); } catch (_) { } }
  addMtTab(); caTab();
}
function caAddDevis(r) {
  const e = CA.ep[r.eprel] || {};
  D.devis.lines.push({ id: rid(8), kind: 'article', ref: r.ref || r.modele || '', titre: `Pompe à chaleur ${(r.type || '').toLowerCase()} ${[r.marque, r.gamme, r.modele].filter(Boolean).join(' ')}`,
    designation: [`Référence ${r.ref || r.modele || ''}`, `Agrément qualité et résilience industrielle n° ${r.agr || ''}`, r.etas55 ? `ETAS ${r.etas55} % à 55 °C (règlement 813/2013, climat moyen)` : '', r.etas35 ? `ETAS ${r.etas35} % à 35 °C` : '', r.p55 ? `Puissance thermique nominale ${r.p55} kW à 55 °C` : '', r.usages ? `Usage : ${r.usages}` : '', r.fluide ? `Fluide ${r.fluide}` : '', r.eprel ? `Référence EPREL ${r.eprel}` : '', e.energyClass55 ? `Classe énergétique ${caCls(e.energyClass55)} à 55 °C` : ''].filter(Boolean).join('\n'),
    qte: 1, unite: 'U', puHT: '', achatHT: '', tva: 5.5 });
  D.pacIndiv = Object.assign(D.pacIndiv || {}, { sel: r }); delete D.pacIndiv.eprel;
  dirtyD(); toast('PAC ajoutée au devis ' + D.ref);
}

/* ---------- Fiche complète d'un modèle ---------- */
const EP_LAB = {
  eprelRegistrationNumber: 'Numéro EPREL', supplierOrTrademark: 'Marque déclarée', modelIdentifier: 'Identifiant du modèle', category: 'Catégorie', type: 'Type', implementingAct: 'Règlement', lowTemperatureApplication: 'PAC basse température', formType: 'Formulaire',
  energyClass: 'Classe énergétique', energyClass35: 'Classe à 35 °C', energyClass55: 'Classe à 55 °C', mediumTempEnergyClass: 'Classe moyenne température', energyClassRange: 'Échelle des classes', waterHeatingEnergyClass: 'Classe eau chaude', loadProfile: 'Profil de soutirage ECS',
  noise: 'Bruit intérieur (dB(A))', outdoorNoise: 'Bruit extérieur (dB(A))', waterHeatingEnergyEfficiency: 'Efficacité eau chaude, climat moyen (%)', waterHeatingEnergyEfficiencyCold: 'Efficacité eau chaude, climat froid (%)', waterHeatingEnergyEfficiencyWarm: 'Efficacité eau chaude, climat chaud (%)',
  seasonalSpaceHeatingEnergyEfficiency: 'ETAS déclarée (%)', ratedHeatOutput: 'Puissance nominale déclarée (kW)', ratedHeatOutputCold: 'Puissance nominale, climat froid (kW)', ratedHeatOutputWarm: 'Puissance nominale, climat chaud (kW)',
  seasonalSpaceHeatingEnergyEfficiencyCold: 'ETAS climat froid (%)', seasonalSpaceHeatingEnergyEfficiencyWarm: 'ETAS climat chaud (%)', mediumTempRatedHeatOutputAverage: 'Puissance moyenne température, climat moyen (kW)', mediumTempRatedHeatOutputCold: 'Puissance moyenne température, climat froid (kW)', mediumTempRatedHeatOutputWarm: 'Puissance moyenne température, climat chaud (kW)',
  mediumTempSeasonalSpaceHeatingEnergyEfficiencyAverage: 'ETAS moyenne température, climat moyen (%)', mediumTempSeasonalSpaceHeatingEnergyEfficiencyCold: 'ETAS moyenne température, climat froid (%)', mediumTempSeasonalSpaceHeatingEnergyEfficiencyWarm: 'ETAS moyenne température, climat chaud (%)',
  energyAnnualAverageKwh35: 'Consommation annuelle 35 °C, climat moyen (kWh)', energyAnnualColdKwh35: 'Consommation annuelle 35 °C, climat froid (kWh)', energyAnnualWarmKwh35: 'Consommation annuelle 35 °C, climat chaud (kWh)', energyAnnualAverageKwh55: 'Consommation annuelle 55 °C, climat moyen (kWh)', energyAnnualColdKwh55: 'Consommation annuelle 55 °C, climat froid (kWh)', energyAnnualWarmKwh55: 'Consommation annuelle 55 °C, climat chaud (kWh)',
  waterHeatingElectricityAnnualKwh: 'Électricité annuelle ECS, climat moyen (kWh)', onlyForOffPeakPeriod: 'Heures creuses uniquement', isEnergySmartAppliance: 'Appareil « intelligent »', availabilityInEUEEACountries: 'Disponibilité dans l\'UE', registrantNature: 'Déclarant', onMarketStartDate: 'Mise sur le marché', firstPublicationDate: 'Première publication EPREL', productGroup: 'Groupe de produits'
};
const ADEME_LAB = [['agr', 'Numéro d\'agrément'], ['transitoire', 'Agrément transitoire'], ['debut', 'Début de validité'], ['finTransitoire', 'Fin de l\'agrément transitoire'], ['fab', 'Fabricant'], ['marque', 'Marque'], ['gamme', 'Gamme'], ['modele', 'Modèle'], ['ref', 'Référence commerciale'], ['eprel', 'Référence EPREL'], ['type', 'Type de PAC'], ['config', 'Configuration'], ['usages', 'Usages couverts'], ['fluide', 'Fluide frigorigène'], ['p35', 'Puissance nominale Prated 35 °C (kW)'], ['p55', 'Puissance nominale Prated 55 °C (kW)'], ['etas35', 'ETAS 35 °C (%)'], ['etas55', 'ETAS 55 °C (%)'], ['scop35', 'SCOP 35 °C'], ['scop55', 'SCOP 55 °C'], ['certif', 'Certification qualité'], ['certificateur', 'Certificateur'], ['numCertif', 'Numéro de certificat'], ['finCertif', 'Fin de validité du certificat'], ['pays', 'Pays d\'assemblage'], ['adresseSite', 'Site d\'assemblage'], ['villeSite', 'Ville du site']];
const caVal = v => Array.isArray(v) ? (v.length === 3 && v.every(Number.isFinite) ? `${String(v[2]).padStart(2, '0')}/${String(v[1]).padStart(2, '0')}/${v[0]}` : v.join(', ')) : v === true ? 'Oui' : v === false ? 'Non' : /^\d{4}-\d{2}-\d{2}/.test(String(v)) ? frDate(String(v).slice(0, 10)) : /^A?P*$|^[A-G]P*$/.test(String(v)) && String(v).length <= 5 ? caCls(v) : String(v);
async function caSheet(r) {
  if (!r) return;
  const old = $('#caSheet'); if (old) old.remove();
  document.body.insertAdjacentHTML('beforeend', `<div id="caSheet" role="dialog" aria-modal="true" aria-label="Fiche du modèle"><div class="cas-box"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><h2 style="margin:0">${esc([r.marque, r.gamme, r.modele].filter(Boolean).join(' '))}</h2><p class="small muted" style="margin:4px 0 0">${esc(r.ref || '')} · agrément ${esc(r.agr || '')}</p></div><button class="btn s" type="button" id="casX">Fermer</button></div><div id="casBody"><p class="small muted">Lecture de la fiche EPREL…</p></div></div></div>`);
  const close = () => { const s = $('#caSheet'); if (s) s.remove(); document.removeEventListener('keydown', esc_); };
  const esc_ = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', esc_); $('#casX').onclick = close; $('#caSheet').onclick = e => { if (e.target.id === 'caSheet') close(); }; $('#casX').focus();
  let e = null, err = '';
  if (r.eprel) { try { e = await lookup('eprel', { id: r.eprel, full: 1 }); } catch (x) { err = x.message; } }
  const body = $('#casBody'); if (!body) return;
  const clim = e ? `<table class="tbl small"><thead><tr><th>Climat (température de conception)</th><th class="r">ETAS 35 °C</th><th class="r">ETAS 55 °C</th><th class="r">Prated 35 °C</th><th class="r">Prated 55 °C</th><th class="r">Conso. 35 °C</th><th class="r">Conso. 55 °C</th></tr></thead><tbody>${[['Moyen, référence CEE (−10 °C)', 'Average'], ['Froid (−22 °C)', 'Cold'], ['Chaud (+2 °C)', 'Warm']].map(([l, c]) => `<tr><td>${l}</td><td class="r">${e['seasonalSpaceHeatingEnergyEfficiency' + c + '35'] ?? '—'} %</td><td class="r">${e['seasonalSpaceHeatingEnergyEfficiency' + c + '55'] ?? '—'} %</td><td class="r">${e['ratedHeatOutput' + c + '35'] ?? '—'} kW</td><td class="r">${e['ratedHeatOutput' + c + '55'] ?? '—'} kW</td><td class="r">${e['energyAnnual' + c + 'Kwh35'] ?? '—'} kWh</td><td class="r">${e['energyAnnual' + c + 'Kwh55'] ?? '—'} kWh</td></tr>`).join('')}</tbody></table>` : '';
  const shown = new Set(Object.keys(EP_LAB).concat(['eprelRegistrationNumber']));
  const climKeys = k => /^(seasonalSpaceHeatingEnergyEfficiency|ratedHeatOutput|energyAnnual)(Average|Cold|Warm)(Kwh)?(35|55)$/.test(k);
  const epRows = e ? Object.entries(e).filter(([k]) => !climKeys(k)).sort((a, b) => (EP_LAB[a[0]] ? 0 : 1) - (EP_LAB[b[0]] ? 0 : 1)).map(([k, v]) => `<tr><td>${esc(EP_LAB[k] || k)}</td><td>${esc(caVal(v))}</td></tr>`).join('') : '';
  body.innerHTML = `<h3>Données ADEME (agrément)</h3><table class="kv small">${ADEME_LAB.filter(([k]) => r[k] !== undefined && r[k] !== '').map(([k, l]) => `<tr><td>${l}</td><td>${esc(caVal(r[k]))}</td></tr>`).join('')}</table>
    <h3>Performances par climat (EPREL)</h3>${e ? clim : `<p class="small muted">${r.eprel ? 'Fiche EPREL indisponible' + (err ? ' : ' + esc(err) : '') : 'Pas de référence EPREL pour ce modèle.'}</p>`}
    ${e ? `<h3>Toutes les données EPREL</h3><table class="kv small">${epRows}</table>
      <div class="row" style="margin-top:var(--space-2)"><a class="btn s" href="https://eprel.ec.europa.eu/screen/product/spaceheaters/${esc(r.eprel)}" target="_blank" rel="noopener">Ouvrir sur EPREL</a></div>` : ''}
    ${caKeymarkHtml(r)}
    <p class="small muted" style="margin-top:var(--space-3)">Non publiés par l'ADEME, EPREL ni Keymark : dimensions, poids (à vide et en eau), puissance mesurée à chaque température extérieure, débits et raccordements : ils viennent de la fiche technique du fabricant. La valorisation CEE retient toujours l'ETAS du climat moyen.</p>`;
}

/* ---------- Onglet ---------- */
async function catAdeme() {
  if (!CA.all && !CA.loading) {
    CA.loading = true; CA.err = ''; caDraw();
    try { const r = await lookup('pacall', {}); CA.all = r.rows; CA.maj = r.maj; } catch (e) { CA.err = 'Liste ADEME indisponible : ' + e.message; }
    CA.loading = false;
    if (!CA.km) lookup('keymark', {}).then(r => { CA.km = r.data || {}; CA.kmSrc = r.source; if ($('#caAdeme')) caDraw(true); }).catch(() => { CA.km = {}; });
  }
  caDraw(); caLoadEprel(caFiltered().slice(CA.page * CA.per, (CA.page + 1) * CA.per));
}
function caTab() {
  const nav = $('#app nav.tabs'); if (!nav) return;
  if (!nav.querySelector('[data-ctab=ademe]')) { const m = nav.querySelector('[data-ctab=mentions]'); const h = '<a href="#/catalogue" data-ctab="ademe">PAC agréées ADEME</a>'; if (m) m.insertAdjacentHTML('beforebegin', h); else nav.insertAdjacentHTML('beforeend', h); }
  const a = nav.querySelector('[data-ctab=ademe]'); a.classList.toggle('on', CQ.tab === 'ademe');
  a.onclick = e => { e.preventDefault(); CQ.tab = 'ademe'; renderCatalogue(); };
}
if (typeof renderCatalogue === 'function') {
  const _rcA = renderCatalogue;
  renderCatalogue = async function () {
    await _rcA.apply(this, arguments);
    caTab();
    if (CQ.tab === 'ademe') catAdeme();
  };
}

document.head.insertAdjacentHTML('beforeend', `<style>
.catbl .carow{cursor:pointer}
.catbl .carow:hover td,.catbl .carow:focus-visible td{background:var(--color-brand-soft)}
.catbl .carow:focus-visible{outline:2px solid var(--color-brand);outline-offset:-2px}
#caSheet{position:fixed;inset:0;z-index:9998;background:rgba(15,23,42,.45);display:flex;justify-content:flex-end}
#caSheet .cas-box{background:var(--color-surface,#fff);width:min(760px,100%);height:100%;overflow:auto;padding:var(--space-4,20px);box-shadow:-8px 0 30px rgba(0,0,0,.2)}
#caSheet h3{margin:var(--space-4,18px) 0 var(--space-2,8px);font-size:15px}
#caSheet table.kv td:first-child{width:48%;color:var(--color-muted)}
</style>`);

/* ---------- Données Keymark d'un modèle ---------- */
function caKeymarkHtml(r) {
  const d = CA.km && CA.km[r.agr];
  if (!CA.km) return '<h3>Données Keymark</h3><p class="small muted">Chargement des données Keymark…</p>';
  if (!d) return '<h3>Données Keymark</h3><p class="small muted">Ce modèle n\'a pas été retrouvé dans le jeu de données Keymark ouvert (base de mars 2026, rapprochement par nom de modèle).</p>';
  const clim = [['A', 'Moyen (−10 °C), valorisation CEE'], ['C', 'Froid (−22 °C)'], ['W', 'Chaud (+2 °C)']];
  const reg = k => { const rows = clim.filter(([c]) => d.p[k + c]); if (!rows.length) return '';
    return `<h4 style="margin:var(--space-3) 0 4px">Régime ${k} °C</h4><table class="tbl small"><thead><tr><th>Climat</th><th class="r">Pdesign</th><th class="r">T bivalente</th><th class="r">T limite (TOL)</th><th class="r">Puissance PAC à Tbiv*</th><th class="r">SCOP</th><th class="r">ETAS</th></tr></thead><tbody>
      ${rows.map(([c, l]) => { const [pd, tb, tol, scop, eta] = d.p[k + c], tdes = c === 'A' ? -10 : c === 'C' ? -22 : 2, ptb = pd != null && tb != null ? Math.round(pd * (16 - tb) / (16 - tdes) * 10) / 10 : null;
        return `<tr><td>${l}</td><td class="r">${pd ?? '—'} kW</td><td class="r">${tb ?? '—'} °C</td><td class="r">${tol ?? '—'} °C</td><td class="r">${ptb ?? '—'} kW</td><td class="r">${scop ?? '—'}</td><td class="r">${eta ?? '—'} %</td></tr>`; }).join('')}</tbody></table>
      ${(d.cop && d.cop[k]) ? `<table class="tbl small" style="margin-top:6px"><thead><tr><th>Point d'essai (climat moyen)</th>${d.cop[k].map(p => `<th class="r">${p[0]} °C${p[3] === 'b' ? ' (biv.)' : p[3] === 'o' ? ' (TOL)' : ''}</th>`).join('')}</tr></thead><tbody>
        <tr><td>Température de départ d'eau</td>${d.cop[k].map(p => `<td class="r">${p[1] ?? '—'} °C</td>`).join('')}</tr><tr><td>COP</td>${d.cop[k].map(p => `<td class="r"><b>${p[2] ?? '—'}</b></td>`).join('')}</tr></tbody></table>` : ''}`; };
  return `<h3>Données Keymark ${d.how === 'exact' ? '' : '<span class="pill w">rapprochement approché</span>'}</h3>
    <p class="small muted">Modèle Keymark : ${esc(d.m)} · ${esc(d.n)}${d.s && d.s !== d.n ? ' (' + esc(d.s) + ')' : ''}. Source : ${esc(CA.kmSrc || 'Heat Pump KEYMARK, jeu de données ouvert')}.</p>
    ${reg('55')}${reg('35')}
    <p class="small muted">* Puissance que la PAC fournit seule à la température bivalente, déduite de la charge de dimensionnement (EN 14825 : Pdesign × (16 − Tbiv) / (16 − T de conception)). En dessous de Tbiv, l'appoint complète. Si la température de base du site est au-dessus de Tbiv, la PAC couvre seule la charge de dimensionnement à Tbase.</p>`;
}

/* ---------- Devis BAR-TH-171 / 172 : les PAC agréées ADEME dans « Ajouter un article du catalogue » ---------- */
async function caEnsureAll() { if (!CA.all && !CA.loading) { CA.loading = true; try { const r = await lookup('pacall', {}); CA.all = r.rows; CA.maj = r.maj; } catch (_) { } CA.loading = false; } return CA.all || []; }
function caLigne(r) {
  const e = CA.ep[r.eprel] || {};
  return { id: rid(8), kind: 'article', ref: r.ref || r.modele || '', titre: `Pompe à chaleur ${(r.type || '').toLowerCase()} ${[r.marque, r.gamme, r.modele].filter(Boolean).join(' ')}`,
    designation: [`Référence ${r.ref || r.modele || ''}`, `Agrément qualité et résilience industrielle n° ${r.agr || ''}`, r.etas55 ? `ETAS ${r.etas55} % à 55 °C (règlement 813/2013, climat moyen)` : '', r.etas35 ? `ETAS ${r.etas35} % à 35 °C (climat moyen)` : '', r.p55 ? `Puissance thermique nominale ${r.p55} kW à 55 °C` : '', r.p35 ? `Puissance thermique nominale ${r.p35} kW à 35 °C` : '', r.usages ? `Usage : ${r.usages}` : '', r.fluide ? `Fluide frigorigène ${r.fluide}` : '', r.eprel ? `Référence EPREL ${r.eprel}` : '', e.energyClass55 ? `Classe énergétique ${caCls(e.energyClass55)} à 55 °C` : ''].filter(Boolean).join('\n'),
    qte: 1, unite: 'U', puHT: '', achatHT: '', tva: 5.5 };
}
if (typeof tabDevis === 'function') {
  const _tdCA = tabDevis;
  tabDevis = async function () {
    await _tdCA.apply(this, arguments);
    const sel = $('#dvArt'); if (!sel || !D || !D.devis || !/^BAR-TH-17[12]$/.test(D.fiche || '') || sel.querySelector('optgroup[data-ademe]')) return;
    const eau = D.fiche === 'BAR-TH-172', temp = ((D.pacIndiv || {}).temp) === 'bt' ? '35' : '55';
    const grp = document.createElement('optgroup'); grp.dataset.ademe = '1'; grp.label = `PAC agréées ADEME ${D.fiche} (ETAS ${temp} °C climat moyen)`;
    grp.innerHTML = '<option disabled>Chargement de la liste ADEME…</option>';
    const libre = [...sel.options].find(o => o.value === 'libre'); if (libre) libre.after(grp); else sel.appendChild(grp);
    const all = await caEnsureAll();
    const rows = all.filter(r => (String(r.type).toLowerCase() === 'air/eau') !== eau).sort((a, b) => (n(b['etas' + temp]) >= 140) - (n(a['etas' + temp]) >= 140) || String(a.marque).localeCompare(String(b.marque)) || String(a.modele).localeCompare(String(b.modele)));
    if (!sel.isConnected) return;
    grp.innerHTML = rows.length ? rows.map(r => `<option value="a:${esc(r.agr)}">${esc([r.marque, r.gamme, r.modele].filter(Boolean).join(' '))} · ETAS ${r['etas' + temp] ?? '—'} %${n(r['etas' + temp]) >= 140 ? ' (≥ 140)' : ''} · ${r['p' + temp] ?? '—'} kW · agr. ${esc(r.agr)}</option>`).join('') : '<option disabled>Liste ADEME indisponible</option>';
    const prev = sel.onchange;
    sel.onchange = e => {
      const v = sel.value;
      if (!v.startsWith('a:')) return prev && prev.call(sel, e);
      const r = rows.find(x => x.agr === v.slice(2)); if (!r) return;
      const L = D.devis.lines, i = L.findIndex(l => l.kind === 'cee'); L.splice(i >= 0 ? i : L.length, 0, caLigne(r));
      D.pacIndiv = Object.assign(D.pacIndiv || {}, { sel: r }); delete D.pacIndiv.eprel; delete D.pacIndiv.etasManuel;
      dirtyD(); toast('PAC agréée ajoutée : ' + [r.marque, r.modele].filter(Boolean).join(' ')); tabDevis();
    };
  };
}
