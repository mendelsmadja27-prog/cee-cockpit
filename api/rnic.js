// Prospection : registre national d'immatriculation des copropriétés (RNIC, ANAH, data.gouv.fr) et fichier de prospects de l'équipe.
// build   : télécharge le dernier fichier du registre (≈450 Mo), le découpe par département dans Vercel Blob (admin, une fois par trimestre)
// search  : copropriétés d'un département filtrées (commune, QPV, lots, syndic, période, PDP réseau de chaleur…)
// prospects / prospects-save : fichier partagé des prospects de l'équipe (statut, commercial, relance, notes)
import { put, list } from '@vercel/blob';
import { auth, send, saveJSON, loadJSON } from './_lib.js';

export const config = { maxDuration: 300 };
const DATASET = 'https://www.data.gouv.fr/api/1/datasets/62da71c068871f4c54258c7c/';
const CACHE = {};

// lecture CSV en flux (guillemets, virgules, retours à la ligne entre guillemets)
async function* csvRows(stream) {
  const dec = new TextDecoder('utf-8'); let buf = '', row = [], field = '', q = false;
  for await (const chunk of stream) {
    buf += dec.decode(chunk, { stream: true });
    let i = 0;
    for (; i < buf.length; i++) {
      const c = buf[i];
      if (q) { if (c === '"') { if (buf[i + 1] === '"') { field += '"'; i++; } else if (i + 1 >= buf.length) { break; } else q = false; } else field += c; }
      else if (c === '"') q = true;
      else if (c === ',') { row.push(field); field = ''; }
      else if (c === '\n') { row.push(field.replace(/\r$/, '')); yield row; row = []; field = ''; }
      else field += c;
    }
    buf = buf.slice(i);
  }
  if (field || row.length) { row.push(field); yield row; }
}

const short = r => ({
  id: r.numero_d_immatriculation, nom: r.nom_d_usage_de_la_copropriete || '', adr: r.numero_et_voie_adresse_de_reference || r.adresse_de_reference || '', cp: r.code_postal_adresse_de_reference || '', ville: r.commune_adresse_de_reference || r.nom_officiel_commune || '',
  insee: r.code_officiel_commune || r.commune || '', lat: +r.lat || null, lon: +r.long || null,
  syndType: r.type_de_syndic_benevole_professionnel_non_connu || '', synd: r.raison_sociale_du_representant_legal || '', syndSiret: r.siret_du_representant_legal || '', syndVille: r.commune_du_representant_legal || '', mandat: r.mandat_en_cours_dans_la_copropriete || '', finMandat: r.date_de_fin_du_dernier_mandat || '',
  lots: +r.nombre_total_de_lots || 0, lotsHab: +r.nombre_de_lots_a_usage_d_habitation || 0, lotsPrinc: +r.nombre_total_de_lots_a_usage_d_habitation_de_bureaux_ou_de_comm || 0, parkings: +r.nombre_de_lots_de_stationnement || 0,
  periode: r.periode_de_construction || '', qpv: r.code_qp_2024 || '', qpvNom: r.nom_qp_2024 || '', pdp: /oui|true|1/i.test(r.copro_dans_pdp || '') ? (r.code_de_pdp || 'oui') : '', acv: /oui|true|1/i.test(r.copro_dans_acv || ''), aidee: /oui|true|1/i.test(r.copro_aidee || ''),
  cad: r.reference_cadastrale_1 || '', residenceService: /oui/i.test(r.residence_service || ''), principal: r.syndicat_principal_ou_syndicat_secondaire || ''
});

