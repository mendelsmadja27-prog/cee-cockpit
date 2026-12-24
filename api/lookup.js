import { auth, send, redis, hasRedis } from './_lib.js';
import zlib from 'node:zlib';
import fs from 'node:fs';

// Recherches sur les API publiques : Annuaire des entreprises, Géoplateforme (BAN), IGN altimétrie, BDNB
async function j(url) {
  const r = await fetch(url, { headers: { 'Accept': 'application/json', 'User-Agent': 'cee-cockpit/1.0' } });
  if (!r.ok) throw new Error(`${r.status} sur ${new URL(url).host}`);
  return r.json();
}

function tvaIntra(siren) {
  const s = parseInt(siren, 10); if (!s) return '';
  const k = (12 + 3 * (s % 97)) % 97;
  return 'FR' + String(k).padStart(2, '0') + siren;
}


// --- Géométrie (coordonnées lon/lat) ---
const polysOf = g => !g ? [] : g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
const clean = polys => polys.map(p => p.map(r => r.map(c => [Math.round(c[0] * 1e7) / 1e7, Math.round(c[1] * 1e7) / 1e7])));
function ringArea(r, lat0) {
  const kx = 111320 * Math.cos(lat0 * Math.PI / 180), ky = 110574; let a = 0;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] * kx) * (r[i][1] * ky) - (r[i][0] * kx) * (r[j][1] * ky);
  return Math.abs(a / 2);
}
function polysArea(polys) { let s = 0; for (const p of polys) { const lat0 = p[0][0][1]; s += ringArea(p[0], lat0); for (const h of p.slice(1)) s -= ringArea(h, lat0); } return s; }
function centroid(polys) { let x = 0, y = 0, k = 0; for (const p of polys) for (const c of p[0]) { x += c[0]; y += c[1]; k++; } return k ? [x / k, y / k] : null; }
function inRing(pt, r) { let ins = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const xi = r[i][0], yi = r[i][1], xj = r[j][0], yj = r[j][1]; if (((yi > pt[1]) !== (yj > pt[1])) && (pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi)) ins = !ins; } return ins; }
const inPolys = (pt, polys) => polys.some(p => inRing(pt, p[0]) && !p.slice(1).some(h => inRing(pt, h)));
function distM(a, b) { const kx = 111320 * Math.cos(a[1] * Math.PI / 180); return Math.hypot((a[0] - b[0]) * kx, (a[1] - b[1]) * 110574); }
const parcelOut = f => ({ idu: f.properties.idu, section: f.properties.section, numero: f.properties.numero, commune: f.properties.nom_com, insee: f.properties.code_insee, contenance: f.properties.contenance, polys: clean(polysOf(f.geometry)) });
async function parcelsAt(geom) { const d = await j(`https://apicarto.ign.fr/api/cadastre/parcelle?geom=${encodeURIComponent(JSON.stringify(geom))}`); return (d.features || []).map(parcelOut); }


// --- Quartiers prioritaires de la politique de la ville (QPV 2024, ANCT, data.gouv.fr) ---
// Fichier national WGS84 (hexagone + outre-mer) extrait du zip publié par l'ANCT, gardé en mémoire et dans /tmp.
const QPV_URL = 'https://www.data.gouv.fr/api/1/datasets/r/942d4ee8-8142-4556-8ea1-335537ce1119';
const QPV_FILE = 'QP2024_France_Hexagonale_Outre_Mer_WGS84.geojson';
let QPV = null;
function unzipEntry(buf, want) {
  let e = buf.length - 22; while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--;
  if (e < 0) throw new Error('zip illisible');
  let o = buf.readUInt32LE(e + 16); const n = buf.readUInt16LE(e + 10);
  for (let i = 0; i < n; i++) {
    const meth = buf.readUInt16LE(o + 10), cs = buf.readUInt32LE(o + 20), nl = buf.readUInt16LE(o + 28), el = buf.readUInt16LE(o + 30), cl = buf.readUInt16LE(o + 32), lo = buf.readUInt32LE(o + 42);
    const name = buf.toString('utf8', o + 46, o + 46 + nl);
    if (name.endsWith(want)) {
      const d = lo + 30 + buf.readUInt16LE(lo + 26) + buf.readUInt16LE(lo + 28), raw = buf.subarray(d, d + cs);
      return meth === 8 ? zlib.inflateRawSync(raw) : raw;
    }
    o += 46 + nl + el + cl;
  }
  throw new Error(want + ' absent du zip');
}
async function qpvLoad() {
  if (QPV) return QPV;
  try { QPV = JSON.parse(fs.readFileSync('/tmp/qpv.json', 'utf8')); return QPV; } catch (_) { }
  const r = await fetch(QPV_URL, { headers: { 'User-Agent': 'cee-cockpit/1.0' } });
  if (!r.ok) throw new Error(`${r.status} sur data.gouv.fr (QPV)`);
  const g = JSON.parse(unzipEntry(Buffer.from(await r.arrayBuffer()), QPV_FILE).toString('utf8'));
  QPV = g.features.map(f => {
    const p = f.properties || {}, polys = clean(polysOf(f.geometry)); let b = [180, 90, -180, -90];
    for (const q of polys) for (const c of q[0]) { b = [Math.min(b[0], c[0]), Math.min(b[1], c[1]), Math.max(b[2], c[0]), Math.max(b[3], c[1])]; }
    return { code: p.code_qp, nom: p.lib_qp, com: p.lib_com, insee: p.insee_com, dep: p.insee_dep, b, polys };
  });
  try { fs.writeFileSync('/tmp/qpv.json', JSON.stringify(QPV)); } catch (_) { }
  return QPV;
}
function segDist(p, a, b) { // distance en mètres d'un point à un segment (approximation locale)
  const kx = 111320 * Math.cos(p[1] * Math.PI / 180), ky = 110574;
  const ax = (a[0] - p[0]) * kx, ay = (a[1] - p[1]) * ky, bx = (b[0] - p[0]) * kx, by = (b[1] - p[1]) * ky;
  const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / L)) : 0;
  return Math.hypot(ax + t * dx, ay + t * dy);
}
async function qpvAt(lo, la) {
  const all = await qpvLoad(), pt = [lo, la], m = 0.006;
  const near = all.filter(q => lo >= q.b[0] - m && lo <= q.b[2] + m && la >= q.b[1] - m && la <= q.b[3] + m);
  const out = q => ({ code: q.code, nom: q.nom, commune: q.com, dep: q.dep, polys: q.polys });
  const hit = near.find(q => inPolys(pt, q.polys));
  if (hit) return { dans: true, qp: out(hit), distance: 0, total: all.length };
  let best = null;
  for (const q of near) for (const pl of q.polys) for (const r of pl) for (let i = 1; i < r.length; i++) { const d = segDist(pt, r[i - 1], r[i]); if (!best || d < best.d) best = { d, q }; }
  return { dans: false, proche: best && best.d <= 400 ? Object.assign(out(best.q), { distance: Math.round(best.d) }) : null, total: all.length };
}

