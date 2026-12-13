{
  const T = RI.T, NS = 'http://www.w3.org/2000/svg';
  // ---------- causal loop diagram ----------
  const box = document.getElementById('cld');
  const LBL = JSON.parse(box.dataset.labels);
  const N = { R: [520, 40], PR: [300, 160], O: [520, 215], H: [810, 190], S: [430, 320], J: [110, 320], DF: [620, 390], U: [910, 330], L: [870, 500], D: [600, 580], VR: [270, 470], X: [110, 590] };
  const LINKS = [
    ['PR', 'R', '+', .1], ['PR', 'S', '−', -.1], ['R', 'J', '−', .18], ['J', 'S', '+', .08], ['R', 'O', '+', 0], ['R', 'H', '+', .1],
    ['H', 'DF', '−', .1], ['S', 'DF', '+', .1], ['O', 'DF', '−', 0], ['DF', 'D', '+', 0], ['L', 'D', '+', .1], ['D', 'L', '−', .1],
    ['D', 'VR', '−', -.08], ['VR', 'PR', '+', -.08], ['D', 'U', '+', -.15], ['U', 'L', '+', -.12], ['R', 'L', '+', .05],
    ['H', 'X', '+', -.06], ['R', 'X', '+', .12], ['L', 'X', '+', -.2], ['X', 'PR', '−', -.12], ['X', 'J', '+', 0]
  ];
  const LOOPS = {
    R1: ['PR>S', 'S>DF', 'DF>D', 'D>VR', 'VR>PR'],
    R2: ['PR>R', 'R>J', 'J>S', 'S>DF', 'DF>D', 'D>VR', 'VR>PR'],
    R3: ['PR>R', 'R>H', 'H>DF', 'DF>D', 'D>VR', 'VR>PR'],
    R4: ['PR>R', 'R>O', 'O>DF', 'DF>D', 'D>VR', 'VR>PR'],
    R5: ['L>D', 'D>U', 'U>L'],
    B1: ['L>D', 'D>L'],
    B2: ['PR>R', 'R>L', 'L>D', 'D>VR', 'VR>PR'],
    B3: ['PR>R', 'R>X', 'X>PR'],
    B4: ['X>J', 'J>S', 'S>DF', 'DF>D', 'D>L', 'L>X']
  };
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 1000 660'); svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', Object.values(LBL).join(', '));
  box.appendChild(svg);
  const size = k => [LBL[k].length * 7.4 + 22, 32];
  const trim = (c, toward, k) => { const [w, h] = size(k); const dx = toward[0] - c[0], dy = toward[1] - c[1]; const t = Math.min((w / 2 + 6) / Math.abs(dx || 1e-9), (h / 2 + 6) / Math.abs(dy || 1e-9)); return [c[0] + dx * t, c[1] + dy * t]; };
  let h = `<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="context-stroke"/></marker></defs>`;
  LINKS.forEach(([a, b, s, bend]) => {
    const p0 = N[a], p2 = N[b], mx = (p0[0] + p2[0]) / 2, my = (p0[1] + p2[1]) / 2, dx = p2[0] - p0[0], dy = p2[1] - p0[1];
    const c = [mx - dy * bend, my + dx * bend];
    const s0 = trim(p0, c, a), s1 = trim(p2, c, b);
    const q = (t, i) => (1 - t) * (1 - t) * s0[i] + 2 * (1 - t) * t * c[i] + t * t * s1[i];
    const lx = q(.82, 0), ly = q(.82, 1);
    const nx = -(q(.86, 1) - q(.78, 1)), ny = q(.86, 0) - q(.78, 0), nl = Math.hypot(nx, ny) || 1;
    h += `<path class="lk" data-l="${a}>${b}" d="M${s0[0].toFixed(1)},${s0[1].toFixed(1)}Q${c[0].toFixed(1)},${c[1].toFixed(1)} ${s1[0].toFixed(1)},${s1[1].toFixed(1)}" marker-end="url(#ah)"/>`;
    h += `<text class="pol" data-l="${a}>${b}" x="${(lx + nx / nl * 12).toFixed(1)}" y="${(ly + ny / nl * 12 + 5).toFixed(1)}" text-anchor="middle">${s}</text>`;
  });
  for (const k in N) { const [w, hh] = size(k); h += `<g class="nd" data-n="${k}"><rect x="${N[k][0] - w / 2}" y="${N[k][1] - hh / 2}" width="${w}" height="${hh}" rx="15"/><text x="${N[k][0]}" y="${N[k][1] + 5}" text-anchor="middle">${RI.esc(LBL[k])}</text></g>`; }
  svg.innerHTML = h;
  const chips = document.querySelectorAll('#chips button');
  function pick(lp) {
    const set = new Set(LOOPS[lp] || []), nodes = new Set([...set].flatMap(l => l.split('>')));
    svg.querySelectorAll('[data-l]').forEach(e => e.classList.toggle('on', set.has(e.dataset.l)));
    svg.querySelectorAll('.nd').forEach(e => e.classList.toggle('on', nodes.has(e.dataset.n)));
    chips.forEach(c => c.setAttribute('aria-pressed', c.dataset.loop === lp));
    document.querySelectorAll('#loopdesc [data-loop]').forEach(d => d.hidden = d.dataset.loop !== (lp || 'none'));
  }
  chips.forEach(c => c.addEventListener('click', () => pick(c.getAttribute('aria-pressed') === 'true' ? null : c.dataset.loop)));
  pick(null);

  // ---------- loop knockout experiment ----------
  const OFF = { cS: 0, dJ: 0, tH: 1e9, kO: 0, kU: 0 };
  const boxes = [...document.querySelectorAll('#sw input')];
  const base = RIM.run({}, 'baseline'), bs = RIM.summary(base);
  RI.key(document.getElementById('k3'), [['var(--c1)', T.s.PR], ['var(--c2)', T.s.AR], ['var(--c3)', T.s.AR + ', ' + T.s.base, false, .6]]);
  const ch = RI.chart(document.getElementById('f3'), {
    series: [{ src: 'b', k: 'AR', c: 'var(--c3)', w: 1.4, op: .6, label: T.s.AR + ' (' + T.s.base + ')' }, { src: 'b', k: 'PR', c: 'var(--c3)', w: 1.4, op: .35, dash: 1, label: T.s.PR + ' (' + T.s.base + ')' },
      { src: 'm', k: 'PR', c: 'var(--c1)', w: 2.6 }, { src: 'm', k: 'AR', c: 'var(--c2)', w: 2.6 }],
    band: { src: 'm', a: 'PR', b: 'AR' }, gapLabel: 'Δ', shocks: RI.shocksOf(() => ({})), aria: T.s.PR + ' / ' + T.s.AR
  });
  function upd() {
    const p = {}; boxes.forEach(b => { if (b.checked) p[b.dataset.off] = OFF[b.dataset.off]; });
    const o = RIM.run(p, 'baseline');
    RI.tiles(document.getElementById('t3'), RIM.summary(o, p), Object.keys(p).length ? bs : null, ['gap', 'low', 'peak', 'lowJ']);
    ch({ m: o, b: base });
  }
  boxes.forEach(b => b.addEventListener('change', upd));
  document.getElementById('all').onclick = () => { boxes.forEach(b => b.checked = true); upd(); };
  document.getElementById('none').onclick = () => { boxes.forEach(b => b.checked = false); upd(); };
  document.getElementById('n3').textContent = T.ui.shockNote;
  upd();
}
