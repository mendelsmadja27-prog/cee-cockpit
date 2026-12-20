/* Rapports de visite technique et notes de dimensionnement du dossier, consultables depuis
   l'onglet Visite technique et l'onglet Documents : formulaire du technicien (lien), rapport
   d'une entreprise tiers importé, pièces jointes « Rapport de VT » et « NDD ». */
(function () {
  const KINDS = [['vt', 'Rapport de visite technique'], ['ndd', 'Note de dimensionnement']];
  const lst = k => { const x = D.docs = D.docs || {}; const o = x[k] = x[k] || {}; o.fichiers = o.fichiers || (o.url ? [{ nom: o.nom || 'document', url: o.url, at: o.at || '' }] : []); return o; };

  function items() {
    const out = [], vt = D.vt || {}, ext = vt.externe;
    if (vt.id) out.push({ k: 'vt', titre: 'Visite du technicien Inertium', detail: [vt.assignee, vt.status === 'soumise' ? 'envoyée par le technicien' : vt.status || (vt.importedAt ? '' : 'en attente du technicien'), vt.date ? 'du ' + frDate(vt.date) : ''].filter(Boolean).join(', '), liens: [{ nom: 'Ouvrir le formulaire rempli', url: vtLink() }] });
    if (ext) out.push({ k: 'vt', ext: 1, titre: 'Rapport d\'une entreprise tiers' + (ext.societe ? ' : ' + ext.societe : ''), detail: 'importé le ' + new Date(ext.importedAt).toLocaleDateString('fr-FR'), liens: ext.fichiers.map(f => ({ nom: f.nom, url: f.url })) });
    KINDS.forEach(([k, l]) => { const o = (D.docs || {})[k]; const f = o ? (o.fichiers || (o.url ? [{ nom: o.nom || 'document', url: o.url }] : [])) : [];
      const extUrls = new Set(ext ? ext.fichiers.map(x => x.url).filter(Boolean) : []);
      const own = f.filter(x => !extUrls.has(x.url));
      if (own.length) out.push({ k, titre: l + (k === 'vt' ? ' joint' : ''), detail: own.length > 1 ? own.length + ' fichiers' : '', liens: own.map(x => ({ nom: x.nom, url: x.url, at: x.at })), del: k }); });
    return out;
  }

  function card(where) {
    const it = items(), vtL = it.filter(x => x.k === 'vt'), nd = it.filter(x => x.k === 'ndd');
    const row = x => `<li class="rp-i"><div><b>${esc(x.titre)}</b>${x.detail ? `<div class="small muted">${esc(x.detail)}</div>` : ''}</div>
      <div class="rp-l">${x.liens.map((l, i) => l.url ? `<a class="btn s" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(x.liens.length > 1 || l.nom ? l.nom : 'Ouvrir')}</a>` : `<span class="small muted rp-n" title="${esc(l.nom)}">${esc(l.nom)} : fichier non enregistré</span><label class="btn s">Joindre le fichier<input type="file" class="hide" data-rpext="${i}" accept=".pdf,.doc,.docx,image/*"></label>`).join('')}
      ${x.del ? x.liens.map((l, i) => l.url ? `<button class="btn s d" type="button" data-rpx="${x.del}.${i}" aria-label="Supprimer ${esc(l.nom)}">Supprimer</button>` : '').join('') : ''}
      ${x.ext ? '<button class="btn s d" type="button" data-rpxe aria-label="Supprimer le rapport de l\'entreprise tiers">Supprimer</button>' : ''}</div></li>`;
    const bloc = (t, L, k, vide) => `<div class="rp-b dz-host" title="Vous pouvez aussi glisser-déposer les fichiers ici"><div class="row"><h3 style="flex:1">${t}</h3><label class="btn s">Joindre ${k === 'vt' ? 'un rapport' : 'une note'}<input type="file" class="hide" data-rpu="${k}" accept=".pdf,.doc,.docx,image/*" multiple></label></div>
      ${L.length ? `<ul class="rp">${L.map(row).join('')}</ul>` : `<p class="small muted" style="margin:0">${vide}</p>`}
      <p class="small muted rp-dz">ou glissez-déposez ${k === 'vt' ? 'le rapport' : 'la note'} dans ce cadre, il s'enregistre tout seul</p></div>`;
    return `<div class="card" id="rpCard"><h2>Rapports et notes de dimensionnement</h2>
      ${bloc('Visite technique', vtL, 'vt', 'Aucun rapport pour l\'instant : envoyez le lien au technicien ou importez le rapport d\'une entreprise.')}
      ${bloc('Note de dimensionnement', nd, 'ndd', 'Aucune note jointe. Joignez la note du bureau d\'études quand vous la recevez.')}
      ${where === 'docs' ? '' : '<p class="small muted" style="margin:var(--space-2) 0 0">Ces documents se retrouvent aussi dans l\'onglet Documents.</p>'}</div>`;
  }

  async function upload(k, files) {
    const o = lst(k); let ok = 0;
    for (const file of files) {
      toast('Envoi de ' + file.name + '…');
      try { const url = await upFile(file, (k === 'ndd' ? 'NDD-' : 'VT-') + file.name, D.id); o.fichiers.push({ nom: file.name, url, at: new Date().toISOString() }); ok++; }
      catch (e) { toast(file.name + ' : ' + e.message); }
    }
    if (ok) { o.url = o.fichiers[0].url; o.nom = o.fichiers[0].nom; o.statut = 'reçu'; if (k === 'ndd' && typeof setStep === 'function' && !(D.suivi.steps || {}).ndd) setStep('ndd', today()); dirtyD(); toast(ok > 1 ? ok + ' fichiers joints' : 'Fichier joint'); rerender(); }
  }

  async function attachExt(i, file) {
    const ext = D.vt && D.vt.externe, f = ext && ext.fichiers[+i]; if (!f) return;
    toast('Envoi de ' + file.name + '…');
    try { f.url = await upFile(file, 'VT-externe-' + file.name, D.id); syncExt(); dirtyD(); toast('Rapport enregistré'); rerender(); }
    catch (e) { toast(e.message); }
  }
  document.addEventListener('change', e => { const el = e.target.closest && e.target.closest('[data-rpext]'); if (!el || !el.files[0]) return; const f = el.files[0]; el.value = ''; attachExt(el.dataset.rpext, f); });
  const unlink = url => { if (url && url.includes('action=file')) api('unlink', { body: { url } }).catch(() => { }); };
  function delExt() {
    const ext = D.vt && D.vt.externe; if (!ext) return;
    if (!confirm(`Supprimer le rapport${ext.societe ? ' de ' + ext.societe : ''} ? Le fichier sera effacé. Les informations déjà reprises dans le dossier (client, cellules, appareils) restent en place.`)) return;
    const urls = new Set(ext.fichiers.map(f => f.url).filter(Boolean)); urls.forEach(unlink);
    const o = lst('vt'); o.fichiers = o.fichiers.filter(x => !urls.has(x.url)); o.url = (o.fichiers[0] || {}).url || ''; o.nom = (o.fichiers[0] || {}).nom || ''; if (!o.fichiers.length) o.statut = '';
    delete D.vt.externe; dirtyD(); toast('Rapport supprimé'); rerender();
  }
  function bind() {
    $$('[data-rpxe]').forEach(b => b.onclick = delExt);
    $$('[data-rpu]').forEach(el => el.onchange = () => { const f = [...el.files]; el.value = ''; if (f.length) upload(el.dataset.rpu, f); });
    $$('[data-rpx]').forEach(b => b.onclick = () => {
      const [k, i] = b.dataset.rpx.split('.'), o = lst(k), ext = (D.vt || {}).externe, extUrls = new Set(ext ? ext.fichiers.map(x => x.url) : []);
      const own = o.fichiers.filter(x => !extUrls.has(x.url)), f = own[+i]; if (!f || !confirm(`Supprimer « ${f.nom} » du dossier ? Le fichier sera effacé.`)) return;
      unlink(f.url); o.fichiers = o.fichiers.filter(x => x !== f); o.url = (o.fichiers[0] || {}).url || ''; o.nom = (o.fichiers[0] || {}).nom || ''; if (!o.fichiers.length) o.statut = ''; dirtyD(); rerender();
    });
  }

  // le rapport importé d'une entreprise tiers devient aussi la pièce « Rapport de visite technique »
  function syncExt() {
    const ext = D && D.vt && D.vt.externe; if (!ext) return;
    const o = lst('vt'); let ch = false;
    ext.fichiers.forEach(f => { if (f.url && !o.fichiers.some(x => x.url === f.url)) { o.fichiers.push({ nom: f.nom, url: f.url, at: ext.importedAt }); ch = true; } });
    if (ch) { o.url = o.fichiers[0].url; o.nom = o.fichiers[0].nom; o.statut = 'reçu'; dirtyD(); }
  }

  const _tv = tabVT;
  tabVT = async function () {
    if (D) syncExt();
    await _tv.apply(this, arguments);
    const tab = $('#tab'); if (!tab || $('#rpCard')) return;
    const first = tab.querySelector('.card'); if (first) first.insertAdjacentHTML('afterend', card('vt')); else tab.insertAdjacentHTML('afterbegin', card('vt'));
    bind();
  };
  if (typeof tabDocs === 'function') {
    const _td = tabDocs;
    tabDocs = function () {
      if (D) syncExt();
      const r = _td.apply(this, arguments);
      const tab = $('#tab'); if (tab && !$('#rpCard')) { tab.insertAdjacentHTML('afterbegin', card('docs')); bind(); }
      return r;
    };
  }

  document.head.insertAdjacentHTML('beforeend', `<style>
#rpCard .rp-b+.rp-b{margin-top:var(--space-4);padding-top:var(--space-3);border-top:1px solid var(--color-rule-2)}
#rpCard h3{margin:0;font-size:15px}
#rpCard .rp-dz{margin:var(--space-2) 0 0}
#rpCard .rp-b.dz-over{outline:2px dashed var(--color-brand);outline-offset:6px;border-radius:8px}
.rp{list-style:none;margin:var(--space-2) 0 0;padding:0;display:grid;gap:var(--space-2)}
.rp-i{display:flex;gap:var(--space-3);justify-content:space-between;align-items:flex-start;flex-wrap:wrap;padding:var(--space-2) 0;border-top:1px solid var(--color-rule-2)}
.rp-i:first-child{border-top:0}
.rp-l{display:flex;gap:var(--space-2);flex-wrap:wrap;align-items:center}
.rp-n{max-width:36ch;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rp-l a.btn{max-width:28ch;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
</style>`);
})();
