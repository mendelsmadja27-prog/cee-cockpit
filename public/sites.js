/* ---------- Fiche client et dossiers de travaux ----------
   Le dossier principal (sans groupe) porte la fiche client : entreprise, signataire, notes, et la liste de ses dossiers de travaux.
   Chaque dossier de travaux (une adresse ou un bâtiment, une opération) a son onglet « Site & travaux » : adresse, opération,
   carte cadastre, BDNB, QPV et précarité, liens Google Maps, Géoportail, SIG Ville, Pappers, Annuaire des entreprises.
   Les données de l'entreprise se saisissent sur la fiche client et sont recopiées dans chaque dossier de travaux. */
const SITE_CARDS = /^(Adresse des travaux|Opération|Contact sur site et signataire|Cadastre et bâtiments|QPV et précarité|Formulaires)/;
const isMainD = d => !!d && !d.groupe;
// un dossier principal n'a un site propre que s'il a une adresse de travaux, un devis ou des cellules (une fiche seule ne suffit pas)
const ownSite = d => !!(d && ((d.travaux || {}).adresse || (d.devis && (d.devis.lines || []).length) || (d.cells || []).length));
const mainIdOf = d => (d && (d.groupe || d.id)) || '';
let SITES_SYNC = '';

// Recopie l'entreprise de la fiche client dans le dossier de travaux ouvert
async function sitesSync() {
  if (!D || isMainD(D) || SITES_SYNC === D.id) return; SITES_SYNC = D.id;
  try {
    const m = await api('get', { q: { id: D.groupe } }); if (!m || !m.client) return;
    if (JSON.stringify(m.client) !== JSON.stringify(D.client)) { D.client = JSON.parse(JSON.stringify(m.client)); dirtyD(); rerender(); }
  } catch (_) { }
}

function sitesLinks(d) {
  const t = d.travaux || {}, c = d.client || {}, b = [];
  if (t.lat) {
    b.push(`<a class="btn s" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${t.lat},${t.lon}">Google Maps</a>`);
    b.push(`<a class="btn s" target="_blank" rel="noopener" href="https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${t.lat},${t.lon}">Street View</a>`);
    b.push(`<a class="btn s" target="_blank" rel="noopener" href="https://www.geoportail.gouv.fr/carte?c=${t.lon},${t.lat}&z=19&l0=ORTHOIMAGERY.ORTHOPHOTOS::GEOPORTAIL:OGC:WMTS(1)&permalink=yes">Géoportail</a>`);
  }
  if (t.adresse) b.push(`<a class="btn s" target="_blank" rel="noopener" href="${sigUrl(t)}" ${t.qpv && t.qpv.dans ? '' : `data-copyadr="${esc(t.adresse)}"`}>${t.qpv && t.qpv.dans ? 'Fiche du QPV (SIG Ville)' : 'SIG Ville (QPV)'}</a>`);
  if (t.lat) b.push(`<a class="btn s" target="_blank" rel="noopener" href="${fcuUrl(t)}">Carte des réseaux de chaleur</a>`);
  if (c.siren) {
    b.push(`<a class="btn s" target="_blank" rel="noopener" href="https://www.pappers.fr/entreprise/${esc(c.siren)}">Pappers</a>`);
    b.push(`<a class="btn s" target="_blank" rel="noopener" href="https://annuaire-entreprises.data.gouv.fr/entreprise/${esc(c.siren)}">Annuaire des entreprises</a>`);
  }
  return b.join('');
}

const normK = x => String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const siteNameOf = d => d.batiment || (d.groupe ? lieuOf(d) : 'Site principal');
const siteKeyOf = d => normK(siteNameOf(d)) + '|' + normK((d.travaux || {}).adresse);
function sitesOf(group) {
  const m = new Map();
  group.filter(d => d.groupe || ownSite(d)).forEach(d => { const k = siteKeyOf(d); if (!m.has(k)) m.set(k, { key: k, nom: siteNameOf(d), t: d.travaux || {}, ops: [] }); m.get(k).ops.push(d); });
  return [...m.values()];
}
let SITES_GROUP = null;
async function sitesGroup() { SITES_GROUP = await mdGroup(); return SITES_GROUP; }

