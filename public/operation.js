/* ---------- Opération du dossier : type d'opérations CEE comme dans Pixel, toutes les fiches, typologie et type de bénéficiaire ----------
   Le type d'opérations filtre la liste des fiches (toutes les fiches en vigueur, plus seulement la déstratification).
   D.typeOp garde le choix, D.secteur reste le secteur de calcul (TVA, B2C / B2B, devis). */
const TYPES_OP = [
  ['residentiel', 'Bâtiment résidentiel', 'residentiel'],
  ['tertiaire', 'Bâtiment tertiaire', 'tertiaire'],
  ['industriel', 'Industrie', 'industriel'],
  ['reseaux', 'Réseau', 'reseaux'],
  ['transport', 'Transport', 'transport'],
  ['agricole', 'Agriculture', 'agricole'],
  ['maison', 'Maison individuelle', 'maison'],
  ['renov_maison', 'Rénovation globale d\'une maison', 'maison'],
  ['renov_bat', 'Rénovation globale d\'un bâtiment', 'residentiel'],
  ['ampleur', 'Rénovation d\'ampleur', 'maison'],
  ['libre', 'Devis libre', 'libre'],
  ['solaire', 'Panneau solaire', 'libre'],
  ['diverses', 'Opérations diverses', '']
];
const BENEF_TYPES = ['Bailleur social', 'Syndic de copropriété professionnel', 'Entreprise (grande, PME, TPE, EI, SCI, SEM, publique, privée, parapublique, etc.)',
  'Établissement (hôpitaux, écoles, universités, monastères, couvents, etc.)', 'Collectivité territoriale / mairie',
  'Organisation professionnelle (associations, fédérations, syndicats, etc.)', 'Syndic de copropriété bénévole', 'Particulier'];
const BENEF_QUAL = ['Propriétaire', 'Locataire', 'Propriétaire bailleur', 'Occupant à titre gratuit', 'Mandataire ou gestionnaire'];
const TYPO_GROUPES = {
  residentiel: ['Immeuble collectif en copropriété', 'Logement social', 'Résidence services, résidence étudiante', 'Résidence autonomie, foyer (non médicalisé)', 'Maison individuelle'],
  tertiaire: ['Bureaux', 'Enseignement : école, collège, lycée', 'Enseignement supérieur, université', 'Santé : hôpital, clinique', 'Santé : EHPAD médicalisé', 'Santé : centre médical, maison de santé', 'Hôtellerie, restauration', 'Commerce, grande surface', 'Équipement sportif, gymnase, piscine', 'Salle polyvalente, ERP', 'Lieu de culte, monastère, couvent', 'Entrepôt chauffé, logistique', 'Administration, mairie'],
  industriel: ['Atelier de fabrication', 'Usinage, mécanique', 'Logistique process', 'Agroalimentaire', 'Chimie, plasturgie, process', 'Froid industriel'],
  agricole: ['Serre', 'Élevage', 'Stockage, séchage', 'Exploitation laitière'],
  reseaux: ['Réseau de chaleur', 'Réseau de froid', 'Éclairage public'],
  transport: ['Collectivité, flotte publique', 'Entreprise, flotte de véhicules', 'Transporteur routier', 'Taxi, VTC', 'Transport de voyageurs (bus, cars)', 'Fluvial, maritime, pêche', 'Ferroviaire', 'Particulier']
};
const TYPO_LAB = { residentiel: 'Résidentiel', tertiaire: 'Tertiaire', industriel: 'Industrie', agricole: 'Agriculture', reseaux: 'Réseau', transport: 'Transport' };

