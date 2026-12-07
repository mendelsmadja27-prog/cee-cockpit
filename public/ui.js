/* Hallmark redesign (full, app screens) : tableau de bord en registre par phase, en-tête de dossier avec la frise des étapes.
   Chargé après app.js : remplace renderHome et renderDossier, garde les mêmes données, liens et identifiants (#q, #rows, data-c, onglets). */
const PHASES = [
  { k: 'avant', l: 'Avant-vente', from: 0, to: 2 },
  { k: 'vt', l: 'Visite et devis', from: 3, to: 6 },
  { k: 'travaux', l: 'Validation et travaux', from: 7, to: 9 },
  { k: 'depot', l: 'Contrôle et dépôt', from: 10, to: 12 },
  { k: 'paie', l: 'Paiement', from: 13, to: 14 }
];
const phaseOf = step => step >= STEPS.length ? null : PHASES.find(p => step >= p.from && step <= p.to);

function trackHTML(c, mini) {
  const n = STEPS.length;
  return `<div class="${mini ? 'mini' : 'track'}" role="img" aria-label="Étape ${Math.min(c.step + 1, n)} sur ${n}">${STEPS.map((s, i) => `<i class="${i < c.step ? 'done' : i === c.step ? 'cur' : ''}" title="${esc(s[1])}"></i>`).join('')}</div>`;
}
function trackFull(c) {
  const n = STEPS.length;
  return `<div class="trackwrap">${trackHTML(c)}<div class="phases" style="grid-template-columns:${PHASES.map(p => (p.to - p.from + 1) + 'fr').join(' ')}">${PHASES.map(p => `<span class="${c.step > p.to ? 'done' : c.step >= p.from && c.step <= p.to ? 'cur' : ''}">${p.l}</span>`).join('')}</div>
  <p class="trackl">${c.step < n ? `Étape ${c.step + 1} sur ${n} : <b>${esc(STEPS[c.step][1])}</b>` : '<b>Dossier terminé</b>, prime encaissée et apporteurs payés'}</p></div>`;
}

