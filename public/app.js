/* Espace bureau – dossiers CEE déstratification */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const { n, fmt, fnum, FICHES } = CEE;
const today = () => new Date().toISOString().slice(0, 10);
const frDate = d => d ? new Date(d).toLocaleDateString('fr-FR') : '';
const rid = (k = 16) => { const a = new Uint8Array(k); crypto.getRandomValues(a); return [...a].map(x => 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x % 56]).join(''); };
function getP(o, p) { return p.split('.').reduce((x, k) => x == null ? x : x[k], o); }
function setP(o, p, v) { const ks = p.split('.'); let x = o; ks.slice(0, -1).forEach((k, i) => { if (x[k] == null) x[k] = /^\d+$/.test(ks[i + 1]) ? [] : {}; x = x[k]; }); x[ks[ks.length - 1]] = v; }
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 2800); }

let KEY = localStorage.getItem('cee-key') || '';
let S = null, LIST = [], VTS = [], D = null, VTDATA = null;
let saveT = null, saveST = null;

/* ---------- API ---------- */
// envoi d'un fichier joint, en plusieurs morceaux s'il est lourd (40 Mo max)
async function upFile(file, name, dossierId) {
  if (file.size > 40e6) throw new Error(file.name + ' : trop lourd (40 Mo max)');
  const dataUrl = await new Promise((ok, ko) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = () => ko(new Error('Lecture du fichier impossible')); fr.readAsDataURL(file); });
  const b64 = dataUrl.slice(dataUrl.indexOf(',') + 1), PART = 4 * Math.ceil(700 * 1024 / 3) * 4, n = Math.max(1, Math.ceil(b64.length / PART));
  let fid = '', url = '';
  for (let i = 0; i < n; i++) {
    const r = await api('upload-part', { body: { fid, i, part: b64.slice(i * PART, (i + 1) * PART), last: i === n - 1, name: name || file.name, type: file.type || 'application/octet-stream', size: file.size, dossierId: dossierId || (D && D.id) || '' } });
    fid = r.fid; url = r.url;
    if (n > 2 && typeof toast === 'function') toast(`Envoi de ${file.name} : ${Math.round((i + 1) / n * 100)} %`);
  }
  return url;
}
async function api(action, opts = {}) {
  const q = new URLSearchParams(Object.assign({ action }, opts.q || {}));
  const r = await fetch('/api/data?' + q, { method: opts.body ? 'POST' : 'GET', headers: { 'x-key': KEY, 'Content-Type': 'application/json' }, body: opts.body ? JSON.stringify(opts.body) : undefined });
  const d = await r.json().catch(() => ({}));
  if (r.status === 401) { showLogin('Clé d\'accès refusée'); throw new Error('401'); }
  if (!r.ok) throw new Error(d.error || 'Erreur serveur');
  return d;
}
async function lookup(type, q) {
  const r = await fetch('/api/lookup?' + new URLSearchParams(Object.assign({ type }, q)), { headers: { 'x-key': KEY } });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'Recherche indisponible');
  return d;
}

/* ---------- Paramètres par défaut ---------- */
const DEFAULT_SETTINGS = {
  entreprise: { nom: 'INERTIUM', siret: '90848039500023', tva: 'FR90908480395', adresse: '59 rue de Ponthieu, 75008 Paris', contact: 'Mendel', tel: '07 69 86 71 26', email: 'm.smadja@inertium-groupe.com', prefixe: 'INT' },
  delegataires: [{ nom: 'ACE ENERGIE', siren: '848595336', prixMWh: 7.6, plancherPct: 50, attestationPuissance: true, delaiPaiement: 15, contact: '', email: '' }],
  bes: [{ nom: 'AUDIT VISION', siret: '98251164400014', qualifs: '1905, 1407, 1717', prix: 450, email: '', tel: '' }],
  techniciens: [{ nom: 'Nabil', type: 'interne', tel: '', email: '', zone: '' }],
  apporteurs: [],
  poseurs: [{ nom: 'SEPTECH', na: true, tel: '', email: '' }],
  catalogue: [
    { marque: 'Teddington', modele: 'ONSEN-DS3', debitV1: 1220, puissanceV1: 48, hMin: 3, hMax: 8, bruit: 44, prix: '', actif: true, note: 'Bruit < 45 dB(A) selon fiche' },
    { marque: 'Teddington', modele: 'ONSEN-DS7', debitV1: 3400, puissanceV1: 245, hMin: 6, hMax: 15, bruit: 44, prix: 431.41, actif: true, note: 'Bruit < 45 dB(A) à 7 m selon fiche ; offre n° 41177834' },
    { marque: 'Axelair', modele: 'DS4000', debitV1: '', puissanceV1: 165, hMin: 4, hMax: 7, bruit: 42, prix: '', actif: true, note: 'Débit maxi 3 600 m³/h : débit vitesse 1 à obtenir du fournisseur ; variateur SX550 conseillé' },
    { marque: 'Axelair', modele: 'DS6000', debitV1: '', puissanceV1: 100, hMin: 5, hMax: 9, bruit: 41, prix: '', actif: true, note: 'Débit maxi 5 500 m³/h : débit vitesse 1 à obtenir' },
    { marque: 'Axelair', modele: 'DS8000', debitV1: '', puissanceV1: 184, hMin: 7, hMax: 11, bruit: 44, prix: '', actif: true, note: 'Débit maxi 7 200 m³/h : débit vitesse 1 à obtenir' },
    { marque: 'Exeltec', modele: 'CEC4F 2800', debitV1: '', puissanceV1: '', hMin: 4, hMax: 6, bruit: 46, prix: '', actif: true, note: 'Débit 2 800 m³/h (vitesse à confirmer) ; 46 dB(A) à 5 m en Q=2' },
    { marque: 'Exeltec', modele: 'CEC4F 4320', debitV1: '', puissanceV1: '', hMin: 5, hMax: 8, bruit: 48, prix: '', actif: true, note: 'Débit 4 467 m³/h (vitesse à confirmer)' },
    { marque: 'Exeltec', modele: 'CEC4F 6400', debitV1: '', puissanceV1: '', hMin: 7, hMax: 10, bruit: 50, prix: '', actif: true, note: 'Débit 6 400 m³/h (vitesse à confirmer)' },
    { marque: 'Exeltec', modele: 'CEC4F 9300', debitV1: '', puissanceV1: '', hMin: 9, hMax: 13, bruit: 52, prix: '', actif: true, note: 'Débit 9 300 m³/h (vitesse à confirmer)' }
  ]
};

const STEPS = [
  ['qualif', 'Qualification'], ['preaudit', 'Pré-audit / pré-devis envoyé'], ['engage', 'Pré-devis signé : client engagé'],
  ['vtplan', 'VT planifiée'], ['vtrecue', 'VT reçue'], ['ndd', 'NDD reçue du bureau d\'études'], ['devis', 'Devis définitif émis'],
  ['prevalid', 'Pré-validation délégataire OK'], ['go', 'Go travaux'], ['travaux', 'Travaux réalisés + PV'],
  ['cofrac', 'Contrôle COFRAC satisfaisant'], ['depot', 'Dépôt du dossier validé'], ['facture', 'Facture envoyée au délégataire'],
  ['paye', 'Prime encaissée'], ['apporteurs', 'Apporteurs payés']
];
const DOCS = [
  ['kbis', 'Kbis du client', 'avant'], ['vt', 'Rapport de visite technique', 'avant'], ['ndd', 'NDD signée (bureau d\'études + bénéficiaire)', 'avant'],
  ['devis', 'Devis (même non signé)', 'avant'], ['ftchauffage', 'Fiche technique du chauffage existant', 'avant', 'illisible'], ['attestPuiss', 'Attestation de puissance signée', 'avant', 'illisible'],
  ['devisSigne', 'Devis signé', 'apres'], ['facture', 'Facture', 'apres'], ['ah', 'Attestation sur l\'honneur (installateur + client)', 'apres'],
  ['pv', 'PV de fin de travaux', 'apres'], ['cofrac', 'Rapport COFRAC satisfaisant', 'apres']
];
const TYPOLOGIES = ['Industrie – atelier de fabrication', 'Industrie – usinage / mécanique', 'Industrie – logistique process', 'Tertiaire – commerce / grande surface', 'Tertiaire – équipement sportif / gymnase', 'Tertiaire – entrepôt chauffé', 'Tertiaire – salle polyvalente / ERP', 'Autre'];

/* ---------- Auth ---------- */
function showLogin(err) {
  $('#top').classList.add('hide');
  $('#app').innerHTML = `<div class="card login"><h2>Espace bureau</h2><p class="sub">Saisis la clé d'accès de l'outil.</p>${err ? `<div class="alert bad">${esc(err)}</div>` : ''}<label class="f">Clé d'accès<input id="k" type="password" autocomplete="current-password"></label><div class="row" style="margin-top:10px"><button class="btn p" id="go">Entrer</button></div></div>`;
  $('#go').onclick = async () => { KEY = $('#k').value.trim(); localStorage.setItem('cee-key', KEY); boot(); };
  $('#k').onkeydown = e => { if (e.key === 'Enter') $('#go').click(); };
}
$('#logout').onclick = e => { e.preventDefault(); localStorage.removeItem('cee-key'); KEY = ''; showLogin(); };

async function boot() {
  if (!KEY) return showLogin();
  try { await api('ping'); } catch (e) { return; }
  $('#top').classList.remove('hide');
  S = await api('settings');
  if (!S) { S = JSON.parse(JSON.stringify(DEFAULT_SETTINGS)); await api('settings', { body: S }); }
  for (const k of Object.keys(DEFAULT_SETTINGS)) if (S[k] === undefined) S[k] = JSON.parse(JSON.stringify(DEFAULT_SETTINGS[k]));
  route();
}
window.addEventListener('hashchange', route);