function typeOpOf(d) {
  if (d.typeOp) return d.typeOp;
  if (d.secteur && TYPES_OP.some(t => t[0] === d.secteur)) return d.secteur;
  const f = d.fiche || '';
  return /^IND-/.test(f) ? 'industriel' : /^BAT-/.test(f) ? 'tertiaire' : /^BAR-/.test(f) ? 'residentiel' : /^TRA-/.test(f) ? 'transport' : /^AGRI-/.test(f) ? 'agricole' : /^RES-/.test(f) ? 'reseaux' : '';
}
function fichesOfType(t) {
  const all = () => Object.keys(FICHES_CEE).filter(k => k !== 'maison').flatMap(k => FICHES_CEE[k]);
  const uniq = L => { const s = new Set(); return L.filter(x => !s.has(x[0]) && s.add(x[0])).sort((a, b) => a[0].localeCompare(b[0])); };
  if (t === 'libre' || t === 'solaire') return [];
  if (t === 'renov_maison' || t === 'ampleur') return uniq(all().filter(x => /^BAR-TH-17[45]$/.test(x[0]) || /rénovation (globale|d'ampleur)/i.test(x[1]) && /^BAR-/.test(x[0])));
  if (t === 'renov_bat') return uniq(all().filter(x => /rénovation globale|rénovation d'ampleur/i.test(x[1])));
  if (t === 'diverses' || !t) return uniq(all());
  return uniq(FICHES_CEE[t] || []);
}
// détails d'opération par fiche, repris de Pixel (Détail de l'opération)
const FICHE_DETAILS = {
  'BAR-EN-101': ['Comble perdu soufflé', 'Comble perdu déroulé', 'Toiture'],
  'BAR-EN-102': ['Murs', 'Pignons'],
  'BAR-EN-103': ['Plafond autres', 'Plafond garage', 'Plafond sous-sol', 'Plafond cave', 'Vide sanitaire'],
  'BAR-EN-106': ['Comble perdu', 'Rampant'],
  'BAR-TH-125': ['Système de ventilation double flux modulé', 'Système de ventilation double flux autoréglable'],
  'BAR-TH-161': ['Points singuliers hors échangeurs à plaques', 'Échangeurs à plaques']
};
function opFicheOptions(t, cur, detail) {
  const L = fichesOfType(t), sel = (c, d) => c === cur && (!d || d === detail || (!detail && d === (FICHE_DETAILS[c] || [])[0]));
  const one = ([c, l]) => FICHE_DETAILS[c]
    ? `<optgroup label="${c} ${esc(l)}">${FICHE_DETAILS[c].map(d => `<option value="${c}|${esc(d)}" ${sel(c, d) ? 'selected' : ''}>${esc(d)}</option>`).join('')}</optgroup>`
    : `<option value="${c}" ${c === cur ? 'selected' : ''}>${c} ${esc(l)}</option>`;
  let h = `<option value="">${t === 'libre' || t === 'solaire' ? 'Sans fiche CEE' : '– choisir –'}</option>` + L.map(one).join('');
  if (cur && !L.some(x => x[0] === cur)) h += `<option value="${esc(cur)}" selected>${esc(cur)} ${esc((typeof FICHE_TITRE !== 'undefined' && FICHE_TITRE[cur]) || '')}${typeof REG_SUPPR !== 'undefined' && REG_SUPPR[cur] ? ' (supprimée)' : ''}</option>`;
  return h;
}
// valeur « CODE|détail » : fiche et détail d'opération rangés séparément
function opSplitFiche(v) { const [c, d] = String(v || '').split('|'); D.fiche = c || ''; D.ficheDetail = d || ''; }
function opTypoOptions(t, cur) {
  const base = { maison: 'residentiel', renov_maison: 'residentiel', renov_bat: 'residentiel', ampleur: 'residentiel' }[t] || t;
  const groups = base && TYPO_GROUPES[base] ? [[base]] : Object.keys(TYPO_GROUPES).map(k => [k]);
  let h = '<option value=""></option>', seen = new Set();
  groups.forEach(([k]) => { h += `<optgroup label="${TYPO_LAB[k]}">${TYPO_GROUPES[k].map(x => { const v = TYPO_LAB[k] + ' – ' + x; seen.add(v); return `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(x)}</option>`; }).join('')}</optgroup>`; });
  if (typeof TYPOLOGIES !== 'undefined') h += `<optgroup label="Déstratification">${TYPOLOGIES.filter(x => !seen.has(x)).map(x => { seen.add(x); return `<option ${x === cur ? 'selected' : ''}>${esc(x)}</option>`; }).join('')}</optgroup>`;
  if (cur && !seen.has(cur)) h += `<option selected>${esc(cur)}</option>`;
  return h;
}

function opEnhance(tab) {
  if (!D) return;
  const t = typeOpOf(D);
  $$('select[data-b="fiche"]').forEach(sel => {
    sel.innerHTML = opFicheOptions(t, D.fiche || '', D.ficheDetail || '');
    if (!sel.dataset.split) { sel.dataset.split = '1'; sel.addEventListener('change', () => { opSplitFiche(sel.value); dirtyD(); }); }
    const lab = sel.closest('label');
    if (lab && !lab.previousElementSibling?.matches?.('.opType')) {
      lab.insertAdjacentHTML('beforebegin', `<label class="f opType">Type d'opérations CEE<select data-optype="1"><option value="">– choisir –</option>${TYPES_OP.map(([k, l]) => `<option value="${k}" ${k === t ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`);
    }
  });
  $$('select[data-b="typologie"]').forEach(sel => { sel.innerHTML = opTypoOptions(t, D.typologie || ''); });
  const typo = $('select[data-b="typologie"]'), tl = typo && typo.closest('label');
  if (tl && !$('#opBenef')) {
    D.client = D.client || {};
    tl.insertAdjacentHTML('afterend', `<label class="f" id="opBenef">Type de bénéficiaire<select data-obf="typeBenef"><option value=""></option>${BENEF_TYPES.map(x => `<option ${x === D.client.typeBenef ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>
      <label class="f">Qualité du bénéficiaire<select data-obf="qualite"><option value=""></option>${BENEF_QUAL.map(x => `<option ${x === D.client.qualite ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>`);
  }
  $$('[data-optype]').forEach(s => s.onchange = () => {
    const v = s.value, row = TYPES_OP.find(x => x[0] === v);
    D.typeOp = v;
    if (row && row[2]) D.secteur = row[2];
    else if (v === 'diverses' && D.fiche) D.secteur = /^IND-/.test(D.fiche) ? 'industriel' : /^BAT-/.test(D.fiche) ? 'tertiaire' : /^TRA-/.test(D.fiche) ? 'transport' : /^AGRI-/.test(D.fiche) ? 'agricole' : /^RES-/.test(D.fiche) ? 'reseaux' : 'residentiel';
    if (D.fiche && !fichesOfType(v).some(x => x[0] === D.fiche)) D.fiche = '';
    dirtyD(); renderDossier(tab);
  });
  $$('[data-obf]').forEach(s => s.onchange = () => {
    D.client[s.dataset.obf] = s.value;
    if (s.dataset.obf === 'typeBenef') D.client.particulier = s.value === 'Particulier';
    dirtyD();
  });
}
/* ---------- Activité du bénéficiaire (code NAF) et usage du site ----------
   Le type d'opérations suit l'usage du bâtiment de CE site : un industriel peut avoir un entrepôt (tertiaire),
   un tertiaire un site de production (industrie). Le code NAF ne sert qu'à proposer une typologie. */
const NAF_RULES = [
  [/^87\.10/, 'tertiaire', 'Tertiaire – Santé : EHPAD médicalisé', 'Santé (hébergement médicalisé)'],
  [/^86\.10/, 'tertiaire', 'Tertiaire – Santé : hôpital, clinique', 'Santé (hôpital, clinique)'],
  [/^86\./, 'tertiaire', 'Tertiaire – Santé : centre médical, maison de santé', 'Santé'],
  [/^87\.(20|30|90)/, 'residentiel', 'Résidentiel – Résidence autonomie, foyer (non médicalisé)', 'Hébergement social non médicalisé'],
  [/^85\.(1|2|3)/, 'tertiaire', 'Tertiaire – Enseignement : école, collège, lycée', 'Enseignement'],
  [/^85\.4/, 'tertiaire', 'Tertiaire – Enseignement supérieur, université', 'Enseignement supérieur'],
  [/^(55|56)\./, 'tertiaire', 'Tertiaire – Hôtellerie, restauration', 'Hôtellerie, restauration'],
  [/^47\./, 'tertiaire', 'Tertiaire – Commerce, grande surface', 'Commerce de détail'],
  [/^46\./, 'tertiaire', 'Tertiaire – Entrepôt chauffé, logistique', 'Commerce de gros'],
  [/^52\.1/, 'tertiaire', 'Tertiaire – Entrepôt chauffé, logistique', 'Entreposage'],
  [/^93\.1/, 'tertiaire', 'Tertiaire – Équipement sportif, gymnase, piscine', 'Activités sportives'],
  [/^84\./, 'tertiaire', 'Tertiaire – Administration, mairie', 'Administration publique'],
  [/^94\.91/, 'tertiaire', 'Tertiaire – Lieu de culte, monastère, couvent', 'Organisation religieuse'],
  [/^(64|65|66|69|70|71|72|73|74|78|82)\./, 'tertiaire', 'Tertiaire – Bureaux', 'Activité de bureaux'],
  [/^68\.(20|32)/, 'residentiel', 'Résidentiel – Immeuble collectif en copropriété', 'Gestion immobilière'],
  [/^10\.|^11\./, 'industriel', 'Industrie – Agroalimentaire', 'Industrie agroalimentaire'],
  [/^(20|22)\./, 'industriel', 'Industrie – Chimie, plasturgie, process', 'Chimie, plasturgie'],
  [/^(1[2-9]|2[0-9]|3[0-3])\./, 'industriel', 'Industrie – Atelier de fabrication', 'Industrie manufacturière'],
  [/^0[1-3]\./, 'agricole', '', 'Agriculture'],
  [/^(49|50|51|53)\./, 'transport', '', 'Transport'],
  [/^35\.30/, 'reseaux', 'Réseau – Réseau de chaleur', 'Production et distribution de chaleur']
];
const nafNorm = naf => { const x = String(naf || '').replace(/\s/g, '').toUpperCase(); return /^\d{4}[A-Z]$/.test(x) ? x.slice(0, 2) + '.' + x.slice(2) : x; };
const nafRule = naf => { const x = nafNorm(naf); return x ? NAF_RULES.find(r => r[0].test(x)) : null; };
function opSiteNote(t) {
  const box = $('select[data-optype]'); if (!box || $('#opSite')) return;
  const card = box.closest('.card'); if (!card) return;
  $$('.alert.warn', card).forEach(a => { if (/suggère plutôt la fiche/.test(a.textContent)) a.remove(); });
  const r = nafRule(D.client && D.client.naf), lab = k => (TYPES_OP.find(x => x[0] === k) || [])[1] || k;
  let h = `<p class="small muted" id="opSite">Le type d'opérations suit l'usage du bâtiment de ce site, pas l'activité du bénéficiaire : l'entrepôt d'un industriel passe en tertiaire, l'atelier de production d'une entreprise tertiaire en industrie.`;
  if (r) {
    h += ` Activité du bénéficiaire (NAF ${esc(nafNorm(D.client.naf))}) : <b>${esc(r[3])}</b>.`;
    const diff = (r[1] && r[1] !== (TYPES_OP.find(x => x[0] === t) || [])[2] && r[1] !== t) || (r[2] && r[2] !== D.typologie);
    if (diff) h += ` <button class="btn s" type="button" id="opNaf">Reprendre ${esc(r[2] ? r[2].replace(/^[^–]+– /, '') : lab(r[1]))}${t && r[1] !== t ? ' (' + esc(lab(r[1])) + ')' : ''}</button>`;
  }
  h += '</p>';
  card.querySelector('.grid').insertAdjacentHTML('afterend', h);
  const b = $('#opNaf'); if (b) b.onclick = () => {
    if (r[1] && (!t || t === 'diverses' || confirm(`Passer ce site en « ${lab(r[1])} » ? Ne le faites que si le bâtiment de ce site a bien cet usage.`))) {
      D.typeOp = r[1]; D.secteur = (TYPES_OP.find(x => x[0] === r[1]) || [])[2] || D.secteur;
      if (D.fiche && !fichesOfType(r[1]).some(x => x[0] === D.fiche)) D.fiche = '';
    }
    if (r[2]) D.typologie = r[2];
    dirtyD(); renderDossier(location.hash.split('/')[3] || 'client');
  };
}
// types d'opérations propres à Pixel : gardés dans D.typeOp, secteur de calcul ramené au secteur de base
const SPECIAUX = { renov_maison: 'maison', renov_bat: 'residentiel', ampleur: 'maison', solaire: 'libre', diverses: '' };
function opNormalize() {
  if (!D) return;
  if (D.secteur in SPECIAUX) { D.typeOp = D.secteur; D.secteur = SPECIAUX[D.secteur] || ''; dirtyD(); }
  const p = window._mdPending; if (p && !D.typeOp && Date.now() - p.t < 120000 && D.createdAt && Date.parse(D.createdAt) >= p.t - 5000) { D.typeOp = p.type; window._mdPending = null; dirtyD(); }
}
// nouveau devis ou nouveau site du même client : on demande le type d'opérations, comme dans Pixel
if (typeof FICHES_LISTE !== 'undefined') ['renov_maison', 'renov_bat', 'ampleur', 'diverses'].forEach(k => { FICHES_LISTE[k] = fichesOfType(k).map(([c, l]) => [c, c + ' ' + l]); });
if (typeof SECT_LAB !== 'undefined') TYPES_OP.forEach(([k, l]) => { if (!SECT_LAB[k]) SECT_LAB[k] = l; });
if (typeof mdBindForm === 'function') {
  const _mbf = mdBindForm;
  mdBindForm = function () {
    const sel = $('#mdSect');
    if (sel) {
      sel.innerHTML = TYPES_OP.map(([k, l]) => `<option value="${k}">${esc(l)}</option>`).join('');
      sel.value = typeOpOf(D) || 'tertiaire';
      const lab = sel.closest('label'); if (lab && lab.firstChild && lab.firstChild.nodeType === 3) lab.firstChild.textContent = 'Type d\'opérations CEE';
    }
    _mbf.apply(this, arguments);
    if (sel) sel.addEventListener('change', () => { const no = sel.value === 'solaire'; $('#mdFicheL').classList.toggle('hide', no || sel.value === 'libre'); $('#mdDelL').classList.toggle('hide', no || sel.value === 'libre'); });
  };
}
if (typeof mdCreate === 'function') {
  const _mdc = mdCreate;
  mdCreate = function (form) { window._mdPending = { type: form.secteur, t: Date.now() }; if (form.secteur === 'solaire') form = Object.assign({}, form, { secteur: 'libre' }); return _mdc.call(this, form); };
}
const _dossierOp = renderDossier;
renderDossier = function (tab) { opNormalize(); _dossierOp(tab); try { opEnhance(tab); opSiteNote(typeOpOf(D)); } catch (e) { console.error(e); } };
