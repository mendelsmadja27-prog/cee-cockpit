import { permsOf } from './_perms.js';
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

// ---- Stockage des données JSON ----
// Si une base Redis (Upstash, via Vercel Marketplace) est branchée, les données y vivent :
// quota gratuit très large et aucune opération Blob pour lire ou enregistrer un dossier.
// Sinon, repli sur Vercel Blob (chaque lecture coûte un list(), quota Hobby de 2 000/mois).
const R_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '';
const R_TOK = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';
export const hasRedis = () => !!(R_URL && R_TOK);
export async function redis(cmds) {
  const r = await fetch(R_URL.replace(/\/$/, '') + '/pipeline', { method: 'POST', headers: { Authorization: 'Bearer ' + R_TOK, 'Content-Type': 'application/json' }, body: JSON.stringify(cmds) });
  if (!r.ok) throw new Error('Base Redis : ' + r.status + ' ' + (await r.text()).slice(0, 200));
  const out = await r.json();
  const err = out.find(x => x && x.error); if (err) throw new Error('Base Redis : ' + err.error);
  return out.map(x => x.result);
}
// « dossiers/abc » → collection « dossiers/ », id « abc » (pour lister une collection sans list())
const coll = key => { const i = key.lastIndexOf('/'); return i > 0 ? [key.slice(0, i + 1), key.slice(i + 1)] : [null, key]; };

// petit cache mémoire (même instance de fonction) pour les lectures répétées : utilisateurs, réglages
const MEM = new Map(); const MEM_TTL = 20000;
const MEMO = k => k === 'users' || k === 'settings' || k === 'rnic-index';
const memGet = k => { const m = MEMO(k) && MEM.get(k); return m && Date.now() - m.t < MEM_TTL ? JSON.parse(m.v) : undefined; };
const memSet = (k, v) => { if (MEMO(k)) MEM.set(k, { t: Date.now(), v: JSON.stringify(v) }); };

export async function saveJSON(key, obj) {
  if (hasRedis()) {
    const [c, id] = coll(key); const cmds = [['SET', 'doc:' + key, JSON.stringify(obj)]];
    if (c) cmds.push(['SADD', 'idx:' + c, id]);
    await redis(cmds); memSet(key, obj); return key;
  }
  return blobSaveJSON(key, obj);
}
export async function loadJSON(key) {
  const m = memGet(key); if (m !== undefined) return m;
  if (hasRedis()) { const [v] = await redis([['GET', 'doc:' + key]]); const o = v ? JSON.parse(v) : null; memSet(key, o); return o; }
  const o = await blobLoadJSON(key); memSet(key, o); return o;
}
export async function listLatest(prefix) {
  if (hasRedis()) {
    const [ids] = await redis([['SMEMBERS', 'idx:' + prefix]]);
    if (!ids || !ids.length) return [];
    const out = [];
    for (let i = 0; i < ids.length; i += 200) {
      const [vals] = await redis([['MGET', ...ids.slice(i, i + 200).map(id => 'doc:' + prefix + id)]]);
      (vals || []).forEach(v => { if (v) { try { out.push(JSON.parse(v)); } catch (_) { } } });
    }
    return out;
  }
  return blobListLatest(prefix);
}
export async function removeKey(key) {
  MEM.delete(key);
  if (hasRedis()) { const [c, id] = coll(key); const cmds = [['DEL', 'doc:' + key]]; if (c) cmds.push(['SREM', 'idx:' + c, id]); await redis(cmds); return; }
  const blobs = await listAll(key + '/');
  if (blobs.length) await del(blobs.map(b => b.url));
}

// ---- Implémentation Blob (repli, et source de la migration) ----
export async function blobSaveJSON(key, obj) {
  const path = `${key}/v-${String(Date.now()).padStart(15, '0')}-${rid(6)}.json`;
  const r = await put(path, JSON.stringify(obj), { access: 'public', addRandomSuffix: false, contentType: 'application/json', cacheControlMaxAge: 31536000 });
  try {
    const blobs = (await listAll(key + '/')).filter(b => b.pathname.endsWith('.json')).sort((a, b) => a.pathname < b.pathname ? 1 : -1);
    const old = blobs.slice(5).map(b => b.url);
    if (old.length) await del(old);
  } catch (e) { /* non bloquant */ }
  return r.url;
}
async function blobLoadJSON(key) {
  const blobs = (await listAll(key + '/')).filter(b => b.pathname.endsWith('.json'));
  if (!blobs.length) return null;
  blobs.sort((a, b) => a.pathname < b.pathname ? 1 : -1);
  const r = await fetch(blobs[0].url);
  if (!r.ok) return null;
  return r.json();
}
async function blobListLatest(prefix) {
  const blobs = (await listAll(prefix)).filter(b => b.pathname.endsWith('.json'));
  const latest = {};
  for (const b of blobs) {
    const id = b.pathname.slice(prefix.length).split('/')[0];
    if (!latest[id] || latest[id].pathname < b.pathname) latest[id] = b;
  }
  const res = await Promise.all(Object.values(latest).map(async b => { try { const r = await fetch(b.url); return r.ok ? r.json() : null; } catch { return null; } }));
  return res.filter(Boolean);
}
// Migration Blob → Redis : une seule passe de list() sur tout le magasin (≈ 1 opération par 1 000 fichiers)
export async function migrateBlobToRedis() {
  if (!hasRedis()) throw new Error('Aucune base Redis branchée');
  const all = await listAll('');
  const latest = {};
  for (const b of all) {
    if (!/\/v-\d{15}-[A-Za-z0-9]+\.json$/.test(b.pathname)) continue;
    const key = b.pathname.replace(/\/v-[^/]+$/, '');
    if (!latest[key] || latest[key].pathname < b.pathname) latest[key] = b;
  }
  let n = 0, fail = [];
  const keys = Object.keys(latest);
  for (let i = 0; i < keys.length; i += 10) {
    await Promise.all(keys.slice(i, i + 10).map(async key => {
      try { const r = await fetch(latest[key].url); if (!r.ok) throw new Error(r.status); await saveJSON(key, await r.json()); n++; }
      catch (e) { fail.push(key + ' (' + e.message + ')'); }
    }));
  }
  await redis([['SET', 'meta:migrated', new Date().toISOString()]]);
  return { copies: n, echecs: fail, fichiersLus: all.length };
}

