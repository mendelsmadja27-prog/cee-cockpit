// Prospection : registre national d'immatriculation des copropriétés (RNIC, ANAH, data.gouv.fr) et fichier de prospects de l'équipe.
// Le registre est interrogé en direct sur l'API tabulaire de data.gouv.fr (version « actualisation quotidienne ») :
// rien n'est téléchargé ni stocké, les filtres partent dans la requête.
// search  : copropriétés d'un ou plusieurs départements filtrées (commune, CP, QPV, lots, syndic, période, PDP réseau de chaleur…)
// prospects / prospects-save : fichier partagé des prospects de l'équipe (statut, commercial, relance, notes)
import { auth, send, saveJSON, loadJSON, errMsg } from './_lib.js';

export const config = { maxDuration: 60 };
const RES = process.env.RNIC_RESOURCE || '3ea8e2c3-0038-464a-b17e-cd5c91f65ce2';
const API = `https://tabular-api.data.gouv.fr/api/resources/${RES}/data/`;
const COLS = ['numero_immatriculation', 'nom_usage_copropriete', 'numero_voie_adresse', 'adresse_reference', 'code_postal_adresse', 'commune_adresse', 'code_officiel_commune', 'nom_officiel_commune', 'longitude', 'latitude',
  'type_syndic', 'raison_sociale_representant_legal', 'siret_representant_legal', 'commune_representant_legal', 'mandat_en_cours', 'date_fin_dernier_mandat',
  'nombre_total_lots', 'nombre_lots_habitation', 'nombre_lots_habitation_bureaux_commerces', 'nombre_lots_stationnement', 'periode_construction',
  'code_qp_2024', 'nom_qp_2024', 'copro_dans_pdp', 'code_pdp', 'copro_dans_acv', 'copro_aidee', 'reference_cadastrale_1', 'residence_service', 'syndicat_principal_ou_secondaire'];
const yes = v => v === true || /^(oui|true|1)$/i.test(String(v || ''));
const short = r => ({
  id: r.numero_immatriculation, nom: r.nom_usage_copropriete || '', adr: r.numero_voie_adresse || r.adresse_reference || '', cp: r.code_postal_adresse || '', ville: r.commune_adresse || r.nom_officiel_commune || '',
  insee: r.code_officiel_commune || '', lat: +r.latitude || null, lon: +r.longitude || null,
  syndType: r.type_syndic || '', synd: (r.raison_sociale_representant_legal || '').trim(), syndSiret: r.siret_representant_legal || '', syndVille: r.commune_representant_legal || '', mandat: r.mandat_en_cours || '', finMandat: r.date_fin_dernier_mandat || '',
  lots: +r.nombre_total_lots || 0, lotsHab: +r.nombre_lots_habitation || 0, lotsPrinc: +r.nombre_lots_habitation_bureaux_commerces || 0, parkings: +r.nombre_lots_stationnement || 0,
  periode: r.periode_construction || '', qpv: r.code_qp_2024 || '', qpvNom: r.nom_qp_2024 || '', pdp: yes(r.copro_dans_pdp) ? (r.code_pdp || 'oui') : '', acv: yes(r.copro_dans_acv), aidee: yes(r.copro_aidee),
  cad: r.reference_cadastrale_1 || '', residenceService: yes(r.residence_service), principal: r.syndicat_principal_ou_secondaire || ''
});

