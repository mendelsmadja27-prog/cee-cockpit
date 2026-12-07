/* Charte graphique : logo et couleurs de l'entreprise (Paramètres), appliqués à l'outil et aux documents imprimés */
(function () {
  const DEF = { c1: '#2A5499', c2: '#96C550', c3: '#3972B5' };
  const ent = () => (typeof S !== 'undefined' && S && S.entreprise) || {};
  const cols = () => { const e = ent(); return { c1: e.couleur1 || DEF.c1, c2: e.couleur2 || DEF.c2, c3: e.couleur3 || DEF.c3 }; };
  const escA = s => String(s || '').replace(/"/g, '&quot;');

  function hexA(h, a) { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
  function apply() {
    const c = cols(), r = document.documentElement.style;
    r.setProperty('--brand', c.c1); r.setProperty('--brand-2', c.c3); r.setProperty('--green', c.c2);
    r.setProperty('--color-brand', c.c1); r.setProperty('--color-brand-2', c.c3); r.setProperty('--color-green', c.c2);
    r.setProperty('--brand-soft', hexA(c.c3, .1)); r.setProperty('--color-brand-soft', hexA(c.c3, .1)); r.setProperty('--green-soft', hexA(c.c2, .14));
    const b = document.querySelector('#top > b'); const e = ent();
    if (b) b.innerHTML = e.logo ? `<img src="${escA(e.logo)}" alt="${escA(e.nom)}"><span class="bt">Dossiers CEE</span>` : `<img src="/mark.png" alt="${escA(e.nom || 'Inertium')}" class="mark" width="192" height="36"><span class="bt">Dossiers CEE</span>`;
    const lg = document.querySelector('.login'); if (lg && !lg.querySelector('.brandmark')) lg.insertAdjacentHTML('afterbegin', `<div class="brandmark"><img src="${escA(e.logo || '/logo.png')}" alt="${escA(e.nom || 'Inertium')}"></div>`);
  }
  document.head.insertAdjacentHTML('beforeend', '<style>.top>b .mark{height:36px;width:auto}.top>b .bt{font-weight:700;color:var(--color-muted);font-size:13px;padding-left:var(--space-3);border-left:1px solid var(--color-rule)}.brandmark{text-align:center}.brandmark img{height:auto;width:200px;max-width:100%}</style>');
  window.__applyBrand = apply;
  apply();
  const wait = setInterval(() => { if (typeof S !== 'undefined' && S) { clearInterval(wait); apply(); } }, 200);

  // Paramètres : logo et couleurs
  if (typeof renderSettings === 'function') {
    const orig = renderSettings;
    renderSettings = function () {
      orig();
      const e = ent(), c = cols(); const h = document.querySelector('#app h1'); if (!h) return;
      h.insertAdjacentHTML('afterend', `<div class="card" id="brandCard"><h2>Logo et couleurs</h2><p class="sub">Le logo s'affiche dans la barre du haut et sur les documents imprimés (ordre de mission, pré-dimensionnement, synthèses). PNG ou SVG sur fond transparent de préférence.</p>
        <div class="row" style="align-items:flex-start;gap:20px">
          <div style="min-width:220px"><div style="border:1px dashed var(--line);border-radius:12px;padding:14px;min-height:80px;display:flex;align-items:center;justify-content:center;background:var(--card)"><img src="${escA(e.logo || '/logo.png')}" style="max-height:70px;max-width:200px" alt=""></div>
          <div class="row" style="margin-top:8px"><label class="btn s p">Choisir le logo<input type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp" id="logoIn" class="hide"></label>${e.logo ? '<button class="btn s d" id="logoDel">Retirer</button>' : ''}</div></div>
          <div class="grid g3" style="flex:1">
            <label class="f">Couleur principale<input type="color" id="c1" value="${c.c1}" style="height:42px;padding:4px"></label>
            <label class="f">Couleur d'accent<input type="color" id="c2" value="${c.c2}" style="height:42px;padding:4px"></label>
            <label class="f">Couleur secondaire<input type="color" id="c3" value="${c.c3}" style="height:42px;padding:4px"></label>
            <div style="display:flex;align-items:end"><button class="btn s" id="cReset">Couleurs Inertium</button></div>
          </div></div></div>`);
      const setC = () => { S.entreprise.couleur1 = $('#c1').value; S.entreprise.couleur2 = $('#c2').value; S.entreprise.couleur3 = $('#c3').value; dirtyS(); apply(); };
      ['#c1', '#c2', '#c3'].forEach(id => $(id).oninput = setC);
      $('#cReset').onclick = () => { $('#c1').value = DEF.c1; $('#c2').value = DEF.c2; $('#c3').value = DEF.c3; setC(); };
      if ($('#logoDel')) $('#logoDel').onclick = () => { S.entreprise.logo = ''; dirtyS(); apply(); renderSettings(); };
      $('#logoIn').onchange = async ev => {
        const f = ev.target.files[0]; if (!f) return;
        let dataUrl = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(f); });
        if (!/svg/.test(f.type)) dataUrl = await new Promise(res => { const im = new Image(); im.onload = () => { const k = Math.min(1, 600 / im.width); const cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); res(cv.toDataURL('image/png')); }; im.src = dataUrl; });
        toast('Envoi du logo…');
        try { const r = await api('upload', { body: { dataUrl, name: 'logo-' + Date.now() + (/svg/.test(f.type) ? '.svg' : '.png'), dossierId: 'parametres' } }); S.entreprise.logo = r.url; dirtyS(); apply(); renderSettings(); toast('Logo enregistré'); }
        catch (err) { toast(err.message); }
      };
    };
  }

  // Documents imprimés : logo + couleurs de la charte
  window.__docTransform = html => {
    const e = ent(), c = cols();
    const css = `<style>
      body{font-family:Helvetica,Arial,sans-serif}
      h1{color:${c.c1};border-left:5px solid ${c.c2};padding-left:10px}
      h2{color:${c.c1};border-bottom:2px solid ${hexA(c.c2, .5)};padding-bottom:3px}
      .hd{border-bottom:3px solid ${c.c2}!important}
      th{background:${c.c1}!important}
      tr.tot td{background:${hexA(c.c2, .16)}!important}
      .pb{background:${c.c1};color:#fff;border:none;border-radius:8px;padding:8px 14px;font-weight:600;cursor:pointer}
      .brandlogo{max-height:76px;max-width:240px;display:block;margin-bottom:6px}
      .docfoot{margin-top:28px;padding-top:8px;border-top:2px solid ${c.c2};font-size:8.5pt;color:#647182;display:flex;justify-content:space-between}
    </style>`;
    html = html.replace('</style>', '</style>' + css);
    const isAttest = html.includes("ATTESTATION SUR L'HONNEUR");
    if (!isAttest) html = html.replace('<div class="hd"><div>', `<div class="hd"><div><img class="brandlogo" src="${escA(e.logo || location.origin + '/logo.png')}" alt="">`);
    if (!isAttest) html = html.replace('</body>', `<div class="docfoot"><span>${(e.nom || '').replace(/</g, '')}, ${(e.adresse || '').replace(/</g, '')}</span><span>${(e.tel || '').replace(/</g, '')}, ${(e.email || '').replace(/</g, '')}</span></div></body>`);
    return html;
  };
})();