// ---------- Onglet Sites : la liste des sites, chacun avec ses opérations et ses devis ----------
function siteBlock(s) {
  const t = s.t, q = t.qpv, r = t.rdc;
  const pills = [q ? (q.dans ? `<span class="pill g">QPV ${esc(q.nom)}</span>` : '<span class="pill">Hors QPV</span>') : '',
    r && r.id ? `<span class="pill i">Réseau de chaleur à ${r.distance < 1000 ? r.distance + ' m' : fnum(r.distance / 1000, 1) + ' km'}</span>` : '',
    t.grd ? `<span class="pill">${esc(t.grd)}${t.posteDist != null ? ', poste à ' + t.posteDist + ' m' : ''}</span>` : ''].filter(Boolean).join(' ');
  return `<div class="card site-b"><div class="row"><div style="flex:1"><h2 style="margin:0">${esc(s.nom)}</h2><p class="sub" style="margin:2px 0 0">${esc(t.adresse || 'adresse à saisir')}</p>${pills ? `<div style="margin-top:6px">${pills}</div>` : ''}</div>
    <a class="btn s" href="#/d/${s.ops[0].id}/client">Ouvrir le site</a><button class="btn p s" type="button" data-siteop="${esc(s.ops[0].id)}">Nouveau devis sur ce site</button></div>
    <div style="overflow-x:auto;margin-top:8px"><table class="tbl"><thead><tr><th>Dossier</th><th>Opération</th><th>Statut</th><th class="r">Devis TTC</th><th class="r">Prime CEE</th><th></th></tr></thead><tbody>
    ${s.ops.map(d => { const c = comp(d); return `<tr><td><a href="#/d/${d.id}/client">${esc(d.ref)}</a></td><td>${esc(d.fiche || (d.secteur === 'libre' ? 'devis libre' : 'à choisir'))}${typeof FICHE_TITRE !== 'undefined' && FICHE_TITRE[d.fiche] ? `<div class="small muted">${esc(FICHE_TITRE[d.fiche])}</div>` : ''}</td>
      <td>${typeof statutOf === 'function' ? statutPill(statutOf(d)) : ''}</td><td class="r num">${d.devis && d.devis.lines ? euro(mdDevisTTC(d)) : '<span class="muted">pas de devis</span>'}</td><td class="r num">${d.secteur === 'libre' || !d.fiche ? '–' : euro(c.fin.valo)}</td>
      <td class="r" style="white-space:nowrap"><a class="btn s" href="#/d/${d.id}/devis">Devis</a> <a class="btn s" href="#/d/${d.id}/client">Ouvrir</a></td></tr>`; }).join('')}
    </tbody></table></div></div>`;
}
async function tabSites() {
  const group = await sitesGroup(); if (curTab() !== 'sites' || !$('#tab')) return;
  const ss = sitesOf(group);
  $('#tab').innerHTML = `<div id="sitesCard" class="row" style="margin-bottom:12px"><p class="sub" style="flex:1;margin:0">${ss.length} site${ss.length > 1 ? 's' : ''}. Chaque site a son adresse, sa carte, ses vérifications (QPV, BDNB, réseaux) et un dossier par devis ou opération : technique, visite, devis, finances, suivi, documents.</p><button class="btn p" type="button" id="siteNew">Nouveau site</button></div>
    ${ss.length ? ss.map(siteBlock).join('') : '<div class="card"><div class="alert info small">Aucun site pour ce client : créez le premier avec son nom et son adresse.</div></div>'}`;
  $('#siteNew').onclick = () => siteForm();
  $$('[data-siteop]').forEach(b => b.onclick = () => { const d = group.find(x => x.id === b.dataset.siteop); if (d) siteForm({ from: d.id, nom: siteNameOf(d), adresse: (d.travaux || {}).adresse || '', travaux: d.travaux }); });
}

// ---------- Onglet Fiche client : uniquement les informations du client ----------
function tabFiche() {
  $$('#tab .card').forEach(c => { const h = (c.querySelector('h2') || {}).textContent || ''; if (SITE_CARDS.test(h.trim()) || ['regCard', 'qpvCard', 'formsCard', 'cadCard', 'resCard', 'siteHead'].includes(c.id)) c.remove(); });
  const ent = $$('#tab .card').find(c => /^Entreprise cliente/.test(((c.querySelector('h2') || {}).textContent || '').trim()));
  const cl = D.client || {};
  const fld = (k, l) => `<label class="f">${l}<input data-cc="${k}" value="${esc(cl[k] || '')}"></label>`;
  const h = `<div class="card" id="cliContact"><h2>Interlocuteur principal du client</h2><div class="grid">${fld('contactNom', 'Nom')}${fld('contactFonction', 'Fonction')}${fld('contactTel', 'Téléphone')}${fld('contactEmail', 'E-mail')}</div>
    <p class="small muted">Le contact sur place et le signataire se renseignent dans chaque site. Liens : ${sitesLinks({ client: cl, travaux: {} }) || 'renseignez le SIREN'}</p></div>`;
  if (ent) ent.insertAdjacentHTML('afterend', h); else $('#tab').insertAdjacentHTML('afterbegin', h);
  $$('[data-cc]').forEach(el => el.oninput = () => { D.client[el.dataset.cc] = el.value; dirtyD(); });
  siegeCard();
}

// Siège social : vue aérienne sur la fiche client uniquement (les sites ont leur propre adresse de travaux)
async function siegeCard() {
  const c = D.client || {}; if (!c.siege) return;
  const anchor = $('#cliContact'); if (!anchor || $('#siegeCard')) return;
  anchor.insertAdjacentHTML('afterend', `<div class="card" id="siegeCard"><div class="row"><h2 style="flex:1">Siège social</h2></div><p class="sub" style="margin:0 0 8px">${esc(c.siege)}</p><div id="siegeMap" style="height:300px;border-radius:8px"></div><div class="row" id="siegeLinks" style="margin-top:8px"></div>
    <p class="small muted" style="margin-top:6px">Adresse administrative de l'entreprise. Les travaux, la carte cadastre, le QPV et les réseaux se gèrent dans chaque site.</p></div>`);
  let g = c.siegeGeo;
  if (!g || g.for !== c.siege) {
    try { const a = (await lookup('adresse', { q: c.siege }))[0]; if (!a) { $('#siegeMap').outerHTML = '<div class="alert info small">Adresse du siège introuvable dans la Base Adresse Nationale.</div>'; return; } g = c.siegeGeo = { lat: a.lat, lon: a.lon, for: c.siege }; dirtyD(); }
    catch (e) { const m = $('#siegeMap'); if (m) m.outerHTML = `<div class="alert info small">Carte du siège indisponible (${esc(e.message)}).</div>`; return; }
  }
  const m = $('#siegeMap'); if (!m || !window.L) return;
  const map = L.map(m, { scrollWheelZoom: false, attributionControl: true });
  L.tileLayer('https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&TILEMATRIXSET=PM&FORMAT=image/jpeg&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}', { maxZoom: 20, maxNativeZoom: 19, attribution: '© IGN – Géoplateforme' }).addTo(map);
  L.marker([g.lat, g.lon]).bindTooltip('Siège social').addTo(map); map.setView([g.lat, g.lon], 18);
  $('#siegeLinks').innerHTML = `<a class="btn s" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${g.lat},${g.lon}">Google Maps</a><a class="btn s" target="_blank" rel="noopener" href="https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${g.lat},${g.lon}">Street View</a>`;
}