async function tab(params) {
  const u = API + '?' + params.toString().replace(/(__isnull|__isnotnull|__groupby|__count|__sum)=(?=&|$)/g, '$1');
  const r = await fetch(u, { headers: { Accept: 'application/json' } });
  const t = await r.text();
  if (!r.ok) throw new Error('Registre des copropriétés (data.gouv.fr) : ' + r.status + ' ' + t.slice(0, 160));
  return JSON.parse(t);
}
// filtres du CRM → paramètres de l'API tabulaire
function filters(q) {
  const p = new URLSearchParams();
  const deps = String(q.dep || '').toUpperCase().split(',').map(x => x.trim()).filter(Boolean).slice(0, 4);
  if (!deps.length) throw Object.assign(new Error('Choisissez un département'), { code: 400 });
  p.set(deps.length > 1 ? 'code_officiel_departement__in' : 'code_officiel_departement__exact', deps.join(','));
  const cps = String(q.cp || '').split(',').map(x => x.trim()).filter(x => /^\d{5}$/.test(x));
  if (cps.length) p.set(cps.length > 1 ? 'code_postal_adresse__in' : 'code_postal_adresse__exact', cps.join(','));
  if (q.ville) p.set('commune_adresse__contains', String(q.ville).trim());
  if (q.qpv === '1') p.set('code_qp_2024__isnotnull', ''); else if (q.qpv === '0') p.set('code_qp_2024__isnull', '');
  if (q.pdp) p.set('copro_dans_pdp__exact', 'true');
  if (+q.lotsMin) p.set('nombre_lots_habitation__greater', String(+q.lotsMin));
  if (+q.lotsMax) p.set('nombre_lots_habitation__less', String(+q.lotsMax));
  if (/^b/i.test(q.syndType || '')) p.set('type_syndic__exact', 'bénévole'); else if (/^p/i.test(q.syndType || '')) p.set('type_syndic__exact', 'professionnel'); else if (q.syndType) p.set('type_syndic__isnull', '');
  if (q.synd) p.set('raison_sociale_representant_legal__contains', String(q.synd).trim());
  if (q.periode) p.set('periode_construction__exact', String(q.periode));
  return { p, deps };
}

// fiche officielle d'un syndic (API Recherche d'entreprises, gratuite, sans clé) : siège, établissement, dirigeants
const SYN = new Map();
async function syndicInfo(siret, nom) {
  const k = siret || nom; if (SYN.has(k)) return SYN.get(k);
  const r = await fetch('https://recherche-entreprises.api.gouv.fr/search?' + new URLSearchParams({ q: siret || nom, per_page: '1' }));
  if (!r.ok) throw new Error('Annuaire des entreprises indisponible (' + r.status + ')');
  const e = ((await r.json()).results || [])[0]; if (!e) return null;
  const S = e.siege || {}, m = (e.matching_etablissements || []).find(x => x.siret === siret) || null;
  const out = {
    nom: e.nom_complet || e.nom_raison_sociale, siren: e.siren, ferme: e.etat_administratif === 'C',
    siege: { siret: S.siret, adresse: S.adresse, lat: +S.latitude || null, lon: +S.longitude || null },
    etab: m && m.siret !== S.siret ? { siret: m.siret, adresse: m.adresse, ferme: m.etat_administratif === 'F' } : null,
    dirigeants: (e.dirigeants || []).slice(0, 6).map(d => ({ nom: d.type_dirigeant === 'personne morale' ? d.denomination : [d.prenoms, d.nom].filter(Boolean).join(' '), qualite: d.qualite || '' })),
    effectif: e.tranche_effectif_salarie || '', creation: e.date_creation || '', etabOuverts: e.nombre_etablissements_ouverts || 0
  };
  SYN.set(k, out); return out;
}

