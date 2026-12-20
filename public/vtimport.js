/* ---------- Import d'un rapport de VT externe (PDF, photos, Word) lu par l'IA ---------- */
const VTX = {
  pdfjs: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
  pdfWorker: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',
  mammoth: 'https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js',
  maxPages: 8, budget: 3.3e6
};
const vtxLoad = src => new Promise((ok, ko) => { if (document.querySelector(`script[src="${src}"]`)) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => ko(new Error('Chargement impossible : ' + src)); document.head.appendChild(s); });
const vtxDataUrl = file => new Promise((ok, ko) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = ko; fr.readAsDataURL(file); });
function vtxCanvasJPEG(cv, q) { return cv.toDataURL('image/jpeg', q); }
async function vtxImage(file, max = 1400) {
  const url = await vtxDataUrl(file);
  const im = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = url; });
  const k = Math.min(1, max / Math.max(im.width, im.height)); const cv = document.createElement('canvas');
  cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
  return vtxCanvasJPEG(cv, 0.7);
}
async function vtxPDF(file, step) {
  await vtxLoad(VTX.pdfjs); pdfjsLib.GlobalWorkerOptions.workerSrc = VTX.pdfWorker;
  const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
  let text = ''; const images = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    step(`Lecture de la page ${p} sur ${pdf.numPages}…`);
    const page = await pdf.getPage(p);
    const tc = await page.getTextContent(); let line = '', lastY = null;
    tc.items.forEach(it => { const y = it.transform[5]; if (lastY !== null && Math.abs(y - lastY) > 3) { text += line.trim() + '\n'; line = ''; } line += it.str + ' '; lastY = y; });
    text += line.trim() + `\n--- fin de la page ${p} ---\n`;
    if (p <= VTX.maxPages) {
      const vp0 = page.getViewport({ scale: 1 }); const vp = page.getViewport({ scale: Math.min(2, 1150 / vp0.width) });
      const cv = document.createElement('canvas'); cv.width = vp.width; cv.height = vp.height;
      await page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
      images.push(vtxCanvasJPEG(cv, 0.6));
    }
  }
  return { text, images, pages: pdf.numPages };
}
async function vtxRead(files, step) {
  let text = '', images = [], pages = 0;
  for (const f of files) {
    const n = f.name.toLowerCase();
    if (f.type === 'application/pdf' || n.endsWith('.pdf')) { const r = await vtxPDF(f, step); text += `\n=== ${f.name} ===\n` + r.text; images.push(...r.images); pages += r.pages; }
    else if (/\.docx$/.test(n)) { step('Lecture du document Word…'); await vtxLoad(VTX.mammoth); const r = await mammoth.extractRawText({ arrayBuffer: await f.arrayBuffer() }); text += `\n=== ${f.name} ===\n` + r.value; }
    else if (f.type.startsWith('image/')) { step('Préparation des photos…'); images.push(await vtxImage(f)); }
    else if (/\.(txt|csv)$/.test(n)) text += `\n=== ${f.name} ===\n` + await f.text();
    else throw new Error(`Format non pris en charge : ${f.name} (PDF, Word .docx, photos ou texte)`);
  }
  // reste sous la limite d'envoi : on retire les dernières images si besoin
  while (images.length && (text.length + images.reduce((s, u) => s + u.length, 0)) > VTX.budget) images.pop();
  return { text, images, pages };
}

