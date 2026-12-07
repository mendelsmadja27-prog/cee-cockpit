/* Devis : catalogue d'articles (modèle Pixel / devis LTDM), génération depuis le dossier, marge, GWh cumac, impression.
   Chargé après team.js : ajoute l'onglet Devis au dossier et la carte Catalogue dans Paramètres. */
const ART_CATS = ['Appareil', 'Accessoire', 'Main d\'œuvre', 'Prestation'];
const ART_RULES = [['fixe', 'Quantité fixe'], ['appareil', 'Une par appareil'], ['zone', 'Une par zone de régulation'], ['forfait', 'Forfait ajusté au total']];
const DEFAULT_ARTICLES = [
  { ref: 'ONSEN-DS7', titre: 'Déstratificateur Teddington ONSEN-DS7', designation: 'Déstratificateur d\'air carené Teddington ONSEN-DS7, débit 3 400 m³/h en vitesse 1, avec kit pour fixation au plafond (arceau + équerres pour câbles). Dimensions 0,70 × 0,70 × 0,55 m. Écoulement vertical, vitesse d\'air au sol ≤ 0,2 m/s à 1 m du sol, niveau sonore au sol < 45 dB(A).', cat: 'Appareil', unite: 'U', venteHT: 1948.17, achatHT: 431.41, tva: 20, regle: 'appareil', qte: 1, fiche: '' },
  { ref: 'ONSEN-DS3', titre: 'Déstratificateur Teddington ONSEN-DS3', designation: 'Déstratificateur d\'air carené Teddington ONSEN-DS3, débit 1 220 m³/h en vitesse 1, avec kit pour fixation au plafond (arceau + équerres pour câbles). Hauteur d\'installation 3 à 8 m, portée verticale 5 m, niveau sonore 27 dB(A) à 5 m.', cat: 'Appareil', unite: 'U', venteHT: '', achatHT: '', tva: 20, regle: 'appareil', qte: 1, fiche: '' },
  { ref: 'EWPLUSO2', titre: 'COFFRET EWPLUSO2', designation: 'Coffret de régulation en température des déstratificateurs et aérothermes COFFRET', cat: 'Accessoire', unite: 'U', venteHT: 125.40, achatHT: '', tva: 20, regle: 'zone', qte: 1, fiche: '' },
  { ref: 'TDTC907DES', titre: 'THERMOSTAT D\'AMBIANCE ONSEN TDTC907DES', designation: 'Thermostat d\'ambiance design Modbus 230 V pour sonde externe comprenant cadre saillie prof. 40 mm pour encastrement thermostat design TC907', cat: 'Accessoire', unite: 'U', venteHT: 708.60, achatHT: '', tva: 20, regle: 'zone', qte: 1, fiche: '' },
  { ref: 'TDB3001', titre: 'CONTACTEUR TDB3001', designation: 'Contacteur 3 pôles, 3 x NO. 20 A. 230 V AC - 5.5 kW', cat: 'Accessoire', unite: 'U', venteHT: 40.80, achatHT: '', tva: 20, regle: 'zone', qte: 1, fiche: '' },
  { ref: 'TDR3430RAC', titre: 'INTER SECTIONNEUR ONSEN TDR3430RAC', designation: 'Interrupteur / Sectionneur 25 A - 3 Pôles - 12 kW', cat: 'Accessoire', unite: 'U', venteHT: 84.60, achatHT: '', tva: 20, regle: 'zone', qte: 1, fiche: '' },
  { ref: 'TDLSSONDE', titre: 'SONDE DE TEMPERATURE ONSEN TDLSSONDE', designation: 'Sonde de température NTC 3 mètres', cat: 'Accessoire', unite: 'U', venteHT: 21.00, achatHT: '', tva: 20, regle: 'appareil', qte: 1, fiche: '' },
  { ref: 'TDCABLECDE1', titre: 'CÂBLE BLINDÉ ONSEN TDCABLECDE1', designation: 'Câble blindé une paire AWG20 pour rallonge de sonde de température (100 m)', cat: 'Accessoire', unite: 'U', venteHT: 1290.00, achatHT: '', tva: 20, regle: 'zone', qte: 1, fiche: '' },
  { ref: 'MO-DESTRAT', titre: 'FORFAIT MAIN D\'OEUVRE POUR L\'INSTALLATION D\'UN SYSTÈME DE DESTRATIFICATION', designation: '-Préparation de chantier\n-Mise en place d\'un échafaudage sécurisé\n-Echafaudage pour travail en hauteur\n-Nettoyage de fin de chantier\n-Livraison du matériel', cat: 'Main d\'œuvre', unite: 'Forfait', venteHT: '', achatHT: '', tva: 20, regle: 'forfait', qte: 1, fiche: '' }
];
const r2 = x => Math.round(x * 100) / 100;
const euro = x => fmt(x || 0);
const LOCAL = { 'IND-BA-110': 'local industriel', 'BAT-TH-142': 'local tertiaire' };