/* ---------- Routeur ---------- */
async function route() {
  if (!KEY || !S) return;
  await flush();
  const h = location.hash.replace(/^#\/?/, '').split('/');
  $$('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === (h[0] || 'home')));
  if (h[0] === 'settings') return renderSettings();
  if (h[0] === 'new') return newDossier();
  if (h[0] === 'd' && h[1]) return openDossier(h[1], h[2] || 'client');
  return renderHome();
}

/* ---------- Sauvegarde ---------- */
function dirtyD() { $('#saveState').textContent = 'Modifications…'; clearTimeout(saveT); saveT = setTimeout(saveD, 1200); }
async function saveD() { clearTimeout(saveT); saveT = null; if (!D) return; try { $('#saveState').textContent = 'Enregistrement…'; const r = await api('save', { body: D }); D.updatedAt = r.updatedAt; $('#saveState').textContent = 'Enregistré ' + new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); } catch (e) { $('#saveState').textContent = 'Échec de l\'enregistrement'; toast(e.message); } }
function dirtyS() { $('#saveState').textContent = 'Modifications…'; clearTimeout(saveST); saveST = setTimeout(saveS, 1200); }
async function saveS() { clearTimeout(saveST); saveST = null; try { await api('settings', { body: S }); $('#saveState').textContent = 'Paramètres enregistrés'; } catch (e) { toast(e.message); } }
async function flush() { if (saveT) await saveD(); if (saveST) await saveS(); }

/* ---------- Calculs dossier ---------- */
const findDel = name => (S.delegataires || []).find(x => x.nom === name) || {};
const findBE = name => (S.bes || []).find(x => x.nom === name) || {};
const findApp = name => (S.apporteurs || []).find(x => x.nom === name) || {};
const modelKey = m => m.marque + ' ' + m.modele;
function comp(d = D) {
  const c = {};
  c.cells = (d.cells || []).map(x => CEE.cellCalc(x));
  c.V = c.cells.reduce((s, x) => s + x.V, 0);
  c.Snet = c.cells.reduce((s, x) => s + x.surfNette, 0);
  c.pConv = c.cells.reduce((s, x) => s + x.pConv, 0);
  c.pRad = c.cells.reduce((s, x) => s + x.pRad, 0);
  c.illisible = c.cells.some(x => x.illisible);
  c.kwh = CEE.kwhCumac(d.cells, d.fiche, d.travaux && d.travaux.zone);
  c.dims = CEE.dimAll(d.cells, S.catalogue, d.fiche);
  const valid = c.dims.filter(x => !x.missing && x.N);
  c.best = valid[0];
  c.sel = (d.materiel && d.materiel.modele && valid.find(x => modelKey(x.model) === d.materiel.modele)) || c.best;
  const del = findDel(d.delegataire);
  const f = Object.assign({}, d.fin || {});
  if (f.prixMWh === undefined || f.prixMWh === '') f.prixMWh = del.prixMWh || '';
  if (f.plancherPct === undefined || f.plancherPct === '') f.plancherPct = del.plancherPct === undefined ? 50 : del.plancherPct;
  c.fin = CEE.finance(f, { kwh: c.kwh.total });
  c.del = del;
  const curIdx = STEPS.findIndex(([k]) => !(d.suivi && d.suivi.steps && d.suivi.steps[k] && d.suivi.steps[k].date));
  c.step = curIdx === -1 ? STEPS.length : curIdx;
  return c;
}

/* ---------- Accueil ---------- */
async function renderHome() {
  D = null;
  $('#app').innerHTML = '<div class="card">Chargement des dossiers…</div>';
  try { const r = await api('list'); LIST = r.dossiers || []; VTS = r.vts || []; } catch (e) { $('#app').innerHTML = `<div class="alert bad">${esc(e.message)}</div>`; return; }
  LIST.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  const rows = LIST.map(d => { const c = comp(d); const vt = VTS.find(v => d.vt && v.id === d.vt.id); return { d, c, vt }; });
  const enCours = rows.filter(r => r.c.step < STEPS.length);
  const tot = k => enCours.reduce((s, r) => s + k(r), 0);
  const vtNew = VTS.filter(v => v.status === 'soumise' && !LIST.find(d => d.vt && d.vt.id === v.id && d.vt.importedAt));
  $('#app').innerHTML = `
  <div class="kpis">
    <div class="kpi"><div class="l">Dossiers en cours</div><div class="v">${enCours.length}</div><div class="d">${LIST.length} au total</div></div>
    <div class="kpi i"><div class="l">Volume CEE en cours</div><div class="v">${fnum(tot(r => r.c.kwh.total) / 1e6, 2)} GWhc</div></div>
    <div class="kpi"><div class="l">Valorisation en cours</div><div class="v">${fmt(tot(r => r.c.fin.valo), 0)}</div></div>
    <div class="kpi g"><div class="l">Bénéfice attendu</div><div class="v">${fmt(tot(r => r.c.fin.nous), 0)}</div></div>
  </div>
  ${vtNew.length ? `<div class="alert info"><b>${vtNew.length} VT reçue(s) à importer :</b> ${vtNew.map(v => { const d = LIST.find(x => x.id === v.dossierId); return d ? `<a href="#/d/${d.id}/vt">${esc(d.client && d.client.raison || d.ref)}</a>` : ''; }).join(', ')}</div>` : ''}
  <div class="card"><div class="row"><h2 style="flex:1">Dossiers</h2><input id="q" placeholder="Rechercher (client, réf., ville)" style="max-width:280px"><a class="btn p" href="#/new">+ Nouveau dossier</a></div>
  <table style="margin-top:10px"><thead><tr><th>Réf.</th><th>Client / site</th><th>Fiche</th><th>Étape</th><th>VT</th><th class="r">kWh cumac</th><th class="r">Valorisation</th><th class="r">Marge HT</th><th>Alertes</th></tr></thead>
  <tbody id="rows">${rows.map(({ d, c, vt }) => `<tr data-q="${esc(((d.ref || '') + ' ' + (d.client && d.client.raison || '') + ' ' + (d.travaux && d.travaux.ville || '')).toLowerCase())}" style="cursor:pointer" onclick="location.hash='#/d/${d.id}/client'">
    <td><b>${esc(d.ref || '')}</b></td><td>${esc(d.client && d.client.raison || '(sans nom)')}<div class="small muted">${esc(d.travaux && d.travaux.ville || '')}</div></td>
    <td><span class="pill">${esc(d.fiche || '–')}</span></td><td>${c.step < STEPS.length ? esc(STEPS[c.step][1]) : '<span class="pill g">Terminé</span>'}${trackHTML(c, 1)}</td>
    <td>${vt ? `<span class="pill ${vt.status === 'soumise' ? 'g' : vt.status === 'en cours' ? 'w' : 'i'}">${esc(vt.status)}</span>` : '<span class="muted small">–</span>'}</td>
    <td class="r num">${fnum(c.kwh.total)}</td><td class="r num">${fmt(c.fin.valo, 0)}</td><td class="r num">${fmt(c.fin.marge, 0)}</td>
    <td>${c.fin.alerts.length ? `<span class="pill b">${c.fin.alerts.length}</span>` : ''}</td></tr>`).join('') || '<tr><td colspan="9" class="muted">Aucun dossier pour l\'instant.</td></tr>'}</tbody></table></div>`;
  $('#q').oninput = e => { const v = e.target.value.toLowerCase(); $$('#rows tr[data-q]').forEach(tr => tr.classList.toggle('hide', !tr.dataset.q.includes(v))); };
}

function trackHTML(c, mini) { const n = STEPS.length; return `<div class="${mini ? 'mini' : 'track'}" title="${c.step < n ? esc(STEPS[c.step][1]) : 'Terminé'}">${STEPS.map((_, i) => `<i class="${i < c.step ? 'done' : i === c.step ? 'cur' : ''}"></i>`).join('')}</div>`; }
/* ---------- Nouveau dossier ---------- */
async function newDossier() {
  let list = LIST; if (!list.length) { try { list = (await api('list')).dossiers || []; } catch (e) { } }
  const y = new Date().getFullYear(); const pre = (S.entreprise.prefixe || 'DST') + '-' + y + '-';
  const nums = list.map(d => parseInt(String(d.ref || '').replace(pre, ''), 10)).filter(x => !isNaN(x));
  D = { id: rid(16), ref: pre + String((nums.length ? Math.max(...nums) : 1000) + 1), createdAt: new Date().toISOString(), fiche: '', typologie: '', client: {}, travaux: {}, contact: {}, signataire: {}, cells: [], materiel: {}, fin: { primeRate: 20, costs: [], secs: [], ppPct: '', retMode: 'none' }, suivi: { steps: { qualif: { date: today() } }, prevals: [], cofrac: [] }, docs: {}, decl: { ndd: {}, devis: {} }, delegataire: (S.delegataires[0] || {}).nom || '', be: (S.bes[0] || {}).nom || '' };
  await saveD();
  location.hash = '#/d/' + D.id + '/client';
}

/* ---------- Dossier ---------- */
const TABS = [['client', 'Client & site'], ['technique', 'Technique & CEE'], ['vt', 'Visite technique'], ['finances', 'Finances'], ['suivi', 'Suivi & pièces'], ['controles', 'Contrôles'], ['documents', 'Documents']];
async function openDossier(id, tab) {
  if (!D || D.id !== id) {
    $('#app').innerHTML = '<div class="card">Chargement…</div>';
    try { D = await api('get', { q: { id } }); } catch (e) { return; }
    if (!D || !D.id) { $('#app').innerHTML = '<div class="alert bad">Dossier introuvable.</div>'; return; }
    VTDATA = null;
    D.fin = D.fin || {}; D.suivi = D.suivi || { steps: {}, prevals: [], cofrac: [] }; D.docs = D.docs || {}; D.decl = D.decl || { ndd: {}, devis: {} }; D.cells = D.cells || []; D.materiel = D.materiel || {};
    D.client = D.client || {}; D.travaux = D.travaux || {}; D.contact = D.contact || {}; D.signataire = D.signataire || {};
  }
  renderDossier(tab);
}
function renderDossier(tab) {
  const c = comp();
  const nAl = controls(c).filter(x => x.lvl === 'bad').length;
  $('#app').innerHTML = `
  <div class="row"><div style="flex:1"><h1>${esc(D.client.raison || 'Nouveau dossier')}</h1>
  <div class="small muted" style="margin-top:4px"><b style="color:var(--color-ink-2)">${esc(D.ref)}</b>, ${esc(D.fiche || 'fiche à choisir')}, ${esc(D.travaux.adresse || 'adresse des travaux à saisir')}</div>
  ${trackHTML(c)}<div class="trackl"><span>Étape ${Math.min(c.step + 1, STEPS.length)} sur ${STEPS.length} : <b>${c.step < STEPS.length ? esc(STEPS[c.step][1]) : 'dossier terminé'}</b></span></div></div>
  <div class="kpi i" style="min-width:150px;align-self:flex-start"><div class="l">kWh cumac</div><div class="v" data-c="hdrKwh">${fnum(c.kwh.total)}</div></div>
  <div class="kpi g" style="min-width:150px;align-self:flex-start"><div class="l">Marge HT</div><div class="v" data-c="hdrMarge">${fmt(c.fin.marge, 0)}</div></div></div>
  <div class="tabs">${TABS.map(([k, l]) => `<a href="#/d/${D.id}/${k}" class="${k === tab ? 'on' : ''}">${l}${k === 'controles' && nAl ? ` <span class="pill b">${nAl}</span>` : ''}</a>`).join('')}</div>
  <div id="tab"></div>`;
  ({ client: tabClient, technique: tabTech, vt: tabVT, finances: tabFin, suivi: tabSuivi, controles: tabCtrl, documents: tabDocs }[tab] || tabClient)();
}
function curTab() { return (location.hash.split('/')[3]) || 'client'; }
function rerender() { const y = scrollY; renderDossier(curTab()); scrollTo(0, y); }

/* champs liés */
function f(path, label, o = {}) {
  const src = o.s ? S : D; const v = getP(src, path) ?? '';
  const attr = `${o.s ? 'data-s' : 'data-b'}="${path}" ${o.re ? 'data-re="1"' : ''}`;
  if (o.opts) return `<label class="f ${o.wide ? 'wide' : ''}">${label}<select ${attr}>${o.opts.map(x => { const [val, lab] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(val)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(lab)}</option>`; }).join('')}</select></label>`;
  if (o.area) return `<label class="f wide">${label}<textarea ${attr}>${esc(v)}</textarea></label>`;
  if (o.chk) return `<label class="chk"><input type="checkbox" ${attr} ${v === true ? 'checked' : ''}> ${label}</label>`;
  return `<label class="f ${o.wide ? 'wide' : ''}">${label}<input ${attr} type="${o.type || 'text'}" ${o.num ? 'inputmode="decimal"' : ''} value="${esc(v)}" placeholder="${esc(o.ph || '')}" ${o.ro ? 'readonly' : ''}></label>`;
}
function bindFields(onChange) {
  $$('[data-b],[data-s]').forEach(el => {
    const isS = el.hasAttribute('data-s'); const path = isS ? el.dataset.s : el.dataset.b;
    const ev = el.tagName === 'SELECT' || el.type === 'checkbox' ? 'change' : 'input';
    el.addEventListener(ev, () => {
      const v = el.type === 'checkbox' ? el.checked : el.value;
      setP(isS ? S : D, path, v);
      if (isS) dirtyS(); else dirtyD();
      if (el.dataset.re || el.tagName === 'SELECT' || el.type === 'checkbox') { rerenderKeepFocus(); } else { refreshComputed(); }
      onChange && onChange(path, v);
    });
  });
}
let reT = null;
function rerenderKeepFocus() { clearTimeout(reT); reT = setTimeout(() => { const a = document.activeElement; const key = a && (a.dataset.b || a.dataset.s); const pos = a && a.selectionStart; if (location.hash.startsWith('#/settings')) renderSettings(); else rerender(); if (key) { const el = document.querySelector(`[data-b="${key}"],[data-s="${key}"]`); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (e) { } } } }, 50); }
let rcT = null;
function refreshComputed() { clearTimeout(rcT); rcT = setTimeout(() => { if (!D) return; const c = comp(); $$('[data-c]').forEach(el => { const fn = COMPUTED[el.dataset.c]; if (fn) el.innerHTML = fn(c); }); }, 250); }
const COMPUTED = {
  hdrKwh: c => fnum(c.kwh.total), hdrMarge: c => fmt(c.fin.marge, 0),
  cellsRes: c => cellsResult(c), dimRes: c => dimResult(c), finRes: c => finResult(c), finAlerts: c => finAlertsHtml(c), primeInfo: c => primeInfo(c), costTot: c => costTotals(c),
  ctrlList: c => ctrlHtml(c), payInfo: c => payInfo(c)
};

/* ---------- Onglet Client & site ---------- */
function tabClient() {
  const t = D.travaux;
  $('#tab').innerHTML = `
  <div class="two"><div>
  <div class="card"><h2>Entreprise cliente</h2><p class="sub">Recherche par SIRET, SIREN ou nom (Annuaire des entreprises, données INSEE).</p>
    <div class="sug"><input id="qEnt" placeholder="Ex. 58718060500012 ou LTDM TECHNOLOGIES"><div class="list hide" id="sEnt"></div></div>
    <div class="grid" style="margin-top:10px">
      ${f('client.raison', 'Raison sociale', { re: 1 })}${f('client.siren', 'SIREN')}${f('client.siret', 'SIRET (siège)')}${f('client.naf', 'Code NAF')}
      ${f('client.nature', 'Forme juridique')}${f('client.dateCreation', 'Date de création')}${f('client.effectif', 'Effectif')}${f('client.tva', 'N° TVA intracom.')}
      ${f('client.siege', 'Siège social', { wide: 1 })}
      ${f('client.dirigeant', 'Dirigeant')}${f('client.dirigeantQualite', 'Qualité')}
    </div>
    ${D.client.siren ? `<div class="row" style="margin-top:8px"><a class="btn s" target="_blank" href="https://annuaire-entreprises.data.gouv.fr/entreprise/${esc(D.client.siren)}">Annuaire des entreprises</a><a class="btn s" target="_blank" href="https://www.pappers.fr/entreprise/${esc(D.client.siren)}">Pappers (Kbis)</a></div>` : ''}
  </div>
  <div class="card"><h2>Adresse des travaux</h2><p class="sub">Recherche dans la Base Adresse Nationale : zone climatique, altitude IGN et données bâtiment BDNB récupérées automatiquement.</p>
    <div class="sug"><input id="qAdr" placeholder="Numéro, rue, ville"><div class="list hide" id="sAdr"></div></div>
    <div class="grid" style="margin-top:10px">
      ${f('travaux.adresse', 'Adresse', { wide: 1 })}${f('travaux.cp', 'Code postal')}${f('travaux.ville', 'Ville')}
      ${f('travaux.siretEtab', 'SIRET de l\'établissement des travaux')}
      ${f('travaux.zone', 'Zone climatique', { opts: [['', '–'], 'H1', 'H2', 'H3'] })}${f('travaux.altitude', 'Altitude (m)', { num: 1 })}
    </div>
    ${t.lat ? `<div class="row" style="margin-top:8px"><a class="btn s" target="_blank" href="https://www.geoportail.gouv.fr/carte?c=${t.lon},${t.lat}&z=19&l0=ORTHOIMAGERY.ORTHOPHOTOS::GEOPORTAIL:OGC:WMTS(1)&permalink=yes">Vue aérienne IGN</a><a class="btn s" target="_blank" href="https://www.google.com/maps/search/?api=1&query=${t.lat},${t.lon}">Google Maps</a><a class="btn s" target="_blank" href="https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${t.lat},${t.lon}">Street View</a></div>` : ''}
    <div id="bdnb">${bdnbHtml()}</div>
  </div></div><div>
  <div class="card"><h2>Opération</h2>
    <div class="grid">
      ${f('fiche', 'Fiche CEE', { opts: [['', '– choisir –'], ['IND-BA-110', 'IND-BA-110 · Industrie'], ['BAT-TH-142', 'BAT-TH-142 · Tertiaire']] })}
      ${f('typologie', 'Typologie du client', { opts: ['', ...TYPOLOGIES] })}
      ${f('ref', 'Référence du dossier')}${f('refCRM', 'N° dossier CRM (Pixel)')}
      ${f('delegataire', 'Délégataire', { opts: ['', ...S.delegataires.map(x => x.nom)] })}
      ${f('be', 'Bureau d\'études', { opts: ['', ...S.bes.map(x => x.nom)] })}
      ${f('apporteur', 'Apporteur d\'affaires principal', { opts: ['', ...S.apporteurs.map(x => x.nom)] })}
    </div>
    ${D.client.naf && D.fiche && CEE.ficheFromNAF(D.client.naf) !== D.fiche ? `<div class="alert warn">Le code NAF ${esc(D.client.naf)} suggère plutôt la fiche ${CEE.ficheFromNAF(D.client.naf)}. Vérifie l'activité réelle du local.</div>` : ''}
  </div>
  <div class="card"><h2>Contact sur site et signataire</h2>
    <div class="grid">${f('contact.nom', 'Contact sur site')}${f('contact.fonction', 'Fonction')}${f('contact.tel', 'Téléphone')}${f('contact.email', 'E-mail')}
    ${f('signataire.nom', 'Signataire (devis, NDD, AH)')}${f('signataire.fonction', 'Fonction du signataire')}</div>
  </div>
  <div class="card"><h2>Notes</h2>${f('notes', '', { area: 1 })}</div>
  </div></div>`;
  bindFields();
  sugBox('#qEnt', '#sEnt', async q => (await lookup('entreprise', { q })).map(e => ({ label: `<b>${esc(e.nom)}</b> · ${esc(e.siren)}<div class="small muted">${esc(e.siege.adresse)} · NAF ${esc(e.naf)}${e.etat === 'F' ? ' · <b>fermée</b>' : ''}</div>`, v: e })), e => {
    Object.assign(D.client, { raison: e.nom, siren: e.siren, siret: e.siege.siret, naf: e.naf, nature: e.nature, dateCreation: e.dateCreation, effectif: e.effectif, tva: e.tva, siege: e.siege.adresse, dirigeant: (e.dirigeants[0] || {}).nom || '', dirigeantQualite: (e.dirigeants[0] || {}).qualite || '' });
    if (!D.signataire.nom && e.dirigeants[0]) { D.signataire.nom = e.dirigeants[0].nom; D.signataire.fonction = e.dirigeants[0].qualite; }
    if (!D.travaux.adresse && e.siege.adresse) { D.travaux.siretEtab = e.etab.siret; applyAddressText(e.etab.adresse || e.siege.adresse); }
    dirtyD(); rerender(); toast('Entreprise importée');
  });
  sugBox('#qAdr', '#sAdr', async q => (await lookup('adresse', { q })).map(a => ({ label: `${esc(a.label)}<div class="small muted">${esc(a.context || '')}</div>`, v: a })), a => applyAddress(a));
}
async function applyAddressText(q) { try { const r = await lookup('adresse', { q }); if (r[0]) await applyAddress(r[0]); } catch (e) { } }
async function applyAddress(a) {
  const dep = (a.context || '').split(',')[0].trim() || CEE.depFromCP(a.cp);
  Object.assign(D.travaux, { adresse: a.label, rue: a.rue, cp: a.cp, ville: a.ville, insee: a.insee, dep, lat: a.lat, lon: a.lon, cle: a.id, zone: CEE.zoneOf(dep) || D.travaux.zone });
  dirtyD(); rerender();
  try { const al = await lookup('alti', { lon: a.lon, lat: a.lat }); if (al.altitude != null) { D.travaux.altitude = Math.round(al.altitude); dirtyD(); } } catch (e) { }
  try { const b = await lookup('bdnb', { cle: a.id }); D.travaux.bdnb = b.found ? b.batiments : []; dirtyD(); } catch (e) { D.travaux.bdnb = null; }
  if (curTab() === 'client') rerender();
}
function bdnbHtml() {
  const b = D.travaux.bdnb; if (!b) return '';
  if (!b.length) return '<div class="alert info small">Aucun bâtiment BDNB rattaché à cette adresse.</div>';
  return `<h3>Données bâtiment (BDNB)</h3>${b.map(x => `<table class="small">${Object.entries(x).slice(0, 18).map(([k, v]) => `<tr><td class="muted">${esc(k.replace(/_/g, ' '))}</td><td>${esc(v)}</td></tr>`).join('')}</table>`).join('')}`;
}
function sugBox(inSel, listSel, fetcher, onPick) {
  const inp = $(inSel), box = $(listSel); let t = null, items = [];
  inp.oninput = () => { clearTimeout(t); const q = inp.value.trim(); if (q.length < 3) { box.classList.add('hide'); return; } t = setTimeout(async () => { try { items = await fetcher(q); box.innerHTML = items.map((x, i) => `<div data-i="${i}">${x.label}</div>`).join('') || '<div class="muted">Aucun résultat</div>'; box.classList.remove('hide'); box.querySelectorAll('[data-i]').forEach(el => el.onclick = () => { box.classList.add('hide'); inp.value = ''; onPick(items[+el.dataset.i].v); }); } catch (e) { box.innerHTML = `<div class="muted">${esc(e.message)}</div>`; box.classList.remove('hide'); } }, 350); };
  inp.onblur = () => setTimeout(() => box.classList.add('hide'), 200);
}

/* ---------- Onglet Technique ---------- */
const GEN_TYPES = [['conv', 'Générateur d\'air chaud / aérotherme (convectif)'], ['conv', 'Chaudière + aérothermes eau chaude (convectif)'], ['conv', 'CTA en chauffage (convectif)'], ['rad', 'Panneaux radiants (radiatif)'], ['rad', 'Tubes radiants (radiatif)'], ['rad', 'Cassettes radiantes (radiatif)']];
function newCell(i) { return { nom: 'Cellule ' + (i + 1), L: '', l: '', surface: '', hFaitage: '', hBas: '', sStock: '', sExclu: '', closChauffe: 'oui', consigne: '', tSol: '', tPlafond: '', cta: 'non', generateurs: [{ type: 'conv', designation: GEN_TYPES[0][1], marque: '', modele: '', nb: 1, valeur: '', unite: 'kW', lisible: 'oui' }], photos: {} }; }
function tabTech() {
  const cellsHtml = D.cells.map((c, ci) => `<div class="cellcard"><div class="row"><b style="flex:1">${esc(c.nom || 'Cellule ' + (ci + 1))}</b><button class="btn s d" data-delcell="${ci}">Supprimer</button></div>
    <div class="grid g3" style="margin-top:6px">
      ${f(`cells.${ci}.nom`, 'Nom')}${f(`cells.${ci}.L`, 'Longueur (m)', { num: 1 })}${f(`cells.${ci}.l`, 'Largeur (m)', { num: 1 })}${f(`cells.${ci}.surface`, 'Surface si pas de L × l (m²)', { num: 1 })}
      ${f(`cells.${ci}.hFaitage`, 'H sous faîtage (m)', { num: 1 })}${f(`cells.${ci}.hBas`, 'H point bas (m)', { num: 1 })}
      ${f(`cells.${ci}.sStock`, 'Stockage à déduire (m²)', { num: 1 })}${f(`cells.${ci}.sExclu`, 'Autre surface exclue (m²)', { num: 1 })}
      ${f(`cells.${ci}.closChauffe`, 'Clos et chauffé', { opts: [['oui', 'Oui'], ['non', 'Non']] })}${f(`cells.${ci}.consigne`, 'Consigne (°C)', { num: 1 })}
      ${f(`cells.${ci}.tSol`, 'T° sol (°C)', { num: 1 })}${f(`cells.${ci}.tPlafond`, 'T° plafond (°C)', { num: 1 })}${f(`cells.${ci}.cta`, 'CTA', { opts: [['non', 'Non'], ['oui', 'Oui']] })}
    </div>
    <table class="tbl small" style="margin-top:8px"><thead><tr><th>Appareil de chauffage</th><th>Marque / modèle</th><th>Nb</th><th>Puissance plaque</th><th>Unité</th><th>Plaque lisible</th><th class="r">kW</th><th></th></tr></thead><tbody>
    ${(c.generateurs || []).map((g, gi) => `<tr><td><select data-gentype="${ci}.${gi}">${GEN_TYPES.map(([t, l]) => `<option ${g.designation === l ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></td>
      <td><input data-b="cells.${ci}.generateurs.${gi}.marque" value="${esc(g.marque)}" placeholder="Marque"><input data-b="cells.${ci}.generateurs.${gi}.modele" value="${esc(g.modele)}" placeholder="Modèle"></td>
      <td style="width:60px"><input data-b="cells.${ci}.generateurs.${gi}.nb" value="${esc(g.nb)}"></td><td style="width:110px"><input data-b="cells.${ci}.generateurs.${gi}.valeur" value="${esc(g.valeur)}"></td>
      <td style="width:95px"><select data-b="cells.${ci}.generateurs.${gi}.unite">${Object.keys(CEE.UNITS).map(u => `<option ${g.unite === u ? 'selected' : ''}>${u}</option>`).join('')}</select></td>
      <td style="width:80px"><select data-b="cells.${ci}.generateurs.${gi}.lisible"><option value="oui" ${g.lisible !== 'non' ? 'selected' : ''}>Oui</option><option value="non" ${g.lisible === 'non' ? 'selected' : ''}>Non</option></select></td>
      <td class="r num">${fnum(CEE.genKW(g), 2)}</td><td><button class="btn s d" data-delgen="${ci}.${gi}">×</button></td></tr>`).join('')}
    </tbody></table>
    <div class="row" style="margin-top:6px"><button class="btn s" data-addgen="${ci}">+ Appareil</button><span class="sp" style="flex:1"></span>
    <label class="f" style="max-width:190px">Puissance convective retenue (kW)<input data-b="cells.${ci}.pConv" value="${esc(c.pConv ?? '')}" placeholder="auto : ${fnum(CEE.cellCalc(c).pConvGen, 0)}"></label>
    <label class="f" style="max-width:190px">Puissance radiative retenue (kW)<input data-b="cells.${ci}.pRad" value="${esc(c.pRad ?? '')}" placeholder="auto : ${fnum(CEE.cellCalc(c).pRadGen, 0)}"></label></div>
  </div>`).join('');
  $('#tab').innerHTML = `
  <div class="card"><div class="row"><h2 style="flex:1">Cellules et chauffage</h2>${D.vt && D.vt.id ? `<a class="btn s" href="#/d/${D.id}/vt">Importer depuis la VT</a>` : ''}<button class="btn s" id="addCell">+ Cellule</button></div>
  <p class="sub">Qualification express : saisis ici les données de l'apporteur ou du client pour le pré-audit ; la VT viendra les remplacer. Volume = (surface − stockage − exclusions) × hauteur sous faîtage. Plaque en kcal/h × 1,163 = W.</p>
  <div class="grid g3">${f('fiche', 'Fiche', { opts: [['', '–'], 'IND-BA-110', 'BAT-TH-142'] })}${f('travaux.zone', 'Zone climatique', { opts: [['', '–'], 'H1', 'H2', 'H3'] })}</div>
  ${cellsHtml || '<p class="muted">Aucune cellule.</p>'}</div>
  <div class="card"><h2>Volume CEE</h2><div data-c="cellsRes">${cellsResult(comp())}</div></div>
  <div class="card"><h2>Dimensionnement (méthode bureau d'études)</h2><p class="sub">Q = 1 volume/h × V ; N = E(Q / débit unitaire en vitesse 1) + 1 ; hauteur d'aspiration = 0,8 × H. Les modèles sont classés du moins d'appareils au plus.</p><div data-c="dimRes">${dimResult(comp())}</div></div>`;
  bindFields();
  $('#addCell').onclick = () => { D.cells.push(newCell(D.cells.length)); dirtyD(); rerender(); };
  $$('[data-delcell]').forEach(b => b.onclick = () => { if (confirm('Supprimer la cellule ?')) { D.cells.splice(+b.dataset.delcell, 1); dirtyD(); rerender(); } });
  $$('[data-addgen]').forEach(b => b.onclick = () => { const c = D.cells[+b.dataset.addgen]; c.generateurs = c.generateurs || []; c.generateurs.push({ type: 'conv', designation: GEN_TYPES[0][1], nb: 1, valeur: '', unite: 'kW', lisible: 'oui' }); dirtyD(); rerender(); });
  $$('[data-delgen]').forEach(b => b.onclick = () => { const [ci, gi] = b.dataset.delgen.split('.'); D.cells[ci].generateurs.splice(gi, 1); dirtyD(); rerender(); });
  $$('[data-gentype]').forEach(el => el.onchange = () => { const [ci, gi] = el.dataset.gentype.split('.'); const g = D.cells[ci].generateurs[gi]; g.designation = el.value; g.type = (GEN_TYPES.find(x => x[1] === el.value) || ['conv'])[0]; dirtyD(); rerender(); });
  bindModelPick();
}
function cellsResult(c) {
  if (!D.fiche || !D.travaux.zone) return '<div class="alert warn">Choisis la fiche et la zone climatique pour calculer les kWh cumac.</div>';
  const F = FICHES[D.fiche];
  return `<p class="sub">Forfaits ${esc(D.fiche)} v${esc(F.version)} en zone ${esc(D.travaux.zone)} : convectif ${fnum(c.kwh.fConv)} kWhc/kW · radiatif ${fnum(c.kwh.fRad)} kWhc/kW (cumulables).</p>
  <table><thead><tr><th>Cellule</th><th class="r">Surface nette</th><th class="r">H faîtage</th><th class="r">Volume</th><th class="r">P convective</th><th class="r">P radiative</th><th class="r">kWh cumac</th><th>Éligibilité</th></tr></thead><tbody>
  ${D.cells.map((x, i) => { const cc = c.cells[i]; const l = c.kwh.lines[i]; const pb = []; if (cc.H && cc.H < 5) pb.push('H < 5 m'); if (x.closChauffe === 'non') pb.push('non clos/chauffé'); if (x.consigne && n(x.consigne) < 15) pb.push('consigne < 15 °C'); if (cc.illisible) pb.push('plaque illisible');
    return `<tr><td>${esc(x.nom)}</td><td class="r num">${fnum(cc.surfNette, 2)} m²</td><td class="r num">${fnum(cc.H, 2)} m</td><td class="r num">${fnum(cc.V, 2)} m³</td><td class="r num">${fnum(cc.pConv)} kW</td><td class="r num">${fnum(cc.pRad)} kW</td><td class="r num">${fnum(l.total)}</td><td>${pb.length ? pb.map(p => `<span class="pill ${p === 'plaque illisible' ? 'w' : 'b'}">${p}</span>`).join(' ') : '<span class="pill g">OK</span>'}</td></tr>`; }).join('')}
  <tr class="tot"><td>Total</td><td class="r num">${fnum(c.Snet, 2)} m²</td><td></td><td class="r num">${fnum(c.V, 2)} m³</td><td class="r num">${fnum(c.pConv)} kW</td><td class="r num">${fnum(c.pRad)} kW</td><td class="r num">${fnum(c.kwh.total)}</td><td></td></tr></tbody></table>
  ${c.illisible ? `<div class="alert warn">Plaque(s) illisible(s) : retrouver la fiche technique (marque + photo envoyées au fournisseur) et faire signer l'attestation de puissance${c.del.nom ? (c.del.attestationPuissance ? ` — acceptée par ${esc(c.del.nom)}` : ` — <b>${esc(c.del.nom)} n'accepte pas l'attestation</b> : VT obligatoire pour lire la puissance`) : ''}.</div>` : ''}`;
}
function dimResult(c) {
  if (!D.cells.length) return '<p class="muted">Ajoute au moins une cellule.</p>';
  const rows = c.dims.map(d => { const k = modelKey(d.model); if (d.missing) return `<tr class="muted"><td></td><td>${esc(k)}</td><td colspan="5" class="small">Débit en vitesse 1 non renseigné (Paramètres → catalogue). ${esc(d.model.note || '')}</td></tr>`;
    const al = d.per.flatMap(p => p ? p.alerts : []); const bad = al.some(a => a.lvl === 'bad');
    return `<tr><td><input type="radio" name="mdl" value="${esc(k)}" ${c.sel && modelKey(c.sel.model) === k ? 'checked' : ''}></td><td><b>${esc(k)}</b>${c.best && modelKey(c.best.model) === k ? ' <span class="pill g">moins d\'appareils</span>' : ''}</td><td class="r num">${d.N}</td><td class="r num">${d.per.map(p => p ? p.N : '–').join(' + ')}</td><td class="r num">${fnum(d.P, 3)} kW</td><td class="r num">${d.cout ? fmt(d.cout, 0) : '–'}</td><td>${bad ? '<span class="pill b">non conforme</span>' : al.length ? '<span class="pill w">à vérifier</span>' : '<span class="pill g">OK</span>'}</td></tr>`; }).join('');
  const s = c.sel;
  const detail = s ? `<h3>Détail : ${esc(modelKey(s.model))} en vitesse 1 (${fnum(n(s.model.debitV1))} m³/h, ${fnum(n(s.model.puissanceV1))} W)</h3>
  <table><thead><tr><th>Cellule</th><th class="r">Volume</th><th class="r">Q nécessaire</th><th class="r">N</th><th class="r">Taux de brassage effectif</th><th class="r">Ratio N/V</th><th class="r">Puissance</th><th class="r">H aspiration (0,8 H)</th></tr></thead><tbody>
  ${s.per.map((p, i) => p ? `<tr><td>${esc(D.cells[i].nom)}</td><td class="r num">${fnum(p.V, 2)} m³</td><td class="r num">${fnum(p.Q, 2)} m³/h</td><td class="r num"><b>${p.N}</b></td><td class="r num">${p.TBE.toFixed(2).replace('.', ',')} vol/h</td><td class="r num">${(p.ratio * 1e4).toFixed(2).replace('.', ',')}·10⁻⁴</td><td class="r num">${fnum(p.P, 3)} kW</td><td class="r num">${fnum(p.hAsp, 2)} m</td></tr>` : '').join('')}
  <tr class="tot"><td>Total</td><td></td><td></td><td class="r">${s.N}</td><td></td><td></td><td class="r">${fnum(s.P, 3)} kW</td><td></td></tr></tbody></table>
  ${[...new Map(s.per.flatMap(p => p ? p.alerts : []).map(a => [a.t, a])).values()].map(a => `<div class="alert ${a.lvl}">${esc(a.t)}</div>`).join('')}` : '<div class="alert warn">Aucun modèle calculable : renseigne les débits en vitesse 1 dans le catalogue.</div>';
  return `<table><thead><tr><th></th><th>Modèle (caréné, thermostaté)</th><th class="r">Nb total</th><th class="r">Par cellule</th><th class="r">Puissance</th><th class="r">Coût matériel</th><th>Conformité</th></tr></thead><tbody>${rows}</tbody></table>${detail}`;
}
function bindModelPick() { }
document.addEventListener('change', e => { if (e.target && e.target.name === 'mdl' && D) { D.materiel.modele = e.target.value; dirtyD(); refreshComputed(); } });

/* ---------- Onglet VT ---------- */
function vtLink() { return location.origin + '/vt.html?t=' + D.vt.id; }
function vtPrefill() {
  const c = comp();
  return { ref: D.ref, client: D.client.raison || '', siret: D.travaux.siretEtab || D.client.siret || '', adresse: D.travaux.adresse || '', fiche: D.fiche || '', typologie: D.typologie || '', zone: D.travaux.zone || '', contactNom: D.contact.nom || '', contactFonction: D.contact.fonction || '', contactTel: D.contact.tel || '', contactEmail: D.contact.email || '', instructions: (D.vt && D.vt.instructions) || '', cells: D.cells.map(x => ({ nom: x.nom, L: x.L, l: x.l, hFaitage: x.hFaitage, sStock: x.sStock })) };
}
async function tabVT() {
  D.vt = D.vt || {};
  if (!D.vt.id) {
    const people = [...S.techniciens.map(t => [t.nom, `${t.nom} (${t.type === 'prestataire' ? 'prestataire' : 'technicien'})`])];
    $('#tab').innerHTML = `<div class="card"><h2>Lancer la visite technique</h2><p class="sub">Le lien ouvre un formulaire mobile déjà rempli avec le client, l'adresse, le contact, la fiche et les cellules connues. Il fonctionne sans compte.</p>
    <div class="grid">${f('vt.mode', 'Mode', { opts: [['technicien', 'Lien à un de nos techniciens'], ['prestataire', 'Mandat à un prestataire externe (ordre de mission + lien)']] })}
    ${f('vt.assignee', 'Intervenant', { opts: [['', '– choisir –'], ...people] })}${f('vt.datePrevue', 'Date prévue', { type: 'date' })}
    ${f('vt.instructions', 'Consignes pour l\'intervenant', { area: 1 })}</div>
    <div class="row" style="margin-top:10px"><button class="btn p" id="mkvt">Créer le lien de VT</button></div></div>`;
    bindFields();
    $('#mkvt').onclick = async () => { const r = await api('vt-create', { body: { dossierId: D.id, mode: D.vt.mode || 'technicien', assignee: D.vt.assignee || '', datePrevue: D.vt.datePrevue || '', prefill: vtPrefill() } }); D.vt.id = r.id; D.vt.createdAt = new Date().toISOString(); setStep('vtplan', D.vt.datePrevue || today()); await saveD(); rerender(); };
    return;
  }
  $('#tab').innerHTML = '<div class="card">Chargement de la VT…</div>';
  try { VTDATA = await api('vt-get', { q: { id: D.vt.id } }); } catch (e) { return; }
  const v = VTDATA, a = v.answers || {};
  const who = S.techniciens.find(t => t.nom === v.assignee) || {};
  const msg = `Bonjour${who.nom ? ' ' + who.nom : ''},\n\nVisite technique ${typeof vtObjet === 'function' ? vtObjet() : 'déstratification'} à réaliser${v.datePrevue ? ' le ' + frDate(v.datePrevue) : ''} :\n${D.client.raison || ''}\n${D.travaux.adresse || ''}\nContact sur site : ${D.contact.nom || ''} ${D.contact.tel || ''}\n\nFormulaire à remplir sur site :\n${vtLink()}\n\nMerci,\n${S.entreprise.contact || ''} – ${S.entreprise.nom || ''}`;
  $('#tab').innerHTML = `<div class="card"><div class="row"><h2 style="flex:1">Visite technique</h2><span class="pill ${v.status === 'soumise' ? 'g' : v.status === 'en cours' ? 'w' : 'i'}">${esc(v.status)}</span></div>
    <p class="sub">${v.mode === 'prestataire' ? 'Mandat prestataire' : 'Technicien interne'} · ${esc(v.assignee || 'intervenant non choisi')} · prévue le ${esc(frDate(v.datePrevue) || '–')}${v.submittedAt ? ' · envoyée le ' + new Date(v.submittedAt).toLocaleString('fr-FR') : ''}</p>
    <div class="row"><input readonly value="${esc(vtLink())}" style="flex:1;min-width:260px"><button class="btn s" id="cp">Copier le lien</button><a class="btn s" target="_blank" href="${esc(vtLink())}">Ouvrir</a>
    <a class="btn s" href="mailto:${esc(who.email || '')}?subject=${encodeURIComponent('VT ' + (typeof vtObjet === 'function' ? vtObjet() : 'déstratification') + ' – ' + (D.client.raison || D.ref))}&body=${encodeURIComponent(msg)}">E-mail</a>
    <a class="btn s" target="_blank" href="https://wa.me/${esc((who.tel || '').replace(/\D/g, '').replace(/^0/, '33'))}?text=${encodeURIComponent(msg)}">WhatsApp</a>
    <button class="btn s" id="om">Ordre de mission</button></div>
    <div class="row" style="margin-top:8px"><button class="btn s" id="rf">Actualiser</button><button class="btn s" id="pf">Renvoyer les données du dossier dans le formulaire</button>
    <button class="btn s" id="lk">${v.status === 'verrouillée' ? 'Déverrouiller' : 'Verrouiller'}</button><button class="btn s d" id="nv">Nouvelle VT (remplacer)</button>
    ${a.cells && a.cells.length ? `<button class="btn p" id="imp">Importer la VT dans le dossier</button>` : ''}</div>
    ${D.vt.importedAt ? `<div class="alert ok small">Importée dans le dossier le ${new Date(D.vt.importedAt).toLocaleString('fr-FR')}.</div>` : ''}
  </div>
  ${vtSummary(a)}`;
  $('#cp').onclick = () => { navigator.clipboard.writeText(vtLink()); toast('Lien copié'); };
  $('#om').onclick = () => printDoc('om');
  $('#rf').onclick = () => tabVT();
  $('#pf').onclick = async () => { await api('vt-update', { q: { id: D.vt.id }, body: { prefill: vtPrefill(), assignee: D.vt.assignee, datePrevue: D.vt.datePrevue } }); toast('Formulaire mis à jour'); };
  $('#lk').onclick = async () => { await api('vt-update', { q: { id: D.vt.id }, body: { status: v.status === 'verrouillée' ? 'soumise' : 'verrouillée' } }); tabVT(); };
  $('#nv').onclick = async () => { if (confirm('Créer une nouvelle VT ? L\'ancien lien ne sera plus suivi dans ce dossier.')) { D.vt = { mode: D.vt.mode, assignee: D.vt.assignee }; await saveD(); tabVT(); } };
  if ($('#imp')) $('#imp').onclick = async () => {
    if (D.cells.length && !confirm('Remplacer les cellules du dossier par celles de la VT ?')) return;
    D.cells = JSON.parse(JSON.stringify(a.cells));
    const vi = a.visite || {}; ['nom', 'fonction', 'tel', 'email'].forEach(k => { const vk = 'contact' + k[0].toUpperCase() + k.slice(1); if (vi[vk]) D.contact[k] = vi[vk]; });
    D.site = a.site || {}; D.vt.importedAt = new Date().toISOString(); D.vt.date = vi.date || today(); D.vt.technicien = vi.technicien || '';
    setStep('vtrecue', D.vt.date); D.docs.vt = Object.assign(D.docs.vt || {}, { statut: 'reçu' });
    await saveD(); toast('VT importée'); location.hash = '#/d/' + D.id + '/technique';
  };
}
function vtSummary(a) {
  if (!a || !a.cells) return '<div class="card muted">Pas encore de réponse de l\'intervenant.</div>';
  const ph = (arr, l) => arr && arr.length ? `<div class="small"><b>${l}</b></div><div class="photos">${arr.map(u => `<a href="${esc(u)}" target="_blank"><img src="${esc(u)}" loading="lazy"></a>`).join('')}</div>` : '';
  return `<div class="card"><h2>Réponses</h2><p class="sub">Visite du ${esc(frDate((a.visite || {}).date))} · ${esc((a.visite || {}).technicien || '')} · contact ${esc((a.visite || {}).contactNom || '')} ${esc((a.visite || {}).contactTel || '')}</p>
  ${a.cells.map(c => { const cc = CEE.cellCalc(c); return `<div class="cellcard"><b>${esc(c.nom)}</b> · ${fnum(cc.surfBrute, 2)} m² brut, ${fnum(cc.surfNette, 2)} m² net · H ${esc(c.hFaitage)} m (point bas ${esc(c.hBas || '–')} m) · V ${fnum(cc.V, 2)} m³ · consigne ${esc(c.consigne || '–')} °C · gradient ${cc.gradient != null ? cc.gradient.toFixed(1) + ' °C' : '–'} · CTA ${esc(c.cta)} · pont roulant ${esc(c.pontRoulant || '–')}${c.pontH ? ' (' + esc(c.pontH) + ' m)' : ''}
    <div class="small">${(c.generateurs || []).map(g => `${esc(g.designation)} · ${esc(g.marque)} ${esc(g.modele)} · ${esc(g.nb)} × ${esc(g.valeur)} ${esc(g.unite)} = <b>${fnum(CEE.genKW(g), 2)} kW</b>${g.lisible === 'non' ? ' <span class="pill w">plaque illisible</span>' : ''}`).join('<br>')}</div>
    ${c.notes ? `<div class="small muted">${esc(c.notes)}</div>` : ''}
    ${Object.entries(c.photos || {}).map(([k, arr]) => ph(arr, k)).join('')}</div>`; }).join('')}
  <h3>Site</h3><div class="small">${Object.entries(a.site || {}).filter(([, v]) => v).map(([k, v]) => `<b>${esc(k)}</b> : ${esc(v)}`).join(' · ')}</div>
  ${Object.entries(a.photosSite || {}).map(([k, arr]) => ph(arr, k)).join('')}
  <h3>Signatures</h3><div class="row">${['tech', 'client'].map(k => a.signatures && a.signatures[k] ? `<div><div class="small muted">${k === 'tech' ? 'Technicien' : 'Client'} : ${esc(a.signatures[k].nom || '')}</div><img src="${esc(a.signatures[k].url)}" style="height:90px;border:1px solid var(--line);border-radius:8px"></div>` : `<span class="pill w">signature ${k === 'tech' ? 'technicien' : 'client'} manquante</span>`).join('')}</div></div>`;
}
function setStep(k, date) { D.suivi.steps = D.suivi.steps || {}; if (!D.suivi.steps[k] || !D.suivi.steps[k].date) D.suivi.steps[k] = { date: date || today() }; }

/* ---------- Onglet Finances ---------- */
function tabFin() {
  const c = comp(); D.fin.costs = D.fin.costs || []; D.fin.secs = D.fin.secs || [];
  const app = findApp(D.apporteur);
  $('#tab').innerHTML = `<div class="two"><div>
  <div class="card"><h2>Valorisation et prime au devis</h2>
    <div class="grid">
      <label class="f">Volume CEE<input readonly value="${fnum(c.kwh.total)} kWh cumac"></label>
      ${f('delegataire', 'Délégataire', { opts: ['', ...S.delegataires.map(x => x.nom)] })}
      ${f('fin.prixMWh', 'Prix de rachat (€ / MWh cumac)', { num: 1, ph: String(c.del.prixMWh || '') })}
      ${f('fin.plancherPct', 'Plancher prime au devis (% valorisation)', { num: 1, ph: String(c.del.plancherPct ?? 50) })}
      ${f('fin.primeRate', 'TVA des travaux', { opts: [['20', '20 %'], ['10', '10 %'], ['5.5', '5,5 %']] })}
      ${f('fin.primeTTC', 'Prime CEE inscrite au devis (TTC)', { num: 1, ph: 'plancher par défaut' })}
      ${f('fin.devisTTC', 'Montant TTC du devis', { num: 1, ph: 'égal à la prime (reste à charge 0)' })}
    </div>
    <div data-c="primeInfo">${primeInfo(c)}</div>
    <div class="row" style="margin-top:6px"><button class="btn s" id="toFloor">Mettre la prime au plancher</button></div>
  </div>
  <div class="card"><div class="row"><h2 style="flex:1">Coûts du dossier (HT)</h2><button class="btn s" id="prefill">Pré-remplir depuis le dimensionnement</button></div>
    <table class="tbl"><thead><tr><th>Catégorie</th><th>Désignation</th><th class="r">Montant HT</th><th>TVA</th><th>Récup.</th><th></th></tr></thead><tbody>
    ${D.fin.costs.map((l, i) => `<tr><td style="width:120px"><select data-b="fin.costs.${i}.cat">${[['materiel', 'Matériel'], ['accessoires', 'Accessoires'], ['pose', 'Pose'], ['etudes', 'Études (VT + NDD)'], ['nacelle', 'Nacelle / location'], ['autre', 'Autre']].map(([k, lab]) => `<option value="${k}" ${l.cat === k ? 'selected' : ''}>${lab}</option>`).join('')}</select></td>
      <td><input data-b="fin.costs.${i}.lib" value="${esc(l.lib)}"></td><td style="width:120px"><input data-b="fin.costs.${i}.ht" value="${esc(l.ht)}" inputmode="decimal"></td>
      <td style="width:130px"><select data-b="fin.costs.${i}.tx"><option value="20" ${!l.na && (l.rate ?? 20) == 20 ? 'selected' : ''}>20 %</option><option value="10" ${!l.na && l.rate == 10 ? 'selected' : ''}>10 %</option><option value="5.5" ${!l.na && l.rate == 5.5 ? 'selected' : ''}>5,5 %</option><option value="na" ${l.na ? 'selected' : ''}>Non assujetti</option></select></td>
      <td style="width:50px;text-align:center"><input type="checkbox" data-b="fin.costs.${i}.rec" ${l.rec !== false ? 'checked' : ''}></td><td><button class="btn s d" data-delcost="${i}">×</button></td></tr>`).join('')}
    </tbody></table><button class="btn s" id="addCost" style="margin-top:6px">+ Ligne</button>
    <div class="grid g3" style="margin-top:10px">${f('fin.cofHT', 'Contrôle COFRAC HT', { num: 1 })}<div style="display:flex;align-items:end">${f('fin.cofPaid', 'Payé par nous (sinon pris en charge par le délégataire)', { chk: 1 })}</div></div>
    <div data-c="costTot">${costTotals(c)}</div>
  </div>
  <div class="card"><h2>Apporteurs d'affaires</h2>
    <div class="grid">${f('apporteur', 'Apporteur principal', { opts: ['', ...S.apporteurs.map(x => x.nom)] })}
      ${f('fin.ppPct', 'Part de la marge HT (%)', { num: 1, ph: String(app.pct ?? '') })}
      ${f('fin.retMode', 'Attente du remboursement de TVA', { opts: [['none', 'Aucune retenue (nous avançons tout)'], ['prop', 'Partagée selon sa part de marge'], ['own', 'Il attend la TVA de sa propre facture']] })}
      <div style="display:flex;align-items:end">${f('fin.ppAutoliq', 'Autoliquidation / non assujetti', { chk: 1 })}</div></div>
    ${app.paiement ? `<p class="small muted">Paiement prévu : ${app.paiement === 'encaissement' ? 'à l\'encaissement de la prime (pas d\'avance)' : esc(app.paiement)}</p>` : ''}
    <h3>Apporteurs secondaires (facultatif)</h3>
    <table class="tbl"><thead><tr><th>Nom</th><th class="r">Montant HT</th><th>Autoliq.</th><th></th></tr></thead><tbody>
    ${D.fin.secs.map((s, i) => `<tr><td><input data-b="fin.secs.${i}.nom" value="${esc(s.nom)}"></td><td style="width:130px"><input data-b="fin.secs.${i}.ht" value="${esc(s.ht)}"></td><td style="width:60px;text-align:center"><input type="checkbox" data-b="fin.secs.${i}.autoliq" ${s.autoliq ? 'checked' : ''}></td><td><button class="btn s d" data-delsec="${i}">×</button></td></tr>`).join('')}
    </tbody></table><button class="btn s" id="addSec" style="margin-top:6px">+ Apporteur secondaire</button>
  </div></div>
  <div><div class="card" style="position:sticky;top:64px"><h2>Résultat du dossier</h2><div data-c="finAlerts">${finAlertsHtml(c)}</div><div data-c="finRes">${finResult(c)}</div>
  <div class="row" style="margin-top:10px"><button class="btn s" onclick="printDoc('marge')">Synthèse de marge</button><button class="btn s" onclick="printDoc('partenaire')">Compte apporteur</button></div></div></div></div>`;
  bindFields((path, v) => {
    if (path === 'delegataire') { const d = findDel(v); D.fin.prixMWh = d.prixMWh ?? ''; D.fin.plancherPct = d.plancherPct ?? 50; dirtyD(); rerender(); }
    if (path === 'apporteur') { const a = findApp(v); D.fin.ppPct = a.pct ?? ''; D.fin.ppAutoliq = !!a.autoliq; dirtyD(); rerender(); }
    const m = /^fin\.costs\.(\d+)\.tx$/.exec(path); if (m) { const l = D.fin.costs[+m[1]]; if (v === 'na') { l.na = true; l.rate = 0; } else { l.na = false; l.rate = +v; } delete l.tx; dirtyD(); }
  });
  $('#toFloor').onclick = () => { const cc = comp(); D.fin.primeTTC = CEE.r2(cc.fin.plancher); if (D.fin.devisTTC !== undefined && D.fin.devisTTC !== '' && n(D.fin.devisTTC) < D.fin.primeTTC) D.fin.devisTTC = ''; dirtyD(); rerender(); };
  $('#addCost').onclick = () => { D.fin.costs.push({ cat: 'autre', lib: '', ht: '', rate: 20, rec: true }); dirtyD(); rerender(); };
  $$('[data-delcost]').forEach(b => b.onclick = () => { D.fin.costs.splice(+b.dataset.delcost, 1); dirtyD(); rerender(); });
  $('#addSec').onclick = () => { D.fin.secs.push({ nom: '', ht: '', autoliq: false }); dirtyD(); rerender(); };
  $$('[data-delsec]').forEach(b => b.onclick = () => { D.fin.secs.splice(+b.dataset.delsec, 1); dirtyD(); rerender(); });
  $('#prefill').onclick = () => {
    const cc = comp(); const s = cc.sel; const be = findBE(D.be); const pos = S.poseurs[0] || {};
    const set = (cat, lib, ht, extra = {}) => { let l = D.fin.costs.find(x => x.cat === cat); if (!l) { l = { cat, rate: 20, rec: true }; D.fin.costs.push(l); } Object.assign(l, { lib, ht }, extra); };
    if (s) set('materiel', `${modelKey(s.model)} × ${s.N}`, CEE.r2(s.N * n(s.model.prix)) || '');
    if (be.nom) set('etudes', `${be.nom} – VT + NDD`, be.prix || '');
    if (pos.nom && !D.fin.costs.find(x => x.cat === 'pose')) set('pose', 'Pose ' + pos.nom, '', pos.na ? { na: true, rate: 0 } : {});
    dirtyD(); rerender(); toast('Coûts pré-remplis : vérifie les montants');
  };
}
function primeInfo(c) {
  const F = c.fin;
  return `<div class="alert info small">Valorisation ${fmt(F.valo)} · plancher ${fnum(F.plancherPct)} % = <b>${fmt(F.plancher)}</b> · prime au devis ${fmt(F.primeTTC)} TTC (${fmt(F.primeHT)} HT + ${fmt(F.primeTVA)} TVA) · part apporteur facturée au délégataire <b>${fmt(F.aaHT)} HT</b> + ${fmt(F.aaTVA)} TVA · reste à charge client ${fmt(F.resteCharge)}</div>
  ${F.optGain > 0.5 ? `<div class="alert ok small">Prime au plancher (${fmt(F.optPrime)}) : +${fmt(F.optGain)} de marge HT (TVA perdue en moins).</div>` : ''}`;
}
function costTotals(c) { const F = c.fin; return `<div class="small" style="margin-top:8px">Coût de revient (hors apporteur principal) : <b>${fmt(F.coutsHT)} HT</b> · devis ${fmt(F.devisHT)} HT ${F.devisHT + 0.005 >= F.coutsHT ? '<span class="pill g">couvre les coûts</span>' : '<span class="pill b">ne couvre pas les coûts</span>'}</div>`; }
function finAlertsHtml(c) { return c.fin.alerts.map(a => `<div class="alert ${a.lvl}">${esc(a.t)}</div>`).join(''); }
function finResult(c) {
  const F = c.fin;
  return `<div class="kpis" style="grid-template-columns:1fr 1fr">
    <div class="kpi g"><div class="l">Marge HT du dossier</div><div class="v">${fmt(F.marge)}</div><div class="d">${F.recettesHT ? CEE.fnum(F.marge / F.recettesHT * 100, 1) + ' % des recettes HT' : ''}</div></div>
    <div class="kpi i"><div class="l">Apporteur principal (${fnum(F.pct * 100)} %)</div><div class="v">${fmt(F.ppHT)}</div><div class="d">${F.ppTVA ? '+ ' + fmt(F.ppTVA) + ' TVA = ' + fmt(F.ppTTC) : 'sans TVA'}</div></div>
    <div class="kpi ${F.delta > 0.005 ? 'w' : ''}"><div class="l">${F.delta > 0.005 ? 'TVA à avancer' : 'TVA à reverser à l\'État'}</div><div class="v">${fmt(Math.abs(F.delta))}</div><div class="d">${F.delta > 0.005 ? 'récupérée ensuite' : 'pas une perte'}</div></div>
    <div class="kpi b"><div class="l">TVA perdue</div><div class="v">${fmt(F.perdue)}</div><div class="d">TVA comprise dans la prime au devis</div></div></div>
  <table class="small"><tbody>
    <tr><td>Prime au devis (HT)</td><td class="r num">${fmt(F.primeHT)}</td></tr><tr><td>Part apporteur facturée au délégataire (HT)</td><td class="r num">${fmt(F.aaHT)}</td></tr>
    <tr class="tot"><td>Recettes HT</td><td class="r num">${fmt(F.recettesHT)}</td></tr>
    ${F.lines.map(l => `<tr><td>− ${esc(l.lib || l.cat)}${l.na ? ' (non assujetti)' : ''}</td><td class="r num">${fmt(l.ht)}</td></tr>`).join('')}
    ${F.cofHT ? `<tr><td>− Contrôle COFRAC</td><td class="r num">${fmt(F.cofHT)}</td></tr>` : ''}
    ${F.secs.map(s => `<tr><td>− ${esc(s.nom)}</td><td class="r num">${fmt(s.ht)}</td></tr>`).join('')}
    ${F.tvaNon ? `<tr><td>− TVA non récupérable</td><td class="r num">${fmt(F.tvaNon)}</td></tr>` : ''}
    <tr class="tot"><td>Marge HT</td><td class="r num">${fmt(F.marge)}</td></tr>
    <tr><td>− Apporteur principal</td><td class="r num">${fmt(F.ppHT)}</td></tr>
    <tr class="tot"><td>Bénéfice ${esc(S.entreprise.nom || 'bureau')} HT</td><td class="r num">${fmt(F.nous)}</td></tr>
  </tbody></table>
  <h3>TVA et trésorerie</h3>
  <table class="small"><tbody>
    <tr><td>TVA collectée (prime + part apporteur)</td><td class="r num">${fmt(F.collectee)}</td></tr>
    <tr><td>TVA payée aux intervenants</td><td class="r num">${fmt(F.dedAvant)}</td></tr>
    <tr><td>TVA payée à l'apporteur principal</td><td class="r num">${fmt(F.ppTVA)}</td></tr>
    <tr class="tot"><td>${F.delta > 0.005 ? 'Crédit de TVA à avancer' : 'TVA nette à reverser'}</td><td class="r num">${fmt(Math.abs(F.delta))}</td></tr>
    <tr><td>Encaissé TTC du délégataire</td><td class="r num">${fmt(F.encTTC)}</td></tr>
    <tr><td>Décaissé TTC (coûts + apporteurs)</td><td class="r num">− ${fmt(F.decTTC)}</td></tr>
    <tr><td>Avance maximale si tout est payé avant l'encaissement</td><td class="r num">${fmt(F.decTTC - F.ppTTC)} + TVA ${fmt(F.dedAvant)}</td></tr>
    ${F.ret > 0.005 ? `<tr><td>Apporteur : tout de suite / après remboursement TVA</td><td class="r num">${fmt(F.ppNow)} / ${fmt(F.ppLater)}</td></tr>` : ''}
    <tr class="tot"><td>Solde final = bénéfice</td><td class="r num">${fmt(F.final)}</td></tr>
  </tbody></table>`;
}

/* ---------- Onglet Suivi ---------- */
function tabSuivi() {
  const c = comp(); D.suivi.steps = D.suivi.steps || {}; D.suivi.prevals = D.suivi.prevals || []; D.suivi.cofrac = D.suivi.cofrac || [];
  $('#tab').innerHTML = `<div class="two"><div>
  <div class="card"><h2>Étapes du dossier</h2><div class="steps">${STEPS.map(([k, l], i) => { const st = D.suivi.steps[k] || {}; return `<div class="step ${st.date ? 'done' : ''} ${i === c.step ? 'cur' : ''}"><div class="dot">${st.date ? '✓' : i + 1}</div><div>${esc(l)}<input data-b="suivi.steps.${k}.note" value="${esc(st.note || '')}" placeholder="note" style="margin-top:4px;padding:4px 6px;font-size:12.5px"></div><input type="date" data-b="suivi.steps.${k}.date" data-re="1" value="${esc(st.date || '')}"></div>`; }).join('')}</div></div>
  </div><div>
  <div class="card"><h2>Pré-validation délégataire</h2><p class="sub">Une ligne par envoi : on renvoie jusqu'à la conformité.</p>
    <table class="tbl"><thead><tr><th>Envoi</th><th>Date</th><th>Résultat</th><th>Motif / corrections</th><th></th></tr></thead><tbody>
    ${D.suivi.prevals.map((p, i) => `<tr><td>n° ${i + 1}</td><td style="width:140px"><input type="date" data-b="suivi.prevals.${i}.date" value="${esc(p.date || '')}"></td><td style="width:140px"><select data-b="suivi.prevals.${i}.statut">${['en attente', 'non conforme', 'conforme – go travaux'].map(s => `<option ${p.statut === s ? 'selected' : ''}>${s}</option>`).join('')}</select></td><td><input data-b="suivi.prevals.${i}.motif" value="${esc(p.motif || '')}"></td><td><button class="btn s d" data-delpv="${i}">×</button></td></tr>`).join('')}
    </tbody></table><button class="btn s" id="addPv" style="margin-top:6px">+ Envoi</button></div>
  <div class="card"><h2>Contrôle COFRAC</h2><p class="sub">Rapport non satisfaisant : actions correctives, ou contestation avec preuves si l'erreur vient du contrôleur.</p>
    ${D.suivi.cofrac.map((x, i) => `<div class="cellcard"><div class="grid g3">${f(`suivi.cofrac.${i}.date`, 'Date du contrôle', { type: 'date' })}${f(`suivi.cofrac.${i}.resultat`, 'Résultat', { opts: ['en attente', 'satisfaisant', 'non satisfaisant', 'contesté'] })}${f(`suivi.cofrac.${i}.organisme`, 'Organisme')}
      ${f(`suivi.cofrac.${i}.ecarts`, 'Écarts relevés', { area: 1 })}${f(`suivi.cofrac.${i}.actions`, 'Actions correctives (qui, quoi, délai)', { area: 1 })}${f(`suivi.cofrac.${i}.contestation`, 'Contestation et preuves envoyées', { area: 1 })}</div></div>`).join('')}
    <button class="btn s" id="addCof">+ Contrôle</button></div>
  <div class="card"><h2>Facturation et paiement</h2><div class="grid g3">${f('suivi.factureDate', 'Facture envoyée au délégataire le', { type: 'date', re: 1 })}${f('suivi.paiementDate', 'Paiement reçu le', { type: 'date' })}</div><div data-c="payInfo">${payInfo(c)}</div></div>
  <div class="card"><h2>Pièces du dossier</h2>${docsTable(c)}</div>
  </div></div>`;
  bindFields(path => { if (/^suivi\.prevals\.\d+\.statut$/.test(path)) { const ok = D.suivi.prevals.find(p => p.statut === 'conforme – go travaux'); if (ok) { setStep('prevalid', ok.date); setStep('go', ok.date); } } if (/^suivi\.cofrac\.\d+\.resultat$/.test(path)) { const ok = D.suivi.cofrac.find(x => x.resultat === 'satisfaisant'); if (ok) { setStep('cofrac', ok.date); D.docs.cofrac = Object.assign(D.docs.cofrac || {}, { statut: 'reçu' }); } } if (path === 'suivi.factureDate') setStep('facture', D.suivi.factureDate); if (path === 'suivi.paiementDate') setStep('paye', D.suivi.paiementDate); });
  $('#addPv').onclick = () => { D.suivi.prevals.push({ date: today(), statut: 'en attente' }); dirtyD(); rerender(); };
  $$('[data-delpv]').forEach(b => b.onclick = () => { D.suivi.prevals.splice(+b.dataset.delpv, 1); dirtyD(); rerender(); });
  $('#addCof').onclick = () => { D.suivi.cofrac.push({ resultat: 'en attente' }); dirtyD(); rerender(); };
  bindDocs();
}
function payInfo(c) { const dl = n(c.del.delaiPaiement) || 15; if (!D.suivi.factureDate) return `<p class="small muted">Paiement du délégataire environ ${dl} jours après la facture, une fois le dépôt validé (COFRAC compris).</p>`; const d = new Date(D.suivi.factureDate); d.setDate(d.getDate() + dl); return `<div class="alert info small">Paiement attendu vers le <b>${d.toLocaleDateString('fr-FR')}</b> : ${fmt(c.fin.encTTC)} TTC.</div>`; }
function docsTable(c) {
  const need = d => !d[3] || (d[3] === 'illisible' && c.illisible);
  const row = d => { const st = D.docs[d[0]] || {}; return `<tr><td>${esc(d[1])}</td><td style="width:120px"><select data-b="docs.${d[0]}.statut"><option value="">manquant</option><option ${st.statut === 'reçu' ? 'selected' : ''}>reçu</option><option value="na" ${st.statut === 'na' ? 'selected' : ''}>non applicable</option></select></td><td>${st.url ? `<a href="${esc(st.url)}" target="_blank">ouvrir</a>` : ''}</td><td><label class="btn s">Joindre<input type="file" class="hide" data-up="${d[0]}"></label></td></tr>`; };
  return `<h3>Avant travaux (pré-validation)</h3><table class="tbl small">${DOCS.filter(d => d[2] === 'avant' && need(d)).map(row).join('')}</table><h3>Après travaux (dépôt)</h3><table class="tbl small">${DOCS.filter(d => d[2] === 'apres' && need(d)).map(row).join('')}</table>`;
}
function bindDocs() { $$('[data-up]').forEach(el => el.onchange = async () => { const file = el.files[0]; if (!file) return; if (file.size > 3.2e6) return toast('Fichier trop lourd (3 Mo max)'); const dataUrl = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(file); }); toast('Envoi…'); try { const r = await api('upload', { body: { dataUrl, name: file.name, dossierId: D.id } }); D.docs[el.dataset.up] = Object.assign(D.docs[el.dataset.up] || {}, { url: r.url, statut: 'reçu', nom: file.name }); dirtyD(); rerender(); toast('Pièce jointe'); } catch (e) { toast(e.message); } }); }