const vtxNum = v => { const s = String(v == null ? '' : v).replace(/\s/g, '').replace(',', '.').replace(/[^\d.\-]/g, ''); return s && !isNaN(+s) ? s : ''; };
const vtxYN = v => { const s = String(v || '').toLowerCase(); return /^o|^y|^true/.test(s) ? 'oui' : /^n|^false/.test(s) ? 'non' : ''; };
function vtxCell(c, i) {
  c = c || {};
  const gens = (Array.isArray(c.generateurs) ? c.generateurs : []).map(g => ({ type: g.type === 'rad' ? 'rad' : 'conv', designation: String(g.designation || 'Appareil de chauffage'), marque: String(g.marque || ''), modele: String(g.modele || ''), nb: vtxNum(g.nb) || '1', valeur: vtxNum(g.valeur), unite: 'kW', lisible: vtxYN(g.lisible) || 'oui', centrale: vtxYN(g.centrale) || 'non' }));
  const L = vtxNum(c.L), l = vtxNum(c.l);
  return { nom: String(c.nom || 'Cellule ' + (i + 1)), L, l, surface: L && l ? '' : vtxNum(c.surface), hFaitage: vtxNum(c.hFaitage), hBas: vtxNum(c.hBas), sStock: vtxNum(c.sStock), sExclu: vtxNum(c.sExclu), niveaux: String(c.niveaux || ''),
    closChauffe: vtxYN(c.closChauffe) || 'oui', consigne: vtxNum(c.consigne), tSol: vtxNum(c.tSol), tPlafond: vtxNum(c.tPlafond), cta: vtxYN(c.cta) || 'non', pontRoulant: vtxYN(c.pontRoulant), pontH: vtxNum(c.pontH),
    thermostat: vtxYN(c.thermostat), destratExist: vtxYN(c.destratExist), modes: Array.isArray(c.modes) ? c.modes.map(String) : [], generateurs: gens.length ? gens : [{ type: 'conv', designation: 'Appareil de chauffage', marque: '', modele: '', nb: 1, valeur: '', unite: 'kW', lisible: 'oui' }],
    photos: {}, notes: String(c.notes || '') };
}

