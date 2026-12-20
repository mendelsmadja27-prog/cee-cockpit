/* Moteur de calcul partagé – Déstratification CEE (BAT-TH-142 / IND-BA-110)
   Utilisé par l'espace bureau et par le formulaire VT. */
(function (root) {
  const ZONES = {
    H1: ['01','02','03','05','08','10','14','15','19','21','23','25','27','28','38','39','42','43','45','51','52','54','55','57','58','59','60','61','62','63','67','68','69','70','71','73','74','75','76','77','78','80','87','88','89','90','91','92','93','94','95'],
    H2: ['04','07','09','12','16','17','18','22','24','26','29','31','32','33','35','36','37','40','41','44','46','47','48','49','50','53','56','64','65','72','79','81','82','84','85','86'],
    H3: ['06','11','13','2A','2B','20','30','34','66','83']
  };
  function zoneOf(dep) {
    if (!dep) return '';
    dep = String(dep).toUpperCase();
    if (/^97\d$/.test(dep)) return dep === '975' ? 'H1' : 'H3'; // outre-mer : H3, Saint-Pierre-et-Miquelon : H1 (arrêté du 22/12/2014)
    for (const z of Object.keys(ZONES)) if (ZONES[z].includes(dep)) return z;
    return '';
  }
  function depFromCP(cp) {
    cp = String(cp || '');
    if (cp.startsWith('20')) return parseInt(cp, 10) < 20200 ? '2A' : '2B';
    if (cp.startsWith('97')) return cp.slice(0, 3);
    return cp.slice(0, 2);
  }

  const FICHES = {
    'BAT-TH-142': {
      label: 'BAT-TH-142 · Tertiaire', secteur: 'tertiaire', version: 'A71-4 (en vigueur depuis le 01/08/2025)',
      conv: { H1: 3900, H2: 4500, H3: 4600 }, rad: { H1: 1400, H2: 1600, H3: 1600 },
      qualifs: ['1327', '1905'], bruitMax: 45
    },
    'IND-BA-110': {
      label: 'IND-BA-110 · Industrie', secteur: 'industrie', version: 'A71-4 (en vigueur depuis le 01/08/2025)',
      conv: { H1: 7200, H2: 8000, H3: 8500 }, rad: { H1: 2500, H2: 2800, H3: 3000 },
      qualifs: ['1327', '1717'], bruitMax: null
    }
  };
  function ficheFromNAF(naf) {
    if (!naf) return '';
    const d = parseInt(String(naf).slice(0, 2), 10);
    if (d >= 10 && d <= 33) return 'IND-BA-110';
    return 'BAT-TH-142';
  }

  const UNITS = { 'kW': 1, 'kcal/h': 0.001163, 'th/h': 1.163, 'W': 0.001, 'MW': 1000 };
  const n = v => { if (v === null || v === undefined || v === '') return 0; const x = parseFloat(String(v).replace(/\s/g, '').replace(',', '.')); return isFinite(x) ? x : 0; };
  const r2 = x => Math.round(x * 100) / 100;

  function genKW(g) { return n(g.nb || 1) * n(g.valeur) * (UNITS[g.unite || 'kW'] || 1); }

  function cellCalc(c) {
    const L = n(c.L), l = n(c.l);
    const surfBrute = (L && l) ? L * l : n(c.surface);
    const surfNette = Math.max(0, surfBrute - n(c.sStock) - n(c.sExclu));
    const H = n(c.hFaitage);
    const V = surfNette * H;
    let pConvGen = 0, pRadGen = 0, illisible = false;
    (c.generateurs || []).forEach(g => {
      const kw = genKW(g);
      if (g.type === 'rad') pRadGen += kw; else pConvGen += kw;
      if (g.lisible === false || g.lisible === 'non') illisible = true;
    });
    const pConv = c.pConv !== undefined && c.pConv !== '' && c.pConv !== null ? n(c.pConv) : Math.round(pConvGen);
    const pRad = c.pRad !== undefined && c.pRad !== '' && c.pRad !== null ? n(c.pRad) : Math.round(pRadGen);
    const gradient = (c.tPlafond !== '' && c.tSol !== '' && c.tPlafond != null && c.tSol != null) ? n(c.tPlafond) - n(c.tSol) : null;
    return { surfBrute, surfNette, H, V, pConvGen, pRadGen, pConv, pRad, illisible, gradient };
  }

  // Méthode bureau d'études : Q = 1 vol/h × V ; N = E(Q / Qu vitesse 1) + 1
  function dimCell(c, m, fiche) {
    const cc = cellCalc(c);
    const Q = 1 * cc.V;
    const Qu = n(m.debitV1);
    if (!Qu || !cc.V) return null;
    const N = Math.floor(Q / Qu) + 1;
    const TBE = N * Qu / cc.V;
    const ratio = N / cc.V;
    const P = N * n(m.puissanceV1) / 1000;
    const hAsp = 0.8 * cc.H;
    const alerts = [];
    if (cc.H < 5) alerts.push({ lvl: 'bad', t: 'Hauteur < 5 m : cellule non éligible' });
    if (m.hMin && hAsp < n(m.hMin)) alerts.push({ lvl: 'info', t: `Pose prévue ≈ ${hAsp.toFixed(2).replace('.', ',')} m, sous la plage fabricant (${m.hMin}–${m.hMax} m) : garder la NDD validée en justificatif` });
    if (m.hMax && hAsp > n(m.hMax)) alerts.push({ lvl: 'warn', t: `Pose prévue ≈ ${hAsp.toFixed(2).replace('.', ',')} m, au-dessus de la plage fabricant (${m.hMin}–${m.hMax} m)` });
    const F = FICHES[fiche];
    if (F && F.bruitMax && m.bruit !== '' && m.bruit != null && n(m.bruit) >= F.bruitMax) alerts.push({ lvl: 'bad', t: `Bruit fiche fabricant ${m.bruit} dB(A) ≥ 45 : non conforme en BAT-TH-142` });
    if (F && F.bruitMax && (m.bruit === '' || m.bruit == null)) alerts.push({ lvl: 'warn', t: 'Bruit au sol non renseigné : à justifier (< 45 dB(A) exigé en BAT-TH-142)' });
    return { N, Q, Qu, TBE, ratio, P, hAsp, alerts, V: cc.V };
  }

  function dimAll(cells, catalog, fiche) {
    const models = (catalog || []).filter(m => m.actif !== false && m.carene !== false);
    return models.map(m => {
      if (!n(m.debitV1)) return { model: m, missing: true };
      const per = (cells || []).map(c => dimCell(c, m, fiche));
      const N = per.reduce((s, x) => s + (x ? x.N : 0), 0);
      const P = per.reduce((s, x) => s + (x ? x.P : 0), 0);
      const cout = N * n(m.prix);
      return { model: m, per, N, P, cout };
    }).sort((a, b) => (a.missing ? 1 : 0) - (b.missing ? 1 : 0) || a.N - b.N || a.P - b.P || a.cout - b.cout);
  }

  function kwhCumac(cells, fiche, zone) {
    const F = FICHES[fiche];
    if (!F || !zone) return { total: 0, lines: [] };
    const lines = (cells || []).map(c => {
      const cc = cellCalc(c);
      const conv = cc.pConv * (F.conv[zone] || 0);
      const rad = cc.pRad * (F.rad[zone] || 0);
      return { nom: c.nom, pConv: cc.pConv, pRad: cc.pRad, conv, rad, total: conv + rad };
    });
    return { total: lines.reduce((s, x) => s + x.total, 0), lines, fConv: F.conv[zone], fRad: F.rad[zone] };
  }

  /* Finances – logique du calculateur de marge CEE (apporteurs d'affaires) */
  function finance(f, ctx) {
    f = f || {}; ctx = ctx || {};
    const c = {};
    c.kwh = n(ctx.kwh);
    c.prixMWh = n(f.prixMWh);
    c.valo = c.kwh / 1000 * c.prixMWh;
    c.plancherPct = f.plancherPct === undefined || f.plancherPct === '' ? 50 : n(f.plancherPct);
    c.plancher = c.valo * c.plancherPct / 100;
    c.rate = (f.primeRate === undefined || f.primeRate === '' ? 20 : n(f.primeRate)) / 100;
    c.primeTTC = f.primeTTC === undefined || f.primeTTC === '' ? r2(c.plancher) : n(f.primeTTC);
    c.primeHT = c.primeTTC / (1 + c.rate); c.primeTVA = c.primeTTC - c.primeHT;
    c.aaRate = (f.aaRate === undefined || f.aaRate === '' ? 20 : n(f.aaRate)) / 100;
    c.aaHT = Math.max(0, c.valo - c.primeTTC); c.aaTVA = c.aaHT * c.aaRate; c.aaTTC = c.aaHT + c.aaTVA;
    c.lines = (f.costs || []).map(l => {
      const ht = n(l.ht); const na = l.na === true; const rate = na ? 0 : (l.rate === undefined || l.rate === '' ? 20 : n(l.rate)) / 100;
      const tva = ht * rate; const rec = l.rec !== false;
      return { cat: l.cat || 'autre', lib: l.lib || '', ht, tva, ttc: ht + tva, rec, na };
    });
    c.cofHT = f.cofPaid ? n(f.cofHT) : 0; c.cofTVA = c.cofHT * 0.2;
    c.secs = (f.secs || []).map(s => { const ht = n(s.ht); const tva = s.autoliq ? 0 : ht * 0.2; return { nom: s.nom || 'Apporteur secondaire', ht, tva, ttc: ht + tva, autoliq: !!s.autoliq }; });
    const sum = (a, k) => a.reduce((s, x) => s + x[k], 0);
    c.achHT = sum(c.lines, 'ht');
    c.tvaRec = c.lines.filter(l => l.rec).reduce((s, l) => s + l.tva, 0);
    c.tvaNon = c.lines.filter(l => !l.rec).reduce((s, l) => s + l.tva, 0);
    c.secHT = sum(c.secs, 'ht'); c.secTVA = sum(c.secs, 'tva');
    c.recettesHT = c.primeHT + c.aaHT;
    c.coutsHT = c.achHT + c.tvaNon + c.cofHT + c.secHT;           // coût de revient (tout sauf apporteur principal)
    c.marge = c.recettesHT - c.coutsHT;
    c.pct = n(f.ppPct) / 100;
    c.ppHT = Math.max(0, c.marge) * c.pct; c.ppTVA = f.ppAutoliq ? 0 : c.ppHT * 0.2; c.ppTTC = c.ppHT + c.ppTVA;
    c.nous = c.marge - c.ppHT;
    c.collectee = c.primeTVA + c.aaTVA;
    c.dedAvant = c.tvaRec + c.cofTVA + c.secTVA;
    c.deductible = c.dedAvant + c.ppTVA;
    c.deltaAvant = c.dedAvant - c.collectee;
    c.delta = c.deductible - c.collectee;          // > 0 : crédit de TVA à avancer ; < 0 : TVA à reverser
    c.credit = Math.max(0, c.delta);
    const mode = f.retMode || 'none';
    c.ret = mode === 'none' ? 0 : (mode === 'own' ? Math.min(c.ppTVA, c.credit) : c.credit * c.pct);
    c.ret = Math.min(c.ret, c.ppTTC); c.ppNow = c.ppTTC - c.ret; c.ppLater = c.ret;
    c.perduePrime = c.primeTVA; c.perdue = c.perduePrime + c.tvaNon;
    c.encTTC = c.primeTTC + c.aaTTC;
    c.decTTC = c.achHT + c.tvaRec + c.tvaNon + c.cofHT + c.cofTVA + c.secHT + c.secTVA + c.ppTTC;
    c.soldeAvantTVA = c.encTTC - c.decTTC;
    c.final = c.soldeAvantTVA + c.delta;
    c.avanceMax = c.deductible;
    // Devis / contrôle de cohérence
    c.devisTTC = f.devisTTC === undefined || f.devisTTC === '' ? c.primeTTC : n(f.devisTTC);
    c.devisHT = c.devisTTC / (1 + c.rate);
    c.resteCharge = Math.max(0, c.devisTTC - c.primeTTC);
    c.alerts = [];
    if (c.valo && c.primeTTC < c.plancher - 0.005) c.alerts.push({ lvl: 'bad', t: `Prime au devis (${fmt(c.primeTTC)}) sous le plancher délégataire de ${c.plancherPct} % (${fmt(c.plancher)})` });
    if (c.valo && c.primeTTC > c.valo + 0.005) c.alerts.push({ lvl: 'bad', t: `Prime au devis supérieure à la valorisation (${fmt(c.valo)})` });
    if (c.devisHT + 0.005 < c.coutsHT) c.alerts.push({ lvl: 'bad', t: `Devis HT (${fmt(c.devisHT)}) inférieur au coût de revient HT (${fmt(c.coutsHT)}) : injustifiable en contrôle` });
    if (c.primeTTC > c.devisTTC + 0.005) c.alerts.push({ lvl: 'bad', t: 'Prime CEE supérieure au montant TTC du devis' });
    if (c.marge < 0) c.alerts.push({ lvl: 'bad', t: 'Marge négative' });
    // Optimisation : prime au plancher
    if (c.valo && c.primeTTC > c.plancher + 1) {
      const opt = finance(Object.assign({}, f, { primeTTC: r2(Math.max(c.plancher, 0)), devisTTC: f.devisTTC === undefined || f.devisTTC === '' ? '' : f.devisTTC }), ctx);
      c.optGain = opt.marge - c.marge; c.optPrime = r2(c.plancher);
    }
    return c;
  }

  function fmt(x, d = 2) { return (Math.round((x || 0) * 100) / 100).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }) + ' €'; }
  function fnum(x, d = 0) { return (x || 0).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }); }

  const api = { ZONES, zoneOf, depFromCP, FICHES, ficheFromNAF, UNITS, n, r2, genKW, cellCalc, dimCell, dimAll, kwhCumac, finance, fmt, fnum };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.CEE = api;
})(typeof window !== 'undefined' ? window : globalThis);
