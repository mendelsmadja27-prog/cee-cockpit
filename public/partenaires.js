/* Partenaires : entreprises sous-traitantes et bureaux d'études.
   Identité (SIRET, adresse, contacts), qualifications RGE avec dates de validité (import depuis l'annuaire RGE de l'ADEME),
   assurances (décennale, RC pro) et pièces administratives (Kbis, attestation URSSAF), avec alertes d'échéance.
   Stockage : S.partenaires (paramètres partagés). Route : #/partenaires et #/partenaires/<id>. */
(function () {
  const TYPES = [['st', 'Sous-traitant installateur'], ['be', 'Bureau d\'études'], ['ctrl', 'Organisme de contrôle'], ['fourn', 'Fournisseur'], ['autre', 'Autre']];
  const ASSUR = [['decennale', 'Décennale'], ['rcpro', 'RC professionnelle'], ['autre', 'Autre assurance']];
  const PIECES = [['kbis', 'Extrait Kbis', 90], ['urssaf', 'Attestation de vigilance URSSAF', 180], ['fiscale', 'Attestation de régularité fiscale', 365], ['contrat', 'Contrat de sous-traitance', 0], ['autre', 'Autre document', 0]];
  const ALERTE_J = 60;
  const L = () => (S.partenaires = S.partenaires || []);
  const byId = id => L().find(p => p.id === id);
  const jours = d => { if (!d) return null; const t = new Date(d + 'T00:00:00'); return isNaN(t) ? null : Math.floor((t - new Date(new Date().toDateString())) / 864e5); };
  const fr = d => d ? d.split('-').reverse().join('/') : '';
  const etat = d => { const j = jours(d); if (j === null) return ['', '']; if (j < 0) return ['err', 'expiré depuis ' + (-j) + ' j']; if (j <= ALERTE_J) return ['warn', 'expire dans ' + j + ' j']; return ['ok', 'valide']; };
  const badge = d => { const [c, t] = etat(d); return c ? `<span class="pill ${c === 'err' ? 'b' : c === 'warn' ? 'w' : 'g'}">${t}</span>` : ''; };
  // échéances d'un partenaire (RGE, assurances, pièces), triées
  const echeances = p => [
    ...(p.rge || []).map(r => ({ quoi: 'RGE ' + (r.nom || r.code || ''), fin: r.fin })),
    ...(p.assur || []).map(a => ({ quoi: (ASSUR.find(x => x[0] === a.type) || [, 'Assurance'])[1], fin: a.fin })),
    ...(p.pieces || []).map(x => ({ quoi: (PIECES.find(y => y[0] === x.type) || [, 'Document'])[1], fin: x.fin }))
  ].filter(e => e.fin).sort((a, b) => a.fin.localeCompare(b.fin));
  const alertes = p => echeances(p).filter(e => { const j = jours(e.fin); return j !== null && j <= ALERTE_J; });
  window.partenairesAlertes = () => L().reduce((n, p) => n + alertes(p).length, 0);

  // annuaire RGE de l'ADEME (données ouvertes, mises à jour chaque jour)
  async function rgeAdeme(siret) {
    const s = String(siret || '').replace(/\s/g, ''); if (!/^\d{9}(\d{5})?$/.test(s)) throw new Error('SIRET (14 chiffres) ou SIREN (9 chiffres) attendu');
    const u = 'https://data.ademe.fr/data-fair/api/v1/datasets/liste-des-entreprises-rge-2/lines?size=200&qs=' + encodeURIComponent(s.length === 14 ? `siret:"${s}"` : `siret:${s}*`);
    const r = await fetch(u); if (!r.ok) throw new Error('Annuaire RGE indisponible (' + r.status + ')');
    return (await r.json()).results || [];
  }

  function renderListe() {
    const app = $('#app'), P = L().slice().sort((a, b) => (a.nom || '').localeCompare(b.nom || ''));
    const prochaine = p => echeances(p)[0];
    app.innerHTML = `<div class="card"><div class="row" style="justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap"><h2 style="margin:0">Partenaires</h2>
      <div class="row" style="gap:8px"><input id="ptQ" placeholder="Rechercher" style="min-width:200px"><button class="btn" type="button" id="ptNew">Nouveau partenaire</button></div></div>
      <p class="small muted">Entreprises sous-traitantes, bureaux d'études et autres partenaires, avec leurs qualifications RGE, assurances et pièces administratives. Une alerte apparaît ${ALERTE_J} jours avant chaque échéance.</p>
      ${P.length ? `<div style="overflow-x:auto"><table class="tbl" id="ptTbl"><thead><tr><th>Nom</th><th>Type</th><th>SIRET</th><th>RGE valides</th><th>Prochaine échéance</th><th>Téléphone</th><th>Mail</th></tr></thead><tbody>
      ${P.map(p => { const e = prochaine(p), al = alertes(p).length, rv = (p.rge || []).filter(r => r.nom && (jours(r.fin) ?? 0) >= 0).length;
        return `<tr data-q="${esc((p.nom + ' ' + (p.siret || '') + ' ' + (p.ville || '') + ' ' + (p.rge || []).map(r => r.nom).join(' ')).toLowerCase())}"><td><a href="#/partenaires/${p.id}"><b>${esc(p.nom || '(sans nom)')}</b></a>${al ? ` <span class="pill b">${al} alerte${al > 1 ? 's' : ''}</span>` : ''}</td><td>${esc((TYPES.find(t => t[0] === p.type) || [, ''])[1])}</td><td class="num">${esc(p.siret || '')}</td><td class="num">${rv || ''}</td><td>${e ? esc(e.quoi) + ' : ' + fr(e.fin) + ' ' + badge(e.fin) : ''}</td><td>${esc(p.tel || '')}</td><td>${p.mail ? `<a href="mailto:${esc(p.mail)}">${esc(p.mail)}</a>` : ''}</td></tr>`; }).join('')}
      </tbody></table></div>` : '<p class="muted">Aucun partenaire pour l\'instant. Ajoutez-en un avec le bouton « Nouveau partenaire ».</p>'}</div>`;
    $('#ptNew').onclick = () => { const p = { id: rid(10), nom: '', type: 'st', rge: [], assur: [], pieces: [] }; L().push(p); dirtyS(); location.hash = '#/partenaires/' + p.id; };
    const q = $('#ptQ'); if (q) q.oninput = () => { const v = q.value.trim().toLowerCase(); $$('#ptTbl tbody tr').forEach(tr => tr.style.display = !v || tr.dataset.q.includes(v) ? '' : 'none'); };
  }

  function renderFiche(id) {
    const p = byId(id); if (!p) { location.hash = '#/partenaires'; return; }
    p.rge = p.rge || []; p.assur = p.assur || []; p.pieces = p.pieces || [];
    const app = $('#app'), v = k => esc(p[k] || '');
    const inp = (k, lab, o = {}) => `<label class="f ${o.wide ? 'wide' : ''}">${lab}<input data-pt="${k}" value="${v(k)}" ${o.type ? `type="${o.type}"` : ''} ${o.ph ? `placeholder="${esc(o.ph)}"` : ''}></label>`;
    const docLink = u => u ? `<a href="${esc(u)}" target="_blank" rel="noopener">voir</a>` : '';
    app.innerHTML = `<div class="card"><p class="small"><a href="#/partenaires">Partenaires</a></p><h2>${esc(p.nom || 'Nouveau partenaire')}</h2>
      <h3>Identité</h3>
      <div class="row" style="gap:8px;align-items:flex-end;flex-wrap:wrap"><label class="f" style="flex:1;min-width:260px">Rechercher l'entreprise (nom ou SIRET)<input id="ptEnt" placeholder="ex. SEPTECH, ou 845 042 969 00012"></label></div><div id="ptEntSug"></div>
      <div class="grid g3">${inp('nom', 'Raison sociale')}<label class="f">Type<select data-pt="type">${TYPES.map(t => `<option value="${t[0]}" ${p.type === t[0] ? 'selected' : ''}>${t[1]}</option>`).join('')}</select></label>${inp('siret', 'SIRET')}
      ${inp('adresse', 'Adresse', { wide: true })}${inp('cp', 'Code postal')}${inp('ville', 'Ville')}
      ${inp('contact', 'Contact')}${inp('tel', 'Téléphone', { type: 'tel' })}${inp('mail', 'Mail', { type: 'email' })}
      ${inp('site', 'Site internet')}${inp('naf', 'Code NAF')}${inp('tva', 'TVA intracommunautaire')}
      <label class="f wide">Notes (zones d'intervention, spécialités, tarifs…)<textarea data-pt="notes" rows="3">${v('notes')}</textarea></label></div>

      <h3>Qualifications RGE</h3>
      <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn" type="button" id="ptRge">Importer depuis l'annuaire RGE (ADEME)</button><button class="btn s" type="button" id="ptRgeAdd">Ajouter une qualification à la main</button></div>
      <p class="small muted">L'import lit l'annuaire officiel des entreprises RGE (ADEME, mis à jour chaque jour) à partir du SIRET. Les qualifications déjà présentes sont mises à jour, celles saisies à la main sont conservées.</p>
      ${p.rge.length ? `<div style="overflow-x:auto"><table class="tbl"><thead><tr><th>Qualification</th><th>Organisme</th><th>Domaine</th><th>Début</th><th>Fin de validité</th><th>Certificat</th><th></th></tr></thead><tbody>
      ${p.rge.map((r, i) => `<tr><td><input data-rg="${i}.nom" value="${esc(r.nom || '')}" style="min-width:240px"></td><td><input data-rg="${i}.organisme" value="${esc(r.organisme || '')}" style="width:110px"></td><td><input data-rg="${i}.domaine" value="${esc(r.domaine || '')}" style="min-width:160px"></td>
        <td><input type="date" data-rg="${i}.debut" value="${esc(r.debut || '')}"></td><td><input type="date" data-rg="${i}.fin" value="${esc(r.fin || '')}"> ${badge(r.fin)}</td><td>${docLink(r.url)}</td><td><button class="btn s" type="button" data-rgdel="${i}">Retirer</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="muted small">Aucune qualification RGE enregistrée.</p>'}

      <h3>Assurances</h3>
      ${p.assur.map((a, i) => `<div class="grid g3" style="border-top:1px solid var(--line,#ddd);padding-top:8px;margin-top:8px">
        <label class="f">Type<select data-as="${i}.type">${ASSUR.map(t => `<option value="${t[0]}" ${a.type === t[0] ? 'selected' : ''}>${t[1]}</option>`).join('')}</select></label>
        <label class="f">Assureur<input data-as="${i}.assureur" value="${esc(a.assureur || '')}"></label><label class="f">N° de police<input data-as="${i}.police" value="${esc(a.police || '')}"></label>
        <label class="f">Début<input type="date" data-as="${i}.debut" value="${esc(a.debut || '')}"></label><label class="f">Fin de validité ${badge(a.fin)}<input type="date" data-as="${i}.fin" value="${esc(a.fin || '')}"></label>
        <label class="f">Attestation ${docLink(a.url)}<input type="file" data-asdoc="${i}" accept=".pdf,image/*"></label>
        <label class="f wide">Activités couvertes<input data-as="${i}.activites" value="${esc(a.activites || '')}" placeholder="ex. pose de PAC, plomberie, électricité"></label>
        <div><button class="btn s" type="button" data-asdel="${i}">Retirer</button></div></div>`).join('')}
      <div class="row" style="gap:8px;margin-top:8px"><button class="btn s" type="button" data-asadd="decennale">Ajouter la décennale</button><button class="btn s" type="button" data-asadd="rcpro">Ajouter la RC pro</button></div>

      <h3>Pièces administratives</h3>
      ${p.pieces.length ? `<div style="overflow-x:auto"><table class="tbl"><thead><tr><th>Document</th><th>Date du document</th><th>Fin de validité</th><th>Fichier</th><th></th></tr></thead><tbody>
      ${p.pieces.map((x, i) => `<tr><td>${esc((PIECES.find(y => y[0] === x.type) || [, 'Document'])[1])}${x.type === 'autre' ? ` <input data-pc="${i}.libelle" value="${esc(x.libelle || '')}" placeholder="libellé">` : ''}</td>
        <td><input type="date" data-pc="${i}.date" value="${esc(x.date || '')}"></td><td><input type="date" data-pc="${i}.fin" value="${esc(x.fin || '')}"> ${badge(x.fin)}</td>
        <td>${docLink(x.url)} <input type="file" data-pcdoc="${i}" accept=".pdf,image/*"></td><td><button class="btn s" type="button" data-pcdel="${i}">Retirer</button></td></tr>`).join('')}</tbody></table></div>` : ''}
      <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px">${PIECES.map(t => `<button class="btn s" type="button" data-pcadd="${t[0]}">${t[1]}</button>`).join('')}</div>
      <p class="small muted">La fin de validité se remplit seule à partir de la date du document (Kbis 3 mois, URSSAF 6 mois, attestation fiscale 1 an) ; vous pouvez la modifier.</p>

      <div class="row" style="margin-top:16px;justify-content:flex-end"><button class="btn s" type="button" id="ptDel">Supprimer ce partenaire</button></div></div>`;

    const save = () => dirtyS();
    const setPath = (obj, path, val) => { const [i, k] = path.split('.'); obj[+i][k] = val; };
    $$('[data-pt]').forEach(el => el.oninput = el.onchange = () => { p[el.dataset.pt] = el.value; save(); if (el.dataset.pt === 'nom') $('#app h2').textContent = el.value || 'Nouveau partenaire'; });
    $$('[data-rg]').forEach(el => el.onchange = () => { setPath(p.rge, el.dataset.rg, el.value); save(); if (/\.fin$/.test(el.dataset.rg)) renderFiche(id); });
    $$('[data-as]').forEach(el => el.onchange = () => { setPath(p.assur, el.dataset.as, el.value); save(); if (/\.fin$/.test(el.dataset.as)) renderFiche(id); });
    $$('[data-pc]').forEach(el => el.onchange = () => {
      setPath(p.pieces, el.dataset.pc, el.value);
      const [i, k] = el.dataset.pc.split('.'), x = p.pieces[+i], dur = (PIECES.find(y => y[0] === x.type) || [])[2];
      if (k === 'date' && dur && el.value) { const t = new Date(el.value + 'T00:00:00'); t.setDate(t.getDate() + dur); x.fin = t.toISOString().slice(0, 10); }
      save(); renderFiche(id);
    });
    $$('[data-rgdel]').forEach(b => b.onclick = () => { p.rge.splice(+b.dataset.rgdel, 1); save(); renderFiche(id); });
    $$('[data-asdel]').forEach(b => b.onclick = () => { p.assur.splice(+b.dataset.asdel, 1); save(); renderFiche(id); });
    $$('[data-pcdel]').forEach(b => b.onclick = () => { p.pieces.splice(+b.dataset.pcdel, 1); save(); renderFiche(id); });
    $$('[data-asadd]').forEach(b => b.onclick = () => { p.assur.push({ type: b.dataset.asadd }); save(); renderFiche(id); });
    $$('[data-pcadd]').forEach(b => b.onclick = () => { p.pieces.push({ type: b.dataset.pcadd }); save(); renderFiche(id); });
    $('#ptRgeAdd').onclick = () => { p.rge.push({ manuel: true }); save(); renderFiche(id); };
    $('#ptDel').onclick = () => { if (!confirm('Supprimer ' + (p.nom || 'ce partenaire') + ' et toutes ses informations ?')) return; S.partenaires = L().filter(x => x.id !== id); save(); location.hash = '#/partenaires'; };
    const up = async (file, name) => {
      if (file.size > 3.2e6) { toast('Fichier trop lourd (3 Mo max)'); return null; }
      const dataUrl = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(file); });
      toast('Envoi…'); const r = await api('upload', { body: { dataUrl, name: name + '-' + file.name, dossierId: 'partenaires' } }); toast('Document joint'); return r.url;
    };
    $$('[data-asdoc]').forEach(el => el.onchange = async () => { const f = el.files[0]; if (!f) return; try { const u = await up(f, 'assurance-' + (p.nom || id)); if (u) { p.assur[+el.dataset.asdoc].url = u; save(); renderFiche(id); } } catch (e) { toast(e.message); } });
    $$('[data-pcdoc]').forEach(el => el.onchange = async () => { const f = el.files[0]; if (!f) return; try { const u = await up(f, 'piece-' + (p.nom || id)); if (u) { p.pieces[+el.dataset.pcdoc].url = u; save(); renderFiche(id); } } catch (e) { toast(e.message); } });

    // import RGE
    $('#ptRge').onclick = async () => {
      try {
        toast('Recherche dans l\'annuaire RGE…');
        const rows = await rgeAdeme(p.siret);
        if (!rows.length) return toast('Aucune qualification RGE trouvée pour ce SIRET');
        const r0 = rows[0];
        ['nom:nom_entreprise', 'adresse:adresse', 'cp:code_postal', 'ville:commune', 'tel:telephone', 'mail:email', 'site:site_internet'].forEach(m => { const [k, s] = m.split(':'); if (!p[k] && r0[s]) p[k] = String(r0[s]); });
        let n = 0;
        rows.forEach(r => {
          const key = (r.code_qualification || '') + '|' + (r.organisme || '') + '|' + (r.nom_qualification || '');
          const ex = p.rge.find(x => x.key === key);
          const o = { key, nom: r.nom_qualification || r.nom_certificat || '', certificat: r.nom_certificat || '', code: r.code_qualification || '', organisme: r.organisme || '', domaine: r.domaine || '', debut: r.lien_date_debut || '', fin: r.lien_date_fin || '', url: r.url_qualification || '', ademe: true };
          if (ex) Object.assign(ex, o); else { p.rge.push(o); n++; }
        });
        p.rgeMaj = new Date().toISOString().slice(0, 10); save(); renderFiche(id);
        toast(rows.length + ' qualification' + (rows.length > 1 ? 's' : '') + ' trouvée' + (rows.length > 1 ? 's' : '') + (n ? ', ' + n + ' ajoutée' + (n > 1 ? 's' : '') : ', toutes à jour'));
      } catch (e) { toast(e.message); }
    };
    // recherche entreprise (annuaire des entreprises)
    let tmr; const ent = $('#ptEnt'), sug = $('#ptEntSug');
    ent.oninput = () => { clearTimeout(tmr); const q = ent.value.trim(); if (q.length < 3) { sug.innerHTML = ''; return; } tmr = setTimeout(async () => {
      try {
        const R = await lookup('entreprise', { q });
        sug.innerHTML = R.map((e, i) => `<div class="small" style="padding:6px 0;border-bottom:1px solid var(--line,#eee);cursor:pointer" data-ent="${i}"><b>${esc(e.nom)}</b>, SIRET ${esc(e.siege.siret || '')}<br><span class="muted">${esc(e.siege.adresse || '')}${e.etat === 'F' ? ', entreprise fermée' : ''}</span></div>`).join('') || '<p class="small muted">Aucun résultat</p>';
        $$('[data-ent]').forEach(d => d.onclick = () => { const e = R[+d.dataset.ent], s = e.siege || {};
          Object.assign(p, { nom: e.nom || p.nom, siret: s.siret || p.siret, adresse: s.adresse || p.adresse, cp: s.cp || p.cp, ville: s.ville || p.ville, naf: e.naf || p.naf, tva: e.tva || p.tva, dirigeants: e.dirigeants || p.dirigeants });
          save(); renderFiche(id); toast('Identité reprise de l\'annuaire des entreprises'); });
      } catch (e) { sug.innerHTML = `<p class="small muted">${esc(e.message)}</p>`; }
    }, 350); };
  }

  async function renderPartenaires() {
    await whoami(); if (!isStaff()) { location.hash = '#/'; return; }
    const h = location.hash.replace(/^#\/?/, '').split('/');
    if (h[1]) renderFiche(decodeURIComponent(h[1])); else renderListe();
  }
  const _home = renderHome;
  renderHome = async function () { if (location.hash.replace(/^#\/?/, '').split('/')[0] === 'partenaires') return renderPartenaires(); return _home(); };
  const _nav = navRoles;
  navRoles = function () {
    _nav();
    const top = $('#top'), set = top && top.querySelector('[data-nav=settings]');
    if (!set || !isStaff() || top.querySelector('[data-nav=partenaires]')) return;
    const a = document.createElement('a'); a.href = '#/partenaires'; a.dataset.nav = 'partenaires'; a.dataset.x = '1';
    const n = S ? window.partenairesAlertes() : 0; a.textContent = 'Partenaires' + (n ? ' (' + n + ')' : '');
    if (n) a.title = n + ' échéance' + (n > 1 ? 's' : '') + ' RGE, assurance ou document à moins de ' + ALERTE_J + ' jours';
    const ag = top.querySelector('[data-nav=agenda]'); (ag || set).insertAdjacentElement('beforebegin', a);
    a.classList.toggle('on', location.hash.startsWith('#/partenaires'));
  };
  if (typeof ME !== 'undefined' && ME) navRoles();
})();
