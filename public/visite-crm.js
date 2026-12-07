/* Lien CRM du formulaire de visite : pré-remplissage depuis le dossier et retour des réponses et des photos dans le CRM.
   S'active seulement quand l'adresse contient ?t=<jeton de visite créé par le CRM>. */
const CRM_T = new URLSearchParams(location.search).get('t');
let CRM_VT = null;

const crmNum = v => String(v == null ? '' : v).replace('.', ',');
function crmPre(p) {
  // les clés du formulaire, tirées du dossier (prefill créé par le CRM)
  const o = Object.assign({}, p.form || {});
  if (!o.client) o.client = p.client || '';
  if (!o.dossier) o.dossier = p.ref || '';
  if (!o.typeSite && /IND-BA-110|BAT-TH-142/.test(p.fiche || '')) o.typeSite = p.fiche;
  if (!o.contactNom) o.contactNom = p.contactNom || '';
  if (!o.contactFonction) o.contactFonction = p.contactFonction || '';
  if (!o.contactTel) o.contactTel = p.contactTel || '';
  if (!o.contactMail) o.contactMail = p.contactEmail || '';
  if (!o.consignes) o.consignes = p.instructions || '';
  if (!o.adresse && p.adresse) o.adresse = p.adresse;
  if (!o.siret) o.siret = p.siret || '';
  o.id = 'crm-' + CRM_T;
  Object.keys(o).forEach(k => { if (o[k] === '' || o[k] == null) delete o[k]; });
  return o;
}
function crmFillCells(cells) {
  if (!cells || !cells.length) return;
  $('#cells').innerHTML = ''; cellSeq = 0;
  cells.forEach(cd => {
    addCell(); const c = $$('.cell').pop();
    const set = (k, v) => { const e = $(`[data-k=${k}]`, c); if (e && v != null && v !== '') e.value = crmNum(v); };
    set('nom', cd.nom); set('longueur', cd.L); set('largeur', cd.l); set('hauteur', cd.hFaitage); set('hauteurBas', cd.hBas);
    const nm = $('[data-k=nom]', c); if (nm && cd.nom) nm.value = cd.nom;
    const L = $('[data-k=longueur]', c); if (L) L.oninput();
    const H = $('[data-k=hauteur]', c); if (H && H.value) H.oninput();
  });
}

async function crmInit() {
  if (!CRM_T) return;
  try {
    const r = await fetch('/api/vt?t=' + encodeURIComponent(CRM_T)); const v = await r.json();
    if (!r.ok) throw new Error(v.error || 'Lien invalide');
    CRM_VT = v;
    if (v.status === 'verrouillée') { const eb = $('#errBox'); eb.textContent = 'Cette visite a été verrouillée par le bureau : les réponses ne seront plus enregistrées dans le CRM.'; eb.classList.remove('hide'); }
    const o = crmPre(v.prefill || {}); PRE = o;
    let draftId = ''; try { draftId = (JSON.parse(localStorage.getItem(KEY) || '{}') || {}).prefillId || ''; } catch (_) { }
    $('#resume').classList.add('hide');
    if (draftId === o.id) { loadDraft(); applyPrefill(o); }
    else { try { localStorage.removeItem(KEY); } catch (_) { } applyPrefill(o); crmFillCells((v.prefill || {}).cells); }
    if (v.datePrevue && !val('date')) setv('date', v.datePrevue);
    if (v.assignee && !val('technicien')) setv('technicien', v.assignee);
    if (v.status === 'soumise') { const ok = $('#okBox'); ok.textContent = 'Cette visite a déjà été envoyée au bureau. Vous pouvez corriger puis renvoyer.'; ok.classList.remove('hide'); }
  } catch (e) { const eb = $('#errBox'); eb.textContent = 'Le lien du CRM ne répond pas (' + e.message + '). Vous pouvez remplir la visite : elle partira quand même par e-mail.'; eb.classList.remove('hide'); }
}