function devisFacts() {
  const c = comp(); const cells = (D.cells || []).map(x => CEE.cellCalc(x));
  const sel = c.sel || {}; const model = sel.model || {}; c.sel = sel;
  const N = (sel.N) || (D.decl && D.decl.ndd && n(D.decl.ndd.n)) || 0;
  const sum = k => cells.reduce((s, x) => s + (n(x[k]) || 0), 0);
  const pConv = sum('pConv'), pRad = sum('pRad');
  const H = Math.max(0, ...cells.map(x => n(x.H) || 0));
  const gens = (D.cells || []).flatMap(x => x.generateurs || []);
  return { c, N, model, surf: sum('surfNette'), V: sum('V'), pConv, pRad, H, mode: pConv && pRad ? 'convectif et radiatif' : pRad ? 'radiatif' : 'convectif', gens, nbCells: (D.cells || []).length };
}

function ceeBlock(f) {
  const F = f.c.fin, fiche = D.fiche || 'IND-BA-110', loc = LOCAL[fiche] || 'local de grande hauteur';
  const be = (S.bes || []).find(x => x.nom === D.be) || {}, ndd = (D.decl && D.decl.ndd) || {}, E = S.entreprise || {};
  const gensTxt = [...new Map(f.gens.map(g => [g.designation + g.marque, g])).values()].map(g => `${g.nb || 1} ${String(g.designation || '').toLowerCase()}${g.marque ? ' ' + g.marque : ''}`).join(', ');
  const per = (D.cells || []).map((x, i) => { const d = ((f.c.sel || {}).per || [])[i]; return d && d.N ? `${d.N} dans ${x.nom}` : ''; }).filter(Boolean).join(', ');
  const titre = `Mise en place de déstratificateurs ou brasseurs d'air pour l'homogénéisation de la température de l'air d'un ${loc} de grande hauteur chauffé par un système convectif et/ou radiatif.`;
  const desc = `Opération entrant dans le dispositif de prime C.E.E. (Certificat d'Economie d'Energie), conforme aux recommandations de la fiche technique N°${fiche} de C.E.E décrites par le ministère de la Transition énergétique.

Kwh Cumac : ${fnum(f.c.kwh.total, 2)}
Prime CEE : ${euro(F.primeTTC)}
- Matériel(s) fourni(s) et mis en place par notre société ${E.nom || ''}${E.representant ? ', représentée par ' + E.representant : ''}, SIRET ${E.siret || ''}

Le local est chauffé par un système ${f.mode}
Surface déstratifiée : ${fnum(f.surf, 2)} m²
Volume : ${fnum(f.V, 2)} m³
Puissance nominale du système de chauffage ${f.mode} du local : ${fnum(f.pConv + f.pRad, 2)} kW
Hauteur sous plafond / faîtage du local : ${fnum(f.H, 2)} m`;
  const appTitre = `Mise en place de déstratificateurs ou brasseurs d'air pour l'homogénéisation de la température de l'air d'un ${loc} de grande hauteur chauffé par un système convectif et/ou radiatif`;
  const appDesc = `.  Le système de déstratification d'air est à écoulement Vertical
.  Le système de déstratification d'air installé ne permet pas de chauffer l'air
.  Le système de déstratification d'air est asservi à une mesure de température de l'air dans la zone située entre le déstratificateur et le plafond

Mode de fonctionnement : 1x8h
Marque : ${f.model.marque || ''}
Référence : ${f.model.modele || ''}
Mise en place d'un système de déstratification d'air pour l'homogénéisation de la température de l'air de ${f.nbCells} cellule${f.nbCells > 1 ? 's' : ''} d'un local de grande hauteur (${fnum(f.surf, 2)} m², ${fnum(f.V, 2)} m³) chauffé par un système ${f.mode}${gensTxt ? ' (' + gensTxt + ', soit ' + fnum(f.pConv + f.pRad, 0) + ' kW)' : ''}. ${f.N} déstratificateur${f.N > 1 ? 's' : ''} ${f.model.marque || ''} ${f.model.modele || ''} en vitesse 1${per ? ' (' + per + ')' : ''}. L'aspiration de l'air s'effectue au plus un cinquième de la hauteur en partant du plafond ou du faîtage. Il génère un flux d'air orienté vers le sol ayant une vitesse maximale de 0,2 m/s à un mètre du sol.

Niveau sonore au sol : ${f.model.bruit || ''}
Vitesse de l'air au sol : 0,2
${(D.cells || [])[0] && D.cells[0].consigne ? `Température de consigne du chauffage est ${D.cells[0].consigne} °C lorsque le local est occupé\n` : ''}
Etude de dimensionnement réalisée par l'entreprise ${be.nom || D.be || ''}${be.adresse ? ', ' + be.adresse : ''}${be.siret ? ', SIRET ' + be.siret : ''}.
Référence de l'étude de dimensionnement : ${ndd.ref || ''}
Date de l'étude de dimensionnement préalable : ${ndd.date ? frDate(ndd.date) : ''}`;
  return { titre, desc, appTitre, appDesc };
}