async function build() {
  const ds = await (await fetch(DATASET)).json();
  const res = (ds.resources || []).filter(r => /csv/i.test(r.format || '') && !/dictionnaire/i.test(r.title || '')).sort((a, b) => String(b.created_at || b.last_modified).localeCompare(String(a.created_at || a.last_modified)))[0];
  if (!res) throw new Error('fichier du registre introuvable');
  const r = await fetch(res.url); if (!r.ok) throw new Error(`${r.status} sur data.gouv.fr`);
  const byDep = {}; let head = null, n = 0;
  for await (const row of csvRows(r.body)) {
    if (!head) { head = row.map(h => h.trim().replace(/^﻿/, '')); continue; }
    if (row.length < 10) continue;
    const o = {}; head.forEach((h, i) => { o[h] = row[i]; });
    const dep = String(o.code_officiel_departement || (o.code_postal_adresse_de_reference || '').slice(0, 2) || 'xx').toUpperCase();
    (byDep[dep] = byDep[dep] || []).push(short(o)); n++;
  }
  const idx = { source: res.title, url: res.url, at: new Date().toISOString(), total: n, deps: {} };
  for (const [dep, rows] of Object.entries(byDep)) {
    const b = await put(`rnic/${dep}.json`, JSON.stringify(rows), { access: 'public', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json' });
    idx.deps[dep] = { n: rows.length, url: b.url };
  }
  await saveJSON('rnic-index', idx);
  return { total: n, deps: Object.keys(idx.deps).length, source: res.title };
}

async function depRows(dep) {
  if (CACHE[dep]) return CACHE[dep];
  const idx = await loadJSON('rnic-index'); if (!idx) throw new Error('Registre des copropriétés pas encore chargé : un administrateur doit lancer « Charger le registre » (une fois par trimestre).');
  const d = idx.deps[dep]; if (!d) return [];
  const r = await fetch(d.url); if (!r.ok) throw new Error('lecture du registre impossible');
  return (CACHE[dep] = await r.json());
}

const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
export default async function handler(req, res) {
  const me = await auth(req); if (!me) return send(res, 401, { error: 'Accès refusé' });
  if (me.role === 'apporteur') return send(res, 403, { error: 'Accès réservé à l\'équipe' });
  const a = String(req.query.a || '');
  try {
    if (a === 'build') { if (me.role !== 'admin') return send(res, 403, { error: 'Réservé aux administrateurs' }); return send(res, 200, await build()); }
    if (a === 'info') { const idx = await loadJSON('rnic-index'); return send(res, 200, idx ? { source: idx.source, at: idx.at, total: idx.total } : {}); }
    if (a === 'search') {
      const q = req.query, deps = String(q.dep || '').toUpperCase().split(',').map(x => x.trim()).filter(Boolean).slice(0, 4);
      if (!deps.length) return send(res, 400, { error: 'Choisissez un département' });
      let rows = []; for (const d of deps) rows = rows.concat(await depRows(d));
      const ville = norm(q.ville), cps = String(q.cp || '').split(',').map(x => x.trim()).filter(Boolean), synd = norm(q.synd), txt = norm(q.q);
      const lmin = +q.lotsMin || 0, lmax = +q.lotsMax || 0;
      const out = rows.filter(r =>
        (!ville || norm(r.ville).includes(ville)) && (!cps.length || cps.some(c => String(r.cp).startsWith(c))) &&
        (!q.qpv || (q.qpv === '1' ? !!r.qpv : !r.qpv)) && (!q.pdp || !!r.pdp) &&
        (!lmin || r.lotsHab >= lmin) && (!lmax || r.lotsHab <= lmax) &&
        (!q.syndType || norm(r.syndType).startsWith(norm(q.syndType))) && (!synd || norm(r.synd).includes(synd)) &&
        (!q.periode || r.periode === q.periode) && (!txt || norm(r.nom + ' ' + r.adr + ' ' + r.synd).includes(txt)));
      out.sort((x, y) => (y.lotsHab - x.lotsHab));
      const lim = Math.min(2000, +q.limit || 500);
      // synthèse par syndic (pour cibler les gestionnaires qui gèrent le plus de copropriétés)
      const sy = {}; out.forEach(r => { if (!r.synd) return; const k = r.synd; sy[k] = sy[k] || { synd: k, siret: r.syndSiret, ville: r.syndVille, n: 0, lots: 0, qpv: 0 }; sy[k].n++; sy[k].lots += r.lotsHab; if (r.qpv) sy[k].qpv++; });
      return send(res, 200, { total: out.length, rows: out.slice(0, lim), syndics: Object.values(sy).sort((x, y) => y.n - x.n).slice(0, 50), periodes: [...new Set(rows.map(r => r.periode).filter(Boolean))].sort() });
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
  } catch (e) { return send(res, 500, { error: String(e && e.message || e) }); }
}