// Site dont l'adresse est celle du siège (souvent remplie automatiquement à l'import de l'entreprise)
const sameAdr = (a, b) => { const x = normK(a), y = normK(b); return !!x && !!y && (x === y || x.includes(y) || y.includes(x)); };
function siegeWarn() {
  const t = D.travaux || {}, c = D.client || {}; if (!t.adresse || !c.siege || !sameAdr(t.adresse, c.siege) || (D.siteSiegeOk)) return '';
  return `<div class="alert warn small" data-nogo="1" id="siegeWarn" style="margin-top:8px">L'adresse de ce site est celle du siège social de l'entreprise. Si les travaux ont lieu ailleurs, videz-la puis saisissez l'adresse du site : la carte, le cadastre, le QPV et les réseaux suivront.
    <div class="row" style="margin-top:6px"><button class="btn s p" type="button" id="siegeClr">Vider l'adresse du site</button><button class="btn s" type="button" id="siegeKeep">Les travaux ont bien lieu au siège</button></div></div>`;
}

// ---------- Onglet Site & travaux d'un dossier ----------
function tabSite() {
  $$('#tab .card').forEach(c => { if (/^Entreprise cliente/.test(((c.querySelector('h2') || {}).textContent || '').trim())) c.remove(); });
  const tab = $('#tab'); if (!tab || $('#siteHead')) return;
  const t = D.travaux || {};
  tab.insertAdjacentHTML('afterbegin', `<div class="card" id="siteHead"><div class="row"><div style="flex:1"><label class="f" style="max-width:420px">Nom du site<input id="siteNom" value="${esc(D.batiment || '')}" placeholder="${esc(D.groupe ? 'ex. Entrepôt de Lille, Bâtiment B' : 'Site principal')}"></label>
    <p class="sub" style="margin:0">${t.adresse ? esc(t.adresse) : 'Saisissez l\'adresse du site ci-dessous : carte, QPV, BDNB, réseau électrique et réseau de chaleur se mettent à jour tout seuls.'}</p></div></div>
    ${sitesLinks(D) ? `<div class="row" style="margin-top:8px">${sitesLinks(D)}</div>` : ''}${siegeWarn()}</div>`);
  const sc = $('#siegeClr'); if (sc) sc.onclick = () => {
    const t = D.travaux || {}; ['adresse', 'rue', 'cp', 'ville', 'insee', 'dep', 'lat', 'lon', 'cle', 'bdnb', 'qpv', 'rdc', 'grd', 'posteDist', 'geoFor', 'altitude', 'siretEtab'].forEach(k => delete t[k]);
    dirtyD(); rerender(); setTimeout(() => { const i = $('#qAdr'); if (i) { i.scrollIntoView({ block: 'center', behavior: 'smooth' }); i.focus({ preventScroll: true }); } }, 300);
  };
  const sk = $('#siegeKeep'); if (sk) sk.onclick = () => { D.siteSiegeOk = true; dirtyD(); const w = $('#siegeWarn'); if (w) w.remove(); };
  siteOrder(); siteOrderWatch();
  siteGeo();
  $$('[data-b="travaux.adresse"],[data-b="travaux.cp"],[data-b="travaux.ville"]').forEach(el => el.addEventListener('change', () => siteGeo()));
  const nm = $('#siteNom'); if (nm) nm.onchange = () => { D.batiment = nm.value.trim(); dirtyD(); };
}

// Ordre des blocs de l'onglet Site & travaux : nom du site, puis la saisie (adresse, opération, contacts),
// puis les informations de contexte (QPV, réseaux, cadastre) et les formulaires.
function siteOrder() {
  const tab = $('#tab'); if (!tab || curTab() !== 'client') return;
  const sh = $('#siteHead'), adr = $('#qAdr'), two = adr && adr.closest('.two');
  const seq = [sh, two && two.parentElement === tab ? two : null, $('#qpvCard'), $('#djuCard'), $('#cptCard'), $('#resCard'), $('#cadCard')].filter(Boolean);
  let prev = null;
  seq.forEach(el => { if (prev ? prev.nextElementSibling !== el : tab.firstElementChild !== el) { if (prev) prev.after(el); else tab.prepend(el); } prev = el; });
  if (two && two.children.length === 2) {
    const [l, r] = two.children, ct = [...r.querySelectorAll(':scope > .card')].find(c => /^Contact sur site/.test(((c.querySelector('h2') || {}).textContent || '').trim()));
    if (ct) l.appendChild(ct);
  }
}
function siteOrderWatch() {
  const tab = $('#tab'); if (!tab || tab._sow) return; tab._sow = true;
  new MutationObserver(() => { clearTimeout(tab._sot); tab._sot = setTimeout(siteOrder, 30); }).observe(tab, { childList: true });
}