async function renderHome() {
  D = null;
  $('#app').innerHTML = `<div class="sk" aria-busy="true"><div class="sk-h"></div><div class="sk-row"></div><div class="sk-row"></div><div class="sk-row"></div></div>`;
  try { const r = await api('list'); LIST = r.dossiers || []; VTS = r.vts || []; }
  catch (e) { $('#app').innerHTML = `<div class="alert bad">Impossible de charger les dossiers : ${esc(e.message)}. Recharge la page ; si l'erreur revient, vérifie la clé d'accès.</div>`; return; }
  LIST.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  const rows = LIST.map(d => { const c = comp(d); const vt = VTS.find(v => d.vt && v.id === d.vt.id); return { d, c, vt, ph: phaseOf(c.step) }; });
  const enCours = rows.filter(r => r.c.step < STEPS.length);
  const tot = (list, k) => list.reduce((s, r) => s + k(r), 0);
  const vtNew = VTS.filter(v => v.status === 'soumise' && !LIST.find(d => d.vt && d.vt.id === v.id && d.vt.importedAt));

  const row = ({ d, c, vt }) => `<tr data-q="${esc(((d.ref || '') + ' ' + (d.client && d.client.raison || '') + ' ' + (d.travaux && d.travaux.ville || '')).toLowerCase())}" onclick="location.hash='#/d/${d.id}/client'">
    <td><a class="rowlink" href="#/d/${d.id}/client"><b>${esc(d.client && d.client.raison || '(sans nom)')}</b></a><div class="small muted">${esc(d.ref || '')}${d.travaux && d.travaux.ville ? ', ' + esc(d.travaux.ville) : ''}</div></td>
    <td><span class="pill">${esc(d.fiche || 'à choisir')}</span></td>
    <td>${c.step < STEPS.length ? esc(STEPS[c.step][1]) : 'Terminé'}${trackHTML(c, 1)}</td>
    <td>${vt ? `<span class="pill ${vt.status === 'soumise' ? 'g' : vt.status === 'en cours' ? 'w' : 'i'}">VT ${esc(vt.status)}</span>` : '<span class="muted small">pas de VT</span>'}</td>
    <td class="r num" data-l="kWh cumac">${fnum(c.kwh.total)}</td><td class="r num" data-l="Valorisation">${fmt(c.fin.valo, 0)}</td><td class="r num" data-l="Marge HT">${fmt(c.fin.marge, 0)}</td>
    <td class="r">${c.fin.alerts.length ? `<span class="pill b">${c.fin.alerts.length} alerte${c.fin.alerts.length > 1 ? 's' : ''}</span>` : ''}</td></tr>`;
  const groups = [...PHASES, { k: 'fini', l: 'Terminés' }].map(p => ({ p, list: rows.filter(r => p.k === 'fini' ? !r.ph : r.ph === p) })).filter(g => g.list.length);

  $('#app').innerHTML = `
  <div class="pagehead"><h1>Dossiers</h1>
    <div class="row"><label class="sr" for="q">Rechercher un dossier</label><input id="q" type="search" placeholder="Client, référence ou ville" autocomplete="off"><a class="btn p" href="#/new">Nouveau dossier</a></div></div>
  <dl class="figs">
    <div><dt>En cours</dt><dd class="num">${enCours.length}<small> sur ${LIST.length}</small></dd></div>
    <div><dt>Volume CEE en cours</dt><dd class="num">${fnum(tot(enCours, r => r.c.kwh.total) / 1e6, 2)} GWhc</dd></div>
    <div><dt>Valorisation en cours</dt><dd class="num">${fmt(tot(enCours, r => r.c.fin.valo), 0)}</dd></div>
    <div class="pos"><dt>Bénéfice attendu</dt><dd class="num">${fmt(tot(enCours, r => r.c.fin.nous), 0)}</dd></div>
  </dl>
  ${vtNew.length ? `<div class="alert info"><b>${vtNew.length} VT reçue${vtNew.length > 1 ? 's' : ''} à importer :</b> ${vtNew.map(v => { const d = LIST.find(x => x.id === v.dossierId); return d ? `<a href="#/d/${d.id}/vt">${esc(d.client && d.client.raison || d.ref)}</a>` : ''; }).join(', ')}</div>` : ''}
  ${enCours.length ? `<ol class="pipe" aria-label="Dossiers par phase">${PHASES.map(p => { const n = enCours.filter(r => r.ph === p).length; return `<li class="${n ? 'on' : ''}"><span class="n num">${n}</span><span>${p.l}</span></li>`; }).join('')}</ol>` : ''}
  ${LIST.length ? `<table class="ledger"><thead><tr><th>Client</th><th>Fiche</th><th>Étape</th><th>Visite</th><th class="r">kWh cumac</th><th class="r">Valorisation</th><th class="r">Marge HT</th><th class="r"><span class="sr">Alertes</span></th></tr></thead>
  <tbody id="rows">${groups.map(g => `<tr class="grp"><th colspan="8" scope="colgroup">${g.p.l}<span class="muted"> ${g.list.length} dossier${g.list.length > 1 ? 's' : ''}, ${fmt(tot(g.list, r => r.c.fin.valo), 0)}</span></th></tr>${g.list.map(row).join('')}`).join('')}</tbody></table>`
    : `<div class="empty"><h2>Aucun dossier pour l'instant</h2><p class="muted">Un dossier part du SIRET du client : l'adresse, le cadastre et les bâtiments se remplissent ensuite.</p><a class="btn p" href="#/new">Créer le premier dossier</a></div>`}`;
  if ($('#q')) $('#q').oninput = e => {
    const v = e.target.value.toLowerCase();
    $$('#rows tr[data-q]').forEach(tr => tr.classList.toggle('hide', !tr.dataset.q.includes(v)));
    $$('#rows tr.grp').forEach(g => { let n = g.nextElementSibling, any = false; while (n && !n.classList.contains('grp')) { if (!n.classList.contains('hide')) any = true; n = n.nextElementSibling; } g.classList.toggle('hide', !any); });
  };
}

function renderDossier(tab) {
  const c = comp();
  const nAl = controls(c).filter(x => x.lvl === 'bad').length;
  $('#app').innerHTML = `
  <a class="back small" href="#/">Tous les dossiers</a>
  <div class="dhead"><div class="dtitle"><h1>${esc(D.client.raison || 'Nouveau dossier')}</h1>
    <p class="meta"><b>${esc(D.ref)}</b>, ${esc(D.fiche || 'fiche à choisir')}, ${esc(D.travaux.adresse || 'adresse des travaux à saisir')}</p></div>
    <dl class="figs compact"><div><dt>kWh cumac</dt><dd class="num" data-c="hdrKwh">${fnum(c.kwh.total)}</dd></div><div class="pos"><dt>Marge HT</dt><dd class="num" data-c="hdrMarge">${fmt(c.fin.marge, 0)}</dd></div></dl></div>
  ${trackFull(c)}
  <nav class="tabs" aria-label="Sections du dossier">${TABS.map(([k, l]) => `<a href="#/d/${D.id}/${k}" class="${k === tab ? 'on' : ''}"${k === tab ? ' aria-current="page"' : ''}>${l}${k === 'controles' && nAl ? ` <span class="pill b">${nAl}</span>` : ''}</a>`).join('')}</nav>
  <div id="tab"></div>`;
  ({ client: tabClient, technique: tabTech, vt: tabVT, finances: tabFin, suivi: tabSuivi, controles: tabCtrl, documents: tabDocs }[tab] || tabClient)();
}
