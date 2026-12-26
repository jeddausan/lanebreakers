/* Renders tools/sound-design.js into audio/*.mp3 and audio/manifest.js.  node tools/make-sounds.js
   Needs ffmpeg with an MP3 encoder. The output is the same every run (all randomness is seeded). */
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
require('../data.js');
const D = require('./sound-design.js');
const SR = 32000, root = path.join(__dirname, '..'), out = path.join(root, 'audio');

const rand = seed => { let s = seed >>> 0 || 1; return () => (s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x6d2b79f5) >>> 0) / 4294967296; };
const hash = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; };
const WAVE = { sine: p => Math.sin(2 * Math.PI * p), tri: p => 1 - 4 * Math.abs((p % 1) - .5), saw: p => 2 * (p % 1) - 1, square: p => (p % 1) < .5 ? 1 : -1 };

/* Filter coefficients (the usual audio EQ cookbook). */
function biquad(type, f, q) {
  const w = 2 * Math.PI * Math.min(f, SR * .45) / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al;
  const b = type === 'lp' ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : type === 'hp' ? [(1 + c) / 2, -1 - c, (1 + c) / 2] : [al, 0, -al];
  return [b[0] / a0, b[1] / a0, b[2] / a0, -2 * c / a0, (1 - al) / a0];
}
const filter = () => { let x1 = 0, x2 = 0, y1 = 0, y2 = 0; return (x, k) => { const y = k[0] * x + k[1] * x1 + k[2] * x2 - k[3] * y1 - k[4] * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; }; };
const env = (t, a, d) => t < a ? t / a : Math.exp(-6.9 * (t - a) / d);
const sweep = (f, to, u) => f * Math.pow(Math.max(20, to) / f, u);

function layer(buf, L, r, detune) {
  const start = Math.round(((L.t0 || 0) * (1 + (r() - .5) * .06)) * SR), a = L.a || .003, d = L.d, len = Math.round((a + d) * SR), v = L.v;
  const put = (i, x) => { if (start + i < buf.length) buf[start + i] += x; };
  if (L.k === 'osc') {
    let p = r() * .02, m = 0; const f = L.f * detune, to = L.to * detune, lp = L.lp ? biquad('lp', L.lp, .8) : null, F = filter();
    for (let i = 0; i < len; i++) {
      const t = i / SR, u = i / len; let hz = sweep(f, to, u); if (L.vib) hz += Math.sin(2 * Math.PI * L.vib[0] * t) * L.vib[1];
      p += hz / SR; let q = p; if (L.fm) { m += hz * L.fm[0] / SR; q = p + Math.sin(2 * Math.PI * m) * (L.fm[1] + (L.fm[2] - L.fm[1]) * u) / (2 * Math.PI); }
      let x = WAVE[L.w](q < 0 ? q + 8 : q); if (lp) x = F(x, lp); put(i, x * v * env(t, a, d));
    }
  } else if (L.k === 'noise') {
    const F = filter(), G = filter(), q = L.q || .8, f = L.f * detune, to = L.to * detune; let k;
    for (let i = 0; i < len; i++) {
      const t = i / SR; if (i % 32 === 0) k = biquad(L.type, sweep(f, to, i / len), q);
      let x = F(r() * 2 - 1, k); if (L.type !== 'bp') x = G(x, k); const am = L.am ? .55 + .45 * Math.sign(Math.sin(2 * Math.PI * L.am * t)) : 1;
      put(i, x * v * env(t, a, d) * am * (L.type === 'bp' ? Math.min(3.2, 1 + q * .5) : 1));
    }
  } else if (L.k === 'pluck') {
    const N = Math.max(2, Math.round(SR / (L.f * detune))), ring = Float32Array.from({ length: N }, () => r() * 2 - 1); let j = 0;
    for (let i = 0; i < len; i++) { const x = ring[j], nx = ring[(j + 1) % N]; ring[j] = (x + nx) * .498; j = (j + 1) % N; put(i, x * v * env(i / SR, a, d * 1.4)); }
  } else if (L.k === 'crackle') {
    const F = filter(), k = biquad('bp', L.f * detune, 1.4); let pop = 0;
    for (let i = 0; i < len; i++) { if (r() < L.rate / SR) pop = (r() * 2 - 1) * 3; pop *= .93; put(i, F(pop, k) * v * env(i / SR, a, d)); }
  } else if (L.k === 'ticks' || L.k === 'bubbles') {
    for (let c = 0; c < L.count; c++) {
      const at = c / L.count * L.span * (.7 + r() * .6), f = L.f * detune * (.7 + r() * .75), tick = L.k === 'ticks';
      layer(buf, { k: 'osc', w: 'sine', f, to: tick ? f * .98 : f * 2.1, d: L.d * (.5 + r()), v: v * (.5 + r() * .5), a: .001, t0: (L.t0 || 0) + at, fm: tick ? [1.41, 2.5, .3] : undefined }, r, 1);
    }
  }
}

