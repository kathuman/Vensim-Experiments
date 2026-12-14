/* AI reliability illusion, model v2. One source of truth for every page.
   The same equations are in model/model.py and model/reliability-illusion.mdl.
   Time unit: years. Euler integration, dt = 1/52. */
(function (root) {
  const DEF = {
    // A2 adoption
    kR: 0.5, kRr: 0.6,
    // A3-A5 trust
    kT: 1.0, a0: 0.3, Dvis: 25, eX: 1.5,
    // A13 human judgment
    kJ: 0.25, kX: 0.12, dJ: 0.35,
    // A12 homogeneity
    tH: 4,
    // A7-A11 errors and detection
    U0: 2, kU: 1, eU: 1.5, env: 4, O0: 0.2, kO: 0.6, cS: 0.8, d0: 3, wS: 0.6, wV: 0.4,
    Lref: 10, Dref: 10, kC: 0,
    // A14-A16 shocks
    shock: 1, w_sh: 0.5, t1: 10, t2: 22, aC: 3, aL: 1, kF: 1,
    // A19 policies
    dA: 0.5, tE: 0.5, Rcap: 0.95, Ltol: 5, tS: 0.25, tTR: 1, kP: 0.1,
    floor: 0, Hcap: 1
  };
  const INIT = { R: 0.1, PR: 0.5, J: 0.9, L: 3, H: 0.1 };

  // Ranges used by the lab sliders and the sensitivity analysis: [min, max, step]
  const RANGE = {
    kR: [0.1, 1.5, 0.05], kRr: [0.1, 1.5, 0.05], kT: [0.2, 3, 0.1], a0: [0, 1, 0.05], Dvis: [5, 60, 1], eX: [0, 4, 0.1],
    kJ: [0.05, 0.8, 0.05], kX: [0, 0.5, 0.02], dJ: [0, 0.8, 0.05], tH: [1, 20, 0.5],
    U0: [0, 5, 0.1], kU: [0, 3, 0.1], eU: [0, 4, 0.1], env: [0, 10, 0.5], O0: [0, 0.6, 0.05], kO: [0, 0.8, 0.05],
    cS: [0, 1, 0.05], d0: [0.5, 6, 0.1], wS: [0, 1, 0.05], wV: [0, 1, 0.05], Lref: [2, 30, 1], Dref: [2, 30, 1], kC: [0, 0.5, 0.02],
    shock: [0, 3, 0.1], w_sh: [0.1, 2, 0.1], t1: [1, 31, 0.5], t2: [1, 31, 0.5], aC: [0, 6, 0.25], aL: [0, 4, 0.25], kF: [0, 3, 0.1],
    dA: [0, 2, 0.05], tE: [0.1, 3, 0.1], Rcap: [0.3, 1, 0.05], Ltol: [1, 15, 0.5], tS: [0.05, 2, 0.05], tTR: [0.2, 4, 0.1], kP: [0, 0.5, 0.02],
    floor: [0, 0.6, 0.05], Hcap: [0.1, 1, 0.05]
  };
  const GROUPS = {
    adoption: ['kR', 'kRr'],
    trust: ['kT', 'a0', 'Dvis', 'eX'],
    judgment: ['kJ', 'kX', 'dJ', 'floor'],
    errors: ['U0', 'kU', 'eU', 'env', 'kC', 'Lref', 'Dref'],
    detection: ['d0', 'wS', 'wV', 'cS', 'O0', 'kO', 'tH', 'Hcap'],
    shocks: ['t1', 't2', 'shock', 'w_sh', 'aC', 'aL', 'kF'],
    governor: ['dA', 'tE', 'Rcap', 'Ltol', 'tS', 'tTR', 'kP']
  };

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  function run(params, scenario, opt) {
    const p = Object.assign({}, DEF, params || {});
    const sc = scenario || 'baseline';
    const o = Object.assign({ T: 32, dt: 1 / 52, every: 4 }, opt || {});
    const gov = sc === 'governor', aud = sc === 'audit' || sc === 'governor';
    let R = INIT.R, PR = INIT.PR, J = INIT.J, L = INIT.L, H = INIT.H, Lh = INIT.L, TR = 1;
    const out = [];
    const n = Math.round(o.T / o.dt);
    for (let k = 0; k <= n; k++) {
      const t = k * o.dt;
      // detection
      const O = p.O0 + p.kO * R;                       // A11 opacity
      const S = J * (1 - p.cS * PR);                   // A10 scrutiny
      const V = 1 - H;                                 // A12 diversity
      const df = p.d0 * (p.wS * S + p.wV * V) * (1 - O); // A9 detection fraction
      const audit = aud ? p.dA : 0;
      const D = (df + audit) * L;                      // detected errors (flow)
      // shocks
      const inShock = (t >= p.t1 && t < p.t1 + p.w_sh) || (t >= p.t2 && t < p.t2 + p.w_sh);
      const sh = inShock ? p.shock : 0;                // A14
      const F = inShock ? p.kF * L : 0;                // A16 errors revealed by the shock
      const C = H * R;                                 // decision correlation
      const amp = (1 + p.aC * C) * (1 + p.aL * L / p.Lref); // A15 amplification
      const X = sh * amp;                              // disruption severity
      // errors
      const U = p.U0 * (1 + p.kU * D / p.Dref);        // A8 model update rate
      const G = R * (U * p.eU + p.env) + p.kC * R * L; // A7, A18 error generation
      // trust
      const VR = 1 / (1 + (D + F) / p.Dvis);           // A3 visible reliability
      const AR = 1 / (1 + L / p.Lref);                 // A6 actual AI reliability
      // governor
      const ceil = gov ? p.Rcap * TR / (1 + Math.pow(Lh / p.Ltol, 2)) : 1;
      const gate = gov ? clamp((ceil - R) / 0.05, 0, 1) : 1;
      // flows
      const dele = (1 - R) * p.kR * PR * gate;          // A2
      const recl = R * p.kRr * (1 - PR) + (gov ? Math.max(0, R - ceil) / p.tS : 0);
      const tAdj = p.kT * (p.a0 + R) * (VR - PR);       // A3
      const tEro = PR * p.eX * X;                       // A5
      const sb = (1 - J) * (p.kJ * Math.max(1 - R, p.floor) + p.kX * X); // A13
      const sd = J * p.dJ * R;
      const hm = (Math.min(R, p.Hcap) - H) / p.tH;      // A12
      if (k % o.every === 0 || k === n) out.push({ t, R, PR, AR, VR, J, L, H, D, F, G, U, X, amp, sh, O, S, V, df, C, ceil, TR, Lh, dele, recl, tAdj, tEro, sb, sd, hm });
      const lhAdj = (L - Lh) / p.tE;                   // A19 audit estimate
      R += o.dt * (dele - recl);
      PR += o.dt * (tAdj - tEro);
      J += o.dt * (sb - sd);
      L += o.dt * (G - D - F);
      H += o.dt * hm;
      Lh += o.dt * lhAdj;
      TR += o.dt * ((1 - TR) / p.tTR - TR * p.kP * U);
    }
    return out;
  }

  function summary(o, params) {
    const p = Object.assign({}, DEF, params || {});
    let gap = -1, gapT = 0, low = 2, peak = 0, lowJ = 2, rel = 0;
    for (const r of o) {
      if (r.PR - r.AR > gap) { gap = r.PR - r.AR; gapT = r.t; }
      low = Math.min(low, r.AR); lowJ = Math.min(lowJ, r.J); rel += r.R;
      if (r.sh > 0) peak = Math.max(peak, r.X / p.shock);
    }
    return { gap, gapT, low, peak, lowJ, rel: rel / o.length };
  }

  const API = { DEF, INIT, RANGE, GROUPS, run, summary };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.RIM = API;
})(typeof window !== 'undefined' ? window : globalThis);
