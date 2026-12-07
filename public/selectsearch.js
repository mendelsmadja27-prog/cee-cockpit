/* Listes déroulantes avec recherche : toute liste de 6 choix ou plus s'ouvre sur un champ de recherche.
   On tape les premières lettres (ou un mot du libellé, accents ignorés), flèches pour se déplacer, Entrée pour choisir, Échap pour fermer.
   La liste d'origine reste en place : la valeur choisie lui est appliquée avec ses événements habituels. */
(function () {
  const MIN = 6;
  const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const css = document.createElement('style');
  css.textContent = `
  .ssPop{position:fixed;z-index:9999;background:var(--color-surface,#fff);border:1px solid var(--color-rule,#cdd6df);border-radius:10px;box-shadow:0 12px 32px rgba(15,42,67,.18);display:flex;flex-direction:column;overflow:hidden;font-size:14px}
  .ssPop input{margin:8px;padding:8px 10px;border:1px solid var(--color-rule,#cdd6df);border-radius:8px;font:inherit;outline:none}
  .ssPop input:focus-visible{border-color:var(--color-brand,#1f6fb5);box-shadow:0 0 0 3px rgba(31,111,181,.18)}
  .ssPop ul{list-style:none;margin:0;padding:0 0 6px;overflow-y:auto;overscroll-behavior:contain}
  .ssPop li{padding:7px 12px;cursor:pointer;line-height:1.3}
  .ssPop li.g{font-size:12px;color:var(--color-muted,#6b7c8d);padding:8px 12px 3px;cursor:default}
  .ssPop li.on{background:var(--color-brand-soft,#e6f0fa)}
  .ssPop li.sel{font-weight:650}
  .ssPop li.dis{opacity:.45;cursor:default}
  .ssPop .vide{padding:8px 12px;color:var(--color-muted,#6b7c8d)}
  .ssPop b{font-weight:700;text-decoration:underline;text-underline-offset:2px}
  @media (prefers-reduced-motion:no-preference){.ssPop{animation:ssIn .12s ease-out}@keyframes ssIn{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}}`;
  document.head.appendChild(css);

  let pop = null, cur = null;
  const close = (focus) => { if (pop) { pop.remove(); pop = null; } if (cur && focus) cur.focus(); cur = null; document.removeEventListener('mousedown', outside, true); window.removeEventListener('resize', closeNow); };
  const closeNow = () => close(false);
  const outside = e => { if (pop && !pop.contains(e.target) && e.target !== cur) close(false); };
  const eligible = s => s && s.tagName === 'SELECT' && !s.multiple && !s.disabled && s.options.length >= MIN && !s.dataset.native;

  function open(sel, initial) {
    close(false); cur = sel;
    const items = [];
    [...sel.children].forEach(ch => {
      if (ch.tagName === 'OPTGROUP') { items.push({ g: ch.label }); [...ch.children].forEach(o => items.push({ o, g2: ch.label })); }
      else if (ch.tagName === 'OPTION') items.push({ o: ch });
    });
    pop = document.createElement('div'); pop.className = 'ssPop'; pop.setAttribute('role', 'dialog');
    pop.innerHTML = `<input type="search" placeholder="Rechercher…" aria-label="Rechercher dans la liste" autocomplete="off"><ul role="listbox"></ul>`;
    document.body.appendChild(pop);
    const r = sel.getBoundingClientRect(), w = Math.max(r.width, 260), below = innerHeight - r.bottom, up = below < 280 && r.top > below;
    const maxH = Math.min(380, (up ? r.top : below) - 12);
    Object.assign(pop.style, { left: Math.min(r.left, innerWidth - w - 8) + 'px', width: w + 'px', maxHeight: maxH + 'px', [up ? 'bottom' : 'top']: (up ? innerHeight - r.top + 4 : r.bottom + 4) + 'px' });
    const inp = pop.querySelector('input'), ul = pop.querySelector('ul');
    let vis = [], act = -1;
    const hl = (txt, q) => { const t = String(txt); if (!q) return esc(t); const i = norm(t).indexOf(q); return i < 0 ? esc(t) : esc(t.slice(0, i)) + '<b>' + esc(t.slice(i, i + q.length)) + '</b>' + esc(t.slice(i + q.length)); };
    const draw = () => {
      const q = norm(inp.value);
      const words = q.split(/\s+/).filter(Boolean);
      const match = it => !words.length || words.every(w => norm(it.o.textContent + ' ' + (it.g2 || '')).includes(w));
      let opts = items.filter(it => it.o && match(it));
      if (q) opts.sort((a, b) => (norm(b.o.textContent).startsWith(q) ? 1 : 0) - (norm(a.o.textContent).startsWith(q) ? 1 : 0));
      vis = opts.filter(it => !it.o.disabled);
      let html = '', lastG = null;
      opts.forEach(it => {
        if (!q && it.g2 && it.g2 !== lastG) { html += `<li class="g">${esc(it.g2)}</li>`; lastG = it.g2; }
        const i = vis.indexOf(it), lab = it.o.textContent.trim() || '–';
        html += `<li role="option" data-i="${i}" class="${it.o.disabled ? 'dis' : ''} ${it.o.value === sel.value ? 'sel' : ''}" aria-selected="${it.o.value === sel.value}">${hl(lab, words[0] || '')}</li>`;
      });
      ul.innerHTML = html || '<li class="vide">Aucun résultat</li>';
      act = q ? (vis.length ? 0 : -1) : vis.findIndex(it => it.o.value === sel.value);
      mark();
    };
    const mark = () => { ul.querySelectorAll('li[data-i]').forEach(li => li.classList.toggle('on', +li.dataset.i === act)); const on = ul.querySelector('li.on'); if (on) on.scrollIntoView({ block: 'nearest' }); };
    const choose = i => {
      const it = vis[i]; if (!it) return;
      if (sel.value !== it.o.value) { sel.value = it.o.value; sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true })); }
      close(true);
    };
    inp.addEventListener('input', draw);
    inp.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); act = Math.min(vis.length - 1, act + 1); mark(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); act = Math.max(0, act - 1); mark(); }
      else if (e.key === 'Enter') { e.preventDefault(); choose(act); }
      else if (e.key === 'Escape') { e.preventDefault(); close(true); }
      else if (e.key === 'Tab') close(false);
    });
    ul.addEventListener('mousedown', e => { const li = e.target.closest('li[data-i]'); if (li && !li.classList.contains('dis')) { e.preventDefault(); choose(+li.dataset.i); } });
    ul.addEventListener('mousemove', e => { const li = e.target.closest('li[data-i]'); if (li && +li.dataset.i !== act) { act = +li.dataset.i; mark(); } });
    if (initial) inp.value = initial;
    draw(); inp.focus();
    setTimeout(() => document.addEventListener('mousedown', outside, true));
    window.addEventListener('resize', closeNow);
  }

  document.addEventListener('mousedown', e => {
    const s = e.target.closest && e.target.closest('select');
    if (!eligible(s) || e.button !== 0) return;
    e.preventDefault(); s.focus(); if (cur === s && pop) close(false); else open(s);
  }, true);
  document.addEventListener('keydown', e => {
    const s = e.target;
    if (!eligible(s) || pop) return;
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && e.key !== ' ') { e.preventDefault(); open(s, e.key); }
    else if ((e.key === 'Enter' || e.key === ' ' || (e.altKey && e.key === 'ArrowDown'))) { e.preventDefault(); open(s); }
  }, true);
  window.addEventListener('scroll', e => { if (pop && !pop.contains(e.target)) close(false); }, true);
  window.addEventListener('hashchange', () => close(false));
})();