/* ---------- Onglet Contrôles ---------- */
function controls(c) {
  const out = [], F = FICHES[D.fiche], decl = D.decl || {}, ndd = decl.ndd || {}, dv = decl.devis || {};
  const add = (lvl, t) => out.push({ lvl, t });
  if (!D.fiche) add('bad', 'Fiche CEE non choisie');
  if (!D.travaux.zone) add('bad', 'Zone climatique non renseignée');
  if (D.client.naf && D.fiche && CEE.ficheFromNAF(D.client.naf) !== D.fiche) add('warn', `NAF ${D.client.naf} : vérifier que l'activité du local correspond bien à ${D.fiche}`);
  D.cells.forEach((x, i) => { const cc = c.cells[i]; if (cc.H && cc.H < 5) add('bad', `${x.nom} : hauteur ${cc.H} m < 5 m`); if (x.closChauffe === 'non') add('bad', `${x.nom} : local non clos ou non chauffé`); if (x.consigne && n(x.consigne) < 15) add('bad', `${x.nom} : consigne < 15 °C`); if (!cc.pConv && !cc.pRad) add('bad', `${x.nom} : puissance de chauffage manquante`); if (x.cta === 'oui') add('warn', `${x.nom} : CTA présente, à préciser dans la NDD`); });
  if (c.illisible) { if (c.del.nom && !c.del.attestationPuissance) add('bad', `Plaques illisibles et ${c.del.nom} n'accepte pas l'attestation de puissance`); else add((D.docs.attestPuiss || {}).statut === 'reçu' ? 'ok' : 'warn', 'Plaques illisibles : fiche technique + attestation de puissance signée à joindre'); }
  if (c.sel) [...new Map(c.sel.per.flatMap(p => p ? p.alerts : []).map(a => [a.t, a])).values()].forEach(a => add(a.lvl === 'info' ? 'info' : a.lvl, a.t));
  const be = findBE(D.be);
  if (!D.be) add('warn', 'Bureau d\'études non choisi');
  else if (F) { const q = String(be.qualifs || ''); if (!F.qualifs.some(x => q.includes(x))) add('bad', `${be.nom} : qualification OPQIBI ${F.qualifs.join(' ou ')} requise pour ${D.fiche} (déclarée : ${q || 'aucune'})`); else add('ok', `${be.nom} qualifié pour ${D.fiche} (OPQIBI ${F.qualifs.filter(x => q.includes(x)).join(', ')})`); }
  // Cohérence documents
  const cmp = (lab, a, b, tol = 0.5) => { if (a === '' || a == null) return; if (Math.abs(n(a) - n(b)) > tol) add('bad', `${lab} : ${fnum(n(a), 2)} déclaré contre ${fnum(n(b), 2)} calculé`); else add('ok', `${lab} cohérent`); };
  const N = c.sel ? c.sel.N : 0, mdl = c.sel ? modelKey(c.sel.model) : '';
  cmp('NDD – volume', ndd.volume, c.V, 1); cmp('NDD – nombre d\'appareils', ndd.n, N, 0); cmp('NDD – kWh cumac', ndd.kwh, c.kwh.total, 1); cmp('NDD – puissance chauffage (kW)', ndd.puissance, c.pConv + c.pRad, 1);
  cmp('Devis – volume', dv.volume, c.V, 1); cmp('Devis – nombre d\'appareils', dv.n, N, 0); cmp('Devis – kWh cumac', dv.kwh, c.kwh.total, 1); cmp('Devis – puissance chauffage (kW)', dv.puissance, c.pConv + c.pRad, 1); cmp('Devis – prime CEE TTC', dv.primeTTC, c.fin.primeTTC, 0.01);
  if (dv.volumeBis !== undefined && dv.volumeBis !== '' && Math.abs(n(dv.volumeBis) - n(dv.volume)) > 0.5) add('bad', `Devis : deux volumes différents (${dv.volume} et ${dv.volumeBis})`);
  if (ndd.modele && mdl && !mdl.toLowerCase().includes(String(ndd.modele).toLowerCase().replace(/^.*\s/, ''))) add('warn', `NDD : modèle « ${ndd.modele} » différent du modèle retenu (${mdl})`);
  if (ndd.ref || ndd.date) { if (ndd.signeeBE !== true) add('bad', 'NDD non signée par le bureau d\'études'); if (ndd.signeeBenef !== true) add('bad', 'NDD non signée par le bénéficiaire (il valide les hypothèses)'); }
  const dVT = D.vt && D.vt.date || (D.suivi.steps.vtrecue || {}).date;
  if (dv.date && dVT && dv.date < dVT) add('bad', `Devis daté du ${frDate(dv.date)}, avant la VT (${frDate(dVT)})`);
  if (dv.date && ndd.date && dv.date < ndd.date) add('bad', `Devis daté du ${frDate(dv.date)}, avant la NDD (${frDate(ndd.date)})`);
  if (ndd.date && dVT && ndd.date < dVT) add('bad', `NDD datée du ${frDate(ndd.date)}, avant la VT du ${frDate(dVT)} : erreur de date probable`);
  if (dv.date && dVT && dv.date === dVT) add('ok', 'VT, NDD et devis du même jour : accepté si le devis n\'est pas antérieur');
  c.fin.alerts.forEach(a => add(a.lvl, a.t));
  const stageAfter = c.step >= STEPS.findIndex(s => s[0] === 'travaux');
  DOCS.filter(d => (!d[3] || c.illisible) && (d[2] === 'avant' || stageAfter)).forEach(d => { const st = (D.docs[d[0]] || {}).statut; if (st !== 'reçu' && st !== 'na') add('warn', `Pièce manquante : ${d[1]}`); });
  return out;
}
function ctrlHtml(c) { const L = controls(c); const order = { bad: 0, warn: 1, info: 2, ok: 3 }; L.sort((a, b) => order[a.lvl] - order[b.lvl]); const nb = L.filter(x => x.lvl === 'bad').length; return `<div class="alert ${nb ? 'bad' : 'ok'}"><b>${nb ? nb + ' point(s) bloquant(s)' : 'Aucun point bloquant'}</b> avant envoi au délégataire.</div>${L.map(x => `<div class="alert ${x.lvl}">${x.lvl === 'ok' ? '✓ ' : ''}${esc(x.t)}</div>`).join('')}`; }
function tabCtrl() {
  $('#tab').innerHTML = `<div class="two"><div class="card"><h2>Contrôle de cohérence</h2><div data-c="ctrlList">${ctrlHtml(comp())}</div></div>
  <div><div class="card"><h2>Valeurs relevées sur la NDD</h2><p class="sub">Recopie les valeurs de la note du bureau d'études : l'outil les compare au dossier.</p>
    <div class="grid g3">${f('decl.ndd.ref', 'Référence')}${f('decl.ndd.date', 'Date', { type: 'date' })}${f('decl.ndd.modele', 'Modèle retenu')}${f('decl.ndd.n', 'Nombre d\'appareils', { num: 1 })}${f('decl.ndd.volume', 'Volume total (m³)', { num: 1 })}${f('decl.ndd.puissance', 'Puissance chauffage (kW)', { num: 1 })}${f('decl.ndd.kwh', 'kWh cumac (si indiqué)', { num: 1 })}</div>
    <div class="row" style="margin-top:8px">${f('decl.ndd.signeeBE', 'Signée et tamponnée par le BE', { chk: 1 })}${f('decl.ndd.signeeBenef', 'Signée par le bénéficiaire', { chk: 1 })}</div></div>
  <div class="card"><h2>Valeurs relevées sur le devis</h2>
    <div class="grid g3">${f('decl.devis.num', 'Numéro')}${f('decl.devis.date', 'Date', { type: 'date' })}${f('decl.devis.kwh', 'kWh cumac', { num: 1 })}${f('decl.devis.volume', 'Volume (m³)', { num: 1 })}${f('decl.devis.volumeBis', 'Autre volume cité (m³)', { num: 1 })}${f('decl.devis.puissance', 'Puissance chauffage (kW)', { num: 1 })}${f('decl.devis.n', 'Nombre d\'appareils', { num: 1 })}${f('decl.devis.primeTTC', 'Prime CEE (TTC)', { num: 1 })}</div></div></div></div>`;
  bindFields();
}

