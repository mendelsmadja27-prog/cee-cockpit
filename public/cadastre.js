/* Cadastre et bâtiments : vue aérienne IGN, parcelles (API Carto cadastre) et bâtiments (BD TOPO IGN) dans l'onglet Client & site */
(function () {
  const WMTS = (layer, fmt, style) => `https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=${layer}&STYLE=${style || 'normal'}&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&FORMAT=${fmt}`;
  let CACHE = { key: '', bats: [], parcelle: null }, MAP = null, LAYER = null, fitted = false, pT = null;
  const ll = polys => polys.map(p => p.map(r => r.map(c => [c[1], c[0]])));
  const m2 = x => CEE.fnum(x || 0, 0) + ' m²';
  const ref = p => `${p.section} ${p.numero}`;

  const origTab = tabClient;
  tabClient = function () { origTab(); try { inject(); } catch (e) { console.error(e); } };

  // la sélection cadastre appartient à une adresse : si l'adresse du site change (ou si elle venait du siège), on repart de zéro
  function cad() {
    const t = D.travaux, at = t.lat ? (+t.lat).toFixed(5) + '|' + (+t.lon).toFixed(5) : '';
    let c = t.cad;
    if (c && c.at !== at) {
      const far = (c.bats || []).some(b => b.c && Math.hypot((b.c[0] - t.lon) * 111320 * Math.cos(t.lat * Math.PI / 180), (b.c[1] - t.lat) * 110574) > 250);
      if (c.at || far || !(c.bats || []).length) c = null; else c.at = at;
    }
    if (!c) { c = t.cad = { sel: [], bats: [], parcelles: [], at }; CACHE.key = ''; }
    return c;
  }

  function inject() {
    const t = D.travaux; const two = document.querySelector('#tab .two'); if (!two) return;
    if (t.lat) cad();
    const card = document.createElement('div'); card.className = 'card'; card.id = 'cadCard';
    card.innerHTML = `<div class="row"><h2 style="flex:1">Cadastre et bâtiments</h2>${t.lat ? `<button class="btn s" id="cadReload">Actualiser</button><a class="btn s" href="/map.html?d=${encodeURIComponent(D.id)}" target="_blank">Plan de situation (impression)</a>` : ''}</div>
      ${t.lat ? `<p class="sub">Vue aérienne IGN. Clique sur un bâtiment pour l'ajouter ou le retirer du dossier. <span class="sw" style="background:var(--color-map-sel)"></span> <b>Rouge</b> : bâtiments retenus · <span class="sw" style="background:var(--color-map-cad)"></span> <b>jaune</b> : parcelles cadastrales correspondantes · blanc : autres bâtiments.</p>
      <div id="cadMap" style="height:460px;border-radius:8px;border:1px solid var(--line);background:var(--color-rule)"></div><div id="cadInfo" style="margin-top:10px"><p class="muted small">Chargement du cadastre…</p></div>`
      : '<p class="muted">Renseigne l\'adresse des travaux (recherche ci-dessus) pour afficher la parcelle et les bâtiments.</p>'}`;
    if (t.lat) two.parentNode.insertBefore(card, two); else { const col = two.firstElementChild; col.insertBefore(card, col.children[2] || null); }
    if (!t.lat) return;
    if (typeof L === 'undefined') { $('#cadInfo').innerHTML = '<div class="alert warn">La carte n\'a pas pu se charger (connexion à la bibliothèque cartographique).</div>'; return; }
    MAP = L.map('cadMap', { zoomControl: true, maxZoom: 20 }).setView([t.lat, t.lon], 18);
    const ortho = L.tileLayer(WMTS('ORTHOIMAGERY.ORTHOPHOTOS', 'image/jpeg'), { maxZoom: 20, maxNativeZoom: 19, attribution: '© IGN – Géoplateforme' }).addTo(MAP);
    const pci = L.tileLayer(WMTS('CADASTRALPARCELS.PARCELLAIRE_EXPRESS', 'image/png', 'PCI vecteur'), { maxZoom: 20, maxNativeZoom: 19, opacity: 0.7 });
    L.control.layers({ 'Photo aérienne': ortho }, { 'Plan cadastral (toutes les parcelles)': pci }, { collapsed: true }).addTo(MAP);
    LAYER = L.layerGroup().addTo(MAP); fitted = false;
    $('#cadReload').onclick = () => { CACHE.key = ''; load(true); };
    load(false);
  }

  async function load(force) {
    const t = D.travaux; const key = D.id + '|' + t.lat + '|' + t.lon;
    if (CACHE.key !== key || force) {
      try { const r = await lookup('batiments', { lon: t.lon, lat: t.lat, r: 160 }); CACHE = { key, bats: r.batiments || [], parcelle: r.parcelle }; }
      catch (e) { $('#cadInfo').innerHTML = `<div class="alert warn">Cadastre indisponible pour le moment : ${esc(e.message)}</div>`; return; }
    }
    const c = cad();
    if (!c.init || force) {
      if (!c.sel.length) {
        let pre = CACHE.bats.filter(b => b.inParcel || b.atPoint);
        if (!pre.length && CACHE.bats.length) pre = [CACHE.bats.slice().sort((a, b) => a.dist - b.dist)[0]];
        c.sel = pre.map(b => b.id);
      }
      c.parcelleAdresse = CACHE.parcelle ? { idu: CACHE.parcelle.idu, section: CACHE.parcelle.section, numero: CACHE.parcelle.numero, contenance: CACHE.parcelle.contenance } : null;
      c.init = true; syncSel(); await fetchParcels(); dirtyD();
    }
    draw();
  }

  function syncSel() {
    const c = cad();
    const byId = Object.fromEntries(CACHE.bats.map(b => [b.id, b]));
    c.bats = c.sel.map(id => byId[id] || (c.bats || []).find(b => b.id === id)).filter(Boolean)
      .map(b => ({ id: b.id, usage: b.usage, nature: b.nature, hauteur: b.hauteur, hFaitage: b.hFaitage, etages: b.etages, emprise: b.emprise, c: b.c, polys: b.polys }));
  }

  async function fetchParcels() {
    const c = cad(); const pts = c.bats.map(b => b.c).filter(Boolean);
    if (D.travaux.lon) pts.push([D.travaux.lon, D.travaux.lat]);
    if (!pts.length) { c.parcelles = []; return; }
    try { c.parcelles = await lookup('parcelles', { pts: pts.map(p => p[0].toFixed(7) + ',' + p[1].toFixed(7)).join(';') }); }
    catch (e) { /* garde les précédentes */ }
    D.travaux.refCadastrales = (c.parcelles || []).map(ref).join(', ');
  }

  function toggle(id) {
    const c = cad(); const i = c.sel.indexOf(id);
    if (i >= 0) c.sel.splice(i, 1); else c.sel.push(id);
    syncSel(); dirtyD(); draw();
    clearTimeout(pT); pT = setTimeout(async () => { await fetchParcels(); dirtyD(); draw(); }, 600);
  }

  function draw() {
    if (!MAP || !document.getElementById('cadMap')) return;
    const c = cad(); LAYER.clearLayers(); const sel = new Set(c.sel); const bounds = [];
    (c.parcelles || []).forEach(p => { const lyr = L.polygon(ll(p.polys), { color: tok('color-map-cad'), weight: 3, dashArray: '6 4', fill: false, interactive: false }).addTo(LAYER); lyr.bindTooltip(`Parcelle ${ref(p)} · ${m2(p.contenance)}`, { sticky: true }); bounds.push(lyr.getBounds()); });
    CACHE.bats.forEach(b => {
      const on = sel.has(b.id);
      const lyr = L.polygon(ll(b.polys), on ? { color: tok('color-map-sel'), weight: 3, fillColor: tok('color-map-sel'), fillOpacity: 0.28 } : { color: tok('color-surface'), weight: 1.2, fillColor: tok('color-surface'), fillOpacity: 0.08 }).addTo(LAYER);
      lyr.bindTooltip(`${esc(b.usage || b.nature || 'Bâtiment')} · emprise ${m2(b.emprise)}${b.hFaitage ? ' · H faîtage ≈ ' + CEE.fnum(b.hFaitage, 1) + ' m' : ''}${b.hauteur ? ' · H BD TOPO ' + CEE.fnum(b.hauteur, 1) + ' m' : ''}<br><i>${on ? 'cliquer pour retirer' : 'cliquer pour ajouter'}</i>`, { sticky: true });
      lyr.on('click', () => toggle(b.id));
      if (on) bounds.push(lyr.getBounds());
    });
    L.circleMarker([D.travaux.lat, D.travaux.lon], { radius: 6, color: tok('color-surface'), weight: 2, fillColor: tok('color-map-a'), fillOpacity: 1 }).bindTooltip('Adresse des travaux').addTo(LAYER);
    if (!fitted && bounds.length) { let b = bounds[0]; bounds.slice(1).forEach(x => b = b.extend(x)); MAP.fitBounds(b.pad(0.25), { maxZoom: 19 }); fitted = true; }
    info();
  }

  function info() {
    const c = cad(); const el = $('#cadInfo'); if (!el) return;
    const totE = c.bats.reduce((s, b) => s + (b.emprise || 0), 0);
    const totP = (c.parcelles || []).reduce((s, p) => s + (p.contenance || 0), 0);
    el.innerHTML = `
      <h3>Références cadastrales</h3>
      ${(c.parcelles || []).length ? `<table class="small"><thead><tr><th>Section</th><th>N°</th><th>Commune</th><th class="r">Contenance</th></tr></thead><tbody>${c.parcelles.map(p => `<tr><td>${esc(p.section)}</td><td>${esc(p.numero)}</td><td>${esc(p.commune || '')}</td><td class="r num">${m2(p.contenance)}</td></tr>`).join('')}<tr class="tot"><td colspan="3">Total</td><td class="r num">${m2(totP)}</td></tr></tbody></table>` : '<p class="muted small">Aucune parcelle trouvée.</p>'}
      ${(typeof isDestrat === 'function' ? isDestrat(D.fiche) : /^(BAT-TH-142|IND-BA-110)$/.test(D.fiche || '')) ? `<h3>Bâtiments retenus (${c.bats.length})</h3>` : ''}
      ${!(typeof isDestrat === 'function' ? isDestrat(D.fiche) : /^(BAT-TH-142|IND-BA-110)$/.test(D.fiche || '')) ? '' : c.bats.length ? `<table class="small"><thead><tr><th>#</th><th>Usage</th><th class="r">Emprise au sol</th><th class="r">H BD TOPO</th><th class="r">H faîtage estimée</th><th class="r">Étages</th></tr></thead><tbody>${c.bats.map((b, i) => `<tr><td>${i + 1}</td><td>${esc(b.usage || b.nature || '–')}</td><td class="r num">${m2(b.emprise)}</td><td class="r num">${b.hauteur != null ? CEE.fnum(b.hauteur, 1) + ' m' : '–'}</td><td class="r num">${b.hFaitage != null ? CEE.fnum(b.hFaitage, 1) + ' m' : '–'}</td><td class="r num">${b.etages ?? '–'}</td></tr>`).join('')}<tr class="tot"><td colspan="2">Total</td><td class="r num">${m2(totE)}</td><td colspan="3"></td></tr></tbody></table>
      <p class="small muted">Emprises calculées sur les contours BD TOPO ; hauteur de faîtage estimée = altitude maximale du toit − altitude minimale du sol. Ce sont des estimations pour le pré-audit : la VT les confirme.</p>
      <div class="row"><button class="btn s p" id="cadCells">Créer les cellules depuis ces bâtiments</button></div>` : '<p class="muted small">Clique sur un bâtiment de la carte pour le retenir.</p>'}`;
    const b = $('#cadCells'); if (b) b.onclick = makeCells;
  }

  function makeCells() {
    const c = cad(); if (!c.bats.length) return;
    if (D.cells.length && !confirm(`Le dossier contient déjà ${D.cells.length} cellule(s). Ajouter ${c.bats.length} cellule(s) issues des bâtiments ?`)) return;
    c.bats.forEach((b, i) => {
      const cell = newCell(D.cells.length);
      Object.assign(cell, { nom: `Bâtiment ${i + 1}${b.usage ? ' – ' + b.usage : ''}`, surface: String(Math.round(b.emprise * 100) / 100), hFaitage: b.hFaitage != null ? String(b.hFaitage) : (b.hauteur != null ? String(b.hauteur) : ''), source: 'cadastre', batimentId: b.id, notes: 'Surface et hauteur estimées (BD TOPO IGN) : à confirmer en VT' });
      D.cells.push(cell);
    });
    dirtyD(); toast(`${c.bats.length} cellule(s) créée(s) : vérifie-les dans Technique & CEE`);
    location.hash = '#/d/' + D.id + '/technique';
  }
})();
