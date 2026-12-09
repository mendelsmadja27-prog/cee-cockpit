/* ---------- Onglet Contrôles : chaque point s'ouvre sur sa raison, la correction et un lien vers le champ ---------- */
const TAB_LAB = { client: 'Client & site', technique: 'Technique & CEE', vt: 'Visite technique', devis: 'Devis', finances: 'Finances', suivi: 'Suivi & pièces', controles: 'Contrôles', documents: 'Documents' };
const CTRL_RULES = [
  [/^Fiche CEE non choisie/, 'Sans fiche, le CRM ne peut calculer ni les kWh cumac ni la prime, et le dossier ne peut pas être déposé.', 'Choisissez la fiche qui correspond au local et aux travaux (BAR résidentiel, BAT tertiaire, IND industrie).', 'technique', 'fiche'],
  [/^Zone climatique non renseignée/, 'Le forfait de kWh cumac de la fiche dépend de la zone climatique (H1, H2 ou H3). Sans zone, le volume CEE vaut 0 et le délégataire refusera le dossier.', 'Recherchez l\'adresse des travaux dans Client & site : la zone se remplit toute seule à partir du département. Sinon, choisissez H1, H2 ou H3 dans le champ Zone climatique.', 'client', 'travaux.zone'],
  [/^NAF /, 'La fiche doit correspondre au secteur du bâtiment : BAR pour le résidentiel, BAT pour le tertiaire, IND pour l\'industrie. Un code NAF qui ne colle pas avec la fiche est souvent relevé au contrôle. Ce n\'est qu\'un avertissement : pour un syndic ou une copropriété, le NAF du gestionnaire peut différer de l\'usage du bâtiment.', 'Vérifiez le code NAF de l\'établissement des travaux (pas forcément celui du siège) ou changez de fiche.', 'client', 'client.naf'],
  [/hauteur .* < 5 m|Hauteur < 5 m/i, 'Les fiches de déstratification exigent une hauteur sous plafond d\'au moins 5 m dans chaque local traité.', 'Corrigez la hauteur relevée si elle est fausse, ou retirez ce local du dossier.', 'technique', ''],
  [/non clos ou non chauffé/, 'Le local doit être clos et chauffé pour être éligible.', 'Corrigez la réponse si le local est bien clos et chauffé, ou retirez-le du dossier.', 'technique', ''],
  [/consigne < 15/, 'Une consigne de chauffage inférieure à 15 °C rend le local non éligible.', 'Vérifiez la température de consigne relevée en visite technique.', 'technique', ''],
  [/puissance de chauffage manquante/, 'Les kWh cumac se calculent à partir de la puissance de chauffage du local (convectif et radiatif). Sans elle, le local compte pour 0.', 'Renseignez la puissance des générateurs du local (plaques ou fiches techniques).', 'technique', ''],
  [/CTA présente/, 'Une centrale de traitement d\'air modifie le brassage : le bureau d\'études doit en tenir compte.', 'Signalez la CTA au bureau d\'études pour qu\'elle figure dans la note de dimensionnement.', 'technique', ''],
  [/Plaques illisibles/, 'Sans plaque lisible, la puissance de chauffage doit être prouvée autrement.', 'Joignez la fiche technique du générateur et l\'attestation de puissance signée, si le délégataire l\'accepte.', 'suivi', 'docs.attestPuiss.statut'],
  [/^Bureau d'études non choisi/, 'La note de dimensionnement doit être signée par un bureau d\'études qualifié pour la fiche.', 'Choisissez le bureau d\'études dans Client & site.', 'client', 'be'],
  [/qualification OPQIBI/, 'Le délégataire exige que le bureau d\'études ait la qualification OPQIBI correspondant à la fiche.', 'Choisissez un autre bureau d\'études, ou mettez à jour ses qualifications dans Paramètres si elles sont incomplètes.', 'client', 'be'],
  [/^(NDD|Devis) – (volume|nombre d'appareils|kWh cumac|puissance chauffage|prime CEE)/, 'La valeur recopiée depuis le document ne correspond pas à celle calculée par le CRM. Le délégataire compare les documents entre eux : un écart bloque le dossier.', 'Faites corriger le document, ou corrigez les données du dossier si c\'est le CRM qui est faux.', 'controles', m => m.startsWith('NDD') ? { 'volume': 'decl.ndd.volume', "nombre d'appareils": 'decl.ndd.n', 'kWh cumac': 'decl.ndd.kwh', 'puissance chauffage': 'decl.ndd.puissance' }[(m.match(/– ([^:(]+?)( \(kW\))? ?:/) || [])[1]] : { 'volume': 'decl.devis.volume', "nombre d'appareils": 'decl.devis.n', 'kWh cumac': 'decl.devis.kwh', 'puissance chauffage': 'decl.devis.puissance', 'prime CEE TTC': 'decl.devis.primeTTC' }[(m.match(/– ([^:(]+?)( \(kW\))? ?:/) || [])[1]]],
  [/^Devis : deux volumes différents/, 'Le devis affiche deux volumes différents : le contrôleur le relève systématiquement.', 'Faites refaire le devis avec un seul volume.', 'controles', 'decl.devis.volume'],
  [/^NDD : modèle/, 'Le modèle indiqué sur la note de dimensionnement n\'est pas celui retenu dans le dossier.', 'Alignez la NDD et le dossier sur le même modèle.', 'controles', 'decl.ndd.modele'],
  [/^NDD non signée par le bureau/, 'La note de dimensionnement n\'est valable que signée et tamponnée par le bureau d\'études.', 'Récupérez la NDD signée, puis cochez « Signée et tamponnée par le BE ».', 'controles', 'decl.ndd.signeeBE'],
  [/^NDD non signée par le bénéficiaire/, 'Le bénéficiaire doit signer la NDD : il valide les hypothèses de calcul.', 'Faites signer la NDD par le bénéficiaire, puis cochez « Signée par le bénéficiaire ».', 'controles', 'decl.ndd.signeeBenef'],
  [/^Devis daté du .*avant la VT/, 'L\'ordre doit être : visite technique, puis note de dimensionnement, puis devis. Un devis antérieur à la VT est rejeté.', 'Faites redater le devis, ou corrigez la date de VT si elle est fausse.', 'controles', 'decl.devis.date'],
  [/^Devis daté du .*avant la NDD/, 'Le devis doit reprendre la note de dimensionnement : il ne peut pas être daté avant elle.', 'Faites redater le devis après la NDD.', 'controles', 'decl.devis.date'],
  [/^NDD datée du .*avant la VT/, 'La NDD se base sur la visite technique : elle ne peut pas être datée avant elle.', 'Vérifiez la date de la NDD ou de la VT.', 'controles', 'decl.ndd.date'],
  [/sous le plancher délégataire/, 'Le délégataire impose une prime minimale reversée au bénéficiaire (un pourcentage de la valorisation).', 'Augmentez la prime affichée sur le devis jusqu\'au plancher.', 'finances', ''],
  [/supérieure à la valorisation/, 'La prime promise au client dépasse ce que le délégataire paie : vous perdriez de l\'argent.', 'Baissez la prime du devis ou vérifiez le prix du délégataire.', 'finances', ''],
  [/inférieur au coût de revient/, 'Un devis vendu sous son coût de revient est injustifiable en contrôle (soupçon de travaux financés à 100 % par les CEE).', 'Relevez le prix du devis ou vérifiez les coûts saisis.', 'finances', ''],
  [/Prime CEE supérieure au montant TTC/, 'La prime ne peut pas dépasser le montant du devis.', 'Baissez la prime ou corrigez le devis.', 'finances', ''],
  [/^Marge négative/, 'Le dossier coûte plus qu\'il ne rapporte.', 'Revoyez le prix, les coûts ou la prime dans Finances.', 'finances', ''],
  [/Bruit fiche fabricant|Bruit au sol non renseigné/, 'BAT-TH-142 exige un niveau sonore au sol inférieur à 45 dB(A).', 'Choisissez un modèle conforme ou joignez la fiche fabricant avec le niveau sonore.', 'technique', ''],
  [/Pose prévue/, 'La hauteur de pose sort de la plage donnée par le fabricant.', 'Faites valider la hauteur par le bureau d\'études dans la NDD.', 'technique', ''],
  [/^Pièce manquante : (.+)/, 'Cette pièce fait partie du dossier envoyé au délégataire. Tant qu\'elle n\'est ni jointe ni déclarée non applicable, le dossier est incomplet.', 'Joignez le fichier dans Suivi & pièces, ou mettez son statut à « non applicable ».', 'suivi', m => { const lab = (m.match(/^Pièce manquante : (.+)/) || [])[1]; const d = (typeof DOCS !== 'undefined' ? DOCS : []).find(x => x[1] === lab); return d ? `docs.${d[0]}.statut` : ''; }]
];
function ctrlRule(t) { const r = CTRL_RULES.find(x => x[0].test(t)); if (!r) return null; return { why: r[1], fix: r[2], tab: r[3], field: typeof r[4] === 'function' ? r[4](t) : r[4] }; }

const _ctrlHtml_help = ctrlHtml;
ctrlHtml = function (c) {
  const L = controls(c), order = { bad: 0, warn: 1, info: 2, ok: 3 }; L.sort((a, b) => order[a.lvl] - order[b.lvl]);
  const nb = L.filter(x => x.lvl === 'bad').length, nw = L.filter(x => x.lvl === 'warn').length;
  const head = `<div class="alert ${nb ? 'bad' : 'ok'}"><b>${nb ? nb + ' point(s) bloquant(s)' : 'Aucun point bloquant'}</b> avant envoi au délégataire.${nw ? ` ${nw} point(s) à vérifier.` : ''} Cliquez sur un point pour voir pourquoi et comment le corriger.</div>`;
  return head + L.map(x => {
    if (x.lvl === 'ok') return `<div class="alert ok">✓ ${esc(x.t)}</div>`;
    const r = ctrlRule(x.t) || { why: x.lvl === 'bad' ? 'Ce point bloque l\'envoi du dossier au délégataire.' : 'Ce point n\'empêche pas l\'envoi mais sera vérifié par le délégataire.', fix: '', tab: '', field: '' };
    const lien = r.tab ? `<button type="button" class="btn s" data-goto="${r.tab}" data-gofield="${esc(r.field || '')}">${r.tab === 'controles' ? 'Aller au champ' : 'Corriger dans ' + TAB_LAB[r.tab]}</button>` : '';
    return `<details class="alert ${x.lvl} ctrlx"><summary>${x.lvl === 'bad' ? '<b>Bloquant</b> : ' : x.lvl === 'warn' ? '<b>À vérifier</b> : ' : ''}${esc(x.t)}</summary><p class="small" style="margin:8px 0 4px"><b>Pourquoi :</b> ${esc(r.why)}</p>${r.fix ? `<p class="small" style="margin:4px 0"><b>Comment corriger :</b> ${esc(r.fix)}</p>` : ''}${lien}</details>`;
  }).join('');
};
(function () {
  const st = document.createElement('style');
  st.textContent = '.ctrlx>summary{cursor:pointer;list-style:none}.ctrlx>summary::-webkit-details-marker{display:none}.ctrlx>summary::before{content:"▸";display:inline-block;width:1em;transition:transform .15s}.ctrlx[open]>summary::before{transform:rotate(90deg)}.ctrlx .btn{margin-top:4px}.flash-field{outline:3px solid var(--color-warn);outline-offset:2px;border-radius:6px}@media (prefers-reduced-motion:reduce){.ctrlx>summary::before{transition:none}}';
  document.head.appendChild(st);
  const focusField = (field, tries = 0) => {
    const el = field && document.querySelector(`[data-b="${CSS.escape(field)}"]`);
    if (!el) { if (field && tries < 20) setTimeout(() => focusField(field, tries + 1), 150); return; }
    const box = el.closest('label') || el; box.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.focus({ preventScroll: true });
    box.classList.add('flash-field'); setTimeout(() => box.classList.remove('flash-field'), 2500);
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-goto]'); if (!b || !D) return;
    const tab = b.dataset.goto, field = b.dataset.gofield, h = `#/d/${D.id}/${tab}`;
    if (location.hash === h) focusField(field); else { location.hash = h; setTimeout(() => focusField(field), 300); }
  });
})();
