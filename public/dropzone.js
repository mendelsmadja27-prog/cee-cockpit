/* ---------- Glisser-déposer partout ----------
   Chaque champ de fichier du CRM (rapport de visite, pièces du dossier, documents partenaires, logo, photos…)
   accepte aussi les fichiers glissés depuis le bureau : on les dépose sur l'encadré qui contient le bouton. */
(function () {
  const toast = m => (typeof window.toast === 'function' ? window.toast(m) : console.log(m));
  const ZONE = 'dzone';
  const okType = (f, acc) => {
    if (!acc) return true;
    return acc.split(',').map(x => x.trim().toLowerCase()).filter(Boolean).some(a => a.startsWith('.') ? f.name.toLowerCase().endsWith(a) : a.endsWith('/*') ? (f.type || '').startsWith(a.slice(0, -1)) : (f.type || '') === a);
  };
  function zoneOf(inp) {
    // le plus petit bloc qui porte l'action : ligne de pièce, label, sinon l'encadré
    const card = inp.closest('.card');
    if (card && card.querySelectorAll('input[type=file]').length === 1) return card;
    return inp.closest('tr, li, .dz-host') || inp.closest('label') || card || inp.parentElement;
  }
  function give(inp, files) {
    const acc = inp.getAttribute('accept') || '';
    let fs = [...files].filter(f => okType(f, acc));
    if (!fs.length) return toast('Ce type de fichier n\'est pas accepté ici' + (acc ? ` (${acc.replace(/,/g, ', ')})` : ''));
    if (!inp.multiple) fs = fs.slice(0, 1);
    const dt = new DataTransfer(); fs.forEach(f => dt.items.add(f));
    inp.files = dt.files;
    inp.dispatchEvent(new Event('change', { bubbles: true }));
    toast(fs.length > 1 ? `${fs.length} fichiers déposés` : `Fichier déposé : ${fs[0].name}`);
  }
  function arm(inp) {
    if (inp.dataset.dz) return; inp.dataset.dz = '1';
    const z = zoneOf(inp); if (!z) return;
    z.classList.add(ZONE);
    // plusieurs champs dans le même encadré : chacun garde sa propre zone (sa ligne)
    if (!z.title) z.title = 'Vous pouvez aussi glisser-déposer les fichiers ici';
    if (!z.querySelector(':scope > .dz-hint') && z.matches('.card')) z.insertAdjacentHTML('beforeend', '<p class="dz-hint small muted">ou glissez-déposez les fichiers dans cet encadré</p>');
    z._dzInputs = (z._dzInputs || []).concat(inp);
  }
  function scan(root) { (root || document).querySelectorAll('input[type=file]').forEach(arm); }
  let depth = 0, over = null;
  const zoneAt = el => { const z = el && el.closest && el.closest('.' + ZONE); return z && (z._dzInputs || []).find(i => i.isConnected) ? z : null; };
  document.addEventListener('dragenter', e => { if (!(e.dataTransfer && [...e.dataTransfer.types].includes('Files'))) return; depth++; document.body.classList.add('dz-on'); });
  document.addEventListener('dragleave', () => { depth = Math.max(0, depth - 1); if (!depth) { document.body.classList.remove('dz-on'); if (over) over.classList.remove('dz-over'); over = null; } });
  document.addEventListener('dragover', e => {
    if (!(e.dataTransfer && [...e.dataTransfer.types].includes('Files'))) return;
    e.preventDefault(); const z = zoneAt(e.target);
    if (z !== over) { if (over) over.classList.remove('dz-over'); over = z; if (z) z.classList.add('dz-over'); }
    e.dataTransfer.dropEffect = z ? 'copy' : 'none';
  });
  document.addEventListener('drop', e => {
    if (!(e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length)) return;
    e.preventDefault(); depth = 0; document.body.classList.remove('dz-on'); if (over) over.classList.remove('dz-over');
    const z = zoneAt(e.target); over = null;
    if (!z) {
      // déposé à côté : s'il n'y a qu'un seul champ de fichier sur la page, on le lui donne
      const all = [...document.querySelectorAll('#app input[type=file]')];
      if (all.length === 1) return give(all[0], e.dataTransfer.files);
      return toast('Déposez le fichier sur l\'encadré ou la ligne qui doit le recevoir');
    }
    const ins = z._dzInputs.filter(i => i.isConnected);
    give(ins.find(i => [...e.dataTransfer.files].some(f => okType(f, i.getAttribute('accept') || ''))) || ins[0], e.dataTransfer.files);
  });
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.matches && n.matches('input[type=file]')) arm(n); else if (n.querySelector) scan(n); } }).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', () => scan());
  scan();
  document.head.insertAdjacentHTML('beforeend', `<style>
    body.dz-on .${ZONE}{outline:2px dashed var(--color-green,var(--green,currentColor));outline-offset:3px;border-radius:8px}
    .${ZONE}.dz-over{outline:3px solid var(--color-green,var(--green,currentColor))!important;background:color-mix(in srgb,var(--color-green,var(--green,currentColor)) 10%,transparent)}
    .dz-hint{margin:8px 0 0}
  </style>`);
})();
