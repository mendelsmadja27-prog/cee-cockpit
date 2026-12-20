/* ---------- Fiches produits du CRM, données PAC, variantes de chaufferie ----------
   Chaque produit du catalogue Pixel peut être complété dans le CRM (S.produits, clé = référence) : champs Pixel,
   puissances calorifiques par régime d'eau et température extérieure, Prated climat moyen, ETAS 35/55 °C.
   Sur une opération PAC (BAR-TH-179/180, BAT-TH-163/164), des variantes de chaufferie calculent R
   avec la Prated ou avec la puissance à Tbase au régime d'eau du site. */

const REGIMES = [35, 45, 55, 65];
const TEXTS = [-20, -15, -10, -7, -5, -2, 2, 7];
const PAC_TYPES = [['air_eau', 'Air/eau'], ['eau_eau', 'Eau/eau'], ['glyc_eau', 'Eau glycolée/eau'], ['air_air', 'Air/air']];
const CONFIGS = [['total', 'Dépose totale, 100 % PAC'], ['hyb_cons', 'Hybridation PAC + chaudière(s) conservée(s)'], ['hyb_neuve', 'Dépose totale, hybridation PAC + chaudière neuve'], ['ee_ae', 'Dépose totale, PAC eau/eau + PAC air/eau en captage'], ['mix', 'Dépose totale, PAC air/eau + PAC eau/eau (50/50)']];
const pf = v => { const x = parseFloat(String(v ?? '').replace(/\s/g, '').replace(',', '.').replace(/[^\d.\-]/g, '')); return isFinite(x) ? x : 0; };
const kw = x => x ? fnum(x, x < 100 ? 1 : 0) + ' kW' : '–';

/* ---------- Produits : catalogue Pixel + compléments CRM ---------- */
function prodOv() { S.produits = S.produits || {}; return S.produits; }
let _apC = null;
function allProduits() {
  const b0 = (window.CAT && CAT.produits) || [], o0 = prodOv(), now = Date.now();
  if (_apC && _apC.b === b0 && _apC.n === b0.length && _apC.o === o0 && _apC.k === Object.keys(o0).length && _apC.s === (window.__prodStamp || 0) && now - _apC.t < 1500) return _apC.v;
  const v = allProduits0(); _apC = { b: b0, n: b0.length, o: o0, k: Object.keys(o0).length, s: window.__prodStamp || 0, t: now, v, m: new Map(v.map(p => [p.ref, p])) }; return v;
}
function allProduits0() {
  const base = (window.CAT && CAT.produits) || [], ov = prodOv(), seen = new Set();
  const out = base.map(p => { seen.add(p.ref); return ov[p.ref] ? Object.assign({}, p, ov[p.ref]) : p; });
  Object.values(ov).forEach(p => { if (p.ref && !seen.has(p.ref)) out.push(p); });
  return out.filter(p => !p.supprime);
}
const prodByRef = ref => { allProduits(); return _apC.m.get(ref); };
const isEauSource = p => /eau_eau|glyc_eau/.test((p.pac || {}).type || '');
const isChaudiere = p => !!p.chaud || /chaudi/i.test(p.ref + ' ' + p.des);
const isPacProd = p => !!(p.pac && p.pac.type) || (/pompe à chaleur|\bpac\b|aquarea|heat pump/i.test(p.ref + ' ' + p.des) && !isChaudiere(p));

// puissance calorifique à Tbase pour un régime d'eau, interpolée dans la grille (sans extrapolation)
function pAt(pac, regime, tbase) {
  const g = (pac || {}).grid || {}, reg = pf(regime) || 55, tb = pf(tbase);
  const rows = Object.keys(g).map(k => pf(k.slice(1))).filter(r => Object.values(g['r' + r] || {}).some(v => pf(v))).sort((a, b) => a - b);
  if (!rows.length) return { p: 0, approx: false };
  let approx = false;
  const rowVal = r => {
    const o = g['r' + r] || {};
    if (isEauSource({ pac })) { const v = pf(o.src) || pf(Object.values(o).find(pf)); return v; }
    const pts = TEXTS.filter(t => pf(o['t' + t])).map(t => [t, pf(o['t' + t])]);
    if (!pts.length) return 0;
    if (tb <= pts[0][0]) { if (tb < pts[0][0]) approx = true; return pts[0][1]; }
    if (tb >= pts[pts.length - 1][0]) { if (tb > pts[pts.length - 1][0]) approx = true; return pts[pts.length - 1][1]; }
    for (let i = 1; i < pts.length; i++) if (tb <= pts[i][0]) { const [t0, p0] = pts[i - 1], [t1, p1] = pts[i]; return p0 + (p1 - p0) * (tb - t0) / (t1 - t0); }
    return 0;
  };
  if (rows.includes(reg)) return { p: rowVal(reg), approx };
  const lo = rows.filter(r => r < reg).pop(), hi = rows.find(r => r > reg);
  if (lo === undefined || hi === undefined) { approx = true; return { p: rowVal(lo === undefined ? hi : lo), approx }; }
  const a = rowVal(lo), b = rowVal(hi);
  return { p: a + (b - a) * (reg - lo) / (hi - lo), approx };
}
const pratedOf = (pac, regime) => { pac = pac || {}; return pf(regime) <= 35 ? (pf(pac.prated35) || pf(pac.prated55)) : (pf(pac.prated55) || pf(pac.prated35)); };
const etasOf = (p, temp) => { const c = p.pac || {}; return (temp === 'bt' ? pf(c.etas35) : pf(c.etas55)) || pf(c.etas55) || pf(c.etas35) || pf(p.etas); };
function chaudP(p, ligne) { if (ligne && pf(ligne.p)) return pf(ligne.p); const c = (p && p.chaud) || {}; if (pf(c.p8060)) return pf(c.p8060); const m = /(\d+[.,]?\d*)\s*kw/i.exec(p ? p.ref + ' ' + p.des : ''); return m ? pf(m[1]) : 0; }

