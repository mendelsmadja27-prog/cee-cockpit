/* ---------- Pilotage : statuts des dossiers, fil d'actualités, tableau de bord daté, B2C / B2B, recherche globale ----------
   Statut : choisi à la main (historique dans D.statutHist) ou déduit des étapes du suivi.
   Fil d'actualités : notes saisies (D.fil) et événements tirés du dossier (étapes, tâches, VT, devis, pièces, statuts, opportunités).
   Tableau de bord : situation à une date choisie (étapes datées, statuts à cette date, événements du jour), filtre B2C / B2B. */
const STATUTS = [
  ['nouveau', 'Nouveau', 'i'], ['encours', 'En cours', ''], ['attente', 'En attente', 'w'], ['bloque', 'Bloqué', 'b'],
  ['depose', 'Déposé', 'i'], ['termine', 'Terminé', 'g'], ['perdu', 'Perdu', 'b'], ['abandonne', 'Abandonné', 'w']
];
const STATUT_LAB = Object.fromEntries(STATUTS.map(s => [s[0], s[1]]));
const STATUT_CLS = Object.fromEntries(STATUTS.map(s => [s[0], s[2]]));
const MANUELS = ['attente', 'bloque', 'perdu', 'abandonne'];
const d10 = x => String(x || '').slice(0, 10);
const stepDate = (d, k) => d10(d.suivi && d.suivi.steps && d.suivi.steps[k] && d.suivi.steps[k].date);

function stepAt(d, at) {
  const i = STEPS.findIndex(([k]) => { const v = stepDate(d, k); return !v || (at && v > at); });
  return i === -1 ? STEPS.length : i;
}
function statutAuto(d, at) {
  const i = stepAt(d, at), done = k => { const v = stepDate(d, k); return v && (!at || v <= at); };
  if (i >= STEPS.length || done('paye')) return 'termine';
  if (done('depot')) return 'depose';
  if (i <= 1) return 'nouveau';
  return 'encours';
}
// statut à une date (aujourd'hui si at vide) : dernier choix manuel daté avant, sinon déduit des étapes
function statutOf(d, at) {
  if (at && d.createdAt && d10(d.createdAt) > at) return null;
  const h = (d.statutHist || []).filter(x => !at || d10(x.date) <= at).sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const last = h.length ? h[h.length - 1].statut : (!at ? d.statut : '');
  return last && last !== 'auto' ? last : statutAuto(d, at);
}
const segOf = d => d.secteur === 'maison' || (d.client && d.client.particulier) ? 'b2c' : 'b2b';
const statutPill = s => s ? `<span class="pill ${STATUT_CLS[s] || ''}">${esc(STATUT_LAB[s] || s)}</span>` : '';

/* ---------- Événements d'un dossier ---------- */
function eventsOf(d) {
  const ev = [], add = (date, type, txt, extra) => { if (date) ev.push(Object.assign({ date: String(date), type, txt, d }, extra || {})); };
  add(d.createdAt, 'creation', 'Dossier créé' + (d.fiche ? ', fiche ' + d.fiche : ''));
  STEPS.forEach(([k, l]) => { const s = d.suivi && d.suivi.steps && d.suivi.steps[k]; if (s && s.date) add(s.date, 'etape', l, { par: s.par || s.by || '' }); });
  (d.statutHist || []).forEach(h => add(h.date, 'statut', h.statut === 'auto' ? 'Statut remis en automatique' : 'Statut : ' + (STATUT_LAB[h.statut] || h.statut), { par: h.par, note: h.note }));
  (d.taches || []).forEach(t => {
    add(t.createdAt, 'tache', `Tâche créée : ${t.titre || t.type || ''}${t.date ? ', pour le ' + frDate(t.date) : ''}`, { par: t.createdBy });
    if (t.statut === 'fait') add(t.faitLe || t.doneAt || t.updatedAt, 'tache', `Tâche faite : ${t.titre || t.type || ''}`, { par: t.faitPar || '' });
  });
  const v = d.vt || {};
  add(v.createdAt, 'vt', 'Lien de visite technique créé' + (v.assignee ? ' pour ' + v.assignee : ''));
  add(v.importedAt, 'vt', 'Visite technique importée dans le dossier');
  if (d.devis && d.devis.date) add(d.devis.date, 'devis', `Devis ${d.devis.num || ''} daté`);
  Object.entries(d.docs || {}).forEach(([k, x]) => { if (x && (x.date || x.uploadedAt)) add(x.date || x.uploadedAt, 'piece', 'Pièce reçue : ' + (((typeof DOCS !== 'undefined' && DOCS.find(y => y[0] === k)) || [])[1] || x.nom || k)); });
  (d.opps || []).forEach(o => { add(o.date, 'opp', `Opportunité détectée : ${o.fiche || ''} ${o.constat ? '(' + o.constat + ')' : ''}`, { par: o.par }); if (o.dossierRef) add(o.creeLe, 'opp', `Dossier ${o.dossierRef} créé depuis l'opportunité ${o.fiche}`); });
  (d.fil || []).forEach(x => add(x.date, x.type || 'note', x.texte, { par: x.par, manuel: x.id }));
  return ev.sort((a, b) => b.date.localeCompare(a.date));
}
const EV_LAB = { creation: 'Création', etape: 'Étape', statut: 'Statut', tache: 'Tâche', vt: 'Visite', devis: 'Devis', piece: 'Pièce', opp: 'Opportunité', note: 'Note', appel: 'Appel', mail: 'E-mail', rdv: 'Rendez-vous' };
const evWhen = s => { const t = String(s); return t.length > 10 ? new Date(t).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : frDate(t); };