/* ---------- Onglet Documents ---------- */
function tabDocs() {
  const c = comp();
  $('#tab').innerHTML = `<div class="card"><h2>Documents générés</h2><p class="sub">Chaque document s'ouvre prêt à imprimer ou à enregistrer en PDF.</p>
  <table><tbody>
  <tr><td><b>Ordre de mission VT</b><div class="small muted">Pour le prestataire ou le technicien : client, adresse, contact, relevés attendus, lien du formulaire.</div></td><td class="r"><button class="btn" onclick="printDoc('om')">Ouvrir</button></td></tr>
  <tr><td><b>Attestation de puissance des générateurs</b><div class="small muted">${c.illisible ? 'Nécessaire : plaques illisibles.' : 'Seulement si les plaques sont illisibles.'} ${c.del.nom ? (c.del.attestationPuissance ? esc(c.del.nom) + ' l\'accepte.' : '<b>' + esc(c.del.nom) + ' ne l\'accepte pas.</b>') : ''}</div></td><td class="r"><button class="btn" onclick="printDoc('attest')">Ouvrir</button></td></tr>
  <tr><td><b>Pré-dimensionnement / données pour le bureau d'études</b><div class="small muted">Cellules, chauffage, volumes, nombre d'appareils et kWh cumac. La NDD définitive reste établie par le BE.</div></td><td class="r"><button class="btn" onclick="printDoc('predim')">Ouvrir</button></td></tr>
  <tr><td><b>Synthèse de marge</b><div class="small muted">Document interne.</div></td><td class="r"><button class="btn" onclick="printDoc('marge')">Ouvrir</button></td></tr>
  <tr><td><b>Compte de l'opération avec l'apporteur principal</b><div class="small muted">À signer par les deux parties.</div></td><td class="r"><button class="btn" onclick="printDoc('partenaire')">Ouvrir</button></td></tr>
  <tr><td><b>Export des données du dossier (JSON)</b><div class="small muted">Pour archivage ou import dans un autre outil.</div></td><td class="r"><button class="btn" id="exp">Télécharger</button></td></tr>
  </tbody></table></div>`;
  $('#exp').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(D, null, 2)], { type: 'application/json' })); a.download = (D.ref || 'dossier') + '.json'; a.click(); };
}