// ---------- Navigation : client (Fiche client | Sites) puis, dans un site, ses dossiers et leurs onglets ----------
function cliNav(on) {
  const mid = mainIdOf(D);
  return `<nav class="clinav" id="cliNav" aria-label="Client"><a href="#/d/${mid}/fiche" class="${on === 'fiche' ? 'on' : ''}">Fiche client</a><a href="#/d/${mid}/sites" class="${on === 'sites' ? 'on' : ''}">Sites<span id="cliNb"></span></a></nav>`;
}
async function siteBar() {
  const group = await sitesGroup(); if (!D || $('#siteBar')) return;
  const k = siteKeyOf(D), s = sitesOf(group).find(x => x.key === k); const nav = $('nav.tabs'); if (!nav) return;
  const ct = curTab(), ops = s ? s.ops : [D];
  nav.insertAdjacentHTML('beforebegin', `<div id="siteBar"><div class="small muted">Site</div><div class="row" style="align-items:baseline;gap:var(--space-3);flex-wrap:wrap;padding-right:220px"><span class="sbname">${esc(siteNameOf(D))}</span><span class="small muted">${esc((D.travaux || {}).adresse || '')}</span></div>
    <div class="row" style="gap:var(--space-2);flex-wrap:wrap;margin-top:var(--space-3)">${ops.map(d => `<a class="opchip ${d.id === D.id ? 'on' : ''}" href="#/d/${d.id}/${ct}">${esc(d.fiche || (d.secteur === 'libre' ? 'Devis libre' : 'Opération à choisir'))} <span class="muted">${esc(d.ref)}</span></a>`).join('')}<button class="opchip add" type="button" id="siteOpAdd">+ Nouveau devis sur ce site</button></div></div>`);
  const sb = $('#siteBar'); $$('#app .dstat, #app .trackwrap').forEach(x => sb.appendChild(x));
  const st = $('#app .dstat'); if (st) st.style.marginTop = 'var(--space-3)';
  const dd = $('#delD'); if (dd) { sb.appendChild(dd); const ta = $('.tabact'); if (ta && !ta.children.length) ta.remove(); }
  $('#siteOpAdd').onclick = () => siteForm({ from: D.id, nom: siteNameOf(D), adresse: (D.travaux || {}).adresse || '', travaux: D.travaux });
  const nb = $('#cliNb'); if (nb) nb.textContent = ` (${sitesOf(group).length})`;
}

const _dossierSites = renderDossier;
renderDossier = function (tab) {
  if (typeof ME === 'undefined' || !ME) { whoami().then(() => renderDossier(tab)); return; }
  if (!isStaff()) return _dossierSites(tab);
  const main = isMainD(D), empty = main && !ownSite(D);
  if ((tab === 'fiche' || tab === 'sites') && !main) { location.replace(`#/d/${D.groupe}/${tab}`); return; }
  if (!tab || (empty && !['fiche', 'sites', 'fil', 'opportunites', 'taches', 'documents'].includes(tab))) { tab = empty ? 'fiche' : 'client'; history.replaceState(null, '', `#/d/${D.id}/${tab}`); }
  const lvl1 = tab === 'fiche' || tab === 'sites';
  _dossierSites(lvl1 ? 'client' : tab);
  const nav = $('nav.tabs');
  if (nav) { const cl = [...nav.querySelectorAll('a')].find(x => /\/client$/.test(x.getAttribute('href'))); if (cl) cl.textContent = 'Site & travaux'; }
  const head = $('#app .dhead') || $('#app h1');
  if (head && !$('#cliNav')) (head.closest('.dhead') || head).insertAdjacentHTML('afterend', cliNav(lvl1 ? tab : 'sites'));
  if (lvl1 || empty) {
    // niveau client : pas d'étapes, de statut ni d'onglets de dossier
    $$('#app .trackwrap, #app .dstat, #app .dhead .figs, #app nav.tabs, #app .tabact, #mdTag').forEach(x => x.remove());
    const meta = $('#app .dhead .meta'); if (meta) meta.innerHTML = `Fiche client${D.client.siren ? ', SIREN ' + esc(D.client.siren) : ''}${D.client.siege ? ', ' + esc(D.client.siege) : ''}`;
    if (tab === 'fiche') tabFiche(); else if (tab === 'sites') { $('#tab').innerHTML = '<p class="muted">Chargement des sites…</p>'; tabSites(); }
    sitesGroup().then(g => { const nb = $('#cliNb'); if (nb) nb.textContent = ` (${sitesOf(g).length})`; });
  } else {
    if (tab === 'client') tabSite();
    const tg = $('#mdTag'); if (tg) tg.remove();
    siteBar();
  }
  // suppression : un devis/site ne supprime jamais la fiche client
  const del = $('#delD');
  if (del && !lvl1) { del.textContent = main ? 'Retirer ce site' : 'Supprimer ce dossier du site'; del.onclick = siteDelete; }
  if (tab === 'fiche' && typeof isAdm === 'function' && (typeof canP === 'function' ? canP('supprimer') : isAdm()) && !$('#cliDel')) $('#tab').insertAdjacentHTML('beforeend', `<div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn s d" type="button" id="cliDel">Supprimer la fiche client et tous ses sites</button></div>`), $('#cliDel').onclick = clientDelete;
  // fil d'Ariane avec boutons de retour
  const back = $('#app a.back');
  if (back && !$('#crumbs')) {
    const mid = mainIdOf(D), nm = esc(D.client.raison || 'Client');
    const parts = [`<a href="#/">Tous les dossiers</a>`, `<a href="#/d/${mid}/fiche">${nm}</a>`];
    if (tab !== 'fiche') parts.push(`<a href="#/d/${mid}/sites">Sites</a>`);
    if (!lvl1) parts.push(`<span>${esc(siteNameOf(D))}</span>`, `<span>${esc(D.fiche || D.ref)}</span>`);
    const up = lvl1 ? (tab === 'sites' ? `#/d/${mid}/fiche` : '#/') : `#/d/${mid}/sites`;
    back.outerHTML = `<div id="crumbs" class="small"><button type="button" class="btn s" id="crBack" title="Page précédente">Retour</button><a class="btn s" href="${up}">${lvl1 ? (tab === 'sites' ? 'Fiche client' : 'Tous les dossiers') : 'Liste des sites'}</a><span class="crumbs">${parts.join(' <span class="muted">›</span> ')}</span></div>`;
    $('#crBack').onclick = () => { if (history.length > 1) history.back(); else location.hash = up; };
  }
  sitesSync();
};
document.head.insertAdjacentHTML('beforeend', `<style>
#siteHead .btn{margin-right:var(--space-1)}
.clinav{display:flex;gap:var(--space-1);margin:var(--space-4) 0 var(--space-2);border-bottom:1px solid var(--color-rule)}
.clinav a{padding:var(--space-3) var(--space-4) var(--space-2);font-weight:700;font-size:16px;color:var(--color-muted);text-decoration:none;border-bottom:3px solid transparent;margin-bottom:-1px;white-space:nowrap}
.clinav a:hover{color:var(--color-ink)}
.clinav a.on{color:var(--color-ink);border-bottom-color:var(--color-green)}
#siteBar{position:relative;margin:var(--space-4) 0 var(--space-1);padding:var(--space-4) var(--space-5);border:1px solid var(--color-rule);border-left:4px solid var(--color-brand);border-radius:var(--r);background:var(--color-surface)}
#siteBar>.delbtn{position:absolute;top:var(--space-4);right:var(--space-4)}
#siteBar .sbname{font-size:18px;font-weight:750;font-variation-settings:"wdth" 112;color:var(--color-ink)}
.opchip{display:inline-flex;gap:var(--space-2);align-items:center;min-height:32px;padding:var(--space-1) var(--space-3);border-radius:99px;border:1px solid var(--color-field);background:var(--color-surface);font:inherit;font-size:13.5px;font-weight:600;color:var(--color-ink-2);text-decoration:none;cursor:pointer;white-space:nowrap}
.opchip:hover{border-color:var(--color-brand);color:var(--color-brand)}
.opchip.on{border-color:var(--color-brand);background:var(--color-brand-soft);color:var(--color-brand);font-weight:700}
.opchip.add{border-style:dashed;color:var(--color-muted)}
.site-b{margin-bottom:var(--space-4)}
#crumbs{display:flex;align-items:center;gap:var(--space-2);flex-wrap:wrap;margin-bottom:var(--space-2)}#crumbs .crumbs{margin-left:var(--space-2);color:var(--color-muted)}#crumbs .crumbs a{color:var(--color-ink-2)}
</style>`);

