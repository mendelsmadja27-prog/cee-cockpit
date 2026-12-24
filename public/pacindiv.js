/* ---------- PAC individuelles BAR-TH-171 / BAR-TH-172 ----------
   1. Ce que change la bonification du 11/12/2026 (arrêté du 8/12/2026) pour CE dossier : avant / après, par catégorie de ménage.
   2. Choix d'une PAC agréée « qualité et résilience industrielle » dans la liste ADEME (en direct, mise à jour mensuelle),
      complétée par sa fiche EPREL : ETAS et puissance nominale à 35 °C et 55 °C pour les climats moyen, froid et chaud,
      puissance estimée à la température de base du site, contrôle des seuils d'ETAS de la fiche. */
const PI_FICHES = ['BAR-TH-171', 'BAR-TH-172'];
// barème jusqu'au 10/12/2026 (Coup de pouce, coefficients après l'arrêté du 5/11/2026) : [coef, forfait, plafond]
const PAC_INDIV_AVANT = { tresModeste: [5, 0, 0], precarite: [3, 0, 0], intermediaire: [5, 0, 0], autres: [5, 0, 0] };
// seuils d'efficacité énergétique saisonnière des fiches (climat moyen)
const PI_ETAS_MIN = { bt: 126, mt: 111 };
// températures de conception du règlement 811/2013 : climat chaud +2 °C, moyen −10 °C, froid −22 °C
const PI_TDES = { Warm: 2, Average: -10, Cold: -22 };

function piCalc(b, base) { if (!b || !n(base)) return 0; let k = n(base) * b[0] + b[1]; if (b[2]) k = Math.min(k, b[2]); return Math.round(k); }
function piCorrections(d, cat, base) {
  const nouv = PAC_INDIV_BAREME[d.fiche]; if (!nouv) return '';
  const fmtB = b => `× ${b[0]}${b[1] ? ' + ' + fnum(b[1]) : ''}${b[2] ? ', plafond ' + fnum(b[2]) : ''}`;
  const rows = ['tresModeste', 'precarite', 'intermediaire', 'autres'].map(k => {
    const a = piCalc(PAC_INDIV_AVANT[k], base), nv = piCalc(nouv[k], base), diff = a ? Math.round((nv - a) / a * 100) : 0;
    return `<tr class="${k === (cat || '') ? 'tot' : ''}"><td>${esc(CAT_LAB[k])}${k === cat ? ' <span class="pill g">ce ménage</span>' : ''}</td><td>${fmtB(PAC_INDIV_AVANT[k])}</td><td>${fmtB(nouv[k])}</td>
      ${n(base) ? `<td class="r">${fnum(a)}</td><td class="r"><b>${fnum(nv)}</b></td><td class="r">${diff > 0 ? '+' : ''}${diff} %</td>` : '<td></td><td></td><td></td>'}</tr>`;
  }).join('');
  return `<div class="card" id="piCorr"><h2>Bonification ${esc(d.fiche)} : ce qui change au 11/12/2026</h2>
    <p class="sub">Arrêté du 8/12/2026 (JO du 10/12). Opérations engagées depuis le 11/12/2026, depuis le 28/11/2026 pour les personnes physiques et les syndicats de copropriété si le rôle actif et incitatif est antérieur.${n(base) ? ` Calcul sur le forfait de la fiche saisi : ${fnum(n(base))} kWh cumac.` : ' Saisissez le forfait de la fiche pour voir les volumes.'}</p>
    <div style="overflow-x:auto"><table class="tbl small"><thead><tr><th>Ménage</th><th>Jusqu'au 10/12/2026</th><th>Depuis le 11/12/2026</th><th class="r">Avant (kWh cumac)</th><th class="r">Après</th><th class="r">Écart</th></tr></thead><tbody>${rows}</tbody></table></div>
    <ul class="small" style="margin:var(--space-2) 0 0;padding-left:18px">
      <li>Nouvelle catégorie : <b>revenus intermédiaires</b> (plafonds Anah), avec le forfait ajouté le plus élevé et sans plafond.</li>
      <li>Les ménages modestes sont en précarité énergétique depuis le 16/11/2026 : leurs certificats relèvent de la part précarité.</li>
      <li>Conditions du forfait ajouté : résidence principale, PAC agréée qualité et résilience industrielle à la date d'engagement, remplacement d'une chaudière au charbon, au fioul ou au gaz, pas de dossier MaPrimeRénov' déposé avant le 01/01/2027 pour les mêmes travaux (sauf refus de l'Anah).</li>
      <li>Pièces : numéro d'agrément sur le devis et la facture, numéros de série des PAC sur la preuve de réalisation, nouvelle attestation sur l'honneur.</li></ul></div>`;
}

