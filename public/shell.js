/* Lecture d'un jeton de couleur pour les cartes Leaflet, qui ne lisent pas les variables CSS */
window.tok = window.tok || (n => getComputedStyle(document.documentElement).getPropertyValue('--' + n).trim());
/* Coque : intitulés de groupes de la barre latérale et bouton Menu sur tablette et téléphone */
(function () {
  const GROUPS = [['navh-work', 'Travail', ['home', 'prospection', 'agenda']], ['navh-ref', 'Référentiel', ['reglementation', 'catalogue', 'partenaires']], ['navh-adm', 'Administration', ['users', 'corbeille', 'settings']]];
  function setup() {
    const top = document.getElementById('top'); if (!top) return;
    GROUPS.forEach(([cls, label, navs]) => {
      let h = top.querySelector('.' + cls);
      if (!h) { h = document.createElement('span'); h.className = 'navh ' + cls; h.textContent = label; h.setAttribute('aria-hidden', 'true'); top.appendChild(h); }
      h.classList.toggle('hide', !navs.some(n => top.querySelector(`a[data-nav="${n}"]`)));
    });
    if (!document.getElementById('navBtn')) {
      const b = document.createElement('button'); b.type = 'button'; b.id = 'navBtn'; b.className = 'btn s'; b.textContent = 'Menu';
      b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', 'top');
      b.onclick = () => { const o = document.body.classList.toggle('navopen'); b.setAttribute('aria-expanded', String(o)); b.textContent = o ? 'Fermer' : 'Menu'; };
      const brand = top.querySelector(':scope > b'); if (brand) brand.after(b); else top.prepend(b);
    }
  }
  const close = () => { if (document.body.classList.contains('navopen')) { document.body.classList.remove('navopen'); const b = document.getElementById('navBtn'); if (b) { b.setAttribute('aria-expanded', 'false'); b.textContent = 'Menu'; } } };
  window.addEventListener('hashchange', () => { close(); setTimeout(setup, 0); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  const start = () => { setup(); const top = document.getElementById('top'); if (top) new MutationObserver(() => { clearTimeout(start.t); start.t = setTimeout(setup, 50); }).observe(top, { childList: true }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