function buildDevis() {
  const f = devisFacts(), F = f.c.fin, arts = S.articles || DEFAULT_ARTICLES;
  if (!f.N) { toast('Choisis d\'abord le modèle et le nombre d\'appareils (onglet Technique & CEE)'); return null; }
  const zones = n(D.devis && D.devis.zones) || Math.max(1, Math.ceil(f.N / 2));
  const b = ceeBlock(f);
  const app = arts.find(a => a.cat === 'Appareil' && a.ref === f.model.modele);
  const lines = [{ id: rid(8), kind: 'cee', titre: b.titre, designation: b.desc, qte: '', unite: '', puHT: '', tva: '' },
  { id: rid(8), kind: 'appareil', ref: f.model.modele, titre: b.appTitre, designation: b.appDesc, qte: f.N, unite: 'U', puHT: n(app && app.venteHT) || n(f.model.prixVente) || '', achatHT: n(app && app.achatHT) || n(f.model.prix) || '', tva: 20 }];
  arts.filter(a => a.cat !== 'Appareil' && a.actif !== false && (!a.fiche || a.fiche === D.fiche)).forEach(a => {
    const q = a.regle === 'appareil' ? f.N * (n(a.qte) || 1) : a.regle === 'zone' ? zones * (n(a.qte) || 1) : (n(a.qte) || 1);
    lines.push({ id: rid(8), kind: a.regle === 'forfait' ? 'forfait' : 'article', ref: a.ref, titre: a.titre, designation: a.designation, qte: q, unite: a.unite || 'U', puHT: n(a.venteHT) || '', achatHT: n(a.achatHT) || '', tva: n(a.tva) || 20 });
  });
  const dv = D.devis || {};
  D.devis = Object.assign({ num: (D.ref || '').replace(/^[A-Z]+-/, ''), date: today(), zones }, dv, { lines, generatedAt: new Date().toISOString() });
  ajusterForfait(true);
  return D.devis;
}
function devisTotals() {
  const L = ((D.devis || {}).lines || []).filter(l => l.kind !== 'cee');
  const ht = L.reduce((s, l) => s + r2(n(l.qte) * n(l.puHT)), 0);
  const tva = L.reduce((s, l) => s + r2(n(l.qte) * n(l.puHT)) * n(l.tva) / 100, 0);
  const achat = L.reduce((s, l) => s + n(l.qte) * n(l.achatHT), 0);
  return { ht: r2(ht), tva: r2(tva), ttc: r2(ht + tva), achat: r2(achat) };
}
// le forfait (main d'œuvre) prend la différence pour que le TTC du devis atteigne la cible (prime CEE + reste à charge)
function ajusterForfait(silent) {
  const L = (D.devis || {}).lines || []; const fo = L.find(l => l.kind === 'forfait'); if (!fo) { if (!silent) toast('Aucune ligne forfait à ajuster'); return; }
  const F = comp().fin; const cible = n(F.devisTTC);
  const autres = L.filter(l => l !== fo && l.kind !== 'cee').reduce((s, l) => s + r2(n(l.qte) * n(l.puHT)) * (1 + n(l.tva) / 100), 0);
  const pu = r2((cible - autres) / (1 + n(fo.tva) / 100) / (n(fo.qte) || 1));
  fo.puHT = pu > 0 ? pu : 0;
  if (!silent) toast('Forfait ajusté sur le total visé');
}
function reportDecl() {
  const f = devisFacts(), t = devisTotals(), F = f.c.fin;
  D.decl = D.decl || {}; D.decl.devis = Object.assign(D.decl.devis || {}, { num: D.devis.num, date: D.devis.date, kwh: f.c.kwh.total, n: f.N, primeTTC: F.primeTTC, puissance: r2(f.pConv + f.pRad), volume: r2(f.V) });
  setStep('devis', D.devis.date);
}

