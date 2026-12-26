// Auto graphics: node test/qualitytest.js
require('../quality.js'); const assert = require('assert');
const play = (q, sec, cost) => { const seen = []; for (let t = 0; t < sec;) { const dt = cost(q.tier, t); t += dt; const n = q.frame(dt); if (n) seen.push(n); } return seen; };
const f = n => 1 / n;
assert.deepStrictEqual(play(autoQuality(), 300, () => f(60)), [], 'a fast phone stays on High');
let i = 0; assert.deepStrictEqual(play(autoQuality(), 300, () => ++i % 40 ? f(60) : .12), [], 'stutters do not lower the picture');
assert.deepStrictEqual(play(autoQuality(), 300, () => f(40)), [], '40 frames a second is playable');
let q = autoQuality(), s = play(q, 300, () => f(30)); assert.deepStrictEqual(s, ['medium', 'high'], 'a 30 frame cap is tried once and put back'); assert.strictEqual(q.tier, 'high');
q = autoQuality(); s = play(q, 600, t => ({ high: f(22), medium: f(50), low: f(60) })[t]); assert.strictEqual(q.tier, 'medium', 'a slow phone settles on Medium'); assert(s.length <= 3, 'and does not bounce: ' + s);
q = autoQuality(); play(q, 400, t => ({ high: f(10), medium: f(18), low: f(35) })[t]); assert.strictEqual(q.tier, 'low', 'a very slow phone reaches Low');
q = autoQuality(); play(q, 20, t => ({ high: f(20), medium: f(60), low: f(60) })[t]); assert.strictEqual(q.tier, 'medium'); play(q, 60, () => f(60)); assert.strictEqual(q.tier, 'high', 'the picture comes back once a busy spell is over');
console.log('quality tests passed');
