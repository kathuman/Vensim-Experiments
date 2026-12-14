// Checks that assets/model.js and model/model.py give the same results.
// Run from this folder: python model.py --scenario all && node test_parity.mjs
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const M = require('../assets/model.js');
const map = { reliance: 'R', perceived: 'PR', actual: 'AR', judgment: 'J', latent: 'L', homogeneity: 'H', disruption: 'X' };
let worst = 0;
for (const sc of ['baseline', 'audit', 'governor']) {
  const lines = readFileSync(`${sc}.csv`, 'utf8').trim().split(/\r?\n/);
  const head = lines[0].split(',');
  const js = M.run({}, sc);
  lines.slice(1).forEach((l, i) => {
    const v = l.split(',').map(Number);
    for (const [py, k] of Object.entries(map)) worst = Math.max(worst, Math.abs(v[head.indexOf(py)] - js[i][k]));
  });
  const s = M.summary(js);
  console.log(sc.padEnd(9), `gap=${s.gap.toFixed(2)} low=${s.low.toFixed(2)} amp=${s.peak.toFixed(2)} lowJ=${s.lowJ.toFixed(2)} rel=${s.rel.toFixed(2)}`);
}
console.log('largest difference', worst.toExponential(2));
if (worst > 1e-3) { console.error('FAIL'); process.exit(1); }
console.log('PASS');