const vtxNorm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/\b(SARL|SAS|SASU|SA|EURL|SCI|SNC)\b/g, '').replace(/[^A-Z0-9]/g, '');
function vtxPreview(x, files) {
  const v = x.visite || {}, e = x.entreprise || {}, cells = (x.cells || []).map(vtxCell);
  const kw = c => c.generateurs.reduce((s, g) => s + (+g.nb || 0) * (+g.valeur || 0), 0);
  const surf = c => c.L && c.l ? (+c.L * +c.l) : (+c.surface || 0);
  const fmt = (n, d = 0) => n ? n.toLocaleString('fr-FR', { maximumFractionDigits: d }) : '–';
  return `<div class="card" id="vtxPrev"><h2>Ce que le rapport contient</h2>
    <p class="sub">${esc(files.map(f => f.name).join(', '))} · visite du ${esc(frDate(v.date) || '–')}${v.technicien ? ' par ' + esc(v.technicien) : ''}${v.societe ? ' (' + esc(v.societe) + ')' : ''}</p>
    <table class="tbl"><tbody>
      <tr><td>Client</td><td><b>${esc(e.raison || '–')}</b> ${e.siret ? '· SIRET ' + esc(e.siret) : ''}</td></tr>
      <tr><td>Adresse des travaux</td><td>${esc([e.adresse, [e.cp, e.ville].filter(Boolean).join(' ')].filter(Boolean).join(', ') || '–')}</td></tr>
      <tr><td>Contact sur site</td><td>${esc([v.contactNom, v.contactFonction, v.contactTel, v.contactEmail].filter(Boolean).join(' · ') || '–')}</td></tr>
      <tr><td>Fiche</td><td>${esc(x.fiche || 'non déterminée')}</td></tr>
    </tbody></table>
    <table class="tbl" style="margin-top:12px"><thead><tr><th>Cellule</th><th>Surface</th><th>Hauteur</th><th>Chauffage</th><th>Puissance</th></tr></thead><tbody>
      ${cells.map(c => `<tr><td>${esc(c.nom)}</td><td>${fmt(surf(c), 1)} m²</td><td>${c.hFaitage ? esc(c.hFaitage.replace('.', ',')) + ' m' : '<span class="pill b">manquante</span>'}</td><td>${esc(c.generateurs.map(g => `${g.nb} × ${g.designation}${g.type === 'rad' ? ' (radiatif)' : ''}`).join(', '))}</td><td>${fmt(kw(c), 1)} kW</td></tr>`).join('') || '<tr><td colspan="5">Aucune cellule trouvée</td></tr>'}
    </tbody></table>
    ${D.client && D.client.raison && e.raison && vtxNorm(D.client.raison) !== vtxNorm(e.raison) ? `<div class="alert bad small" style="margin-top:12px">Le rapport concerne « ${esc(e.raison)} » alors que le dossier est celui de « ${esc(D.client.raison)} ». Vérifiez que c'est le bon rapport.</div>` : ''}
    ${(x.manquants || []).length ? `<div class="alert warn small" style="margin-top:12px"><b>À compléter :</b> ${esc(x.manquants.join(' ; '))}</div>` : ''}
    <p class="small muted" style="margin-top:10px">Les champs du dossier déjà remplis ne sont pas écrasés, sauf les cellules si vous cochez la case.</p>
    <div class="row" style="margin-top:8px">${D.cells.length ? `<label class="small"><input type="checkbox" id="vtxRepl" checked> Remplacer les ${D.cells.length} cellule(s) du dossier</label>` : ''}
    <span style="flex:1"></span><button class="btn s" id="vtxCancel">Annuler</button><button class="btn p" id="vtxApply">Remplir le dossier</button></div></div>`;
}

async function vtxApply(x, files, urls) {
  const v = x.visite || {}, e = x.entreprise || {}, set = (o, k, val) => { if (val && !o[k]) o[k] = String(val); };
  const cells = (x.cells || []).map(vtxCell);
  const repl = $('#vtxRepl') ? $('#vtxRepl').checked : true;
  if (cells.length) D.cells = repl ? cells : D.cells.concat(cells);
  D.client = D.client || {}; D.travaux = D.travaux || {}; D.contact = D.contact || {};
  [['raison', e.raison], ['siret', String(e.siret || '').replace(/\D/g, '')], ['siren', e.siren], ['naf', e.naf], ['tva', e.tva], ['dirigeant', e.dirigeant], ['siege', e.siege]].forEach(([k, val]) => set(D.client, k, val));
  // l'adresse des travaux est reprise d'un bloc, seulement si le dossier n'en a pas
  if (!D.travaux.adresse) [['adresse', e.adresse], ['cp', e.cp], ['ville', e.ville]].forEach(([k, val]) => set(D.travaux, k, val));
  set(D.travaux, 'siretEtab', String(e.siretEtab || '').replace(/\D/g, ''));
  [['nom', v.contactNom], ['fonction', v.contactFonction], ['tel', v.contactTel], ['email', v.contactEmail]].forEach(([k, val]) => set(D.contact, k, val));
  if (!D.fiche && /^(IND-BA-110|BAT-TH-142)$/.test(x.fiche || '')) D.fiche = x.fiche;
  const s = x.site || {}; D.site = D.site || {}; Object.keys(s).forEach(k => set(D.site, k, s[k]));
  D.vt = D.vt || {};
  D.vt.externe = { fichiers: files.map((f, i) => ({ nom: f.name, url: urls[i] || '' })), societe: v.societe || '', importedAt: new Date().toISOString(), manquants: x.manquants || [] };
  D.vt.importedAt = D.vt.externe.importedAt; D.vt.date = /^\d{4}-\d{2}-\d{2}$/.test(v.date || '') ? v.date : (D.vt.date || today()); D.vt.technicien = [v.technicien, v.societe].filter(Boolean).join(' – ');
  setStep('vtrecue', D.vt.date);
  D.docs = D.docs || {}; D.docs.vt = Object.assign(D.docs.vt || {}, { statut: 'reçu' }, urls.find(Boolean) ? { url: urls.find(Boolean), nom: files[0].name } : {});
  await saveD(); toast('Dossier rempli à partir du rapport'); location.hash = '#/d/' + D.id + '/technique';
}

function vtxCard() {
  const x = D.vt && D.vt.externe;
  return `<div class="card" id="vtxCard"><h2>${D.vt && D.vt.id ? 'Le rapport vient d\'une entreprise tiers ?' : 'Importer le rapport'}</h2>
    <p class="sub">PDF, Word ou photos des pages. Il est lu automatiquement et remplit le client, le contact, les cellules et les appareils de chauffage.</p>
    ${x ? `<div class="alert ok small">Rapport importé le ${new Date(x.importedAt).toLocaleString('fr-FR')}${x.societe ? ' (' + esc(x.societe) + ')' : ''} : ${x.fichiers.map((f, i) => f.url ? `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.nom)}</a>` : `${esc(f.nom)} <label class="btn s">Joindre le fichier<input type="file" class="hide" data-rpext="${i}" accept=".pdf,.doc,.docx,image/*"></label>`).join(', ')}</div>` : ''}
    <div class="row"><label class="btn ${x ? 's' : 'p'}">Choisir le rapport<input type="file" id="vtxFile" class="hide" multiple accept=".pdf,.docx,.txt,image/*,application/pdf"></label>
    <span class="small muted" id="vtxStep"></span></div></div>`;
}

(function () {
  const st = document.createElement('style');
  st.textContent = `.vtopts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--space-3);margin-top:var(--space-3)}
