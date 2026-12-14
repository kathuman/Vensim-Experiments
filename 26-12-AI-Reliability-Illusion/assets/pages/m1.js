{
  const T = RI.T, o = RIM.run({}, 'baseline');
  let real = false;
  const Tm = () => real ? 32 : 9.9;
  const k1 = document.getElementById('k1'), k2 = document.getElementById('k2');
  const c1 = RI.chart(document.getElementById('f1'), {
    series: [
      { src: 'm', k: 'R', c: 'var(--c3)', w: 2 },
      { src: 'm', k: 'PR', c: 'var(--c1)', w: 2.8 },
      { src: 'm', k: 'AR', c: 'var(--c2)', w: 2.8, hide: () => !real }
    ],
    band: { src: 'm', a: 'PR', b: 'AR', hide: () => !real }, gapLabel: 'Δ', T: Tm,
    shocks: RI.shocksOf(() => ({})), aria: T.s.PR
  });
  const c2 = RI.chart(document.getElementById('f2'), {
    series: [
      { src: 'm', k: 'D', c: 'var(--c5)', w: 2.4 },
      { src: 'm', k: 'L', c: 'var(--c2)', w: 2.4, hide: () => !real }
    ],
    y: 'auto', T: Tm, shocks: RI.shocksOf(() => ({})), aria: T.s.D
  });
  const title = document.getElementById('dash-title'), t0 = title.textContent;
  const btn = document.getElementById('reveal');
  function draw() {
    RI.key(k1, real ? [['var(--c1)', T.s.PR], ['var(--c2)', T.s.AR], ['var(--c3)', T.s.R]] : [['var(--c1)', T.s.PR], ['var(--c3)', T.s.R]]);
    RI.key(k2, real ? [['var(--c5)', T.s.D], ['var(--c2)', T.s.L]] : [['var(--c5)', T.s.D]]);
    document.getElementById('ct2').textContent = real ? T.s.D + ' · ' + T.s.L : T.s.D;
    title.textContent = real ? title.dataset.real : t0;
    btn.textContent = real ? T.ui.hide : T.ui.reveal;
    c1({ m: o }); c2({ m: o });
  }
  window.riReveal = () => { real = true; btn.hidden = false; draw(); };
  btn.addEventListener('click', () => { real = !real; draw(); });
  document.getElementById('n1').textContent = T.ui.shockNote;
  draw();
}
