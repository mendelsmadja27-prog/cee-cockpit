import { put, list, del } from '@vercel/blob';
import crypto from 'node:crypto';

export const rid = (n = 20) => crypto.randomBytes(32).toString('base64url').replace(/[-_]/g, '').slice(0, n);

// Stockage JSON versionné : chaque écriture crée un fichier unique (pas de cache périmé),
// la lecture prend la version la plus récente.
async function listAll(prefix) {
  let cursor, out = [];
  do {
    const r = await list({ prefix, cursor, limit: 1000 });
    out = out.concat(r.blobs); cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
  return out;
}

export async function saveJSON(key, obj) {
  const path = `${key}/v-${String(Date.now()).padStart(15, '0')}-${rid(6)}.json`;
  const r = await put(path, JSON.stringify(obj), { access: 'public', addRandomSuffix: false, contentType: 'application/json', cacheControlMaxAge: 31536000 });
  // purge des anciennes versions (on garde les 5 dernières)
  try {
    const blobs = (await listAll(key + '/')).filter(b => b.pathname.endsWith('.json')).sort((a, b) => a.pathname < b.pathname ? 1 : -1);
    const old = blobs.slice(5).map(b => b.url);
    if (old.length) await del(old);
  } catch (e) { /* non bloquant */ }
  return r.url;
}

export async function loadJSON(key) {
  const blobs = (await listAll(key + '/')).filter(b => b.pathname.endsWith('.json'));
  if (!blobs.length) return null;
  blobs.sort((a, b) => a.pathname < b.pathname ? 1 : -1);
  const r = await fetch(blobs[0].url);
  if (!r.ok) return null;
  return r.json();
}

export async function listLatest(prefix) {
  const blobs = (await listAll(prefix)).filter(b => b.pathname.endsWith('.json'));
  const latest = {};
  for (const b of blobs) {
    const id = b.pathname.slice(prefix.length).split('/')[0];
    if (!latest[id] || latest[id].pathname < b.pathname) latest[id] = b;
  }
  const res = await Promise.all(Object.values(latest).map(async b => { try { const r = await fetch(b.url); return r.ok ? r.json() : null; } catch { return null; } }));
  return res.filter(Boolean);
}

export async function removeKey(key) {
  const blobs = await listAll(key + '/');
  if (blobs.length) await del(blobs.map(b => b.url));
}

export async function putFile(path, buf, contentType) {
  const r = await put(path, buf, { access: 'public', addRandomSuffix: true, contentType });
  return r.url;
}

export function isAdmin(req) {
  const k = req.headers['x-key'] || '';
  const expected = process.env.ADMIN_KEY || '';
  if (!expected || !k) return false;
  const a = Buffer.from(String(k)), b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function send(res, code, obj) {
  res.status(code).setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(obj));
}

export const validId = s => typeof s === 'string' && /^[A-Za-z0-9]{8,40}$/.test(s);

// Utilisateurs : la clé ADMIN_KEY est le compte propriétaire ; chaque utilisateur a sa propre clé (seule son empreinte est stockée)
export const hashKey = k => crypto.createHash('sha256').update(String(k)).digest('hex');
export async function auth(req) {
  const k = String(req.headers['x-key'] || '');
  if (!k) return null;
  if (isAdmin(req)) return { id: 'owner', nom: 'Administrateur', role: 'admin' };
  const h = hashKey(k);
  const u = (((await loadJSON('users')) || {}).users || []).find(x => x.keyHash === h && x.actif !== false);
  return u ? { id: u.id, nom: u.nom, email: u.email || '', role: u.role, apporteur: u.apporteur || '' } : null;
}