// Fichiers : base Redis quand elle est branchée (le stockage Blob du plan gratuit se bloque vite), sinon Blob.
// Le fichier est découpé en morceaux de 700 Ko et servi par /api/data?action=file&id=… (identifiant non devinable).
const CHUNK = 700 * 1024;
export async function putFile(path, buf, contentType) {
  if (hasRedis()) {
    const id = crypto.randomBytes(18).toString('base64url'), name = String(path).split('/').pop();
    const n = Math.max(1, Math.ceil(buf.length / CHUNK)), cmds = [];
    for (let i = 0; i < n; i++) cmds.push(['SET', `file:${id}:${i}`, buf.subarray(i * CHUNK, (i + 1) * CHUNK).toString('base64')]);
    for (let i = 0; i < cmds.length; i += 3) await redis(cmds.slice(i, i + 3));
    await redis([['SET', `file:${id}`, JSON.stringify({ name, type: contentType || 'application/octet-stream', size: buf.length, n, path, at: new Date().toISOString() })]]);
    return `/api/data?action=file&id=${id}&n=${encodeURIComponent(name)}`;
  }
  const r = await put(path, buf, { access: 'public', addRandomSuffix: true, contentType });
  return r.url;
}
// envoi d'un gros fichier en plusieurs requêtes (une requête Vercel est limitée à 4,5 Mo)
export const PART_SUB = 4;
export async function putFilePart(fid, i, b64, meta) {
  if (!hasRedis()) throw new Error('Stockage des fichiers indisponible');
  const sub = Math.ceil(CHUNK / 3) * 4, cmds = [];
  for (let k = 0; k * sub < b64.length; k++) cmds.push(['SET', `file:${fid}:${i * PART_SUB + k}`, b64.slice(k * sub, (k + 1) * sub)]);
  for (let j = 0; j < cmds.length; j += 3) await redis(cmds.slice(j, j + 3));
  if (meta) await redis([['SET', `file:${fid}`, JSON.stringify(Object.assign({ at: new Date().toISOString() }, meta, { n: i * PART_SUB + cmds.length }))]]);
}
export async function delFile(id) {
  if (!hasRedis() || !/^[\w-]{20,40}$/.test(id || '')) return;
  const [meta] = await redis([['GET', `file:${id}`]]); if (!meta) return;
  const n = JSON.parse(meta).n || 0, keys = [`file:${id}`]; for (let i = 0; i < n; i++) keys.push(`file:${id}:${i}`);
  await redis([['DEL', ...keys]]);
}
export async function getFile(id) {
  if (!hasRedis() || !/^[\w-]{20,40}$/.test(id || '')) return null;
  const [meta] = await redis([['GET', `file:${id}`]]); if (!meta) return null;
  const m = JSON.parse(meta), keys = Array.from({ length: m.n }, (_, i) => ['GET', `file:${id}:${i}`]), parts = [];
  for (let i = 0; i < keys.length; i += 3) parts.push(...await redis(keys.slice(i, i + 3)));
  return { meta: m, buf: Buffer.concat(parts.map(b => Buffer.from(b || '', 'base64'))) };
}

export function isAdmin(req) {
  const k = req.headers['x-key'] || '';
  const expected = process.env.ADMIN_KEY || '';
  if (!expected || !k) return false;
  const a = Buffer.from(String(k)), b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// message clair quand le magasin Vercel Blob est suspendu (quota gratuit dépassé)
export function errMsg(e) {
  const m = String(e && e.message || e);
  if (/suspended|blocked/i.test(m) && /blob/i.test(m)) return 'Stockage Vercel Blob suspendu : le quota gratuit du mois est dépassé. Les données ne sont pas perdues. Branchez la base Redis gratuite (Paramètres > Stockage) ou attendez la remise à zéro du quota.';
  return m;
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
  if (isAdmin(req)) return { id: 'owner', nom: 'Administrateur', role: 'admin', perms: permsOf('admin') };
  const h = hashKey(k);
  const u = (((await loadJSON('users')) || {}).users || []).find(x => x.keyHash === h && x.actif !== false);
  return u ? { id: u.id, nom: u.nom, email: u.email || '', role: u.role, apporteur: u.apporteur || '', perms: permsOf(u.role, u.perms) } : null;
}