// ---- Classement des syndics : dans la recherche, dans le(s) département(s), en France ----
async function groupAll(p, maxPages = 15) {
  const base = new URLSearchParams(p); base.set('page_size', '200');
  let out = [], page = 1;
  while (page <= maxPages) {
    const batch = await Promise.all([0, 1, 2, 3, 4].map(k => page + k).filter(n => n <= maxPages).map(n => tab(new URLSearchParams([...base, ['page', String(n)]])).then(j => j.data || []).catch(() => [])));
    batch.forEach(d => { out = out.concat(d); });
    if (batch.some(d => d.length < 200)) break;
    page += 5;
  }
  return out;
}
const AGG = ['siret_representant_legal__groupby', 'raison_sociale_representant_legal__groupby', 'commune_representant_legal__groupby', 'numero_immatriculation__count', 'nombre_lots_habitation__sum'];
const withAgg = p => { const q = new URLSearchParams(p); AGG.forEach(k => q.set(k, '')); return q; };
async function syndicsRank(q) {
  const { p, deps } = filters(q);
  const depP = new URLSearchParams(); depP.set(deps.length > 1 ? 'code_officiel_departement__in' : 'code_officiel_departement__exact', deps.join(','));
  const qpvP = new URLSearchParams(p); qpvP.delete('code_qp_2024__isnull'); qpvP.set('code_qp_2024__isnotnull', '');
  const [inS, inQ, inD] = await Promise.all([groupAll(withAgg(p)), q.qpv === '0' ? [] : groupAll(withAgg(qpvP)), groupAll(withAgg(depP))]);
  const C = new Map(); let anonS = 0, anonD = 0;
  const get = (r) => {
    const siret = String(r.siret_representant_legal || ''), siren = siret.slice(0, 9);
    if (!/^\d{9}/.test(siren)) return null;
    let c = C.get(siren);
    if (!c) { c = { siren, nom: (r.raison_sociale_representant_legal || '').trim(), agences: {}, rech: { n: 0, qpv: 0, lots: 0 }, dep: { n: 0, lots: 0 }, france: null }; C.set(siren, c); }
    const a = c.agences[siret] = c.agences[siret] || { siret, ville: r.commune_representant_legal || '', nom: (r.raison_sociale_representant_legal || '').trim(), rech: 0, dep: 0 };
    return [c, a];
  };
  inS.forEach(r => { const x = get(r); const n = +r.numero_immatriculation__count || 0; if (!x) { anonS += n; return; } x[0].rech.n += n; x[0].rech.lots += +r.nombre_lots_habitation__sum || 0; x[1].rech += n; });
  inQ.forEach(r => { const x = get(r); if (x) x[0].rech.qpv += +r.numero_immatriculation__count || 0; });
  if (q.qpv === '1') C.forEach(c => { c.rech.qpv = c.rech.n; });
  inD.forEach(r => { const x = get(r); const n = +r.numero_immatriculation__count || 0; if (!x) { anonD += n; return; } x[0].dep.n += n; x[0].dep.lots += +r.nombre_lots_habitation__sum || 0; x[1].dep += n; });
  let list = [...C.values()];
  list.forEach(c => { const ag = Object.values(c.agences).sort((x, y) => y.dep - x.dep); c.agences = ag; c.nom = (ag.find(a => a.rech) || ag[0] || {}).nom || c.nom; c.ville = (ag.find(a => a.rech) || ag[0] || {}).ville || ''; });
  // total en France pour les syndics les plus présents (dans la recherche ou le département)
  const top = new Set([...list].sort((x, y) => y.rech.n - x.rech.n).slice(0, 25).concat([...list].sort((x, y) => y.dep.n - x.dep.n).slice(0, 25)));
  const tops = [...top];
  for (let i = 0; i < tops.length; i += 10) {
    await Promise.all(tops.slice(i, i + 10).map(async c => {
      try { const j = await tab(new URLSearchParams({ siret_representant_legal__contains: c.siren, page_size: '1', columns: 'siret_representant_legal' })); c.france = (j.meta || {}).total || 0; } catch (_) { }
    }));
  }
  list = list.filter(c => c.rech.n || c.dep.n >= 2 || top.has(c));
  return { syndics: list, anonymes: { recherche: anonS, departement: anonD }, deps };
}