/* ---------- Variantes de chaufferie ---------- */
function siteOf(d) { const p = d.pac = d.pac || {}; p.site = p.site || { tbase: '', regime: 55, besoin: '', chaudieres: [] }; p.site.chaudieres = p.site.chaudieres || []; return p.site; }
function newVariante(d, config) { return { id: rid(6), nom: 'Variante ' + (((d.pac || {}).variantes || []).length + 1), config: config || 'hyb_cons', pacs: [], captage: [], neuves: [], conservees: siteOf(d).chaudieres.map((_, i) => i) }; }
function varCalc(d, v) {
  const P = d.pac || {}, site = siteOf(d), meth = P.methode || 'prated', reg = site.regime, tb = site.tbase, out = { alerts: [], pacs: [] };
  let pPac = 0, pTb = 0, etas = 0, approx = false;
  (v.pacs || []).forEach(l => {
    const pr = prodByRef(l.ref), nb = pf(l.nb) || 1;
    if (!pr) { out.alerts.push(['warn', `Produit ${l.ref || 'non choisi'} absent du catalogue.`]); return; }
    const c = pr.pac || {}, pt = pAt(c, reg, tb), prt = pratedOf(c, reg);
    const unit = meth === 'tbase' ? pt.p : prt;
    if (!unit) out.alerts.push(['warn', `${pr.ref} : ${meth === 'tbase' ? 'puissances par régime d\'eau' : 'Prated'} à renseigner dans sa fiche produit.`]);
    if (pt.approx) approx = true;
    pPac += unit * nb; pTb += pt.p * nb;
    const e = etasOf(pr, P.temp); if (e) etas = etas ? Math.min(etas, e) : e;
    out.pacs.push({ ref: pr.ref, nb, unit, pt: pt.p });
  });
  let pApp = 0;
  if (v.config === 'hyb_cons') (v.conservees || []).forEach(i => { pApp += pf((site.chaudieres[i] || {}).p); });
  if (v.config === 'hyb_neuve') (v.neuves || []).forEach(l => { pApp += chaudP(prodByRef(l.ref), l) * (pf(l.nb) || 1); });
  out.pPac = pPac; out.pTb = pTb; out.pApp = pApp; out.pCh = pPac + pApp; out.etas = etas;
  out.ratio = out.pCh ? pPac / out.pCh : 0; out.R = out.ratio && out.ratio < 0.4 ? Math.round(out.ratio * 1000) / 1000 : 1;
  out.couv = pf(site.besoin) ? pTb / pf(site.besoin) : 0; out.couvTot = pf(site.besoin) ? (pTb + pApp) / pf(site.besoin) : 0;
  if (approx) out.alerts.push(['info', 'Tbase ou régime en dehors de la grille du fabricant : valeur la plus proche retenue.']);
  if (meth === 'tbase' && !pf(tb) && tb !== 0 && String(tb) !== '0') out.alerts.push(['warn', 'Renseignez la température extérieure de base du site.']);
  if ((v.config === 'total' || v.config === 'ee_ae' || v.config === 'mix') && pf(site.besoin) && out.couv < 1) out.alerts.push(['warn', `Les PAC couvrent ${fnum(out.couv * 100)} % du besoin à Tbase : insuffisant pour une dépose totale.`]);
  if (v.config === 'ee_ae') {
    if (!/180|164/.test(d.fiche)) out.alerts.push(['bad', 'Configuration eau/eau + captage air/eau : fiche BAR-TH-180 ou BAT-TH-164.']);
    if (!(v.captage || []).length) out.alerts.push(['warn', 'Ajoutez la ou les PAC air/eau qui assurent le captage.']);
  }
  if (v.config === 'mix') out.alerts.push(['info', 'Mixte air/eau + eau/eau : vérifiez avec le délégataire la fiche applicable (une opération par type de PAC ou une seule).']);
  if (v.config === 'hyb_cons' && !site.chaudieres.length) out.alerts.push(['warn', 'Déclarez les chaudières existantes dans les données du site.']);
  const pac = Object.assign({}, P, { pPac: out.pPac, pChauff: out.pCh, etas: out.etas || P.etas });
  const r = pacCalc(Object.assign({}, d, { pac }));
  out.kwh = r.kwh; out.calc = r;
  { const F = comp(Object.assign({}, d, { kwhManuel: String(r.kwh || '') })).fin; out.prime = F.primeTTC; out.valo = F.valo; out.plancher = F.plancher; out.pct = F.plancherPct; }
  return out;
}
function applyActive(d) {
  const P = d.pac || {}, v = (P.variantes || []).find(x => x.id === P.active); if (!v) return false;
  const r = varCalc(d, v); P.pPac = String(Math.round(r.pPac * 10) / 10); P.pChauff = String(Math.round(r.pCh * 10) / 10); if (r.etas) P.etas = String(r.etas); return true;
}
function suggestions(d, v) {
  const P = d.pac || {}, site = siteOf(d), meth = P.methode || 'prated', eau = v.config === 'ee_ae' || /180|164/.test(d.fiche);
  let app = v.config === 'hyb_cons' ? (v.conservees || []).reduce((s, i) => s + pf((site.chaudieres[i] || {}).p), 0) : v.config === 'hyb_neuve' ? (v.neuves || []).reduce((s, l) => s + chaudP(prodByRef(l.ref), l) * (pf(l.nb) || 1), 0) : 0;
  const besoin = pf(site.besoin);
  // chaudière neuve pas encore choisie : appoint visé à 60 % du besoin, la PAC dimensionnée pour R = 1
  if (v.config === 'hyb_neuve' && !app && besoin) app = besoin * 0.6;
  return allProduits().filter(p => p.pac && p.pac.type && (eau ? isEauSource(p) : p.pac.type === 'air_eau')).map(p => {
    const unit = meth === 'tbase' ? pAt(p.pac, site.regime, site.tbase).p : pratedOf(p.pac, site.regime), pt = pAt(p.pac, site.regime, site.tbase).p;
    if (!unit) return null;
    let N = 1;
    if (v.config === 'total' || v.config === 'ee_ae') N = besoin && pt ? Math.ceil(besoin / pt) : 1;
    else N = Math.max(1, Math.ceil((2 / 3) * app / unit));
    const etas = etasOf(p, P.temp), min = P.temp === 'bt' ? 126 : 111;
    if (etas && etas < min) return null;
    return { p, N, unit, pt, tot: unit * N, etas, exces: (v.config === 'total' || v.config === 'ee_ae') && besoin ? pt * N - besoin : unit * N - (2 / 3) * app };
  }).filter(Boolean).sort((a, b) => a.N - b.N || a.exces - b.exces).slice(0, 8);
}