/* ---------- Impressions ---------- */
function printDoc(kind) {
  const c = comp(), E = S.entreprise, F = c.fin;
  const head = `<div class="hd"><div><b>${esc(E.nom)}</b><br>${esc(E.adresse)}<br>SIRET ${esc(E.siret)}</div><div style="text-align:right">Dossier ${esc(D.ref)}${D.refCRM ? '<br>CRM ' + esc(D.refCRM) : ''}<br>${esc(D.fiche || '')}<br>Édité le ${new Date().toLocaleDateString('fr-FR')}</div></div>`;
  const cl = `<table class="kv"><tr><td>Client</td><td><b>${esc(D.client.raison || '')}</b> · SIRET ${esc(D.travaux.siretEtab || D.client.siret || '')}</td></tr><tr><td>Adresse des travaux</td><td>${esc(D.travaux.adresse || '')}</td></tr><tr><td>Contact sur site</td><td>${esc(D.contact.nom || '')} ${esc(D.contact.fonction ? '(' + D.contact.fonction + ')' : '')} · ${esc(D.contact.tel || '')} · ${esc(D.contact.email || '')}</td></tr></table>`;
  let title = '', body = '';
  if (kind === 'om') {
    title = 'Ordre de mission – visite technique';
    const link = D.vt && D.vt.id ? vtLink() : '(lien à créer dans l\'onglet Visite technique)';
    body = `${head}<h1>Ordre de mission – Visite technique déstratification</h1>${cl}
    <table class="kv"><tr><td>Intervenant</td><td>${esc(D.vt && D.vt.assignee || '')}</td></tr><tr><td>Date prévue</td><td>${esc(frDate(D.vt && D.vt.datePrevue))}</td></tr><tr><td>Fiche</td><td>${esc(D.fiche || '')} · zone ${esc(D.travaux.zone || '')}</td></tr><tr><td>Formulaire en ligne</td><td><b>${esc(link)}</b></td></tr></table>
    ${D.vt && D.vt.instructions ? `<h2>Consignes</h2><p>${esc(D.vt.instructions)}</p>` : ''}
    <h2>Relevés attendus pour chaque cellule chauffée</h2><ul>
    <li>Longueur, largeur, hauteur sous faîtage et au point bas ; niveaux et mezzanines</li>
    <li>Surface de stockage / entrepôt à déduire (non éligible) et autres zones à exclure</li>
    <li>Local complètement clos et chauffé ; consigne en occupation (≥ 15 °C)</li>
    <li>Températures mesurées au sol et sous plafond (gradient)</li>
    <li>Chaque appareil de chauffage : type (convectif / radiatif), marque, modèle, nombre, puissance de la plaque et unité ; photo lisible de chaque plaque. Si illisible : photo de la marque et de l'appareil entier</li>
    <li>Thermostat / régulation existante, présence d'une CTA, déstratificateurs existants</li>
    <li>Ponts roulants (hauteur), charpente et points d'accroche, obstacles</li></ul>
    <h2>Site</h2><ul><li>Électricité : compteurs, puissance souscrite, tableau, distance jusqu'aux appareils</li><li>Accès en hauteur (nacelle possible, dimensions des accès), sol, horaires et créneaux de travaux, plan de prévention</li><li>Photos : façade/entrée, vues intérieures montrant la hauteur, appareils, plaques, régulation, compteur, tableau</li><li>Signatures du technicien et du client en fin de visite</li></ul>
    <p class="muted">Contact bureau : ${esc(E.contact)} · ${esc(E.tel)} · ${esc(E.email)}</p>`;
  }
  if (kind === 'attest') {
    title = 'Attestation de puissance des générateurs';
    const rows = D.cells.flatMap(x => (x.generateurs || []).map(g => ({ cell: x.nom, g, cc: CEE.cellCalc(x) })));
    const tot = c.pConv + c.pRad;
    body = `<div class="hd"><div>Dossier CEE n° ${esc(D.refCRM || D.ref)}<br>Opération ${esc(D.fiche || '')} · Déstratification d'air<br>${D.vt && D.vt.date ? 'Visite technique du ' + frDate(D.vt.date) : ''}</div><div style="text-align:right;border:1px solid #ccc;border-radius:8px;padding:8px"><b>${esc(D.client.raison || '')}</b><br>${esc(D.client.nature || '')} · SIRET ${esc(D.travaux.siretEtab || D.client.siret || '')}<br>${esc(D.travaux.adresse || '')}</div></div>
    <h1 style="text-align:center">ATTESTATION SUR L'HONNEUR<br>DE PUISSANCE DES GÉNÉRATEURS DE CHAUFFAGE</h1>
    <p>Je soussigné(e), <b>${esc(D.signataire.nom || '……………………')}</b>, agissant en qualité de <b>${esc(D.signataire.fonction || '……………')}</b> de la société <b>${esc(D.client.raison || '')}</b> (SIRET ${esc(D.travaux.siretEtab || D.client.siret || '')}), dont le site des travaux est situé ${esc(D.travaux.adresse || '')}, atteste sur l'honneur que :</p>
    <ul><li>les locaux concernés par l'opération sont chauffés par les générateurs listés ci-dessous, qui constituent leur système de chauffage et sont en état de fonctionnement ;</li>
    <li>les valeurs inscrites sur les plaques signalétiques correspondent à leur puissance calorifique nominale dans l'unité indiquée ;</li>
    <li>la puissance totale de chauffage retenue pour le site est de <b>${fnum(tot)} kW</b>${c.pRad ? ` (dont ${fnum(c.pConv)} kW convectif et ${fnum(c.pRad)} kW radiatif)` : ''} ;</li>
    <li>ces équipements sont fonctionnels et en service${D.vt && D.vt.date ? ' à la date de la visite technique du ' + frDate(D.vt.date) : ''}.</li></ul>
    <table class="t"><thead><tr><th>Bâtiment</th><th>Surface</th><th>Générateur</th><th>Plaque signalétique</th><th>Conversion</th><th>Puissance</th></tr></thead><tbody>
    ${rows.map(r => `<tr><td>${esc(r.cell)}</td><td>${fnum(r.cc.surfBrute, 2)} m²</td><td>${esc((r.g.marque || '') + ' ' + (r.g.modele || ''))} · ${esc(r.g.nb)} u</td><td>${esc(r.g.valeur)} ${esc(r.g.unite)}</td><td>${r.g.unite === 'kcal/h' ? '× 1,163 W' : r.g.unite === 'th/h' ? '× 1,163 kW' : ''}</td><td>${fnum(CEE.genKW(r.g), 2)} kW</td></tr>`).join('')}
    <tr class="tot"><td>Total retenu</td><td>${fnum(c.cells.reduce((s, x) => s + x.surfBrute, 0), 2)} m²</td><td></td><td></td><td></td><td>${fnum(tot)} kW</td></tr></tbody></table>
    <p>La présente attestation est établie pour servir et valoir ce que de droit, notamment auprès du délégataire <b>${esc(c.del.nom || '')}</b>${c.del.siren ? ' (SIREN ' + esc(c.del.siren) + ')' : ''} et de ses organismes de contrôle, dans le cadre du dispositif des Certificats d'Économies d'Énergie.</p>
    <p class="muted">Je reconnais être informé(e) qu'une fausse déclaration peut entraîner le refus ou l'annulation de la prime CEE.</p>
    <p>Fait à ……………………………, le …… / …… / 20……</p><div class="sig">Le bénéficiaire – ${esc(D.client.raison || '')}<br>${esc(D.signataire.nom || '')}, ${esc(D.signataire.fonction || '')}<br>Cachet et signature précédée de « Lu et approuvé »</div>`;
  }
  if (kind === 'predim') {
    title = 'Pré-dimensionnement déstratification';
    const s = c.sel;
    body = `${head}<h1>Pré-dimensionnement – données de visite technique</h1>${cl}
    <table class="kv"><tr><td>Fiche</td><td>${esc(D.fiche || '')} (version ${esc((FICHES[D.fiche] || {}).version || '')})</td></tr><tr><td>Zone climatique</td><td>${esc(D.travaux.zone || '')}${D.travaux.altitude ? ' · altitude ' + esc(D.travaux.altitude) + ' m' : ''}</td></tr><tr><td>Bureau d'études</td><td>${esc(D.be || '')}</td></tr></table>
    <h2>1. Puissance des systèmes de chauffage</h2><table class="t"><thead><tr><th>Cellule</th><th>Générateurs</th><th>Convectif</th><th>Radiatif</th></tr></thead><tbody>${D.cells.map((x, i) => `<tr><td>${esc(x.nom)}</td><td>${(x.generateurs || []).map(g => `${esc(g.designation)} ${esc(g.marque || '')} ${esc(g.modele || '')} · ${esc(g.nb)} × ${esc(g.valeur)} ${esc(g.unite)}${g.lisible === 'non' ? ' (plaque illisible)' : ''}`).join('<br>')}</td><td>${fnum(c.cells[i].pConv)} kW</td><td>${fnum(c.cells[i].pRad)} kW</td></tr>`).join('')}<tr class="tot"><td>Total</td><td></td><td>${fnum(c.pConv)} kW</td><td>${fnum(c.pRad)} kW</td></tr></tbody></table>
    <h2>2. Surfaces et volumes</h2><table class="t"><thead><tr><th>Cellule</th><th>L × l (m)</th><th>Surface</th><th>Stockage / exclusions</th><th>Surface nette</th><th>H faîtage</th><th>H point bas</th><th>Volume</th></tr></thead><tbody>${D.cells.map((x, i) => { const cc = c.cells[i]; return `<tr><td>${esc(x.nom)}</td><td>${esc(x.L)} × ${esc(x.l)}</td><td>${fnum(cc.surfBrute, 2)} m²</td><td>${fnum(n(x.sStock) + n(x.sExclu), 2)} m²</td><td>${fnum(cc.surfNette, 2)} m²</td><td>${esc(x.hFaitage)} m</td><td>${esc(x.hBas || '–')} m</td><td>${fnum(cc.V, 2)} m³</td></tr>`; }).join('')}<tr class="tot"><td>Total</td><td></td><td></td><td></td><td>${fnum(c.Snet, 2)} m²</td><td></td><td></td><td>${fnum(c.V, 2)} m³</td></tr></tbody></table>
    <h2>3. Conditions</h2><table class="t"><thead><tr><th>Cellule</th><th>Clos chauffé</th><th>Consigne</th><th>T° sol / plafond</th><th>CTA</th><th>H aspiration (0,8 H)</th></tr></thead><tbody>${D.cells.map((x, i) => `<tr><td>${esc(x.nom)}</td><td>${esc(x.closChauffe)}</td><td>${esc(x.consigne || '–')} °C</td><td>${esc(x.tSol || '–')} / ${esc(x.tPlafond || '–')} °C</td><td>${esc(x.cta || 'non')}</td><td>${fnum(0.8 * c.cells[i].H, 2)} m</td></tr>`).join('')}</tbody></table>
    <h2>4. Pré-dimensionnement ${s ? '– ' + esc(modelKey(s.model)) + ' vitesse 1 (' + fnum(n(s.model.debitV1)) + ' m³/h)' : ''}</h2>
    ${s ? `<table class="t"><thead><tr><th>Cellule</th><th>Q = 1 vol/h × V</th><th>N = E(Q/Qu) + 1</th><th>Taux de brassage effectif</th><th>Ratio N/V</th><th>Puissance</th></tr></thead><tbody>${s.per.map((p, i) => p ? `<tr><td>${esc(D.cells[i].nom)}</td><td>${fnum(p.Q, 2)} m³/h</td><td><b>${p.N}</b></td><td>${p.TBE.toFixed(2).replace('.', ',')} vol/h</td><td>${(p.ratio * 1e4).toFixed(2).replace('.', ',')}·10⁻⁴</td><td>${fnum(p.P, 3)} kW</td></tr>` : '').join('')}<tr class="tot"><td>Total</td><td></td><td>${s.N}</td><td></td><td></td><td>${fnum(s.P, 3)} kW</td></tr></tbody></table>` : '<p>Aucun modèle retenu.</p>'}
    <h2>5. Volume de CEE estimé</h2><table class="t"><tbody>${c.kwh.lines.map(l => `<tr><td>${esc(l.nom)}</td><td>${l.pConv ? fnum(c.kwh.fConv) + ' × ' + fnum(l.pConv) + ' kW' : ''}${l.pRad ? ' + ' + fnum(c.kwh.fRad) + ' × ' + fnum(l.pRad) + ' kW' : ''}</td><td>${fnum(l.total)} kWhc</td></tr>`).join('')}<tr class="tot"><td>Total</td><td></td><td>${fnum(c.kwh.total)} kWh cumac</td></tr></tbody></table>
    <p class="muted">Document préparatoire. Le dimensionnement définitif et le calepinage sont établis par le bureau d'études qualifié dans la note de dimensionnement, datée et signée par le BE et par le bénéficiaire.</p>`;
  }
  if (kind === 'marge' || kind === 'partenaire') {
    const A = D.apporteur || 'l\'apporteur principal';
    title = kind === 'marge' ? 'Synthèse de marge' : 'Compte de l\'opération';
    const recap = `<table class="t"><thead><tr><th>Poste</th><th>HT</th><th>TVA</th><th>TTC</th></tr></thead><tbody>
      <tr><td>Prime CEE déclarée sur le devis</td><td>${fmt(F.primeHT)}</td><td>${fmt(F.primeTVA)}</td><td>${fmt(F.primeTTC)}</td></tr>
      <tr><td>Part apporteur facturée au délégataire</td><td>${fmt(F.aaHT)}</td><td>${fmt(F.aaTVA)}</td><td>${fmt(F.aaTTC)}</td></tr>
      <tr class="tot"><td>Total encaissé</td><td>${fmt(F.recettesHT)}</td><td>${fmt(F.collectee)}</td><td>${fmt(F.encTTC)}</td></tr>
      ${F.lines.map(l => `<tr><td>${esc(l.lib || l.cat)}</td><td>${fmt(l.ht)}</td><td>${l.na ? 'non assujetti' : fmt(l.tva) + (l.rec ? '' : ' (non récup.)')}</td><td>${fmt(l.ttc)}</td></tr>`).join('')}
      ${F.cofHT ? `<tr><td>Contrôle COFRAC</td><td>${fmt(F.cofHT)}</td><td>${fmt(F.cofTVA)}</td><td>${fmt(F.cofHT + F.cofTVA)}</td></tr>` : ''}
      ${F.secs.map(s => `<tr><td>Apporteur secondaire – ${esc(s.nom)}</td><td>${fmt(s.ht)}</td><td>${s.autoliq ? 'autoliq.' : fmt(s.tva)}</td><td>${fmt(s.ttc)}</td></tr>`).join('')}
      <tr class="tot"><td>Marge HT à partager</td><td>${fmt(F.marge)}</td><td></td><td></td></tr>
      <tr><td>Part ${esc(A)} (${fnum(F.pct * 100)} %)</td><td>${fmt(F.ppHT)}</td><td>${F.ppTVA ? fmt(F.ppTVA) : 'sans TVA'}</td><td>${fmt(F.ppTTC)}</td></tr>
      <tr class="tot"><td>Part ${esc(E.nom)}</td><td>${fmt(F.nous)}</td><td></td><td></td></tr></tbody></table>`;
    body = `${head}<h1>${kind === 'marge' ? 'Synthèse de marge – dossier CEE' : 'Compte de l\'opération – ' + esc(D.client.raison || '')}</h1>${kind === 'partenaire' ? `<p>Entre <b>${esc(E.nom)}</b> et <b>${esc(A)}</b> · site : ${esc(D.travaux.adresse || '')}</p>` : cl}
      <p>Volume : <b>${fnum(c.kwh.total)} kWh cumac</b> × ${fmt(F.prixMWh)} / MWh cumac = valorisation <b>${fmt(F.valo)}</b>${c.del.nom ? ' (délégataire ' + esc(c.del.nom) + ')' : ''}.</p>${recap}
      <h2>TVA</h2><p>TVA encaissée ${fmt(F.collectee)} (comprise dans la prime et la part apporteur), TVA payée ${fmt(F.deductible)} dont ${fmt(F.ppTVA)} sur la facture de ${esc(A)}. ${F.delta > 0.005 ? `Crédit de TVA de ${fmt(F.delta)} avancé puis rendu par l'État${F.ret > 0.005 ? ` : ${fmt(F.ppNow)} versés tout de suite à ${esc(A)} et ${fmt(F.ppLater)} après remboursement` : ''}.` : `Excédent de ${fmt(-F.delta)} reversé à l'État, hors marge.`} TVA perdue (comprise dans la prime TTC, déjà retirée de la marge et donc partagée) : ${fmt(F.perdue)}.</p>
      ${kind === 'marge' ? `<h2>Trésorerie</h2><p>Encaissé TTC ${fmt(F.encTTC)} − décaissé TTC ${fmt(F.decTTC)} = ${fmt(F.soldeAvantTVA)} ; ${F.delta >= 0 ? '+ crédit de TVA' : '− TVA à reverser'} ${fmt(Math.abs(F.delta))} = <b>${fmt(F.final)}</b>.</p>${F.alerts.map(a => `<p class="al">${esc(a.t)}</p>`).join('')}` : `<div class="sig2"><div>Pour ${esc(E.nom)} – bon pour accord, date et signature</div><div>Pour ${esc(A)} – bon pour accord, date et signature</div></div>`}
      <p class="muted">Montants indicatifs, à valider avec le comptable.</p>`;
  }
  const w = window.open('', '_blank');
  w.document.write(`<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>${esc(title)} – ${esc(D.client.raison || D.ref)}</title><style>
  body{font-family:Helvetica,Arial,sans-serif;font-size:11pt;color:#17212b;max-width:190mm;margin:10mm auto;line-height:1.4}
  h1{font-size:16pt;margin:14px 0 10px;color:#0f3b5f}h2{font-size:12pt;margin:16px 0 6px;color:#0f3b5f}
  .hd{display:flex;justify-content:space-between;gap:16px;font-size:9.5pt;border-bottom:2px solid #0f3b5f;padding-bottom:8px}
  table{width:100%;border-collapse:collapse;margin:6px 0}td,th{padding:5px 6px;border-bottom:1px solid #dde3ea;text-align:left;font-size:10pt;vertical-align:top}
  th{background:#0f3b5f;color:#fff;font-size:9pt}.kv td:first-child{width:32%;color:#647182}tr.tot td{font-weight:700;background:#f1f4f7}
  .t td:not(:first-child),.t th:not(:first-child){text-align:right}.muted{color:#647182;font-size:9pt}.al{color:#b42318}
  .sig{margin-left:auto;width:60%;border:1px solid #bbb;border-radius:8px;padding:10px;min-height:110px;font-size:9.5pt}
  .sig2{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:24px}.sig2 div{border-top:1px solid #17212b;padding-top:6px;min-height:70px;font-size:9.5pt;color:#647182}
  .pb{position:fixed;top:10px;right:10px}@media print{.pb{display:none}body{margin:0 auto}}
  </style></head><body><button class="pb" onclick="print()">Imprimer / PDF</button>${body}</body></html>`);
  w.document.close();
}
window.printDoc = printDoc;

