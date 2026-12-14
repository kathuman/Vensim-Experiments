{
  const T = RI.T, NS = 'http://www.w3.org/2000/svg', DEF = RIM.DEF;
  // parameters that act in the baseline and have a non-zero default
  const KEYS = ['kR', 'kRr', 'kT', 'a0', 'Dvis', 'eX', 'kJ', 'kX', 'dJ', 'tH', 'U0', 'kU', 'eU', 'env', 'O0', 'kO', 'cS', 'd0', 'wS', 'wV', 'Lref', 'Dref', 'aC', 'aL', 'kF', 'w_sh', 'shock'];
  const base = RIM.summary(RIM.run({}, 'baseline'));
  const tor = KEYS.map(k => {
    const lo = { [k]: DEF[k] * .75 }, hi = { [k]: DEF[k] * 1.25 };
    return { k, lo: RIM.summary(RIM.run(lo, 'baseline'), lo), hi: RIM.summary(RIM.run(hi, 'baseline'), hi) };
  });
  let metric = 'gap';
  const box = document.getElementById('tor');
  const svg = document.createElementNS(NS, 'svg'); box.appendChild(svg);
  function drawTor() {
    const rows = tor.map(r => ({ k: r.k, lo: r.lo[metric] - base[metric], hi: r.hi[metric] - base[metric] }))
      .sort((a, b) => Math.max(Math.abs(b.lo), Math.abs(b.hi)) - Math.max(Math.abs(a.lo), Math.abs(a.hi))).slice(0, 14);
    const W = box.clientWidth, H = box.clientHeight, ml = Math.min(240, W * .42), mr = 50, mt = 24, rh = (H - mt - 10) / rows.length;
    const m = Math.max(...rows.map(r => Math.max(Math.abs(r.lo), Math.abs(r.hi)))) || 1;
    const cx = ml + (W - ml - mr) / 2, sx = v => cx + v / m * (W - ml - mr) / 2;
    const d = metric === 'peak' ? 1 : 2;
    let h = `<line x1="${cx}" x2="${cx}" y1="${mt - 6}" y2="${H - 6}" stroke="var(--ink)"/><text x="${cx}" y="${mt - 10}" text-anchor="middle" style="fill:var(--ink);font-weight:600">${RI.fmt(base[metric], d)}</text>`;
    rows.forEach((r, i) => {
      const y = mt + i * rh, bh = rh * .36;
      h += `<text x="${ml - 8}" y="${y + rh / 2 + 4}" text-anchor="end" style="fill:var(--ink)">${RI.esc((T.p[r.k] || [r.k])[0])}</text>`;
      [['lo', 'var(--c1)', 0], ['hi', 'var(--c2)', 1]].forEach(([s, c, j]) => {
        const v = r[s], x = Math.min(cx, sx(v)), w = Math.abs(sx(v) - cx);
        h += `<rect x="${x}" y="${y + rh * .12 + j * bh}" width="${Math.max(1, w)}" height="${bh - 1}" fill="${c}"><title>${s === 'lo' ? '−25%' : '+25%'}: ${RI.fmt(base[metric] + v, d)}</title></rect>`;
      });
      const e = Math.max(r.lo, r.hi, 0);
      h += `<text x="${sx(e) + 5}" y="${y + rh / 2 + 4}" style="font-size:11.5px">${RI.fmt(Math.max(Math.abs(r.lo), Math.abs(r.hi)), d)}</text>`;
    });
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = h;
  }
  const chips = document.querySelectorAll('#metric button');
  chips.forEach(c => c.addEventListener('click', () => { metric = c.dataset.m; chips.forEach(b => b.setAttribute('aria-pressed', b === c)); drawTor(); }));
  chips[0].setAttribute('aria-pressed', 'true');
  new ResizeObserver(drawTor).observe(box);

  // Monte Carlo
  let seed = 20261212;
  const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const N = 300, runs = [], gaps = [];
  for (let i = 0; i < N; i++) {
    const q = {}; KEYS.forEach(k => { q[k] = DEF[k] * (0.75 + 0.5 * rnd()); });
    const o = RIM.run(q, 'baseline', { every: 13 }); runs.push(o); gaps.push(RIM.summary(o, q).gap);
  }
  const n = runs[0].length, pct = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
  const band = k => Array.from({ length: n }, (_, j) => { const v = runs.map(o => o[j][k]); return { t: runs[0][j].t, p05: pct(v, .05), p25: pct(v, .25), p50: pct(v, .5), p75: pct(v, .75), p95: pct(v, .95) }; });
  const bPR = band('PR'), bAR = band('AR');
  document.getElementById('mcPR').textContent = T.s.PR; document.getElementById('mcAR').textContent = T.s.AR;
  const mc = document.getElementById('mc'), msvg = document.createElementNS(NS, 'svg'); mc.appendChild(msvg);
  function drawMC() {
    const W = mc.clientWidth, H = mc.clientHeight, ml = 40, mr = 14, mt = 10, mb = 26;
    const X = t => ml + (W - ml - mr) * t / 32, Y = v => mt + (H - mt - mb) * (1 - v);
    let h = '';
    [0, .5, 1].forEach(v => h += `<line x1="${ml}" x2="${W - mr}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--rule)"/><text x="${ml - 6}" y="${Y(v) + 4}" text-anchor="end">${RI.fmt(v, v % 1 ? 1 : 0)}</text>`);
    for (let t = 0; t <= 32; t += W < 480 ? 8 : 4) h += `<text x="${X(t)}" y="${H - 7}" text-anchor="middle">${t === 0 ? RI.esc(T.year) + ' 0' : t}</text>`;
    [[10, .5], [22, .5]].forEach(([t, w]) => h += `<rect x="${X(t)}" y="${mt}" width="${X(t + w) - X(t)}" height="${H - mt - mb}" fill="var(--c2)" opacity=".1"/>`);
    const area = (b, lo, hi, c, op) => h += `<path d="M${b.map(r => X(r.t).toFixed(1) + ',' + Y(r[hi]).toFixed(1)).join('L')}L${b.slice().reverse().map(r => X(r.t).toFixed(1) + ',' + Y(r[lo]).toFixed(1)).join('L')}Z" fill="${c}" opacity="${op}"/>`;
    const line = (b, c) => h += `<path d="M${b.map(r => X(r.t).toFixed(1) + ',' + Y(r.p50).toFixed(1)).join('L')}" fill="none" stroke="${c}" stroke-width="2.4"/>`;
    area(bPR, 'p05', 'p95', 'var(--c1)', .12); area(bPR, 'p25', 'p75', 'var(--c1)', .2);
    area(bAR, 'p05', 'p95', 'var(--c2)', .12); area(bAR, 'p25', 'p75', 'var(--c2)', .22);
    line(bPR, 'var(--c1)'); line(bAR, 'var(--c2)');
    msvg.setAttribute('viewBox', `0 0 ${W} ${H}`); msvg.innerHTML = h;
  }
  new ResizeObserver(drawMC).observe(mc);
  const tx = document.getElementById('mcText');
  tx.textContent = tx.dataset.t.replace('{n}', Math.round(100 * gaps.filter(g => g > .3).length / N)).replace('{m}', RI.fmt(pct(gaps, .5)));
}