function piTbase(d) { const t = (d.travaux || {}).tbase; return t === undefined || t === '' ? null : n(t); }
// puissance nominale déclarée interpolée entre les températures de conception des trois climats EPREL
function piPAtTbase(e, temp, tb) {
  if (!e || tb === null) return null;
  const k = temp === 'bt' ? '35' : '55';
  const pts = Object.entries(PI_TDES).map(([c, t]) => [t, n(e['ratedHeatOutput' + c + k])]).filter(x => x[1]).sort((a, b) => a[0] - b[0]);
  if (pts.length < 2) return null;
  if (tb <= pts[0][0]) return { p: pts[0][1], hors: true };
  if (tb >= pts[pts.length - 1][0]) return { p: pts[pts.length - 1][1], hors: true };
  for (let i = 0; i < pts.length - 1; i++) { const [t1, p1] = pts[i], [t2, p2] = pts[i + 1]; if (tb >= t1 && tb <= t2) return { p: Math.round((p1 + (p2 - p1) * (tb - t1) / (t2 - t1)) * 10) / 10 }; }
  return null;
}

function piCard(d) {
  const P = d.pacIndiv = d.pacIndiv || {}, temp = P.temp || 'mt', s = P.sel, e = P.eprel, tb = piTbase(d);
  const etasF = s ? n(temp === 'bt' ? s.etas35 : s.etas55) : 0, min = PI_ETAS_MIN[temp];
  const pt = s && e ? piPAtTbase(e, temp, tb) : null;
  const clim = (lab, c) => e ? `<tr><td>${lab}</td><td class="r">${e['seasonalSpaceHeatingEnergyEfficiency' + c + '35'] ?? ''} %</td><td class="r">${e['seasonalSpaceHeatingEnergyEfficiency' + c + '55'] ?? ''} %</td><td class="r">${e['ratedHeatOutput' + c + '35'] ?? ''} kW</td><td class="r">${e['ratedHeatOutput' + c + '55'] ?? ''} kW</td><td class="r">${PI_TDES[c]} °C</td></tr>` : '';
  return `<div class="card" id="piCard"><h2>PAC agréée ADEME et données EPREL</h2>
    <p class="sub">Liste officielle des pompes à chaleur agréées qualité et résilience industrielle (ADEME, mise à jour chaque mois), complétée par la fiche EPREL du modèle. Sans modèle agréé, seul le forfait de la fiche s'applique.</p>
    <div class="grid g3"><label class="f">Rechercher (marque, gamme, modèle, référence)<input id="piQ" value="${esc(P.q || '')}" placeholder="ex. Daikin Altherma, Strateo, Alfea"></label>
      <label class="f">Application${sel('piTemp', [['mt', 'Moyenne ou haute température (55 °C)'], ['bt', 'Basse température (35 °C)']], temp)}</label>
      <div class="f" style="align-self:end"><button class="btn" type="button" id="piGo">Rechercher</button></div></div>
    <div id="piRes"></div>
    ${s ? `<h3>Modèle retenu</h3>
      <table class="kv small"><tr><td>Marque, modèle</td><td><b>${esc([s.marque, s.gamme, s.modele].filter(Boolean).join(' '))}</b>${s.ref ? ' · réf. ' + esc(s.ref) : ''}</td></tr>
      <tr><td>Numéro d'agrément</td><td><b>${esc(s.agr || '')}</b>${s.transitoire ? ' <span class="pill w">agrément transitoire' + (s.finTransitoire ? ' jusqu\'au ' + frDate(s.finTransitoire) : '') + '</span>' : ''} <button class="btn s" type="button" id="piCopy">Copier</button> <span class="small muted">À reporter sur le devis et la facture.</span></td></tr>
      <tr><td>Référence EPREL</td><td>${s.eprel ? `<a href="https://eprel.ec.europa.eu/screen/product/spaceheaters/${esc(s.eprel)}" target="_blank" rel="noopener">${esc(s.eprel)}</a>` : '—'}${e && e.energyClass55 ? ` · classe ${esc(String(e.energyClass55).replace(/P/g, '+'))} à 55 °C, ${esc(String(e.energyClass35 || '').replace(/P/g, '+'))} à 35 °C` : ''}</td></tr>
      <tr><td>Fluide, usages, assemblage</td><td>${esc([s.fluide, s.usages, s.config, s.pays].filter(Boolean).join(' · '))}</td></tr>
      ${e ? `<tr><td>Bruit</td><td>${e.noise ? 'intérieur ' + e.noise + ' dB(A)' : ''}${e.outdoorNoise ? ', extérieur ' + e.outdoorNoise + ' dB(A)' : ''}</td></tr>${e.waterHeatingEnergyEfficiency ? `<tr><td>Eau chaude sanitaire</td><td>efficacité ${e.waterHeatingEnergyEfficiency} %, profil ${esc(e.loadProfile || '')}, classe ${esc(String(e.waterHeatingEnergyClass || '').replace(/P/g, '+'))}</td></tr>` : ''}` : ''}</table>
      <div class="alert ${!etasF ? 'info' : etasF >= min ? 'ok' : 'bad'} small">ETAS ${temp === 'bt' ? '35' : '55'} °C (climat moyen) : <b>${etasF || '—'} %</b>, seuil de la fiche ${min} % : ${!etasF ? 'à vérifier' : etasF >= min ? 'conforme' : 'non conforme, la PAC ne peut pas être valorisée'}.</div>
      <h3>Performances par température et par climat (EPREL)</h3>
      ${e ? `<div style="overflow-x:auto"><table class="tbl small"><thead><tr><th>Climat</th><th class="r">ETAS 35 °C</th><th class="r">ETAS 55 °C</th><th class="r">Prated 35 °C</th><th class="r">Prated 55 °C</th><th class="r">T de conception</th></tr></thead><tbody>${clim('Moyen (référence CEE)', 'Average')}${clim('Froid', 'Cold')}${clim('Chaud', 'Warm')}</tbody></table></div>
        <p class="small">SCOP liste ADEME : ${s.scop35 ? s.scop35 + ' à 35 °C' : ''}${s.scop55 ? ', ' + s.scop55 + ' à 55 °C' : ''}.</p>
        <div class="alert ${pt ? 'info' : 'warn'} small">${tb === null ? 'Température de base du site non renseignée (onglet Site & travaux) : impossible d\'estimer la puissance à Tbase.' : pt ? `Puissance estimée à la température de base du site (${tb} °C), application ${temp === 'bt' ? '35' : '55'} °C : <b>${fnum(pt.p, 1)} kW</b>${pt.hors ? ' (Tbase hors de la plage −22 / +2 °C : valeur du climat le plus proche)' : ''}. Estimation par interpolation des puissances nominales déclarées aux températures de conception des trois climats ; la puissance réelle à Tbase (Pdh) figure dans la documentation technique du fabricant.` : 'Puissances par climat absentes de la fiche EPREL.'}</div>`
        : (s.eprel ? '<p class="small muted" id="piEprelWait">Lecture de la fiche EPREL…</p>' : '<p class="small muted">Pas de référence EPREL dans la liste ADEME pour ce modèle.</p>')}
      <div class="row"><button class="btn s" type="button" id="piClear">Changer de modèle</button></div>` : ''}
  </div>`;
}
async function piSearch() {
  const P = D.pacIndiv, box = $('#piRes'); if (!box) return;
  box.innerHTML = '<p class="small muted">Recherche dans la liste ADEME…</p>';
  try {
    const r = await lookup('pacagr', { q: P.q || '', pac: D.fiche === 'BAR-TH-172' ? 'eau' : 'air' });
    const temp = P.temp || 'mt';
    box.innerHTML = !r.rows.length ? '<p class="small muted">Aucun modèle agréé ne correspond.</p>' : `<p class="small muted">${fnum(r.total)} modèle(s) agréé(s)${r.total > r.rows.length ? ', 60 premiers affichés : précisez la recherche' : ''}.</p>
      <div style="overflow-x:auto;max-height:380px"><table class="tbl small"><thead><tr><th>Marque, modèle</th><th>Agrément</th><th class="r">Prated 35 / 55 °C</th><th class="r">ETAS 35 / 55 °C</th><th class="r">SCOP 35 / 55</th><th></th></tr></thead><tbody>
      ${r.rows.map((x, i) => { const et = n(temp === 'bt' ? x.etas35 : x.etas55), okE = !et || et >= PI_ETAS_MIN[temp]; return `<tr><td><b>${esc([x.marque, x.gamme].filter(Boolean).join(' '))}</b><div>${esc(x.modele || '')}</div><div class="muted">${esc(x.ref || '')}</div></td><td class="nw">${esc(x.agr || '')}${x.transitoire ? '<div><span class="pill w">transitoire</span></div>' : ''}</td><td class="r nw">${x.p35 ?? '—'} / ${x.p55 ?? '—'} kW</td><td class="r nw ${okE ? '' : 'bad'}">${x.etas35 ?? '—'} / ${x.etas55 ?? '—'} %</td><td class="r nw">${x.scop35 ?? '—'} / ${x.scop55 ?? '—'}</td><td class="r"><button class="btn s" type="button" data-pipick="${i}">Choisir</button></td></tr>`; }).join('')}</tbody></table></div>`;
    $$('[data-pipick]').forEach(b => b.onclick = () => { D.pacIndiv.sel = r.rows[+b.dataset.pipick]; delete D.pacIndiv.eprel; dirtyD(); tabDevis(); });
  } catch (e) { box.innerHTML = `<div class="alert bad small">${esc(e.message)}</div>`; }
}
async function piLoadEprel() {
  const P = D.pacIndiv; if (!P.sel || !P.sel.eprel || P.eprel || P._eprelLoading) return;
  P._eprelLoading = true;
  try { P.eprel = await lookup('eprel', { id: P.sel.eprel }); dirtyD(); }
  catch (e) { const w = $('#piEprelWait'); if (w) w.textContent = 'Fiche EPREL indisponible : ' + e.message; }
  delete P._eprelLoading;
  if (P.eprel && $('#piCard')) tabDevis();
}

