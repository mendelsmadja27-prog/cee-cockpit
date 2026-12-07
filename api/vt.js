import { saveJSON, loadJSON, putFile, send, validId } from './_lib.js';
import { put, list, del } from '@vercel/blob';

export const config = { api: { bodyParser: { sizeLimit: '4.5mb' } } };

// Accès technicien / prestataire par lien à jeton (sans compte)
export default async function handler(req, res) {
  const t = req.query.t;
  if (!validId(t)) return send(res, 400, { error: 'Lien invalide' });
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  try {
    const vt = await loadJSON('vt/' + t);
    if (!vt) return send(res, 404, { error: 'Visite introuvable ou lien expiré' });

    if (req.method === 'GET') {
      const s = await loadJSON('settings');
      const ent = (s && s.entreprise) || {};
      return send(res, 200, { id: vt.id, mode: vt.mode, assignee: vt.assignee, datePrevue: vt.datePrevue, prefill: vt.prefill, answers: vt.answers || {}, status: vt.status, submittedAt: vt.submittedAt, entreprise: { nom: ent.nom || '', tel: ent.tel || '', email: ent.email || '' } });
    }
    if (req.method === 'POST' && req.query.action === 'photo') {
      const m = /^data:(image\/(?:jpeg|png|webp)|application\/pdf);base64,(.+)$/.exec(body.dataUrl || '');
      if (!m) return send(res, 400, { error: 'image' });
      const ext = m[1] === 'application/pdf' ? 'pdf' : m[1].split('/')[1].replace('jpeg', 'jpg');
      const url = await putFile(`photos/${t}/${(body.kind || 'photo').replace(/[^\w-]/g, '')}.${ext}`, Buffer.from(m[2], 'base64'), m[1]);
      return send(res, 200, { ok: true, url });
    }
    // gros PDF : envoyé en morceaux de 2 Mo, puis réassemblé
    if (req.method === 'POST' && req.query.action === 'part') {
      const uid = String(body.uid || ''), i = parseInt(body.i, 10);
      if (!/^[A-Za-z0-9]{6,30}$/.test(uid) || !(i >= 0 && i < 60) || typeof body.data !== 'string') return send(res, 400, { error: 'morceau' });
      await put(`tmp/${t}/${uid}/${String(i).padStart(3, '0')}`, Buffer.from(body.data, 'base64'), { access: 'public', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/octet-stream' });
      return send(res, 200, { ok: true });
    }
    if (req.method === 'POST' && req.query.action === 'assemble') {
      const uid = String(body.uid || ''), n = parseInt(body.n, 10);
      if (!/^[A-Za-z0-9]{6,30}$/.test(uid) || !(n > 0 && n <= 60)) return send(res, 400, { error: 'assemblage' });
      const parts = (await list({ prefix: `tmp/${t}/${uid}/`, limit: 100 })).blobs.sort((a, b) => a.pathname < b.pathname ? -1 : 1);
      if (parts.length !== n) return send(res, 400, { error: `morceaux reçus ${parts.length}/${n}` });
      const bufs = await Promise.all(parts.map(async b => Buffer.from(await (await fetch(b.url)).arrayBuffer())));
      const url = await putFile(`photos/${t}/rapport-vt.pdf`, Buffer.concat(bufs), 'application/pdf');
      try { await del(parts.map(b => b.url)); } catch (_) { }
      return send(res, 200, { ok: true, url });
    }
    if (req.method === 'POST') {
      if (vt.status === 'verrouillée') return send(res, 409, { error: 'Cette visite a été verrouillée par le bureau.' });
      vt.answers = body.answers || vt.answers;
      vt.updatedAt = new Date().toISOString();
      if (body.submit) { vt.status = 'soumise'; vt.submittedAt = vt.updatedAt; }
      else if (vt.status === 'envoyée') vt.status = 'en cours';
      await saveJSON('vt/' + t, vt);
      return send(res, 200, { ok: true, status: vt.status, updatedAt: vt.updatedAt });
    }
    return send(res, 405, { error: 'Méthode' });
  } catch (e) {
    return send(res, 500, { error: String(e && e.message || e) });
  }
}