async function crmUpload(dataUrl, kind) {
  const r = await fetch('/api/vt?action=photo&t=' + encodeURIComponent(CRM_T), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ dataUrl, kind }) });
  const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || 'envoi'); return d.url;
}
// Envoi du rapport PDF, quelle que soit sa taille : en morceaux de 2 Mo réassemblés par le CRM
async function crmPDF(blob, busy) {
  const CH = 2 * 1024 * 1024, n = Math.ceil(blob.size / CH), uid = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const b64 = b => new Promise((ok, ko) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result).split(',')[1]); fr.onerror = ko; fr.readAsDataURL(b); });
  const post = async (action, body) => { for (let k = 0; k < 3; k++) { const r = await fetch(`/api/vt?action=${action}&t=` + encodeURIComponent(CRM_T), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); const d = await r.json().catch(() => ({})); if (r.ok) return d; if (k === 2) throw new Error(d.error || 'envoi'); } };
  for (let i = 0; i < n; i++) { busy.textContent = `Envoi du rapport PDF au CRM (${i + 1}/${n})…`; await post('part', { uid, i, data: await b64(blob.slice(i * CH, (i + 1) * CH)) }); }
  busy.textContent = 'Enregistrement du rapport PDF…';
  return (await post('assemble', { uid, n })).url;
}
const RAD = /radiant/i;
function crmCell(c, ph) {
  const gens = (c.apps || []).filter(a => a.type !== 'Radiants de zone ou de poste').map(a => ({ type: RAD.test(a.type) ? 'rad' : 'conv', designation: a.type || 'Appareil de chauffage', marque: a.marque || '', modele: '', nb: a.nb || 1, valeur: String(a.p || '').replace(',', '.'), unite: 'kW', lisible: 'oui', centrale: 'non' }));
  if (c.chaud === 'Oui' && c.nbChaud && c.puissChaud) gens.push({ type: 'conv', designation: 'Chaudière centrale' + ((c.alimente || []).length ? ' (alimente : ' + c.alimente.join(', ') + ')' : ''), marque: '', modele: '', nb: c.nbChaud, valeur: String(c.puissChaud).replace(',', '.'), unite: 'kW', lisible: 'oui', centrale: 'oui' });
  const dot = v => String(v || '').replace(',', '.').replace(/\s/g, '');
  return { nom: c.nom, L: dot(c.longueur), l: dot(c.largeur), surface: (c.longueur && c.largeur) ? '' : dot(c.surface), hFaitage: dot(c.hauteur), hBas: dot(c.hauteurBas), sStock: '', sExclu: '', niveaux: c.niveaux || '', closChauffe: 'oui', consigne: '', tSol: '', tPlafond: '', cta: 'non', thermostat: c.regul === 'Oui' ? 'oui' : c.regul === 'Non' ? 'non' : '', destratExist: c.destrat === 'Oui' ? 'oui' : c.destrat === 'Non' ? 'non' : '', modes: c.modes || [], generateurs: gens, photos: ph, notes: [c.precisions, (c.modes || []).includes('Radiants de zone ou de poste') ? 'Radiants de zone ou de poste présents (non pris en compte).' : ''].filter(Boolean).join(' ') };
}

// Envoie les photos, les signatures, le PDF et les réponses au CRM. Renvoie true si tout est enregistré.
async function crmSync(r) {
  if (!CRM_T || (CRM_VT && CRM_VT.status === 'verrouillée')) return false;
  const d = r.d, busy = $('#busy'); busy.classList.add('on');
  try {
    const keys = Object.keys(photos).filter(k => photos[k] && photos[k].length);
    const total = keys.reduce((s, k) => s + photos[k].length, 0); let n = 0;
    const urls = {};
    for (const k of keys) {
      urls[k] = [];
      for (const p of photos[k]) { n++; busy.textContent = `Envoi des photos au CRM (${n}/${total})…`; if (!p.url) p.url = await crmUpload(p.data, k.replace(/\W/g, '-')); urls[k].push(p.url); }
    }
    const sig = {};
    for (const [id, k] of [['sigTech', 'tech'], ['sigClient', 'client']]) { if (sigs[id] && sigs[id].has) { busy.textContent = 'Envoi des signatures…'; sig[k] = { url: await crmUpload(document.getElementById(id).toDataURL('image/png'), 'signature-' + k), nom: k === 'tech' ? d.technicien : d.sigClientNom, date: new Date().toISOString() }; } }
    let pdf = '';
    if (r.blob) { try { pdf = await crmPDF(r.blob, busy); } catch (_) { pdf = ''; } }
    const cellPh = id => { const o = {}; CELL_PHOTOS.forEach(([k]) => { if (urls[`c${id}.${k}`]) o[k] = urls[`c${id}.${k}`]; }); return o; };
    const answers = {
      source: 'formulaire-inertium', form: Object.assign({}, d, { cells: d.cells }), pdf,
      visite: { date: d.date, heure: d.heure, technicien: d.technicien, contactNom: d.contactNom, contactFonction: d.contactFonction, contactTel: d.contactTel, contactEmail: d.contactMail },
      entreprise: { siret: d.siret, raison: d.raisonSociale, siren: d.siren, nature: d.formeJuridique, naf: d.naf, dateCreation: d.dateCreation, tva: d.tva, effectif: d.effectif, dirigeant: d.dirigeants, siege: [d.siegeAdresse, [d.siegeCp, d.siegeVille].filter(Boolean).join(' ')].filter(Boolean).join(', '), adresse: [d.adresse, [d.cp, d.ville].filter(Boolean).join(' ')].filter(Boolean).join(' '), cp: d.cp, ville: d.ville, siretEtab: d.siretTravaux },
      cells: d.cells.map(c => crmCell(c, cellPh(c.id))),
      site: { compteurs: d.nbCompteurs, puissanceSouscrite: d.puissSouscrite, pdl: d.pdl, tableau: d.tableaux, acces: (d.acces || []).join(', '), sol: (d.sol || []).join(', '), horaires: d.horaires, creneaux: d.creneaux, contraintes: d.contraintes, observations: d.observations },
      photosSite: { facade: urls['site.facade'] || [], compteurs: urls['site.compteurs'] || [], tableaux: urls['site.disjoncteurs'] || [] },
      signatures: Object.assign({ clientNom: d.sigClientNom }, sig), _ts: Date.now()
    };
    busy.textContent = 'Enregistrement dans le CRM…';
    const res = await fetch('/api/vt?t=' + encodeURIComponent(CRM_T), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ answers, submit: true }) });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'CRM');
    return true;
  } catch (e) { return false; }
  finally { busy.classList.remove('on'); busy.textContent = 'Création du rapport…'; }
}
crmInit();
