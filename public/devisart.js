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
      + `<optgroup label="Tout le catalogue">${all.filter(p => !P.includes(p)).slice(0, 3000).map(p => o('p:' + p.ref, [p.mq, p.ref].filter(Boolean).join(' '))).join('')}${allPrestations().filter(x => !X.includes(x)).map(x => o('x:' + x.k, 'Prestation : ' + x.t)).join('')}</optgroup>`;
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