/* ---------- Paramètres ---------- */
function stable(key, cols, title, sub, blank) {
  const rows = S[key] || [];
  return `<div class="card"><h2>${title}</h2>${sub ? `<p class="sub">${sub}</p>` : ''}<div style="overflow:auto"><table class="tbl small"><thead><tr>${cols.map(c => `<th>${c[1]}</th>`).join('')}<th></th></tr></thead><tbody>
  ${rows.map((r, i) => `<tr>${cols.map(([k, , t]) => `<td>${t === 'chk' ? `<input type="checkbox" data-s="${key}.${i}.${k}" ${r[k] === true ? 'checked' : ''}>` : Array.isArray(t) ? `<select data-s="${key}.${i}.${k}">${t.map(o => `<option ${r[k] === o ? 'selected' : ''}>${o}</option>`).join('')}</select>` : `<input data-s="${key}.${i}.${k}" value="${esc(r[k] ?? '')}" style="min-width:${t === 'w' ? 220 : 70}px">`}</td>`).join('')}<td><button class="btn s d" data-sdel="${key}.${i}">×</button></td></tr>`).join('')}
  </tbody></table></div><button class="btn s" data-sadd="${key}" style="margin-top:6px">+ Ajouter</button></div>`;
}
const BLANKS = { delegataires: { nom: '', prixMWh: '', prixMWhPrec: '', plancherPct: 50, attestationPuissance: true, delaiPaiement: 15 }, bes: { nom: '', qualifs: '', prix: '' }, techniciens: { nom: '', type: 'interne' }, apporteurs: { nom: '', type: 'associé', pct: 50, autoliq: false, paiement: 'encaissement' }, poseurs: { nom: '', na: false }, catalogue: { marque: '', modele: '', debitV1: '', puissanceV1: '', hMin: '', hMax: '', bruit: '', prix: '', actif: true } };
function renderSettings() {
  D = null;
  $('#app').innerHTML = `<h1 style="margin-bottom:12px">Paramètres</h1>
  <div class="card"><h2>Entreprise</h2><div class="grid">${['nom', 'forme', 'capital', 'siret', 'rcs', 'tva', 'adresse', 'contact', 'tel', 'email', 'web', 'rge', 'decennale', 'paiement', 'validite', 'prefixe'].map(k => f('entreprise.' + k, { paiement: 'Mode de paiement (devis)', validite: 'Durée de validité des devis', nom: 'Raison sociale', forme: 'Forme juridique (SAS, SARL…)', capital: 'Capital social (€)', siret: 'SIRET', rcs: 'RCS (ville)', tva: 'N° TVA', adresse: 'Adresse', contact: 'Contact', tel: 'Téléphone', email: 'E-mail', web: 'Site internet', rge: 'Qualification RGE (organisme et n°)', decennale: 'Assurance décennale (assureur et n° de police)', prefixe: 'Préfixe des références' }[k], { s: 1 })).join('')}</div><p class="small muted">Ces informations figurent en pied de page de chaque page des devis et documents imprimés.</p></div>
  ${stable('delegataires', [['nom', 'Nom'], ['siren', 'SIREN'], ['prixMWh', '€ / MWhc classique'], ['prixMWhPrec', '€ / MWhc précarité'], ['plancherPct', 'Prime minimum au devis (% valorisation)'], ['attestationPuissance', 'Accepte attestation puissance', 'chk'], ['delaiPaiement', 'Délai paiement (j)'], ['contact', 'Contact'], ['email', 'E-mail']], 'Délégataires et obligés', 'Prix de rachat, plancher de prime au devis et règles d\'acceptation.')}
  ${stable('bes', [['nom', 'Nom'], ['siret', 'SIRET'], ['qualifs', 'Qualifications OPQIBI'], ['prix', 'Prix VT + NDD HT'], ['email', 'E-mail'], ['tel', 'Téléphone']], 'Bureaux d\'études', 'BAT-TH-142 : OPQIBI 1327 ou 1905. IND-BA-110 : OPQIBI 1327 ou 1717.')}
  ${stable('techniciens', [['nom', 'Nom'], ['type', 'Type', ['interne', 'prestataire']], ['tel', 'Téléphone'], ['email', 'E-mail'], ['zone', 'Zone / départements']], 'Techniciens et prestataires VT', '')}
  ${stable('apporteurs', [['nom', 'Nom'], ['type', 'Accord', ['associé', 'commission %', 'commission fixe']], ['pct', '% de la marge'], ['autoliq', 'Non assujetti TVA', 'chk'], ['paiement', 'Paiement', ['encaissement', 'avant encaissement', 'autre']], ['tel', 'Téléphone'], ['email', 'E-mail']], 'Apporteurs d\'affaires', 'Pourcentage sur la marge HT, après tous les frais du dossier (COFRAC seulement s\'il est payé par nous).')}
  ${stable('poseurs', [['nom', 'Nom'], ['na', 'Non assujetti TVA', 'chk'], ['tel', 'Téléphone'], ['email', 'E-mail']], 'Poseurs / sous-traitants', '')}
  ${stable('catalogue', [['marque', 'Marque'], ['modele', 'Modèle'], ['debitV1', 'Débit vitesse 1 (m³/h)'], ['puissanceV1', 'Puissance V1 (W)'], ['hMin', 'H pose min (m)'], ['hMax', 'H pose max (m)'], ['bruit', 'Bruit sol dB(A)'], ['prix', 'Prix achat HT'], ['actif', 'Actif', 'chk'], ['note', 'Note', 'w']], 'Catalogue de déstratificateurs carénés', 'Seuls les modèles carénés thermostatés sont éligibles. Sans débit en vitesse 1, un modèle n\'est pas calculé.')}`;
  bindFields();
  $$('[data-sadd]').forEach(b => b.onclick = () => { const k = b.dataset.sadd; S[k] = S[k] || []; S[k].push(JSON.parse(JSON.stringify(BLANKS[k]))); dirtyS(); renderSettings(); });
  $$('[data-sdel]').forEach(b => b.onclick = () => { const [k, i] = b.dataset.sdel.split('.'); if (confirm('Supprimer cette ligne ?')) { S[k].splice(+i, 1); dirtyS(); renderSettings(); } });
}

window.addEventListener('beforeunload', e => { if (saveT || saveST) { flush(); e.preventDefault(); e.returnValue = ''; } });
boot();
