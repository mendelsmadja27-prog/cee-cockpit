/* Compteurs du site (PRM électricité, PCE gaz), gestionnaires de réseau de la commune (Agence ORE)
   et autorisation du client pour accéder à ses données de consommation (tiers autorisé). */
(function () {
  let BUSY = '';
  const keyOf = t => t && t.lat && t.lon ? (+t.lat).toFixed(3) + '|' + (+t.lon).toFixed(3) : '';
  const cpt = () => { const t = D.travaux = D.travaux || {}; return t.compteurs = t.compteurs || {}; };
  const STATUTS = [['', 'À faire'], ['envoyee', 'Envoyée au client'], ['signee', 'Signée'], ['refusee', 'Refusée']];
  const DONNEES = [['conso', 'Consommations journalières, mensuelles et annuelles, index et historiques'], ['fines', 'Données fines : courbe de charge, puissances maximales atteintes'], ['contrat', 'Données techniques et contractuelles du point de livraison (puissance souscrite, tarif, calendrier)']];
  const nums = s => String(s || '').split(/[\s,;/]+/).map(x => x.replace(/\s/g, '')).filter(Boolean);
  const okPRM = x => /^\d{14}$/.test(x), okPCE = x => /^(\d{14}|GI\d{6})$/i.test(x);
  const addM = (iso, m) => { const d = new Date(iso); if (isNaN(d)) return null; d.setMonth(d.getMonth() + m); return d; };

  async function grdCheck(force) {
    const t = D && D.travaux, key = keyOf(t); if (!key) return;
    const c = cpt(); if (!force && c.grd && c.grd.key === key) return;
    if (BUSY === key) return; BUSY = key;
    try { const r = await lookup('grd', { lat: t.lat, lon: t.lon }); c.grd = Object.assign(r, { key }); delete c.grdErr; dirtyD(); }
    catch (e) { c.grdErr = String(e.message || e); }
    finally { BUSY = ''; if (D && D.travaux === t) cptPut(true); }
  }

  function grdList(L, en) {
    if (!L || !L.length) return `<p class="small muted" style="margin:0">${en === 'gaz' ? 'Pas de réseau de gaz naturel recensé dans la commune.' : 'Aucun distributeur recensé.'}</p>`;
    return L.map(g => `<div class="cpt-grd"><div><b>${esc(g.nom)}</b> ${g.api ? `<span class="pill g">accès par API</span>` : '<span class="pill">distributeur local</span>'}</div>
      <div class="small muted">${[g.tel, g.web ? `<a href="${esc(g.web)}" target="_blank" rel="noopener">${esc(g.web.replace(/^https?:\/\//, '').replace(/\/$/, ''))}</a>` : '', g.contact ? `<a href="mailto:${esc(g.contact)}">${esc(g.contact)}</a>` : ''].filter(Boolean).join(' · ')}</div>
      <div class="small">${esc(g.note)}</div></div>`).join('');
  }

  function cptCard(d) {
    const t = d.travaux || {}, c = t.compteurs || {}, g = c.grd, key = keyOf(t), a = c.autorisation || {};
    const prm = nums(c.prm), pce = nums(c.pce), badP = prm.filter(x => !okPRM(x)), badG = pce.filter(x => !okPCE(x));
    const fin = a.statut === 'signee' && a.date ? addM(a.date, +a.duree || 36) : null, expire = fin && fin < new Date();
    const ds = a.donnees || ['conso', 'fines', 'contrat'];
    const head = `<div class="row"><h2 style="flex:1">Compteurs et accès aux consommations</h2>${key ? '<button class="btn s" type="button" id="cptRe">Actualiser</button>' : ''}</div>`;
    const grdHtml = !key ? '<div class="alert info small">Renseignez l\'adresse du site pour trouver ses gestionnaires de réseau.</div>'
      : !g || g.key !== key ? (c.grdErr ? `<div class="alert warn small" data-nogo="1">Gestionnaires de réseau indisponibles : ${esc(c.grdErr)}</div>` : '<p class="small muted">Recherche des gestionnaires de réseau de la commune…</p>')
      : `<div class="cpt-two"><div><h3>Électricité</h3>${grdList(g.elec, 'elec')}</div><div><h3>Gaz naturel</h3>${grdList(g.gaz, 'gaz')}</div></div>
         ${g.elec && g.elec.length > 1 || g.gaz && g.gaz.length > 1 ? '<p class="small muted" style="margin:var(--space-2) 0 0">Plusieurs gestionnaires se partagent la commune : celui du site est indiqué sur la facture d\'énergie.</p>' : ''}`;
    return `<div class="card" id="cptCard">${head}
      ${g && g.key === key && g.commune ? `<p class="small muted" style="margin:0 0 var(--space-2)">Commune de ${esc(g.commune)} (${esc(g.insee)}).</p>` : ''}
      ${grdHtml}
      <h3 style="margin-top:var(--space-4)">Numéros des compteurs</h3>
      <div class="cpt-two">
        <label>PRM électricité<input data-cpt="prm" inputmode="numeric" value="${esc(c.prm || '')}" placeholder="ex. 01234567890123"><span class="small muted">14 chiffres, sur la facture d'électricité (aussi appelé PDL). Plusieurs compteurs : séparez par une virgule.</span></label>
        <label>PCE gaz<input data-cpt="pce" value="${esc(c.pce || '')}" placeholder="ex. 12345678901234"><span class="small muted">14 chiffres ou GI suivi de 6 chiffres, sur la facture de gaz. Plusieurs compteurs : séparez par une virgule.</span></label>
      </div>
      ${badP.length || badG.length ? `<div class="alert warn small">${badP.length ? `PRM à vérifier : ${esc(badP.join(', '))} (14 chiffres attendus). ` : ''}${badG.length ? `PCE à vérifier : ${esc(badG.join(', '))} (14 chiffres, ou GI suivi de 6 chiffres).` : ''}</div>` : ''}
      <h3 style="margin-top:var(--space-4)">Autorisation du client</h3>
      <p class="small" style="margin:0 0 var(--space-2)">Pour récupérer les consommations auprès des gestionnaires de réseau, le client autorise ${esc(S.entreprise.nom || 'l\'entreprise')} à y accéder. Conservez l'autorisation signée : les gestionnaires de réseau peuvent la demander lors de leurs contrôles.</p>
      ${(() => { const T = titulaire(D); return `<div class="grid g3">
        <label>Titulaire du contrat d'énergie<select data-cptt="type"><option value="pro"${T.type === 'pro' ? ' selected' : ''}>Entreprise ou organisme</option><option value="part"${T.type === 'part' ? ' selected' : ''}>Particulier</option></select></label>
        ${T.type === 'part' ? `<label>Occupation du logement<select data-cptt="occupation"><option value="occupant"${!T.loue ? ' selected' : ''}>Propriétaire occupant</option><option value="locataire"${T.loue ? ' selected' : ''}>Locataire</option></select></label>
        <label>${T.loue ? 'Nom et prénom du locataire' : 'Nom et prénom'}<input data-cptt="nom" value="${esc(T.nom)}"></label>
        <label>E-mail<input type="email" data-cptt="email" value="${esc(T.email)}"></label>
        <label>Téléphone<input type="tel" data-cptt="tel" value="${esc(T.tel)}"></label>` : ''}
      </div>${T.type === 'part' && T.loue ? '<div class="alert info small">Logement loué : c\'est le locataire, titulaire des contrats d\'électricité et de gaz, qui signe l\'autorisation, pas le propriétaire.</div>' : ''}`; })()}
      <div class="grid g3">
        <label>Statut<select data-cpta="statut">${STATUTS.map(([v, l]) => `<option value="${v}"${(a.statut || '') === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
        <label>Date de signature<input type="date" data-cpta="date" value="${esc(a.date || '')}"></label>
        <label>Durée de l'autorisation<select data-cpta="duree">${[12, 24, 36].map(m => `<option value="${m}"${(+a.duree || 36) === m ? ' selected' : ''}>${m} mois</option>`).join('')}</select></label>
      </div>
      <fieldset class="cpt-ds"><legend class="small">Données demandées</legend>${DONNEES.map(([k, l]) => `<label class="chk"><input type="checkbox" data-cptd="${k}"${ds.includes(k) ? ' checked' : ''}> ${l}</label>`).join('')}</fieldset>
      ${fin ? `<div class="alert ${expire ? 'warn' : 'ok'} small">${expire ? 'Autorisation expirée depuis le ' : 'Autorisation valable jusqu\'au '}${esc(fin.toLocaleDateString('fr-FR'))}.</div>` : ''}
      ${!prm.length && !pce.length ? '<div class="alert info small">Ajoutez au moins un numéro de compteur : il doit figurer sur l\'autorisation.</div>' : ''}
      <div class="row" style="margin-top:var(--space-2);gap:var(--space-2)"><button class="btn" type="button" id="cptPrint">Générer l'autorisation à signer</button><span class="small muted">Une fois signée, déposez-la dans les documents du site et passez le statut à « Signée ».</span></div>
      ${g && g.key === key ? `<p class="small muted" style="margin-top:var(--space-2)">Source : ${esc(g.source)}.</p>` : ''}
    </div>`;
  }

  function cptPut(replace) {
    if (!D || curTab() !== 'client') { const o = $('#cptCard'); if (o && curTab() !== 'client') o.remove(); return; }
    const old = $('#cptCard'); if (old && !replace) return;
    if (old && old.contains(document.activeElement) && document.activeElement.matches('input:not([type=checkbox]),select')) return; // ne pas couper une saisie en cours
    const y = scrollY, h = cptCard(D);
    if (old) old.outerHTML = h;
    else { const anchor = $('#djuCard') || $('#qpvCard'), adr = $('#qAdr'), host = anchor || (adr && adr.closest('.card')); if (host) host.insertAdjacentHTML('afterend', h); else { const tab = $('#tab'); if (!tab) return; tab.insertAdjacentHTML('beforeend', h); } }
    bind(); scrollTo(0, y);
    const t = D.travaux || {}, key = keyOf(t), c = t.compteurs || {};
    if (key && (!c.grd || c.grd.key !== key) && !c.grdErr) grdCheck();
  }

  function bind() {
    const card = $('#cptCard'); if (!card) return;
    const re = $('#cptRe'); if (re) re.onclick = () => { const c = cpt(); c.grd = null; delete c.grdErr; cptPut(true); grdCheck(true); };
    card.querySelectorAll('[data-cpt]').forEach(i => { i.oninput = () => { cpt()[i.dataset.cpt] = i.value; dirtyD(); }; i.onchange = () => { cpt()[i.dataset.cpt] = i.value.trim(); dirtyD(); i.blur(); cptPut(true); }; });
    card.querySelectorAll('[data-cpta]').forEach(i => { i.onchange = () => { const c = cpt(); c.autorisation = c.autorisation || {}; c.autorisation[i.dataset.cpta] = i.value; if (i.dataset.cpta === 'statut' && i.value === 'signee' && !c.autorisation.date) c.autorisation.date = today(); dirtyD(); i.blur(); cptPut(true); }; });
    card.querySelectorAll('[data-cptd]').forEach(i => { i.onchange = () => { const c = cpt(); c.autorisation = c.autorisation || {}; const s = new Set(c.autorisation.donnees || DONNEES.map(x => x[0])); i.checked ? s.add(i.dataset.cptd) : s.delete(i.dataset.cptd); c.autorisation.donnees = DONNEES.map(x => x[0]).filter(k => s.has(k)); dirtyD(); }; });
    card.querySelectorAll('[data-cptt]').forEach(i => { const k = i.dataset.cptt, save = () => { const c = cpt(); c.autorisation = c.autorisation || {}; const T = c.autorisation.titulaire = c.autorisation.titulaire || {}; if (!T.type) T.type = titulaire(D).type; T[k] = i.value.trim(); dirtyD(); }; if (i.tagName === 'SELECT') i.onchange = () => { save(); i.blur(); cptPut(true); }; else { i.oninput = save; i.onchange = save; } });
    const pr = $('#cptPrint'); if (pr) pr.onclick = () => printAutorisation();
  }

  // titulaire du contrat d'énergie : entreprise ou particulier (locataire si le logement est loué)
  function titulaire(d) {
    const a = ((d.travaux || {}).compteurs || {}).autorisation || {}, T = a.titulaire || {}, m = d.menage || {};
    const type = T.type || (d.secteur === 'maison' ? 'part' : 'pro');
    const loue = T.occupation ? T.occupation === 'locataire' : m.statut === 'bailleur';
    const src = d.secteur === 'maison' ? (loue ? m.locataire : m.proprietaire) || {} : {};
    return { type, loue, nom: T.nom || src.nom || (type === 'part' && !loue ? (d.client || {}).raison || '' : ''), email: T.email || '', tel: T.tel || '' };
  }

  function printAutorisation() {
    const E = S.entreprise, t = D.travaux || {}, c = t.compteurs || {}, a = c.autorisation || {}, g = c.grd || {};
    const prm = nums(c.prm), pce = nums(c.pce), ds = a.donnees || DONNEES.map(x => x[0]), duree = +a.duree || 36;
    const gn = L => (L || []).map(x => x.nom).join(' ou ') || '……………………';
    const rows = [...prm.map(x => ['Électricité', 'PRM ' + x, gn(g.elec)]), ...pce.map(x => ['Gaz naturel', 'PCE ' + x, gn(g.gaz)])];
    const C = D.client || {}, Sg = D.signataire || {}, dots = '……………………………………', T = titulaire(D), part = T.type === 'part';
    const body = `<div class="hd"><div><b>${esc(E.nom || '')}</b><br>${esc(E.adresse || '')}<br>SIRET ${esc(E.siret || '')}</div><div style="text-align:right">${D.ref ? 'Dossier ' + esc(D.ref) + '<br>' : ''}Édité le ${new Date().toLocaleDateString('fr-FR')}</div></div>
      <h1>Autorisation de communication à un tiers des données de consommation d'électricité et de gaz</h1>
      <h2>1. Le titulaire ${part ? 'des contrats d\'énergie du logement' : 'des points de livraison'}</h2>
      ${part ? `<table class="kv"><tr><td>Nom et prénom</td><td><b>${esc(T.nom || dots)}</b></td></tr><tr><td>Qualité</td><td>${T.loue ? 'Locataire du logement' : 'Propriétaire occupant du logement'}, titulaire des contrats d'électricité et de gaz</td></tr><tr><td>Adresse du logement</td><td>${esc(t.adresse || dots)}</td></tr><tr><td>E-mail</td><td>${esc(T.email || dots)}</td></tr><tr><td>Téléphone</td><td>${esc(T.tel || dots)}</td></tr></table>` : `<table class="kv"><tr><td>Raison sociale</td><td><b>${esc(C.raison || dots)}</b></td></tr><tr><td>SIRET</td><td>${esc(t.siretEtab || C.siret || dots)}</td></tr><tr><td>Représenté par</td><td>${esc(Sg.nom || dots)}${Sg.fonction ? ', ' + esc(Sg.fonction) : ''}</td></tr><tr><td>Adresse du site</td><td>${esc(t.adresse || dots)}</td></tr></table>`}
      <h2>2. Le tiers autorisé</h2>
      <table class="kv"><tr><td>Raison sociale</td><td><b>${esc(E.nom || '')}</b></td></tr><tr><td>SIRET</td><td>${esc(E.siret || '')}</td></tr><tr><td>Adresse</td><td>${esc(E.adresse || '')}</td></tr><tr><td>Contact</td><td>${esc([E.contact, E.tel, E.email].filter(Boolean).join(' · '))}</td></tr></table>
      <h2>3. Points de livraison concernés</h2>
      <table class="t3"><thead><tr><th>Énergie</th><th>Identifiant du compteur</th><th>Gestionnaire de réseau</th></tr></thead><tbody>
      ${rows.length ? rows.map(r => `<tr><td>${esc(r[0])}</td><td><b>${esc(r[1])}</b></td><td>${esc(r[2])}</td></tr>`).join('') : `<tr><td>Électricité</td><td>PRM ${dots}</td><td>${esc(gn(g.elec))}</td></tr><tr><td>Gaz naturel</td><td>PCE ${dots}</td><td>${esc(gn(g.gaz))}</td></tr>`}
      </tbody></table>
      <h2>4. Données concernées</h2>
      <p>Le titulaire autorise le tiers à demander et à recevoir des gestionnaires de réseau de distribution, pour les points de livraison ci-dessus :</p>
      <ul>${DONNEES.filter(x => ds.includes(x[0])).map(x => `<li>${esc(x[1])}</li>`).join('')}</ul>
      <p>Cette autorisation porte sur l'historique disponible auprès du gestionnaire de réseau et sur les données produites pendant sa durée de validité.</p>
      <h2>5. Finalité</h2>
      <p>Les données sont utilisées uniquement pour l'étude énergétique du ${part ? 'logement' : 'site'}, le dimensionnement des équipements proposés${/^BAR-(EQ-115|SE-106)$/.test(D.fiche || '') ? ', le suivi et l\'affichage des consommations du ménage' : ''} et la constitution des dossiers de certificats d'économies d'énergie (CEE) qui s'y rapportent. Elles ne sont ni vendues ni cédées à des tiers, sauf aux organismes qui instruisent ou contrôlent ces dossiers.</p>
      <h2>6. Durée et révocation</h2>
      <p>La présente autorisation est donnée pour <b>${duree} mois</b> à compter de sa signature. Le titulaire peut la retirer à tout moment, par écrit adressé au tiers. Il peut aussi demander au gestionnaire de réseau la liste des tiers autorisés et mettre fin à leur accès.</p>
      <h2>7. Déclarations</h2>
      <p>${part ? 'Le signataire déclare être le titulaire des contrats d\'électricité et de gaz des points de livraison ci-dessus.' : 'Le signataire déclare être habilité à représenter le titulaire des contrats d\'accès au réseau des points de livraison ci-dessus.'} Le tiers conserve la présente autorisation et la présente à tout gestionnaire de réseau qui en fait la demande. Conformément au règlement général sur la protection des données, le titulaire peut accéder aux données le concernant et en demander la rectification auprès du tiers.</p>
      <p>Fait à ……………………………, le …… / …… / 20……</p>
      <div class="sig2"><div>${part ? `Le titulaire<br>${esc(T.nom || '')}<br>Signature précédée de la mention « Lu et approuvé »` : `Le titulaire – ${esc(C.raison || '')}<br>${esc(Sg.nom || '')}${Sg.fonction ? ', ' + esc(Sg.fonction) : ''}<br>Signature et cachet`}</div><div>Le tiers autorisé – ${esc(E.nom || '')}<br>${esc(E.contact || '')}<br>Signature</div></div>`;
    const w = window.open('', '_blank'); if (!w) return alert('Autorisez l\'ouverture des fenêtres pour ce site.');
    w.document.write(`<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Autorisation d'accès aux données – ${esc((part ? T.nom : C.raison) || D.ref || '')}</title><style>
    body{font-family:Helvetica,Arial,sans-serif;font-size:10.5pt;color:#17212b;max-width:190mm;margin:10mm auto;line-height:1.4}
    h1{font-size:14.5pt;margin:14px 0 10px;color:#0f3b5f}h2{font-size:11pt;margin:14px 0 4px;color:#0f3b5f}p,ul{margin:4px 0}
    .hd{display:flex;justify-content:space-between;gap:16px;font-size:9pt;border-bottom:2px solid #0f3b5f;padding-bottom:8px}
    table{width:100%;border-collapse:collapse;margin:4px 0}td,th{padding:4px 6px;border-bottom:1px solid #dde3ea;text-align:left;font-size:10pt;vertical-align:top}
    th{background:#0f3b5f;color:#fff;font-size:9pt}.kv td:first-child{width:30%;color:#647182}
    .sig2{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:18px}.sig2 div{border:1px solid #bbb;border-radius:8px;padding:8px;min-height:90px;font-size:9.5pt}
    .pb{position:fixed;top:10px;right:10px}@media print{.pb{display:none}body{margin:0 auto}}
    </style></head><body><button class="pb" onclick="print()">Imprimer / PDF</button>${body}</body></html>`);
    w.document.close();
    const cc = cpt(); cc.autorisation = cc.autorisation || {}; if (!cc.autorisation.statut) { cc.autorisation.genereeLe = today(); dirtyD(); }
  }
  window.cptPut = cptPut; window.printAutorisation = printAutorisation;

  // même accroche que la carte DJU : suit l'affichage de la carte QPV (adresse du site)
  const _qp = window.qpvPut;
  if (typeof _qp === 'function') window.qpvPut = qpvPut = function () { const r = _qp.apply(this, arguments); try { cptPut(arguments[0]); } catch (_) { } return r; };

  // ligne dans l'onglet Documents
  if (typeof tabDocs === 'function') {
    const _td = tabDocs;
    tabDocs = function () { const r = _td.apply(this, arguments); try { const card = [...document.querySelectorAll('#tab .card')].find(c => /Documents générés/.test((c.querySelector('h2') || {}).textContent || '')), tb = card && card.querySelector('tbody'); if (tb) tb.insertAdjacentHTML('beforeend', `<tr><td><b>Autorisation d'accès aux données de consommation</b><div class="small muted">À faire signer au client pour récupérer ses consommations d'électricité et de gaz auprès des gestionnaires de réseau. Compteurs à renseigner dans Site &amp; travaux.</div></td><td class="r"><button class="btn" onclick="printAutorisation()">Ouvrir</button></td></tr>`); } catch (_) { } return r; };
  }

  document.head.insertAdjacentHTML('beforeend', `<style>
#cptCard h3{margin:0 0 var(--space-2);font-size:15px}
.cpt-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--space-4)}
.cpt-grd{padding:var(--space-2) 0;border-top:1px solid var(--color-rule-2);display:grid;gap:2px}.cpt-grd:first-of-type{border-top:0;padding-top:0}
.cpt-two>label{display:grid;gap:var(--space-1);align-content:start}
.cpt-grd a{overflow-wrap:anywhere}
.cpt-ds{border:0;padding:0;margin:var(--space-3) 0 0;display:grid;gap:var(--space-1)}.cpt-ds legend{margin-bottom:var(--space-1)}
.cpt-ds .chk{display:flex;gap:var(--space-2);align-items:flex-start;font-weight:400}
@media (max-width:48rem){.cpt-two{grid-template-columns:minmax(0,1fr)}}
</style>`);
})();
