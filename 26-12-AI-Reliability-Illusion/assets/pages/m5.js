{
  const T = RI.T, NS = 'http://www.w3.org/2000/svg';
  const base = RIM.run({}, 'baseline'), bs = RIM.summary(base);
  let sc = 'baseline';
  const p = { dA: 0.5, Ltol: 5, floor: 0, Hcap: 1 };
  const ctl = document.getElementById('ctl');
  RI.scenarioSwitch(ctl, () => sc, v => { sc = v; upd(); });
  const sl = {
    dA: RI.slider(ctl, 'dA', () => p.dA, v => { p.dA = v; upd(); }),
    Ltol: RI.slider(ctl, 'Ltol', () => p.Ltol, v => { p.Ltol = v; upd(); }),
    floor: RI.slider(ctl, 'floor', () => p.floor, v => { p.floor = v; upd(); }),
    Hcap: RI.slider(ctl, 'Hcap', () => p.Hcap, v => { p.Hcap = v; upd(); })
  };
  const rb = RI.el('button', { class: 'btn', type: 'button' }, RI.esc(T.ui.reset));
  rb.onclick = () => { Object.assign(p, { dA: 0.5, Ltol: 5, floor: 0, Hcap: 1 }); Object.values(sl).forEach(s => s.sync()); upd(); };
  ctl.appendChild(rb);
  document.getElementById('ctP1').textContent = T.s.PR + ' · ' + T.s.AR;
  RI.key(document.getElementById('kP1'), [['var(--c1)', T.s.PR], ['var(--c2)', T.s.AR], ['var(--c3)', T.s.AR + ', ' + T.s.base, false, .6]]);
  document.getElementById('ctP2').textContent = T.s.R + ' · ' + T.s.J;
  const kP2 = document.getElementById('kP2');
  const c1 = RI.chart(document.getElementById('fP1'), {
    series: [{ src: 'b', k: 'AR', c: 'var(--c3)', w: 1.4, op: .6, label: T.s.AR + ' (' + T.s.base + ')' }, { src: 'm', k: 'PR', c: 'var(--c1)', w: 2.4 }, { src: 'm', k: 'AR', c: 'var(--c2)', w: 2.4 }],
    band: { src: 'm', a: 'PR', b: 'AR' }, gapLabel: 'Δ', shocks: RI.shocksOf(() => ({}))
  });
  const c2 = RI.chart(document.getElementById('fP2'), {
    series: [{ src: 'm', k: 'R', c: 'var(--c3)', w: 2.2 }, { src: 'm', k: 'J', c: 'var(--c4)', w: 2.2 }, { src: 'm', k: 'ceil', c: 'var(--c1)', w: 1.4, dash: 1, hide: () => sc !== 'governor' }],
    shocks: RI.shocksOf(() => ({}))
  });
  function upd() {
    sl.dA.classList.toggle('off', sc === 'baseline');
    sl.Ltol.classList.toggle('off', sc !== 'governor');
    RI.key(kP2, [['var(--c3)', T.s.R], ['var(--c4)', T.s.J]].concat(sc === 'governor' ? [['var(--c1)', T.s.ceil, true]] : []));
    const o = RIM.run(p, sc);
    const s = RIM.summary(o, p);
    const changed = sc !== 'baseline' || p.floor > 0 || p.Hcap < 1;
    RI.tiles(document.getElementById('tP'), s, changed ? bs : null, ['gap', 'low', 'peak', 'lowJ', 'rel']);
    c1({ m: o, b: base }); c2({ m: o });
  }
  document.getElementById('nP').textContent = T.ui.shockNote;
  upd();

  // comparison table
  const COLS = [['gap', 'low', 2], ['low', 'high', 2], ['peak', 'low', 1], ['lowJ', 'high', 2], ['rel', 'n', 2]];
  const pts = [];
  document.querySelectorAll('#cmp tbody tr').forEach(tr => {
    const q = JSON.parse(tr.dataset.p), s = RIM.summary(RIM.run(q, tr.dataset.sc), q);
    pts.push({ x: s.rel, y: s.gap, l: tr.cells[0].textContent });
    COLS.forEach(([k, better, d]) => {
      const td = document.createElement('td'); td.className = 'n';
      const diff = s[k] - bs[k];
      if (better !== 'n' && Math.abs(diff) > .005) td.style.color = (better === 'low' ? diff < 0 : diff > 0) ? 'var(--c4)' : 'var(--c2)';
      td.textContent = (k === 'peak' ? '×' : '') + RI.fmt(s[k], d);
      tr.appendChild(td);
    });
  });

  // trade-off chart
  const fT = document.getElementById('fT');
  const sweep = (sc2, k, vals) => vals.map(v => { const q = { [k]: v }; const s = RIM.summary(RIM.run(q, sc2), q); return { x: s.rel, y: s.gap, v }; });
  const gov = sweep('governor', 'Ltol', [1.5, 2, 3, 4, 5, 6, 8, 10, 12, 15]);
  const aud = sweep('audit', 'dA', [0, .1, .25, .5, .75, 1, 1.5, 2]);
  const svg = document.createElementNS(NS, 'svg'); fT.appendChild(svg);
  function drawT() {
    const W = fT.clientWidth, H = fT.clientHeight, ml = 46, mr = 16, mt = 12, mb = 40;
    const x0 = .3, x1 = .8, y0 = 0, y1 = .75;
    const X = v => ml + (W - ml - mr) * (v - x0) / (x1 - x0), Y = v => mt + (H - mt - mb) * (1 - (v - y0) / (y1 - y0));
    let h = '';
    [0, .25, .5, .75].forEach(v => h += `<line x1="${ml}" x2="${W - mr}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--rule)"/><text x="${ml - 6}" y="${Y(v) + 4}" text-anchor="end">${RI.fmt(v)}</text>`);
    [.3, .4, .5, .6, .7, .8].forEach(v => h += `<text x="${X(v)}" y="${H - 22}" text-anchor="middle">${RI.fmt(v, 1)}</text>`);
    h += `<text x="${(ml + W - mr) / 2}" y="${H - 4}" text-anchor="middle">${RI.esc(fT.dataset.x)}</text><text x="${ml}" y="${mt - 2}" style="font-weight:600">${RI.esc(fT.dataset.y)} ↓</text>`;
    const line = (a, c, lab) => { h += `<path d="M${a.map(q => X(q.x).toFixed(1) + ',' + Y(q.y).toFixed(1)).join('L')}" fill="none" stroke="${c}" stroke-width="2" stroke-dasharray="5 4"/>`; const e = a[a.length - 1]; h += `<text class="tip" x="${X(e.x) - 4}" y="${Y(e.y) - 8}" text-anchor="end" style="fill:${c}">${RI.esc(lab)}</text>`; };
    line(gov, 'var(--c1)', fT.dataset.gov); line(aud, 'var(--c4)', fT.dataset.aud);
    const placed = [];
    pts.slice().sort((a, b) => b.y - a.y).forEach(q => {
      const lx = X(q.x) + 9, w = q.l.length * 6.2; let ly = Y(q.y) + 4;
      while (placed.some(r => Math.abs(r.y - ly) < 13 && lx < r.x + r.w && r.x < lx + w)) ly += 13;
      placed.push({ x: lx, y: ly, w });
      h += `<circle cx="${X(q.x)}" cy="${Y(q.y)}" r="5.5" fill="var(--c2)" stroke="var(--bg)" stroke-width="1.5"><title>${RI.esc(q.l)}</title></circle><text x="${lx}" y="${ly}" style="font-size:11.5px">${RI.esc(q.l)}</text>`;
    });
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = h;
  }
  new ResizeObserver(drawT).observe(fT);
}
