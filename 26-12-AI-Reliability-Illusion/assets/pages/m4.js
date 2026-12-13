{
  const T = RI.T, D = RIM.DEF;
  // window of vulnerability: no shocks
  const calm = RIM.run({ shock: 0 }, 'baseline');
  calm.forEach(r => { r.cf = 1 + D.aC * r.C; r.ef = 1 + D.aL * r.L / D.Lref; });
  const kW = document.getElementById('kW');
  RI.key(kW, [['var(--ink)', T.s.amp], ['var(--c5)', kW.dataset.cf], ['var(--c2)', kW.dataset.ef]]);
  RI.chart(document.getElementById('fW'), {
    series: [{ src: 'm', k: 'cf', c: 'var(--c5)', w: 1.8, label: kW.dataset.cf }, { src: 'm', k: 'ef', c: 'var(--c2)', w: 1.8, label: kW.dataset.ef }, { src: 'm', k: 'amp', c: 'var(--ink)', w: 3, label: T.s.amp }],
    y: 'auto', yFmt: v => '×' + RI.fmt(v, v % 1 ? 1 : 0), aria: T.s.amp
  })({ m: calm });

  // experiment
  const p = { t1: 10, t2: 22, shock: 1 };
  const base = RIM.run({}, 'baseline'), bs = RIM.summary(base);
  const ctl = document.getElementById('ctl');
  const second = document.getElementById('second');
  RI.slider(ctl, 't1', () => p.t1, v => { p.t1 = v; upd(); }, { range: [1, 30, 0.5] });
  RI.slider(ctl, 'shock', () => p.shock, v => { p.shock = v; upd(); }, { range: [0.2, 2, 0.1] });
  ctl.appendChild(ctl.querySelector('.switch'));
  second.addEventListener('change', upd);
  const P = () => ({ t1: p.t1, t2: second.checked ? 22 : 999, shock: p.shock });
  document.getElementById('ctS1').textContent = T.s.PR + ' · ' + T.s.AR;
  RI.key(document.getElementById('kS1'), [['var(--c1)', T.s.PR], ['var(--c2)', T.s.AR]]);
  document.getElementById('ctS2').textContent = T.s.R + ' · ' + T.s.J;
  RI.key(document.getElementById('kS2'), [['var(--c3)', T.s.R], ['var(--c4)', T.s.J]]);
  const c1 = RI.chart(document.getElementById('fS1'), { series: [{ src: 'm', k: 'PR', c: 'var(--c1)', w: 2.4 }, { src: 'm', k: 'AR', c: 'var(--c2)', w: 2.4 }], band: { src: 'm', a: 'PR', b: 'AR' }, shocks: RI.shocksOf(P) });
  const c2 = RI.chart(document.getElementById('fS2'), { series: [{ src: 'm', k: 'R', c: 'var(--c3)', w: 2.2 }, { src: 'm', k: 'J', c: 'var(--c4)', w: 2.2 }], shocks: RI.shocksOf(P) });
  function upd() {
    const q = P(), o = RIM.run(q, 'baseline');
    RI.tiles(document.getElementById('tS'), RIM.summary(o, q), bs, ['peak', 'low', 'lowJ', 'gap']);
    c1({ m: o }); c2({ m: o });
  }
  document.getElementById('nS').textContent = T.ui.shockNote;
  upd();
}