// Coordonnées de la carte, du cadastre, de la BDNB et du QPV : toujours celles de l'adresse du site, jamais celles du siège.
// L'adresse géolocalisée est mémorisée (geoFor) ; si l'adresse saisie change, on la relocalise.
let SITE_GEO = '';
const siteAdr = t => [t.adresse, /\b\d{5}\b/.test(t.adresse || '') ? '' : t.cp, /\b\d{5}\b/.test(t.adresse || '') ? '' : t.ville].filter(Boolean).join(' ');
async function siteGeo() {
  const t = D && D.travaux; if (!t || !t.adresse) return;
  const want = siteAdr(t); if (t.geoFor === want || SITE_GEO === D.id + want) return; SITE_GEO = D.id + want;
  try {
    const r = await lookup('adresse', { q: want }); const a = r && r[0]; if (!a) return toast('Adresse du site introuvable dans la Base Adresse Nationale : choisissez-la dans la recherche');
    const dep = (a.context || '').split(',')[0].trim() || CEE.depFromCP(a.cp);
    Object.assign(t, { lat: a.lat, lon: a.lon, insee: a.insee, cle: a.id, cp: t.cp || a.cp, ville: t.ville || a.ville, dep, zone: CEE.zoneOf(dep) || t.zone, geoFor: want, qpv: null, bdnb: undefined });
    dirtyD();
    try { const al = await lookup('alti', { lon: a.lon, lat: a.lat }); if (al.altitude != null) t.altitude = Math.round(al.altitude); } catch (_) { }
    try { const b = await lookup('bdnb', { cle: a.id }); t.bdnb = b.found ? b.batiments : []; } catch (_) { t.bdnb = null; }
    dirtyD(); if (curTab() === 'client') rerender();
  } catch (e) { SITE_GEO = ''; }
}
// adresse choisie dans la recherche : elle devient l'adresse géolocalisée du site
const _applyAddress_site = applyAddress;
applyAddress = async function (a) { await _applyAddress_site(a); if (D && D.travaux) { D.travaux.geoFor = siteAdr(D.travaux); D.travaux.qpv = D.travaux.qpv && D.travaux.qpv.key === (+a.lat).toFixed(6) + '|' + (+a.lon).toFixed(6) ? D.travaux.qpv : null; dirtyD(); } };
// sur la fiche client, l'import de l'entreprise ne remplit plus l'adresse des travaux avec le siège
const _applyAddressText_site = applyAddressText;
applyAddressText = async function (q) { if (curTab() === 'fiche') return; return _applyAddressText_site(q); };

