/* Shared interface: top bar, depth levels, language switch, pager, charts, controls,
   the live stock and flow diagram and quizzes. Requires i18n.js and model.js. */
(function () {
  const PAGES = ['index', 'm1', 'm2', 'm3', 'm4', 'm5', 'm6', 'lab', 'teach'];
  const FILES = { index: 'index.html', m1: 'm1-illusion.html', m2: 'm2-stocks-flows.html', m3: 'm3-loops.html', m4: 'm4-shock.html', m5: 'm5-policies.html', m6: 'm6-assumptions.html', lab: 'lab.html', teach: 'teach.html' };
  const LANGS = { en: '', es: 'es/', da: 'da/' };
  const html = document.documentElement;
  const lang = LANGS[html.lang] !== undefined ? html.lang : 'en';
  const T = window.RI_I18N[lang];
  const root = lang === 'en' ? '' : '../';
  const NS = 'http://www.w3.org/2000/svg';

  // ---------- depth level ----------
  const q = new URLSearchParams(location.search);
  let level = q.get('level') || safeGet('ri-level') || 'g';
  if (!'gmp'.includes(level)) level = 'g';
  html.dataset.level = level;
  function safeGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function setLevel(l) {
    level = l; html.dataset.level = l;
    try { localStorage.setItem('ri-level', l); } catch (e) {}
    document.querySelectorAll('[data-setlevel]').forEach(b => b.setAttribute('aria-pressed', b.dataset.setlevel === l));
    document.dispatchEvent(new CustomEvent('ri-level', { detail: l }));
  }

  const fmt = (v, d = 2) => { if (!isFinite(v)) return '–'; const s = v.toFixed(d); return lang === 'en' ? s : s.replace('.', ','); };
  const esc = s => String(s).replace(/[&<>"']/g, m => '&#' + m.charCodeAt(0) + ';');
  const el = (tag, attrs, htmlStr) => { const e = document.createElement(tag); for (const k in attrs || {}) e.setAttribute(k, attrs[k]); if (htmlStr != null) e.innerHTML = htmlStr; return e; };

  // ---------- chrome: top bar and pager ----------
  function chrome() {
    const page = document.body.dataset.page || 'index';
    const bar = el('div', { class: 'topbar' });
    const wrap = el('div', { class: 'wrap' });
    wrap.appendChild(el('a', { class: 'brand', href: FILES.index }, esc(T.course)));
    const nav = el('nav', { class: 'cnav', 'aria-label': 'Course' });
    PAGES.slice(1).forEach(k => nav.appendChild(el('a', Object.assign({ href: FILES[k] }, k === page ? { 'aria-current': 'page' } : {}), esc(T.nav[k]))));
    wrap.appendChild(nav);
    const tools = el('div', { class: 'tools' });
    const lv = el('div', { class: 'seg', role: 'group', 'aria-label': T.depth });
    'gmp'.split('').forEach(l => { const b = el('button', { 'data-setlevel': l, 'aria-pressed': l === level, title: T.levelTitles[l] }, esc(T.levels[l])); b.onclick = () => setLevel(l); lv.appendChild(b); });
    tools.appendChild(lv);
    const lg = el('div', { class: 'seg', role: 'group', 'aria-label': 'Language' });
    Object.keys(LANGS).forEach(L => {
      const href = (lang === 'en' ? '' : '../') + LANGS[L] + FILES[page] + location.search;
      lg.appendChild(el('a', Object.assign({ href, hreflang: L, lang: L }, L === lang ? { 'aria-current': 'true' } : {}), L.toUpperCase()));
    });
    tools.appendChild(lg);
    wrap.appendChild(tools);
    bar.appendChild(wrap);
    document.body.prepend(bar);
    // pager
    const i = PAGES.indexOf(page);
    const pg = document.getElementById('pager');
    if (pg && i >= 0) {
      const prev = PAGES[i - 1], next = PAGES[i + 1];
      pg.innerHTML = `<div class="wrap pager">${prev ? `<a href="${FILES[prev]}">← ${esc(T.prev)}: ${esc(T.nav[prev])}</a>` : '<span></span>'}${next ? `<a href="${FILES[next]}">${esc(T.next)}: ${esc(T.nav[next])} →</a>` : ''}</div>`;
    }
    document.querySelectorAll('[data-setlevel]').forEach(b => { if (!b.onclick) b.onclick = () => setLevel(b.dataset.setlevel); b.setAttribute('aria-pressed', b.dataset.setlevel === level); });
  }

  // ---------- charts ----------
  // cfg: {series:[{src,k,c,w,dash,op,hide,label}], y:[min,max]|'auto', shocks:()=>[[t,w],..], band:{src,a,b}, gapLabel, T, yFmt, hlines:[v]}
  function chart(box, cfg) {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('role', 'img');
    if (cfg.aria) svg.setAttribute('aria-label', cfg.aria);
    box.appendChild(svg);
    let data = null, cursorT = null, hoverT = null;
    const visible = () => cfg.series.filter(s => data && data[s.src] && !(s.hide && s.hide()));
    function draw() {
      if (!data) return;
      const W = box.clientWidth, H = box.clientHeight; if (!W || !H) return;
      const ml = 40, mr = 14, mt = 10, mb = 26;
      const Tm = cfg.T ? cfg.T() : 32;
      let y0 = 0, y1 = 1;
      if (cfg.y === 'auto') { y1 = 0; visible().forEach(s => data[s.src].forEach(r => { if (r.t <= Tm) y1 = Math.max(y1, r[s.k]); })); y1 = niceMax(y1 * 1.05); }
      else if (cfg.y) [y0, y1] = cfg.y;
      const X = t => ml + (W - ml - mr) * t / Tm, Y = v => mt + (H - mt - mb) * (1 - (Math.max(y0, Math.min(y1, v)) - y0) / (y1 - y0));
      let h = '';
      const ticks = cfg.y === 'auto' ? [0, y1 / 2, y1] : [y0, (y0 + y1) / 2, y1];
      ticks.forEach(v => h += `<line x1="${ml}" x2="${W - mr}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--rule)"/><text x="${ml - 6}" y="${Y(v) + 4}" text-anchor="end">${cfg.yFmt ? cfg.yFmt(v) : fmt(v, v % 1 ? 1 : 0)}</text>`);
      const step = Tm <= 12 ? 2 : W < 480 ? 8 : 4;
      for (let t = 0; t <= Tm + 1e-9; t += step) h += `<text x="${X(t)}" y="${H - 7}" text-anchor="middle">${t === 0 ? esc(T.year) + ' 0' : t}</text>`;
      if (cfg.shocks) cfg.shocks().forEach(([t, w]) => { if (t < Tm) h += `<rect x="${X(t)}" y="${mt}" width="${Math.max(2, X(Math.min(Tm, t + w)) - X(t))}" height="${H - mt - mb}" fill="var(--c2)" opacity=".14"/>`; });
      const pts = (o, k) => o.filter(r => r.t <= Tm + 1e-9).map(r => X(r.t).toFixed(1) + ',' + Y(r[k]).toFixed(1));
      if (cfg.band && data[cfg.band.src] && !(cfg.band.hide && cfg.band.hide())) {
        const o = data[cfg.band.src];
        h += `<path d="M${pts(o, cfg.band.a).join('L')}L${pts(o, cfg.band.b).reverse().join('L')}Z" fill="var(--c1)" opacity=".09"/>`;
      }
      visible().forEach(s => { h += `<path d="M${pts(data[s.src], s.k).join('L')}" fill="none" stroke="${s.c}" stroke-width="${s.w || 2.2}" stroke-linejoin="round" ${s.dash ? 'stroke-dasharray="5 4"' : ''} ${s.op ? `opacity="${s.op}"` : ''}/>`; });
      if (cfg.gapLabel && cfg.band && data[cfg.band.src] && !(cfg.band.hide && cfg.band.hide())) {
        const o = data[cfg.band.src].filter(r => r.t <= Tm), a = cfg.band.a, b = cfg.band.b;
        const m = o.reduce((p, r) => r[a] - r[b] > p[a] - p[b] ? r : p, o[0]);
        if (m[a] - m[b] > .05) { const x = X(m.t), right = x > W - 120; h += `<line x1="${x}" x2="${x}" y1="${Y(m[a])}" y2="${Y(m[b])}" stroke="var(--ink)"/><text class="tip" x="${x + (right ? -6 : 6)}" y="${(Y(m[a]) + Y(m[b])) / 2 + 4}" text-anchor="${right ? 'end' : 'start'}" style="fill:var(--ink)">${esc(cfg.gapLabel)} ${fmt(m[a] - m[b])}</text>`; }
      }
      const ct = hoverT != null ? hoverT : cursorT;
      if (ct != null && ct <= Tm) {
        const x = X(ct);
        h += `<line x1="${x}" x2="${x}" y1="${mt}" y2="${H - mb}" stroke="var(--ink)" stroke-width="1" opacity=".55"/>`;
        if (hoverT != null) {
          const right = x > W * 0.6; let yy = mt + 14;
          h += `<text class="tip" x="${x + (right ? -8 : 8)}" y="${yy}" text-anchor="${right ? 'end' : 'start'}" style="fill:var(--ink)">${esc(T.year)} ${fmt(ct, 1)}</text>`;
          visible().forEach(s => { const o = data[s.src]; const r = o.reduce((p, q) => Math.abs(q.t - ct) < Math.abs(p.t - ct) ? q : p, o[0]); yy += 16; h += `<text class="tip" x="${x + (right ? -8 : 8)}" y="${yy}" text-anchor="${right ? 'end' : 'start'}" style="fill:${s.c}">${esc(s.label || T.s[s.k] || s.k)}: ${cfg.yFmt ? cfg.yFmt(r[s.k]) : fmt(r[s.k])}</text>`; });
        }
      }
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = h;
      svg._geom = { ml, mr, W, Tm };
    }
    function niceMax(v) { if (v <= 0) return 1; const e = Math.pow(10, Math.floor(Math.log10(v))); const f = v / e; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * e; }
    svg.addEventListener('pointermove', e => { const g = svg._geom; if (!g) return; const r = svg.getBoundingClientRect(); const t = (e.clientX - r.left - g.ml) / (g.W - g.ml - g.mr) * g.Tm; hoverT = t >= 0 && t <= g.Tm ? t : null; draw(); });
    svg.addEventListener('pointerleave', () => { hoverT = null; draw(); });
    new ResizeObserver(draw).observe(box);
    const api = (d, c) => { data = d; if (c !== undefined) cursorT = c; draw(); };
    api.cursor = c => { cursorT = c; draw(); };
    api.redraw = draw;
    return api;
  }
  function key(box, items) { box.classList.add('key'); box.innerHTML = items.map(([c, l, dash, op]) => `<span><i class="${dash ? 'dash' : ''}" style="${dash ? 'color' : 'background'}:${c};${op ? 'opacity:' + op : ''}"></i>${esc(l)}</span>`).join(''); }
  const shocksOf = p => () => { const P = Object.assign({}, RIM.DEF, p()); return P.shock > 0 ? [[P.t1, P.w_sh], [P.t2, P.w_sh]] : []; };

  // ---------- tiles ----------
  const TILE_DEF = { gap: ['low', 2], low: ['high', 2], peak: ['low', 1, '×'], lowJ: ['high', 2], rel: ['neutral', 2] };
  function tiles(box, s, b, keys) {
    keys = keys || ['gap', 'low', 'peak', 'rel'];
    box.classList.add('tiles');
    box.innerHTML = keys.map(k => {
      const [better, d, pre] = TILE_DEF[k];
      let cmp = '';
      if (b && Math.abs(s[k] - b[k]) >= .005) {
        const diff = s[k] - b[k];
        const col = better === 'neutral' ? 'var(--mute)' : (better === 'low' ? diff < 0 : diff > 0) ? 'var(--c4)' : 'var(--c2)';
        cmp = `<i style="color:${col}">${diff > 0 ? '+' : '−'}${fmt(Math.abs(diff), d)} ${esc(T.t.vs)}</i>`;
      }
      return `<div class="tile"><b>${pre || ''}${fmt(s[k], d)}</b><span>${esc(T.t[k])}</span>${cmp}</div>`;
    }).join('');
  }

  // ---------- slider control ----------
  function slider(box, k, get, set, opts) {
    opts = opts || {};
    const [mn, mx, st] = opts.range || RIM.RANGE[k];
    const [lab, desc] = T.p[k] || [k, ''];
    const d = el('div', { class: 'ctl', 'data-k': k });
    const id = 'c-' + k + '-' + Math.random().toString(36).slice(2, 6);
    d.innerHTML = `<label for="${id}">${esc(opts.label || lab)} <output></output></label><input type="range" id="${id}" min="${mn}" max="${mx}" step="${st}"><small>${esc(opts.desc || desc)}</small>`;
    const inp = d.querySelector('input'), out = d.querySelector('output');
    const dec = st >= 1 ? 0 : st >= .1 ? 1 : 2;
    const show = () => { inp.value = get(); out.textContent = fmt(+get(), dec) + (opts.unit || ''); };
    inp.addEventListener('input', () => { set(+inp.value); out.textContent = fmt(+inp.value, dec) + (opts.unit || ''); });
    box.appendChild(d); show();
    d.sync = show;
    return d;
  }

  // ---------- scenario switch ----------
  function scenarioSwitch(box, get, set) {
    const g = el('div', { class: 'seg big', role: 'group', 'aria-label': T.ui.scenario });
    ['baseline', 'audit', 'governor'].forEach(s => { const b = el('button', { 'data-s': s }, esc(T.sc[s])); b.onclick = () => { set(s); sync(); }; g.appendChild(b); });
    const d = el('p', { class: 'note' });
    function sync() { g.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === get())); d.textContent = T.scd[get()]; }
    box.appendChild(g); box.appendChild(d); sync();
    return sync;
  }

  // ---------- quizzes and predictions ----------
  // markup: <div class="q" data-reveal="fnName"><p class="qq">..</p><div class="opts"><button data-ok data-fb="..">..</button>...</div><div class="fb"></div></div>
  function quizzes() {
    let right = 0, answered = 0;
    const score = document.getElementById('score');
    document.querySelectorAll('.q').forEach(qz => {
      const fb = qz.querySelector('.fb');
      qz.querySelectorAll('.opts button').forEach(b => b.addEventListener('click', () => {
        if (qz.dataset.done) return;
        qz.dataset.done = 1;
        const ok = b.hasAttribute('data-ok');
        b.dataset.state = ok ? 'right' : 'wrong';
        if (!ok) { const c = qz.querySelector('[data-ok]'); if (c && !qz.hasAttribute('data-open')) c.dataset.state = 'right'; }
        fb.innerHTML = (qz.hasAttribute('data-open') ? '' : `<b>${esc(ok ? T.ui.right : T.ui.wrong)}</b> `) + (b.dataset.fb || qz.dataset.fb || '');
        answered++; if (ok) right++;
        if (score) score.textContent = `${T.ui.score}: ${right} / ${answered}`;
        const fn = qz.dataset.reveal; if (fn && window[fn]) window[fn]();
      }));
    });
  }

  // ---------- live stock and flow diagram ----------
  function sfd(box) {
    const S = T.sfd;
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 1120 650'); svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Stock and flow diagram');
    box.appendChild(svg);
    const stocks = { R: [560, 95, 'var(--c3)', 1], PR: [210, 325, 'var(--c1)', 1], L: [910, 325, 'var(--c2)', 40], J: [210, 565, 'var(--c4)', 1], H: [910, 565, 'var(--c5)', 1] };
    const flows = [['dele', 'R', 'in', .6], ['recl', 'R', 'out', .6], ['tAdj', 'PR', 'in', 1], ['tEro', 'PR', 'out', 1.5], ['G', 'L', 'in', 12], ['D', 'L', 'out', 12], ['sb', 'J', 'in', .4], ['sd', 'J', 'out', .4], ['hm', 'H', 'in', .25]];
    const SW = 120, SH = 74, FL = 190;
    let h = `<defs><marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0L10,5L0,10z" fill="var(--ink)"/></marker><marker id="li" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0L10,5L0,10z" fill="var(--mute)"/></marker></defs>`;
    // information links (static)
    const link = (d) => h += `<path d="${d}" fill="none" stroke="var(--mute)" stroke-width="1.2" stroke-dasharray="4 4" marker-end="url(#li)" opacity=".7"/>`;
    link('M225,286 C250,180 330,110 418,104'); // perceived -> delegation
    link('M610,133 C690,200 750,262 776,306'); // reliance -> errors
    link('M622,120 C780,170 1080,330 985,528'); // reliance -> homogeneity
    link('M848,348 C770,372 710,380 650,380'); // errors -> reality
    link('M1040,302 C1010,230 770,240 650,262'); // detection -> dashboard
    link('M470,268 C390,272 330,288 272,302'); // dashboard -> perceived
    link('M272,555 C370,520 430,495 480,478'); // judgment -> time hidden
    link('M848,555 C750,520 690,495 640,478'); // homogeneity -> time hidden
    const cloud = (x, y) => { [[-9, 2, 9], [0, -5, 10], [9, 2, 9], [0, 5, 9]].forEach(([dx, dy, r]) => h += `<circle cx="${x + dx}" cy="${y + dy}" r="${r}" fill="var(--bg)" stroke="var(--mute)" stroke-width="1.2"/>`); h += `<rect x="${x - 14}" y="${y - 2}" width="28" height="10" fill="var(--bg)"/>`; };
    flows.forEach(([k, s, dir]) => {
      const [x, y] = stocks[s];
      const x1 = dir === 'in' ? x - FL : x + SW / 2, x2 = dir === 'in' ? x - SW / 2 : x + FL;
      h += `<line id="fl-${k}" x1="${dir === 'in' ? x1 + 15 : x1}" y1="${y}" x2="${dir === 'in' ? x2 - 2 : x2 - 15}" y2="${y}" stroke="var(--ink)" stroke-width="4" marker-end="url(#ar)" opacity=".85"/>`;
      cloud(dir === 'in' ? x1 : x2, y);
      const vx = (x1 + x2) / 2;
      h += `<path d="M${vx - 8},${y - 12}L${vx + 8},${y - 12}L${vx - 8},${y + 12}L${vx + 8},${y + 12}z" fill="var(--bg)" stroke="var(--ink)" stroke-width="1.4"/>`;
      h += `<text x="${vx}" y="${y + 30}" text-anchor="middle" class="v">${esc(S[k])}</text><text id="fv-${k}" x="${vx}" y="${y + 46}" text-anchor="middle" class="v"></text>`;
    });
    for (const k in stocks) {
      const [x, y, c] = stocks[k];
      h += `<rect x="${x - SW / 2}" y="${y - SH / 2}" width="${SW}" height="${SH}" fill="var(--bg)" stroke="var(--ink)" stroke-width="1.6" rx="3"/>`;
      h += `<rect id="lv-${k}" x="${x - SW / 2 + 1}" y="${y + SH / 2 - 1}" width="${SW - 2}" height="0" fill="${c}" opacity=".35"/>`;
      h += `<text x="${x}" y="${y - SH / 2 - 8}" text-anchor="middle" class="st">${esc(S[k])}</text>`;
      h += `<text id="sv-${k}" x="${x}" y="${y + 8}" text-anchor="middle" class="big"></text>`;
    }
    // readouts
    const ro = (id, y, lab, col) => h += `<text x="560" y="${y}" text-anchor="middle" class="v">${esc(lab)}</text><text id="${id}" x="560" y="${y + 30}" text-anchor="middle" class="big" style="fill:${col}"></text>`;
    ro('ro-VR', 250, S.VR, 'var(--c5)'); ro('ro-AR', 345, S.AR, 'var(--c2)'); ro('ro-df', 455, S.df, 'var(--ink)'); ro('ro-amp', 545, S.amp, 'var(--ink)');
    svg.innerHTML = h;
    const $ = id => svg.getElementById ? svg.getElementById(id) : svg.querySelector('#' + id);
    return r => {
      for (const k in stocks) {
        const v = r[k], sc = stocks[k][3], f = Math.max(0, Math.min(1, v / sc));
        const lvR = $('lv-' + k); lvR.setAttribute('height', (SH - 2) * f); lvR.setAttribute('y', stocks[k][1] + SH / 2 - 1 - (SH - 2) * f);
        $('sv-' + k).textContent = fmt(v, k === 'L' ? 1 : 2);
      }
      flows.forEach(([k, , , sc]) => {
        const v = k === 'D' ? r.D + r.F : r[k];
        $('fl-' + k).setAttribute('stroke-width', (2 + 12 * Math.min(1, Math.abs(v) / sc)).toFixed(1));
        $('fv-' + k).textContent = fmt(v, Math.abs(v) >= 10 ? 1 : 2) + '/' + T.years;
      });
      $('ro-VR').textContent = fmt(r.VR); $('ro-AR').textContent = fmt(r.AR);
      $('ro-df').textContent = fmt(r.L / Math.max(r.D + r.F, 1e-9), 1) + ' ' + T.years; $('ro-amp').textContent = '×' + fmt(r.amp, 1);
    };
  }

  // ---------- scrubber with play ----------
  function scrubber(box, Tmax, onT) {
    box.classList.add('scrub');
    box.innerHTML = `<button class="btn primary" type="button">${esc(T.ui.play)}</button><input type="range" min="0" max="${Tmax}" step="0.0769" value="0" aria-label="${esc(T.year)}"><output></output>`;
    const b = box.querySelector('button'), inp = box.querySelector('input'), out = box.querySelector('output');
    let timer = null;
    const set = t => { inp.value = t; out.textContent = `${T.year} ${fmt(+t, 1)}`; onT(+t); };
    inp.addEventListener('input', () => set(inp.value));
    b.addEventListener('click', () => {
      if (timer) { clearInterval(timer); timer = null; b.textContent = T.ui.play; return; }
      if (+inp.value >= Tmax) set(0);
      b.textContent = T.ui.pause;
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      timer = setInterval(() => { const t = Math.min(Tmax, +inp.value + (reduce ? 1 : 0.0769)); set(t); if (t >= Tmax) { clearInterval(timer); timer = null; b.textContent = T.ui.play; } }, reduce ? 400 : 40);
    });
    set(0);
    return set;
  }

  const nearest = (o, t) => o.reduce((p, q) => Math.abs(q.t - t) < Math.abs(p.t - t) ? q : p, o[0]);
  function csv(rows, name) {
    const keys = Object.keys(rows[0]);
    const txt = keys.join(',') + '\n' + rows.map(r => keys.map(k => +r[k].toFixed(5)).join(',')).join('\n');
    const a = el('a', { href: URL.createObjectURL(new Blob([txt], { type: 'text/csv' })), download: name || 'reliability-illusion.csv' });
    document.body.appendChild(a); a.click(); a.remove();
  }

  window.RI = { T, lang, root, fmt, esc, el, chart, key, shocksOf, tiles, slider, scenarioSwitch, sfd, scrubber, nearest, csv, setLevel, level: () => level };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { chrome(); quizzes(); });
  else { chrome(); quizzes(); }
})();