/* A small room: four echoes feeding two smearers. */
function room(x, mix) {
  const wet = new Float32Array(x.length);
  for (const [n, g] of [[1117, .78], [1361, .76], [1493, .74], [1709, .72]]) { const line = new Float32Array(n); for (let i = 0, j = 0; i < x.length; i++, j = (j + 1) % n) { const y = line[j]; line[j] = x[i] + y * g; wet[i] += y * .25; } }
  for (const n of [281, 97]) { const line = new Float32Array(n); for (let i = 0, j = 0; i < wet.length; i++, j = (j + 1) % n) { const b = line[j], y = b - wet[i] * .6; line[j] = wet[i] + b * .6; wet[i] = y; } }
  for (let i = 0; i < x.length; i++) x[i] += wet[i] * mix * 1.6;
}

function render(S, seed) {
  const r = rand(seed), detune = 1 + (r() - .5) * .07;
  const end = Math.max(...S.layers.map(L => (L.t0 || 0) * 1.06 + (L.a || .003) + (L.d || 0) * 1.5 + (L.span || 0) * 1.3)) + (S.verb ? .5 : .02);
  const buf = new Float32Array(Math.ceil(Math.min(end, 4) * SR));
  for (const L of S.layers) layer(buf, L, r, detune);
  if (S.drive) for (let i = 0; i < buf.length; i++) buf[i] = Math.tanh(buf[i] * S.drive) / Math.tanh(S.drive);
  if (S.verb) room(buf, S.verb);
  let peak = 0; for (const x of buf) peak = Math.max(peak, Math.abs(x));
  if (!(peak > .001)) throw new Error('silent sound');
  let n = buf.length; while (n > SR * .03 && Math.abs(buf[n - 1]) < peak * .003) n--;
  const fade = Math.min(n, SR * .008 | 0), pcm = Buffer.alloc(n * 2);
  for (let i = 0; i < n; i++) pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, buf[i] / peak * .9 * Math.min(1, (n - i) / fade))) * 32767), i * 2);
  return pcm;
}
function mp3(pcm, file) { fs.mkdirSync(path.dirname(file), { recursive: true }); execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 's16le', '-ar', String(SR), '-ac', '1', '-i', 'pipe:0', '-codec:a', 'libmp3lame', '-b:a', '48k', '-map_metadata', '-1', '-bitexact', file], { input: pcm }); }

