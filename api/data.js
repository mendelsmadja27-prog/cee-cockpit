import crypto from 'crypto';
import { permsOf, cleanPerms, filtreOk } from './_perms.js';
import { saveJSON, loadJSON, listLatest, removeKey, putFile, getFile, putFilePart, delFile, PART_SUB, auth, hashKey, send, rid, validId, errMsg, hasRedis, redis, migrateBlobToRedis } from './_lib.js';

export const config = { api: { bodyParser: { sizeLimit: '4.5mb' } } };

// Rôles : admin, commercial, technicien, apporteur. Chaque rôle donne des autorisations par défaut (api/_perms.js),
// que l'administrateur ajuste case par case pour chaque compte (dossiers visibles, créer, modifier, annuler, supprimer…).
const ROLES = ['admin', 'commercial', 'technicien', 'apporteur'];
const ACTION_PERM = { delete: 'supprimer', trash: 'corbeille', restore: 'corbeille', purge: 'corbeille', 'settings-write': 'parametres', users: 'utilisateurs', vt: 'vt', upload: 'fichiers', unlink: 'fichiersSuppr', task: 'taches' };
const P = me => me.perms || permsOf(me.role);
const can = (me, a) => a === 'list' || a === 'get' ? true : a === 'save' ? (P(me).creer || P(me).modifier) : !!P(me)[ACTION_PERM[a]];
const TRASH_DAYS = 30;

function assigned(me, d) { return (d.taches || []).some(t => t.assigne === me.id) || (d.vt && d.vt.assigneeId === me.id); }
function mine(me, d) {
  const p = P(me);
  let ok = false;
  if (p.voir === 'tous') ok = true;
  else if (p.voir === 'miens') ok = d.createdBy === me.id || assigned(me, d) || Object.values(d.equipe || {}).includes(me.id);
  else if (p.voir === 'assignes') ok = assigned(me, d);
  else if (p.voir === 'apporteur') ok = !!me.apporteur && d.apporteur === me.apporteur;
  return ok && filtreOk(p, d);
}
// données retirées d'un dossier pour un compte qui ne voit pas les finances (remises en place à l'enregistrement)
const FIN_KEYS = ['fin', 'cache', 'marge'];
function slim(me, d) {
  if (me.role === 'admin' || me.role === 'commercial') { if (P(me).finances) return d; const o = Object.assign({}, d); FIN_KEYS.forEach(k => delete o[k]); return o; }
  const o = { id: d.id, ref: d.ref, fiche: d.fiche, typologie: d.typologie, client: { raison: (d.client || {}).raison }, travaux: d.travaux, contact: d.contact, cells: d.cells, suivi: d.suivi, vt: d.vt, taches: d.taches, updatedAt: d.updatedAt, createdAt: d.createdAt, apporteur: d.apporteur };
  if (me.role === 'apporteur') { o.cache = d.cache || {}; delete o.contact; delete o.taches; }
  return o;
}