// trois variantes proposées : hybridation (chaudières conservées ou PAC + chaudière neuve) et dépose totale 100 % PAC
// besoin de chauffage à Tbase estimé quand il n'est pas encore connu (pré-étude) : à remplacer par la note de dimensionnement
function besoinEstime(d) {
  const site = siteOf(d), P = d.pac || {}, sumCh = site.chaudieres.reduce((a, c) => a + pf(c.p), 0);
  if (sumCh) return { kw: Math.round(sumCh / 1.2), src: `puissance des chaudières existantes (${fnum(sumCh)} kW) ÷ 1,2, surdimensionnement courant d'une chaufferie` };
  if (String(d.fiche || '').startsWith('BAR') && pf(P.nbApp)) return { kw: Math.round(pf(P.nbApp) * 4.5), src: `${fnum(pf(P.nbApp))} appartements × 4,5 kW (65 m² × 70 W/m² en moyenne)` };
  if (pf(P.surface)) return { kw: Math.round(pf(P.surface) * 0.07), src: `${fnum(pf(P.surface))} m² × 70 W/m²` };
  return null;
}
function propose3(d) {
  const site = siteOf(d), besoin = pf(site.besoin); if (!besoin) return [];
  const out = [], mk = (config, nom) => Object.assign(newVariante(d, config), { nom });
  const pick = (v, i = 0) => { const s = suggestions(d, v)[i]; if (s) v.pacs = [{ ref: s.p.ref, nb: String(s.N) }]; return !!s; };
  const eau = /180|164/.test(d.fiche || '');
  // 1. hybridation avec les chaudières existantes (si déclarées), sinon PAC eau/eau + captage
  if (site.chaudieres.length) { const v = mk('hyb_cons', 'Variante A, hybridation avec chaudières conservées'); if (pick(v)) out.push(v); }
  // 2. dépose totale, PAC + chaudière neuve en appoint
  { const v = mk('hyb_neuve', 'Variante B, PAC + chaudière neuve'); const ch = allProduits().filter(p => isChaudiere(p) && chaudP(p)).sort((a, b) => chaudP(a) - chaudP(b));
    const c = ch.find(p => chaudP(p) >= besoin * 0.6) || ch[ch.length - 1]; if (c) v.neuves = [{ ref: c.ref, nb: '1' }];
    if (pick(v)) out.push(v); }
  // 3. dépose totale 100 % PAC
  { const v = mk(eau ? 'ee_ae' : 'total', eau ? 'Variante C, 100 % PAC eau/eau' : 'Variante C, dépose totale 100 % PAC'); if (pick(v)) out.push(v); }
  // 4. PAC air/eau + PAC eau/eau à 50/50
  { const v = mk('mix', 'Variante D, PAC air/eau + PAC eau/eau (50/50)'), half = besoin / 2, reg = site.regime, tb = site.tbase, min = (d.pac || {}).temp === 'bt' ? 126 : 111;
    const best = f => allProduits().filter(p => p.pac && p.pac.type && f(p) && !(etasOf(p, (d.pac || {}).temp) < min)).map(p => { const pt = pAt(p.pac, reg, tb).p; return pt ? { p, N: Math.ceil(half / pt), ex: Math.ceil(half / pt) * pt - half } : null; }).filter(Boolean).sort((a, b) => a.N - b.N || a.ex - b.ex)[0];
    const a = best(p => p.pac.type === 'air_eau'), e = best(isEauSource);
    if (a) { v.pacs = [{ ref: a.p.ref, nb: String(a.N) }, { ref: e ? e.p.ref : '', nb: String(e ? e.N : 1) }]; out.push(v); } }
  // moins de 3 : variante 100 % PAC avec un autre modèle
  for (let i = 1; out.length < 3 && i < 4; i++) { const v = mk('total', `Variante ${'ABCD'[out.length]}, 100 % PAC (autre modèle)`); if (pick(v, i)) out.push(v); }
  return out.slice(0, 4);
}