/* ---------- Onglet Fil d'actualités ---------- */
function tabFil() {
  D.fil = D.fil || [];
  const ev = eventsOf(D);
  $('#tab').innerHTML = `<div class="grid2 filgrid"><div class="card"><h2>Ajouter au fil</h2>
    <label class="f">Type<select id="filT"><option value="note">Note</option><option value="appel">Appel</option><option value="mail">E-mail</option><option value="rdv">Rendez-vous</option></select></label>
    <label class="f">Texte<textarea id="filX" rows="4" placeholder="Ce qui s'est dit ou passé, la suite prévue"></textarea></label>
    <label class="f">Date<input id="filD" type="datetime-local" value="${new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16)}"></label>
    <button class="btn p" type="button" id="filAdd">Ajouter</button></div>
    <div class="card"><h2>Fil d'actualités</h2><p class="sub">${ev.length} événement${ev.length > 1 ? 's' : ''}, du plus récent au plus ancien.</p>
    <ol class="fil">${ev.map(e => `<li class="t-${e.type}"><span class="when num">${esc(evWhen(e.date))}</span><span class="k">${esc(EV_LAB[e.type] || e.type)}</span><span class="x">${esc(e.txt)}${e.note ? `<span class="muted"> : ${esc(e.note)}</span>` : ''}${e.par ? `<span class="muted small"> par ${esc(e.par)}</span>` : ''}</span>${e.manuel ? `<button class="btn s" type="button" data-fdel="${esc(e.manuel)}" aria-label="Supprimer cette note">Supprimer</button>` : ''}</li>`).join('') || '<li class="muted">Rien pour l\'instant.</li>'}</ol></div></div>`;
  $('#filAdd').onclick = () => {
    const t = $('#filX').value.trim(); if (!t) return toast('Écrivez le texte de la note');
    const dv = $('#filD').value;
    D.fil.push({ id: rid(8), date: dv ? new Date(dv).toISOString() : new Date().toISOString(), type: $('#filT').value, texte: t, par: (typeof ME !== 'undefined' && ME && ME.nom) || '' });
    dirtyD(); toast('Ajouté au fil'); tabFil();
  };
  $$('[data-fdel]').forEach(b => b.onclick = () => { if (!confirm('Supprimer cette note du fil ?')) return; D.fil = D.fil.filter(x => x.id !== b.dataset.fdel); dirtyD(); tabFil(); });
}