// --- Tracés des réseaux de chaleur (France Chaleur Urbaine, data.gouv.fr), Lambert 93 -> WGS84 ---
const RDC_DS = 'https://www.data.gouv.fr/api/1/datasets/?q=' + encodeURIComponent('Tracés des réseaux de chaleur et de froid') + '&page_size=5';
let RDC = null;
function l93(x, y) {
  const n = 0.7256077650, C = 11754255.426, Xs = 700000, Ys = 12655612.050, e = 0.0818191910428158, l0 = 3 * Math.PI / 180;
  const dx = x - Xs, dy = y - Ys, R = Math.sqrt(dx * dx + dy * dy), g = Math.atan(dx / -dy), lon = l0 + g / n, li = -1 / n * Math.log(Math.abs(R / C));
  let p = 2 * Math.atan(Math.exp(li)) - Math.PI / 2;
  for (let i = 0; i < 8; i++) { const es = e * Math.sin(p); p = 2 * Math.atan(Math.pow((1 + es) / (1 - es), e / 2) * Math.exp(li)) - Math.PI / 2; }
  return [Math.round(lon * 180 / Math.PI * 1e5) / 1e5, Math.round(p * 180 / Math.PI * 1e5) / 1e5];
}
async function zipRange(url) { // lit le répertoire central d'un zip distant (requêtes Range)
  const h = await fetch(url, { method: 'HEAD' }); const len = +h.headers.get('content-length'); if (!len) throw new Error('taille inconnue');
  const tail = Buffer.from(await (await fetch(url, { headers: { Range: `bytes=${Math.max(0, len - 65558)}-${len - 1}` } })).arrayBuffer());
  let e = tail.length - 22; while (e >= 0 && tail.readUInt32LE(e) !== 0x06054b50) e--; if (e < 0) throw new Error('zip illisible');
  const cdSize = tail.readUInt32LE(e + 12), cdOff = tail.readUInt32LE(e + 16), n = tail.readUInt16LE(e + 10);
  const cd = Buffer.from(await (await fetch(url, { headers: { Range: `bytes=${cdOff}-${cdOff + cdSize - 1}` } })).arrayBuffer());
  const out = {}; let o = 0;
  for (let i = 0; i < n; i++) { const nl = cd.readUInt16LE(o + 28), el = cd.readUInt16LE(o + 30), cl = cd.readUInt16LE(o + 32); out[cd.toString('utf8', o + 46, o + 46 + nl)] = { meth: cd.readUInt16LE(o + 10), cs: cd.readUInt32LE(o + 20), lo: cd.readUInt32LE(o + 42) }; o += 46 + nl + el + cl; }
  out.get = async name => { const f = out[name]; if (!f) throw new Error(name + ' absent'); const lh = Buffer.from(await (await fetch(url, { headers: { Range: `bytes=${f.lo}-${f.lo + 29}` } })).arrayBuffer()); const d = f.lo + 30 + lh.readUInt16LE(26) + lh.readUInt16LE(28); const raw = Buffer.from(await (await fetch(url, { headers: { Range: `bytes=${d}-${d + f.cs - 1}` } })).arrayBuffer()); return f.meth === 8 ? zlib.inflateRawSync(raw) : raw; };
  return out;
}
async function rdcLoad() {
  if (RDC) return RDC;
  try { RDC = JSON.parse(fs.readFileSync('/tmp/rdc.json', 'utf8')); return RDC; } catch (_) { }
  const ds = await j(RDC_DS); const d = (ds.data || []).find(x => /trac/i.test(x.title) && /chaleur urbaine/i.test((x.organization || {}).name || '')) || (ds.data || []).find(x => /trac/i.test(x.title));
  const res = d && (d.resources || []).find(r => /\.zip$/i.test(r.url)); if (!res) throw new Error('jeu de données des réseaux introuvable');
  const z = await zipRange(res.url);
  const num = v => v === null || v === undefined || v === '' ? null : +String(v).replace(',', '.');
  const prop = (p, k) => p[k] ?? p[k.toLowerCase()];
  const conv = (f, pt) => {
    const p = f.properties || {}, g = f.geometry || {};
    let lines = []; if (g.type === 'LineString') lines = [g.coordinates]; else if (g.type === 'MultiLineString') lines = g.coordinates; else if (g.type === 'Point') lines = [[g.coordinates]];
    lines = lines.map(l => { const o = []; let last = null; for (const c of l) { if (last && Math.hypot(c[0] - last[0], c[1] - last[1]) < 15) continue; o.push(l93(c[0], c[1])); last = c; } const e = l[l.length - 1]; if (l.length > 1 && last !== e) o.push(l93(e[0], e[1])); return o; }).filter(l => l.length);
    let b = [180, 90, -180, -90]; for (const l of lines) for (const c of l) b = [Math.min(b[0], c[0]), Math.min(b[1], c[1]), Math.max(b[2], c[0]), Math.max(b[3], c[1])];
    return { id: prop(p, 'Identifiant reseau') || '', nom: p.nom_reseau || '', communes: p.communes || '', mo: p.MO || '', gest: p.Gestionnaire || '', classe: /oui|true|1/i.test(String(prop(p, 'reseaux classes') ?? '')), enr: num(prop(p, 'Taux EnR&R')), co2: num(prop(p, 'contenu CO2')), annee: p.annee_creation || '', longueur: num(p.longueur_reseau), pdl: num(p.nb_pdl), sansTrace: !!pt, b, lines };
  };
  const a = JSON.parse((await z.get('reseaux_de_chaleur.geojson')).toString('utf8')).features.map(f => conv(f, false));
  let s = []; try { s = JSON.parse((await z.get('reseaux_de_chaleur_sans_traces.geojson')).toString('utf8')).features.map(f => conv(f, true)); } catch (_) { }
  RDC = a.concat(s);
  try { fs.writeFileSync('/tmp/rdc.json', JSON.stringify(RDC)); } catch (_) { }
  return RDC;
}
async function rdcNear(lo, la, km) {
  const all = await rdcLoad(), pt = [lo, la], m = km / 80;
  const near = all.filter(r => lo >= r.b[0] - m && lo <= r.b[2] + m && la >= r.b[1] - m && la <= r.b[3] + m).map(r => {
    let d = Infinity; for (const l of r.lines) { if (l.length === 1) d = Math.min(d, distM(pt, l[0])); for (let i = 1; i < l.length; i++) d = Math.min(d, segDist(pt, l[i - 1], l[i])); }
    return Object.assign({}, r, { distance: Math.round(d) });
  }).filter(r => r.distance <= km * 1000).sort((a, b) => a.distance - b.distance).slice(0, 6);
  return near.map((r, i) => { const o = Object.assign({}, r); delete o.b; if (i > 2 || r.distance > 4000) o.lines = r.sansTrace ? r.lines : []; return o; });
}

