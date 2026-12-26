/* Lanebreakers - match engine: map, units, combat, economy, objectives.
   Pure simulation at a fixed step. The view reads its state and drains game.ev for effects. */
'use strict';
const M = 140, STEP = 1 / 30, PI2 = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/* ---------- Map ---------- */
const swap = p => [p[1], p[0]], anti = p => [M - p[1], M - p[0]], both = p => [M - p[0], M - p[1]];
const four = p => [p, swap(p), anti(p), both(p)];
const LANES = {
  top: [[22, 22], [17, 36], [16, 104], [20, 116], [24, 120], [36, 124], [104, 123], [118, 118]],
  mid: [[22, 22], [118, 118]],
  bot: [[22, 22], [36, 17], [104, 16], [116, 20], [120, 24], [124, 36], [123, 104], [118, 118]]
};
const LANE_LEN = {}, LANE_SEG = {};
for (const k in LANES) { let s = 0; LANE_SEG[k] = LANES[k].slice(1).map((b, i) => { const a = LANES[k][i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), o = { a, b, l, s }; s += l; return o; }); LANE_LEN[k] = s; }
function lanePt(k, s) { const L = LANE_SEG[k]; s = clamp(s, 0, LANE_LEN[k]); let g = L[0]; for (const q of L) if (s >= q.s) g = q; const t = (s - g.s) / g.l; return { x: g.a[0] + (g.b[0] - g.a[0]) * t, y: g.a[1] + (g.b[1] - g.a[1]) * t, nx: -(g.b[1] - g.a[1]) / g.l, ny: (g.b[0] - g.a[0]) / g.l }; }
function laneAt(k, x, y) { let best = 1e9, r = 0; for (const g of LANE_SEG[k]) { const dx = g.b[0] - g.a[0], dy = g.b[1] - g.a[1], t = clamp(((x - g.a[0]) * dx + (y - g.a[1]) * dy) / (g.l * g.l), 0, 1), d = Math.hypot(x - g.a[0] - dx * t, y - g.a[1] - dy * t); if (d < best) { best = d; r = g.s + t * g.l; } } return { s: r, d: best }; }

const WALLS = [];
for (const [a, b, r] of [
  [[25.5, 42], [25.5, 58], 1.5], [[25.5, 70], [25.5, 88], 1.5],
  [[33, 47], [40, 54], 1.4], [[48, 62], [53, 67], 1.4],
  [[30, 98], [38, 90], 1.4], [[47, 81], [52, 76], 1.3],
  [[33, 69], [41, 73], 1.4], [[26.5, 58], [30, 60], 1.3]
]) { const A = four(a), B = four(b); for (let i = 0; i < 4; i++) WALLS.push({ a: A[i], b: B[i], r }); }
const BUSHES = [];
for (const [p, r] of [[[24.5, 64], 3], [[58, 80], 3.2], [[27, 105], 3.4], [[45, 76], 2.8]]) for (const q of four(p)) BUSHES.push({ x: q[0], y: q[1], r });
const CAMPS = [];
{ const base = [['ember', [31, 82]], ['beetle', [43, 65]], ['howler', [32, 52]]];
  for (const [k, p] of base) four(p).forEach((q, i) => { const kind = k === 'ember' && (i === 1 || i === 2) ? 'azure' : k; CAMPS.push({ kind, x: q[0], y: q[1], side: i < 2 ? 0 : 1 }); }); }
const PITS = { wyrm: { x: 96, y: 44 }, colossus: { x: 44, y: 96 } };
const FOUNT = [{ x: 9, y: 9 }, { x: 131, y: 131 }];
const CORE = [{ x: 22, y: 22 }, { x: 118, y: 118 }];
const TURRETS = [];
for (const [lane, tier, p] of [['top', 0, [12.5, 95]], ['top', 1, [12.5, 68]], ['top', 2, [13.5, 41]], ['bot', 0, [95, 12.5]], ['bot', 1, [68, 12.5]], ['bot', 2, [41, 13.5]], ['mid', 0, [60.5, 55.5]], ['mid', 1, [48.5, 43.5]], ['mid', 2, [37, 32]]]) {
  TURRETS.push({ team: 0, lane, tier, x: p[0], y: p[1] });
  TURRETS.push({ team: 1, lane: lane === 'top' ? 'bot' : lane === 'bot' ? 'top' : 'mid', tier, x: M - p[0], y: M - p[1] });
}
function segD(x, y, w) { const dx = w.b[0] - w.a[0], dy = w.b[1] - w.a[1], t = clamp(((x - w.a[0]) * dx + (y - w.a[1]) * dy) / (dx * dx + dy * dy), 0, 1), px = w.a[0] + dx * t, py = w.a[1] + dy * t; return { d: Math.hypot(x - px, y - py), px, py }; }

/* Navigation grid, one cell per unit of ground. */
const NAV = new Uint8Array(M * M);
for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) { const cx = x + .5, cy = y + .5; if (cx < 3 || cy < 3 || cx > M - 3 || cy > M - 3) NAV[y * M + x] = 1; for (const w of WALLS) if (segD(cx, cy, w).d < w.r + .85) { NAV[y * M + x] = 1; break; } }
const navBlocked = (x, y) => x < 0 || y < 0 || x >= M || y >= M || NAV[(y | 0) * M + (x | 0)] === 1;
function losClear(ax, ay, bx, by) { const d = Math.hypot(bx - ax, by - ay), n = Math.ceil(d / .5); for (let i = 1; i < n; i++) { const t = i / n; if (navBlocked(ax + (bx - ax) * t, ay + (by - ay) * t)) return false; } return true; }
function nearFree(x, y) { x = clamp(x, 3.5, M - 3.5); y = clamp(y, 3.5, M - 3.5); if (!navBlocked(x, y)) return [x, y]; for (let r = 1; r < 9; r++) for (let i = 0; i < 16; i++) { const q = i / 16 * PI2, a = x + Math.cos(q) * r, b = y + Math.sin(q) * r; if (!navBlocked(a, b)) return [a, b]; } return [x, y]; }
const _g = new Float32Array(M * M), _from = new Int32Array(M * M), _st = new Int32Array(M * M); let _stamp = 0;
function findPath(ax, ay, bx, by) {
  [ax, ay] = nearFree(ax, ay);[bx, by] = nearFree(bx, by);
  const s = (ay | 0) * M + (ax | 0), e = (by | 0) * M + (bx | 0), ex = bx | 0, ey = by | 0; _stamp++;
  const hp = [], hv = []; const push = (v, p) => { let i = hp.length; hp.push(p); hv.push(v); while (i) { const q = (i - 1) >> 1; if (hp[q] <= p) break; hp[i] = hp[q]; hv[i] = hv[q]; i = q; } hp[i] = p; hv[i] = v; };
  const pop = () => { const r = hv[0], p = hp.pop(), v = hv.pop(), n = hp.length; if (n) { let i = 0; for (; ;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && hp[c + 1] < hp[c]) c++; if (hp[c] >= p) break; hp[i] = hp[c]; hv[i] = hv[c]; i = c; } hp[i] = p; hv[i] = v; } return r; };
  const H = (x, y) => { const dx = Math.abs(x - ex), dy = Math.abs(y - ey); return (dx + dy - .586 * Math.min(dx, dy)) * 1.05; };
  _g[s] = 0; _st[s] = _stamp; _from[s] = -1; push(s, 0); let ok = false, n = 0;
  while (hp.length && n++ < 14000) { const c = pop(); if (c === e) { ok = true; break; } const cx = c % M, cy = (c / M) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const nx = cx + dx, ny = cy + dy, k = ny * M + nx; if (navBlocked(nx, ny)) continue; if (dx && dy && (NAV[cy * M + nx] || NAV[ny * M + cx])) continue; const ng = _g[c] + (dx && dy ? 1.414 : 1); if (_st[k] !== _stamp || ng < _g[k]) { _st[k] = _stamp; _g[k] = ng; _from[k] = c; push(k, ng + H(nx, ny)); } } }
  if (!ok) return [[bx, by]];
  const out = []; for (let c = e; c >= 0; c = _from[c]) out.push([(c % M) + .5, ((c / M) | 0) + .5]); out.reverse(); out.push([bx, by]); return out;
}

/* Pacing, all in one place. Matches are meant to last about a quarter of an hour.
   pvp: hero damage to heroes (true damage is exempt)   turretHp, coreHp: toughness of the buildings
   shield: turrets take this share of damage until `shieldFor` seconds   xp: experience needed per level
   colossus: when it first wakes   push, group: the minute bots start sieging, and go as five */
const PACE = { pvp: .82, turretHp: 1.5, coreHp: 1.35, shield: .55, shieldFor: 300, xp: 1.35, colossus: 480, push: 7, group: 11 };
const XP_NEED = l => Math.round((95 + 62 * l) * PACE.xp);   // experience from level l to l + 1
const MAX_LVL = 15;
const BUFF_NAMES = { stun: 'Stunned', root: 'Rooted', slow: 'Slowed' };

