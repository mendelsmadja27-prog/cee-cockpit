/* Degrés-jours unifiés (DJU) du site : calculés sur 10 ans à l'adresse des travaux (Open-Meteo, réanalyse ERA5),
   base 18 °C, méthode COSTIC (référence des professionnels du chauffage), avec la méthode météo en complément. */
(function () {
  const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  let BUSY = '';
  const keyOf = t => t && t.lat && t.lon ? (+t.lat).toFixed(2) + '|' + (+t.lon).toFixed(2) + '|' + (t.tbase !== undefined && t.tbase !== '' && isFinite(+t.tbase) ? +t.tbase : '') : '';

  async function djuCheck(force) {
    const t = D && D.travaux, key = keyOf(t); if (!key) return;
    if (!force && t.dju && t.dju.key === key && t.dju.at && Date.now() - new Date(t.dju.at).getTime() < 30 * 864e5) return;
    if (BUSY === key) return; BUSY = key;
    try {
      const r = await lookup('dju', { lat: t.lat, lon: t.lon, base: 18, tbase: t.tbase !== undefined && t.tbase !== '' && isFinite(+t.tbase) ? +t.tbase : '' });
      t.dju = Object.assign(r, { key, at: new Date().toISOString().slice(0, 10) }); delete t.djuErr;
      dirtyD();
    } catch (e) { t.djuErr = String(e.message || e); }
    finally { BUSY = ''; if (D && D.travaux === t) djuPut(true); }
  }

  function djuCard(d) {
    const t = d.travaux || {}, j = t.dju, key = keyOf(t);
    const head = `<div class="row"><h2 style="flex:1">Degrés-jours unifiés (DJU)</h2>${key ? '<button class="btn s" type="button" id="djuRe">Actualiser</button>' : ''}</div>`;
    if (!key) return `<div class="card" id="djuCard">${head}<div class="alert info small">Renseignez l'adresse du site pour calculer ses degrés-jours.</div></div>`;
    if (!j || j.key !== key) return `<div class="card" id="djuCard">${head}${t.djuErr ? `<div class="alert warn small" data-nogo="1">DJU indisponibles : ${esc(t.djuErr)}</div>` : '<p class="small muted">Calcul des degrés-jours sur les 10 dernières années…</p>'}</div>`;
    const an = j.annees || [], last = an[an.length - 1] || {}, sais = (j.saisons || [])[(j.saisons || []).length - 1];
    const min = an.reduce((m, o) => !m || o.costic < m.costic ? o : m, null), max = an.reduce((m, o) => !m || o.costic > m.costic ? o : m, null);
    const top = Math.max(1, ...(j.mois || []));
    return `<div class="card" id="djuCard">${head}
      <dl class="figs compact">
        <div><dt>Moyenne sur ${an.length} ans (${an.length ? an[0].an + '-' + last.an : ''})</dt><dd class="num">${fnum(j.moyenne)} DJU</dd></div>
        <div><dt>Année ${esc(last.an || '')}</dt><dd class="num">${fnum(last.costic || 0)} DJU</dd></div>
        ${sais ? `<div><dt>Saison de chauffe ${esc(sais.saison)} (1<sup>er</sup> oct. au 20 mai)</dt><dd class="num">${fnum(sais.costic)} DJU</dd></div>` : ''}
        ${j.enCours ? `<div><dt>${esc(j.enCours.an)} au ${esc(new Date(j.enCours.jusqua).toLocaleDateString('fr-FR'))}</dt><dd class="num">${fnum(j.enCours.costic)} DJU</dd></div>` : ''}
      </dl>
      <div class="dju-bars" role="img" aria-label="DJU moyens par mois : ${(j.mois || []).map((v, k) => MOIS[k] + ' ' + v).join(', ')}">
        ${(j.mois || []).map((v, k) => `<div class="dju-m"><div class="dju-c"><span class="dju-v num">${v ? fnum(v) : ''}</span><i style="height:${Math.round(100 * v / top)}%"></i></div><span class="dju-l" data-i="${MOIS[k][0].toUpperCase()}"><span>${MOIS[k]}</span></span></div>`).join('')}
      </div>
      <p class="small muted" style="margin:var(--space-1) 0 0">Moyenne mensuelle sur ${an.length} ans. Année la plus froide : ${esc(max ? max.an : '')} (${fnum(max ? max.costic : 0)} DJU), la plus douce : ${esc(min ? min.an : '')} (${fnum(min ? min.costic : 0)} DJU).</p>
      ${froidBloc(j, an)}
      <details style="margin-top:var(--space-3)"><summary class="small">Détail par année et méthode météo</summary>
        <table class="tbl small" style="margin-top:var(--space-2)"><thead><tr><th>Année</th><th class="r">DJU chauffage COSTIC</th><th class="r">DJU chauffage méthode météo</th><th class="r">DJU climatisation</th><th class="r">Minimale de l'année</th>${j.tbase != null ? `<th class="r">Jours à ${esc(j.tbase)} °C ou moins</th>` : ''}</tr></thead><tbody>
        ${an.slice().reverse().map(o => `<tr><td>${esc(o.an)}</td><td class="r num">${fnum(o.costic)}</td><td class="r num">${fnum(o.meteo)}</td><td class="r num">${fnum(o.froid)}</td><td class="r num">${o.tmin != null && o.tmin < 99 ? esc(String(o.tmin).replace('.', ',')) + ' °C' : '–'}</td>${j.tbase != null ? `<td class="r num">${(o.sousBase || []).length}</td>` : ''}</tr>`).join('')}
        <tr class="tot"><td>Moyenne</td><td class="r num">${fnum(j.moyenne)}</td><td class="r num">${fnum(j.moyenneMeteo)}</td><td class="r num">${fnum(j.moyenneFroid)}</td><td></td>${j.tbase != null ? '<td></td>' : ''}</tr>
        </tbody></table>
        ${(j.saisons || []).length ? `<p class="small" style="margin:var(--space-2) 0 0">Saisons de chauffe : ${j.saisons.map(s => esc(s.saison) + ' ' + fnum(s.costic)).join(', ')}.</p>` : ''}
      </details>
      <p class="small muted" style="margin-top:var(--space-2)">Base ${esc(j.base)} °C, méthode COSTIC. Températures journalières à l'adresse du site (${esc(j.source)}), calculées le ${esc(new Date(j.at).toLocaleDateString('fr-FR'))}.</p>
    </div>`;
  }

  const deg = v => String(v).replace('.', ',') + ' °C';
  const dfr = s => new Date(s).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  function froidBloc(j, an) {
    if (!an.length || an[0].tmin === undefined) return '';
    const coldest = an.reduce((m, o) => !m || o.tmin < m.tmin ? o : m, null);
    const moyMin = an.reduce((s, o) => s + o.tmin, 0) / an.length;
    if (j.tbase == null) return `<div class="dju-froid"><h3>Grands froids</h3><p class="small">Minimale la plus basse sur ${an.length} ans : <b>${deg(coldest.tmin)}</b> le ${esc(dfr(coldest.tminDate))}. Renseignez la température de base du site pour compter les jours où elle a été atteinte.</p></div>`;
    const jours = an.flatMap(o => o.sousBase || []), heures = an.reduce((s, o) => s + (o.heures || 0), 0), annees = an.filter(o => (o.sousBase || []).length).length;
    const ec = j.enCours && (j.enCours.sousBase || []).length ? j.enCours : null;
    return `<div class="dju-froid"><h3>Jours à la température de base (${deg(j.tbase)})</h3>
      <dl class="figs compact">
        <div><dt>Jours à ${deg(j.tbase)} ou moins sur ${an.length} ans</dt><dd class="num">${jours.length} jour${jours.length > 1 ? 's' : ''}</dd></div>
        <div><dt>Heures à ${deg(j.tbase)} ou moins</dt><dd class="num">${fnum(heures)} h</dd></div>
        <div><dt>Années concernées</dt><dd class="num">${annees} sur ${an.length}</dd></div>
        <div><dt>Minimale la plus basse</dt><dd class="num">${deg(coldest.tmin)}</dd></div>
      </dl>
      <p class="small" style="margin:var(--space-2) 0 0">${jours.length ? `Jours concernés : ${jours.map(x => esc(dfr(x.date)) + ' (' + deg(x.tmin) + ')').join(', ')}.` : `La température de base n'a pas été atteinte sur la période : la minimale la plus basse a été ${deg(coldest.tmin)} le ${esc(dfr(coldest.tminDate))}.`}
      ${ec ? ` En ${esc(ec.an)} : ${ec.sousBase.map(x => esc(dfr(x.date)) + ' (' + deg(x.tmin) + ')').join(', ')}, ${fnum(ec.heures || 0)} h.` : ''} Moyenne des minimales annuelles : ${deg(Math.round(moyMin * 10) / 10)}.</p>
    </div>`;
  }

  function djuPut(replace) {
    if (!D || curTab() !== 'client') { const o = $('#djuCard'); if (o && curTab() !== 'client') o.remove(); return; }
    const old = $('#djuCard'); if (old && !replace) return;
    const y = scrollY, h = djuCard(D);
    if (old) old.outerHTML = h;
    else { const q = $('#qpvCard'), adr = $('#qAdr'), host = q || (adr && adr.closest('.card')); if (host) host.insertAdjacentHTML('afterend', h); else { const tab = $('#tab'); if (!tab) return; tab.insertAdjacentHTML('beforeend', h); } }
    const re = $('#djuRe'); if (re) re.onclick = () => { if (D.travaux) { D.travaux.dju = null; delete D.travaux.djuErr; } djuPut(true); djuCheck(true); };
    scrollTo(0, y);
    const t = D.travaux || {}, key = keyOf(t);
    if (key && (!t.dju || t.dju.key !== key)) djuCheck();
  }
  window.djuPut = djuPut;
  // la température de base modifiée à la main relance le comptage des jours froids
  document.addEventListener('change', e => { if (e.target && e.target.matches && e.target.matches('[data-b="travaux.tbase"]')) setTimeout(() => djuPut(true), 300); });

  // s'accroche à l'affichage de la carte QPV, qui suit déjà les changements d'adresse du site
  const _qp = window.qpvPut;
  if (typeof _qp === 'function') window.qpvPut = qpvPut = function () { const r = _qp.apply(this, arguments); try { djuPut(arguments[0]); } catch (_) { } return r; };

  document.head.insertAdjacentHTML('beforeend', `<style>
.dju-froid{margin-top:var(--space-4);padding-top:var(--space-3);border-top:1px solid var(--color-rule-2)}
.dju-froid h3{margin:0 0 var(--space-2);font-size:15px}
.dju-bars{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:var(--space-1);margin-top:var(--space-4)}
.dju-m{display:flex;flex-direction:column;align-items:center;min-width:0}
.dju-c{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;width:100%;height:130px;border-bottom:1px solid var(--color-rule)}
.dju-c i{display:block;width:100%;max-width:34px;min-height:2px;background:var(--color-brand);border-radius:3px 3px 0 0}
.dju-v{font-size:11px;color:var(--color-ink-2);margin-bottom:2px}
.dju-l{font-size:11.5px;color:var(--color-muted);margin-top:var(--space-1);white-space:nowrap}
@media (max-width:40rem){.dju-v{display:none}.dju-l>span{display:none}.dju-l::before{content:attr(data-i)}}
</style>`);
})();