// ---------- Nouveau site : nom, adresse (Base Adresse Nationale), opération facultative ----------
function siteForm(pref) {
  const old = $('#siteForm'); if (old) old.remove();
  const p = pref || {};
  const anc = $('#sitesCard'), html = `<div class="card" id="siteForm"><h2>${p.from ? 'Nouveau devis sur ' + esc(p.nom || 'ce site') : 'Nouveau site'}</h2>
    <p class="sub">Chaque site a son propre dossier : adresse, carte, BDNB, QPV, opération, devis, visite technique, fil d'actualités et documents. L'opération peut se choisir plus tard.</p>
    <div class="grid g3"><label class="f">Nom du site<input id="sfNom" value="${esc(p.nom || '')}" placeholder="ex. Entrepôt de Lille, Résidence Les Lilas"></label>
      <label class="f wide">Adresse du site<div class="sug"><input id="sfAdr" value="${esc(p.adresse || '')}" placeholder="Numéro, rue, ville" autocomplete="off"><div class="list hide" id="sfSug"></div></div>${(D.client || {}).siege ? `<button class="btn s" type="button" id="sfSiege" style="margin-top:6px">Utiliser l'adresse du siège : ${esc(D.client.siege)}</button>` : ''}</label></div>
    <div class="grid g3"><label class="f">Type d'opérations CEE<select id="sfType"><option value="">À choisir plus tard</option>${(typeof TYPES_OP !== 'undefined' ? TYPES_OP : []).map(x => `<option value="${esc(x[0])}">${esc(x[1])}</option>`).join('')}</select></label>
      <label class="f">Fiche CEE<select id="sfFiche"><option value="">À choisir plus tard</option></select></label>
      <label class="f">Délégataire<select id="sfDel">${['', ...S.delegataires.map(x => x.nom)].map(x => `<option ${x === D.delegataire ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label></div>
    <div class="row" style="margin-top:10px"><button class="btn p" type="button" id="sfGo">${p.from ? 'Créer le devis' : 'Créer le site'}</button><button class="btn s" type="button" id="sfNo">Annuler</button></div></div>`;
  if (anc) anc.insertAdjacentHTML('afterend', html); else $('#tab').insertAdjacentHTML('afterbegin', html);
  let pick = p.travaux || null;
  sugBox('#sfAdr', '#sfSug', async q => (await lookup('adresse', { q })).map(a => ({ label: `${esc(a.label)}<div class="small muted">${esc(a.context || '')}</div>`, v: a })), a => { pick = a; $('#sfAdr').value = a.label; });
  $('#sfAdr').addEventListener('input', () => { pick = null; atSiege = false; });
  let atSiege = false; const sg = $('#sfSiege');
  if (sg) sg.onclick = async () => {
    const q = D.client.siege; $('#sfAdr').value = q; atSiege = true; if (!$('#sfNom').value.trim()) $('#sfNom').value = 'Siège';
    try { const a = (await lookup('adresse', { q }))[0]; if (a) { pick = a; $('#sfAdr').value = a.label; } } catch (_) { }
  };
  const ty = $('#sfType'), fi = $('#sfFiche');
  ty.onchange = () => { fi.innerHTML = '<option value="">À choisir plus tard</option>' + (ty.value && typeof opFicheOptions === 'function' ? opFicheOptions(ty.value, '', '') : ''); };
  $('#sfNo').onclick = () => $('#siteForm').remove();
  $('#sfGo').onclick = () => siteCreate({ nom: $('#sfNom').value.trim(), adresse: $('#sfAdr').value.trim(), pick, siege: atSiege, typeOp: ty.value, fiche: fi.value, del: $('#sfDel').value, from: p.from });
  $('#siteForm').scrollIntoView({ behavior: 'smooth', block: 'start' }); $('#sfNom').focus();
}

async function siteCreate(o) {
  if (!o.nom) return toast('Donnez un nom au site');
  if (!o.adresse) return toast('Saisissez l\'adresse du site');
  const list = (await api('list').catch(() => ({}))).dossiers || [];
  const y = new Date().getFullYear(), pre = (S.entreprise.prefixe || 'DST') + '-' + y + '-';
  const nums = list.concat([D]).map(d => parseInt(String(d.ref || '').replace(pre, ''), 10)).filter(x => !isNaN(x));
  let tr;
  if (o.pick && o.pick.lat !== undefined && o.pick.label) {
    const a = o.pick, dep = (a.context || '').split(',')[0].trim() || CEE.depFromCP(a.cp);
    tr = { adresse: a.label, rue: a.rue, cp: a.cp, ville: a.ville, insee: a.insee, dep, lat: a.lat, lon: a.lon, cle: a.id, zone: CEE.zoneOf(dep) || '' };
    tr.geoFor = siteAdr(tr);
  } else if (o.pick && o.pick.adresse) tr = JSON.parse(JSON.stringify(o.pick));
  else tr = { adresse: o.adresse, cp: (o.adresse.match(/\b\d{5}\b/) || [''])[0], zone: '' };
  const fiche = String(o.fiche || '').split('|')[0];
  const del = findDel(o.del);
  const nd = {
    id: rid(16), ref: pre + String((nums.length ? Math.max(...nums) : 1000) + 1), createdAt: new Date().toISOString(),
    groupe: mainIdOf(D), batiment: o.nom, typeOp: o.typeOp || '', secteur: '', fiche: fiche || '', ficheDetail: o.fiche && o.fiche.includes('|') ? o.fiche.split('|')[1] : '',
    typologie: '', client: JSON.parse(JSON.stringify(D.client || {})), travaux: tr, contact: {}, signataire: JSON.parse(JSON.stringify(D.signataire || {})),
    apporteur: D.apporteur || '', cells: [], materiel: {}, kwhManuel: '',
    fin: { primeRate: (D.fin || {}).primeRate ?? 20, costs: [], secs: [], ppPct: '', retMode: 'none', prixMWh: del.prixMWh ?? '', plancherPct: del.plancherPct ?? 50 },
    suivi: { steps: { qualif: { date: today() } }, prevals: [], cofrac: [] }, docs: {}, decl: { ndd: {}, devis: {} }, delegataire: o.del || '', be: D.be || ''
  };
  if (o.siege) nd.siteSiegeOk = true;
  if (typeof secteurOfFiche === 'function' && nd.fiche) nd.secteur = secteurOfFiche(nd.fiche);
  try { await api('save', { body: nd }); MD_LIST = null; toast((o.from ? 'Devis créé sur ' : 'Site créé : ') + o.nom + ' (' + nd.ref + ')'); SITES_GROUP = null; location.hash = `#/d/${nd.id}/${o.from && nd.fiche ? 'devis' : 'client'}`; }
  catch (e) { toast(e.message); }
}

// ---------- Suppressions ----------
async function siteDelete() {
  const nom = siteNameOf(D), cli = D.client.raison || 'le client';
  if (D.groupe) {
    if (!confirm(`Supprimer le dossier ${D.ref}${D.fiche ? ' (' + D.fiche + ')' : ''} du site « ${nom} » ?\nLa fiche client ${cli} et ses autres sites ne sont pas touchés. Récupérable 30 jours dans la Corbeille.`)) return;
    clearTimeout(saveT); saveT = null; const g = D.groupe;
    try { await api('delete', { q: { id: D.id }, body: {} }); MD_LIST = null; SITES_GROUP = null; toast('Dossier mis à la corbeille'); D = null; location.hash = `#/d/${g}/sites`; } catch (e) { toast(e.message); }
    return;
  }
  // site porté par le dossier principal : on le copie dans la corbeille puis on le retire de la fiche client
  if (!confirm(`Retirer le site « ${nom} » (adresse, opération, devis, visite) de la fiche client ${cli} ?\nLa fiche client et ses autres sites sont conservés. Une copie du site va dans la Corbeille (récupérable 30 jours).`)) return;
  clearTimeout(saveT); saveT = null;
  try {
    const copy = JSON.parse(JSON.stringify(D)); copy.id = rid(16); copy.groupe = D.id; copy.ref = D.ref + '-S'; copy.batiment = copy.batiment || nom;
    await api('save', { body: copy }); await api('delete', { q: { id: copy.id }, body: {} });
    ['ficheDetail', 'devis', 'pac', 'elec', 'prec', 'vt', 'kwhManuel', 'siteSiegeOk'].forEach(k => delete D[k]);
    Object.assign(D, { travaux: {}, fiche: '', secteur: '', typeOp: '', typologie: '', batiment: '', cells: [], materiel: {}, contact: {} });
    await api('save', { body: D }); MD_LIST = null; SITES_GROUP = null; toast('Site retiré de la fiche client (copie dans la Corbeille)'); location.hash = `#/d/${D.id}/sites`;
  } catch (e) { toast(e.message); }
}
async function clientDelete() {
  const g = (await sitesGroup()).filter(d => d.id !== D.id), cli = D.client.raison || D.ref;
  if (!confirm(`Supprimer la fiche client « ${cli} » et ses ${g.length} dossier(s) de site ?\nTout part dans la Corbeille, récupérable 30 jours.`)) return;
  clearTimeout(saveT); saveT = null;
  try { for (const d of g) await api('delete', { q: { id: d.id }, body: {} }); await api('delete', { q: { id: D.id }, body: {} }); toast('Fiche client et sites mis à la corbeille'); D = null; MD_LIST = null; SITES_GROUP = null; location.hash = '#/'; } catch (e) { toast(e.message); }
}

// ---------- Liste des dossiers : modifier / supprimer depuis la liste ----------
if (typeof renderHome === 'function') {
  const _homeSites = renderHome;
  renderHome = async function () {
    await _homeSites.apply(this, arguments);
    try { homeActions(); } catch (e) { console.error(e); }
  };
}
function homeActions() {
  if (typeof isStaff === 'function' && !isStaff()) return;
  homeTree();
  $$('#rows tr[data-q]').forEach(tr => {
    if (tr.querySelector('.hact')) return;
    const id = ((tr.getAttribute('onclick') || '').match(/#\/d\/([^/]+)\//) || [])[1]; if (!id) return;
    const d = (typeof LIST !== 'undefined' ? LIST : []).find(x => x.id === id); if (!d) return;
    const mid = d.groupe || d.id;
    const sub = tr.querySelector('td .small.muted'); if (sub && d.batiment && !tr.classList.contains('site-row')) sub.insertAdjacentText('beforeend', ', ' + d.batiment);
    const td = tr.lastElementChild;
    td.insertAdjacentHTML('beforeend', `<span class="hact">
      <a class="btn s" href="#/d/${mid}/fiche" title="Modifier la fiche client">Modifier</a>
      ${typeof isAdm === 'function' && (typeof canP === 'function' ? canP('supprimer') : isAdm()) ? `<button class="btn s d" type="button" data-hdel="${esc(id)}" title="${d.groupe ? 'Supprimer ce dossier de site' : 'Supprimer ce dossier'}">Supprimer</button>` : ''}</span>`);
  });
  $$('[data-hdel]').forEach(b => b.onclick = async e => {
    e.stopPropagation(); e.preventDefault();
    const d = LIST.find(x => x.id === b.dataset.hdel); if (!d) return;
    const subs = LIST.filter(x => x.groupe === d.id), cli = (d.client || {}).raison || d.ref;
    const msg = d.groupe ? `Supprimer le dossier ${d.ref}${d.fiche ? ' (' + d.fiche + ')' : ''}${d.batiment ? ', site « ' + d.batiment + ' »' : ''} de ${cli} ?\nLa fiche client et ses autres sites ne sont pas touchés.`
      : subs.length ? `Supprimer la fiche client « ${cli} » et ses ${subs.length} autre(s) dossier(s) de site ?` : `Supprimer le dossier ${d.ref} de « ${cli} » ?`;
    if (!confirm(msg + '\nTout part dans la Corbeille, récupérable 30 jours.')) return;
    try {
      if (!d.groupe) for (const x of subs) await api('delete', { q: { id: x.id }, body: {} });
      await api('delete', { q: { id: d.id }, body: {} });
      toast('Mis à la corbeille'); MD_LIST = null; SITES_GROUP = null; renderHome();
    } catch (err) { toast(err.message); }
  });
}

// Chaque fiche client est suivie de ses sites et dossiers, en lignes décalées
function homeTree() {
  const rows = $$('#rows tr[data-q]'), idOf = tr => ((tr.getAttribute('onclick') || '').match(/#\/d\/([^/]+)\//) || [])[1];
  const byId = {}; rows.forEach(tr => { const id = idOf(tr); if (id) byId[id] = tr; });
  const L = typeof LIST !== 'undefined' ? LIST : [];
  const mains = L.filter(d => !d.groupe && byId[d.id]);
  mains.forEach(m => {
    const subs = L.filter(d => d.groupe === m.id && byId[d.id]).sort((a, b) => siteNameOf(a).localeCompare(siteNameOf(b)) || String(a.ref).localeCompare(String(b.ref)));
    const mtr = byId[m.id]; if (!subs.length && ownSite(m)) return;
    mtr.classList.add('cli-row');
    if (!ownSite(m)) {
      const f = mtr.children[1]; if (f) f.innerHTML = `<span class="pill i">Fiche client</span><div class="small muted">${subs.length} dossier${subs.length > 1 ? 's' : ''} de site</div>`;
      mtr.setAttribute('onclick', `location.hash='#/d/${m.id}/sites'`);
      [2, 3, 4, 5, 6].forEach(i => { const c = mtr.children[i]; if (c) c.innerHTML = i === 2 ? '<span class="small muted">voir les sites</span>' : ''; });
      const b = mtr.querySelector('td:first-child .pill'); if (b) b.remove();
    }
    let after = mtr;
    subs.forEach(d => {
      const tr = byId[d.id]; tr.classList.add('site-row');
      const c0 = tr.children[0];
      if (c0 && !c0.querySelector('.site-lab')) c0.innerHTML = `<div class="site-lab"><span class="muted">↳</span> <a class="rowlink" href="#/d/${d.id}/client"><b>${esc(siteNameOf(d))}</b></a></div><div class="small muted">${esc(d.ref || '')}${d.travaux && d.travaux.ville ? ', ' + esc(d.travaux.ville) : ''}</div>`;
      after.insertAdjacentElement('afterend', tr); after = tr;
    });
  });
  // groupes de phase vidés par le regroupement
  $$('#rows tr.grp').forEach(g => { const n = g.nextElementSibling; if (!n || n.classList.contains('grp')) g.remove(); });
}
document.head.insertAdjacentHTML('beforeend', `<style>
#rows tr.site-row td:first-child{padding-left:var(--space-8)}
.hact{display:inline-flex;flex-wrap:wrap;gap:var(--space-1);margin-left:var(--space-2);justify-content:flex-end;vertical-align:middle}
#rows tr.site-row td{background:var(--color-paper);font-size:.95em}
#rows tr.cli-row td{border-top:2px solid var(--color-rule)}
</style>`);

// ---------- Corbeille : sélection multiple, restaurer ou effacer en lot ----------
if (typeof renderTrash === 'function') {
  const _trashSites = renderTrash;
  renderTrash = async function () {
    await _trashSites.apply(this, arguments);
    const tb = $('#app table.ledger'); if (!tb) return;
    const rows = [...tb.querySelectorAll('tbody tr')].filter(tr => tr.querySelector('[data-rs]'));
    tb.querySelector('thead tr').insertAdjacentHTML('afterbegin', '<th style="width:36px"><input type="checkbox" id="trAll" aria-label="Tout sélectionner" style="width:auto"></th>');
    rows.forEach(tr => tr.insertAdjacentHTML('afterbegin', `<td><input type="checkbox" class="trSel" value="${esc(tr.querySelector('[data-rs]').dataset.rs)}" aria-label="Sélectionner" style="width:auto"></td>`));
    tb.insertAdjacentHTML('beforebegin', `<div class="row" id="trBar" style="gap:8px;align-items:center;margin:8px 0"><span class="small muted" id="trN">Aucun dossier sélectionné</span>
      <button class="btn s" type="button" id="trSelAll">Tout sélectionner</button><button class="btn s" type="button" id="trRs" disabled>Restaurer la sélection</button><button class="btn s d" type="button" id="trPg" disabled>Effacer définitivement la sélection</button></div>`);
    const sel = () => $$('.trSel:checked').map(x => x.value);
    const upd = () => { const n = sel().length; $('#trN').textContent = n ? `${n} dossier${n > 1 ? 's' : ''} sélectionné${n > 1 ? 's' : ''}` : 'Aucun dossier sélectionné'; $('#trRs').disabled = $('#trPg').disabled = !n; $('#trAll').checked = n && n === rows.length; $('#trAll').indeterminate = n > 0 && n < rows.length; $('#trSelAll').textContent = n === rows.length ? 'Tout désélectionner' : 'Tout sélectionner'; };
    $$('.trSel').forEach(c => c.onchange = upd);
    const all = v => { $$('.trSel').forEach(c => c.checked = v); upd(); };
    $('#trAll').onchange = e => all(e.target.checked);
    $('#trSelAll').onclick = () => all(sel().length !== rows.length);
    const run = async (act, label) => {
      const ids = sel(); let ok = 0;
      for (const id of ids) { try { await api(act, { q: { id }, body: {} }); ok++; } catch (e) { toast(e.message); } }
      toast(`${ok} dossier${ok > 1 ? 's' : ''} ${label}`); renderTrash();
    };
    $('#trRs').onclick = () => run('restore', 'restauré(s)');
    $('#trPg').onclick = () => { const n = sel().length; if (confirm(`Effacer définitivement ${n} dossier${n > 1 ? 's' : ''} ? Cette action ne peut pas être annulée.`)) run('purge', 'effacé(s) définitivement'); };
  };
}