/* ---------- Carte PAC de l'onglet devis (remplace celle de fiches.js) ---------- */
const _pacCard_base = pacCard;
pacCard = function () {
  const P = D.pac = D.pac || { usage: 'ch_ecs', temp: 'mt', energie: 'gaz', cdp: true, secteurBat: 'bureaux' };
  const site = siteOf(D), V = P.variantes = P.variantes || [], act = V.find(v => v.id === P.active);
  const prods = allProduits(), pacs = prods.filter(isPacProd), chauds = prods.filter(isChaudiere);
  const dl = dlCache('pvPacs', () => pacs.slice(0, 2000).map(x => `<option value="${esc(x.ref)}">${esc([x.mq, x.pac && x.pac.prated55 ? 'Prated ' + x.pac.prated55 + ' kW' : '', x.etas].filter(Boolean).join(', '))}</option>`).join('')) + dlCache('pvChauds', () => chauds.slice(0, 1500).map(x => `<option value="${esc(x.ref)}">${esc([x.mq, chaudP(x) ? chaudP(x) + ' kW' : ''].filter(Boolean).join(', '))}</option>`).join(''));
  const siteH = `<h3>Données du site</h3><div class="grid g3">
    <label class="f">Température extérieure de base (°C)${inp('psTb', site.tbase, 'ex. -7')}${site.tbaseAuto ? '<span class="small muted">Reprise de la fiche du site.</span>' : ''}</label>
    <label class="f">Régime d'eau de départ (°C)${inp('psReg', site.regime, '35, 45, 55, 65')}</label>
    <label class="f">Besoin de chauffage à Tbase (kW)${inp('psBes', site.besoin, 'déperditions, ou estimé automatiquement')}${site.besoinSrc ? `<span class="small" style="color:var(--color-warn,#8a5a00)">Estimation : ${esc(site.besoinSrc)}. À remplacer par les déperditions de la note de dimensionnement.</span>` : ''}</label>
    <label class="f">Puissance des PAC retenue pour R${sel('psMeth', [['prated', 'Prated climat moyen'], ['tbase', 'Puissance à Tbase au régime d\'eau']], P.methode || 'prated')}</label></div>
    <table class="tbl"><thead><tr><th>Chaudière existante</th><th>Référence</th><th class="r">Puissance utile (kW)</th><th>Énergie</th><th>Année</th><th></th></tr></thead><tbody>
    ${site.chaudieres.map((c, i) => `<tr><td><input data-pc="${i}.marque" value="${esc(c.marque || '')}" aria-label="Marque"></td><td><input data-pc="${i}.ref" value="${esc(c.ref || '')}" aria-label="Référence"></td><td><input data-pc="${i}.p" inputmode="decimal" value="${esc(c.p || '')}" aria-label="Puissance"></td><td>${sel('pce' + i, [['gaz', 'Gaz'], ['fioul', 'Fioul'], ['charbon', 'Charbon'], ['autre', 'Autre']], c.energie || 'gaz').replace('<select', `<select data-pc="${i}.energie"`)}</td><td><input data-pc="${i}.annee" inputmode="numeric" value="${esc(c.annee || '')}" aria-label="Année"></td><td><button class="btn s d" type="button" data-pcx="${i}">Retirer</button></td></tr>`).join('')}
    </tbody></table><button class="btn s" type="button" id="pcAdd">Ajouter une chaudière existante</button>`;
  const vH = v => {
    const r = varCalc(D, v), on = v.id === P.active;
    const lignes = (k, list, lab, ph) => `<div class="small" style="margin-top:6px"><b>${lab}</b></div>${(v[k] || []).map((l, i) => `<div class="row" style="gap:8px;margin:4px 0"><input data-vl="${v.id}.${k}.${i}.ref" list="${ph}" value="${esc(l.ref || '')}" placeholder="Référence du catalogue" style="flex:2" autocomplete="off"><input data-vl="${v.id}.${k}.${i}.nb" inputmode="numeric" value="${esc(l.nb || 1)}" aria-label="Nombre" style="width:70px">${k === 'neuves' ? `<input data-vl="${v.id}.${k}.${i}.p" inputmode="decimal" value="${esc(l.p || '')}" placeholder="kW si absent" style="width:110px">` : ''}<button class="btn s d" type="button" data-vlx="${v.id}.${k}.${i}">Retirer</button></div>`).join('')}<button class="btn s" type="button" data-vla="${v.id}.${k}">Ajouter</button>`;
    return `<div class="card" style="margin:10px 0;${on ? 'outline:2px solid var(--color-brand)' : ''}"><div class="row" style="gap:10px"><input data-vn="${v.id}" value="${esc(v.nom)}" aria-label="Nom de la variante" style="flex:1;font-weight:700">${sel('vc' + v.id, CONFIGS, v.config).replace('<select', `<select data-vc="${v.id}"`)}${on ? '<span class="pill g">retenue pour le devis</span>' : `<button class="btn s p" type="button" data-vact="${v.id}">Retenir pour le devis</button>`}<button class="btn s d" type="button" data-vdel="${v.id}">Supprimer</button></div>
      ${lignes('pacs', 'pacs', v.config === 'ee_ae' ? 'PAC eau/eau (comptées dans le calcul)' : 'PAC', 'pvPacs')}
      ${v.config === 'ee_ae' ? lignes('captage', 'captage', 'PAC air/eau de captage (non comptées dans la puissance)', 'pvPacs') : ''}
      ${v.config === 'hyb_neuve' ? lignes('neuves', 'neuves', 'Chaudière(s) neuve(s)', 'pvChauds') : ''}
      ${v.config === 'hyb_cons' ? `<div class="small" style="margin-top:6px"><b>Chaudières conservées</b></div>${site.chaudieres.length ? site.chaudieres.map((c, i) => `<label class="small" style="margin-right:14px"><input type="checkbox" data-vk="${v.id}.${i}" ${(v.conservees || []).includes(i) ? 'checked' : ''}> ${esc([c.marque, c.ref].filter(Boolean).join(' ') || 'Chaudière ' + (i + 1))} (${kw(pf(c.p))})</label>`).join('') : '<span class="small muted">aucune chaudière déclarée</span>'}` : ''}
      <table class="tbl" style="margin-top:8px"><tbody>
        <tr><td>Puissance PAC retenue (${(P.methode || 'prated') === 'tbase' ? `à ${esc(site.tbase || '?')} °C, eau à ${esc(site.regime || '?')} °C` : 'Prated'})</td><td class="r num">${kw(r.pPac)}</td><td>Appoint (chaudières)</td><td class="r num">${kw(r.pApp)}</td></tr>
        <tr><td>Puissance de la chaufferie</td><td class="r num">${kw(r.pCh)}</td><td>Part PAC, R</td><td class="r num">${r.pCh ? fnum(r.ratio * 100) + ' %' : '–'}, R ${fnum(r.R, r.R < 1 ? 3 : 0)}</td></tr>
        <tr><td>PAC à Tbase / besoin</td><td class="r num">${kw(r.pTb)}${pf(site.besoin) ? ` (${fnum(r.couv * 100)} %)` : ''}</td><td>ETAS retenue</td><td class="r num">${r.etas ? fnum(r.etas) + ' %' : '–'}</td></tr>
        <tr><td><b>kWh cumac</b></td><td class="r num"><b>${fnum(r.kwh)}</b></td><td><b>Valorisation CEE totale</b></td><td class="r num"><b>${euro(r.valo)}</b></td></tr><tr><td></td><td></td><td>Prime minimum au devis (${fnum(r.pct)} %, ${esc(D.delegataire || 'délégataire à choisir')})</td><td class="r num">${euro(r.plancher)}</td></tr></tbody></table>
      ${r.alerts.concat(r.pacs.length ? r.calc.alerts : []).map(([l, t]) => `<div class="alert ${l === 'bad' ? 'bad' : l === 'info' ? 'info' : 'warn'} small">${esc(t)}</div>`).join('')}
      <details data-vsug="${v.id}"><summary class="small">Matériel adapté du catalogue</summary><div class="small" data-vsugb="${v.id}"></div></details></div>`;
  };
  const cmp = V.length ? (() => {
    const rows = V.map(v => ({ v, r: varCalc(D, v) })), bestK = Math.max(...rows.map(x => x.r.kwh || 0));
    const pct = x => x ? fnum(Math.round(x * 100)) + ' %' : '–';
    const mat = v => [...(v.pacs || []).map(l => { const p = prodByRef(l.ref); return `${esc(l.nb || 1)} × ${esc([p && p.mq, l.ref].filter(Boolean).join(' '))}`; }),
      ...(v.config === 'hyb_cons' ? (v.conservees || []).map(i => { const c = site.chaudieres[i] || {}; return `Chaudière conservée ${esc([c.marque, c.ref].filter(Boolean).join(' ') || '#' + (i + 1))}, ${kw(pf(c.p))}`; }) : []),
      ...(v.config === 'hyb_neuve' ? (v.neuves || []).map(l => { const p = prodByRef(l.ref); return l.ref ? `Chaudière neuve ${esc(l.nb || 1)} × ${esc(l.ref)}, ${kw(chaudP(p, l))}` : 'Chaudière neuve à choisir'; }) : []),
      ...(v.config === 'ee_ae' ? (v.captage || []).map(l => `Captage ${esc(l.nb || 1)} × ${esc(l.ref)}`) : [])];
    return `<div class="vcmp">${rows.map(({ v, r }) => `<article class="vc ${v.id === P.active ? 'on' : ''} ${r.kwh && r.kwh === bestK ? 'best' : ''}">
      <header><b>${esc(v.nom)}</b>${v.id === P.active ? '<span class="pill g">retenue</span>' : `<button class="btn s" type="button" data-vpick="${v.id}">Retenir</button>`}</header>
      <p class="small muted">${esc((CONFIGS.find(c => c[0] === v.config) || [])[1] || '')}</p>
      <ul class="small">${mat(v).map(x => `<li>${x}</li>`).join('') || '<li class="muted">Matériel à choisir</li>'}</ul>
      <dl><dt>Puissance PAC</dt><dd>${kw(r.pPac)}</dd><dt>Appoint chaudière</dt><dd>${kw(r.pApp)}</dd><dt>Puissance totale chaufferie</dt><dd><b>${kw(r.pCh)}</b></dd>
      <dt>Part PAC, R</dt><dd>${pct(r.ratio)}, R ${fnum(r.R, r.R < 1 ? 3 : 0)}</dd><dt>Couverture PAC à Tbase</dt><dd>${pct(r.couv)}</dd><dt>Couverture totale à Tbase</dt><dd>${pct(r.couvTot)}</dd><dt>ETAS retenue</dt><dd>${r.etas ? fnum(r.etas) + ' %' : '–'}</dd>
      <dt>kWh cumac</dt><dd><b>${fnum(r.kwh)}</b></dd><dt>Valorisation CEE totale</dt><dd><b>${euro(r.valo)}</b></dd><dt>Prime minimum au devis (${fnum(r.pct)} %)</dt><dd>${euro(r.plancher)}</dd></dl>
      ${r.alerts.filter(a => a[0] !== 'info').map(a => `<button type="button" class="vgo ${a[0]}" data-vgo="${v.id}" title="Aller au détail de la variante">${esc(a[1])}</button>`).join('')}</article>`).join('')}</div>
    <style>.vcmp{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;margin:10px 0 16px}.vc{border:1px solid var(--color-rule);border-radius:10px;padding:12px;background:var(--color-surface)}.vc.on{outline:2px solid var(--color-brand)}.vc.best{border-top:4px solid var(--color-green-dk)}.vc header{display:flex;justify-content:space-between;align-items:center;gap:8px}.vc ul{margin:6px 0 8px;padding-left:16px}.vc dl{display:grid;grid-template-columns:1fr auto;gap:3px 10px;margin:0;font-size:13.5px}.vc dt{color:var(--color-muted)}.vc dd{margin:0;text-align:right;font-variant-numeric:tabular-nums}.vgo{display:block;width:100%;text-align:left;margin-top:8px;padding:6px 8px;border-radius:6px;border:1px solid var(--color-warn-mark);background:var(--color-warn-soft);color:var(--color-warn);font:inherit;font-size:13px;cursor:pointer}.vgo.bad{border-color:var(--color-bad);background:var(--color-bad-soft);color:var(--color-bad)}.vgo:hover{text-decoration:underline}</style>`;
  })() : '';
  const base = _pacCard_base();
  const inject = `<div id="pvBox">${dl}${siteH}<h3>Variantes de chaufferie</h3><p class="small muted">La variante retenue remplit les puissances, l'ETAS et R du calcul ci-dessous. Sans variante retenue, les champs se saisissent à la main.</p>${cmp}${V.map(vH).join('')}<div class="row" style="gap:8px"><button class="btn p s" type="button" id="pv3">Proposer les variantes</button>${CONFIGS.map(([k, l]) => `<button class="btn s" type="button" data-vnew="${k}">${esc(l)}</button>`).join('')}</div><h3>Calcul de l'opération${act ? ` (${esc(act.nom)})` : ''}</h3></div>`;
  return base.replace('<div class="grid g3">', inject + '<div class="grid g3">');
};

