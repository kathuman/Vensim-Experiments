{
  const T = RI.T, o = RIM.run({}, 'baseline', { every: 4 });
  o.forEach(r => { r.out = r.D + r.F; });
  const sh = RI.shocksOf(() => ({}));
  const upd = RI.sfd(document.getElementById('sfd'));
  document.getElementById('ctA').textContent = T.s.L;
  RI.key(document.getElementById('kA'), [['var(--c2)', T.sfd.G], ['var(--c5)', T.sfd.D]]);
  const cA = RI.chart(document.getElementById('fA'), {
    series: [{ src: 'm', k: 'G', c: 'var(--c2)', w: 2.2, label: T.sfd.G }, { src: 'm', k: 'out', c: 'var(--c5)', w: 2.2, label: T.sfd.D }],
    y: [0, 12], shocks: sh, aria: T.s.G
  });
  document.getElementById('ctB').textContent = T.sfd.VR + ' · ' + T.sfd.AR;
  RI.key(document.getElementById('kB'), [['var(--c5)', T.s.VR], ['var(--c2)', T.s.AR], ['var(--c1)', T.s.PR]]);
  const cB = RI.chart(document.getElementById('fB'), {
    series: [{ src: 'm', k: 'VR', c: 'var(--c5)', w: 2.2 }, { src: 'm', k: 'AR', c: 'var(--c2)', w: 2.2 }, { src: 'm', k: 'PR', c: 'var(--c1)', w: 1.6, dash: 1 }],
    shocks: sh, aria: T.s.VR
  });
  cA({ m: o }, 0); cB({ m: o }, 0);
  document.getElementById('nA').textContent = T.ui.shockNote;
  RI.scrubber(document.getElementById('scrub'), 32, t => { upd(RI.nearest(o, t)); cA.cursor(t); cB.cursor(t); });
}
