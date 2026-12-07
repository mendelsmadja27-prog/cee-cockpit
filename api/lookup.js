import { auth, send } from './_lib.js';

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
