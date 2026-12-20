/* Alertes cliquables : un clic sur un message orange ou rouge mène au champ à corriger (dans l'onglet courant ou un autre onglet du dossier). */
(function () {
  const SEL = '#app .alert:not([data-nogo]):not(.ok), #app .pill.b, #app .pill.w';
  const STOP = new Set('renseignez saisissez choisissez indiquez ajoutez completez manque manquant manquante manquantes aucun aucune pour dans avec sans plus moins doit doivent etre cette votre leur sont lors entre apres avant dossier une des les par sur que qui pas est'.split(' '));
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const words = s => norm(s).split(/[^a-z0-9]+/).filter(w => w.length >= 3 && !STOP.has(w));
  function bestTarget(msg) {
    const toks = [...new Set(words(msg))]; if (!toks.length) return null;
    let best = null, bs = 0;
    $$('#app label, #app th, #app dt, #app h2, #app h3, #app summary').forEach(el => {
      if (el.closest('.alert')) return;
      const t = norm(el.textContent).slice(0, 160), s = toks.filter(w => t.includes(w)).length;
      const field = el.matches('label') ? el.querySelector('input,select,textarea') : (el.closest('tr,div,details') || el).querySelector('input,select,textarea');
      const sc = s + (field ? 0.5 : 0);
      if (s && sc > bs) { bs = sc; best = { el, field }; }
    });
    return best && bs >= Math.max(1, toks.length * 0.4) ? best : null;
  }
  function show(t) {
    const box = t.field ? (t.field.closest('label') || t.field) : t.el;
    if (t.el.matches('summary') && t.el.parentElement && !t.el.parentElement.open) t.el.parentElement.open = true;
    box.scrollIntoView({ block: 'center', behavior: 'smooth' });
    if (t.field) t.field.focus({ preventScroll: true });
    box.classList.add('flash-field'); setTimeout(() => box.classList.remove('flash-field'), 2500);
  }
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function go(msg, strong) {
    const rule = typeof ctrlRule === 'function' ? ctrlRule(msg) : null;
    if (rule && rule.tab && D) {
      const h = `#/d/${D.id}/${rule.tab}`; if (location.hash !== h) { location.hash = h; await wait(700); }
      const el = rule.field && document.querySelector(`[data-b="${CSS.escape(rule.field)}"]`);
      if (el) return show({ el, field: el });
    }
    let t = bestTarget(msg); if (t) return show(t);
    if (!D || !strong) return toast('Rien à modifier pour ce message sur cette page');
    const cur = location.hash.split('/')[3] || 'client';
    for (const tab of ['client', 'fiche', 'technique', 'devis', 'finances', 'suivi', 'vt'].filter(x => x !== cur)) {
      location.hash = `#/d/${D.id}/${tab}`; await wait(tab === 'devis' ? 1500 : 700);
      t = bestTarget(msg); if (t) return show(t);
    }
    location.hash = `#/d/${D.id}/${cur}`; toast('Champ introuvable : voir l\'onglet Contrôles');
  }
  document.addEventListener('click', e => {
    const a = e.target.closest(SEL); if (!a || e.target.closest('a,button,input,select,textarea,label,[data-goto]') && !e.target.closest(SEL).matches('.pill')) return;
    if (a.closest('a,button')) return;
    go(a.getAttribute('title') && !/^Cliquer/.test(a.title) ? a.title + ' ' + a.textContent : (a.closest('tr,li') && a.matches('.pill') ? a.closest('tr,li').textContent : a.textContent).trim(), a.matches('.warn,.bad,.w,.b'));
  });
  document.head.insertAdjacentHTML('beforeend', '<style>#app .alert,#app .pill.b,#app .pill.w{cursor:pointer}#app .alert:hover,#app .pill.b:hover,#app .pill.w:hover{filter:brightness(.97);text-decoration:underline;text-decoration-thickness:1px}.flash-field{outline:3px solid var(--color-warn-mark);outline-offset:3px;border-radius:6px}</style>');
  new MutationObserver(() => $$('#app .alert:not([title]), #app .pill.b:not([title]), #app .pill.w:not([title])').forEach(a => a.title = 'Cliquer pour aller à l\'endroit concerné')).observe(document.getElementById('app'), { childList: true, subtree: true });
})();