for (const d of ['champions', 'spells', 'common', 'ui']) fs.rmSync(path.join(out, d), { recursive: true, force: true });
const events = {}; let files = 0;
/* Makes the files for one event and records it in the manifest. */
function add(key, kind, design, file) {
  if (D.CUSTOM[key]) { events[key] = { kind, files: D.CUSTOM[key] }; return key; }
  const list = [];
  for (let i = 1; i <= D.KINDS[kind].takes; i++) { const rel = `${file}-${i}.mp3`; mp3(render(design, hash(`${key}#${i}`)), path.join(out, rel)); list.push(rel); files++; }
  events[key] = { kind, files: list }; return key;
}
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const champions = {};
for (const [id, hero] of Object.entries(HEROES)) {
  const C = D.CHAMPIONS[id]; if (!C) throw new Error(`no sounds designed for ${id} (tools/sound-design.js)`);
  const dir = `champions/${id}`, part = (name, kind) => add(`${id}.${name}`, kind, C[name], `${dir}/${name}`);
  champions[id] = { attack: part('attack', 'attack'), hit: part('hit', 'hit'), passive: part('passive', 'passive'), death: part('death', 'death'), respawn: part('respawn', 'respawn'),
    skills: hero.skills.map((s, i) => {
      const S = C.skills[i], name = slug(s.name), entry = { name: s.name, ultimate: !!s.ult };
      for (const [ev, kind] of [['cast', s.ult ? 'ultimate' : 'cast'], ['projectile', 'projectile'], ['impact', 'impact']]) if (S[ev]) entry[ev] = add(`${id}.${name}.${ev}`, kind, S[ev], `${dir}/${name}-${ev}`);
      return entry;
    }) };
}
const spells = {};
for (const [id, S] of Object.entries(D.SPELL_SOUNDS)) spells[id] = Object.fromEntries(Object.entries(S).map(([ev, design]) => [ev, add(`spell.${id}.${ev}`, ev === 'cast' ? 'cast' : 'impact', design, `spells/${id}-${ev}`)]));
const KIND_OF = { minionHit: 'creature', minionDie: 'creature', monsterHit: 'creature', monsterDie: 'death', turretShot: 'effect', turretHit: 'effect', towerFall: 'structure', coreFall: 'structure', heal: 'cast', recall: 'cast' };
const common = Object.fromEntries(Object.entries(D.COMMON).map(([k, design]) => [k, add(`common.${k}`, KIND_OF[k] || 'effect', design, `common/${slug(k.replace(/([A-Z])/g, ' $1'))}`)]));
const ui = Object.fromEntries(Object.entries(D.UI).map(([k, design]) => [k, add(`ui.${k}`, 'ui', design, `ui/${k}`)]));

/* Voice lines are spoken by tools/make-voice.js; here they are only listed. */
const voice = Object.fromEntries(Object.entries(D.VOICE).map(([k, [text, priority]]) => {
  const key = `voice.${slug(k.replace(/([A-Z])/g, ' $1'))}`, file = `voice/${slug(k.replace(/([A-Z])/g, ' $1'))}.mp3`;
  if (!D.CUSTOM[key] && !fs.existsSync(path.join(out, file))) throw new Error(`missing voice line ${file}: run node tools/make-voice.js`);
  events[key] = { kind: 'voice', priority, text, files: D.CUSTOM[key] || [file] }; return [k, key];
}));
const manifest = { base: 'audio/', voices: 24, range: 30, kinds: Object.fromEntries(Object.entries(D.KINDS).map(([k, { takes, ...rest }]) => [k, rest])), groups: D.GROUPS, champions, spells, common, ui, voice, music: D.MUSIC, events };
const lines = o => '{\n' + Object.entries(o).map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n  }';
fs.writeFileSync(path.join(out, 'manifest.js'), `/* Which file plays for what. Written by tools/make-sounds.js from tools/sound-design.js; change that, not this. */\n'use strict';\nglobalThis.SOUND_MANIFEST = {\n  "base": "audio/", "voices": 24, "range": 30,\n${['kinds', 'groups', 'champions', 'spells', 'common', 'ui', 'voice', 'music', 'events'].map(k => `  "${k}": ${lines(manifest[k])}`).join(',\n')}\n};\n`);
console.log(`${files} files, ${Object.keys(events).length} events`);