class Game {
  constructor(o = {}) {
    this.rs = (o.seed || (Math.random() * 1e9)) >>> 0; this.t = 0; this.n = 0; this.units = []; this.heroes = []; this.projs = []; this.zones = []; this.timers = []; this.ev = []; this.over = null;
    this.diff = o.diff ?? 1; this.byId = new Map(); this.kills = [0, 0]; this.turretKills = [0, 0]; this.bossKills = [0, 0]; this.waveT = 6; this.wave = 0; this.first = false; this.tag = null; this.lanesOpen = [{}, {}];
    this.strat = [{ k: 'lane' }, { k: 'lane' }]; this.input = { mx: 0, my: 0, atk: null };
    /* 5v5 uses all three lanes. The smaller matches are fought down the middle one. */
    this.mode = o.mode === 1 || o.mode === 3 ? o.mode : 5; this.lanes = this.mode === 5 ? ['top', 'mid', 'bot'] : ['mid'];
    for (let i = 0; i < 2; i++) this.mkCore(i);
    const fort = { 1: .65, 3: .9, 5: 1 }[this.mode];
    for (const t of TURRETS) if (this.lanes.includes(t.lane)) this.mk('turret', t.team, t.x, t.y, { lane: t.lane, tier: t.tier, r: 1.7, mhp: Math.round((4000 + 700 * t.tier) * fort * PACE.turretHp), atk: 300 + 45 * t.tier, arm: 50, mr: 50, as: .85, rng: 10.5, mob: false, sight: 17, name: 'Turret', heat: 0 });
    this.camps = CAMPS.map((c, i) => ({ ...c, i, next: 20, u: null }));
    const duel = this.mode === 1; this.boss = { wyrm: { next: duel ? Infinity : 120, u: null, n: 0 }, colossus: { next: duel ? Infinity : PACE.colossus, u: null, n: 0 } };
    this.draft(o);
    this.tick0 = 0;
  }
  rnd() { let t = this.rs += 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  d(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  mk(kind, team, x, y, o) {
    const u = Object.assign({ id: ++this.n, kind, team, x, y, px: x, py: y, f: team ? -2.36 : .78, r: .7, mhp: 100, atk: 0, pow: 0, arm: 0, mr: 0, as: 1, ms: 5, rng: 2, sight: 14, buffs: [], cdA: 0, wind: 0, tgt: null, seen: [true, true], dead: false, stun: 0, root: 0, slow: 0, shield: 0, unt: 0, inv: 0, dash: null, hurtT: -99, rev: 0, by: {}, mv: 0, bush: -1 }, o);
    u.hp = u.mhp; u.seen = [team === 0 || kind === 'turret' || kind === 'core', team === 1 || kind === 'turret' || kind === 'core']; this.units.push(u); this.byId.set(u.id, u); return u;
  }
  mkCore(i) { this['core' + i] = this.mk('core', i, CORE[i].x, CORE[i].y, { r: 2.8, mhp: Math.round(7500 * PACE.coreHp * { 1: .65, 3: .9, 5: 1 }[this.mode]), atk: 380, arm: 50, mr: 50, as: .9, rng: 11, mob: false, sight: 20, name: 'Core', heat: 0 }); }

  /* ---------- Draft: each team gets one hero per position; spare heroes sit a match out.
     A 3v3 team is a front liner, a mid or jungler and a marksman. A duel is any two heroes. ---------- */
  draft(o) {
    const groups = { 5: [['roam'], ['top'], ['jungle'], ['mid'], ['bot']], 3: [['roam', 'top'], ['jungle', 'mid'], ['bot']], 1: [['roam', 'top', 'jungle', 'mid', 'bot']] }[this.mode], teams = [[], []], me = o.hero || 'rafe';
    for (const g of groups) { const pool = HERO_IDS.filter(k => g.includes(HEROES[k].slot)), pick = () => pool.splice(Math.floor(this.rnd() * pool.length), 1)[0]; const want = pool.includes(me) ? me : (o.allies || []).find(k => pool.includes(k)); teams[0].push(want ? pool.splice(pool.indexOf(want), 1)[0] : pick()); teams[1].push(pick()); }
    teams.forEach((ids, team) => ids.forEach((id, i) => {
      const D = HEROES[id], f = FOUNT[team], q = i / this.mode * PI2, slot = this.mode === 1 ? 'mid' : D.slot, spell = SPELL_FOR[D.slot] === 'smite' && slot !== 'jungle' ? 'finish' : SPELL_FOR[D.slot];
      const lane = this.mode < 5 || slot === 'jungle' ? 'mid' : slot === 'roam' ? 'bot' : slot;
      const h = this.mk('hero', team, f.x + Math.cos(q) * 2.5, f.y + Math.sin(q) * 2.5, { def: D, hero: id, name: D.name, slot, r: .85, sight: 20, lvl: 1, xp: 0, gold: 300, earned: 300, items: [], sk: [0, 0, 0], pts: 1, cd: [0, 0, 0], spell, cdS: 0, cdH: 0, k: 0, de: 0, as_: 0, cs: 0, dd: 0, dt: 0, hd: 0, td: 0, focus: 0, log: [], recap: null, streak: 0, multi: 0, multiT: -99, bot: true, ai: { next: this.rnd() * .5, lane }, recall: 0, dawnT: -999, oathT: -999, resp: 0 });
      this.heroes.push(h);
      if (team === 0 && id === me) { this.me = h; if (!o.botPlayer) h.bot = false; if (o.spell && SPELLS[o.spell] && !SPELLS[o.spell].inborn) h.spell = o.spell; }
      this.calc(h); h.hp = h.mhp; h.mana = h.mmp;
      if (h.bot) this.autoSkill(h);
    }));
  }

  /* ---------- Stats ---------- */
  calc(h) {
    const b = h.def.base, L = h.lvl - 1, s = {}; for (const id of h.items) { const I = ITEMS[id].s; for (const k in I) s[k] = (s[k] || 0) + I[k]; }
    h.fxs = {}; for (const id of h.items) if (ITEMS[id].fx) h.fxs[ITEMS[id].fx] = 1;
    let ms = 0, asb = 0, dr = 0, ls = 0, shred = 0, mrs = 0, em = 0, az = 0; for (const f of h.buffs) { if (f.k === 'ms') ms += f.v; else if (f.k === 'as' || f.k === 'aim8') asb += f.v; else if (f.k === 'home') ms += f.v; else if (f.k === 'ls') ls += f.v; else if (f.k === 'shred') shred = f.v; else if (f.k === 'mrshred') mrs = f.v; else if (f.k === 'ember') em = 1; else if (f.k === 'azure') az = 1; else if (f.k === 'chill') asb -= f.v; }
    const old = h.mhp, om = h.mmp || 0;
    h.mhp = Math.round(b.hp + b.hpG * L + (s.hp || 0)); h.mmp = b.mp + b.mpG * L * .45 + (s.mp || 0);
    if (h.mhp > old && !h.dead && old > 100) h.hp += h.mhp - old; if (h.mmp > om && om) h.mana += h.mmp - om;
    h.hp = Math.min(h.hp, h.mhp); h.mana = Math.min(h.mana, h.mmp);
    h.baseAtk = b.atk + b.atkG * L; h.atk = h.baseAtk + (s.atk || 0); h.pow = (s.pow || 0) * (h.fxs.comet ? 1.22 : 1);
    h.arm = (b.arm + b.armG * L + (s.arm || 0)) * (1 - shred); h.mr = (b.mr + b.mrG * L + (s.mr || 0)) * (1 - mrs);
    h.as = Math.min(2.8, b.as * (1 + b.asG * L + (s.as || 0) + asb)); h.ms = Math.min(11, (b.ms + (s.ms || 0)) * (1 + ms));
    h.crit = s.crit || 0; h.critD = 1.75 + (s.critD || 0); h.ls = (s.ls || 0) + ls; h.sv = s.sv || 0; h.cdr = Math.min(.4, (s.cdr || 0) + (az ? .1 : 0)); h.pen = s.pen || 0; h.mpen = s.mpen || 0; h.mpenF = s.mpenF || 0; h.reg = b.reg + L * .8 + (s.reg || 0); h.rng = b.rng; h.em = em; h.az = az; h.tough = h.fxs.tough ? .75 : 1;
  }

  /* ---------- Buffs and control ---------- */
  has(u, k) { for (const f of u.buffs) if (f.k === k && f.t > 0) return f; return null; }
  buff(u, k, t, v, src) { if (u.dead) return; if (k !== 'shield') { const o = u.buffs.find(f => f.k === k && (f.src === src || k !== 'dot')); if (o) { if (k === 'warp') { o.v = Math.min(5, o.v + 1); o.t = t; return; } if (k === 'glow' || v >= o.v || t > o.t) { o.t = Math.max(o.t, t); o.v = k === 'aim8' ? v : Math.max(o.v, v); o.src = src; } this.agg(u); return; } } u.buffs.push({ k, t, m: t, v, src }); this.agg(u); }
  cc(u, k, t, src, v = 0, up) { if (u.dead || u.mob === false || u.boss || u.unt || this.has(u, 'immune')) return; if (k === 'slow' && this.has(u, 'noslow')) return; const d = t * (u.tough || 1); this.buff(u, k, d, v || 1, src); if (k === 'stun') { u.wind = 0; if (u.recall) u.recall = 0; if (up) u.air = { t: 0, d: Math.min(d, .8) }; if (u.kind === 'hero') this.ev.push({ k: 'cc', id: u.id, n: BUFF_NAMES[k] }); } }
  cleanse(u) { u.buffs = u.buffs.filter(f => !['stun', 'root', 'slow', 'shred', 'mrshred', 'chill'].includes(f.k)); this.agg(u); }
  dot(u, src, t, dps, type, tag) { if (u.dead || u.mob === false) return; const o = u.buffs.find(f => f.k === 'dot' && f.tag === tag && f.src === src); if (o) { o.t = t; o.v = dps; } else u.buffs.push({ k: 'dot', t, m: t, v: dps, src, type, tag, a: 0 }); }
  agg(u) { u.stun = u.root = u.slow = u.shield = u.unt = u.inv = u.lock = 0; for (const f of u.buffs) { if (f.t <= 0) continue; if (f.k === 'slow') u.slow = Math.max(u.slow, f.v); else if (f.k === 'shield') u.shield += f.v; else if (f.k === 'stun' || f.k === 'root' || f.k === 'unt' || f.k === 'inv' || f.k === 'lock') u[f.k] = Math.max(u[f.k], f.t); } }
  tickBuffs(u, dt) { if (!u.buffs.length) { return; } for (const f of u.buffs) { f.t -= dt; if (f.k === 'dot') { f.a += dt; if (f.a >= .5) { f.a -= .5; this.dmg(f.src, u, f.v * .5, f.type, { dot: 1 }); if (u.dead) return; } } } u.buffs = u.buffs.filter(f => f.t > 0 && !(f.k === 'shield' && f.v <= 0)); this.agg(u); }

  /* ---------- Helpers used by skills ---------- */
  fx(n, p, o) { this.ev.push({ k: 'fx', n, x: p.x, y: p.y, id: p.id, tag: this.tag, ...o }); }
  sfx(n, p) { this.ev.push({ k: 'sfx', n, x: p.x, y: p.y, id: p.id }); }
  passive(h) { this.ev.push({ k: 'passive', id: h.id, x: h.x, y: h.y }); }
  /* Which ability is acting ({ id, i }), so sounds can follow it into projectiles, zones, dashes and delayed hits. */
  tagged(tag, fn) { const was = this.tag; this.tag = tag; fn(); this.tag = was; }
  say(txt, o) { this.ev.push({ k: 'say', txt, ...o }); }
  after(t, fn) { this.timers.push({ t: this.t + t, fn, tag: this.tag }); }
  warn(x, y, r, t, team) { this.ev.push({ k: 'fx', n: 'warn', x, y, r, dur: t, team }); }
  foe(u, team) { return u.team !== team && !u.dead && !u.unt && u.kind !== 'turret' && u.kind !== 'core'; }
  area(x, y, r, team, fn) { for (const u of this.units.slice()) if (this.foe(u, team) && Math.hypot(u.x - x, u.y - y) < r + u.r) fn(u); }
  line(h, x, y, dx, dy, len, w, fn) { this.area(x + dx * len / 2, y + dy * len / 2, len / 2 + w, h.team, u => { const ax = u.x - x, ay = u.y - y, s = ax * dx + ay * dy, q = Math.abs(ax * dy - ay * dx); if (s > -u.r && s < len + u.r && q < w / 2 + u.r) fn(u); }); }
  cone(h, dx, dy, r, half, fn) { const b = Math.atan2(dy, dx); this.area(h.x, h.y, r, h.team, u => { let q = Math.atan2(u.y - h.y, u.x - h.x) - b; q = Math.atan2(Math.sin(q), Math.cos(q)); if (Math.abs(q) < half || this.d(u, h) < 1.6) fn(u); }); }
  proj(h, o) { const p = Object.assign({ id: ++this.n, x: h.x + (o.dx || 0) * .8, y: h.y + (o.dy || 0) * .8, z: 1.2, src: h, team: h.team, trav: 0, done: new Set(), w: .6, tag: this.tag }, o); if (p.tag && !o.homing) this.ev.push({ k: 'proj', id: p.tag.id, i: p.tag.i, x: p.x, y: p.y }); p.px = p.x; p.py = p.y; this.projs.push(p); return p; }
  zone(h, o) { const z = Object.assign({ id: ++this.n, src: h, team: h.team, t: 0, a: 0, tag: this.tag }, o); this.zones.push(z); return z; }
  put(u, x, y) { [u.x, u.y] = nearFree(x, y); u.px = u.x; u.py = u.y; u.path = null; }
  dash(u, x, y, o) { if (u.mob === false || u.boss || (u.root && !o.forced)) { if (o.end) o.end(); return; } x = clamp(x, 3.5, M - 3.5); y = clamp(y, 3.5, M - 3.5); const d = Math.hypot(x - u.x, y - u.y) || .01, t = o.t || d / (o.sp || 24); u.dash = { x0: u.x, y0: u.y, x, y, t: 0, d: t, hit: o.hit, end: o.end, w: o.w || 1.5, hop: o.hop || 0, set: new Set(), forced: o.forced, tag: this.tag }; if (o.unt) this.buff(u, 'unt', t, 1, u); u.wind = 0; u.path = null; if (!o.forced) u.f = Math.atan2(y - u.y, x - u.x); }
  heal(src, u, a) { if (u.dead) return; if (src && src.fxs && src.fxs.bell && a > 5) a *= 1.22; if (this.has(u, 'anti')) a *= .5; a = Math.min(a, u.mhp - u.hp); if (a <= 0) return; u.hp += a; if (src && src.kind === 'hero') src.hd += a; if (a > 25) this.ev.push({ k: 'num', x: u.x, y: u.y, a: Math.round(a), c: 'heal', id: u.id, s: src && src.id }); }

  /* Show a unit to one team, through fog, bushes and invisibility. */
  track(u, team, t) { if (team > 1 || u.team === team) return; u.tr = u.tr || [0, 0]; u.tr[team] = Math.max(u.tr[team], this.t + t); u.seen[team] = true; }

  /* ---------- Damage ---------- */
  invuln(u) {
    if (u.kind === 'turret' && u.tier > 0) return this.units.some(v => v.kind === 'turret' && !v.dead && v.team === u.team && v.lane === u.lane && v.tier === u.tier - 1);
    if (u.kind === 'core') return !this.lanes.some(l => !this.units.some(v => v.kind === 'turret' && !v.dead && v.team === u.team && v.lane === l)); return false;
  }
  dmg(src, u, a, type, o = {}) {
    if (!u || u.dead || u.unt || this.over) return 0; const hero = src && src.kind === 'hero', th = u.kind === 'hero';
    if (u.mob === false && (u.kind === 'turret' || u.kind === 'core')) { if (this.invuln(u)) { if (hero) this.ev.push({ k: 'num', x: u.x, y: u.y, a: 'Shielded', c: 'info', id: u.id, s: src.id }); return 0; } let cover = false; for (const v of this.units) if (v.kind === 'minion' && !v.dead && v.team !== u.team && this.d(v, u) < 13) { cover = true; break; } if (!cover) a *= .35; if (u.kind === 'turret' && this.t < PACE.shieldFor) a *= PACE.shield; }
    if (hero) {
      if (src.def.mod && type !== 'true') a = src.def.mod(this, src, u, a); if (src.em && !o.dot) a *= 1.08;
      if (th) { if (src.fxs.last && u.hp / u.mhp < .4) a *= 1.18; if (src.fxs.warpath && !o.dot) { const w = this.has(src, 'warp'); if (w) a *= 1 + w.v * .025; this.buff(src, 'warp', 4, 1, src); } }
      if (src.team === 1 && th && u === this.me && this.diff === 0) a *= .72;
    }
    if (hero && th && type !== 'true') a *= PACE.pvp;
    if (th && u.fxs.still && o.skill) a *= .88;
    if (type === 'phy') { const r = Math.max(0, u.arm * (1 - ((src && src.pen) || 0))); a *= 110 / (110 + r); }
    else if (type === 'mag') { const s = u.kind !== 'hero' && this.has(u, 'mrshred'); const r = Math.max(0, u.mr * (s ? 1 - s.v : 1) * (1 - ((src && src.mpen) || 0)) - ((src && src.mpenF) || 0)); a *= 110 / (110 + r); }
    if (u.boss && hero && !o.smite) a *= .9;
    const full = a; if (th) { if (this.has(u, 'home')) { u.buffs = u.buffs.filter(f => f.k !== 'home'); this.agg(u); } if (full >= 1) this.note(u, src, full, o); } if (hero && (u.kind === 'turret' || u.kind === 'core')) src.td += full;
    if (u.shield > 0) { for (const f of u.buffs) if (f.k === 'shield' && f.v > 0) { const s = Math.min(f.v, a); f.v -= s; a -= s; if (a <= 0) break; } this.agg(u); }
    u.hp -= a; u.hurtT = this.t; const by = this.tag; if (by && src && src.id === by.id && !o.dot && !o.basic) this.ev.push({ k: 'impact', id: by.id, i: by.i, to: u.id, x: u.x, y: u.y }); if (u.recall && !o.dot) u.recall = 0; if (src) { u.lastBy = src; if (hero) { u.by[src.id] = this.t; src.fightT = this.t; } }
    if (hero) { if (th) { src.dd += full; u.dt += full; } if (o.basic && src.ls) this.heal(null, src, full * src.ls * (u.kind === 'minion' ? .7 : 1)); if (o.skill && src.sv) this.heal(null, src, full * src.sv * (th ? 1 : .4)); }
    if (th && src && src.kind !== 'hero') u.dt += full;
    if (full >= 1 && (hero || th)) this.ev.push({ k: 'num', x: u.x, y: u.y, a: Math.round(full), c: o.crit ? 'crit' : type, id: u.id, s: src && src.id, dot: o.dot });
    if (hero && th) { u.aggro = { id: src.id, t: this.t }; src.hitHero = this.t; }
    if (u.kind === 'monster' && src) u.tgt = u.tgt || src;
    if (o.skill && hero && !u.dead && u.hp > 0) { if (src.def.onHit) src.def.onHit(this, src, u); if (src.fxs.frost) this.cc(u, 'slow', 1.5, src, .2); if (src.fxs.burn) this.dot(u, src, 3, Math.min(u.mhp * .012, th ? 1e9 : 70), 'mag', 'ever'); }
    if (hero && src.def.onDmg && !u.dead) src.def.onDmg(this, src, u);
    /* A claimed zone adds true damage to hits from its owner's team. */
    if (hero && type !== 'true' && !o.dot && !o.noproc && u.hp > 0) for (const z of this.zones) if (z.claim && z.team === src.team && u.team !== z.team && !z.end && (z.next.get(u.id) || 0) <= this.t && inHex(u.x, u.y, z)) { z.next.set(u.id, this.t + .8); this.dmg(z.src, u, z.claim, 'true'); if (u.dead) return full; }
    if (u.hp > 0 && th && u.def.onHurt && !o.dot) u.def.onHurt(this, u, src);
    if (th && u.fxs.oath && u.hp > 0 && u.hp < u.mhp * .3 && this.t - u.oathT > 60) { u.oathT = this.t; this.buff(u, 'shield', 4, 900, u); }
    if (u.hp <= 0) { if (th && u.fxs.dawn && this.t - u.dawnT > 150) { u.dawnT = this.t; u.hp = 1; u.buffs = []; this.buff(u, 'unt', 2, 1, u); this.buff(u, 'lock', 2, 1, u); this.fx('nova', u, { r: 4, c: 0xffe08a }); this.after(2, () => { if (!u.dead) u.hp = Math.max(u.hp, u.mhp * .35); }); return full; } this.kill(u, src); }
    return full;
  }
  /* What hurt a hero, kept for ten seconds so the recap after a death can name it. */
  note(u, src, a, o) {
    const by = this.tag; let what = 'Attack', name = src ? src.name : 'The arena', hero = null;
    if (src && src.kind === 'hero') { hero = src.hero; what = o.basic ? 'Basic attack' : o.dot ? 'Lingering damage' : by && by.id === src.id ? (by.i < 3 ? src.def.skills[by.i] : SPELLS[by.i === 3 ? src.spell : 'mend']).name : 'Passive'; }
    else if (src && src.kind === 'minion') name = src.sub === 'colossus' ? 'Colossus' : 'Minions';
    u.log = u.log.filter(e => e.t > this.t - 10); u.log.push({ t: this.t, name, what, hero, a });
  }
  recapOf(u, killer, src) {
    const sum = new Map(); for (const e of u.log) if (e.t > this.t - 10) { const k = e.name + '|' + e.what, r = sum.get(k) || { name: e.name, what: e.what, hero: e.hero, a: 0 }; r.a += e.a; sum.set(k, r); }
    const rows = [...sum.values()].sort((a, b) => b.a - a.a).map(r => ({ ...r, a: Math.round(r.a) })), by = killer || src;
    return { by: { name: by ? by.kind === 'minion' ? 'Minions' : by.name : 'The arena', hero: by && by.hero || null }, rows: rows.slice(0, 3), total: rows.reduce((s, r) => s + r.a, 0) };
  }

  /* ---------- A target the player picked by tapping it ---------- */
  focusOn(h, u) { if (!u) { h.focus = 0; return false; } if (u.team === h.team || !this.valid(h, u)) return false; h.focus = u.id; return true; }
  focused(h, reach) { const u = h.focus && this.byId.get(h.focus); return u && this.valid(h, u) && this.d(h, u) <= reach + u.r ? u : null; }

  basicHit(u, t, mul = 1) {
    if (t.dead || t.unt) return; let a = u.atk * mul, crit = false;
    if (u.kind === 'hero') {
      if (u.crit && this.rnd() < u.crit) { a *= u.critD; crit = true; } const m = this.has(u, 'amb'); if (m) { a += m.v; m.t = 0; crit = true; this.fx('slashx', t, { c: 0xa8f5cf }); } if (u.fxs.giant && t.kind !== 'turret' && t.kind !== 'core') a += Math.min(t.hp * .05, t.kind === 'hero' ? 1e9 : 80);
    }
    if ((t.kind === 'turret' || t.kind === 'core') && u.kind === 'hero') a += u.pow * .35;
    const big = t.kind === 'hero' && t.fxs.bramble && u.kind === 'hero', d = this.dmg(u, t, a, 'phy', { basic: 1, crit }); if (big && d) { this.dmg(t, u, d * .22, 'mag', { dot: 1 }); this.buff(u, 'anti', 3, 1, t); }
    if (u.kind === 'hero' && mul === 1) { if (u.def.onAtk && !t.dead && t.kind !== 'turret' && t.kind !== 'core') u.def.onAtk(this, u, t); if (u.em && !t.dead) this.cc(t, 'slow', 1, u, .15); }
    if (u.kind === 'turret' || u.kind === 'core') { if (t.kind === 'hero') u.heat = Math.min(4, u.heat + 1); }
  }

  /* ---------- Attack cycle ---------- */
  inRange(u, t, x = 0) { return this.d(u, t) <= u.rng + t.r + x; }
  valid(u, t) { return t && !t.dead && !t.unt && t.team !== u.team && this.sees(u.team, t); }
  sees(team, t) { return t.team === team || (team < 2 ? t.seen[team] : !t.inv); }
  strike(u, t) { if (u.cdA > 0 || u.wind > 0 || u.stun || u.lock || this.has(u, 'noatk')) return false; const as = u.as; u.wt = t; u.wind = Math.min(.22, .28 / as); u.cdA = 1 / as; u.f = Math.atan2(t.y - u.y, t.x - u.x); u.anim = { k: 'atk', t: 0, d: Math.min(.5, .9 / as) }; if (u.recall) u.recall = 0; const iv = this.has(u, 'inv'); if (iv) { iv.t = 0; this.agg(u); } u.rev = this.t + 1; return true; }
  attackTick(u, dt) {
    if (u.cdA > 0) u.cdA -= dt; if (u.wind > 0) { u.wind -= dt; if (u.wind <= 0) { const t = u.wt; if (t && !t.dead && this.d(u, t) < u.rng + t.r + 3) this.release(u, t); } }
  }
  release(u, t) {
    const go = (t, mul) => { if (u.rng < 5) { this.basicHit(u, t, mul); this.ev.push({ k: 'hit', x: t.x, y: t.y, h: u.kind === 'hero', id: u.id }); } else this.proj(u, { homing: t, sp: u.kind === 'turret' || u.kind === 'core' ? 22 : 24, look: u.kind === 'turret' || u.kind === 'core' ? 'bolt' : u.kind === 'hero' ? 'shot' : 'pellet', c: u.kind === 'hero' ? parseInt(u.def.color.slice(1), 16) : u.team ? 0xff6a55 : 0x6aa5ff, z: u.kind === 'turret' ? 5 : u.kind === 'core' ? 4 : 1.2, mul, on: 1 }); };
    if (u.kind === 'turret' || u.kind === 'core') { go(t, t.kind === 'hero' ? 1 + .3 * u.heat : t.sub === 'siege' ? .7 : 1); this.sfx('turret', u); } else if (u.boss) { this.fx('slam', t, { r: 3, c: u.sub === 'wyrm' ? 0x4bd0c8 : 0xc46be0 }); for (const v of this.units.slice()) if (v.team !== u.team && !v.dead && v.kind !== 'turret' && this.d(v, t) < 3 + v.r) this.dmg(u, v, u.atk, 'phy'); } else go(t, 1);
    if (u.kind === 'hero') { this.sfx(u.rng < 5 ? 'swing' : 'shot', u); const s = this.has(u, 'split'); if (s) { let n = 0; for (const v of this.units) if (n < 2 && v !== t && this.foe(v, u.team) && v.seen[u.team] && this.inRange(u, v)) { go(v, s.v); n++; } } }
  }

  /* ---------- Movement ---------- */
  walk(u, dx, dy, dt) { if (u.root || u.stun || u.lock || u.wind > 0) return; const l = Math.hypot(dx, dy); if (l < .01) return; const s = u.ms * (1 - u.slow) * dt * Math.min(1, l); dx /= l; dy /= l; u.x += dx * s; u.y += dy * s; if (u.cdA < 1 / u.as - .3 || !u.anim) u.f = Math.atan2(dy, dx); u.mv = 1; this.collide(u, dx, dy); }
  collide(u, dx = 0, dy = 0) {
    for (const w of WALLS) { const q = segD(u.x, u.y, w), m = w.r + u.r * .8; if (q.d < m) { let nx = u.x - q.px, ny = u.y - q.py; if (q.d < .01) { nx = 1; ny = 0; } else { nx /= q.d; ny /= q.d; } u.x = q.px + nx * m; u.y = q.py + ny * m; } }
    for (const w of this.solids || []) if (!w.dead) { const m = w.r + u.r * .8, ax = u.x - w.x, ay = u.y - w.y, d = Math.hypot(ax, ay) || .01; if (d < m) { const sd = dx * ay - dy * ax >= 0 ? 1 : -1; u.x = w.x + ax / d * m - dy * .05 * sd; u.y = w.y + ay / d * m + dx * .05 * sd; } }
    u.x = clamp(u.x, 3.2, M - 3.2); u.y = clamp(u.y, 3.2, M - 3.2);
  }
  goto(u, x, y, dt, stop = .4) {
    const d = Math.hypot(x - u.x, y - u.y); if (d < stop) return true;
    if (losClear(u.x, u.y, x, y)) { u.path = null; this.walk(u, x - u.x, y - u.y, dt); return false; }
    if (!u.path || this.t > u.pathT || Math.hypot(u.pgx - x, u.pgy - y) > 3) { u.path = findPath(u.x, u.y, x, y); u.pathI = 0; u.pathT = this.t + 1.2 + this.rnd() * .5; u.pgx = x; u.pgy = y; }
    const P = u.path; let i = u.pathI; while (i < P.length - 1 && Math.hypot(P[i][0] - u.x, P[i][1] - u.y) < 1) i++; for (let j = Math.min(P.length - 1, i + 14); j > i; j--) if (losClear(u.x, u.y, P[j][0], P[j][1])) { i = j; break; } u.pathI = i;
    this.walk(u, P[i][0] - u.x, P[i][1] - u.y, dt); return false;
  }
  dashTick(u, dt) {
    const D = u.dash; D.t += dt; const q = Math.min(1, D.t / D.d); u.x = D.x0 + (D.x - D.x0) * q; u.y = D.y0 + (D.y - D.y0) * q; u.hop = D.hop ? Math.sin(q * Math.PI) * D.hop : 0;
    if (D.hit) this.area(u.x, u.y, D.w, u.team, t => { if (!D.set.has(t.id)) { D.set.add(t.id); this.tagged(D.tag, () => D.hit(t)); } });
    if (q >= 1) { u.dash = null; u.hop = 0; if (navBlocked(u.x, u.y)) { const p = nearFree(u.x, u.y); u.x = p[0]; u.y = p[1]; } if (D.end && !u.dead) this.tagged(D.tag, D.end); }
  }

  /* ---------- Casting ---------- */
  ready(h, i) { const s = h.def.skills[i]; return h.sk[i] > 0 && h.cd[i] <= 0 && h.mana >= s.mp && !h.dead; }
  autoAim(h, s) {
    const R = s.type === 'dir' && s.rng > 20 ? 45 : s.rng + (s.type === 'pos' ? (s.r || 0) * .5 : 0); let b = null, bs = 1e9;
    const f = this.focused(h, R); if (f && this.foe(f, h.team) && !(s.heroOnly && f.kind !== 'hero') && !(s.type === 'unit' && f.kind !== 'hero') && !(s.type === 'mob' && f.kind === 'hero')) return f;
    for (const u of this.units) { if (!this.foe(u, h.team) || !this.sees(h.team, u) || s.heroOnly && u.kind !== 'hero') continue; const d = this.d(u, h); if (d > R + u.r) continue; let v = d; if (u.kind === 'hero') v = v * .4 + u.hp / u.mhp * 6 - 60; else if (u.kind === 'monster') v -= 4; if (s.type === 'unit' && u.kind !== 'hero') continue; if (s.type === 'mob' && u.kind === 'hero') continue; if (s.type === 'mob') v = -u.mhp + d; if (v < bs) { bs = v; b = u; } }
    return b;
  }
  aimAt(h, s, t, lead = 0) { let x = t.x, y = t.y; if (lead && t.vx !== undefined) { x += t.vx * lead; y += t.vy * lead; } let dx = x - h.x, dy = y - h.y; const d = Math.hypot(dx, dy) || .01; dx /= d; dy /= d; if (s.type === 'pos' && d > s.rng) { x = h.x + dx * s.rng; y = h.y + dy * s.rng; } return { x, y, dx, dy, t }; }
  cast(h, i, aim) {
    const s = i === 4 ? SPELLS.mend : i === 3 ? SPELLS[h.spell] : h.def.skills[i], me = h === this.me && !h.bot, no = m => { if (me) this.ev.push({ k: 'tip', txt: m }); return false; };
    if (h.dead || this.over) return false; if ((i === 4 ? h.cdH : i === 3 ? h.cdS : h.cd[i]) > 0) return no('Not ready yet'); if (i < 3 && !h.sk[i]) return no('Not learned yet'); if (i < 3 && h.mana < s.mp) return no('Not enough mana');
    if ((h.stun || h.lock || h.dash) && !s.free) return no('Can\'t act right now');
    if (h.root && /Dash|Blink|rush|step|through/i.test(s.name) && s.type === 'dir') return no('Rooted');
    if (!aim && s.type !== 'self') { const t = this.autoAim(h, s); if (t) aim = this.aimAt(h, s, t); else if (s.type === 'unit' || s.type === 'mob') return no('No target in range'); else { const dx = Math.cos(h.f), dy = Math.sin(h.f); aim = { dx, dy, x: h.x + dx * Math.min(6, s.rng), y: h.y + dy * Math.min(6, s.rng) }; } }
    if (s.type === 'unit' && (!aim.t || aim.t.kind !== 'hero' || !this.valid(h, aim.t) || this.d(h, aim.t) > s.rng + 1.5)) return no('No target in range');
    if (s.type === 'mob' && (!aim.t || aim.t.dead)) return no('No target in range');
    aim = aim || { dx: Math.cos(h.f), dy: Math.sin(h.f), x: h.x, y: h.y };
    if (i === 4) h.cdH = s.cd; else if (i === 3) h.cdS = s.cd; else { h.mana -= s.mp; h.cd[i] = h.cdM ? 0 : (s.cd - s.cdL * (h.sk[i] - 1)) * (1 - h.cdr); }
    if (h.recall) h.recall = 0; if (s.type !== 'self') h.f = Math.atan2(aim.dy, aim.dx); h.anim = { k: 'cast', t: 0, d: s.ult ? .55 : .38 }; h.wind = 0; h.rev = this.t + 1.2; const iv = this.has(h, 'inv'); if (iv) { iv.t = 0; this.agg(h); }
    this.ev.push({ k: 'cast', id: h.id, i, ult: s.ult, x: h.x, y: h.y }); this.tagged({ id: h.id, i }, () => { s.cast(this, h, aim, i < 3 ? h.sk[i] : 1); if (i < 3 && h.def.onCast) h.def.onCast(this, h); }); return true;
  }

  /* ---------- Levels, gold, shop ---------- */
  maxSk(h, i) { return i === 2 ? Math.min(3, Math.floor(h.lvl / 4)) : Math.min(6, Math.ceil(h.lvl / 2)); }
  learn(h, i) { if (h.pts > 0 && h.sk[i] < this.maxSk(h, i)) { h.sk[i]++; h.pts--; return true; } return false; }
  autoSkill(h) { let n = 9; while (h.pts > 0 && n--) { if (this.learn(h, 2)) continue; const a = h.sk[0] <= h.sk[1] ? 0 : (h.lvl > 3 && h.sk[0] < 6 ? 0 : 1); if (!this.learn(h, a) && !this.learn(h, 1 - a)) break; } }
  giveXp(h, x) { if (h.lvl >= MAX_LVL) return; h.xp += x; while (h.lvl < MAX_LVL && h.xp >= XP_NEED(h.lvl)) { h.xp -= XP_NEED(h.lvl); h.lvl++; h.pts++; h.ptT = this.t; this.calc(h); this.ev.push({ k: 'lvl', id: h.id }); if (h.bot) this.autoSkill(h); } }
  giveGold(h, g, show, at) { g = Math.round(g); h.gold += g; h.earned += g; if (show && h === this.me) this.ev.push({ k: 'num', x: (at || h).x, y: (at || h).y, a: '+' + g, c: 'gold', id: (at || h).id, s: h.id }); }
  price(h, id) { const I = ITEMS[id]; let p = I.p; if (I.c) { const inv = h.items.slice(); for (const c of I.c) { const k = inv.indexOf(c); if (k >= 0) { inv.splice(k, 1); p -= ITEMS[c].p; } } } return p; }
  canBuy(h, id) { const I = ITEMS[id]; if (h.gold < this.price(h, id)) return 'Not enough gold'; if (I.g === 'Boots' && h.items.some(k => ITEMS[k].g === 'Boots' && !(I.c || []).includes(k))) return 'You already have boots'; if (I.fx && h.items.includes(id)) return 'Already owned'; let used = 0; if (I.c) { const inv = h.items.slice(); for (const c of I.c) { const k = inv.indexOf(c); if (k >= 0) { inv.splice(k, 1); used++; } } } if (h.items.length - used >= 6) return 'All six slots are full'; return null; }
  buy(h, id) { if (this.canBuy(h, id)) return false; h.gold -= this.price(h, id); if (ITEMS[id].c) for (const c of ITEMS[id].c) { const k = h.items.indexOf(c); if (k >= 0) h.items.splice(k, 1); } h.items.push(id); this.calc(h); if (h === this.me) this.ev.push({ k: 'sfx', n: 'buy' }); return true; }
  sell(h, i) { const id = h.items[i]; if (!id) return; h.items.splice(i, 1); h.gold += Math.round(ITEMS[id].p * .6); this.calc(h); if (h === this.me) this.ev.push({ k: 'sfx', n: 'buy' }); }
  /* Next purchase on the recommended build: the finished item if affordable, else a missing part. */
  nextItem(h) { for (const id of h.build || h.def.build) { if (h.items.includes(id)) continue; if (h.gold >= this.price(h, id) && !this.canBuy(h, id)) return id; const inv = h.items.slice(); for (const c of ITEMS[id].c || []) { const k = inv.indexOf(c); if (k >= 0) { inv.splice(k, 1); continue; } return this.canBuy(h, c) ? null : c; } return null; } return null; }

  /* ---------- Death ---------- */
  kill(u, src) {
    u.dead = true; u.hp = 0; u.dash = null; u.diedT = this.t; const at = { x: u.x, y: u.y, id: u.id }; for (const h of this.heroes) if (h.focus === u.id) h.focus = 0; let killer = src && src.kind === 'hero' && src.team !== u.team ? src : null; const recent = Object.keys(u.by).map(k => this.byId.get(+k)).filter(h => h && h.team !== u.team && this.t - u.by[h.id] < 10);
    if (!killer && u.kind === 'hero' && recent.length) killer = recent.sort((a, b) => u.by[b.id] - u.by[a.id])[0];
    this.ev.push({ k: 'die', id: u.id, kind: u.kind, x: u.x, y: u.y, sub: u.sub, team: u.team });
    const near = (r, team) => this.heroes.filter(h => !h.dead && h.team === team && this.d(h, at) < r);
    if (u.kind === 'minion') { const team = 1 - u.team, n = near(15, team); for (const h of n) { const roam = h.slot === 'roam' && this.t < 480 && n.length > 1; this.giveXp(h, u.xpv * 1.12 * (n.length > 1 ? (roam ? .45 : .8) : 1)); if (h !== killer) this.giveGold(h, u.gv * (roam ? .2 : h.slot === 'bot' ? .6 : .42)); } if (killer) { killer.cs++; this.giveGold(killer, u.gv, 1, at); } }
    else if (u.kind === 'monster') {
      const h = killer || recent[0]; if (h) { h.cs += 2; const J = h.slot === 'jungle' ? 1.1 : .9; this.giveGold(h, u.gv * J, 1, at); this.giveXp(h, u.xpv * J); for (const o of near(13, h.team)) if (o !== h) this.giveXp(o, u.xpv * .4); if (u.sub === 'ember' || u.sub === 'azure') { this.buff(h, u.sub, 75, 1, h); } }
      if (u.camp) { u.camp.u = null; u.camp.next = this.t + (u.sub === 'ember' || u.sub === 'azure' ? 80 : 60); }
      if (u.boss) { const team = h ? h.team : src ? src.team : 0; this.boss[u.sub].u = null; this.boss[u.sub].next = this.t + (u.sub === 'wyrm' ? 130 : 160); this.boss[u.sub].n++; this.bossKills[team]++;
        for (const o of this.heroes) if (o.team === team) { this.giveGold(o, u.sub === 'wyrm' ? 130 : 180, 1); this.giveXp(o, u.sub === 'wyrm' ? 130 : 180); if (u.sub === 'wyrm') this.buff(o, 'shield', 40, 350 + 35 * o.lvl, o); }
        this.say(u.sub === 'wyrm' ? (team ? 'Enemies slew the Tidewyrm' : 'Your team slew the Tidewyrm') : (team ? 'The Colossus marches for the enemy' : 'The Colossus marches for you'), { team, big: 1, v: u.sub + (team ? 'Theirs' : 'Ours') }); if (u.sub === 'colossus') this.summon(team); }
    } else if (u.kind === 'turret') {
      const team = 1 - u.team; this.turretKills[team]++; for (const h of this.heroes) if (h.team === team) this.giveGold(h, 90 + 30 * u.tier + (this.d(h, at) < 16 ? 70 : 0), 1);
      this.say(u.team ? 'Enemy turret destroyed' : 'Your turret has fallen', { team, big: 1, v: u.team ? 'enemyTurretDown' : 'ourTurretDown' }); if (u.tier === 2) this.lanesOpen[team][u.lane] = 1; this.solids = this.solids.filter(s => s !== u);
    } else if (u.kind === 'core') { this.over = { win: 1 - u.team, t: this.t }; this.ev.push({ k: 'over', win: 1 - u.team }); }
    else if (u.kind === 'hero') this.heroDown(u, killer, recent, src);
  }
  heroDown(u, killer, recent, src) {
    u.de++; u.recap = this.recapOf(u, killer, src); u.log = []; u.focus = 0; u.buffs = u.buffs.filter(f => 0); this.agg(u); u.recall = 0; u.resp = u.respM = Math.min(45, 5 + u.lvl * 1.3 + this.t / 60 * 1.1); u.path = null; u.tgt = null; const shut = u.streak; u.streak = 0;
    this.kills[1 - u.team]++;
    if (killer) {
      killer.k++; killer.streak++; if (this.t - killer.multiT < 10) killer.multi++; else killer.multi = 1; killer.multiT = this.t; const behind = clamp((u.lvl - killer.lvl) * 12, -60, 90); let g = 200 + behind + Math.min(5, shut) * 50 + Math.min(100, this.t / 6); if (!this.first) { this.first = true; g += 100; this.say('First blood', { team: killer.team, big: 1, a: killer.id, b: u.id, v: 'firstBlood' }); } else if (killer.multi >= 2) this.say(['', '', 'Double kill', 'Triple kill', 'Maniac', 'Savage'][Math.min(5, killer.multi)], { team: killer.team, big: 1, a: killer.id, b: u.id, v: ['', '', 'doubleKill', 'tripleKill', 'maniac', 'savage'][Math.min(5, killer.multi)] }); else if (shut >= 3) this.say('Streak ended', { team: killer.team, big: 1, a: killer.id, b: u.id, v: 'shutdown' }); else if (killer.streak >= 3) this.say(['On a roll', 'Rampage', 'Untouchable', 'Unreal'][Math.min(3, killer.streak - 3)], { team: killer.team, big: 1, a: killer.id, b: u.id, v: ['onARoll', 'rampage', 'untouchable', 'unreal'][Math.min(3, killer.streak - 3)] });
      this.giveGold(killer, g, 1, u); this.giveXp(killer, 60 + u.lvl * 14); const as = recent.filter(h => h !== killer); for (const h of this.heroes) if (h.team === killer.team && h !== killer && !as.includes(h) && !h.dead && h.slot === 'roam' && this.d(h, u) < 12) as.push(h);
      for (const h of as) { h.as_++; this.giveGold(h, 60 + g * .3 / as.length + (h.slot === 'roam' ? 45 : 0), 1, u); this.giveXp(h, 35 + u.lvl * 9); } this.ev.push({ k: 'kill', a: killer.id, b: u.id, as: as.map(h => h.id) });
    } else this.ev.push({ k: 'kill', a: 0, b: u.id, by: src && src.kind, as: [] }); u.by = {};
  }

  /* ---------- How well each player did, out of ten ----------
     Kills and assists against deaths, share of the team's fights, and the biggest of the jobs done:
     damage dealt, damage taken, turret damage or healing. */
  rating(h) {
    const team = this.heroes.filter(x => x.team === h.team), share = k => { const all = team.reduce((s, x) => s + x[k], 0); return all > 0 ? h[k] / all * team.length : 0; };
    const kda = (h.k + h.as_ * .65) / (h.de + 1), part = Math.min(1, (h.k + h.as_) / Math.max(1, this.kills[h.team])), job = Math.min(2, Math.max(share('dd'), share('dt'), share('td'), share('hd')));
    const r = 4 + Math.min(2.4, kda * .6) + part * 1.4 - Math.min(1.8, h.de * .18) + job * .7 + (share('earned') - 1) * .8 + (this.over && this.over.win === h.team ? .5 : 0);
    return Math.round(clamp(r, 3, 10) * 10) / 10;
  }

  /* ---------- Spawns ---------- */
  spawnWave() {
    const m = this.t / 60, w = this.wave++; for (const team of [0, 1]) for (const lane of this.lanes) {
      const sup = this.lanesOpen[team][lane], list = ['melee', 'melee', 'melee', 'ranged', 'ranged']; if (w % 3 === 2 || sup) list.push('siege'); list.forEach((sub, i) => { const S = { melee: [560, 58, 24, 3.2, 1.9, 50, 42], ranged: [390, 38, 36, 4.2, 7, 44, 36], siege: [950, 95, 55, 6, 7.5, 86, 70] }[sub], k = sup ? 1.6 : 1, base = CORE[team], o = (i % 3 - 1) * 1.5; const late = m > 12 ? 1 + (m - 12) * .15 : 1;
        this.mk('minion', team, base.x + (i % 3 - 1), base.y + (i / 3 | 0) - 1, { sub, sup, lane, off: o, s: team ? LANE_LEN[lane] : 0, mhp: Math.round((S[0] + S[1] * m) * k * late), atk: (S[2] + S[3] * m) * k * late, rng: S[4], gv: S[5] + m * 1.2, xpv: S[6] + m * 2, as: .8, ms: 4.4, r: sub === 'siege' ? .8 : .55, arm: 8, mr: 8, wait: i * .28, sight: 12, next: this.rnd() * .3 }); }); }
  }
  summon(team) { let best = 'mid', bs = -1; for (const l of this.lanes) { let s = 0; for (const u of this.units) if (u.kind === 'turret' && u.dead === false && u.team !== team && u.lane === l) s++; const v = 3 - s + (l === 'mid' ? .5 : 0); if (v > bs) { bs = v; best = l; } } const m = this.t / 60; this.mk('minion', team, CORE[team].x, CORE[team].y, { sub: 'colossus', lane: best, off: 0, s: team ? LANE_LEN[best] : 0, mhp: 5200 + 320 * m, atk: 190 + 12 * m, rng: 3.2, gv: 160, xpv: 140, as: .7, ms: 4.2, r: 1.6, arm: 35, mr: 35, wait: 0, sight: 14, next: 0, tough: .3 }); }
  spawnMobs() {
    const m = this.t / 60; for (const c of this.camps) if (!c.u && this.t >= c.next) { const S = { ember: [1900, 230, 78, 84, 88, 1.2], azure: [1900, 230, 78, 84, 88, 1.2], beetle: [1350, 165, 58, 68, 70, .95], howler: [1250, 155, 64, 64, 66, .9] }[c.kind]; c.u = this.mk('monster', 2, c.x, c.y, { sub: c.kind, camp: c, hx: c.x, hy: c.y, mhp: S[0] + S[1] * m, atk: S[2] + 7 * m, gv: S[3] + m * 3, xpv: S[4] + m * 5, r: S[5], as: .7, ms: 5, rng: 2, arm: 10, mr: 10, name: { ember: 'Ember brute', azure: 'Azure brute', beetle: 'Rock beetle', howler: 'Howler' }[c.kind] }); }
    for (const k in this.boss) { const b = this.boss[k]; if (!b.u && this.t >= b.next) { const p = PITS[k], big = k === 'colossus'; b.u = this.mk('monster', 2, p.x, p.y, { sub: k, boss: 1, hx: p.x, hy: p.y, mhp: (big ? 8500 : 5200) + (big ? 750 : 620) * m, atk: (big ? 210 : 150) + 13 * m, gv: 120, xpv: 120, r: big ? 2.2 : 1.9, as: .6, ms: 4, rng: 3.4, arm: 30, mr: 30, name: big ? 'Colossus' : 'Tidewyrm' }); this.say(big ? 'The Colossus has awoken' : 'The Tidewyrm has surfaced', { team: 2, big: 1, v: big ? 'colossusUp' : 'wyrmUp' }); } }
  }

  /* ---------- Unit brains other than heroes ---------- */
  minionTick(u, dt) {
    if (u.wait > 0) { u.wait -= dt; return; } if (u.stun) return; u.next -= dt; if (!this.valid(u, u.tgt) || this.d(u, u.tgt) > u.rng + 7) u.tgt = null;
    if (u.next <= 0) { u.next = .35; let b = null, bs = 1e9; const R = 8.5; for (const v of this.units) { if (v.team === u.team || v.team === 2 || v.dead || v.unt || !v.seen[u.team]) continue; const d = this.d(u, v); if (d > R + v.r) continue; if ((v.kind === 'turret' || v.kind === 'core') && this.invuln(v)) continue; let s = d + (v.kind === 'hero' ? 4.5 : v.kind === 'minion' ? 0 : 2); if (v.kind === 'hero' && v.hitHero > this.t - 1.5) s -= 6; if (v === u.tgt) s -= 1.5; if (s < bs) { bs = s; b = v; } } u.tgt = b; }
    const t = u.tgt; if (t) { if (this.inRange(u, t)) { this.strike(u, t); return; } if (Math.abs(laneAt(u.lane, u.x, u.y).d) < 9) { this.walk(u, t.x - u.x, t.y - u.y, dt); return; } }
    const q = laneAt(u.lane, u.x, u.y), sg = u.team ? -1 : 1, p = lanePt(u.lane, q.s + sg * 4), o = u.off * sg; this.walk(u, p.x + p.nx * o - u.x, p.y + p.ny * o - u.y, dt);
  }
  turretTick(u, dt) {
    let t = u.tgt; if (!this.valid(u, t) || !this.inRange(u, t)) { t = u.tgt = null; u.heat = 0; }
    if (!t || t.kind !== 'hero') for (const h of this.heroes) if (h.team !== u.team && !h.dead && h.hitHero > this.t - .8 && this.valid(u, h) && this.inRange(u, h)) { let ally = false; for (const a of this.heroes) if (a.team === u.team && a.by[h.id] > this.t - .8 && this.d(a, u) < u.rng + 4) ally = true; if (ally) { t = u.tgt = h; break; } }
    if (!t) { let bs = 1e9; for (const v of this.units) { if (v.team === u.team || v.team === 2 || v.kind === 'turret' || v.kind === 'core' || !this.valid(u, v) || !this.inRange(u, v)) continue; const s = this.d(u, v) + (v.kind === 'hero' ? 50 : 0); if (s < bs) { bs = s; t = v; } } u.tgt = t; if (t && t.kind === 'hero') u.heat = 0; }
    if (t) this.strike(u, t); if (t && t === this.me && this.me && !this.me.dead) this.me.turretT = this.t; if (this.t - u.hurtT > 12 && u.kind === 'core') u.hp = Math.min(u.mhp, u.hp + 40 * dt);
  }
  monsterTick(u, dt) {
    const home = Math.hypot(u.x - u.hx, u.y - u.hy); if (u.back) { u.hp = Math.min(u.mhp, u.hp + u.mhp * .25 * dt); this.goto(u, u.hx, u.hy, dt); if (home < 1) { u.back = 0; u.by = {}; } return; }
    if (u.tgt && (u.tgt.dead || u.tgt.unt || u.tgt.inv || Math.hypot(u.tgt.x - u.hx, u.tgt.y - u.hy) > (u.boss ? 13 : 11))) { u.tgt = null; let b = null, bd = 9; for (const h of this.heroes) if (!h.dead && !h.unt && h.id in u.by && this.d(h, u) < bd) { bd = this.d(h, u); b = h; } u.tgt = b; if (!b) { u.back = 1; return; } }
    if (u.tgt && home > (u.boss ? 7 : 9)) { u.tgt = null; u.back = 1; return; } if (!u.tgt) { if (home > 1) this.goto(u, u.hx, u.hy, dt); return; } if (u.stun) return; if (this.inRange(u, u.tgt)) this.strike(u, u.tgt); else this.goto(u, u.tgt.x, u.tgt.y, dt);
  }

  /* ---------- Heroes ---------- */
  heroTick(h, dt) {
    if (h.dead) { h.resp -= dt; if (h.resp <= 0) { const f = FOUNT[h.team]; h.dead = false; this.calc(h); h.hp = h.mhp; h.mana = h.mmp; h.x = h.px = f.x + this.rnd() * 3; h.y = h.py = f.y + this.rnd() * 3; h.buffs = []; this.agg(h); h.by = {}; h.stk = 0; h.ai.mode = null; this.ev.push({ k: 'respawn', id: h.id, x: h.x, y: h.y }); } h.gold += 2 * dt * (h.team && this.diff === 2 ? 1.12 : 1); h.earned += 2 * dt; return; }
    this.calc(h); const ooc = this.t - h.hurtT > 5; h.hp = Math.min(h.mhp, h.hp + h.reg * dt * (ooc ? 2.2 : 1) + (ooc && h.fxs.titan ? h.mhp * .025 * dt : 0)); h.mana = Math.min(h.mmp, h.mana + (5 + h.lvl * .7) * dt * (h.fxs.flow ? 2 : 1) * (h.az ? 2 : 1));
    if (this.t > 5) { const g = 2.1 * dt * (h.team && this.diff === 2 ? 1.12 : 1) * (h.slot === 'roam' ? 1.25 : 1); h.gold += g; h.earned += g; }
    const f = FOUNT[h.team], e = FOUNT[1 - h.team]; h.safe = this.d(h, f) < 11; if (h.safe) { this.buff(h, 'home', 4, .2, h); h.hp = Math.min(h.mhp, h.hp + h.mhp * .16 * dt); h.mana = Math.min(h.mmp, h.mana + h.mmp * .2 * dt); } if (this.d(h, e) < 10) this.dmg(this['core' + (1 - h.team)], h, h.mhp * .3 * dt, 'true', { dot: 1 });
    for (let i = 0; i < 3; i++) if (h.cd[i] > 0) h.cd[i] = Math.max(0, h.cd[i] - dt); if (h.cdS > 0) h.cdS = Math.max(0, h.cdS - dt); if (h.cdH > 0) h.cdH = Math.max(0, h.cdH - dt); h.bush = -1; for (let i = 0; i < BUSHES.length; i++) if (Math.hypot(h.x - BUSHES[i].x, h.y - BUSHES[i].y) < BUSHES[i].r) { h.bush = i; break; }
    if (h.fxs.crest && (this.tick0 % 15 === 0)) for (const o of this.heroes) if (o.team !== h.team && !o.dead && this.d(o, h) < 7) this.buff(o, 'chill', .8, .25, h);
    if (h.dash) return; if (h.recall) { h.recall -= dt; if (h.recall <= 0) { h.recall = 0; this.fx('beam', h, { c: h.team ? 0xff8a7a : 0x8ab8ff }); const q = FOUNT[h.team]; this.put(h, q.x, q.y); this.fx('beam', h, { c: h.team ? 0xff8a7a : 0x8ab8ff }); } }
    if (h.stun || h.lock) return; if (h.bot) this.botTick(h, dt); else this.playerTick(h, dt);
  }
  startRecall(h) { if (h.dead || h.stun || h.dash || h.safe) return; h.recall = 5; h.pq = null; }
  playerTick(h, dt) {
    const I = this.input, mv = Math.hypot(I.mx, I.my) > .12; if (h.pts > 0 && this.t - (h.ptT || 0) > 9) { this.autoSkill(h); } if (mv && h.recall) h.recall = 0; const mode = I.atk || (h.pq && h.pq.mode);
    if (I.atk) h.pq = { mode: I.atk, t: this.t + 1.6 }; if (h.pq && this.t > h.pq.t) h.pq = null; if (mv && !I.atk) h.pq = null;
    if (mode && (I.atk || h.pq)) { const t = this.pick(h, mode); h.lockT = t; if (t) { if (this.inRange(h, t)) { this.strike(h, t); if (h.cdA > 0 && h.wind <= 0 && mv) this.walk(h, I.mx, I.my, dt); if (h.pq && !I.atk && t.kind !== 'hero') h.pq.t = this.t + .5; return; } if (!mv) { this.goto(h, t.x, t.y, dt); if (h.recall) h.recall = 0; return; } } else if (I.atk && !this.noT) { this.noT = 1; if (h.cdA <= 0 && !mv) { h.anim = { k: 'atk', t: 0, d: .4 }; h.cdA = 1 / h.as; } this.noT = 0; } }
    if (mv) this.walk(h, I.mx, I.my, dt);
  }
  pick(h, mode) {
    const f = this.focused(h, h.rng + 9), is = u => { const T = u.kind === 'turret' || u.kind === 'core'; return !(mode === 'minion' && (u.kind === 'hero' || T) || mode === 'hero' && u.kind !== 'hero' || mode === 'turret' && !T || T && this.invuln(u)); };
    if (f && is(f)) return f;
    let b = null, bs = 1e9; const R = h.rng + 4.5; for (const u of this.units) { if (u.team === h.team || !this.valid(h, u)) continue; const d = this.d(u, h) - u.r; if (d > R) continue; if (!is(u)) continue; const inr = d <= h.rng; let s = d; if (u.kind === 'hero') s += inr ? -40 + u.hp / u.mhp * 8 : d < h.rng + 2.5 ? -15 : 8; else if (u.kind === 'minion') s += (inr ? 0 : 6) + (u.hp < h.atk * .95 ? -7 : u.hp / u.mhp * 3); else if (u.kind === 'monster') s += 1; else s += 6; if (u === h.lockT) s -= 3; if (s < bs) { bs = s; b = u; } } return b;
  }

  /* ---------- Vision ---------- */
  vision() {
    const src = [[], []]; for (const u of this.units) if (!u.dead && u.team < 2) src[u.team].push(u);
    for (const u of this.units) { if (u.dead || u.kind === 'turret' || u.kind === 'core') continue; for (const team of [0, 1]) { if (u.team === team) { u.seen[team] = true; continue; } if (u.tr && u.tr[team] > this.t) { u.seen[team] = true; continue; } let v = false; for (const s of src[team]) { const d = this.d(s, u); if (d > s.sight) continue; if (u.inv && !(s.kind === 'turret' && d < 8) && d > 1.8) continue; if (u.bush >= 0 && u.rev < this.t && s.bush !== u.bush && d > 2.6) continue; v = true; break; } u.seen[team] = v; } }
  }

  /* ---------- Main step ---------- */
  update(dt = STEP) {
    if (this.over) { this.t += dt; return; } this.t += dt; this.tick0++; if (!this.solids) this.solids = this.units.filter(u => u.kind === 'turret' || u.kind === 'core');
    if (this.t >= this.waveT) { this.waveT += 25; this.spawnWave(); } if (this.tick0 % 10 === 0) this.spawnMobs(); if (this.tick0 % 5 === 0) this.vision(); if (this.tick0 % 90 === 0) { this.plan(0); this.plan(1); }
    if (this.timers.length) { const due = this.timers.filter(q => q.t <= this.t); if (due.length) { this.timers = this.timers.filter(q => q.t > this.t); for (const q of due) this.tagged(q.tag, q.fn); } }
    for (const u of this.units) { u.px = u.x; u.py = u.y; u.mv = 0; }
    for (const u of this.units.slice()) {
      if (u.kind === 'hero') { if (!u.dead) { this.tickBuffs(u, dt); if (u.dead) continue; this.attackTick(u, dt); if (u.dash) this.dashTick(u, dt); } this.heroTick(u, dt); }
      else if (!u.dead) { this.tickBuffs(u, dt); if (u.dead) continue; if (!u.stun) this.attackTick(u, dt); if (u.dash) { this.dashTick(u, dt); continue; } if (u.kind === 'minion') this.minionTick(u, dt); else if (u.kind === 'monster') this.monsterTick(u, dt); else this.turretTick(u, dt); }
      if (u.anim) { u.anim.t += dt; if (u.anim.t >= u.anim.d) u.anim = null; } if (u.air) { u.air.t += dt; if (u.air.t >= u.air.d) u.air = null; }
    }
    this.separate(); this.projTick(dt); this.zoneTick(dt);
    for (const h of this.heroes) { const k = .25; h.vx = (h.vx || 0) * (1 - k) + (h.x - h.px) / dt * k; h.vy = (h.vy || 0) * (1 - k) + (h.y - h.py) / dt * k; if (Math.hypot(h.vx, h.vy) > 14) { h.vx = h.vy = 0; } }
    if (this.tick0 % 30 === 0) { this.units = this.units.filter(u => u.kind === 'hero' || !u.dead || this.t - u.diedT < 1.5); this.byId = new Map(this.units.map(u => [u.id, u])); }
  }
  separate() { const L = this.units.filter(u => !u.dead && u.mob !== false && !u.dash); for (let i = 0; i < L.length; i++) { const a = L[i]; for (let j = i + 1; j < L.length; j++) { const b = L[j], dx = b.x - a.x; if (dx > 3 || dx < -3) continue; const dy = b.y - a.y, m = (a.r + b.r) * .85; if (Math.abs(dy) > m) continue; const d = Math.hypot(dx, dy); if (d < m) { if (a.team !== b.team && a.kind === 'hero' && b.kind === 'hero') continue; const nx = d > .01 ? dx / d : 1, ny = d > .01 ? dy / d : 0, p = (m - d) * .3, wa = a.boss ? 0 : a.kind === 'hero' && b.kind === 'minion' ? .15 : .5, wb = b.boss ? 0 : 1 - wa; a.x -= nx * p * wa; a.y -= ny * p * wa; b.x += nx * p * wb; b.y += ny * p * wb; if (a.kind !== 'minion' || (this.tick0 + i) % 3 === 0) this.collide(a); if (b.kind !== 'minion' || (this.tick0 + j) % 3 === 0) this.collide(b); } } } }
  projTick(dt) {
    for (const p of this.projs) {
      p.px = p.x; p.py = p.y; if (p.homing) { const t = p.homing; if (t.dead || t.unt) { p.end = 1; continue; } const dx = t.x - p.x, dy = t.y - p.y, d = Math.hypot(dx, dy), s = p.sp * dt; p.dx = dx / (d || 1); p.dy = dy / (d || 1); p.z += (1.2 - p.z) * Math.min(1, s / Math.max(d, .1)); if (d <= s + t.r * .5) { p.end = 1; this.basicHit(p.src, t, p.mul); this.ev.push({ k: 'hit', x: t.x, y: t.y, h: p.src.kind === 'hero', id: p.src.id }); } else { p.x += p.dx * s; p.y += p.dy * s; } continue; }
      const s = p.sp * dt; if (p.ret) { const dx = p.src.x - p.x, dy = p.src.y - p.y, d = Math.hypot(dx, dy) || 1; p.dx = dx / d; p.dy = dy / d; if (d < 1 || p.src.dead) p.end = 1; } p.x += p.dx * s; p.y += p.dy * s; p.trav += s;
      for (const u of this.units) { if (!this.foe(u, p.team) || p.done.has(u.id) || p.heroOnly && u.kind !== 'hero') continue; if (Math.hypot(u.x - p.x, u.y - p.y) < p.w + u.r) { p.done.add(u.id); this.tagged(p.tag, () => p.hit(u, p)); if (!p.pierce) { p.end = 1; break; } } }
      if (p.trav >= p.rng && !p.ret) { if (p.back) { p.ret = 1; p.done.clear(); } else p.end = 1; } if (p.x < 0 || p.y < 0 || p.x > M || p.y > M) p.end = 1;
    } this.projs = this.projs.filter(p => !p.end);
  }
  zoneTick(dt) { for (const z of this.zones) { z.t += dt; z.a += dt; if (z.follow) { z.x = z.follow.x; z.y = z.follow.y; if (z.follow.dead) z.end = 1; } if (z.a >= z.tick && !z.end) { z.a -= z.tick; const last = z.t >= z.dur - z.tick * .5; this.tagged(z.tag, () => z.on(z, last)); if (last) z.end = 1; } if (z.t > z.dur + .1) z.end = 1; } this.zones = this.zones.filter(z => !z.end); }
}
Object.assign(globalThis, { PACE, Game, M, STEP, LANES, LANE_LEN, WALLS, BUSHES, CAMPS, PITS, FOUNT, CORE, TURRETS, lanePt, laneAt, clamp, losClear, navBlocked, nearFree, XP_NEED, MAX_LVL, segD });