if (typeof tabDevis === 'function') {
  const _tdPI = tabDevis;
  tabDevis = async function () {
    await _tdPI.apply(this, arguments);
    if (!D || !PI_FICHES.includes(D.fiche) || $('#piCard')) return;
    const anchor = $('#bnCard') || $('#mnCard'); if (!anchor) return;
    const cat = typeof categorieMenage === 'function' ? categorieMenage(menageRetenu(D), cpOf(D)) : '';
    anchor.insertAdjacentHTML('afterend', piCorrections(D, cat, D.kwhBase) + piCard(D));
    const P = D.pacIndiv;
    const q = $('#piQ'); q.onkeydown = e => { if (e.key === 'Enter') { P.q = q.value.trim(); piSearch(); } };
    $('#piGo').onclick = () => { P.q = q.value.trim(); dirtyD(); piSearch(); };
    $('#piTemp').onchange = e => { P.temp = e.target.value; dirtyD(); tabDevis(); };
    const cp = $('#piCopy'); if (cp) cp.onclick = async () => { try { await navigator.clipboard.writeText(P.sel.agr || ''); toast('Numéro d\'agrément copié'); } catch (_) { toast(P.sel.agr || ''); } };
    const cl = $('#piClear'); if (cl) cl.onclick = () => { delete P.sel; delete P.eprel; dirtyD(); tabDevis(); };
    if (!P.sel && P.q) piSearch();
    piLoadEprel();
  };
}
