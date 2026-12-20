/* Devis : la liste « Ajouter un article » propose le catalogue de l'opération du dossier (matériel et prestations),
   les articles de déstratification seulement pour BAT-TH-142 / IND-BA-110. */
if (typeof tabDevis === 'function') {
  const _tdArt = tabDevis;
  tabDevis = async function () {
    await _tdArt.apply(this, arguments);
    const sel = $('#dvArt'); if (!sel || !D || !D.devis || (typeof isDestrat === 'function' && isDestrat(D.fiche))) return;
    const P = D.fiche && typeof produitsOp === 'function' ? produitsOp(D.fiche).map(x => x.p) : [];
    const X = D.fiche && typeof prestationsOp === 'function' ? prestationsOp(D.fiche) : [];
    const all = allProduits();
    const o = (v, l) => `<option value="${esc(v)}">${esc(l)}</option>`;
    sel.innerHTML = o('', 'Ajouter un article du catalogue…') + o('libre', 'Ligne libre')
      + (P.length ? `<optgroup label="Matériel ${esc(D.fiche)}">${P.map(p => o('p:' + p.ref, [p.mq, p.ref].filter(Boolean).join(' ') + (p.venteHT ? ', ' + euro(pf(p.venteHT)) + ' HT' : ''))).join('')}</optgroup>` : '')
      + (X.length ? `<optgroup label="Prestations ${esc(D.fiche)}">${X.map(x => o('x:' + x.k, x.t)).join('')}</optgroup>` : '')
      + '<optgroup label="Tout le catalogue" data-lazy="1"><option disabled>Chargement…</option></optgroup>';
    // le catalogue complet (des milliers de lignes) n'est construit qu'à l'ouverture de la liste
    const fill = () => { const g = sel.querySelector('optgroup[data-lazy]'); if (!g) return; g.removeAttribute('data-lazy'); g.innerHTML = all.filter(p => !P.includes(p)).slice(0, 3000).map(p => o('p:' + p.ref, [p.mq, p.ref].filter(Boolean).join(' '))).join('') + allPrestations().filter(x => !X.includes(x)).map(x => o('x:' + x.k, 'Prestation : ' + x.t)).join(''); };
    sel.addEventListener('pointerdown', fill, { once: true }); sel.addEventListener('focus', fill, { once: true }); sel.addEventListener('keydown', fill, { once: true });
    sel.onchange = () => {
      const v = sel.value; if (!v) return;
      const L = D.devis.lines, i = L.findIndex(l => l.kind === 'cee'), at = i >= 0 ? i : L.length;
      if (v === 'libre') L.splice(at, 0, { id: rid(8), kind: 'article', titre: 'Nouvelle ligne', designation: '', qte: 1, unite: 'U', puHT: '', achatHT: '', tva: tvaDefaut() });
      else if (v.startsWith('p:')) { const p = prodByRef(v.slice(2)); if (p) ajouterAuDevis(p, 1, false); }
      else { const x = allPrestations().find(y => y.k === v.slice(2)); if (x) L.splice(at, 0, lignePrestation(x, 1)); }
      dirtyD(); tabDevis();
    };
  };
}

/* Devis : type d'opérations CEE du site et fiche, choisis ici quel que soit le type de client */
if (typeof tabDevis === 'function' && typeof TYPES_OP !== 'undefined') {
  const _tdOp = tabDevis;
  tabDevis = async function () {
    await _tdOp.apply(this, arguments);
    const sel = $('#mdOpSect'); if (!sel || !D || sel.dataset.op) return;
    const t = typeOpOf(D) || (isDestrat(D.fiche) ? (D.fiche === 'IND-BA-110' ? 'industriel' : 'tertiaire') : '');
    sel.dataset.op = '1';
    sel.innerHTML = '<option value="">– choisir –</option>' + TYPES_OP.map(([k, l]) => `<option value="${k}" ${k === t ? 'selected' : ''}>${esc(l)}</option>`).join('');
    const lab = sel.closest('label'); if (lab && lab.firstChild && lab.firstChild.nodeType === 3) lab.firstChild.textContent = 'Type d\'opérations CEE du site';
    if (t !== 'libre' && t !== 'solaire' && lab) lab.insertAdjacentHTML('afterend', `<label class="f">Fiche CEE<select id="mdOpFiche">${opFicheOptions(t, D.fiche || '', D.ficheDetail || '')}</select></label>`);
    const majCee = () => { const L = (D.devis || {}).lines; if (!L) return; const i = L.findIndex(l => l.kind === 'cee'); if (!D.fiche || D.secteur === 'libre') { if (i >= 0) L.splice(i, 1); return; } if (typeof mdCeeLine === 'function') { if (i >= 0) L[i] = Object.assign(mdCeeLine(D), { id: L[i].id }); else L.push(mdCeeLine(D)); } };
    sel.onchange = () => {
      const v = sel.value, row = TYPES_OP.find(x => x[0] === v);
      D.typeOp = v; if (row && row[2]) D.secteur = row[2];
      if (D.secteur === 'libre') D.delegataire = '';
      if (D.fiche && !fichesOfType(v).some(x => x[0] === D.fiche)) D.fiche = '';
      majCee(); dirtyD(); tabDevis();
    };
    const fi = $('#mdOpFiche'); if (fi) fi.onchange = () => { opSplitFiche(fi.value); majCee(); dirtyD(); tabDevis(); };
  };
}