.vtopt{display:flex;flex-direction:column;gap:var(--space-1);text-align:left;font:inherit;color:var(--color-ink);background:var(--color-surface);border:1.5px solid var(--color-rule);border-radius:var(--r);padding:var(--space-4);cursor:pointer;transition:border-color .15s,box-shadow .15s}
.vtopt b{font-size:16px}
.vtopt span{font-size:14px;color:var(--color-muted)}
.vtopt:hover{border-color:var(--color-brand)}
.vtopt:focus-visible{outline:2px solid var(--color-brand);outline-offset:2px}
.vtopt[aria-pressed="true"]{border-color:var(--color-brand);box-shadow:inset 0 0 0 1.5px var(--color-brand);background:var(--color-brand-soft)}
.vtalt{margin-top:var(--space-2)}
@media (max-width:700px){.vtopts{grid-template-columns:1fr}}
@media (prefers-reduced-motion:reduce){.vtopt{transition:none}}`;
  document.head.appendChild(st);
})();

function vtxBind() {
  $('#vtxFile').onchange = async ev => {
    const files = [...ev.target.files]; ev.target.value = ''; if (!files.length) return;
    const step = t => { $('#vtxStep').textContent = t; };
    const old = $('#vtxPrev'); if (old) old.remove();
    try {
      const doc = await vtxRead(files, step);
      step('Enregistrement du rapport dans le dossier…');
      const urls = [];
      for (const f of files) { let u = ''; if (f.size <= 3.2e6) { try { u = (await api('upload', { body: { dataUrl: await vtxDataUrl(f), name: 'VT-externe-' + f.name, dossierId: D.id } })).url; } catch (_) { } } urls.push(u); }
      step('Lecture du rapport par l\'IA (20 à 60 secondes)…');
      const r = await fetch('/api/extract', { method: 'POST', headers: { 'x-key': KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ name: files.map(f => f.name).join(', '), text: doc.text, images: doc.images, fiche: D.fiche || '', typeOp: D.typeOp || '' }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'Lecture impossible');
      step('');
      $('#vtxCard').insertAdjacentHTML('afterend', vtxPreview(d.data, files));
      $('#vtxPrev').scrollIntoView({ behavior: 'smooth', block: 'start' });
      $('#vtxCancel').onclick = () => $('#vtxPrev').remove();
      $('#vtxApply').onclick = () => vtxApply(d.data, files, urls);
    } catch (e) { step(''); toast(e.message || 'Lecture impossible'); }
  };
}

const _tabVT_x = tabVT;
tabVT = async function () {
  await _tabVT_x();
  if (!['admin', 'commercial'].includes((typeof ME !== 'undefined' && ME && ME.role) || 'admin')) return;
  const tab = $('#tab'); if (!tab || $('#vtxCard')) return;
  D.vt = D.vt || {};
  if (D.vt.id) {
    // un lien de VT existe déjà : l'import reste possible, en bas de page
    tab.insertAdjacentHTML('beforeend', vtxCard()); vtxBind(); return;
  }
  // pas encore de VT : on choisit entre le lien au technicien et l'import d'un rapport
  const form = $('#mkvt') && $('#mkvt').closest('.card');
  tab.insertAdjacentHTML('afterbegin', `<div class="card"><h2>Visite technique</h2><p class="sub">Comment la visite est-elle faite ?</p>
    <div class="vtopts"><button type="button" class="vtopt" data-m="link" aria-pressed="false"><b>Envoyer un lien à un technicien</b><span>Il remplit le formulaire Inertium sur son téléphone, déjà rempli avec les données du dossier.</span></button>
    <button type="button" class="vtopt" data-m="import" aria-pressed="false"><b>Importer un rapport déjà fait</b><span>Rapport d'une entreprise tiers en PDF, Word ou photos : il est lu et remplit le dossier.</span></button></div></div>`);
  const choice = tab.firstElementChild;
  choice.insertAdjacentHTML('afterend', vtxCard()); vtxBind();
  const card = $('#vtxCard');
  if (form) { const h = form.querySelector('h2'); if (h) h.textContent = 'Lien pour le technicien'; }
  const pick = m => {
    D.vt.choix = m;
    $$('.vtopt').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.m === m)));
    if (form) form.classList.toggle('hide', m !== 'link');
    card.classList.toggle('hide', m !== 'import');
    const pv = $('#vtxPrev'); if (pv && m !== 'import') pv.remove();
  };
  $$('.vtopt').forEach(b => b.onclick = () => pick(b.dataset.m));
  pick(D.vt.externe ? 'import' : (D.vt.choix || ''));
};