// ---- Énergie de chauffage : déduite des DPE ADEME (logements existants) à la même adresse ----
const DPE = 'https://data.ademe.fr/data-fair/api/v1/datasets/dpe03existant/values_agg';
const ABR = { av: 'avenue', ave: 'avenue', r: 'rue', bd: 'boulevard', bld: 'boulevard', boul: 'boulevard', pl: 'place', all: 'allee', imp: 'impasse', che: 'chemin', chem: 'chemin', rte: 'route', sq: 'square', crs: 'cours', qu: 'quai', qua: 'quai', fg: 'faubourg', fbg: 'faubourg', pas: 'passage', pass: 'passage', res: 'residence', st: 'saint', ste: 'sainte', sen: 'sente', vla: 'villa', cite: 'cite', prom: 'promenade', mal: 'mail', hab: 'hameau', ham: 'hameau', lot: 'lotissement', gal: 'general', mar: 'marechal', pdt: 'president', prof: 'professeur', dr: 'docteur' };
const STOP = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'l', 'd', 'a', 'au', 'aux', 'et']);
const streetKey = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').map(w => ABR[w] || w).filter(w => w && !STOP.has(w)).join(' ');
function adrKey(adr) {
  const m = /^\s*(\d+)\s*(?:bis|ter|quater|[a-d])?\b(?:\s*[-/à]\s*\d+\s*(?:bis|ter|[a-d])?\b)*[\s,]*(.*)$/i.exec(String(adr || '').replace(/\b\d{5}\b.*$/, ''));
  return m ? m[1] + '|' + streetKey(m[2]) : null;
}
const ENER = v => { const x = String(v || '').toLowerCase(); return /gaz naturel/.test(x) ? 'gaz' : /lectric/.test(x) ? 'elec' : /seau|urbain/.test(x) ? 'rcu' : /fioul/.test(x) ? 'fioul' : /bois/.test(x) ? 'bois' : /gpl|propane|butane/.test(x) ? 'gpl' : x ? 'autre' : ''; };
const INST = v => /mixte/i.test(v || '') ? 'mixte' : /collectif/i.test(v || '') ? 'collectif' : /individuel/i.test(v || '') ? 'individuel' : '';
const DPEC = new Map();
// une requête agrégée pour plusieurs codes postaux (limite le nombre d'appels à l'ADEME)
async function dpeCps(cps) {
  const out = {}, todo = [];
  cps.forEach(cp => { const c = DPEC.get(cp); if (c && Date.now() - c.t < 6 * 3600e3) out[cp] = c.m; else todo.push(cp); });
  if (!todo.length) return out;
  const u = DPE + '?' + new URLSearchParams({ field: 'code_postal_ban;nom_rue_ban;numero_voie_ban;type_energie_principale_chauffage;type_installation_chauffage', agg_size: `${todo.length};1000;600;10;5`, size: '0', qs: `code_postal_ban:(${todo.join(' OR ')}) AND type_batiment:(appartement OR immeuble)` });
  let r = await fetch(u, { signal: AbortSignal.timeout(25000) });
  for (let k = 0; k < 2 && !r.ok && (r.status === 429 || r.status >= 500); k++) { await new Promise(z => setTimeout(z, Math.min(5000, 1000 * (+r.headers.get('retry-after') || (k + 1))))); r = await fetch(u, { signal: AbortSignal.timeout(20000) }); }
  if (!r.ok) throw new Error('DPE ADEME ' + r.status + (r.status === 429 ? ' (trop de demandes, réessayez dans une minute)' : ''));
  const j = await r.json();
  (j.aggs || []).forEach(c => {
    const m = new Map();
    (c.aggs || []).forEach(st => { const sk = streetKey(st.value);
      (st.aggs || []).forEach(nu => { const k = String(parseInt(nu.value, 10)) + '|' + sk; const o = m.get(k) || { e: {}, i: {}, n: 0 };
        (nu.aggs || []).forEach(en => { const e = ENER(en.value); (en.aggs || []).forEach(ins => { const i = INST(ins.value), n = +ins.total || 0; o.n += n; if (e) o.e[e] = (o.e[e] || 0) + n; if (i) o.i[i] = (o.i[i] || 0) + n; }); });
        m.set(k, o); }); });
    DPEC.set(String(c.value), { t: Date.now(), m }); out[String(c.value)] = m;
  });
  todo.forEach(cp => { if (!out[cp]) { const m = new Map(); DPEC.set(cp, { t: Date.now(), m }); out[cp] = m; } });
  return out;
}
const top1 = o => Object.entries(o).sort((a, b) => b[1] - a[1])[0] || [];
async function energies(rows) {
  const byCp = {}; rows.forEach(r => { if (/^\d{5}$/.test(r.cp || '')) (byCp[r.cp] = byCp[r.cp] || []).push(r); });
  const cps = Object.keys(byCp).sort((a, b) => byCp[b].length - byCp[a].length).slice(0, 18);
  const maps = {}; let err = '';
  const groups = []; for (let i = 0; i < cps.length; i += 6) groups.push(cps.slice(i, i + 6));
  await Promise.all(groups.map(async g => { try { Object.assign(maps, await dpeCps(g)); } catch (e) { err = e.message; } }));
  const out = {};
  rows.forEach(r => {
    const m = maps[r.cp]; if (!m) return;
    const k = adrKey(r.adr); const o = k && m.get(k); if (!o || !o.n) { out[r.id] = { n: 0 }; return; }
    const [e, ne] = top1(o.e), [i] = top1(o.i);
    out[r.id] = { e: e || '', part: ne && o.n ? Math.round(100 * ne / o.n) : 0, inst: i || '', n: o.n, detail: o.e };
  });
  return { energies: out, cps: Object.keys(maps).length, cpsTotal: Object.keys(byCp).length, erreur: err || undefined };
}

