{
  const T = RI.T, o = RIM.run({}, 'baseline');
  RI.key(document.getElementById('k0'), [['var(--c1)', T.s.PR], ['var(--c2)', T.s.AR]]);
  RI.chart(document.getElementById('f0'), {
    series: [{ src: 'm', k: 'PR', c: 'var(--c1)', w: 2.6 }, { src: 'm', k: 'AR', c: 'var(--c2)', w: 2.6 }],
    band: { src: 'm', a: 'PR', b: 'AR' }, shocks: RI.shocksOf(() => ({})), aria: T.s.PR + ' / ' + T.s.AR
  })({ m: o });
  document.getElementById('n0').textContent = T.ui.shockNote;
}