function tabDevis() {
  const f = devisFacts(), F = f.c.fin; const dv = D.devis;
  if (!dv || !dv.lines) {
    $('#tab').innerHTML = `<div class="card"><h2>Devis</h2><p class="sub">Le devis reprend le modèle Pixel : le bloc CEE de la fiche ${esc(D.fiche || '')}, l'appareil retenu (${f.N ? f.N + ' × ' + esc((f.model.marque || '') + ' ' + (f.model.modele || '')) : 'modèle à choisir dans Technique & CEE'}), les accessoires du catalogue et un forfait de main d'œuvre ajusté pour que le total corresponde à la prime CEE${F.resteCharge ? ' et au reste à charge' : ''}.</p>
      <div class="row"><button class="btn p" type="button" id="dvGen">Générer le devis depuis le dossier</button><a class="btn" href="#/settings">Catalogue des articles</a></div></div>`;
    $('#dvGen').onclick = () => { if (buildDevis()) { reportDecl(); dirtyD(); tabDevis(); } };
    return;
  }
  const t = devisTotals();
  const ecart = r2(t.ttc - n(F.devisTTC));
  const marge = r2(t.ht - t.achat);
  const alerts = [];
  if (Math.abs(ecart) > 0.05) alerts.push(['warn', `Le total TTC du devis (${euro(t.ttc)}) diffère du total visé dans Finances (${euro(F.devisTTC)}) de ${euro(ecart)}.`]);
  if (n(F.coutsHT) && t.ht < n(F.coutsHT)) alerts.push(['bad', `Devis HT (${euro(t.ht)}) inférieur au coût de revient du dossier (${euro(F.coutsHT)}).`]);
  const ndd = (D.decl && D.decl.ndd) || {}; const dVT = D.vt && D.vt.date;
  if (dv.date && ndd.date && dv.date < ndd.date) alerts.push(['bad', `Devis daté du ${frDate(dv.date)}, avant la note de dimensionnement (${frDate(ndd.date)}).`]);
  if (dv.date && dVT && dv.date < dVT) alerts.push(['bad', `Devis daté du ${frDate(dv.date)}, avant la visite technique (${frDate(dVT)}).`]);
  if (dv.lines.some(l => l.kind !== 'cee' && !n(l.puHT))) alerts.push(['warn', 'Une ou plusieurs lignes n\'ont pas de prix unitaire.']);
  const arts = S.articles || DEFAULT_ARTICLES;
  $('#tab').innerHTML = `<div>
    <div class="card"><div class="row"><h2 style="flex:1">Devis n° ${esc(dv.num || '')}</h2><button class="btn s" type="button" id="dvPrint">Imprimer le devis</button><button class="btn s" type="button" id="dvRegen">Regénérer depuis le dossier</button></div>
      <div class="grid g3" style="margin-top:12px">
        <label class="f">Numéro<input data-dv="num" value="${esc(dv.num || '')}"></label>
        <label class="f">Date<input data-dv="date" type="date" value="${esc(dv.date || '')}"></label>
        <label class="f">Zones de régulation<input data-dv="zones" inputmode="numeric" value="${esc(dv.zones || '')}"></label>
      </div>
      ${alerts.map(([l, m]) => `<div class="alert ${l}">${esc(m)}</div>`).join('')}
      <div style="overflow-x:auto"><table class="tbl dvt" style="margin-top:12px"><thead><tr><th>Ligne</th><th class="r">Qté</th><th>Unité</th><th class="r">PU HT</th><th class="r">TVA</th><th class="r">Total HT</th><th class="r">Achat HT</th><th></th></tr></thead><tbody>
      ${dv.lines.map((l, i) => l.kind === 'cee' ? `<tr class="cee"><td colspan="8"><b>Bloc CEE ${esc(D.fiche || '')}</b><details><summary class="small">Voir et modifier le texte</summary><textarea data-dl="${i}.designation" rows="10">${esc(l.designation)}</textarea></details></td></tr>`
    : `<tr><td><input data-dl="${i}.titre" value="${esc(l.titre)}" aria-label="Titre"><details><summary class="small">Désignation</summary><textarea data-dl="${i}.designation" rows="6">${esc(l.designation || '')}</textarea></details>${l.kind === 'forfait' ? '<span class="pill i">forfait ajustable</span>' : ''}</td>
        <td class="r"><input data-dl="${i}.qte" inputmode="decimal" value="${esc(l.qte)}" style="width:64px" aria-label="Quantité"></td><td><input data-dl="${i}.unite" value="${esc(l.unite || '')}" style="width:72px" aria-label="Unité"></td>
        <td class="r"><input data-dl="${i}.puHT" inputmode="decimal" value="${esc(l.puHT)}" style="width:100px" aria-label="Prix unitaire HT"></td><td class="r"><input data-dl="${i}.tva" inputmode="decimal" value="${esc(l.tva)}" style="width:52px" aria-label="TVA %"></td>
        <td class="r num">${euro(r2(n(l.qte) * n(l.puHT)))}</td><td class="r"><input data-dl="${i}.achatHT" inputmode="decimal" value="${esc(l.achatHT || '')}" style="width:90px" aria-label="Prix d'achat HT"></td>
        <td class="r"><button class="btn s d" type="button" data-dlx="${i}" aria-label="Retirer la ligne">Retirer</button></td></tr>`).join('')}
      </tbody></table></div>
      <div class="row" style="margin-top:10px"><select id="dvArt" style="width:auto;min-width:240px"><option value="">Ajouter un article du catalogue…</option>${arts.map((a, i) => `<option value="${i}">${esc(a.titre)}</option>`).join('')}<option value="libre">Ligne libre</option></select><button class="btn s" type="button" id="dvAdj">Ajuster le forfait au total visé</button></div>
    </div></div>
    <div class="two"><div>
    <div class="card"><h2>Totaux</h2><table class="tbl"><tbody>
      <tr><td>Total HT</td><td class="r num"><b>${euro(t.ht)}</b></td></tr><tr><td>TVA</td><td class="r num">${euro(t.tva)}</td></tr><tr><td>Total TTC</td><td class="r num"><b>${euro(t.ttc)}</b></td></tr>
      <tr><td>Prime CEE (${esc(D.delegataire || '')})</td><td class="r num">− ${euro(F.primeTTC)}</td></tr><tr class="tot"><td>Reste à charge client</td><td class="r num">${euro(Math.max(0, t.ttc - F.primeTTC))}</td></tr></tbody></table></div></div>
    <div><div class="card"><h2>Marge et volume CEE</h2><dl class="figs compact" style="margin-bottom:12px"><div><dt>Volume CEE</dt><dd class="num">${fnum(f.c.kwh.total / 1e6, 3)} GWhc</dd></div><div class="pos"><dt>Marge HT du dossier</dt><dd class="num">${euro(F.marge)}</dd></div></dl>
      <table class="tbl"><tbody><tr><td>Achats sur le devis (prix d'achat renseignés)</td><td class="r num">${euro(t.achat)}</td></tr><tr><td>Marge brute du devis (HT − achats)</td><td class="r num">${euro(marge)}</td></tr><tr><td>Valorisation CEE</td><td class="r num">${euro(F.valo)}</td></tr><tr><td>Coût de revient du dossier</td><td class="r num">${euro(F.coutsHT)}</td></tr></tbody></table>
      <p class="sub" style="margin-top:12px">La marge du dossier (onglet Finances) tient compte de tous les coûts, de la part apporteur et de la TVA. La marge brute du devis ne compte que les prix d'achat saisis ici.</p>
      <a class="btn s" href="#/d/${D.id}/finances">Voir le détail dans Finances</a></div>
    </div></div>`;
  $$('[data-dv]').forEach(el => el.onchange = () => { D.devis[el.dataset.dv] = el.value; reportDecl(); dirtyD(); tabDevis(); });
  $$('[data-dl]').forEach(el => el.onchange = () => { const [i, k] = el.dataset.dl.split('.'); D.devis.lines[+i][k] = el.value; dirtyD(); if (k !== 'designation' && k !== 'titre') tabDevis(); });
  $$('[data-dlx]').forEach(b => b.onclick = () => { D.devis.lines.splice(+b.dataset.dlx, 1); dirtyD(); tabDevis(); });
  $('#dvArt').onchange = e => { const v = e.target.value; if (!v) return; const a = v === 'libre' ? { titre: 'Nouvelle ligne', designation: '', unite: 'U', venteHT: '', achatHT: '', tva: 20 } : arts[+v]; D.devis.lines.push({ id: rid(8), kind: a.regle === 'forfait' ? 'forfait' : 'article', ref: a.ref || '', titre: a.titre, designation: a.designation || '', qte: 1, unite: a.unite || 'U', puHT: n(a.venteHT) || '', achatHT: n(a.achatHT) || '', tva: n(a.tva) || 20 }); dirtyD(); tabDevis(); };
  $('#dvAdj').onclick = () => { ajusterForfait(); dirtyD(); tabDevis(); };
  $('#dvRegen').onclick = () => { if (!confirm('Regénérer les lignes depuis le dossier ? Tes modifications de lignes seront remplacées.')) return; if (buildDevis()) { reportDecl(); dirtyD(); tabDevis(); } };
  $('#dvPrint').onclick = printDevis;
}