const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
export default async function handler(req, res) {
  let me; try { me = await auth(req); } catch (e) { return send(res, 503, { error: errMsg(e) }); } if (!me) return send(res, 401, { error: 'Accès refusé' });
  if (me.role === 'apporteur') return send(res, 403, { error: 'Accès réservé à l\'équipe' });
  const a = String(req.query.a || '');
  try {
    if (a === 'build') return send(res, 200, { ok: true, direct: true, message: 'Le registre est interrogé en direct sur data.gouv.fr : rien à charger.' });
    if (a === 'info') {
      const j = await tab(new URLSearchParams({ page_size: '1', columns: 'numero_immatriculation' }));
      return send(res, 200, { source: 'Registre des copropriétés (ANAH) – actualisation quotidienne, data.gouv.fr', direct: true, total: (j.meta || {}).total || 0, at: new Date().toISOString() });
    }
    if (a === 'search') {
      const q = req.query; let f;
      try { f = filters(q); } catch (e) { return send(res, e.code || 400, { error: e.message }); }
      const lim = Math.min(2000, +q.limit || 500), PS = 200;
      const base = new URLSearchParams(f.p); base.set('nombre_lots_habitation__sort', 'desc'); base.set('columns', COLS.join(',')); base.set('page_size', String(PS));
      const first = await tab(new URLSearchParams([...base, ['page', '1']]));
      const total = (first.meta || {}).total || 0;
      const pages = Math.min(Math.ceil(Math.min(total, lim) / PS), 10);
      let data = first.data || [];
      if (pages > 1) {
        const more = await Promise.all(Array.from({ length: pages - 1 }, (_, k) => tab(new URLSearchParams([...base, ['page', String(k + 2)]])).then(j => j.data || []).catch(() => [])));
        more.forEach(d => { data = data.concat(d); });
      }
      let rows = data.map(short);
      const txt = norm(q.q);
      if (txt) rows = rows.filter(r => norm(r.nom + ' ' + r.adr + ' ' + r.synd + ' ' + r.ville).includes(txt));
      rows = rows.slice(0, lim);
      // synthèse par syndic sur les copropriétés affichées
      const sy = {}; rows.forEach(r => { if (!r.synd) return; const k = r.synd; sy[k] = sy[k] || { synd: k, siret: r.syndSiret, ville: r.syndVille, n: 0, lots: 0, qpv: 0 }; sy[k].n++; sy[k].lots += r.lotsHab; if (r.qpv) sy[k].qpv++; });
      // périodes de construction présentes dans le(s) département(s) (pour la liste déroulante)
      let periodes = [];
      try { const pp = new URLSearchParams(); pp.set(f.deps.length > 1 ? 'code_officiel_departement__in' : 'code_officiel_departement__exact', f.deps.join(',')); pp.set('periode_construction__groupby', ''); pp.set('periode_construction__count', ''); pp.set('page_size', '50'); periodes = ((await tab(pp)).data || []).map(x => x.periode_construction).filter(Boolean).sort(); } catch (_) { }
      return send(res, 200, { total: txt ? rows.length : total, affiches: rows.length, rows, syndics: Object.values(sy).sort((x, y) => y.n - x.n).slice(0, 50), periodes, direct: true });
    }
    // parc d'un syndic : toutes ses copropriétés (département(s) ou France), pour la fiche syndic
    if (a === 'energie' && req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
      const rows = (body.rows || []).slice(0, 2000).map(r => ({ id: String(r.id || ''), adr: String(r.adr || '').slice(0, 120), cp: String(r.cp || '').slice(0, 5) }));
      return send(res, 200, await energies(rows));
    }
    if (a === 'parc') {
      const siren = String(req.query.siren || '').replace(/\D/g, '').slice(0, 9);
      if (siren.length !== 9) return send(res, 400, { error: 'SIREN du syndic manquant' });
      const deps = String(req.query.dep || '').toUpperCase().split(',').map(x => x.trim()).filter(x => /^[0-9AB]{2,3}$/.test(x)).slice(0, 4);
      const p = new URLSearchParams(); p.set('siret_representant_legal__contains', siren);
      if (deps.length) p.set(deps.length > 1 ? 'code_officiel_departement__in' : 'code_officiel_departement__exact', deps.join(','));
      p.set('nombre_lots_habitation__sort', 'desc'); p.set('columns', COLS.join(',')); p.set('page_size', '200');
      const first = await tab(new URLSearchParams([...p, ['page', '1']]));
      const total = (first.meta || {}).total || 0, pages = Math.min(Math.ceil(total / 200), 15);
      let data = first.data || [];
      if (pages > 1) (await Promise.all(Array.from({ length: pages - 1 }, (_, k) => tab(new URLSearchParams([...p, ['page', String(k + 2)]])).then(j => j.data || []).catch(() => [])))).forEach(d => { data = data.concat(d); });
      return send(res, 200, { total, rows: data.map(short), deps });
    }
    if (a === 'syndics') {
      try { return send(res, 200, await syndicsRank(req.query)); } catch (e) { return send(res, e.code || 500, { error: e.message }); }
    }
    if (a === 'syndic') {
      const siret = String(req.query.siret || '').replace(/\D/g, ''), nom = String(req.query.nom || '').trim();
      if (!/^\d{14}$/.test(siret) && nom.length < 3) return send(res, 400, { error: 'SIRET ou nom du syndic manquant' });
      return send(res, 200, (await syndicInfo(/^\d{14}$/.test(siret) ? siret : '', nom)) || {});
    }
    // carnet de contacts de l'équipe (syndics et conseils syndicaux), clé : SIREN du syndic ou « copro:<immatriculation> »
    if (a === 'contacts') return send(res, 200, (await loadJSON('syndic-contacts')) || { items: {} });
    if (a === 'contacts-save') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
      const key = String(body.key || '').slice(0, 60); if (!/^(\d{9}|copro:[A-Z0-9]{5,15}|nom:.{2,60})$/.test(key)) return send(res, 400, { error: 'Contact sans identifiant' });
      const cur = (await loadJSON('syndic-contacts')) || { items: {} };
      const keep = ['interlocuteur', 'fonction', 'tel', 'tel2', 'email', 'web', 'notes', 'nom'];
      const c = {}; keep.forEach(k => { if (body.data && body.data[k] != null) c[k] = String(body.data[k]).slice(0, k === 'notes' ? 2000 : 200).trim(); });
      cur.items[key] = Object.assign({}, cur.items[key] || {}, c, { maj: new Date().toISOString(), majPar: me.nom || '' });
      await saveJSON('syndic-contacts', cur); return send(res, 200, cur);
    }
    if (a === 'prospects') return send(res, 200, (await loadJSON('prospects')) || { items: [] });
    if (a === 'prospects-save') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
      const cur = (await loadJSON('prospects')) || { items: [] };
      // fusion par identifiant : on remplace les fiches envoyées, on garde les autres, on retire celles marquées supprimées
      const m = new Map(cur.items.map(x => [x.id, x]));
      (body.items || []).forEach(x => { if (!x || !x.id) return; if (x._del) m.delete(x.id); else m.set(x.id, Object.assign({}, m.get(x.id) || {}, x, { maj: new Date().toISOString(), majPar: me.nom || me.id })); });
      const out = { items: [...m.values()].slice(0, 20000), updatedAt: new Date().toISOString() };
      await saveJSON('prospects', out); return send(res, 200, out);
    }
    return send(res, 400, { error: 'action inconnue' });
  } catch (e) { return send(res, 500, { error: errMsg(e) }); }
}