export default async function handler(req, res) {
  const me = await auth(req); if (!me || me.role === 'apporteur') return send(res, 401, { error: 'Clé d\'accès invalide' });
  const { type, q, lon, lat, cle } = req.query;
  try {
    if (type === 'entreprise') {
      const d = await j(`https://recherche-entreprises.api.gouv.fr/search?q=${encodeURIComponent(q || '')}&per_page=6`);
      const out = (d.results || []).map(e => {
        const siege = e.siege || {};
        const etab = (e.matching_etablissements || [])[0] || siege;
        return {
          siren: e.siren, nom: e.nom_complet || e.nom_raison_sociale, sigle: e.sigle || '',
          naf: e.activite_principale || siege.activite_principale || '', nature: e.nature_juridique || '',
          dateCreation: e.date_creation || '', effectif: e.tranche_effectif_salarie || '',
          tva: tvaIntra(e.siren),
          siege: { siret: siege.siret, adresse: siege.adresse || '', cp: siege.code_postal || '', ville: siege.libelle_commune || '', lat: siege.latitude, lon: siege.longitude },
          etab: { siret: etab.siret, adresse: etab.adresse || '', cp: etab.code_postal || '', ville: etab.libelle_commune || '' },
          dirigeants: (e.dirigeants || []).slice(0, 4).map(x => x.type_dirigeant === 'personne morale' ? { nom: x.denomination || '', qualite: x.qualite || '' } : { nom: [x.prenoms, x.nom].filter(Boolean).join(' '), qualite: x.qualite || '' }),
          etat: e.etat_administratif || ''
        };
      });
      return send(res, 200, out);
    }
    if (type === 'adresse') {
      let d;
      try { d = await j(`https://data.geopf.fr/geocodage/search?q=${encodeURIComponent(q || '')}&limit=6`); }
      catch { d = await j(`https://api-adresse.data.gouv.fr/search/?q=${encodeURIComponent(q || '')}&limit=6`); }
      return send(res, 200, (d.features || []).map(f => ({
        label: f.properties.label, rue: f.properties.name, cp: f.properties.postcode, ville: f.properties.city,
        insee: f.properties.citycode, context: f.properties.context, id: f.properties.id,
        lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1]
      })));
    }
    if (type === 'alti') {
      const d = await j(`https://data.geopf.fr/altimetrie/1.0/calcul/alti/rest/elevation.json?lon=${encodeURIComponent(lon)}&lat=${encodeURIComponent(lat)}&resource=ign_rge_alti_wld&zonly=true`);
      const z = (d.elevations || [])[0];
      return send(res, 200, { altitude: typeof z === 'object' ? z.z : z });
    }
    if (type === 'bdnb') {
      const rel = await j(`https://api.bdnb.io/v1/bdnb/donnees/rel_batiment_groupe_adresse?cle_interop_adr=eq.${encodeURIComponent(cle || '')}&limit=3`);
      const ids = [...new Set((rel || []).map(x => x.batiment_groupe_id).filter(Boolean))];
      if (!ids.length) return send(res, 200, { found: false });
      const bg = await j(`https://api.bdnb.io/v1/bdnb/donnees/batiment_groupe_complet?batiment_groupe_id=in.(${ids.map(encodeURIComponent).join(',')})&limit=3`);
      const keep = /surface|hauteur|annee|usage|niveau|chauffage|energie|nb_log|materiaux|classe|conso|altitude|parcelle|siren|denomination/i;
      const out = (bg || []).map(b => { const o = { id: b.batiment_groupe_id }; for (const k of Object.keys(b)) if (keep.test(k) && b[k] !== null && b[k] !== '' && typeof b[k] !== 'object') o[k] = b[k]; return o; });
      return send(res, 200, { found: true, batiments: out });
    }
    if (type === 'batiments') {
      const lo = +lon, la = +lat, r = Math.min(+(req.query.r || 150), 400);
      const dLat = r / 110574, dLon = r / (111320 * Math.cos(la * Math.PI / 180));
      const [wfs, parc] = await Promise.all([
        j(`https://data.geopf.fr/wfs/ows?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=BDTOPO_V3:batiment&OUTPUTFORMAT=application/json&SRSNAME=CRS:84&BBOX=${lo - dLon},${la - dLat},${lo + dLon},${la + dLat},CRS:84&COUNT=500`),
        parcelsAt({ type: 'Point', coordinates: [lo, la] }).catch(() => [])
      ]);
      const parcelle = parc[0] || null;
      const batiments = (wfs.features || []).map(f => {
        const p = f.properties || {}; const polys = clean(polysOf(f.geometry)); const c = centroid(polys);
        const hF = (p.altitude_maximale_toit != null && p.altitude_minimale_sol != null) ? Math.round((p.altitude_maximale_toit - p.altitude_minimale_sol) * 10) / 10 : null;
        return { id: p.cleabs, usage: p.usage_1 || '', usage2: p.usage_2 || '', nature: p.nature || '', hauteur: p.hauteur, hFaitage: hF, etages: p.nombre_d_etages, leger: !!p.construction_legere, emprise: Math.round(polysArea(polys) * 10) / 10, c, dist: c ? Math.round(distM([lo, la], c)) : null, inParcel: !!(parcelle && c && inPolys(c, parcelle.polys)), atPoint: inPolys([lo, la], polys), polys };
      }).filter(b => b.polys.length && b.etat !== 'En projet');
      return send(res, 200, { parcelle, batiments });
    }
    if (type === 'dju') { // degrés-jours unifiés du site (Open-Meteo, réanalyse ERA5), base 18 °C, méthodes COSTIC et météo
      const la = +lat, lo = +lon, base = Math.min(22, Math.max(10, +req.query.base || 18)), tb = req.query.tbase !== undefined && req.query.tbase !== '' && isFinite(+req.query.tbase) ? Math.max(-30, Math.min(5, +req.query.tbase)) : null;
      if (!isFinite(la) || !isFinite(lo) || !lat || !lon) return send(res, 400, { error: 'Coordonnées manquantes' });
      return send(res, 200, await djuAt(la, lo, base, tb));
    }
    if (type === 'pacall') { // liste ADEME complète (toutes les PAC agréées), gardée 6 h en mémoire
      if (!PAC_ALL.rows || Date.now() - PAC_ALL.at > 6 * 3600e3) {
        const d = await j(`https://data.ademe.fr/data-fair/api/v1/datasets/pac/lines?size=10000&select=${Object.keys(PAC_F).join(',')}`);
        PAC_ALL.rows = (d.results || []).map(pacRow); PAC_ALL.at = Date.now(); PAC_ALL.total = d.total;
        try { const m = await j('https://data.ademe.fr/data-fair/api/v1/datasets/pac'); PAC_ALL.maj = m.dataUpdatedAt || m.updatedAt || ''; } catch (_) { }
      }
      return send(res, 200, { rows: PAC_ALL.rows, total: PAC_ALL.total, maj: PAC_ALL.maj || '', source: 'ADEME, liste des pompes à chaleur agréées (data.ademe.fr/datasets/pac)' });
    }
    if (type === 'eprelbatch') { // données EPREL de plusieurs modèles, gardées 30 jours dans la base
      const ids = [...new Set(String(req.query.ids || '').split(',').map(x => x.replace(/\D/g, '')).filter(Boolean))].slice(0, 60);
      return send(res, 200, await eprelMany(ids, false));
    }
    if (type === 'keymark') { // données Keymark rapprochées des PAC agréées (clé : numéro d'agrément)
      const data = await keymarkData();
      return send(res, 200, { data, n: Object.keys(data).length, source: 'Heat Pump KEYMARK, jeu de données ouvert « European Heat Pump Keymark Population Dataset » (Zenodo 20627397, CC BY 4.0, base consultée le 18/03/2026)' });
    }
    if (type === 'pacagr') { // PAC agréées qualité et résilience industrielle (liste ADEME en données ouvertes, mise à jour mensuelle)
      const t = String(req.query.pac || '').toLowerCase().startsWith('eau') ? '("Eau/Eau" OR "Eau glycolée/Eau" OR "Sol/Eau")' : '"Air/Eau"';
      const qq = String(q || '').trim().slice(0, 80);
      const F = { numero_dagrement: 'agr', fabricant: 'fab', marque: 'marque', gamme: 'gamme', modele: 'modele', reference_eprel_du_modele_code_defini_selon_le_reglement_delegue_ue_n8112013: 'eprel', reference_commerciale: 'ref', type_de_pompe_a_chaleur: 'type', configuration_de_la_pompe_a_chaleur: 'config', usages_couverts_par_la_pompe_a_chaleur: 'usages', type_de_fluide_frigorigene: 'fluide', puissance_thermique_nominale_prated_pour_lapplication_35c_kw: 'p35', puissance_thermique_nominale_prated_pour_lapplication_55c_kw: 'p55', coefficient_de_performance_saisonnier_scop_pour_lapplication_basse_temperature_35c: 'scop35', coefficient_de_performance_saisonnier_scop_pour_lapplication_moyenne_temperature_55c: 'scop55', efficacite_energetique_saisonniere_etas_en_percent_pour_lapplication_basse_temperature_35c: 'etas35', efficacite_energetique_saisonniere_etas_en_percent_pour_lapplication_moyenne_temperature_55c: 'etas55', pays_du_site_dassemblage: 'pays', demande_dagrement_transitoire: 'transitoire', date_de_debut_de_validite: 'debut', date_de_fin_de_validite_de_lagrement_transitoire: 'finTransitoire' };
      const url = `https://data.ademe.fr/data-fair/api/v1/datasets/pac/lines?size=60&select=${Object.keys(F).join(',')}&qs=${encodeURIComponent('type_de_pompe_a_chaleur:' + t)}${qq ? '&q=' + encodeURIComponent(qq) : ''}&sort=marque,modele`;
      const d = await j(url);
      const rows = (d.results || []).map(r => { const o = {}; Object.entries(F).forEach(([k, v]) => { if (r[k] !== undefined && r[k] !== null && r[k] !== '') o[v] = r[k]; }); return o; });
      return send(res, 200, { total: d.total || 0, rows, source: 'ADEME, liste des pompes à chaleur agréées (data.ademe.fr/datasets/pac)' });
    }
    if (type === 'eprel') { // fiche EPREL d'un modèle de dispositif de chauffage (règlement 811/2013) : ETAS et Prated par climat
      const id = String(req.query.id || '').replace(/\D/g, '').slice(0, 12); if (!id) return send(res, 400, { error: 'référence EPREL' });
      if (req.query.full) { const m = await eprelMany([id], true); if (!m[id]) return send(res, 404, { error: 'Fiche EPREL introuvable' }); return send(res, 200, m[id]); }
      const r = await fetch('https://eprel.ec.europa.eu/api/products/spaceheaters/' + id, { headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' } });
      if (!r.ok) return send(res, r.status === 404 ? 404 : 502, { error: 'Fiche EPREL introuvable' });
      const e = await r.json();
      const K = ['eprelRegistrationNumber', 'supplierOrTrademark', 'modelIdentifier', 'category', 'type', 'lowTemperatureApplication', 'energyClass35', 'energyClass55', 'waterHeatingEnergyClass', 'loadProfile', 'noise', 'outdoorNoise', 'waterHeatingEnergyEfficiency',
        'seasonalSpaceHeatingEnergyEfficiencyAverage35', 'seasonalSpaceHeatingEnergyEfficiencyCold35', 'seasonalSpaceHeatingEnergyEfficiencyWarm35', 'seasonalSpaceHeatingEnergyEfficiencyAverage55', 'seasonalSpaceHeatingEnergyEfficiencyCold55', 'seasonalSpaceHeatingEnergyEfficiencyWarm55',
        'ratedHeatOutputAverage35', 'ratedHeatOutputCold35', 'ratedHeatOutputWarm35', 'ratedHeatOutputAverage55', 'ratedHeatOutputCold55', 'ratedHeatOutputWarm55'];
      const o = {}; K.forEach(k => { if (e[k] !== undefined && e[k] !== null) o[k] = e[k]; });
      o.fiche = `https://eprel.ec.europa.eu/screen/product/spaceheaters/${id}`;
      return send(res, 200, o);
    }
    if (type === 'grd') { // gestionnaires des réseaux d'électricité et de gaz de la commune du site (Agence ORE)
      const lo = +lon, la = +lat; let insee = String(req.query.insee || '').trim();
      if (!/^\w{5}$/.test(insee)) {
        if (!isFinite(lo) || !isFinite(la)) return send(res, 400, { error: 'coordonnées' });
        const c = await j(`https://geo.api.gouv.fr/communes?lat=${la}&lon=${lo}&fields=code,nom&format=json`);
        insee = c && c[0] && c[0].code; if (!insee) return send(res, 404, { error: 'Commune introuvable pour cette adresse' });
      }
      return send(res, 200, await grdAt(insee));
    }
    if (type === 'qpv') {
      const lo = +lon, la = +lat; if (!isFinite(lo) || !isFinite(la)) return send(res, 400, { error: 'coordonnées' });
      return send(res, 200, Object.assign(await qpvAt(lo, la), { source: 'QPV 2024, ANCT (data.gouv.fr)' }));
    }
    if (type === 'postes') { // postes HTA/BT des gestionnaires de réseau (Agence ORE) les plus proches
      const lo = +lon, la = +lat; if (!isFinite(lo) || !isFinite(la)) return send(res, 400, { error: 'coordonnées' });
      const pt = `geom'POINT(${lo} ${la})'`, u = new URL('https://opendata.agenceore.fr/api/explore/v2.1/catalog/datasets/postes-de-distribution-publique-postes-htabt/records');
      u.searchParams.set('where', `within_distance(geo_point_2d, ${pt}, 600m)`); u.searchParams.set('limit', '100');
      const d = await j(u.toString());
      const out = (d.results || []).map(r => { let g = r.geometry; try { g = typeof g === 'string' ? JSON.parse(g) : g; } catch (_) { g = null; } const c = g && g.coordinates; return c ? { grd: r.nom_grd || '', nom: r.nom_poste || '', commune: r.commune || '', lon: c[0], lat: c[1], distance: Math.round(distM([lo, la], c)) } : null; }).filter(Boolean).sort((a, b) => a.distance - b.distance).slice(0, 6);
      return send(res, 200, { postes: out, total: d.total_count || 0, source: 'Agence ORE, postes de distribution publique HTA/BT' });
    }
    if (type === 'rdcmap') { // réseaux de chaleur à proximité avec leur tracé (10 km)
      const lo = +lon, la = +lat; if (!isFinite(lo) || !isFinite(la)) return send(res, 400, { error: 'coordonnées' });
      return send(res, 200, { reseaux: await rdcNear(lo, la, 10), source: 'France Chaleur Urbaine, tracés des réseaux de chaleur (data.gouv.fr)' });
    }
    if (type === 'rdc') { // réseau de chaleur le plus proche (France Chaleur Urbaine) et sa fiche
      const lo = +lon, la = +lat; if (!isFinite(lo) || !isFinite(la)) return send(res, 400, { error: 'coordonnées' });
      const e = await j(`https://france-chaleur-urbaine.beta.gouv.fr/api/v1/eligibility?lat=${la}&lon=${lo}`);
      const out = { id: e.id || '', nom: e.name || '', gestionnaire: e.gestionnaire || '', distance: e.distance ?? null, enr: e.rateENRR ?? null, co2: e.rateCO2 ?? null, classe: !!e.isClasse, pdp: !!e.inPDP, eligible: !!e.isEligible, futur: !!e.futurNetwork };
      if (out.id) {
        try {
          const r = await fetch(`https://france-chaleur-urbaine.beta.gouv.fr/reseaux/${encodeURIComponent(out.id)}`, { headers: { 'User-Agent': 'cee-cockpit/1.0' } });
          if (r.ok) {
            const tx = (await r.text()).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/&nbsp;| /g, ' ').replace(/\s+/g, ' ');
            const g = re => { const m = tx.match(re); return m ? m[1].trim() : ''; };
            out.mo = g(/Maître d'Ouvrage (.+?) Gestionnaire/);
            out.site = g(/Site Internet (https?:\/\/[^\s<"]+)/);
            out.communes = g(/Commune ?s? d'implantation : (.+?)(?: Voir| Plus| Les données| Source|$)/).slice(0, 400);
            out.prix = g(/Prix moyen de la chaleur ([\d.,\s]+ ?€ ?TTC\/MWh)/);
            out.livraisons = g(/Livraisons totales de chaleur ([\d.,\s]+ ?[GTM]Wh)/);
            out.puissance = g(/Puissance totale installée ([\d.,\s]+ ?[GMk]W)/);
            out.longueur = g(/Longueur du réseau \(aller\) ([\d.,\s]+ ?k?m)/);
            out.co2acv = g(/Contenu CO2 ACV ([\d.,]+ ?gCO2\/kWh)/);
          }
        } catch (_) { }
      }
      return send(res, 200, Object.assign(out, { source: 'France Chaleur Urbaine' }));
    }
    if (type === 'parcelles') {
      const pts = String(req.query.pts || '').split(';').map(x => x.split(',').map(Number)).filter(x => x.length === 2 && x.every(isFinite)).slice(0, 60);
      if (!pts.length) return send(res, 200, []);
      const list = await parcelsAt({ type: 'MultiPoint', coordinates: pts });
      const seen = new Set(); return send(res, 200, list.filter(p => !seen.has(p.idu) && seen.add(p.idu)));
    }
    return send(res, 400, { error: 'type' });
  } catch (e) {
    return send(res, 502, { error: String(e && e.message || e) });
  }
}

// ---- Degrés-jours unifiés ----
const DJU_C = new Map();
async function djuAt(lat, lon, S, TB) {
  const key = lat.toFixed(2) + '|' + lon.toFixed(2) + '|' + S + '|' + TB + '|' + new Date().toISOString().slice(0, 10);
  if (DJU_C.has(key)) return DJU_C.get(key);
  const now = new Date(), y0 = now.getFullYear() - 10;
  const end = new Date(now.getTime() - 3 * 864e5).toISOString().slice(0, 10); // l'archive a quelques jours de retard
  const u = 'https://archive-api.open-meteo.com/v1/archive?' + new URLSearchParams({ latitude: lat.toFixed(4), longitude: lon.toFixed(4), start_date: y0 + '-01-01', end_date: end, daily: 'temperature_2m_max,temperature_2m_min', hourly: 'temperature_2m', timezone: 'Europe/Paris' });
  const r = await fetch(u, { signal: AbortSignal.timeout(25000) });
  if (!r.ok) throw new Error('Données météo indisponibles (' + r.status + ')');
  const js = await r.json(), d = js.daily || {}, h = js.hourly || {};
  const costic = (mx, mn) => mx <= S ? S - (mx + mn) / 2 : mn >= S ? 0 : (S - mn) * (0.08 + 0.42 * (S - mn) / (mx - mn));
  const yrs = {}, mon = {}, seasons = {};
  (d.time || []).forEach((t, i) => {
    const mx = d.temperature_2m_max[i], mn = d.temperature_2m_min[i]; if (mx == null || mn == null) return;
    const Y = +t.slice(0, 4), M = +t.slice(5, 7), D = +t.slice(8, 10), c = costic(mx, mn), m = Math.max(0, S - (mx + mn) / 2), f = Math.max(0, (mx + mn) / 2 - S);
    const o = yrs[Y] = yrs[Y] || { an: Y, costic: 0, meteo: 0, froid: 0, jours: 0, mois: Array(12).fill(0), tmin: 99, tminDate: '', sousBase: [], heures: 0 };
    if (mn < o.tmin) { o.tmin = mn; o.tminDate = t; }
    if (TB !== null && mn <= TB) o.sousBase.push({ date: t, tmin: mn });
    o.costic += c; o.meteo += m; o.froid += f; o.jours++; o.mois[M - 1] += c;
    // saison de chauffe conventionnelle : 1er octobre au 20 mai
    if (M >= 10 || M < 5 || (M === 5 && D <= 20)) { const sk = M >= 10 ? Y : Y - 1; const so = seasons[sk] = seasons[sk] || { debut: sk, costic: 0, jours: 0 }; so.costic += c; so.jours++; }
  });
  if (TB !== null) (h.time || []).forEach((t, i) => { const v = h.temperature_2m[i]; if (v != null && v <= TB) { const o = yrs[+t.slice(0, 4)]; if (o) o.heures++; } });
  const full = Object.values(yrs).filter(o => o.jours >= 365).sort((a, b) => a.an - b.an);
  const r1 = v => Math.round(v);
  const moy = full.length ? full.reduce((t, o) => t + o.costic, 0) / full.length : 0;
  const out = {
    base: S, methode: 'COSTIC', source: 'Open-Meteo, réanalyse ERA5 (Copernicus)', lat: +lat.toFixed(4), lon: +lon.toFixed(4),
    annees: full.map(o => ({ an: o.an, costic: r1(o.costic), meteo: r1(o.meteo), froid: r1(o.froid), tmin: o.tmin, tminDate: o.tminDate, sousBase: o.sousBase, heures: o.heures })),
    tbase: TB,
    moyenne: r1(moy), moyenneMeteo: full.length ? r1(full.reduce((t, o) => t + o.meteo, 0) / full.length) : 0, moyenneFroid: full.length ? r1(full.reduce((t, o) => t + o.froid, 0) / full.length) : 0,
    mois: Array.from({ length: 12 }, (_, k) => full.length ? r1(full.reduce((t, o) => t + o.mois[k], 0) / full.length) : 0),
    saisons: Object.values(seasons).filter(s => s.jours >= 230).sort((a, b) => a.debut - b.debut).map(s => ({ saison: s.debut + '-' + (s.debut + 1), costic: r1(s.costic) })),
    enCours: (() => { const o = yrs[now.getFullYear()]; return o ? { an: o.an, costic: r1(o.costic), jusqua: end, tmin: o.tmin, tminDate: o.tminDate, sousBase: o.sousBase, heures: o.heures } : null; })()
  };
  DJU_C.set(key, out); return out;
}

// --- Gestionnaires de réseaux de distribution (Agence ORE) ---
const ORE = 'https://opendata.agenceore.fr/data-fair/api/v1/datasets';
let GRD_REF = null, GRD_REF_AT = 0;
async function grdRef() {
  if (GRD_REF && Date.now() - GRD_REF_AT < 864e5) return GRD_REF;
  const d = await j(`${ORE}/referentiel-distributeurs-denergie/lines?size=500&select=code,grd,energie,telephone,contact,site_web,adresse,code_postal,commune`);
  GRD_REF = new Map((d.results || []).map(r => [r.code + '|' + (/lec/i.test(r.energie) ? 'E' : 'G'), r])); GRD_REF_AT = Date.now();
  return GRD_REF;
}
const GRD_API = { 'ENED|E': { api: 'Enedis', note: 'Accès aux données par le contrat de tiers autorisé Enedis (plateforme d\'échanges ou Data Connect).' }, 'GRDF|G': { api: 'GRDF ADICT', note: 'Accès aux données par l\'API GRDF ADICT, contrat de tiers autorisé.' } };
async function grdAt(insee) {
  const [d, ref] = await Promise.all([
    j(`${ORE}/distributeurs-denergie-par-commune/lines?size=1&qs=${encodeURIComponent('code_insee_commune:"' + insee + '"')}`),
    grdRef().catch(() => new Map())]);
  const r = (d.results || [])[0];
  if (!r) return { insee, commune: '', elec: [], gaz: [], source: 'Agence ORE, distributeurs d\'énergie par commune', absent: true };
  const one = (code, en) => { if (!code) return null; const x = ref.get(code + '|' + en) || {}, a = GRD_API[code + '|' + en];
    let web = String(x.site_web || '').trim(); if (web && !/^https?:/.test(web)) web = 'https://' + web.replace(/^\/+/, '');
    return { code, nom: x.grd || code, tel: x.telephone || '', contact: x.contact || '', web, adresse: [x.adresse, [x.code_postal, x.commune].filter(Boolean).join(' ')].filter(Boolean).join(', '), api: a ? a.api : '', note: a ? a.note : 'Distributeur local : la demande de données se fait directement auprès de lui, avec la même autorisation signée du client.' }; };
  return { insee, commune: r.commune || '', cp: r.code_postal && r.code_postal !== '<NA>' ? r.code_postal : '', departement: r.dep_nom || '',
    elec: [r.code_grd_elec_1, r.code_grd_elec_2].map(c => one(c, 'E')).filter(Boolean),
    gaz: [r.code_grd_gaz_1, r.code_grd_gaz_2, r.code_grd_gaz_3].map(c => one(c, 'G')).filter(Boolean),
    source: 'Agence ORE, distributeurs d\'énergie par commune et référentiel des distributeurs' };
}

/* ---------- PAC agréées ADEME + EPREL ---------- */
const PAC_F = { numero_dagrement: 'agr', fabricant: 'fab', marque: 'marque', gamme: 'gamme', modele: 'modele', reference_eprel_du_modele_code_defini_selon_le_reglement_delegue_ue_n8112013: 'eprel', reference_commerciale: 'ref', certification: 'certif', certificateur: 'certificateur', numero_de_certificat: 'numCertif', date_de_fin_de_validite_du_certificat: 'finCertif', type_de_pompe_a_chaleur: 'type', configuration_de_la_pompe_a_chaleur: 'config', usages_couverts_par_la_pompe_a_chaleur: 'usages', type_de_fluide_frigorigene: 'fluide', puissance_thermique_nominale_prated_pour_lapplication_35c_kw: 'p35', puissance_thermique_nominale_prated_pour_lapplication_55c_kw: 'p55', coefficient_de_performance_saisonnier_scop_pour_lapplication_basse_temperature_35c: 'scop35', coefficient_de_performance_saisonnier_scop_pour_lapplication_moyenne_temperature_55c: 'scop55', efficacite_energetique_saisonniere_etas_en_percent_pour_lapplication_basse_temperature_35c: 'etas35', efficacite_energetique_saisonniere_etas_en_percent_pour_lapplication_moyenne_temperature_55c: 'etas55', pays_du_site_dassemblage: 'pays', adresse: 'adresseSite', code_postal: 'cpSite', ville: 'villeSite', demande_dagrement_transitoire: 'transitoire', date_de_debut_de_validite: 'debut', date_de_fin_de_validite_de_lagrement_transitoire: 'finTransitoire' };
const PAC_ALL = { rows: null, at: 0 };
function pacRow(r) { const o = {}; Object.entries(PAC_F).forEach(([k, v]) => { if (r[k] !== undefined && r[k] !== null && r[k] !== '') o[v] = r[k]; }); return o; }
// champs EPREL utiles en liste (le reste est gardé pour la fiche complète)
const EP_SHORT = ['supplierOrTrademark', 'modelIdentifier', 'category', 'lowTemperatureApplication', 'energyClass35', 'energyClass55', 'waterHeatingEnergyClass', 'loadProfile', 'noise', 'outdoorNoise', 'waterHeatingEnergyEfficiency',
  'seasonalSpaceHeatingEnergyEfficiencyAverage35', 'seasonalSpaceHeatingEnergyEfficiencyCold35', 'seasonalSpaceHeatingEnergyEfficiencyWarm35', 'seasonalSpaceHeatingEnergyEfficiencyAverage55', 'seasonalSpaceHeatingEnergyEfficiencyCold55', 'seasonalSpaceHeatingEnergyEfficiencyWarm55',
  'ratedHeatOutputAverage35', 'ratedHeatOutputCold35', 'ratedHeatOutputWarm35', 'ratedHeatOutputAverage55', 'ratedHeatOutputCold55', 'ratedHeatOutputWarm55', 'onMarketStartDate'];
async function eprelFetch(id) {
  const r = await fetch('https://eprel.ec.europa.eu/api/products/spaceheaters/' + id, { headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' } });
  if (!r.ok) return r.status === 404 ? { absent: true } : null;
  const e = await r.json(), o = {};
  Object.entries(e).forEach(([k, v]) => { if (v === null || v === '' || (Array.isArray(v) && !v.length)) return; if (typeof v === 'object' && !Array.isArray(v)) return; if (/Image|generatedLabels|importedOn|blocked|visibleToUkMsa|TS$|Gj/.test(k)) return; o[k] = v; });
  return o;
}
async function eprelMany(ids, full) {
  const out = {}; if (!ids.length) return out;
  let cached = [];
  if (hasRedis()) { try { cached = await redis(ids.map(id => ['GET', 'eprel:' + id])); } catch (_) { cached = []; } }
  const miss = [];
  ids.forEach((id, i) => { const c = cached[i]; if (c) { try { out[id] = JSON.parse(c); } catch (_) { miss.push(id); } } else miss.push(id); });
  const save = [];
  for (let i = 0; i < miss.length; i += 10) {
    const part = await Promise.all(miss.slice(i, i + 10).map(id => eprelFetch(id).catch(() => null)));
    part.forEach((o, k) => { const id = miss[i + k]; if (!o) return; out[id] = o; save.push(['SET', 'eprel:' + id, JSON.stringify(o), 'EX', String(30 * 86400)]); });
  }
  if (save.length && hasRedis()) { try { for (let i = 0; i < save.length; i += 20) await redis(save.slice(i, i + 20)); } catch (_) { } }
  if (!full) Object.keys(out).forEach(id => { const o = out[id], s = {}; if (o.absent) { out[id] = o; return; } EP_SHORT.forEach(k => { if (o[k] !== undefined) s[k] = o[k]; }); out[id] = s; });
  return out;
}

/* ---------- Données Keymark (jeu de données ouvert, Zenodo, CC BY 4.0) ----------
   « European Heat Pump Keymark Population Dataset » (TalTech / Aalto, base Keymark consultée le 18/03/2026) :
   puissance de dimensionnement, températures bivalente et limite, SCOP et ETAS par climat et par régime, COP aux points
   d'essai EN 14825. Rapproché des PAC agréées ADEME par marque et nom de modèle, construit une fois puis gardé 30 jours. */
const KM_URL = 'https://zenodo.org/api/records/20627397/files/zenodo_upload_v1.0.zip/content';
let KM_MEM = null;
function unzipEntries(buf) {
  const out = {}; let eocd = buf.length - 22; while (eocd > 0 && buf.readUInt32LE(eocd) !== 0x06054b50) eocd--;
  const n = buf.readUInt16LE(eocd + 10); let p = buf.readUInt32LE(eocd + 16);
  for (let i = 0; i < n; i++) {
    const method = buf.readUInt16LE(p + 10), csize = buf.readUInt32LE(p + 20), nl = buf.readUInt16LE(p + 28), el = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32), off = buf.readUInt32LE(p + 42);
    const name = buf.slice(p + 46, p + 46 + nl).toString().replace(/\\/g, '/');
    const lnl = buf.readUInt16LE(off + 26), lel = buf.readUInt16LE(off + 28), data = buf.slice(off + 30 + lnl + lel, off + 30 + lnl + lel + csize);
    out[name] = () => method === 8 ? zlib.inflateRawSync(data) : data;
    p += 46 + nl + el + cl;
  }
  return out;
}
function csvRows(txt) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i];
    if (q) { if (c === '"') { if (txt[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; continue; }
    if (c === '"') q = true; else if (c === ',') { row.push(f); f = ''; } else if (c === '\n') { row.push(f.replace(/\r$/, '')); rows.push(row); row = []; f = ''; } else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  const h = rows.shift() || []; return rows.map(r => Object.fromEntries(h.map((k, i) => [k.trim(), r[i]])));
}
async function keymarkBuild() {
  const r = await fetch(KM_URL, { headers: { 'User-Agent': 'Mozilla/5.0 (cee-cockpit)', Accept: '*/*' } }); if (!r.ok) throw new Error('Keymark : ' + r.status);
  const z = unzipEntries(Buffer.from(await r.arrayBuffer()));
  const get = k => { const e = Object.keys(z).find(x => x.endsWith(k)); return e ? z[e]().toString('utf8') : ''; };
  const sc = csvRows(get('scop_batch_airwater_complete.csv')), tr = csvRows(get('cop_training_data.csv'));
  const APP = { 'Low temp (35°C)': '35', 'Medium temp (55°C)': '55' }, CL = { Average: 'A', Colder: 'C', Warmer: 'W' };
  const f = v => v === '' || v === undefined ? null : Math.round(parseFloat(v) * 100) / 100;
  const K = new Map();
  sc.forEach(x => { const a = APP[x.application_label], c = CL[x.climate_label]; if (!a || !c) return; const key = x.manufacturer_name + '|' + x.model_name; let d = K.get(key); if (!d) { d = { m: x.manufacturer_name, n: x.model_name, s: x.subtype_name, p: {} }; K.set(key, d); } d.p[a + c] = [f(x.pdesignh_reported_kw), f(x.tbiv_c), f(x.tol_c), f(x.reported_scop), f(x.reported_eta_percent)]; });
  tr.forEach(x => { if (x.climate_zone !== 'Average') return; const d = K.get(x.manufacturer + '|' + x.model); if (!d) return; const a = /^Low/.test(x.temp_level) ? '35' : /^Medium/.test(x.temp_level) ? '55' : null; if (!a) return; d.cop = d.cop || {}; const m = d.cop[a] = d.cop[a] || {}; m[x.T_outdoor + (x.test_point_type || '')[0]] = [f(x.T_outdoor), f(x.T_supply), f(x.COP), (x.test_point_type || '')[0]]; });
  const N = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), T = s => new Set(String(s || '').toUpperCase().split(/[^A-Z0-9.]+/).filter(Boolean));
  const L = [...K.values()].map(d => { if (d.cop) Object.keys(d.cop).forEach(a => { d.cop[a] = Object.values(d.cop[a]).sort((x, y) => x[0] - y[0]); }); return Object.assign(d, { _N: N(d.n), _T: T(d.n + ' ' + d.s), _M: N(d.m) }); });
  if (!PAC_ALL.rows) { const d = await j(`https://data.ademe.fr/data-fair/api/v1/datasets/pac/lines?size=10000&select=${Object.keys(PAC_F).join(',')}`); PAC_ALL.rows = (d.results || []).map(pacRow); PAC_ALL.at = Date.now(); }
  const out = {};
  PAC_ALL.rows.forEach(r => {
    const nm = N(r.modele), rc = N(r.ref), b = [N(r.marque).slice(0, 6), N(r.fab).slice(0, 6)].filter(Boolean);
    let pool = L.filter(d => b.some(x => d._M.includes(x))); if (!pool.length) pool = L;
    let m = pool.filter(d => d._N === nm || (rc && d._N === rc)), how = 'exact';
    if (!m.length && nm.length >= 6) { m = pool.filter(d => d._N.length >= 6 && (d._N.includes(nm) || nm.includes(d._N))).sort((x, y) => Math.abs(x._N.length - nm.length) - Math.abs(y._N.length - nm.length)); how = 'approché'; }
    if (!m.length) { const tk = T(r.modele); let best = null, s = 0; pool.forEach(d => { let i = 0; tk.forEach(t => { if (d._T.has(t)) i++; }); const u = new Set([...tk, ...d._T]).size || 1; if (i / u > s) { s = i / u; best = d; } }); if (best && s >= 0.75) { m = [best]; how = 'approché'; } }
    if (!m.length || !r.agr) return;
    const { _N, _T, _M, ...d } = m[0]; out[r.agr] = Object.assign({ how }, d);
  });
  return out;
}
async function keymarkData() {
  if (KM_MEM && Date.now() - KM_MEM.at < 6 * 3600e3) return KM_MEM.data;
  if (hasRedis()) { try { const [g] = await redis([['GET', 'keymark:data']]); if (g) { const data = JSON.parse(zlib.gunzipSync(Buffer.from(g, 'base64')).toString()); KM_MEM = { at: Date.now(), data }; return data; } } catch (_) { } }
  const data = await keymarkBuild();
  if (hasRedis()) { try { await redis([['SET', 'keymark:data', zlib.gzipSync(JSON.stringify(data)).toString('base64'), 'EX', String(30 * 86400)]]); } catch (_) { } }
  KM_MEM = { at: Date.now(), data }; return data;
}
