/* Ouverture systématique dans un nouvel onglet : liens externes, photos, pièces jointes et documents générés */
(function () {
  const nativeOpen = window.open.bind(window);
  function openTab(url) {
    let w = null;
    try { w = nativeOpen(url, '_blank'); if (w) { try { w.opener = null; } catch (e) { } } } catch (e) { w = null; }
    if (!w) {
      const a = document.createElement('a');
      a.href = url; a.target = '_blank'; a.dataset.nt = '1'; a.rel = 'noopener noreferrer';
      a.style.display = 'none'; document.body.appendChild(a); a.click(); a.remove();
    }
  }
  // Documents générés (ordre de mission, attestation, pré-dimensionnement, synthèses) : page HTML ouverte dans un nouvel onglet
  window.open = function (url, target, features) {
    if (!url && (!target || target === '_blank')) {
      let buf = '';
      return {
        document: {
          write: s => { buf += s; },
          close: () => { if (typeof window.__docTransform === 'function') { try { buf = window.__docTransform(buf); } catch (e) { } } const u = URL.createObjectURL(new Blob([buf], { type: 'text/html;charset=utf-8' })); openTab(u); setTimeout(() => URL.revokeObjectURL(u), 120000); }
        },
        close: () => {}, focus: () => {}
      };
    }
    if (target === '_blank') { openTab(url); return null; }
    return nativeOpen(url, target, features);
  };
  // Tout lien externe ou fichier s'ouvre dans un nouvel onglet, jamais dans la page de l'outil
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.dataset.nt) return;
    const href = a.getAttribute('href') || '';
    if (href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('javascript:')) return;
    if (a.hasAttribute('download')) return;
    e.preventDefault();
    openTab(a.href);
  }, true);
})();
