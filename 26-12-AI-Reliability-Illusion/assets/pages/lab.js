{
  const T = RI.T, DEF = RIM.DEF;
  let p = { ...DEF }, sc = 'baseline';
  // read state from the link: ?scenario=governor&p=cS:0.5,t1:6
  try {
    const q = new URLSearchParams(location.search);
    if (['baseline', 'audit', 'governor'].includes(q.get('scenario'))) sc = q.get('scenario');
    (q.get('p') || '').split(',').forEach(kv => { const [k, v] = kv.split(':'); if (k in DEF && isFinite(+v)) p[k] = +v; });
  } catch (e) {}
  const sliders = [];
  const syncScen = RI.scenarioSwitch(document.getElementById('scen'), () => sc, v => { sc = v; upd(); });
  const quick = document.getElementById('quick');
  ['cS', 'dJ', 'tH', 'Ltol'].forEach(k => sliders.push(RI.slider(quick, k, () => p[k], v => { p[k] = v; upd(); })));
  const groups = document.getElementById('groups');
  Object.entries(RIM.GROUPS).forEach(([g, keys]) => {
    const d = RI.el('details'); d.appendChild(RI.el('summary', {}, RI.esc(T.groups[g])));
    keys.forEach(k => sliders.push(RI.slider(d, k, () => p[k], v => { p[k] = v; upd(); })));
    groups.appendChild(d);
  });
  const btn = (id, label, fn) => { const b = document.getElementById(id); b.textContent = label; b.onclick = fn; };
  btn('reset', T.ui.reset, () => { p = { ...DEF }; sliders.forEach(s => s.sync()); upd(); });
  btn('csv', T.ui.csv, () => { const o = RIM.run(p, sc); RI.csv(o.map(r => ({ t: r.t, reliance: r.R, perceived: r.PR, actual: r.AR, visible: r.VR, judgment: r.J, hidden_errors: r.L, detected: r.D, generated: r.G, homogeneity: r.H, amplification: r.amp, disruption: r.X, ceiling: r.ceil })), `reliability-illusion-${sc}.csv`); });
  const link = () => { const diff = Object.keys(DEF).filter(k => p[k] !== DEF[k]).map(k => `${k}:${p[k]}`).join(','); return location.origin + location.pathname + `?scenario=${sc}` + (diff ? `&p=${diff}` : ''); };
  btn('link', T.ui.link, () => { const u = link(); history.replaceState(null, '', u); (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => { document.getElementById('msg').textContent = T.ui.copied; }, () => { document.getElementById('msg').textContent = u; }); });

  const sh = RI.shocksOf(() => p);
  document.getElementById('ct1').textContent = T.s.PR + ' · ' + T.s.AR;
  RI.key(document.getElementById('k1'), [['var(--c1)', T.s.PR], ['var(--c2)', T.s.AR], ['var(--c5)', T.s.VR, true], ['var(--c3)', T.s.AR + ', ' + T.s.base, false, .6]]);
  const c1 = RI.chart(document.getElementById('f1'), {
    series: [{ src: 'b', k: 'AR', c: 'var(--c3)', w: 1.4, op: .6, label: T.s.AR + ' (' + T.s.base + ')', hide: () => same() }, { src: 'm', k: 'VR', c: 'var(--c5)', w: 1.4, dash: 1 }, { src: 'm', k: 'PR', c: 'var(--c1)', w: 2.6 }, { src: 'm', k: 'AR', c: 'var(--c2)', w: 2.6 }],
    band: { src: 'm', a: 'PR', b: 'AR' }, gapLabel: 'Δ', shocks: sh
  });
  document.getElementById('ct2').textContent = T.s.R + ' · ' + T.s.J;
  const k2 = document.getElementById('k2');
  const c2 = RI.chart(document.getElementById('f2'), { series: [{ src: 'm', k: 'R', c: 'var(--c3)', w: 2.2 }, { src: 'm', k: 'J', c: 'var(--c4)', w: 2.2 }, { src: 'm', k: 'H', c: 'var(--c5)', w: 1.4 }, { src: 'm', k: 'ceil', c: 'var(--c1)', w: 1.4, dash: 1, hide: () => sc !== 'governor' }], shocks: sh });
  document.getElementById('ct3').textContent = T.s.L + ' · ' + T.s.D;
  RI.key(document.getElementById('k3'), [['var(--c2)', T.s.L], ['var(--c5)', T.s.D], ['var(--c3)', T.s.G]]);
  const c3 = RI.chart(document.getElementById('f3'), { series: [{ src: 'm', k: 'L', c: 'var(--c2)', w: 2.4 }, { src: 'm', k: 'D', c: 'var(--c5)', w: 1.8 }, { src: 'm', k: 'G', c: 'var(--c3)', w: 1.4 }], y: 'auto', shocks: sh });
  document.getElementById('ct4').textContent = T.s.amp;
  RI.key(document.getElementById('k4'), [['var(--ink)', T.s.amp], ['var(--c3)', T.s.amp + ', ' + T.s.base, false, .6]]);
  const c4 = RI.chart(document.getElementById('f4'), { series: [{ src: 'b', k: 'amp', c: 'var(--c3)', w: 1.4, op: .6, label: T.s.amp + ' (' + T.s.base + ')', hide: () => same() }, { src: 'm', k: 'amp', c: 'var(--ink)', w: 2.4 }], y: 'auto', yFmt: v => '×' + RI.fmt(v, v % 1 ? 1 : 0), shocks: sh });
  const base = RIM.run({}, 'baseline');
  const same = () => sc === 'baseline' && Object.keys(DEF).every(k => p[k] === DEF[k]);
  function upd() {
    syncScen();
    sliders.forEach(s => { if (s.dataset.k === 'Ltol' || RIM.GROUPS.governor.includes(s.dataset.k)) s.classList.toggle('off', s.dataset.k === 'dA' ? sc === 'baseline' : sc !== 'governor'); });
    RI.key(k2, [['var(--c3)', T.s.R], ['var(--c4)', T.s.J], ['var(--c5)', T.s.H]].concat(sc === 'governor' ? [['var(--c1)', T.s.ceil, true]] : []));
    sliders.forEach(s => s.sync());
    const o = RIM.run(p, sc);
    RI.tiles(document.getElementById('tiles'), RIM.summary(o, p), same() ? null : RIM.summary(base), ['gap', 'low', 'peak', 'lowJ', 'rel']);
    const d = { m: o, b: base };
    c1(d); c2(d); c3(d); c4(d);
  }
  document.getElementById('note').textContent = T.ui.shockNote;
  upd();
}