const _tabDevis_pac = tabDevis;
tabDevis = async function () {
  if (D && PAC_FICHES.includes(D.fiche) && D.pac && applyActive(D)) { const b = D.kwhManuel; syncKwh(D); if (b !== D.kwhManuel) { refreshCeeLine(); dirtyD(); } }
  if (D && PAC_FICHES.includes(D.fiche) && !window.CAT) await loadCat();
  if (D && PAC_FICHES.includes(D.fiche)) { const st = siteOf(D), tb = (D.travaux || {}).tbase; if ((st.tbase === '' || st.tbase === undefined) && tb !== undefined && tb !== '') { st.tbase = String(tb); st.tbaseAuto = true; } }
  await _tabDevis_pac();
  if (!$('#pvBox')) return;
  const P = D.pac, site = siteOf(D), V = P.variantes, vOf = id => V.find(v => v.id === id);
  const redo = () => { applyActive(D); syncKwh(D); refreshCeeLine(); dirtyD(); tabDevis(); };
  if (P.active) { ['pacP', 'pacPch', 'pacEtas'].forEach(id => { const el = $('#' + id); if (el) { el.readOnly = true; el.title = 'Calculé par la variante retenue'; } }); }
  const on = (id, fn) => { const el = $('#' + id); if (el) el.onchange = () => { fn(el.value); redo(); }; };
  on('psTb', v => { site.tbase = v; delete site.tbaseAuto; }); on('psReg', v => site.regime = v); on('psBes', v => { site.besoin = v; delete site.besoinSrc; }); on('psMeth', v => P.methode = v);
  $$('[data-pc]').forEach(el => el.onchange = () => { const [i, k] = el.dataset.pc.split('.'); site.chaudieres[+i][k] = el.value; redo(); });
  $$('[data-pcx]').forEach(b => b.onclick = () => { const i = +b.dataset.pcx; site.chaudieres.splice(i, 1); V.forEach(v => { v.conservees = (v.conservees || []).filter(x => x !== i).map(x => x > i ? x - 1 : x); }); redo(); });
  const pa = $('#pcAdd'); if (pa) pa.onclick = () => { site.chaudieres.push({ marque: '', ref: '', p: '', energie: 'gaz', annee: '' }); V.forEach(v => { if (v.config === 'hyb_cons') v.conservees = (v.conservees || []).concat(site.chaudieres.length - 1); }); redo(); };
  $$('[data-vgo]').forEach(b => b.onclick = () => {
    const card = ($(`[data-vn="${b.dataset.vgo}"]`) || {}).closest && $(`[data-vn="${b.dataset.vgo}"]`).closest('.card'); if (!card) return;
    const msg = b.textContent, al = [...card.querySelectorAll('.alert')].find(a => a.textContent.trim() === msg.trim());
    const empty = [...card.querySelectorAll('input,select')].find(el => !el.value && el.offsetParent);
    const target = /chaudi[eè]res? existantes|temp[ée]rature ext[ée]rieure|besoin/i.test(msg) ? null : (empty || al || card);
    if (target) { target.scrollIntoView({ block: 'center', behavior: 'smooth' }); if (target.focus && target.matches('input,select')) target.focus({ preventScroll: true }); const box = target.closest('label') || target; box.classList.add('flash-field'); setTimeout(() => box.classList.remove('flash-field'), 2500); }
    else if (al) al.click(); else card.scrollIntoView({ block: 'start', behavior: 'smooth' });
  });
  $$('[data-vpick]').forEach(b => b.onclick = () => { P.active = b.dataset.vpick; redo(); });
  const p3 = $('#pv3'); if (p3) p3.onclick = () => {
    if (!pf(site.besoin)) { const e = besoinEstime(D); if (!e) return toast('Indiquez le nombre d\'appartements, la surface chauffée ou les chaudières existantes pour estimer le besoin'); site.besoin = String(e.kw); site.besoinSrc = e.src; }
    if (!pf(site.regime)) site.regime = 55;
    const r = propose3(D); if (!r.length) return toast('Aucune variante possible avec ces données'); if (V.length && !confirm(`Ajouter ${r.length} variantes proposées aux ${V.length} existantes ?`)) return; r.forEach(v => V.push(v)); if (!P.active) P.active = r[0].id; toast(r.length + ' variantes proposées : vérifiez le matériel avant de retenir'); redo(); };
  $$('[data-vnew]').forEach(b => b.onclick = () => { const v = newVariante(D, b.dataset.vnew); V.push(v); if (!P.active) P.active = v.id; redo(); });
  $$('[data-vn]').forEach(el => el.onchange = () => { vOf(el.dataset.vn).nom = el.value; dirtyD(); });
  $$('[data-vc]').forEach(el => el.onchange = () => { vOf(el.dataset.vc).config = el.value; redo(); });
  $$('[data-vact]').forEach(b => b.onclick = () => { P.active = b.dataset.vact; redo(); });
  $$('[data-vdel]').forEach(b => b.onclick = () => { if (!confirm('Supprimer cette variante ?')) return; P.variantes = V.filter(v => v.id !== b.dataset.vdel); if (P.active === b.dataset.vdel) P.active = (P.variantes[0] || {}).id || ''; redo(); });
  $$('[data-vk]').forEach(el => el.onchange = () => { const [id, i] = el.dataset.vk.split('.'); const v = vOf(id); v.conservees = (v.conservees || []).filter(x => x !== +i); if (el.checked) v.conservees.push(+i); redo(); });
  $$('[data-vl]').forEach(el => el.onchange = () => { const [id, k, i, f] = el.dataset.vl.split('.'); vOf(id)[k][+i][f] = el.value; redo(); });
  $$('[data-vlx]').forEach(b => b.onclick = () => { const [id, k, i] = b.dataset.vlx.split('.'); vOf(id)[k].splice(+i, 1); redo(); });
  $$('[data-vla]').forEach(b => b.onclick = () => { const [id, k] = b.dataset.vla.split('.'); const v = vOf(id); v[k] = v[k] || []; v[k].push({ ref: '', nb: 1 }); redo(); });
  $$('[data-vsug]').forEach(det => det.ontoggle = () => {
    if (!det.open) return; const v = vOf(det.dataset.vsug), box = det.querySelector('[data-vsugb]'), L = suggestions(D, v);
    box.innerHTML = L.length ? `<table class="tbl"><thead><tr><th>PAC</th><th class="r">Nombre</th><th class="r">Puissance retenue</th><th class="r">À Tbase</th><th class="r">ETAS</th><th></th></tr></thead><tbody>${L.map((s, i) => `<tr><td><b>${esc(s.p.ref)}</b> <span class="muted">${esc(s.p.mq || '')}</span></td><td class="r num">${s.N}</td><td class="r num">${kw(s.tot)}</td><td class="r num">${kw(s.pt * s.N)}</td><td class="r num">${s.etas ? fnum(s.etas) + ' %' : '–'}</td><td><button class="btn s" type="button" data-vuse="${i}">Utiliser</button></td></tr>`).join('')}</tbody></table>`
      : '<p>Aucune PAC du catalogue n\'a encore ses puissances et sa Prated renseignées pour ce type. Complétez les fiches produits dans Catalogue.</p>';
    box.querySelectorAll('[data-vuse]').forEach(b => b.onclick = () => { const s = L[+b.dataset.vuse]; v.pacs = [{ ref: s.p.ref, nb: s.N }]; redo(); });
  });
};

