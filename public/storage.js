/* Paramètres > Stockage : où vivent les données du CRM (base Redis ou Vercel Blob) et copie des anciennes données */
(function () {
  const _rs = renderSettings;
  renderSettings = function () {
    const out = _rs.apply(this, arguments);
    Promise.resolve(typeof whoami === 'function' ? whoami() : null).then(() => {
      if (!(typeof ME !== 'undefined' && ME && ME.role === 'admin')) return;
      return api('storage').then(st => {
        const h = $('#app h1'); if (!h || $('#stoCard')) return;
        const redis = st.backend === 'redis';
        h.insertAdjacentHTML('afterend', `<div class="card" id="stoCard"><h2>Stockage des données</h2>
          ${redis ? `<p class="sub">Les dossiers, réglages et utilisateurs sont dans la base Redis (quota gratuit large). Vercel Blob ne sert plus qu'aux fichiers déposés (PDF, photos).</p>
            ${st.migrated ? `<div class="alert ok small">Anciennes données copiées depuis Vercel Blob le ${new Date(st.migrated).toLocaleString('fr-FR')}.</div>` : `<div class="alert warn small">Les dossiers enregistrés avant le passage à Redis sont encore dans Vercel Blob. Copiez-les une fois, dès que Vercel Blob est de nouveau accessible.</div>`}
            <div class="row" style="gap:8px;margin-top:8px"><button class="btn ${st.migrated ? 's' : 'p'}" type="button" id="stoMig">Copier les données depuis Vercel Blob</button><span class="small muted" id="stoStep"></span></div>`
          : `<div class="alert warn small">Les données sont dans Vercel Blob, dont le quota gratuit (2 000 opérations par mois) est vite atteint : chaque ouverture de dossier en consomme. Branchez une base Redis gratuite (Upstash, dans Vercel > Storage) sur le projet, puis revenez ici pour y copier les données.</div>`}
        </div>`);
        const b = $('#stoMig'); if (b) b.onclick = async () => {
          b.disabled = true; $('#stoStep').textContent = 'Copie en cours…';
          try { const r = await api('migrate', { body: {} }); toast(`${r.copies} élément(s) copiés${r.echecs.length ? `, ${r.echecs.length} échec(s)` : ''}`); $('#stoCard').remove(); renderSettings(); }
          catch (e) { toast(e.message); b.disabled = false; $('#stoStep').textContent = ''; }
        };
      });
    }).catch(() => { });
    return out;
  };
})();
