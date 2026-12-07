/* ---------- Température extérieure de base (NF P52-612/CN) et zone climatique depuis l'adresse ----------
   Base du département de 0 à 200 m, puis correction d'altitude par zone A à I.
   La correction « bord de mer » (sites à moins de 25 km de la mer) n'est pas appliquée. */
const TB_DEP = { '01': -10, '02': -7, '03': -8, '04': -8, '05': -10, '06': -5, '07': -6, '08': -10, '09': -5, '10': -10, '11': -5, '12': -8, '13': -5, '14': -7, '15': -8, '16': -5, '17': -5, '18': -7, '19': -8, '20': -2, '2A': -2, '2B': -2, '21': -10, '22': -4, '23': -8, '24': -5, '25': -12, '26': -6, '27': -7, '28': -7, '29': -4, '30': -5, '31': -5, '32': -5, '33': -5, '34': -5, '35': -5, '36': -7, '37': -7, '38': -10, '39': -10, '40': -5, '41': -7, '42': -10, '43': -8, '44': -5, '45': -7, '46': -6, '47': -5, '48': -8, '49': -7, '50': -4, '51': -10, '52': -12, '53': -7, '54': -15, '55': -12, '56': -4, '57': -15, '58': -10, '59': -9, '60': -7, '61': -7, '62': -9, '63': -8, '64': -5, '65': -5, '66': -5, '67': -15, '68': -15, '69': -10, '70': -12, '71': -10, '72': -7, '73': -10, '74': -10, '75': -5, '76': -7, '77': -7, '78': -7, '79': -7, '80': -9, '81': -5, '82': -5, '83': -5, '84': -6, '85': -5, '86': -7, '87': -8, '88': -15, '89': -10, '90': -15, '91': -7, '92': -7, '93': -7, '94': -7, '95': -7 };
// par tranche de 200 m : 0-200, 201-400, 401-600, ...
const TB_ALT = {
  A: [-2, -4, -6, -8, -10, -12, -14, -16, -18, -20], B: [-4, -5, -6, -7, -8, -9, -10], C: [-5, -6, -7, -8, -9, -10, -11, -12, -13, -14, -15],
  D: [-7, -8, -9, -11, -13, -14, -15], E: [-8, -9, -11, -13, -15, -17, -19, -21, -23, -25, -27], F: [-9, -10, -11, -12, -13],
  G: [-10, -11, -13, -14, -17, -19, -21, -23, -24, -25, -29], H: [-12, -13, -15, -17, -19, -21, -23, -24], I: [-15, -15, -19, -21, -23, -24, -25]
};
const TB_ZONE = { '-2': 'A', '-4': 'B', '-5': 'C', '-6': 'C1', '-7': 'D', '-8': 'E', '-9': 'F', '-10': 'G', '-12': 'H', '-15': 'I' };
TB_ALT.C1 = TB_ALT.C.map(x => x - 1); // départements à -6 °C : table C décalée d'un degré
function tbaseOf(dep, alt) {
  dep = String(dep || '').toUpperCase(); const b = TB_DEP[dep]; if (b === undefined) return null;
  const z = TB_ZONE[String(b)], row = TB_ALT[z], a = Math.min(3000, Math.max(0, Math.round(n(alt) || 0)));
  const i = a <= 200 ? 0 : Math.ceil((a - 200) / 200);
  const v = i < row.length ? row[i] : row[row.length - 1] - Math.round((a - row.length * 200) / 100);
  return { tbase: v, base: b, zone: z.replace('1', ''), alt: a };
}
function majSite(d) {
  const t = d.travaux = d.travaux || {};
  const dep = t.dep || CEE.depFromCP(t.cp || ''); if (!dep) return false;
  let ch = false;
  if (!t.dep) { t.dep = dep; ch = true; }
  const z = CEE.zoneOf(dep); if (z && t.zone !== z && !t.zoneManuelle) { t.zone = z; ch = true; }
  const r = tbaseOf(dep, t.altitude);
  if (r && !t.tbaseManuelle && String(t.tbase) !== String(r.tbase)) { t.tbase = String(r.tbase); ch = true; }
  if (d.pac && d.pac.site && (d.pac.site.tbase === '' || d.pac.site.tbase == null || d.pac.site.tbaseAuto) && t.tbase !== undefined && d.pac.site.tbase !== t.tbase) { d.pac.site.tbase = t.tbase; d.pac.site.tbaseAuto = true; ch = true; }
  return ch;
}

// adresse choisie dans la recherche : zone et Tbase recalculées une fois l'altitude connue
const _applyAddress_tb = applyAddress;
applyAddress = async function (a) { D.travaux.dep = ''; await _applyAddress_tb(a); if (majSite(D)) { dirtyD(); if (curTab() === 'client') rerender(); } };

// code postal ou altitude tapés à la main
document.addEventListener('change', e => {
  const p = e.target && e.target.dataset && e.target.dataset.b; if (!p || !D) return;
  if (p === 'travaux.cp') { D.travaux.dep = ''; if (majSite(D)) { dirtyD(); rerenderKeepFocus(); } }
  else if (p === 'travaux.altitude') { if (majSite(D)) { dirtyD(); rerenderKeepFocus(); } }
  else if (p === 'travaux.zone') { D.travaux.zoneManuelle = !!e.target.value; dirtyD(); }
  else if (p === 'travaux.tbase') { D.travaux.tbaseManuelle = e.target.value !== ''; if (!D.travaux.tbaseManuelle) majSite(D); dirtyD(); rerenderKeepFocus(); }
});

// champ Tbase dans Client & site, à côté de la zone et de l'altitude
const _tabClient_tb = tabClient;
tabClient = function () {
  if (D && majSite(D)) dirtyD();
  const r = _tabClient_tb.apply(this, arguments);
  const alt = document.querySelector('[data-b="travaux.altitude"]'), t = D.travaux || {};
  if (alt && !document.querySelector('[data-b="travaux.tbase"]')) {
    const info = tbaseOf(t.dep || CEE.depFromCP(t.cp || ''), t.altitude);
    const lab = document.createElement('label'); lab.className = 'f';
    lab.innerHTML = `Température extérieure de base (°C)<input data-b="travaux.tbase" inputmode="decimal" value="${esc(t.tbase ?? '')}" placeholder="calculée depuis l'adresse"><span class="small muted">${info ? `Département ${esc(t.dep || '')} (${info.base} °C de 0 à 200 m), altitude ${fnum(info.alt)} m${t.tbaseManuelle ? ', valeur saisie à la main' : ''}. Hors correction bord de mer.` : 'Renseignez l\'adresse des travaux.'}</span>`;
    (alt.closest('label') || alt).insertAdjacentElement('afterend', lab);
    lab.querySelector('input').addEventListener('input', ev => { setP(D, 'travaux.tbase', ev.target.value); dirtyD(); });
  }
  return r;
};

// données du site PAC : Tbase reprise de l'adresse tant qu'elle n'est pas saisie à la main
const _siteOf_tb = siteOf;
siteOf = function (d) { const s = _siteOf_tb(d); const t = (d.travaux || {}).tbase; if ((s.tbase === '' || s.tbase == null) && t !== undefined && t !== '') { s.tbase = t; s.tbaseAuto = true; } return s; };
document.addEventListener('change', e => { if (e.target && e.target.id === 'psTb' && D && D.pac && D.pac.site) D.pac.site.tbaseAuto = e.target.value === ''; }, true);