/* ---------- Fiche produit (Catalogue) ---------- */
function pv(o, path) { return getP(o, path) ?? ''; }
function renderProduit(ref) {
  const isNew = !ref, base = isNew ? {} : (((window.CAT && CAT.produits) || []).find(p => p.ref === ref) || {});
  const P = isNew ? { ref: '', c: 'Chauffage', des: '', mq: '', nouveau: true } : Object.assign({}, base, prodOv()[ref] || {});
  if (!isNew && !P.ref) { $('#app').innerHTML = '<div class="card"><p>Produit introuvable.</p><a class="btn s" href="#/catalogue">Retour au catalogue</a></div>'; return; }
  const ed = JSON.parse(JSON.stringify(P));
  const t = (path, label, o = {}) => `<label class="f${o.w ? ' w' : ''}">${label}${o.opts ? `<select data-pf="${path}">${o.opts.map(x => Array.isArray(x) ? x : [x, x]).map(([k, l]) => `<option value="${esc(k)}" ${String(pv(ed, path)) === String(k) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>` : o.area ? `<textarea data-pf="${path}" rows="5">${esc(pv(ed, path))}</textarea>` : `<input data-pf="${path}" value="${esc(pv(ed, path))}" ${o.num ? 'inputmode="decimal"' : ''} ${o.ph ? `placeholder="${esc(o.ph)}"` : ''}>`}</label>`;
  const doc = (k, l) => { const u = pv(ed, 'docs.' + k); return `<label class="f">${l}<input type="file" data-pdoc="${k}" accept=".pdf,image/*">${u ? `<a class="small" href="${esc(u)}" target="_blank" rel="noopener">Voir le fichier</a>` : ''}</label>`; };
  const air = !/eau_eau|glyc_eau/.test(pv(ed, 'pac.type'));
  const grid = `<div style="overflow-x:auto"><table class="tbl"><thead><tr><th>Eau à</th>${air ? TEXTS.map(x => `<th class="r">${x > 0 ? '+' : ''}${x} °C ext.</th>`).join('') : '<th class="r">Puissance (kW) à la température de source</th>'}</tr></thead><tbody>
    ${[...new Set(REGIMES.concat(Object.keys(pv(ed, 'pac.grid') || {}).map(k => pf(k.slice(1)))))].filter(Boolean).sort((a, b) => a - b).map(r => `<tr><td><b>${r} °C</b></td>${air ? TEXTS.map(x => `<td><input data-pf="pac.grid.r${r}.t${x}" inputmode="decimal" value="${esc(pv(ed, `pac.grid.r${r}.t${x}`))}" aria-label="${r} °C, ${x} °C" style="width:72px"></td>`).join('') : `<td><input data-pf="pac.grid.r${r}.src" inputmode="decimal" value="${esc(pv(ed, `pac.grid.r${r}.src`))}" aria-label="${r} °C" style="width:110px"></td>`}</tr>`).join('')}
    </tbody></table></div><div class="row" style="gap:8px"><input id="prReg" inputmode="numeric" placeholder="Autre régime, ex. 50" style="width:180px"><button class="btn s" type="button" id="prRegAdd">Ajouter ce régime</button></div>`;
  const nm = /pompe à chaleur|\bpac\b|aquarea|heat pump/i.test(P.ref + ' ' + P.des) || ed.pac;
  $('#app').innerHTML = `<div class="card"><a class="small" href="#/catalogue">Catalogue</a><div class="row"><h1 style="flex:1">${isNew ? 'Nouveau produit' : esc(P.ref)}</h1>${isNew ? '' : '<button class="btn s d" type="button" id="prDel">Masquer du catalogue</button>'}</div>
    <p class="sub">${isNew ? 'Produit créé dans le CRM.' : 'Produit Pixel complété dans le CRM. Les champs vides reprennent les valeurs de Pixel.'} Les modifications s'enregistrent toutes seules.</p>
    <h3>Infos générales</h3><div class="grid g3">
      ${t('ref', 'Référence')}${t('c', 'Catégorie', { opts: ['Chauffage', 'Calorifuge', 'Isolation', 'Ventilation', 'Consommable & accessoire', 'Autre'] })}${t('mq', 'Marque', { opts: ['', ...(((window.CAT && CAT.marques) || []))] })}
      ${t('sousCat', 'Sous-catégorie')}${t('norme', 'Norme')}${t('espaces', 'Espaces concernés', { opts: [['les2', 'Les deux'], ['b2c', 'B2C'], ['b2b', 'B2B']] })}
      ${t('ce', 'Marquage CE', { opts: [['oui', 'Oui'], ['non', 'Non']] })}${t('actif', 'Activé', { opts: [['oui', 'Oui'], ['non', 'Non']] })}${t('baremes', 'Barèmes concernés (codes de fiches)', { ph: 'BAR-TH-179, BAT-TH-163' })}
    </div>${t('des', 'Désignation', { area: 1 })}
    <h3>Documents</h3><div class="grid g3">${doc('ft', 'Fiche technique')}${doc('certita', 'Certita')}${doc('acermi', 'Acermi')}${doc('avis', 'Avis technique')}${doc('keymark', 'Rapport Heat Pump Keymark')}</div>
    <details ${nm ? 'open' : ''}><summary><b>Pompe à chaleur</b></summary><div class="grid g3">
      ${t('pac.type', 'Type de PAC', { opts: [['', '–'], ...PAC_TYPES] })}${t('pac.usage', 'Usage de la PAC', { opts: [['', '–'], ...PAC_USAGES, ['froid', 'Rafraîchissement']] })}${t('pac.temp', 'Température de la PAC', { opts: [['', '–'], ['bt', 'Basse température'], ['mt', 'Moyenne température'], ['ht', 'Haute température']] })}
      ${t('pac.prated35', 'Prated climat moyen, 35 °C (kW)', { num: 1 })}${t('pac.prated55', 'Prated climat moyen, 55 °C (kW)', { num: 1 })}${t('pac.pnom', 'Puissance thermique nominale (kW)', { num: 1 })}
      ${t('pac.etas35', 'ETAS à 35 °C (%)', { num: 1 })}${t('pac.etas55', 'ETAS à 55 °C (%)', { num: 1 })}${t('pac.cop', 'COP EN 14511 (> 400 kW)', { num: 1 })}
      ${t('pac.scop35', 'SCOP à 35 °C', { num: 1 })}${t('pac.scop55', 'SCOP à 55 °C', { num: 1 })}${t('pac.tarret', 'Température d\'arrêt (°C)', { num: 1 })}
      ${t('pac.tbiv', 'Tbiv (°C)', { num: 1 })}${t('pac.tol', 'TOL (°C)', { num: 1 })}${t('pac.tmax', 'Température d\'eau maximale (°C)', { num: 1 })}
      ${t('pac.fluide', 'Fluide frigorigène')}${t('pac.refUI', 'Référence unité intérieure')}${t('pac.refUE', 'Référence groupe extérieur')}
      ${t('pac.regMarque', 'Marque du régulateur')}${t('pac.regRef', 'Référence du régulateur')}${t('pac.regClasse', 'Classe du régulateur')}
      ${air ? '' : t('pac.tsource', 'Température de source des puissances (°C)', { ph: 'ex. eau 10/7 ou glycol 0/-3' })}
    </div><h3>Puissance calorifique (kW) par régime d'eau${air ? ' et température extérieure' : ''}</h3>${grid}</details>
    <details ${isChaudiere(P) ? 'open' : ''}><summary><b>Chaudière</b></summary><div class="grid g3">
      ${t('chaud.energie', 'Énergie', { opts: [['', '–'], ['gaz', 'Gaz'], ['fioul', 'Fioul'], ['biomasse', 'Biomasse'], ['electrique', 'Électrique']] })}${t('chaud.p8060', 'Puissance utile 80/60 °C (kW)', { num: 1 })}${t('chaud.p5030', 'Puissance utile 50/30 °C (kW)', { num: 1 })}
      ${t('chaud.etas', 'ETAS (%)', { num: 1 })}${t('chaud.condensation', 'Condensation', { opts: [['', '–'], ['oui', 'Oui'], ['non', 'Non']] })}</div></details>
    <details ${P.c === 'Ventilation' ? 'open' : ''}><summary><b>Déstratificateur</b></summary><div class="grid g3">
      ${t('destrat.debit', 'Débit d\'air nominal (m³/h)', { num: 1 })}${t('destrat.bruit', 'Niveau sonore au sol (dB)', { num: 1 })}${t('destrat.vitesse', 'Vitesse de l\'air au sol (m/s)', { num: 1 })}</div></details>
    <details ${/Isolation|Calorifuge/.test(P.c) ? 'open' : ''}><summary><b>Isolant</b></summary><div class="grid g3">
      ${t('r', 'Résistance thermique (m².K/W)', { num: 1 })}${t('ep', 'Épaisseur (mm)', { num: 1 })}${t('diam', 'Diamètre (mm)', { num: 1 })}</div></details></div>`;
  let key = isNew ? '' : P.ref;
  const save = () => {
    if (!ed.ref) return toast('Renseignez la référence');
    const ov = prodOv();
    if (key && key !== ed.ref) delete ov[key];
    // ne garde que ce qui diffère de Pixel
    const diff = {}; Object.keys(ed).forEach(k => { if (JSON.stringify(ed[k]) !== JSON.stringify(base[k])) diff[k] = ed[k]; });
    diff.ref = ed.ref; if (!base.ref) diff.nouveau = true;
    ov[ed.ref] = diff; key = ed.ref; dirtyS();
    if (isNew && location.hash !== '#/catalogue/p/' + encodeURIComponent(ed.ref)) history.replaceState(null, '', '#/catalogue/p/' + encodeURIComponent(ed.ref));
  };
  $$('[data-pf]').forEach(el => el.onchange = () => { setP(ed, el.dataset.pf, el.value); save(); if (el.dataset.pf === 'pac.type') renderProduit(ed.ref); });
  $$('[data-pdoc]').forEach(el => el.onchange = async () => {
    const f = el.files[0]; if (!f) return; if (f.size > 3.2e6) return toast('Fichier trop lourd (3 Mo max)'); if (!ed.ref) return toast('Renseignez d\'abord la référence');
    const dataUrl = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(f); });
    try { toast('Envoi…'); const r = await api('upload', { body: { dataUrl, name: el.dataset.pdoc + '-' + ed.ref + '-' + f.name, dossierId: 'catalogue' } }); setP(ed, 'docs.' + el.dataset.pdoc, r.url); save(); renderProduit(ed.ref); toast('Document joint'); } catch (e) { toast(e.message); }
  });
  const ra = $('#prRegAdd'); if (ra) ra.onclick = () => { const r = Math.round(pf($('#prReg').value)); if (!r) return; setP(ed, `pac.grid.r${r}.${air ? 't7' : 'src'}`, pv(ed, `pac.grid.r${r}.${air ? 't7' : 'src'}`) || ''); ed.pac = ed.pac || {}; ed.pac.grid = ed.pac.grid || {}; ed.pac.grid['r' + r] = ed.pac.grid['r' + r] || {}; save(); renderProduit(ed.ref); };
  const dl = $('#prDel'); if (dl) dl.onclick = () => { if (!confirm('Masquer ce produit du catalogue du CRM ? Il reste dans Pixel.')) return; ed.supprime = true; save(); location.hash = '#/catalogue'; };
}
const _renderCatalogue_pac = renderCatalogue;
renderCatalogue = async function () {
  const h = location.hash.replace(/^#\/?/, '').split('/');
  if (h[1] === 'p' || h[1] === 'nouveau') { await whoami(); if (!isStaff()) { location.hash = '#/'; return; } await loadCat(); return renderProduit(h[1] === 'p' ? decodeURIComponent(h.slice(2).join('/')) : ''); }
  // le catalogue affiché inclut les produits complétés ou créés dans le CRM
  const c = await loadCat(), orig = c && c.produits;
  if (c) c.produits = allProduits();
  try { await _renderCatalogue_pac(); } finally { if (c) c.produits = orig; }
  const app = $('#app'); if (!app || !$('#cqQ') || CQ.tab !== 'produits') return;
  const head = app.querySelector('.card .row'); if (head && isStaff()) head.insertAdjacentHTML('beforeend', '<a class="btn s" href="#/catalogue/nouveau">Nouveau produit</a>');
  app.querySelectorAll('.tbl tbody tr').forEach(tr => { const b = tr.querySelector('td:nth-child(2) b'); if (!b) return; const ref = b.textContent, ov = prodOv()[ref]; b.outerHTML = `<a href="#/catalogue/p/${encodeURIComponent(ref)}"><b>${esc(ref)}</b></a>${ov && ov.pac && (ov.pac.prated55 || ov.pac.grid) ? ' <span class="pill g">données PAC</span>' : ''}`; });
};