export default async function handler(req, res) {
  if (req.query.action === 'file') { // fichier joint : lien direct, l'identifiant aléatoire sert de clé
    try {
      const f = await getFile(String(req.query.id || ''));
      if (!f) return send(res, 404, { error: 'Fichier introuvable' });
      res.setHeader('Content-Type', f.meta.type); res.setHeader('Cache-Control', 'private, max-age=31536000, immutable');
      res.setHeader('Content-Disposition', `inline; filename*=UTF-8''${encodeURIComponent(f.meta.name)}`); res.setHeader('X-Content-Type-Options', 'nosniff');
      res.statusCode = 200; return res.end(f.buf);
    } catch (e) { return send(res, 500, { error: errMsg(e) }); }
  }
  let me; try { me = await auth(req); } catch (e) { return send(res, 503, { error: errMsg(e) }); }
  if (!me) return send(res, 401, { error: 'Clé d\'accès invalide' });
  const a = req.query.action;
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const deny = () => send(res, 403, { error: 'Votre compte n\'a pas cette autorisation' });
  try {
    if (a === 'ping') return send(res, 200, { ok: true, me });
    if (a === 'storage') {
      if (me.role !== 'admin') return deny();
      let migrated = null; if (hasRedis()) { try { [migrated] = await redis([['GET', 'meta:migrated']]); } catch (_) { } }
      return send(res, 200, { backend: hasRedis() ? 'redis' : 'blob', migrated });
    }
    if (a === 'migrate' && req.method === 'POST') {
      if (me.role !== 'admin') return deny();
      return send(res, 200, await migrateBlobToRedis());
    }

    if (a === 'list') {
      if (!can(me, 'list')) return deny();
      const [all, vts] = await Promise.all([listLatest('dossiers/'), listLatest('vt/')]);
      const now = Date.now();
      // purge de la corbeille au-delà de 30 jours
      const expired = all.filter(d => d.deletedAt && now - Date.parse(d.deletedAt) > TRASH_DAYS * 864e5);
      if (expired.length) await Promise.all(expired.map(d => removeKey('dossiers/' + d.id)));
      const dossiers = all.filter(d => !d.deletedAt && mine(me, d)).map(d => slim(me, d));
      const ids = new Set(dossiers.map(d => d.id));
      return send(res, 200, { dossiers, vts: vts.filter(v => ids.has(v.dossierId)).map(v => ({ id: v.id, dossierId: v.dossierId, status: v.status, updatedAt: v.updatedAt, submittedAt: v.submittedAt, datePrevue: v.datePrevue, assignee: v.assignee })) });
    }
    if (a === 'get') {
      if (!can(me, 'get') || !validId(req.query.id)) return deny();
      const d = await loadJSON('dossiers/' + req.query.id) || {};
      if (d.id && (!mine(me, d) || (d.deletedAt && !P(me).corbeille))) return deny();
      // rapport PDF du formulaire de VT : rangé automatiquement dans les pièces du dossier
      if (d.id && d.vt && validId(d.vt.id) && !(d.docs && d.docs.vt && d.docs.vt.url)) {
        try { const v = await loadJSON('vt/' + d.vt.id); const pdf = v && v.answers && v.answers.pdf; if (pdf) { d.docs = d.docs || {}; d.docs.vt = Object.assign({}, d.docs.vt, { url: pdf, statut: 'reçu', nom: 'Rapport de visite technique.pdf' }); } } catch (_) { }
      }
      return send(res, 200, d.id ? slim(me, d) : {});
    }
    if (a === 'save' && req.method === 'POST') {
      if (!can(me, 'save')) return deny();
      let d = body;
      if (!d.id) { d.id = rid(16); d.createdAt = new Date().toISOString(); d.createdBy = me.id; }
      if (!validId(d.id)) return send(res, 400, { error: 'id' });
      const prev = await loadJSON('dossiers/' + d.id);
      if (prev && prev.deletedAt) return send(res, 409, { error: 'Ce dossier est dans la corbeille' });
      const p = P(me);
      if (!prev && !p.creer) return send(res, 403, { error: 'Votre compte ne peut pas créer de dossier' });
      if (prev && !p.modifier) return send(res, 403, { error: 'Votre compte est en lecture seule sur les dossiers' });
      if (prev && !mine(me, prev)) return deny();
      if (prev && !!prev.annule !== !!d.annule && !p.annuler) return send(res, 403, { error: 'Votre compte ne peut pas annuler ou réactiver un dossier' });
      if (prev && !p.finances) FIN_KEYS.forEach(k => { if (prev[k] !== undefined) d[k] = prev[k]; else delete d[k]; });
      if (prev && !p.devis && prev.devis !== undefined) d.devis = prev.devis;
      // technicien ou apporteur : leur copie du dossier est allégée, on la fusionne avec le dossier complet
      if (prev && me.role !== 'admin' && me.role !== 'commercial') d = Object.assign({}, prev, d, { fin: prev.fin, cache: prev.cache });
      if (prev) { d.createdBy = prev.createdBy; d.createdAt = prev.createdAt; }
      d.updatedAt = new Date().toISOString(); d.updatedBy = me.nom;
      await saveJSON('dossiers/' + d.id, d);
      return send(res, 200, { ok: true, id: d.id, updatedAt: d.updatedAt });
    }
    // Tâches : un technicien ne peut changer que l'état et la note de ses propres tâches
    if (a === 'task' && req.method === 'POST') {
      if (!can(me, 'task') || !validId(req.query.id)) return deny();
      const d = await loadJSON('dossiers/' + req.query.id);
      if (!d || d.deletedAt || !mine(me, d)) return deny();
      d.taches = d.taches || [];
      const t = d.taches.find(x => x.id === body.id);
      if (!t) return send(res, 404, { error: 'Tâche introuvable' });
      if (!P(me).modifier && t.assigne !== me.id) return deny();
      ['statut', 'note'].forEach(k => { if (body[k] !== undefined) t[k] = String(body[k]).slice(0, 2000); });
      if (body.statut === 'fait') { t.faitLe = new Date().toISOString(); t.faitPar = me.nom; }
      d.updatedAt = new Date().toISOString(); d.updatedBy = me.nom;
      await saveJSON('dossiers/' + d.id, d);
      return send(res, 200, { ok: true });
    }
    // Corbeille
    if (a === 'delete' && req.method === 'POST') {
      if (!can(me, 'delete') || !validId(req.query.id)) return deny();
      const d = await loadJSON('dossiers/' + req.query.id);
      if (!d) return send(res, 404, { error: 'Dossier introuvable' });
      d.deletedAt = new Date().toISOString(); d.deletedBy = me.nom;
      await saveJSON('dossiers/' + d.id, d);
      return send(res, 200, { ok: true, purgeLe: new Date(Date.now() + TRASH_DAYS * 864e5).toISOString() });
    }
    if (a === 'trash') {
      if (!can(me, 'trash')) return deny();
      const all = await listLatest('dossiers/');
      return send(res, 200, { dossiers: all.filter(d => d.deletedAt).map(d => ({ id: d.id, ref: d.ref, raison: (d.client || {}).raison, ville: (d.travaux || {}).ville, deletedAt: d.deletedAt, deletedBy: d.deletedBy, purgeLe: new Date(Date.parse(d.deletedAt) + TRASH_DAYS * 864e5).toISOString() })) });
    }
    if (a === 'restore' && req.method === 'POST') {
      if (!can(me, 'restore') || !validId(req.query.id)) return deny();
      const d = await loadJSON('dossiers/' + req.query.id);
      if (!d) return send(res, 404, { error: 'Dossier introuvable' });
      delete d.deletedAt; delete d.deletedBy; d.updatedAt = new Date().toISOString();
      await saveJSON('dossiers/' + d.id, d);
      return send(res, 200, { ok: true });
    }
    if (a === 'purge' && req.method === 'POST') {
      if (!can(me, 'purge') || !validId(req.query.id)) return deny();
      const d = await loadJSON('dossiers/' + req.query.id);
      if (!d || !d.deletedAt) return send(res, 400, { error: 'Seul un dossier déjà dans la corbeille peut être effacé' });
      await removeKey('dossiers/' + req.query.id);
      return send(res, 200, { ok: true });
    }

    if (a === 'settings') {
      if (req.method === 'POST') {
        if (!can(me, 'settings-write')) return deny();
        body.updatedAt = new Date().toISOString(); await saveJSON('settings', body); return send(res, 200, { ok: true });
      }
      const s = await loadJSON('settings') || null;
      if (s && me.role !== 'admin' && me.role !== 'commercial') { const { entreprise, techniciens, intervenants } = s; return send(res, 200, { entreprise, techniciens, intervenants, restreint: true }); }
      return send(res, 200, s);
    }

    // Utilisateurs (administrateur)
    if (a === 'users') {
      if (!can(me, 'users')) return deny();
      const U = (await loadJSON('users')) || { users: [] };
      return send(res, 200, { users: U.users.map(({ keyHash, ...u }) => u) });
    }
    if (a === 'user-save' && req.method === 'POST') {
      if (!can(me, 'users')) return deny();
      const U = (await loadJSON('users')) || { users: [] };
      const roles = ROLES;
      if (!body.nom || !roles.includes(body.role)) return send(res, 400, { error: 'Nom et rôle obligatoires' });
      let u = body.id && U.users.find(x => x.id === body.id), key = null;
      if (!u) { u = { id: rid(12), createdAt: new Date().toISOString() }; U.users.push(u); body.resetKey = true; }
      Object.assign(u, { nom: String(body.nom).slice(0, 80), email: String(body.email || '').slice(0, 120), tel: String(body.tel || '').slice(0, 40), role: body.role, apporteur: String(body.apporteur || '').slice(0, 120), actif: body.actif !== false });
      if (body.perms !== undefined) u.perms = cleanPerms(body.perms) || undefined;
      if (body.resetKey) { key = rid(24); u.keyHash = hashKey(key); u.keySetAt = new Date().toISOString(); }
      await saveJSON('users', U);
      const { keyHash, ...pub } = u;
      return send(res, 200, { ok: true, user: pub, key });
    }
    if (a === 'user-delete' && req.method === 'POST') {
      if (!can(me, 'users')) return deny();
      const U = (await loadJSON('users')) || { users: [] };
      U.users = U.users.filter(x => x.id !== body.id);
      await saveJSON('users', U);
      return send(res, 200, { ok: true });
    }
    // Annuaire léger pour assigner les tâches (tous les rôles internes)
    if (a === 'team') {
      if (me.role === 'apporteur') return deny();
      const U = (await loadJSON('users')) || { users: [] };
      return send(res, 200, { users: [{ id: 'owner', nom: 'Administrateur', role: 'admin' }, ...U.users.filter(u => u.actif !== false).map(u => ({ id: u.id, nom: u.nom, role: u.role, email: u.email, tel: u.tel }))] });
    }

    if (a === 'vt-create' && req.method === 'POST') {
      if (!can(me, 'vt')) return deny();
      const id = rid(20);
      const vt = { id, dossierId: body.dossierId, mode: body.mode, assignee: body.assignee || '', datePrevue: body.datePrevue || '', prefill: body.prefill || {}, answers: {}, status: 'envoyée', createdAt: new Date().toISOString() };
      vt.updatedAt = vt.createdAt;
      await saveJSON('vt/' + id, vt);
      return send(res, 200, { ok: true, id });
    }
    if (a === 'vt-get') {
      if (!can(me, 'get') || !validId(req.query.id)) return deny();
      return send(res, 200, await loadJSON('vt/' + req.query.id) || {});
    }
    if (a === 'vt-update' && req.method === 'POST') {
      if (!can(me, 'vt') || !validId(req.query.id)) return deny();
      const vt = await loadJSON('vt/' + req.query.id);
      if (!vt) return send(res, 404, { error: 'VT introuvable' });
      ['status', 'prefill', 'assignee', 'datePrevue', 'mode'].forEach(k => { if (body[k] !== undefined) vt[k] = body[k]; });
      vt.updatedAt = new Date().toISOString();
      await saveJSON('vt/' + req.query.id, vt);
      return send(res, 200, { ok: true });
    }
    if (a === 'upload' && req.method === 'POST') {
      if (!can(me, 'upload')) return deny();
      const m = /^data:([^;]+);base64,(.+)$/.exec(body.dataUrl || '');
      if (!m) return send(res, 400, { error: 'fichier' });
      const safe = String(body.name || 'document').normalize('NFD').replace(/[^\w.\-]+/g, '_').slice(0, 80);
      const url = await putFile(`docs/${validId(body.dossierId) ? body.dossierId : 'divers'}/${safe}`, Buffer.from(m[2], 'base64'), m[1]);
      return send(res, 200, { ok: true, url });
    }
    if (a === 'upload-part' && req.method === 'POST') { // gros fichier : morceaux de 4 × 700 Ko
      if (!can(me, 'upload')) return deny();
      const i = Math.max(0, parseInt(body.i, 10) || 0), b64 = String(body.part || '');
      if (!/^[A-Za-z0-9+/=]*$/.test(b64) || b64.length > PART_SUB * Math.ceil(700 * 1024 / 3) * 4) return send(res, 400, { error: 'fichier' });
      if (i > 60) return send(res, 400, { error: 'Fichier trop lourd (40 Mo max)' });
      const fid = i === 0 ? crypto.randomBytes(18).toString('base64url') : String(body.fid || '');
      if (!/^[\w-]{20,40}$/.test(fid)) return send(res, 400, { error: 'fichier' });
      const safe = String(body.name || 'document').normalize('NFD').replace(/[^\w.\-]+/g, '_').slice(0, 80);
      await putFilePart(fid, i, b64, body.last ? { name: safe, type: String(body.type || 'application/octet-stream').slice(0, 100), size: +body.size || 0, path: `docs/${validId(body.dossierId) ? body.dossierId : 'divers'}/${safe}`, by: me.id } : null);
      return send(res, 200, { ok: true, fid, url: body.last ? `/api/data?action=file&id=${fid}&n=${encodeURIComponent(safe)}` : '' });
    }
    if (a === 'unlink' && req.method === 'POST') {
      if (!can(me, 'upload')) return deny();
      const id = (/[?&]id=([\w-]{20,40})/.exec(String(body.url || '')) || [])[1]; if (id) await delFile(id);
      return send(res, 200, { ok: true });
    }
    return send(res, 400, { error: 'Action inconnue' });
  } catch (e) {
    return send(res, 500, { error: errMsg(e) });
  }
}
