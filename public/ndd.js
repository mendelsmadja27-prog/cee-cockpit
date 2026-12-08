/* ---------- Note de dimensionnement interne (provisoire), avant la NDD définitive du bureau d'études ----------
   Méthode du BE (Audit Vision) : par cellule Q = 1 vol/h × V, N = E(Q / Qu vitesse 1) + 1, taux de brassage = N × Qu / V,
   pose à 0,8 × H, appareils en ligne au centre de la largeur, espacés de L/N (premier à L/2N du pignon). */
const nddNum = () => { const x = D.nddInterne || {}; return x.num || `NDD-${(S.entreprise.prefixe || 'INT')}-${String(D.ref || '').replace(/^\D+-?/, '')}`; };

/* Gabarit commun des documents imprimés (feuille A4, en-tête, pied de page) : doc.css */
function hmDoc(title, inner, foot) {
  const E = S.entreprise || {}, o = location.origin;
  const q = t => '"' + String(t || '').replace(/["\\]/g, '').replace(/[\n\r]/g, ' ') + '"';
  // pied de page de chaque page imprimée (zones de marge @page) : mentions de l'entreprise et pagination
  const L1 = [E.nom, E.forme && E.capital ? `${E.forme} au capital de ${E.capital} €` : E.forme, E.adresse].filter(Boolean).join(', ');
  const L2 = [E.siret && 'SIRET ' + E.siret, E.rcs && 'RCS ' + E.rcs, E.tva && 'TVA ' + E.tva, E.tel, E.email, E.web].filter(Boolean).join(', ');
  const L3 = [E.rge && 'RGE ' + E.rge, E.decennale && 'Assurance décennale ' + E.decennale].filter(Boolean).join(', ');
  const legal = [L1, L2, L3].filter(Boolean).join('\\A ');
  const fstyle = 'font:7pt/1.35 Archivo,Arial,sans-serif;color:#5F6E84;border-top:1pt solid #8DBE3F;padding-top:2mm;vertical-align:top;white-space:pre-wrap';
  const page = `@page{size:A4;margin:14mm 14mm 24mm;@bottom-left{content:"${legal.replace(/["\\]/g, m => m === '"' ? '' : m)}";${fstyle};width:150mm}@bottom-right{content:${q(foot)} "\\A page " counter(page) " sur " counter(pages);${fstyle};text-align:right}}`;
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><link rel="stylesheet" href="${o}/doc.css"><style>${page}</style></head>
  <body class="hmdoc"><button class="pb" type="button" onclick="print()">Imprimer ou enregistrer en PDF</button><main class="sheet">${inner}</main>
  <footer class="foot"><span>${[L1, L2, L3].filter(Boolean).map(esc).join('<br>')}</span><span>${esc(foot || '')}</span></footer></body></html>`;
}
function hmTop(right) {
  const E = S.entreprise || {};
  return `<header class="top"><div class="who"><img src="${esc(E.logo || location.origin + '/logo.png')}" alt="${esc(E.nom || '')}"><b>${esc(E.nom || '')}</b><br>${esc(E.adresse || '')}<br>SIRET ${esc(E.siret || '')}${E.tva ? ', TVA ' + esc(E.tva) : ''}<br>${esc([E.tel, E.email].filter(Boolean).join(', '))}</div><div class="ref">${right}</div></header>`;
}
const hmCb = (v) => `<span class="cb ${v === true ? 'on' : ''}"><i></i>Oui</span><span class="cb ${v === false ? 'on' : ''}"><i></i>Non</span>`;
const hmYN = (q, v, sub) => `<div class="yn"><div class="q">${q}${sub ? `<small>${sub}</small>` : ''}</div>${hmCb(v)}</div>`;
const hmSt = b => `<span class="st ${b === true ? 'ok' : b === false ? 'ko' : 'chk'}">${b === true ? 'Conforme' : b === false ? 'Non conforme' : 'À vérifier'}</span>`;
const f2 = v => (Math.round(v * 100) / 100).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const DEV_ICON = (x, y, r) => `<g><rect x="${x - r}" y="${y - r}" width="${2 * r}" height="${2 * r}" rx="2" class="pl-dev"/><circle cx="${x}" cy="${y}" r="${r * 0.62}" class="pl-fan"/><path d="M${x} ${y - r * 0.55}V${y + r * 0.55}M${x - r * 0.55} ${y}H${x + r * 0.55}" class="pl-fan"/></g>`;
function nddPlan(cell, N, hp) {
  const L = n(cell.L), l = n(cell.l);
  if (!(L && l && N)) return `<div class="plan"><div class="cap"><b>${esc(cell.nom)}</b><span>${N} appareil${N > 1 ? 's' : ''}</span></div><p class="note">Longueur et largeur de la cellule à renseigner pour tracer le plan.</p></div>`;
  const W = 660, padL = 16, padR = 70, padT = 34, k = Math.min((W - padL - padR) / L, 170 / l), w = L * k, h = l * k, x0 = padL, y0 = padT, cy = y0 + h / 2;
  const pas = L / N, xs = [...Array(N)].map((_, i) => x0 + (pas / 2 + i * pas) * k), r = 8;
  const cote = (xa, xb, y, t) => `<path d="M${xa} ${y}H${xb}M${xa} ${y - 4}V${y + 4}M${xb} ${y - 4}V${y + 4}" class="pl-cote"/><text x="${(xa + xb) / 2}" y="${y - 5}" text-anchor="middle" font-size="10">${t}</text>`;
  const H = h + padT + 44;
  return `<div class="plan"><div class="cap"><b>${esc(cell.nom)}</b><span>${N} appareil${N > 1 ? 's' : ''}, pose à ${f2(hp)} m, faîtage ${f2(n(cell.hFaitage))} m</span></div>
  <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Plan de calepinage ${esc(cell.nom)}">
    ${cote(x0, x0 + w, 16, f2(L) + ' m')}
    <rect x="${x0}" y="${y0}" width="${w}" height="${h}" class="pl-cell"/>
    <path d="M${x0} ${cy}H${x0 + w}" class="pl-axe"/>
    ${xs.map(x => DEV_ICON(x, cy, r)).join('')}
    ${cote(x0, xs[0], y0 + h + 20, f2(pas / 2) + ' m')}
    ${N > 1 ? cote(xs[0], xs[1], y0 + h + 20, f2(pas) + ' m') : ''}
    <path d="M${x0 + w + 14} ${y0}V${y0 + h}M${x0 + w + 10} ${y0}H${x0 + w + 18}M${x0 + w + 10} ${y0 + h}H${x0 + w + 18}" class="pl-cote"/>
    <text x="${x0 + w + 22}" y="${cy + 3}" font-size="10">${f2(l)} m</text>
    <text x="${x0 + w - 6}" y="${cy - 8}" text-anchor="end" font-size="9" class="pl-axt">axe à ${f2(l / 2)} m</text>
  </svg></div>`;
}

function printNDD() {
  const c = comp(), s = c.sel, F = FICHES[D.fiche] || {}, E = S.entreprise || {}, m = s && s.model;
  if (!D.cells.length) return toast('Ajoutez d\'abord les cellules (onglet Technique & CEE)');
  if (!s) return toast('Aucun déstratificateur utilisable : renseignez le débit en vitesse 1 dans Paramètres, catalogue');
  const date = today();
  D.nddInterne = Object.assign(D.nddInterne || {}, { num: nddNum(), date, modele: modelKey(m), N: s.N, version: ((D.nddInterne || {}).version || 0) + 1 });
  saveD();
  const X = D.nddInterne, vt = D.vt || {}, C = D.client || {}, T = D.travaux || {}, Sg = D.signataire || {};
  const isBat = D.fiche === 'BAT-TH-142', secteur = isBat ? 'tertiaire' : 'industriel';
  const gens = D.cells.flatMap(x => (x.generateurs || []).map(g => ({ g, cell: x.nom })));
  const hasCTA = D.cells.some(x => x.cta === 'oui'), allClos = D.cells.every(x => x.closChauffe !== 'non');
  const consignes = D.cells.map(x => x.consigne).filter(v => v !== '' && v != null).map(n);
  const consOk = consignes.length ? consignes.every(v => v >= 15) : null;
  const grads = D.cells.filter(x => x.tSol && x.tPlafond).map(x => ({ nom: x.nom, sol: n(x.tSol), pl: n(x.tPlafond) }));
  const gradTxt = grads.length ? `de ${grads.map(g => f2(g.pl - g.sol).replace(',00', '') + ' °C').join(', ')} relevée sur site` : 'relevée sur site';
  const bruitOk = F.bruitMax ? (m.bruit === '' || m.bruit == null ? null : n(m.bruit) < F.bruitMax) : null;
  const rows = D.cells.map((x, i) => ({ x, cc: c.cells[i], p: s.per[i] })).filter(r => r.p);
  const refBlock = `<span class="num">${esc(X.num)}</span>Version ${X.version}, établie le ${esc(frDate(date))}<br>Dossier ${esc(D.ref)}<br>Fiche ${esc(D.fiche || '')}`;

  const inner = `${hmTop(refBlock)}
  <h1>Note de dimensionnement de la déstratification d'air</h1>
  <p class="lede">Fiche ${esc(D.fiche || '')}, bâtiment ${secteur}. ${esc(C.raison || '')}, ${esc(T.adresse || '')}.</p>
  <div class="notice"><b>Note provisoire établie par ${esc(E.nom || '')}</b> à partir de la visite technique, pour l'engagement du bénéficiaire. La note de dimensionnement définitive est établie, datée et signée par le bureau d'études${D.be ? ' ' + esc(D.be) : ''}.</div>
  <dl class="figs">
    <div><dt>Déstratificateurs</dt><dd>${s.N}<small>${esc(modelKey(m))}, vitesse ${vitOf(D)}</small></dd></div>
    <div><dt>Volume à déstratifier</dt><dd>${fnum(c.V, 0)} m³<small>${D.cells.length} cellule${D.cells.length > 1 ? 's' : ''}, ${fnum(c.Snet, 0)} m²</small></dd></div>
    <div><dt>Chauffage installé</dt><dd>${fnum(c.pConv + c.pRad)} kW<small>${fnum(c.pConv)} kW convectif, ${fnum(c.pRad)} kW radiatif</small></dd></div>
    <div><dt>Volume CEE estimé</dt><dd>${fnum(c.kwh.total)}<small>kWh cumac, zone ${esc(T.zone || 'à renseigner')}</small></dd></div>
  </dl>
  <div class="two">
    <div class="box"><div class="lab">Bénéficiaire</div><table class="kv"><tbody>
      <tr><td>Raison sociale</td><td><b>${esc(C.raison || '')}</b></td></tr>
      <tr><td>SIRET</td><td>${esc(T.siretEtab || C.siret || '')}</td></tr>
      <tr><td>Adresse du site</td><td>${esc(T.adresse || '')}</td></tr>
      <tr><td>Représentant</td><td>${esc(Sg.nom || '…………………………………………………………')}${Sg.fonction ? ', ' + esc(Sg.fonction) : ''}</td></tr>
      <tr><td>Visite technique</td><td>${vt.date ? esc(frDate(vt.date)) : 'à dater'}${vt.technicien ? ', ' + esc(String(vt.technicien).replace(/\s[\u2013\u2014]\s/g, ', ')) : ''}</td></tr>
    </tbody></table></div>
    <div class="box sigbox"><div class="lab">Signature du bénéficiaire avec cachet</div><div class="fill">Fait à …………………………………………………………, le ……… / ……… / ………</div></div>
  </div>

  <h2 class="pagebreak"><span class="no">1</span>Contexte et objectifs</h2>
  <p>La présente note définit les caractéristiques techniques, le dimensionnement et l'implantation d'un système de déstratification d'air pour réduire la stratification thermique ${gradTxt}, améliorer le confort des occupants et diminuer la consommation de chauffage.</p>
  <p>Elle suit les exigences de la fiche d'opération standardisée ${esc(D.fiche || '')} (${esc(F.version || '')}), condition de l'éligibilité du projet aux certificats d'économies d'énergie. Objectifs de conception : réduire la stratification (NF EN ISO 7730), garantir un brassage suffisant (NF EN 16798), optimiser le confort et la performance énergétique.</p>

  <h2><span class="no">2</span>Données du site</h2>
  ${hmYN('Local complètement clos et chauffé', allClos)}
  ${hmYN('Chauffage par système convectif', c.pConv > 0, c.pConv > 0 ? `Puissance nominale ${fnum(c.pConv)} kW` : '')}
  ${hmYN('Chauffage par système radiatif', c.pRad > 0, c.pRad > 0 ? `Puissance nominale ${fnum(c.pRad)} kW` : '')}
  ${hmYN('Centrale de traitement d\'air (CTA)', hasCTA, hasCTA ? 'Compatibilité des flux à confirmer par le bureau d\'études' : '')}
  ${hmYN('Température de consigne en occupation ≥ 15 °C', consOk, consignes.length ? 'Consigne relevée : ' + consignes.map(v => fnum(v) + ' °C').join(', ') : 'Consigne non relevée')}
  ${gens.length ? `<h3>Générateurs de chauffage relevés</h3><table class="num"><thead><tr><th>Appareil</th><th>Cellule</th><th>Type</th><th>Nombre</th><th>Puissance unitaire</th></tr></thead><tbody>
    ${gens.map(({ g, cell }) => `<tr><td>${esc([g.designation, g.marque, g.modele].filter(Boolean).join(' '))}${g.lisible === 'non' ? ' (plaque illisible)' : ''}</td><td>${esc(cell)}</td><td>${g.type === 'rad' ? 'Radiatif' : 'Convectif'}</td><td>${esc(g.nb)}</td><td>${esc(g.valeur)} ${esc(g.unite || 'kW')}</td></tr>`).join('')}
  </tbody></table>` : ''}

  <h2><span class="no">3</span>Volumes à déstratifier</h2>
  <table class="num"><thead><tr><th>Cellule</th><th>Totalité déstratifiée</th><th>Surface nette</th><th>Hauteur</th><th>Volume</th><th>Brassage requis</th></tr></thead><tbody>
    ${rows.map(({ x, cc }) => `<tr><td>${esc(x.nom)}</td><td>Oui</td><td>${fnum(cc.surfNette, 2)} m²</td><td>${f2(cc.H)} m ${cc.H >= 5 ? '' : '<span class="st ko">&lt; 5 m</span>'}</td><td>${fnum(cc.V, 2)} m³</td><td>1 vol/h</td></tr>`).join('')}
    <tr class="tot"><td>Total</td><td></td><td>${fnum(c.Snet, 2)} m²</td><td></td><td>${fnum(c.V, 2)} m³</td><td></td></tr>
  </tbody></table>
  <p class="note">Surface nette : surface au sol moins le stockage et les surfaces exclues. Pour un local de plus de 5 m de hauteur chauffé en ${c.pConv >= c.pRad ? 'convectif' : 'radiatif'}, la référence professionnelle XPAIR/COSTIC situe le brassage entre 1 et 3 vol/h : le taux de 1 vol/h retenu garantit une température homogène en limitant la vitesse d'air en zone occupée.</p>
  ${grads.length ? `<h3>Stratification relevée</h3><table class="num"><thead><tr><th>Cellule</th><th>Température au sol</th><th>Température sous plafond</th><th>Gradient</th></tr></thead><tbody>${grads.map(g => `<tr><td>${esc(g.nom)}</td><td>${fnum(g.sol)} °C</td><td>${fnum(g.pl)} °C</td><td>${fnum(g.pl - g.sol)} °C</td></tr>`).join('')}</tbody></table>` : ''}

  <h2><span class="no">4</span>Déstratificateur retenu</h2>
  <table class="kv"><tbody>
    <tr><td>Marque et référence</td><td><b>${esc(modelKey(m))}</b>, caréné, asservi à un thermostat</td></tr>
    <tr><td>Écoulement de l'air</td><td>Vertical, de haut en bas</td></tr>
    <tr><td>Vitesse de fonctionnement retenue</td><td>Vitesse ${vitOf(D)}, choisie selon le chantier (hauteur, niveau sonore, vitesse d'air au sol)</td></tr>
    <tr><td>Débit unitaire à la vitesse retenue</td><td>${fnum(n(m.debitV1))} m³/h</td></tr>
    <tr><td>Puissance absorbée à la vitesse retenue</td><td>${fnum(n(m.puissanceV1))} W</td></tr>
    <tr><td>Hauteur d'installation (fabricant)</td><td>${esc(m.hMin || '?')} à ${esc(m.hMax || '?')} m</td></tr>
    <tr><td>Niveau sonore (fabricant)</td><td>${m.bruit !== '' && m.bruit != null ? esc(m.bruit) + ' dB(A)' : 'non renseigné'}${F.bruitMax ? ', exigence ' + (isBat ? 'BAT-TH-142' : '') + ' &lt; ' + F.bruitMax + ' dB(A) au sol' : ''}</td></tr>
  </tbody></table>
  <p>Chaque appareil est asservi à une mesure de température de l'air prise entre le déstratificateur et le plafond ou le faîtage : la sonde, en zone haute, ne déclenche le brassage que lorsque la température dépasse le seuil réglé. Les appareils fonctionnent en vitesse ${vitOf(D)}, retenue pour ce chantier, avec une vitesse d'air à 1 m du sol inférieure ou égale à 0,2 m/s.</p>
  ${c.dims.filter(d => !d.missing && d.N).length > 1 ? `<p class="note">Modèles comparés dans le catalogue, en nombre total d'appareils : ${c.dims.filter(d => !d.missing && d.N).slice(0, 5).map(d => `${esc(modelKey(d.model))} ${d.N}`).join(', ')}. Le modèle retenu est celui qui en demande le moins, sauf choix contraire dans le dossier.</p>` : ''}

  <h2><span class="no">5</span>Dimensionnement</h2>
  <div class="formula">
    <div><b>Qtot = TB × V</b>Débit nécessaire, avec TB = 1 vol/h quelle que soit la vitesse, et V le volume de la cellule</div>
    <div><b>N = E(Qtot / Qu) + 1</b>Nombre d'appareils, Qu étant le débit d'un appareil à la vitesse retenue et E la partie entière</div>
    <div><b>TBE = N × Qu / V</b>Taux de brassage effectif, à comparer au taux requis TB</div>
  </div>
  <table class="num"><thead><tr><th>Cellule</th><th>Qtot</th><th>N</th><th>TBE</th><th>N / V</th><th>Puissance</th><th></th></tr></thead><tbody>
    ${rows.map(({ x, p }) => `<tr><td>${esc(x.nom)}</td><td>${fnum(p.Q, 2)} m³/h</td><td><b>${p.N}</b></td><td>${f2(p.TBE)} vol/h</td><td>${f2(p.ratio * 1e4)}×10⁻⁴</td><td>${fnum(p.P, 3)} kW</td><td>${hmSt(p.TBE >= 1)}</td></tr>`).join('')}
    <tr class="tot"><td>Total</td><td></td><td>${s.N}</td><td></td><td></td><td>${fnum(s.P, 3)} kW</td><td></td></tr>
  </tbody></table>

  <h2><span class="no">6</span>Calepinage</h2>
  <p>Les appareils sont posés en ligne sur l'axe central de la largeur et répartis régulièrement sur la longueur : le premier à L/2N du pignon, les suivants tous les L/N. Cette disposition répartit le flux d'air de façon homogène sur toute la surface. Implantation à adapter aux obstacles relevés en visite (pont roulant, racks, éclairage).</p>
  <div class="legend"><span><svg viewBox="0 0 20 20" aria-hidden="true">${DEV_ICON(10, 10, 8)}</svg>Déstratificateur ${esc(modelKey(m))}</span><span><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M1 10H19" class="pl-axe"/></svg>Axe de pose</span><span><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2 10H18M2 6V14M18 6V14" class="pl-cote"/></svg>Cote en mètres</span></div>
  ${rows.map(({ x, cc, p }) => nddPlan(x, p.N, 0.8 * cc.H)).join('')}
  <table class="num"><thead><tr><th>Cellule</th><th>Hauteur d'aspiration 0,8 × H</th><th>Plus de 1/5 de la hauteur</th><th>Plage fabricant</th></tr></thead><tbody>
    ${rows.map(({ x, cc }) => { const hp = 0.8 * cc.H, inR = !(n(m.hMin) || n(m.hMax)) ? null : (!n(m.hMin) || hp >= n(m.hMin)) && (!n(m.hMax) || hp <= n(m.hMax)); return `<tr><td>${esc(x.nom)}</td><td>${f2(hp)} m</td><td>${hmSt(hp >= cc.H / 5)}</td><td>${hmSt(inR)}</td></tr>`; }).join('')}
  </tbody></table>

  <h2><span class="no">7</span>Conformité à la fiche ${esc(D.fiche || '')}</h2>
  <table><thead><tr><th>Exigence</th>${rows.map(({ x }) => `<th class="r">${esc(x.nom)}</th>`).join('')}</tr></thead><tbody>
    <tr><td>Hauteur sous plafond ou faîtage ≥ 5 m</td>${rows.map(({ cc }) => `<td class="r">${hmSt(cc.H >= 5)}</td>`).join('')}</tr>
    <tr><td>Local clos et chauffé</td>${rows.map(({ x }) => `<td class="r">${hmSt(x.closChauffe !== 'non')}</td>`).join('')}</tr>
    <tr><td>Totalité du volume déstratifiée à 1 vol/h minimum</td>${rows.map(({ p }) => `<td class="r">${hmSt(p.TBE >= 1)}</td>`).join('')}</tr>
    <tr><td>Consigne de chauffage ≥ 15 °C</td>${rows.map(({ x }) => `<td class="r">${hmSt(x.consigne === '' || x.consigne == null ? null : n(x.consigne) >= 15)}</td>`).join('')}</tr>
    <tr><td>Appareils carénés, asservis à une sonde en zone haute</td>${rows.map(() => `<td class="r">${hmSt(true)}</td>`).join('')}</tr>
    <tr><td>Vitesse d'air à 1 m du sol ≤ 0,2 m/s</td>${rows.map(() => `<td class="r">${hmSt(null)}</td>`).join('')}</tr>
    ${F.bruitMax ? `<tr><td>Niveau sonore au sol &lt; ${F.bruitMax} dB(A)</td>${rows.map(() => `<td class="r">${hmSt(bruitOk)}</td>`).join('')}</tr>` : ''}
  </tbody></table>
  ${c.illisible ? '<div class="notice"><b>Plaques signalétiques illisibles</b> sur au moins un générateur : joindre la fiche technique et l\'attestation de puissance.</div>' : ''}

  <h2><span class="no">8</span>Volume de certificats d'économies d'énergie</h2>
  <table class="num"><thead><tr><th>Cellule</th><th>Convectif</th><th>Radiatif</th><th>Calcul</th><th>kWh cumac</th></tr></thead><tbody>
    ${c.kwh.lines.map(l => `<tr><td>${esc(l.nom)}</td><td>${fnum(l.pConv)} kW</td><td>${fnum(l.pRad)} kW</td><td>${[l.pConv ? fnum(c.kwh.fConv) + ' × ' + fnum(l.pConv) : '', l.pRad ? fnum(c.kwh.fRad) + ' × ' + fnum(l.pRad) : ''].filter(Boolean).join(' + ')}</td><td>${fnum(l.total)}</td></tr>`).join('')}
    <tr class="tot"><td>Total</td><td>${fnum(c.pConv)} kW</td><td>${fnum(c.pRad)} kW</td><td></td><td>${fnum(c.kwh.total)}</td></tr>
  </tbody></table>
  <p class="note">Forfaits de la fiche ${esc(D.fiche || '')} en zone ${esc(T.zone || 'à renseigner')}, en kWh cumac par kW de puissance de chauffage.</p>

  <div class="two" style="margin-top:9mm">
    <div class="box sigbox"><div class="lab">Pour ${esc(E.nom || '')}</div><div class="fill">${esc(E.contact || '')}<br>Date et signature</div></div>
    <div class="box sigbox"><div class="lab">Le bénéficiaire, ${esc(C.raison || '')}</div><div class="fill">${esc(Sg.nom || '')}<br>Date, signature et cachet</div></div>
  </div>`;
  const w = window.open('', '_blank');
  w.document.write(hmDoc(`NDD provisoire ${X.num} ${C.raison || ''}`, inner, `Note de dimensionnement provisoire ${X.num}, version ${X.version}`));
  w.document.close();
}

/* Devis imprimé au gabarit doc.css (remplace la version de devis.js) */
printDevis = function () {
  const dv = D.devis, t = devisTotals(), F = comp().fin, E = S.entreprise || {}, C = D.client || {}, T = D.travaux || {}, K = D.contact || {}, Sg = D.signataire || {};
  const del = (S.delegataires || []).find(x => x.nom === D.delegataire) || {};
  const rac = Math.max(0, t.ttc - F.primeTTC);
  const rows = dv.lines.map(l => l.kind === 'cee'
    ? `<tr class="blk"><td colspan="5"><div class="t">${esc(l.titre)}</div>${l.designation ? `<div class="d">${esc(l.designation)}</div>` : ''}</td></tr>`
    : `<tr><td><div class="t">${esc(l.titre)}</div>${l.designation ? `<div class="d">${esc(l.designation)}</div>` : ''}</td><td class="r">${fnum(n(l.qte), 2)} ${esc(l.unite || '')}</td><td class="r">${euro(n(l.puHT))}</td><td class="r">${fnum(n(l.tva), 0)} %</td><td class="r">${euro(r2(n(l.qte) * n(l.puHT)))}</td></tr>`).join('');
  const ref = `<span class="num">Devis ${esc(dv.num)}</span>Date ${esc(frDate(dv.date))}<br>Référence client ${esc(D.ref || '')}<br>Fiche ${esc(D.fiche || '')}`;
  const inner = `${hmTop(ref)}
  <div class="parties">
    <div class="box"><div class="lab">Client</div><b>${esc(C.raison || '')}</b><br>${C.siret ? 'SIRET ' + esc(C.siret) + '<br>' : ''}${esc(C.siege || '')}${K.tel ? '<br>Téléphone ' + esc(K.tel) : ''}${K.email ? '<br>' + esc(K.email) : ''}${Sg.nom ? '<br>Représenté par ' + esc(Sg.nom) + (Sg.fonction ? ', ' + esc(Sg.fonction) : '') : ''}</div>
    <div class="box"><div class="lab">Adresse des travaux</div><b>${esc(C.raison || '')}</b><br>${esc(T.adresse || '')}${K.nom ? '<br>Contact sur site : ' + esc(K.nom) + (K.fonction ? ', ' + esc(K.fonction) : '') + (K.tel ? ', ' + esc(K.tel) : '') : ''}</div>
  </div>
  <table class="lines"><thead><tr><th>Désignation</th><th class="r">Quantité</th><th class="r">Prix unitaire HT</th><th class="r">TVA</th><th class="r">Total HT</th></tr></thead><tbody>${rows}</tbody></table>
  <div class="sum">
    <div class="cee"><b>Prime CEE</b>La présente offre comprend une prime d'un montant de ${euro(F.primeTTC)}, qui vous est offerte par ${esc(D.delegataire || '')}${del.siren ? ' (SIREN ' + esc(del.siren) + ')' : ''} dans le cadre de son rôle actif et incitatif, au titre du dispositif des certificats d'économies d'énergie.</div>
    <table class="totals"><tbody>
      <tr><td>Total HT</td><td>${euro(t.ht)}</td></tr>
      <tr><td>TVA</td><td>${euro(t.tva)}</td></tr>
      <tr class="ttc"><td>Total TTC</td><td>${euro(t.ttc)}</td></tr>
      <tr class="prime"><td>Prime CEE</td><td>− ${euro(F.primeTTC)}</td></tr>
      <tr class="rac"><td>Reste à charge</td><td>${euro(rac)}</td></tr>
    </tbody></table>
  </div>
  <div class="two" style="margin-top:8mm">
    <div class="box sigbox"><div class="lab">Pour ${esc(E.nom || '')}</div><div class="fill">${esc(E.contact || '')}<br>Date et signature</div></div>
    <div class="box sigbox"><div class="lab">Bon pour accord du client</div><div class="fill">Nom, prénom et fonction du signataire<br>Date, signature, cachet commercial et mention « Bon pour accord »</div></div>
  </div>`;
  const w = window.open('', '_blank'); w.document.write(hmDoc(`Devis ${dv.num} ${C.raison || ''}`, inner, `Devis ${dv.num} du ${frDate(dv.date)}`)); w.document.close();
};

function nddBE() {
  const be = findBE(D.be), c = comp(), vtUrl = (D.docs.vt || {}).url;
  const txt = `Bonjour,\n\nVous trouverez ci-dessous les éléments de la visite technique pour établir la note de dimensionnement définitive :\n\nBénéficiaire : ${D.client.raison || ''}${D.client.siret ? ' (SIRET ' + (D.travaux.siretEtab || D.client.siret) + ')' : ''}\nAdresse des travaux : ${D.travaux.adresse || ''}\nFiche : ${D.fiche || ''} · zone ${D.travaux.zone || ''}\nDossier : ${D.ref}\n\n${vtUrl ? 'Rapport de visite technique : ' + vtUrl + '\n' : ''}${D.nddInterne ? `Notre pré-dimensionnement : ${D.nddInterne.N} × ${D.nddInterne.modele} (NDD provisoire ${D.nddInterne.num}, jointe).\n` : ''}\nCellules :\n${D.cells.map((x, i) => `- ${x.nom} : ${fnum(c.cells[i].surfNette, 2)} m² net, H ${x.hFaitage || '?'} m, ${fnum(c.cells[i].pConv)} kW convectif / ${fnum(c.cells[i].pRad)} kW radiatif`).join('\n')}\n\nMerci,\n${S.entreprise.contact || ''} – ${S.entreprise.nom || ''}\n${S.entreprise.tel || ''}`;
  location.href = `mailto:${encodeURIComponent(be.email || '')}?subject=${encodeURIComponent('Note de dimensionnement – ' + (D.client.raison || D.ref) + ' – ' + (D.fiche || ''))}&body=${encodeURIComponent(txt)}`;
}

function nddCard() {
  const x = D.nddInterne, be = findBE(D.be), vtOk = !!(D.docs.vt && D.docs.vt.url);
  return `<div class="card" id="nddCard"><h2>Note de dimensionnement</h2>
    <p class="sub">Avant la signature du devis d'intéressement, générez une NDD provisoire au nom de ${esc(S.entreprise.nom || 'l\'entreprise')}. Ensuite, envoyez la visite au bureau d'études pour la NDD définitive.</p>
    ${x ? `<div class="alert ok small">NDD provisoire ${esc(x.num)}${x.version > 1 ? ' (version ' + x.version + ')' : ''} générée le ${esc(frDate(x.date))} : ${x.N} × ${esc(x.modele)}.</div>` : ''}
    <div class="row"><button class="btn p" id="nddGen">${x ? 'Regénérer la NDD provisoire' : 'Générer la NDD provisoire'}</button>
    <button class="btn s" id="nddBE">Envoyer la visite au bureau d'études${be.nom ? ' (' + esc(be.nom) + ')' : ''}</button></div>
    ${!vtOk ? '<p class="small muted" style="margin-top:8px">Le rapport de visite technique n\'est pas encore dans le dossier : le mail au bureau d\'études partira sans son lien.</p>' : ''}
    ${!be.email ? '<p class="small muted" style="margin-top:4px">Ajoutez l\'e-mail du bureau d\'études dans Paramètres pour pré-remplir le destinataire.</p>' : ''}</div>`;
}
function nddBind() { $('#nddGen').onclick = () => { printNDD(); setTimeout(() => { const el = $('#nddCard'); if (el) el.outerHTML = nddCard(), nddBind(); }, 400); }; $('#nddBE').onclick = nddBE; }

// Dans l'onglet Technique & CEE (après le choix du modèle) et dans l'onglet Documents
const _tabTech_n = tabTech;
tabTech = function () { _tabTech_n.apply(this, arguments); const t = $('#tab'); if (t && !$('#nddCard')) { t.insertAdjacentHTML('beforeend', nddCard()); nddBind(); } };
const _tabDocs_n = tabDocs;
tabDocs = function () { _tabDocs_n.apply(this, arguments); const t = $('#tab'); if (t && !$('#nddCard')) { t.insertAdjacentHTML('afterbegin', nddCard()); nddBind(); } };