function printDevis() {
  const dv = D.devis, t = devisTotals(), F = comp().fin, E = S.entreprise || {}, C = D.client || {}, T = D.travaux || {}, K = D.contact || {}, Sg = D.signataire || {};
  const del = (S.delegataires || []).find(x => x.nom === D.delegataire) || {};
  const nl = s => esc(s || '').replace(/\n/g, '<br>');
  const rows = dv.lines.map(l => l.kind === 'cee' ? `<tr class="blk"><td colspan="5"><b>- ${esc(l.titre)}</b><br>${nl(l.designation)}</td></tr>`
    : `<tr><td><b>${esc(l.titre)}</b>${l.designation ? '<br>' + nl(l.designation) : ''}</td><td class="r">${fnum(n(l.qte), 2)} ${esc(l.unite || '')}</td><td class="r">${euro(n(l.puHT))}</td><td class="r">${euro(r2(n(l.qte) * n(l.puHT)))}</td><td class="r">${fnum(n(l.tva), 0)} %</td></tr>`).join('');
  const html = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Devis ${esc(dv.num)} ${esc(C.raison || '')}</title><style>
  body{font-family:Helvetica,Arial,sans-serif;color:#13233D;font-size:9.5pt;margin:0;padding:48px 24px 18px}
  .hd{display:flex;justify-content:space-between;gap:24px;padding-bottom:10px;margin-bottom:14px;border-bottom:3px solid #96C550}
  h1{font-size:15pt;margin:0 0 4px}.muted{color:#5F6E84}
  .cols{display:flex;justify-content:space-between;gap:24px;margin-bottom:14px}.cols>div{flex:1}
  table{width:100%;border-collapse:collapse}th{background:#2A5499;color:#fff;text-align:left;padding:6px;font-size:8.5pt}td{padding:6px;border-bottom:1px solid #DCE3EA;vertical-align:top}
  td.r,th.r{text-align:right;white-space:nowrap}tr.blk td{background:#F5F7F4}
  .tot{margin-left:auto;width:300px;margin-top:10px}.tot td{padding:4px 6px}.tot tr:last-child td{font-weight:700;border-top:1.5px solid #13233D}
  .cee{margin-top:14px;padding:8px 10px;border:1px solid #DCE3EA;font-size:8.5pt}
  .sign{margin-top:14px;display:flex;gap:16px}.sign>div{flex:1;border:1px solid #DCE3EA;min-height:90px;padding:8px;font-size:8.5pt}
  .pb{position:fixed;top:10px;right:12px}@media print{.pb{display:none}@page{size:A4;margin:12mm}}
  </style></head><body><button class="pb" onclick="print()">Imprimer / PDF</button>
  <div class="hd"><div><h1>DEVIS ${esc(dv.num)}</h1>Numéro client : ${esc(D.ref || '')}<br>Date : ${esc(frDate(dv.date))}</div><div style="text-align:right"><b>${esc(C.raison || '')}</b><br>Siret : ${esc(C.siret || '')}<br>${esc(C.siege || '')}${K.tel ? '<br>Tél : ' + esc(K.tel) : ''}${K.email ? '<br>Mail : ' + esc(K.email) : ''}${Sg.nom ? '<br>Représenté par : ' + esc(Sg.nom) + (Sg.fonction ? ', ' + esc(Sg.fonction) : '') : ''}</div></div>
  <div class="cols"><div><b>ADRESSE DES TRAVAUX :</b><br>${esc(C.raison || '')}<br>${esc(T.adresse || '')}${K.nom ? '<br>Contact : ' + esc(K.nom) + (K.fonction ? ', ' + esc(K.fonction) : '') + (K.tel ? ' ' + esc(K.tel) : '') : ''}</div></div>
  <table><thead><tr><th>Détail</th><th class="r">Quantité</th><th class="r">P.U HT</th><th class="r">Total HT</th><th class="r">TVA</th></tr></thead><tbody>${rows}</tbody></table>
  <table class="tot"><tbody><tr><td>Total H.T</td><td class="r">${euro(t.ht)}</td></tr><tr><td>TVA</td><td class="r">${euro(t.tva)}</td></tr><tr><td>Total T.T.C</td><td class="r">${euro(t.ttc)}</td></tr><tr><td>Prime CEE</td><td class="r">− ${euro(F.primeTTC)}</td></tr><tr><td>Reste à charge</td><td class="r">${euro(Math.max(0, t.ttc - F.primeTTC))}</td></tr></tbody></table>
  <div class="cee"><b>Termes et conditions CEE</b><br>La présente offre comprend une prime d'un montant de ${euro(F.primeTTC)}, qui vous est offerte par ${esc(D.delegataire || '')}${del.siren ? ' (SIREN: ' + esc(del.siren) + ')' : ''} dans le cadre de son rôle actif et incitatif, au titre du dispositif des certificats d'économies d'énergie.</div>
  <div class="sign"><div>Signature, date, cachet commercial &amp; mention « Bon pour accord » :<br>Nom, prénom et fonction du signataire</div></div>
  </body></html>`;
  const w = window.open('', '_blank'); w.document.write(html); w.document.close();
}

/* ---------- Onglet Devis dans le dossier ---------- */
const _dossierDv = renderDossier;
renderDossier = function (tab) {
  if (!ME) { whoami().then(() => renderDossier(tab)); return; }
  if (!isStaff()) return _dossierDv(tab);
  const isDv = tab === 'devis';
  _dossierDv(isDv ? 'suivi' : tab);
  const nav = $('nav.tabs'); if (!nav) return;
  const a = document.createElement('a'); a.href = `#/d/${D.id}/devis`; a.textContent = 'Devis';
  if (isDv) { nav.querySelectorAll('a').forEach(x => { x.classList.remove('on'); x.removeAttribute('aria-current'); }); a.classList.add('on'); a.setAttribute('aria-current', 'page'); }
  const fin = [...nav.querySelectorAll('a')].find(x => x.getAttribute('href').endsWith('/finances'));
  (fin || nav.lastElementChild).insertAdjacentElement('beforebegin', a);
  if (isDv) tabDevis();
};

/* ---------- Paramètres : catalogue des articles ---------- */
if (typeof renderSettings === 'function') {
  const _rs = renderSettings;
  renderSettings = function () {
    _rs();
    if (!S.articles) S.articles = JSON.parse(JSON.stringify(DEFAULT_ARTICLES));
    const h = $('#app h1'); if (!h) return;
    const cards = $$('#app > .card'); const anchor = cards[cards.length - 1] || h;
    anchor.insertAdjacentHTML('afterend', `<div class="card" id="artCard"><h2>Catalogue des articles du devis</h2><p class="sub">Comme dans Pixel : référence, titre, désignation, unité, prix de vente et d'achat HT, TVA. La règle de quantité sert à générer le devis : une par appareil, une par zone de régulation, quantité fixe, ou forfait ajusté pour que le total corresponde à la prime CEE.</p>
      <div style="overflow-x:auto"><table class="tbl"><thead><tr><th>Réf.</th><th>Titre</th><th>Catégorie</th><th>Règle</th><th class="r">Qté</th><th>Unité</th><th class="r">Vente HT</th><th class="r">Achat HT</th><th class="r">TVA %</th><th>Fiche</th><th></th></tr></thead><tbody>
      ${S.articles.map((a, i) => `<tr><td><input data-ar="${i}.ref" value="${esc(a.ref || '')}" style="width:110px" aria-label="Référence"></td><td><input data-ar="${i}.titre" value="${esc(a.titre || '')}" style="min-width:220px" aria-label="Titre"><details><summary class="small">Désignation</summary><textarea data-ar="${i}.designation" rows="4">${esc(a.designation || '')}</textarea></details></td>
        <td><select data-ar="${i}.cat" aria-label="Catégorie">${ART_CATS.map(c => `<option ${a.cat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></td><td><select data-ar="${i}.regle" aria-label="Règle de quantité">${ART_RULES.map(([k, l]) => `<option value="${k}" ${a.regle === k ? 'selected' : ''}>${l}</option>`).join('')}</select></td>
        <td class="r"><input data-ar="${i}.qte" value="${esc(a.qte ?? 1)}" style="width:54px" aria-label="Quantité"></td><td><input data-ar="${i}.unite" value="${esc(a.unite || '')}" style="width:70px" aria-label="Unité"></td>
        <td class="r"><input data-ar="${i}.venteHT" value="${esc(a.venteHT ?? '')}" style="width:90px" aria-label="Prix de vente HT"></td><td class="r"><input data-ar="${i}.achatHT" value="${esc(a.achatHT ?? '')}" style="width:90px" aria-label="Prix d'achat HT"></td><td class="r"><input data-ar="${i}.tva" value="${esc(a.tva ?? 20)}" style="width:50px" aria-label="TVA"></td>
        <td><select data-ar="${i}.fiche" aria-label="Fiche"><option value="">Toutes</option>${Object.keys(FICHES).map(k => `<option ${a.fiche === k ? 'selected' : ''}>${k}</option>`).join('')}</select></td><td><button class="btn s d" type="button" data-arx="${i}">Retirer</button></td></tr>`).join('')}
      </tbody></table></div><button class="btn s" type="button" id="arAdd" style="margin-top:8px">Ajouter un article</button></div>`);
    $$('[data-ar]').forEach(el => el.addEventListener('change', () => { const [i, k] = el.dataset.ar.split('.'); S.articles[+i][k] = el.value; dirtyS(); }));
    $$('[data-arx]').forEach(b => b.onclick = () => { S.articles.splice(+b.dataset.arx, 1); dirtyS(); renderSettings(); });
    $('#arAdd').onclick = () => { S.articles.push({ ref: '', titre: '', designation: '', cat: 'Accessoire', regle: 'fixe', qte: 1, unite: 'U', venteHT: '', achatHT: '', tva: 20, fiche: '' }); dirtyS(); renderSettings(); };
  };
}