// ---------- Rapport d'une opération autre que la déstratification : bâtiment et chaufferie ----------
const vtxIsDestrat = () => /^(IND-BA-110|BAT-TH-142)$/.test(D.fiche || '');
const _vtxPreview_gen = vtxPreview;
vtxPreview = function (x, files) {
  if (vtxIsDestrat() || !(x.chauffage || x.batiment)) return _vtxPreview_gen(x, files);
  const v = x.visite || {}, e = x.entreprise || {}, b = x.batiment || {}, ch = x.chauffage || {}, ch0 = Array.isArray(ch.chaudieres) ? ch.chaudieres : [];
  const row = (k, val) => val ? `<tr><td>${k}</td><td>${esc(val)}</td></tr>` : '';
  const P = (D.pac || {}).site || {}, has = (P.chaudieres || []).length;
  return `<div class="card" id="vtxPrev"><h2>Ce que le rapport contient</h2>
    <p class="sub">${esc(files.map(f => f.name).join(', '))}, visite du ${esc(frDate(v.date) || '–')}${v.technicien ? ' par ' + esc(v.technicien) : ''}${v.societe ? ' (' + esc(v.societe) + ')' : ''}. Lu pour l'opération ${esc(D.fiche || 'du dossier')}.</p>
    <table class="tbl"><tbody>
      <tr><td>Bénéficiaire</td><td><b>${esc(e.raison || '–')}</b>${e.siret ? ', SIRET ' + esc(e.siret) : ''}</td></tr>
      <tr><td>Adresse des travaux</td><td>${esc([e.adresse, [e.cp, e.ville].filter(Boolean).join(' ')].filter(Boolean).join(', ') || '–')}</td></tr>
      <tr><td>Contact sur site</td><td>${esc([v.contactNom, v.contactFonction, v.contactTel, v.contactEmail].filter(Boolean).join(', ') || '–')}</td></tr>
      ${row('Bâtiment', [b.type, b.nbBatiments && b.nbBatiments + ' bâtiment(s)', b.nbLogements && b.nbLogements + ' logements', b.surface && b.surface + ' m²', b.niveaux && b.niveaux + ' niveaux', b.annee && 'construit en ' + b.annee].filter(Boolean).join(', '))}
      ${row('Régime d\'eau', ch.regime && ch.regime + ' °C')}${row('Émetteurs', ch.emetteurs)}${row('Eau chaude sanitaire', ch.ecs)}${row('Besoin / déperditions', ch.besoin && ch.besoin + ' kW')}${row('Température de base', ch.tbase && ch.tbase + ' °C')}
      ${row('Circulateurs, équilibrage', ch.pompes)}${row('Régulation', ch.regulation)}${row('Chaufferie', ch.local)}${row('Isolation', (x.isolation || {}).description)}
    </tbody></table>
    <table class="tbl" style="margin-top:12px"><thead><tr><th>Chaudière existante</th><th>Nombre</th><th>Puissance unitaire</th><th>Énergie</th><th>Année</th></tr></thead><tbody>
      ${ch0.length ? ch0.map(c => `<tr><td>${esc([c.marque, c.modele].filter(Boolean).join(' ') || 'Chaudière')}${c.etat ? `<div class="small muted">${esc(c.etat)}</div>` : ''}</td><td>${esc(c.nb || '1')}</td><td>${c.puissance ? esc(String(c.puissance).replace('.', ',')) + ' kW' : '<span class="pill b">manquante</span>'}</td><td>${esc(c.energie || '–')}</td><td>${esc(c.annee || '–')}</td></tr>`).join('') : '<tr><td colspan="5" class="muted">Aucune chaudière décrite</td></tr>'}
    </tbody></table>
    ${D.client && D.client.raison && e.raison && vtxNorm(D.client.raison) !== vtxNorm(e.raison) ? `<div class="alert warn small" style="margin-top:12px">Le rapport nomme « ${esc(e.raison)} » alors que le dossier est celui de « ${esc(D.client.raison)} ». Vérifiez que c'est le bon rapport (pour une copropriété, le rapport peut nommer un occupant ou le syndic).</div>` : ''}
    ${(x.manquants || []).length ? `<div class="alert warn small" style="margin-top:12px"><b>À compléter :</b> ${esc(x.manquants.join(' ; '))}</div>` : ''}
    <p class="small muted" style="margin-top:10px">Les champs du dossier déjà remplis ne sont pas écrasés${has ? ', sauf les chaudières si vous cochez la case' : ''}.</p>
    <div class="row" style="margin-top:8px">${has && ch0.length ? `<label class="small"><input type="checkbox" id="vtxReplCh" checked> Remplacer les ${has} chaudière(s) du dossier</label>` : ''}
    <span style="flex:1"></span><button class="btn s" id="vtxCancel">Annuler</button><button class="btn p" id="vtxApply">Remplir le dossier</button></div></div>`;
};
const _vtxApply_gen = vtxApply;
vtxApply = async function (x, files, urls) {
  if (vtxIsDestrat() || !(x.chauffage || x.batiment)) return _vtxApply_gen(x, files, urls);
  const ch = x.chauffage || {}, b = x.batiment || {}, num = v => { const m = String(v || '').replace(',', '.').match(/-?\d+(\.\d+)?/); return m ? m[0] : ''; };
  const xx = Object.assign({}, x, { cells: [] });
  // chaufferie : reprise dans l'étude PAC (chaudières existantes, régime, besoin, température de base)
  const p = D.pac = D.pac || {}; p.site = p.site || { tbase: '', regime: 55, besoin: '', chaudieres: [] }; p.site.chaudieres = p.site.chaudieres || [];
  const ens = { gaz: 'gaz', fioul: 'fioul', charbon: 'charbon' };
  const list = (Array.isArray(ch.chaudieres) ? ch.chaudieres : []).flatMap(c => Array.from({ length: Math.max(1, Math.min(20, parseInt(c.nb, 10) || 1)) }, () => ({ marque: String(c.marque || ''), ref: String(c.modele || ''), p: num(c.puissance), energie: ens[String(c.energie || '').toLowerCase()] || (c.energie ? 'autre' : 'gaz'), annee: num(c.annee) })));
  if (list.length && (!p.site.chaudieres.length || ($('#vtxReplCh') && $('#vtxReplCh').checked))) { p.site.chaudieres = list; (p.variantes || []).forEach(v => { if (v.config === 'hyb_cons') v.conservees = list.map((_, i) => i); }); }
  if (num(ch.regime) && (!p.site.regime || p.site.regime === 55)) p.site.regime = +num(ch.regime);
  if (num(ch.besoin) && !p.site.besoin) p.site.besoin = num(ch.besoin);
  if (num(ch.tbase) && !p.site.tbase) p.site.tbase = num(ch.tbase);
  D.batiment_vt = { type: b.type || '', nbBatiments: b.nbBatiments || '', nbLogements: b.nbLogements || '', surface: b.surface || '', niveaux: b.niveaux || '', annee: b.annee || '', emetteurs: ch.emetteurs || '', ecs: ch.ecs || '', pompes: ch.pompes || '', regulation: ch.regulation || '', chaufferie: ch.local || '', isolation: (x.isolation || {}).description || '', observations: [b.observations, ch.observations].filter(Boolean).join(' ') };
  return _vtxApply_gen(xx, files, urls);
};