/* ---------- Dossier : statut dans l'en-tête et onglet Fil ---------- */
const _dossierPil = renderDossier;
renderDossier = function (tab) {
  if (typeof ME === 'undefined' || !ME) { whoami().then(() => renderDossier(tab)); return; }
  if (!isStaff()) return _dossierPil(tab);
  const isF = tab === 'fil';
  _dossierPil(isF ? 'suivi' : tab);
  const nav = $('nav.tabs');
  if (nav && !nav.querySelector('[data-fil]')) {
    const a = document.createElement('a'); a.href = `#/d/${D.id}/fil`; a.dataset.fil = '1';
    const n = (D.fil || []).length; a.innerHTML = 'Fil d\'actualités' + (n ? ` <span class="pill">${n}</span>` : '');
    const cl = [...nav.querySelectorAll('a')].find(x => x.getAttribute('href').endsWith('/client'));
    (cl || nav.firstElementChild).insertAdjacentElement('afterend', a);
    if (isF) { nav.querySelectorAll('a').forEach(x => { x.classList.remove('on'); x.removeAttribute('aria-current'); }); a.classList.add('on'); a.setAttribute('aria-current', 'page'); }
  }
  const meta = $('.dtitle .meta');
  if (meta && !$('#dStatut')) {
    const cur = D.statut && D.statut !== 'auto' ? D.statut : 'auto', auto = statutAuto(D);
    meta.insertAdjacentHTML('afterend', `<div class="dstat"><label for="dStatut" class="small muted">Statut</label> ${statutPill(statutOf(D))}
      <select id="dStatut"><option value="auto" ${cur === 'auto' ? 'selected' : ''}>Automatique (${esc(STATUT_LAB[auto])})</option>${STATUTS.map(([k, l]) => `<option value="${k}" ${cur === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <input id="dStatutN" placeholder="Motif (facultatif)" class="${MANUELS.includes(cur) ? '' : 'hide'}" value="${esc(((D.statutHist || []).slice(-1)[0] || {}).note || '')}"></div>`);
    const sel = $('#dStatut'), note = $('#dStatutN');
    sel.onchange = () => {
      D.statut = sel.value; D.statutHist = D.statutHist || [];
      D.statutHist.push({ date: new Date().toISOString(), statut: sel.value, par: ME.nom || '', note: '' });
      dirtyD(); toast('Statut : ' + (sel.value === 'auto' ? 'automatique' : STATUT_LAB[sel.value])); renderDossier(tab);
    };
    note.onchange = () => { const h = (D.statutHist || []).slice(-1)[0]; if (h) { h.note = note.value.trim(); dirtyD(); } };
  }
  if (isF) tabFil();
};

/* ---------- Accueil : tableau de bord ---------- */
const PIL = { at: '', seg: (() => { try { return localStorage.getItem('cee-seg') || 'tous'; } catch (_) { return 'tous'; } })(), st: '' };
const _homePil = renderHome;
renderHome = async function () {
  await _homePil();
  const h = location.hash.replace(/^#\/?/, '').split('/')[0];
  if (h && h !== 'home') return;
  if (typeof ME === 'undefined' || !ME || !isStaff() || !$('#rows')) return;
  pilDash();
};
function pilDash() {
  const head = $('.pagehead'); if (!head || $('#pil')) return;
  const today10 = today();
  head.insertAdjacentHTML('afterend', `<section id="pil" aria-label="Tableau de bord">
    <div class="pilbar">
      <div class="seg" role="group" aria-label="Clientèle">${[['b2c', 'B2C'], ['tous', 'Tous'], ['b2b', 'B2B']].map(([k, l]) => `<button type="button" data-seg="${k}" aria-pressed="${PIL.seg === k}">${l}</button>`).join('')}</div>
      <label class="pilat">Situation au <input type="date" id="pilAt" max="${today10}" value="${PIL.at || today10}"></label>
      <button class="btn s ${PIL.at && PIL.at !== today10 ? '' : 'hide'}" type="button" id="pilNow">Revenir à aujourd'hui</button>
    </div>
    <div id="pilTiles"></div><div id="pilFigs"></div><div id="pilBody"></div></section>`);
  const fg = $('.figs:not(.compact)'), pp = $('ol.pipe'); if (fg) $('#pilFigs').appendChild(fg); if (pp) $('#pilFigs').appendChild(pp);
  $$('[data-seg]').forEach(b => b.onclick = () => { PIL.seg = b.dataset.seg; try { localStorage.setItem('cee-seg', PIL.seg); } catch (_) { } $$('[data-seg]').forEach(x => x.setAttribute('aria-pressed', x.dataset.seg === PIL.seg)); pilApply(); });
  $('#pilAt').onchange = e => { PIL.at = e.target.value && e.target.value < today10 ? e.target.value : ''; $('#pilNow').classList.toggle('hide', !PIL.at); pilApply(); };
  $('#pilNow').onclick = () => { PIL.at = ''; $('#pilAt').value = today10; $('#pilNow').classList.add('hide'); pilApply(); };
  // repères sur chaque ligne
  $$('#rows tr[data-q]').forEach(tr => { const a = tr.querySelector('a.rowlink'); if (a) tr.dataset.id = a.getAttribute('href').split('/')[2]; tr.dataset.step0 = (tr.children[2] && tr.children[2].firstChild && tr.children[2].firstChild.textContent) || ''; });
  const q = $('#q'); if (q) q.addEventListener('input', () => setTimeout(pilApply));
  pilApply();
}
function pilApply() {
  const at = PIL.at, past = !!at, byId = Object.fromEntries(LIST.map(d => [d.id, d]));
  const inSeg = d => PIL.seg === 'tous' || segOf(d) === PIL.seg;
  const visible = LIST.filter(d => inSeg(d) && statutOf(d, at));
  const cnt = {}; visible.forEach(d => { const s = statutOf(d, at); cnt[s] = (cnt[s] || 0) + 1; });
  const qv = ($('#q') && $('#q').value || '').toLowerCase();
  $$('#rows tr[data-q]').forEach(tr => {
    const d = byId[tr.dataset.id]; if (!d) return;
    const s = statutOf(d, at), ok = inSeg(d) && s && (!PIL.st || PIL.st === s) && (!qv || tr.dataset.q.includes(qv));
    tr.classList.toggle('hide', !ok);
    const td = tr.children[0]; let p = td.querySelector('.stp'); if (!p) { td.insertAdjacentHTML('beforeend', '<div class="stp"></div>'); p = td.querySelector('.stp'); }
    p.innerHTML = statutPill(s) + (segOf(d) === 'b2c' ? ' <span class="pill">B2C</span>' : '');
    const st = tr.children[2]; if (st && st.firstChild && st.firstChild.nodeType === 3) {
      const i = stepAt(d, at); st.firstChild.textContent = past ? (i < STEPS.length ? STEPS[i][1] : 'Terminé') : tr.dataset.step0;
      const mini = st.querySelector('.mini'); if (mini) [...mini.children].forEach((x, j) => { x.className = j < i ? 'done' : j === i ? 'cur' : ''; });
    }
  });
  $$('#rows tr.grp').forEach(g => { let n = g.nextElementSibling, any = false; while (n && !n.classList.contains('grp')) { if (!n.classList.contains('hide')) any = true; n = n.nextElementSibling; } g.classList.toggle('hide', !any); });
  // chiffres en tête, recalculés sur la sélection et la date
  const enCours = visible.filter(d => !['termine', 'perdu', 'abandonne'].includes(statutOf(d, at)));
  const cs = enCours.map(d => comp(d)), sum = k => cs.reduce((s, c) => s + k(c), 0);
  const figs = $('.figs:not(.compact)');
  if (figs) figs.innerHTML = `<div><dt>En cours${past ? ' au ' + frDate(at) : ''}</dt><dd class="num">${enCours.length}<small> sur ${visible.length}</small></dd></div>
    <div><dt>Volume CEE en cours</dt><dd class="num">${fnum(sum(c => c.kwh.total) / 1e6, 2)} GWhc</dd></div>
    <div><dt>Valorisation en cours</dt><dd class="num">${fmt(sum(c => c.fin.valo), 0)}</dd></div>
    <div class="pos"><dt>Bénéfice attendu</dt><dd class="num">${fmt(sum(c => c.fin.nous), 0)}</dd></div>`;
  const pipe = $('ol.pipe');
  if (pipe && typeof PHASES !== 'undefined') pipe.innerHTML = PHASES.map(p => { const n = enCours.filter(d => { const i = stepAt(d, at); return i >= p.from && i <= p.to; }).length; return `<li class="${n ? 'on' : ''}"><span class="n num">${n}</span><span>${p.l}</span></li>`; }).join('');
  // tuiles de statut et journal du jour choisi
  const day = at || today();
  const evs = visible.flatMap(d => eventsOf(d)).filter(e => d10(e.date) === day);
  const recent = !past ? visible.flatMap(d => eventsOf(d)).filter(e => d10(e.date) < day && d10(e.date) >= new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10)).slice(0, 400).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6) : [];
  const evLi = e => `<li><span class="when num">${esc(String(e.date).length > 10 ? new Date(e.date).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '')}</span><a href="#/d/${e.d.id}/fil">${esc(e.d.client && e.d.client.raison || e.d.ref)}</a><span class="x"><span class="k">${esc(EV_LAB[e.type] || e.type)}</span> ${esc(e.txt)}</span></li>`;
  $('#pilTiles').innerHTML = `<ul class="sttiles" aria-label="Dossiers par statut">${STATUTS.map(([k, l, c]) => `<li><button type="button" data-st="${k}" aria-pressed="${PIL.st === k}" class="${cnt[k] ? '' : 'nul'} c-${c || 'n'}"><span class="n num">${cnt[k] || 0}</span>${l}</button></li>`).join('')}</ul>
    ${PIL.st ? `<p class="small">Filtre : ${statutPill(PIL.st)} <button class="btn s" type="button" id="stClr">Tous les statuts</button></p>` : ''}`;
  $('#pilBody').innerHTML = `<div class="card pilj"><h2>${past ? 'Ce qui s\'est passé le ' + frDate(at) : 'Aujourd\'hui'}</h2>
      ${evs.length ? `<ol class="fil compact">${evs.map(evLi).join('')}</ol>` : `<p class="muted">Aucun événement daté ${past ? 'ce jour-là' : 'aujourd\'hui'}.</p>`}
      ${recent.length ? `<h3>Les 7 derniers jours</h3><ol class="fil compact">${recent.map(e => evLi(e).replace('<span class="when num">', `<span class="when num">${esc(frDate(d10(e.date)))} `)).join('')}</ol>` : ''}</div>`;
  $$('[data-st]').forEach(b => b.onclick = () => { PIL.st = PIL.st === b.dataset.st ? '' : b.dataset.st; pilApply(); });
  const c = $('#stClr'); if (c) c.onclick = () => { PIL.st = ''; pilApply(); };
}

/* ---------- Recherche globale dans la barre du haut ---------- */
(function () {
  const top = $('#top'); if (!top || $('#gq')) return;
  const sp = top.querySelector('.sp');
  sp.insertAdjacentHTML('afterend', `<div class="gsearch" role="search"><label class="sr" for="gq">Rechercher un dossier</label><input id="gq" type="search" placeholder="Rechercher un dossier" autocomplete="off"><ul id="gqRes" class="hide" role="listbox"></ul></div>`);
  const b = top.querySelector(':scope > b'); if (b && !b.closest('a')) { b.setAttribute('role', 'link'); b.tabIndex = 0; b.title = 'Tableau de bord'; b.style.cursor = 'pointer'; const go = () => { location.hash = '#/'; }; b.addEventListener('click', go); b.addEventListener('keydown', e => { if (e.key === 'Enter') go(); }); }
  const inp = $('#gq'), res = $('#gqRes'); let cache = null, at = 0, idx = -1;
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const load = async () => { if (LIST.length && Date.now() - at < 6e4) return LIST; if (cache && Date.now() - at < 6e4) return cache; try { cache = (await api('list')).dossiers || []; at = Date.now(); } catch (_) { cache = LIST; } return cache; };
  const hay = d => norm([d.ref, d.client && d.client.raison, d.client && d.client.siret, d.travaux && d.travaux.adresse, d.travaux && d.travaux.ville, d.travaux && d.travaux.cp, d.contact && d.contact.nom, d.contact && d.contact.email, d.signataire && d.signataire.nom, d.fiche, d.batiment, d.devis && d.devis.num].filter(Boolean).join(' '));
  const show = async () => {
    const q = norm(inp.value.trim()); if (q.length < 2) { res.classList.add('hide'); return; }
    const words = q.split(/\s+/), L = (await load()).filter(d => { const h = hay(d); return words.every(w => h.includes(w)); }).slice(0, 12);
    idx = -1;
    res.innerHTML = L.length ? L.map(d => `<li role="option"><a href="#/d/${d.id}/client"><b>${esc(d.client && d.client.raison || '(sans nom)')}</b> ${statutPill(statutOf(d))}<span class="small muted">${esc([d.ref, d.fiche, d.travaux && d.travaux.ville].filter(Boolean).join(', '))}</span></a></li>`).join('') : '<li class="muted small vide">Aucun dossier ne correspond.</li>';
    res.classList.remove('hide');
  };
  inp.addEventListener('input', () => { clearTimeout(inp._t); inp._t = setTimeout(show, 150); });
  inp.addEventListener('focus', () => { load(); if (inp.value.trim().length > 1) show(); });
  inp.addEventListener('keydown', e => {
    const items = [...res.querySelectorAll('a')];
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!items.length) return; idx = (idx + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; items.forEach((a, i) => a.classList.toggle('on', i === idx)); }
    else if (e.key === 'Enter') { const a = items[idx < 0 ? 0 : idx]; if (a) { location.hash = a.getAttribute('href'); res.classList.add('hide'); inp.value = ''; inp.blur(); } }
    else if (e.key === 'Escape') { res.classList.add('hide'); inp.blur(); }
  });
  res.addEventListener('click', e => { if (e.target.closest('a')) { res.classList.add('hide'); inp.value = ''; } });
  document.addEventListener('mousedown', e => { if (!e.target.closest('.gsearch')) res.classList.add('hide'); });
  window.addEventListener('hashchange', () => res.classList.add('hide'));
})();

/* ---------- Styles ---------- */
document.head.insertAdjacentHTML('beforeend', `<style>
.dstat{display:flex;align-items:center;gap:var(--space-2);margin-top:var(--space-2);flex-wrap:wrap}
.dstat select{width:auto;min-width:200px}.dstat input{width:220px}
.pilbar{display:flex;align-items:center;gap:var(--space-4);flex-wrap:wrap;margin-bottom:var(--space-4)}
.seg{display:inline-flex;border:1px solid var(--color-field);border-radius:999px;overflow:hidden}
.seg button{border:0;background:var(--color-surface);padding:var(--space-2) var(--space-4);font:inherit;font-weight:650;color:var(--color-ink-2);cursor:pointer}
.seg button[aria-pressed=true]{background:var(--color-brand);color:var(--color-on-accent)}
.seg button:focus-visible,.sttiles button:focus-visible{outline:2px solid var(--color-brand);outline-offset:2px}
.pilat{display:flex;align-items:center;gap:var(--space-2);font-weight:600;font-size:14px}.pilat input{width:auto}
.sttiles{list-style:none;margin:0 0 var(--space-4);padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:var(--space-2)}
.sttiles button{width:100%;text-align:left;border:1px solid var(--color-rule);border-top:4px solid var(--color-rule);background:var(--color-surface);border-radius:var(--r-s);padding:var(--space-2) var(--space-3);font:inherit;font-size:13px;color:var(--color-ink-2);cursor:pointer;display:flex;flex-direction:column}
.sttiles .n{font-size:22px;font-weight:800;color:var(--color-ink)}
.sttiles .c-g{border-top-color:var(--color-green)}.sttiles .c-w{border-top-color:var(--color-warn-mark)}.sttiles .c-b{border-top-color:var(--color-bad)}.sttiles .c-i{border-top-color:var(--color-brand)}
.sttiles button>*{white-space:nowrap}
.sttiles button.nul{opacity:.55}.sttiles button[aria-pressed=true]{background:var(--color-brand-soft);border-color:var(--color-brand)}
.pilj{margin-bottom:var(--space-6)}.pilj h3{font-size:14px;margin:var(--space-4) 0 var(--space-2)}
.fil{list-style:none;margin:0;padding:0}
.fil li{display:grid;grid-template-columns:150px 110px minmax(0,1fr) auto;gap:var(--space-3);align-items:baseline;padding:var(--space-2) 0;border-bottom:1px solid var(--color-rule-2);font-size:14px}
.fil .when{color:var(--color-muted);font-size:13px}.fil .k{font-weight:700;font-size:13px;color:var(--color-ink-2)}
.fil li.t-note .k,.fil li.t-appel .k,.fil li.t-mail .k,.fil li.t-rdv .k{color:var(--color-brand)}
.fil.compact li{grid-template-columns:120px 220px minmax(0,1fr)}.fil.compact .x .k{margin-right:6px}
.filgrid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:var(--space-4);align-items:start}
.stp{margin-top:4px;display:flex;gap:4px}
.gsearch{position:relative;margin-right:var(--space-3)}
.gsearch input{width:200px;padding:var(--space-2) var(--space-3)}
#gqRes{position:absolute;right:0;top:calc(100% + 6px);width:380px;max-height:420px;overflow:auto;list-style:none;margin:0;padding:6px 0;background:var(--color-surface);border-radius:10px;box-shadow:0 12px 32px rgba(15,42,67,.18);z-index:50}
#gqRes a{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center;padding:8px 12px;color:var(--color-ink);text-decoration:none}
#gqRes a:hover,#gqRes a.on{background:var(--color-brand-soft)}#gqRes .small{width:100%}#gqRes .vide{padding:8px 12px}
@media (max-width:900px){.sttiles{grid-template-columns:repeat(4,minmax(0,1fr))}.filgrid{grid-template-columns:1fr}.fil li,.fil.compact li{grid-template-columns:1fr}.gsearch input{width:150px}#gqRes{width:300px}}
</style>`);
