/* Lanebreakers - bot brain. Each bot re-thinks a few times a second and follows its last decision in between.
   Priorities: survive, team call, fight, objective, jungle or lane. */
'use strict';
const REACT = [[.5, .3], [.3, .3], [.17, .3]];        // [enemy, ally] seconds between decisions per difficulty
const NERVE = [1.3, 1, .88];                           // strength ratio an enemy bot wants before fighting

Object.assign(Game.prototype, {
  strength(u) { return (u.lvl + u.earned / 1100 + 2) * (.3 + .7 * u.hp / u.mhp); },
  hotTurret(team, x, y, pad = 0) { for (const t of this.solids) if (!t.dead && t.team !== team && Math.hypot(t.x - x, t.y - y) < t.rng + 1 + pad) return t; return null; },
  covered(team, tur) { let n = 0; for (const u of this.units) if (u.kind === 'minion' && u.team === team && !u.dead && this.d(u, tur) < tur.rng + .5) { n += u.sub === 'colossus' ? 3 : 1; if (n >= 2) return !(tur.tgt && tur.tgt.kind === 'hero'); } return false; },
  hotSpot(h, x, y, pad = 0) { const t = this.hotTurret(h.team, x, y, pad); return t && !this.covered(h.team, t) ? t : null; },
  rel(team, lane, s) { return team ? LANE_LEN[lane] - s : s; },
  outer(team, lane) { let b = null; for (const t of this.solids) if (!t.dead && t.team === team && (t.lane === lane || t.kind === 'core') && (!b || (t.kind === 'turret' && (b.kind === 'core' || t.tier < b.tier)))) b = t; return b; },
  fronts(team, lane) {
    let mine = -1, foe = 1e9; for (const u of this.units) if (u.kind === 'minion' && !u.dead && u.lane === lane && u.wait <= 0) { const q = this.rel(team, lane, laneAt(lane, u.x, u.y).s); if (u.team === team) mine = Math.max(mine, q); else foe = Math.min(foe, q); } return { mine, foe };
  },
  stand(h, lane) {
    const team = h.team, f = this.fronts(team, lane), own = this.outer(team, lane), os = own ? this.rel(team, lane, laneAt(lane, own.x, own.y).s) : 0, en = this.outer(1 - team, lane), es = en ? this.rel(team, lane, laneAt(lane, en.x, en.y).s) : LANE_LEN[lane];
    let s = f.mine > os - 6 ? f.mine - (h.rng > 5 ? 4.5 : .5) : os + 1; s = Math.min(s, f.foe - (h.rng > 5 ? 5.5 : 1.2)); if (en && !this.covered(team, en)) s = Math.min(s, es - 13.5); s = Math.max(s, Math.min(os - 4, 14));
    const p = lanePt(lane, this.rel(team, lane, clamp(s, 6, LANE_LEN[lane] - 6))), o = ((h.id % 5) - 2) * 1.1; return { x: p.x + p.nx * o, y: p.y + p.ny * o };
  },

  /* Team level plan, refreshed every three seconds. */
  plan(team) {
    if (!this.solids) return; const S = this.strat[team], alive = this.heroes.filter(h => h.team === team && !h.dead), foes = this.heroes.filter(h => h.team !== team && !h.dead), fit = alive.filter(h => h.hp / h.mhp > .55), m = this.t / 60; let danger = null, dv = 0;
    for (const t of this.solids) if (!t.dead && t.team === team && this.t - t.hurtT < 3) { const n = foes.filter(f => f.seen[team] && this.d(f, t) < 15).length, v = n + (t.kind === 'core' ? 5 : t.tier * 1.5) + (t.hp / t.mhp < .5 ? 1 : 0); if (v > dv) { dv = v; danger = t; } }
    if (danger && dv >= 2) { this.strat[team] = { k: 'defend', p: danger, all: danger.kind === 'core' || danger.tier === 2 || m > 9, until: this.t + 6 }; return; }
    if (S.k === 'boss') { const b = this.boss[S.b].u; if (b && !b.dead && alive.length >= 3 && this.t < S.until && fit.length >= 2) return; }
    for (const k of ['colossus', 'wyrm']) { const b = this.boss[k].u; if (!b || b.dead) continue; const edge = alive.length - foes.length; if (fit.length >= 3 && (edge >= 2 || (edge >= 0 && this.rnd() < (k === 'wyrm' ? .09 : m > 7 ? .1 : .03)) || b.hp / b.mhp < .5)) { this.strat[team] = { k: 'boss', b: k, until: this.t + 45 }; return; } }
    if (S.k === 'push' && this.t < S.until) return;
    if (m > PACE.push || alive.length - foes.length >= 2) { let best = 'mid', bs = -9; for (const l of this.lanes) { const n = this.solids.filter(t => !t.dead && t.kind === 'turret' && t.team !== team && t.lane === l).length, col = this.units.some(u => u.sub === 'colossus' && u.team === team && !u.dead && u.lane === l); const v = (3 - n) * .7 + (l === 'mid' ? .4 : 0) + (col ? 4 : 0) + this.rnd() * 1.2 + this.fronts(team, l).mine / 150; if (v > bs) { bs = v; best = l; } } this.strat[team] = { k: 'push', lane: best, all: m > PACE.group, until: this.t + 28 }; return; }
    this.strat[team] = { k: 'lane', until: 0 };
  },

  botAim(h, s, t) {
    const lvl = h.team === (this.me ? this.me.team : 0) ? 1 : this.diff, d = this.d(h, t), lead = s.type === 'pos' ? .55 : d / 24, acc = [.35, .75, 1][lvl], a = this.aimAt(h, s, t, lead * acc), err = [.2, .09, .035][lvl] * (this.rnd() + this.rnd() - 1), c = Math.cos(err), q = Math.sin(err); const dx = a.dx * c - a.dy * q, dy = a.dx * q + a.dy * c; a.dx = dx; a.dy = dy; if (s.type === 'pos') { a.x += (this.rnd() - .5) * 8 * err * 4; a.y += (this.rnd() - .5) * 8 * err * 4; } return a;
  },
  /* Try one skill against target t. Returns true if something was cast. */
  useSkills(h, t, fight, flee) {
    if (h.dash || h.lock || h.stun) return false; const d = t ? this.d(h, t) : 99, S = h.def.skills, hurt = this.t - h.hurtT < 1.5;
    for (const i of [2, 1, 0]) {
      if (!this.ready(h, i)) continue; const s = S[i], reach = s.type === 'self' ? (s.r || s.rng) - .8 : s.rng;
      if (s.ai === 'heal') { let need = 0; for (const u of this.heroes) if (u.team === h.team && !u.dead && this.d(u, h) < (s.r || 8) && u.hp / u.mhp < (s.ult ? .5 : .72) && (this.t - u.hurtT < 4 || !s.ult)) need++; if (need >= (s.ult && h.hp / h.mhp > .5 ? 1 : 1)) return this.cast(h, i); continue; }
      if (s.ai === 'shield') { if ((fight || flee) && d < 7 && hurt) return this.cast(h, i); continue; }
      if (flee) { const n = t && d < 8; if (!n) continue; if (s.ai === 'escape' || /through|rush/i.test(s.name)) { if (s.type === 'self') return this.cast(h, i); const l = Math.hypot(h.ai.x - h.x, h.ai.y - h.y) || 1, dx = (h.ai.x - h.x) / l, dy = (h.ai.y - h.y) / l; return this.cast(h, i, { dx, dy, x: h.x + dx * s.rng, y: h.y + dy * s.rng }); } if (s.ai === 'dmg' && s.type !== 'self' && d < 7) return this.cast(h, i, this.botAim(h, s, t)); continue; }
      if (s.ai === 'snipe') { for (const u of this.heroes) if (u.team !== h.team && !u.dead && u.seen[h.team]) { const q = this.d(u, h); if (q < 55 && q > 6 && (u.hp / u.mhp < .32 || (fight && q < 14 && u.hp / u.mhp < .7))) return this.cast(h, i, this.botAim(h, s, u)); } continue; }
      if (!t || t.kind !== 'hero') continue;
      if (s.ai === 'buff') { if (fight && d < h.rng + 2) return this.cast(h, i); continue; }
      if (s.ai === 'execute') { if (fight && d < s.rng && t.hp / t.mhp < .55 && !(this.hotSpot(h, t.x, t.y) && t.hp / t.mhp > .2)) return this.cast(h, i, { ...this.aimAt(h, s, t), t }); continue; }
      if (s.ai === 'escape') { if (fight && s.type === 'self' && d > 4 && d < 11) return this.cast(h, i); if (fight && h.hero === 'nivara' && d < 3.8) { const a = this.aimAt(h, s, t); return this.cast(h, i, { dx: -a.dx, dy: -a.dy, x: 0, y: 0 }); } if (fight && h.hero === 'rafe' && d < 8) { const a = this.aimAt(h, s, t), q = d < 5 ? -1 : (this.rnd() < .5 ? 1 : -1); return this.cast(h, i, q === -1 && d < 5 ? { dx: -a.dx, dy: -a.dy, x: 0, y: 0 } : { dx: -a.dy * q, dy: a.dx * q, x: 0, y: 0 }); } continue; }
      if (d > reach + t.r) continue;
      if (s.ai === 'dmgult' || (s.ult && s.ai === 'engage')) { if (!fight) continue; let n = 0; for (const u of this.heroes) if (u.team !== h.team && !u.dead && this.d(u, t) < 6) n++; if (n < 2 && t.hp / t.mhp > .7) continue; if (s.ai === 'engage' && this.hotSpot(h, t.x, t.y)) continue; return this.cast(h, i, s.type === 'self' ? undefined : this.botAim(h, s, t)); }
      if (s.ai === 'engage') { if (!fight || this.hotSpot(h, t.x, t.y)) continue; return this.cast(h, i, this.botAim(h, s, t)); }
      if (fight || h.mana / h.mmp > .5) return this.cast(h, i, s.type === 'self' ? undefined : this.botAim(h, s, t));
    } return false;
  },
  farmSkills(h, t) {
    if (h.dash || h.stun || h.lock) return; const mob = t.kind === 'monster', want = mob ? .22 : .55; if (h.mana / h.mmp < want) return; if (!mob) { let n = 0; for (const u of this.units) if (u.kind === 'minion' && u.team !== h.team && !u.dead && this.d(u, t) < 4) n++; if (n < 3) return; }
    for (const i of [0, 1]) { const s = h.def.skills[i]; if (!this.ready(h, i) || !(s.ai === 'dmg' || (mob && (s.ai === 'engage' || s.ai === 'buff')))) continue; if (this.d(h, t) > (s.type === 'self' ? (s.r || s.rng) - .5 : s.rng)) continue; this.cast(h, i, s.type === 'self' ? undefined : this.aimAt(h, s, t)); return; }
  },

  think(h) {
    const A = h.ai, team = h.team, hp = h.hp / h.mhp, home = FOUNT[team], foes = [], pals = []; for (const u of this.heroes) { if (u.dead) continue; const d = this.d(u, h); if (u.team === team) { if (d < 14) pals.push(u); } else if (u.seen[team] && !u.unt && d < 16) foes.push(u); }
    let id; let guard = 4; while (guard-- && (id = this.nextItem(h)) && this.buy(h, id)); if (h.items.length >= 6 && !this.nextItem(h)) { const j = h.items.findIndex(k => !h.def.build.includes(k)); if (j >= 0 && h.gold > 1500) this.sell(h, j); }
    A.flee = false; A.tgt = null; A.chase = true; const near = foes.slice().sort((a, b) => this.d(a, h) - this.d(b, h))[0], nd = near ? this.d(near, h) : 99, cmd = team === 0 && this.call && this.t < this.call.t ? this.call : null;
    /* Every hero carries Mend: use it when hurt, or for an ally who is nearly down. */
    if (h.cdH <= 0 && !h.safe) { const hurt = (u, q) => u.hp / u.mhp < q && this.t - u.hurtT < 3; if (hurt(h, .5) || pals.some(u => u !== h && hurt(u, .3) && this.d(u, h) < 8)) this.cast(h, 4); }
    /* 1. Survive */
    if (h.safe && (hp < .92 || h.mana / h.mmp < .6)) { A.x = home.x; A.y = home.y; A.low = true; return; }
    if (A.low && hp > .8) A.low = false; if (hp < (h.slot === 'roam' ? .25 : .31)) A.low = true; if (h.def.id === 'drexa' && this.has(h, 'ls') && hp > .12) A.low = false;
    const hot = this.hotTurret(team, h.x, h.y); if (hot && hot.tgt === h && (hp < .55 || !near || near.hp / near.mhp > .25)) { const l = this.d(h, hot) || 1; A.flee = true; A.x = clamp(h.x + (h.x - hot.x) / l * 8, 4, M - 4); A.y = clamp(h.y + (h.y - hot.y) / l * 8, 4, M - 4); if ((h.x - home.x) ** 2 + (h.y - home.y) ** 2 < (hot.x - home.x) ** 2 + (hot.y - home.y) ** 2) { A.x += (home.x - h.x) * .1; A.y += (home.y - h.y) * .1; } return; }
    if (A.low || (cmd && cmd.k === 'retreat')) {
      A.x = home.x; A.y = home.y; A.flee = true; if (near && nd < 9) { this.useSkills(h, near, false, true); if (h.cdS <= 0) { if (h.spell === 'ward' || h.spell === 'sprint' || (h.spell === 'cleanse' && h.slow)) this.cast(h, 3); else if (h.spell === 'blink' && hp < .25 && nd < 7) { const l = Math.hypot(home.x - h.x, home.y - h.y) || 1; this.cast(h, 3, { dx: (home.x - h.x) / l, dy: (home.y - h.y) / l, x: 0, y: 0 }); } } }
      if (h.def.skills.some((s, i) => s.ai === 'heal' && this.ready(h, i))) this.useSkills(h, null, false, false);
      if (A.low && !h.recall && nd > 13 && this.t - h.hurtT > 2.5 && this.d(h, home) > 26 && !this.hotTurret(team, h.x, h.y, 3)) this.startRecall(h); return;
    }
    if (h.recall) h.recall = 0;
    /* 2. Fight or give ground */
    const enemyBot = this.me && team !== this.me.team, nerve = enemyBot ? NERVE[this.diff] : 1; let best = null, bs = -99; for (const u of foes) { const d = this.d(u, h); if (d > h.rng + 8) continue; const s = (1 - u.hp / u.mhp) * 9 - d * .45 + (u.slot === 'bot' || u.slot === 'mid' ? 1.6 : u.slot === 'roam' ? -1.5 : 0) + (A.last === u.id ? 1 : 0); if (s > bs) { bs = s; best = u; } }
    if (best) {
      let mine = 0, theirs = 0; for (const u of pals) mine += this.strength(u); for (const u of foes) if (this.d(u, best) < 14) theirs += this.strength(u); const ownT = this.solids.some(t => !t.dead && t.team === team && this.d(t, best) < t.rng); if (ownT) mine *= 1.5; const ratio = mine / Math.max(1, theirs), bt = this.hotSpot(h, best.x, best.y), bd = this.d(best, h), kill = best.hp / best.mhp < .22 && hp > .45; let mins = 0; for (const u of this.units) if (u.kind === 'minion' && u.team !== team && !u.dead && this.d(u, h) < 7) mins++;
      const go = ratio * (.8 + .4 * hp) > nerve * (h.lvl < 4 ? 1.12 : .98) + mins * .025 || kill || (this.t - h.hurtT < 1 && ratio > .8 && bd < h.rng + 1);
      if (go && !(bt && !kill)) { A.last = best.id; A.tgt = best; A.x = best.x; A.y = best.y; A.kite = h.rng > 5; if (!this.useSkills(h, best, true)) { if (h.cdS <= 0) { if (h.spell === 'finish' && bd < 6.5 && best.hp < 160 + 22 * h.lvl + (best.mhp - best.hp) * .13) this.cast(h, 3, { ...this.aimAt(h, SPELLS.finish, best), t: best }); else if (h.spell === 'ward' && pals.some(u => u.hp / u.mhp < .5 && this.t - u.hurtT < 1)) this.cast(h, 3); } } return; }
      if (ratio < .72 && nd < 10) { const p = this.stand(h, this.laneOf(h)); const l = Math.hypot(home.x - h.x, home.y - h.y) || 1; A.flee = true; A.x = h.x + (home.x - h.x) / l * 9; A.y = h.y + (home.y - h.y) / l * 9; if (nd < 6) this.useSkills(h, near, false, true); return; }
      if (bd < 12 && !bt) this.useSkills(h, best, false); if (bd < h.rng + .5 && !bt && h.rng > 5) { A.tgt = best; A.chase = false; }
    } else if (this.heroes.some(u => u.team !== team && !u.dead && u.seen[team])) this.useSkills(h, null, false);
    else if (h.slot === 'roam') this.useSkills(h, null, false);
    /* 3. Team call */
    const S = this.strat[team]; let lane = this.laneOf(h);
    if (cmd && cmd.k === 'gather' && this.me && !this.me.dead) { const o = (h.id % 5 - 2) * 1.6; A.x = this.me.x + o; A.y = this.me.y - o * .6; if (!A.tgt) this.farm(h, A.x, A.y); return; } if (cmd && cmd.k === 'attack') lane = cmd.lane;
    else if (S.k === 'defend' && !S.p.dead && (S.all || this.d(h, S.p) < 45)) { const l = this.d(S.p, home) || 1; A.x = S.p.x + (home.x - S.p.x) / l * 3; A.y = S.p.y + (home.y - S.p.y) / l * 3; if (!A.tgt) this.farm(h, h.x, h.y); return; }
    else if (S.k === 'boss') { const b = this.boss[S.b].u; if (b && !b.dead && hp > .4) { A.x = b.x + (home.x - b.x) * .05; A.y = b.y + (home.y - b.y) * .05; if (this.d(h, b) < 12) { A.tgt = b; this.farmSkills(h, b); if (h.spell === 'smite' && h.cdS <= 0 && b.hp < 650 + 90 * h.lvl) this.cast(h, 3, { ...this.aimAt(h, SPELLS.smite, b), t: b }); } return; } }
    else if (S.k === 'push' && (S.all || h.slot === 'roam' || h.slot === 'mid' || (h.slot === 'jungle' && !this.campFor(h, 26)))) lane = S.lane;
    /* 4. Jungle, then lane */
    if (h.slot === 'jungle' && !(cmd && cmd.k === 'attack') && !(S.k === 'push' && S.all)) {
      if (h.lvl >= 4 && hp > .6) { let g = null, gd = 40; for (const u of this.heroes) if (u.team !== team && !u.dead && u.seen[team] && !this.hotSpot(h, u.x, u.y, 1)) { const d = this.d(u, h) + u.hp / u.mhp * 18; const help = this.heroes.some(p => p.team === team && p !== h && !p.dead && this.d(p, u) < 13); if (help && d < gd) { gd = d; g = u; } } if (g) { A.x = g.x; A.y = g.y; return; } }
      const c = this.campFor(h, 200); if (c) { A.x = c.x; A.y = c.y; const u = c.u; if (this.d(h, u) < 9) { A.tgt = A.tgt || u; this.farmSkills(h, u); if (h.cdS <= 0 && h.spell === 'smite' && (c.kind === 'ember' || c.kind === 'azure' || h.lvl < 4) && u.hp > 700 && this.d(h, u) < 6) this.cast(h, 3, { ...this.aimAt(h, SPELLS.smite, u), t: u }); } return; }
    }
    if (h.slot === 'roam' && this.t < 300 && lane === h.ai.lane) { const buddy = this.heroes.find(u => u.team === team && u.slot === 'bot'); if (buddy && buddy.dead) lane = 'mid'; }
    const p = this.stand(h, lane); A.x = p.x; A.y = p.y; if (!A.tgt) this.farm(h, p.x, p.y);
  },
  laneOf(h) { return this.lanes.length === 1 ? this.lanes[0] : h.slot === 'top' ? 'top' : h.slot === 'mid' || h.slot === 'jungle' ? 'mid' : 'bot'; },
  campFor(h, max) { let b = null, bd = max; for (const c of this.camps) { if (!c.u || c.u.back) continue; if (c.side !== h.team && this.t < 420) continue; const d = Math.hypot(c.x - h.x, c.y - h.y) + (c.side !== h.team ? 25 : 0) - (c.kind === 'ember' || c.kind === 'azure' ? 6 : 0); if (d < bd) { bd = d; b = c; } } return b; },
  farm(h, x, y) {
    const A = h.ai; let b = null, bs = 1e9; for (const u of this.units) { if (u.dead || u.team === h.team || u.kind === 'hero' || !u.seen[h.team] || u.kind === 'monster' && !(u.tgt === h)) continue; const d = this.d(u, h); if (d > h.rng + 7) continue; if (u.kind === 'turret' || u.kind === 'core') { if (this.invuln(u) || !this.covered(h.team, u)) continue; if (-4 < bs) { bs = -4; b = u; } continue; } const l = d || 1, k = Math.max(0, l - h.rng) / l, sx = h.x + (u.x - h.x) * k, sy = h.y + (u.y - h.y) * k; if (this.hotSpot(h, sx, sy)) continue; const s = d * .5 + (u.hp < h.atk * 1.05 ? -9 : u.hp / u.mhp * 4) + (h.slot === 'roam' && u.hp < h.atk * 1.6 && this.t < 420 ? 6 : 0); if (s < bs) { bs = s; b = u; } }
    if (b) { A.tgt = b; if (b.kind === 'minion' && h.lvl > 1) this.farmSkills(h, b); }
  },
  botTick(h, dt) {
    const A = h.ai, enemy = this.me && h.team !== this.me.team; if (this.t >= A.next) { A.next = this.t + REACT[this.diff][enemy ? 0 : 1] * (.8 + this.rnd() * .4); this.think(h); } if (h.recall || h.dash || h.lock) return;
    const t = A.tgt; if (!A.flee && this.valid(h, t)) {
      if (this.inRange(h, t)) { if (this.strike(h, t)) return; if (h.wind > 0) return; if (A.kite && t.kind === 'hero' && h.rng > 5) { const d = this.d(h, t); if (d < h.rng - 1.5) { const s = Math.sin(this.t * 1.3 + h.id) > 0 ? 1 : -1, ax = (h.x - t.x) / d, ay = (h.y - t.y) / d; const nx = h.x + (ax - ay * .5 * s) * 2, ny = h.y + (ay + ax * .5 * s) * 2; if (!navBlocked(nx, ny) && !this.hotTurret(h.team, nx, ny)) this.walk(h, ax - ay * .5 * s, ay + ax * .5 * s, dt); } } return; }
      if (A.chase) { this.goto(h, t.x, t.y, dt); return; }
    }
    if (A.x !== undefined) { const f = Math.hypot(A.x - h.x, A.y - h.y); if (f > (A.flee ? .5 : 1.4)) { const p = navBlocked(A.x, A.y) ? nearFree(A.x, A.y) : [A.x, A.y]; this.goto(h, p[0], p[1], dt); } }
  }
});
