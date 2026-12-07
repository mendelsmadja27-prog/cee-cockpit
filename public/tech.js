/* ---------- Onglet Technique & CEE pour les opérations autres que la déstratification ----------
   Les cellules, le dimensionnement et la NDD ne concernent que BAT-TH-142 et IND-BA-110 :
   pour les autres fiches, l'onglet résume l'opération et renvoie vers le calcul du devis. */
const _tabTech_autres = tabTech;
tabTech = function () {
  if (!D || !D.fiche || isDestrat(D.fiche)) return _tabTech_autres.apply(this, arguments);
  const t = D.travaux || {}, F = comp().fin, P = D.pac || {}, pac = PAC_FICHES.includes(D.fiche);
  const v = pac && (P.variantes || []).find(x => x.id === P.active), r = v ? varCalc(D, v) : null;
  const cat = D.secteur === 'maison' ? categorieMenage(menageRetenu(D), cpOf(D)) : '';
  const ligne = (k, val) => `<tr><td>${k}</td><td class="r">${val}</td></tr>`;
  $('#tab').innerHTML = `<div class="two"><div class="card"><h2>${esc(D.fiche)} : ${esc(FICHE_TITRE[D.fiche] || '')}</h2>
    <p class="sub">Pour cette fiche, l'opération se paramètre et se calcule dans l'onglet Devis.</p>
    <table class="tbl"><tbody>
      ${ligne('Type de devis', esc(SECT_LAB[D.secteur] || '–'))}
      ${D.batiment ? ligne('Bâtiment', esc(D.batiment)) : ''}
      ${ligne('Zone climatique', esc(t.zone || 'à renseigner'))}
      ${ligne('Température extérieure de base', t.tbase !== undefined && t.tbase !== '' ? esc(t.tbase) + ' °C' : 'à renseigner (adresse des travaux)')}
      ${cat ? ligne('Ménage retenu', esc(CAT_LAB[cat])) : ''}
      ${v ? ligne('Variante retenue', esc(v.nom)) + ligne('Puissance PAC, chaufferie', `${fnum(r.pPac, 1)} kW sur ${fnum(r.pCh, 1)} kW, R ${fnum(r.R, r.R < 1 ? 3 : 0)}`) : ''}
      ${ligne('<b>kWh cumac</b>', `<b>${fnum(n(D.kwhManuel))}</b>`)}
      ${ligne('Délégataire', esc(D.delegataire || 'à choisir sur le devis'))}
      ${ligne('<b>Prime CEE TTC</b>', `<b>${euro(F.primeTTC)}</b>`)}
    </tbody></table>
    <div class="row" style="margin-top:12px"><a class="btn s p" href="#/d/${D.id}/devis">Ouvrir le calcul dans Devis</a>${!t.zone || t.tbase === undefined || t.tbase === '' ? `<a class="btn s" href="#/d/${D.id}/client">Renseigner l'adresse des travaux</a>` : ''}</div></div>
    <div class="card"><h2>À préparer pour le dossier</h2><p class="small">${pac ? 'Fiches techniques des PAC (ETAS, Prated, puissances), note de dimensionnement de la chaufferie, liste des chaudières existantes et conservées, attestation sur l\'honneur signée.' : 'Fiche technique du matériel, justificatifs demandés par la fiche, attestation sur l\'honneur signée.'}</p></div></div>`;
};
