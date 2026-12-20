/* Prévient quand une nouvelle version du CRM est en ligne : un onglet resté ouvert garde sinon
   l'ancien code jusqu'au rechargement. Vérifie au retour sur l'onglet et toutes les 5 minutes. */
(function () {
  let ref = null, shown = false;
  const sig = async () => { try { const r = await fetch('/index.html', { cache: 'no-store' }); return r.ok ? (await r.text()).length + ':' + r.headers.get('etag') : null; } catch (e) { return null; } };
  async function check() {
    if (shown || document.hidden) return;
    const s = await sig(); if (!s) return;
    if (ref === null) { ref = s; return; }
    if (s !== ref) show();
  }
  function show() {
    shown = true;
    const b = document.createElement('div'); b.id = 'upd'; b.setAttribute('role', 'status');
    b.innerHTML = '<span>Une nouvelle version du CRM est en ligne.</span><button class="btn p s" type="button">Recharger</button>';
    b.querySelector('button').onclick = async () => { try { if (typeof flush === 'function') await flush(); } catch (e) { } location.reload(); };
    document.body.appendChild(b);
  }
  document.head.insertAdjacentHTML('beforeend', `<style>
#upd{position:fixed;left:50%;bottom:var(--space-4,16px);transform:translateX(-50%);z-index:9999;display:flex;gap:var(--space-3,12px);align-items:center;background:var(--color-ink,#14213d);color:var(--color-paper,#fff);padding:10px 12px 10px 16px;border-radius:10px;box-shadow:0 6px 24px rgba(0,0,0,.25)}
</style>`);
  check(); setInterval(check, 5 * 60 * 1000);
  document.addEventListener('visibilitychange', check);
})();
