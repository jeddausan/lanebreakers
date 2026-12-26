/* Lanebreakers - game data: heroes, skills, battle spells, items.
   Pure data plus small cast functions. No DOM or WebGL here, so it also runs in Node for tests.
   g = the running match (see sim.js), h = the caster, a = aim {x,y,dx,dy,t}, l = skill level. */
'use strict';
const val = (base, per, l) => Math.round(base + per * (Math.max(1, l) - 1));
const bonusAtk = h => h.atk - h.baseAtk;

/* Skill fields: type dir|pos|self|unit, rng = cast range, w = width, r = radius, cd/cdL = cooldown and
   reduction per level, mp = mana. ai = how bots use it: dmg, engage, heal, shield, buff, escape, execute. */
const HEROES = {
  gorrun: {
    name: 'Gorrun', title: 'The walking quarry', role: 'Tank', slot: 'roam', color: '#c98a3c', diff: 1,
    lore: 'Starts fights and soaks the damage. Leap in, knock everyone up, then stand in front of your marksman.',
    base: { hp: 2850, hpG: 235, atk: 112, atkG: 7, arm: 26, armG: 4.6, mr: 18, mrG: 2.4, as: .82, asG: .012, ms: 5.7, rng: 2.6, reg: 9, mp: 480, mpG: 80 },
    build: ['ironboots', 'titan', 'bramble', 'stillwater', 'crest', 'dawn'],
    passive: { name: 'Living rock', icon: 'rock', txt: 'Every fifth hit taken from a hero hardens into a shield worth 7% of max HP.' },
    onHurt(g, h, s) { if (s && s.kind === 'hero') { h.stk = (h.stk || 0) + 1; if (h.stk >= 5) { h.stk = 0; g.buff(h, 'shield', 4, h.mhp * .07, h); g.passive(h); } } },
    skills: [
      { name: 'Fault line', icon: 'crack', type: 'dir', rng: 9, w: 2.6, cd: 9, cdL: .4, mp: 60, ai: 'engage', txt: l => `Splits the ground ahead for ${val(210, 55, l)} magic damage and stuns for 1 second.`,
        cast(g, h, a, l) { g.fx('crack', h, { a: Math.atan2(a.dy, a.dx), len: 9, w: 2.6 }); g.after(.22, () => g.line(h, h.x, h.y, a.dx, a.dy, 9, 2.6, t => { g.dmg(h, t, val(210, 55, l) + .6 * h.pow + .035 * h.mhp, 'mag', { skill: 1 }); g.cc(t, 'stun', 1, h); })); } },
      { name: 'Granite skin', icon: 'shield', type: 'self', rng: 5, r: 5, cd: 11, cdL: .5, mp: 70, ai: 'shield', txt: l => `Gains a ${val(280, 70, l)} + 6% max HP shield, moves 25% faster and slows nearby enemies by 35%.`,
        cast(g, h, a, l) { g.buff(h, 'shield', 4, val(280, 70, l) + h.mhp * .06, h); g.buff(h, 'ms', 2, .25, h); g.fx('nova', h, { r: 5, c: 0xd9a35a }); g.area(h.x, h.y, 5, h.team, t => { g.dmg(h, t, val(90, 25, l) + .3 * h.pow, 'mag', { skill: 1 }); g.cc(t, 'slow', 2, h, .35); }); } },
      { name: 'Mountainfall', icon: 'slam', type: 'pos', rng: 10, r: 5, cd: 44, cdL: 5, mp: 110, ai: 'engage', ult: 1, txt: l => `Leaps to an area. On landing deals ${val(360, 170, l)} magic damage and knocks enemies up for 1.2 seconds.`,
        cast(g, h, a, l) { g.warn(a.x, a.y, 5, .5, h.team); g.dash(h, a.x, a.y, { t: .5, hop: 5, unt: 1, end: () => { g.fx('slam', h, { r: 5, c: 0xd9a35a }); g.area(h.x, h.y, 5, h.team, t => { g.dmg(h, t, val(360, 170, l) + .9 * h.pow + .04 * h.mhp, 'mag', { skill: 1 }); g.cc(t, 'stun', 1.2, h, 0, 1); }); } }); } }
    ]
  },
  liora: {
    name: 'Liora', title: 'Keeper of the last lantern', role: 'Support', slot: 'roam', color: '#f2b632', diff: 1,
    lore: 'Keeps the team alive. Stay a step behind the front line and time your heals for when they are needed.',
    base: { hp: 2480, hpG: 175, atk: 108, atkG: 6, arm: 18, armG: 3.4, mr: 18, mrG: 2, as: .85, asG: .012, ms: 5.7, rng: 8, reg: 8, mp: 560, mpG: 110 },
    build: ['sageboots', 'bell', 'conduit', 'frosttome', 'stillwater', 'dawn'],
    passive: { name: 'Afterglow', icon: 'heart', txt: 'Casting any skill also heals the most wounded ally hero nearby.' },
    onCast(g, h) { let b = null; for (const u of g.heroes) if (u.team === h.team && !u.dead && g.d(u, h) < 10 && (!b || u.hp / u.mhp < b.hp / b.mhp)) b = u; if (b) { if (b.hp < b.mhp) g.passive(h); g.heal(h, b, 60 + 14 * h.lvl + .25 * h.pow); } },
    skills: [
      { name: 'Lantern bolt', icon: 'orb', type: 'dir', rng: 10, w: 1.6, cd: 6.5, cdL: .35, mp: 55, ai: 'dmg', txt: l => `A bolt that bursts on the first enemy for ${val(230, 50, l)} magic damage and slows by 40%.`,
        cast(g, h, a, l) { g.proj(h, { dx: a.dx, dy: a.dy, sp: 20, rng: 10, w: .9, look: 'orb', c: 0xffd45c, hit: (t, p) => { g.fx('nova', p, { r: 2.6, c: 0xffd45c }); g.area(p.x, p.y, 2.6, h.team, u => { g.dmg(h, u, val(230, 50, l) + .65 * h.pow, 'mag', { skill: 1 }); g.cc(u, 'slow', 1.6, h, .4); }); } }); } },
      { name: 'Kindle', icon: 'heart', type: 'self', rng: 8, r: 8, cd: 10, cdL: .4, mp: 90, ai: 'heal', txt: l => `Heals nearby ally heroes for ${val(190, 55, l)} and speeds them up by 20%.`,
        cast(g, h, a, l) { g.fx('nova', h, { r: 8, c: 0xfff0a0 }); for (const u of g.heroes) if (u.team === h.team && !u.dead && g.d(u, h) < 8) { g.heal(h, u, val(190, 55, l) + .55 * h.pow); g.buff(u, 'ms', 2, .2, h); } } },
      { name: 'Long dawn', icon: 'sun', type: 'self', rng: 8, r: 8, cd: 50, cdL: 5, mp: 130, ai: 'heal', ult: 1, txt: l => `Light fills an area for 5 seconds, healing allies for ${val(75, 40, l)} twice a second and slowing enemies inside.`,
        cast(g, h, a, l) { g.zone(h, { x: h.x, y: h.y, r: 8, dur: 5, tick: .5, look: 'dawn', c: 0xffe08a, on: z => { for (const u of g.heroes) if (u.team === h.team && !u.dead && g.d(u, z) < 8) g.heal(h, u, val(75, 40, l) + .16 * h.pow); g.area(z.x, z.y, 8, h.team, t => { g.dmg(h, t, val(45, 25, l) + .12 * h.pow, 'mag', { skill: 1 }); g.cc(t, 'slow', .7, h, .3); }); } }); } }
    ]
  },
  drexa: {
    name: 'Drexa', title: 'The grudge-holder', role: 'Fighter', slot: 'top', color: '#d8432f', diff: 1,
    lore: 'Hits harder the closer she is to dying. Trade blows in lane, then turn on Red hour and refuse to fall over.',
    base: { hp: 2680, hpG: 205, atk: 124, atkG: 9.5, arm: 22, armG: 4, mr: 16, mrG: 2, as: .9, asG: .016, ms: 5.9, rng: 2.8, reg: 9, mp: 420, mpG: 75 },
    build: ['ironboots', 'warpath', 'marrow', 'cleaver', 'titan', 'dawn'],
    passive: { name: 'Grudge', icon: 'fist', txt: 'Deals up to 28% more damage as her own HP drops.' },
    mod: (g, h, t, d) => d * (1 + .28 * (1 - h.hp / h.mhp)),
    onAtk(g, h) { if (h.hp < h.mhp * .5) g.passive(h); },   // only the sound of the grudge; the damage is in mod
    skills: [
      { name: 'Wide cleave', icon: 'spin', type: 'self', rng: 4.2, r: 4.2, cd: 6, cdL: .3, mp: 45, ai: 'dmg', txt: l => `Spins her axe for ${val(210, 50, l)} physical damage and heals for each enemy hit.`,
        cast(g, h, a, l) { g.fx('spin', h, { r: 4.2, c: 0xff6a4d }); let n = 0; g.area(h.x, h.y, 4.2, h.team, t => { g.dmg(h, t, val(210, 50, l) + .75 * bonusAtk(h), 'phy', { skill: 1 }); n += t.kind === 'hero' ? 2 : 1; }); if (n) g.heal(h, h, Math.min(n, 5) * h.mhp * .012); } },
      { name: 'Shoulder rush', icon: 'dash', type: 'dir', rng: 7, w: 2, cd: 11, cdL: .5, mp: 55, ai: 'engage', txt: l => `Charges forward, dealing ${val(180, 45, l)} physical damage and stunning enemies hit for 0.7 seconds.`,
        cast(g, h, a, l) { g.dash(h, h.x + a.dx * 7, h.y + a.dy * 7, { sp: 24, w: 1.7, hit: t => { g.dmg(h, t, val(180, 45, l) + .6 * bonusAtk(h), 'phy', { skill: 1 }); g.cc(t, 'stun', .7, h); } }); } },
      { name: 'Red hour', icon: 'rage', type: 'self', rng: 6, cd: 44, cdL: 5, mp: 90, ai: 'buff', ult: 1, txt: l => `Shakes off control effects. For 7 seconds gains ${val(40, 12, l)}% attack speed, 25% lifesteal and 15% move speed.`,
        cast(g, h, a, l) { g.cleanse(h); g.buff(h, 'as', 7, val(40, 12, l) / 100, h); g.buff(h, 'ls', 7, .25, h); g.buff(h, 'ms', 7, .15, h); g.buff(h, 'glow', 7, 0xff3b1f, h); g.fx('nova', h, { r: 4, c: 0xff3b1f }); } }
    ]
  },
  tavrik: {
    name: 'Tavrik', title: 'Harpooner of the cold coast', role: 'Fighter', slot: 'top', color: '#2f8f9e', diff: 2,
    lore: 'Drags one enemy out of position and finishes them. Land the harpoon and the rest is easy.',
    base: { hp: 2620, hpG: 195, atk: 126, atkG: 9.5, arm: 21, armG: 3.9, mr: 16, mrG: 2, as: .88, asG: .015, ms: 5.9, rng: 3.4, reg: 9, mp: 430, mpG: 78 },
    build: ['ironboots', 'cleaver', 'warpath', 'lastword', 'oath', 'marrow'],
    passive: { name: 'Barbed', icon: 'drop', txt: 'Attacks and skills leave a bleed that hurts for 3 seconds.' },
    bleed(g, h, t) { g.passive(h); g.dot(t, h, 3, (16 + 3.2 * h.lvl + .1 * bonusAtk(h)), 'phy', 'bleed'); },
    onAtk(g, h, t) { this.bleed(g, h, t); }, onHit(g, h, t) { this.bleed(g, h, t); },
    skills: [
      { name: 'Harpoon', icon: 'hook', type: 'dir', rng: 11, w: 1.5, cd: 12, cdL: .6, mp: 60, ai: 'engage', txt: l => `Throws a harpoon. The first enemy hit takes ${val(200, 50, l)} physical damage and is dragged to you.`,
        cast(g, h, a, l) { g.proj(h, { dx: a.dx, dy: a.dy, sp: 25, rng: 11, w: .95, look: 'harpoon', c: 0xcfe8ea, rope: 1, hit: t => { g.dmg(h, t, val(200, 50, l) + .7 * bonusAtk(h), 'phy', { skill: 1 }); if (t.mob !== false && !t.dead) { const d = Math.max(.1, g.d(h, t)), k = Math.max(0, d - 2.4) / d; g.cc(t, 'stun', .45, h); g.dash(t, t.x + (h.x - t.x) * k, t.y + (h.y - t.y) * k, { t: .28, forced: 1 }); g.cc(t, 'slow', 1.4, h, .35); } } }); } },
      { name: 'Tide sweep', icon: 'arc', type: 'dir', rng: 5.5, cone: 1.1, cd: 6.5, cdL: .3, mp: 45, ai: 'dmg', txt: l => `Sweeps an arc for ${val(200, 50, l)} physical damage and strips 20% of armor for 3 seconds.`,
        cast(g, h, a, l) { g.fx('cone', h, { a: Math.atan2(a.dy, a.dx), r: 5.5, c: 0x7fdbe6 }); g.cone(h, a.dx, a.dy, 5.5, 1.1, t => { g.buff(t, 'shred', 3, .2, h); g.dmg(h, t, val(200, 50, l) + .8 * bonusAtk(h), 'phy', { skill: 1 }); }); } },
      { name: 'Headhunter', icon: 'skull', type: 'unit', rng: 7.5, cd: 40, cdL: 4, mp: 100, ai: 'execute', ult: 1, txt: l => `Leaps onto an enemy hero for ${val(330, 140, l)} physical damage plus 18% of their missing HP. A kill resets the cooldown.`,
        cast(g, h, a, l) { const t = a.t; g.dash(h, t.x, t.y, { t: .3, hop: 3, end: () => { g.fx('slam', h, { r: 2.6, c: 0x7fdbe6 }); if (t.dead) return; g.dmg(h, t, val(330, 140, l) + 1.1 * bonusAtk(h) + (t.mhp - t.hp) * .18, 'phy', { skill: 1 }); if (t.dead) h.cd[2] = 1; else g.cc(t, 'slow', 1.5, h, .5); } }); } }
    ]
  },
  sable: {
    name: 'Sable', title: 'The unpaid debt', role: 'Assassin', slot: 'jungle', color: '#6a4bb5', diff: 3,
    lore: 'Clears the jungle, then deletes whoever is standing alone. Dash, throw, strike, leave.',
    base: { hp: 2420, hpG: 175, atk: 128, atkG: 10.5, arm: 18, armG: 3.5, mr: 15, mrG: 1.8, as: .95, asG: .016, ms: 6.1, rng: 2.6, reg: 9, mp: 420, mpG: 80 },
    build: ['swiftboots', 'cleaver', 'lastword', 'warpath', 'widow', 'dawn'],
    passive: { name: 'Exposed', icon: 'eye', txt: 'Skill hits expose a target. The next basic attack on them deals bonus damage and cuts cooldowns by 1 second.' },
    onHit(g, h, t) { g.buff(t, 'mark', 4, 1, h); },
    onAtk(g, h, t) { const m = g.has(t, 'mark'); if (m && m.src === h) { m.t = 0; g.passive(h); g.dmg(h, t, 80 + 14 * h.lvl + .45 * bonusAtk(h), 'phy', {}); for (let i = 0; i < 3; i++) h.cd[i] = Math.max(0, h.cd[i] - 1); } },
    skills: [
      { name: 'Cut through', icon: 'dash', type: 'dir', rng: 7, w: 2, cd: 8, cdL: .4, mp: 40, ai: 'engage', txt: l => `Dashes through enemies for ${val(200, 50, l)} physical damage. Hitting a hero halves the cooldown.`,
        cast(g, h, a, l) { let r = 0; g.dash(h, h.x + a.dx * 7, h.y + a.dy * 7, { sp: 32, w: 1.8, hit: t => { g.dmg(h, t, val(200, 50, l) + .8 * bonusAtk(h), 'phy', { skill: 1 }); if (t.kind === 'hero' && !r) { r = 1; h.cd[0] *= .5; } } }); } },
      { name: 'Knife fan', icon: 'fan', type: 'dir', rng: 8, cone: .7, cd: 6, cdL: .3, mp: 45, ai: 'dmg', txt: l => `Throws five knives, each dealing ${val(105, 27, l)} physical damage.`,
        cast(g, h, a, l) { const b = Math.atan2(a.dy, a.dx); for (let i = -2; i <= 2; i++) g.proj(h, { dx: Math.cos(b + i * .15), dy: Math.sin(b + i * .15), sp: 27, rng: 8, w: .6, look: 'knife', c: 0xc9b6ff, hit: t => g.dmg(h, t, val(105, 27, l) + .32 * bonusAtk(h), 'phy', { skill: 1 }) }); } },
      { name: 'Eclipse step', icon: 'eclipse', type: 'unit', rng: 8.5, cd: 36, cdL: 4, mp: 90, ai: 'execute', ult: 1, txt: l => `Vanishes, appears behind an enemy hero and strikes for ${val(390, 150, l)} physical damage.`,
        cast(g, h, a, l) { const t = a.t; g.fx('smoke', h, { c: 0x4b2f8f }); g.buff(h, 'unt', .4, 1, h); g.after(.32, () => { if (h.dead) return; const f = Math.atan2(t.y - h.y, t.x - h.x); g.put(h, t.x + Math.cos(f) * 1.7, t.y + Math.sin(f) * 1.7); h.f = f + Math.PI; g.fx('smoke', h, { c: 0x4b2f8f }); g.fx('slashx', t, { c: 0xc9b6ff }); if (!t.dead) { g.dmg(h, t, val(390, 150, l) + 1.25 * bonusAtk(h), 'phy', { skill: 1 }); g.cc(t, 'slow', 1, h, .5); } }); } }
    ]
  },
  kiri: {
    name: 'Kiri', title: 'Daughter of the high wind', role: 'Assassin', slot: 'jungle', color: '#3fae7a', diff: 2,
    lore: 'Slips in unseen and cuts a whole group to ribbons. Wait until their stuns are used, then press your ultimate.',
    base: { hp: 2440, hpG: 178, atk: 126, atkG: 10, arm: 18, armG: 3.5, mr: 15, mrG: 1.8, as: 1, asG: .018, ms: 6.1, rng: 2.8, reg: 9, mp: 420, mpG: 80 },
    build: ['swiftboots', 'warpath', 'cleaver', 'lastword', 'marrow', 'dawn'],
    passive: { name: 'Tailwind', icon: 'wind', txt: 'Casting a skill grants 30% attack speed and 10% move speed for 3 seconds.' },
    onCast(g, h) { g.buff(h, 'as', 3, .3, h); g.buff(h, 'ms', 3, .1, h); g.passive(h); },
    skills: [
      { name: 'Gust blade', icon: 'arc', type: 'dir', rng: 7.5, w: 2, cd: 6.5, cdL: .35, mp: 45, ai: 'dmg', txt: l => `A blade of wind that flies out and returns, dealing ${val(150, 38, l)} physical damage each way.`,
        cast(g, h, a, l) { g.proj(h, { dx: a.dx, dy: a.dy, sp: 20, rng: 7.5, w: 1.2, look: 'gust', c: 0xa8f5cf, pierce: 1, back: 1, hit: t => g.dmg(h, t, val(150, 38, l) + .5 * bonusAtk(h), 'phy', { skill: 1 }) }); } },
      { name: 'Vanish', icon: 'hide', type: 'self', rng: 0, cd: 14, cdL: .7, mp: 60, ai: 'escape', txt: l => `Turns invisible for 2.5 seconds and moves 40% faster. The next attack deals ${val(180, 55, l)} extra damage.`,
        cast(g, h, a, l) { g.fx('smoke', h, { c: 0x9fe8c4 }); g.buff(h, 'inv', 2.5, 1, h); g.buff(h, 'ms', 2.5, .4, h); g.buff(h, 'amb', 5, val(180, 55, l) + .5 * bonusAtk(h), h); } },
      { name: 'Thousand cuts', icon: 'storm', type: 'self', rng: 6.5, r: 6.5, cd: 42, cdL: 4, mp: 100, ai: 'dmgult', ult: 1, txt: l => `Becomes untouchable for 1.6 seconds and strikes 9 times at random enemies nearby for ${val(95, 42, l)} each. Heroes first.`,
        cast(g, h, a, l) { g.buff(h, 'unt', 1.7, 1, h); g.buff(h, 'lock', 1.6, 1, h); g.fx('storm', h, { r: 6.5, c: 0xa8f5cf, dur: 1.6 }); const x = h.x, y = h.y; for (let i = 0; i < 9; i++) g.after(.1 + i * .17, () => { const hs = [], os = []; g.area(x, y, 6.5, h.team, t => (t.kind === 'hero' ? hs : os).push(t)); const p = hs.length ? hs : os; if (!p.length) return; const t = p[Math.floor(g.rnd() * p.length)]; g.put(h, t.x + (g.rnd() - .5) * 3, t.y + (g.rnd() - .5) * 3); g.fx('slashx', t, { c: 0xa8f5cf }); g.dmg(h, t, val(95, 42, l) + .34 * bonusAtk(h), 'phy', { skill: 1 }); }); } }
    ]
  },
  ignara: {
    name: 'Ignara', title: 'Who swallowed the furnace', role: 'Mage', slot: 'mid', color: '#ef6c1a', diff: 1,
    lore: 'Huge damage from far away, no way to escape. Keep your distance and drop the sun on a clustered team.',
    base: { hp: 2350, hpG: 165, atk: 108, atkG: 5, arm: 16, armG: 3.2, mr: 16, mrG: 1.8, as: .84, asG: .01, ms: 5.7, rng: 8, reg: 7, mp: 560, mpG: 115 },
    build: ['sageboots', 'conduit', 'comet', 'prism', 'everburn', 'leechroot'],
    passive: { name: 'Smoulder', icon: 'flame', txt: 'Skill hits burn for 3.6% of the target\'s max HP over 3 seconds.' },
    onHit(g, h, t) { g.passive(h); g.dot(t, h, 3, Math.min(t.mhp * .012, t.kind === 'hero' ? 1e9 : 90), 'mag', 'burn'); },
    skills: [
      { name: 'Cinder orb', icon: 'flame', type: 'dir', rng: 11, w: 1.6, cd: 5.2, cdL: .22, mp: 55, ai: 'dmg', txt: l => `A fireball that explodes on the first enemy for ${val(260, 58, l)} magic damage.`,
        cast(g, h, a, l) { g.proj(h, { dx: a.dx, dy: a.dy, sp: 21, rng: 11, w: .9, look: 'fire', c: 0xff8a2b, hit: (t, p) => { g.fx('boom', p, { r: 2.6, c: 0xff8a2b }); g.area(p.x, p.y, 2.6, h.team, u => g.dmg(h, u, val(260, 58, l) + .72 * h.pow, 'mag', { skill: 1 })); } }); } },
      { name: 'Flashpoint', icon: 'burst', type: 'pos', rng: 9.5, r: 3.2, cd: 10, cdL: .4, mp: 75, ai: 'dmg', txt: l => `The ground erupts after 0.7 seconds for ${val(240, 58, l)} magic damage and a 1 second stun.`,
        cast(g, h, a, l) { g.warn(a.x, a.y, 3.2, .7, h.team); g.after(.7, () => { g.fx('boom', a, { r: 3.2, c: 0xff5a1f }); g.area(a.x, a.y, 3.2, h.team, t => { g.dmg(h, t, val(240, 58, l) + .62 * h.pow, 'mag', { skill: 1 }); g.cc(t, 'stun', 1, h); }); }); } },
      { name: 'Falling sun', icon: 'meteor', type: 'pos', rng: 12, r: 5.5, cd: 44, cdL: 4, mp: 140, ai: 'dmgult', ult: 1, txt: l => `Five meteors strike an area over 2.5 seconds, each dealing ${val(200, 75, l)} magic damage and slowing.`,
        cast(g, h, a, l) { g.warn(a.x, a.y, 5.5, 3, h.team); for (let i = 0; i < 5; i++) { const q = g.rnd() * 6.28, r = i ? 2 : 0, p = { x: a.x + Math.cos(q) * r, y: a.y + Math.sin(q) * r }; g.after(.15 + i * .5, () => g.fx('meteor', p, { r: 4, c: 0xff6a1a })); g.after(.65 + i * .5, () => { g.fx('boom', p, { r: 5, c: 0xff6a1a }); g.area(a.x, a.y, 5.5, h.team, t => { g.dmg(h, t, val(200, 75, l) + .42 * h.pow, 'mag', { skill: 1 }); g.cc(t, 'slow', .7, h, .35); }); }); } } }
    ]
  },
  nivara: {
    name: 'Nivara', title: 'The quiet winter', role: 'Mage', slot: 'mid', color: '#4aa3e0', diff: 2,
    lore: 'Slows, roots and freezes. She can step out of danger, so play closer than other mages and lock targets down.',
    base: { hp: 2400, hpG: 168, atk: 108, atkG: 5, arm: 17, armG: 3.3, mr: 17, mrG: 1.9, as: .84, asG: .01, ms: 5.7, rng: 7.8, reg: 7, mp: 560, mpG: 115 },
    build: ['sageboots', 'conduit', 'frosttome', 'comet', 'prism', 'stillwater'],
    passive: { name: 'Rimebound', icon: 'snow', txt: 'Deals 14% more damage to slowed, rooted or stunned enemies.' },
    mod: (g, h, t, d) => { if (!(t.slow || t.root || t.stun)) return d; g.passive(h); return d * 1.14; },
    skills: [
      { name: 'Ice lance', icon: 'lance', type: 'dir', rng: 12, w: 1.5, cd: 5.2, cdL: .22, mp: 50, ai: 'dmg', txt: l => `A piercing lance that deals ${val(260, 58, l)} magic damage and slows by 30%.`,
        cast(g, h, a, l) { g.proj(h, { dx: a.dx, dy: a.dy, sp: 25, rng: 12, w: .85, look: 'lance', c: 0xbfe9ff, pierce: 1, hit: t => { g.dmg(h, t, val(260, 58, l) + .74 * h.pow, 'mag', { skill: 1 }); g.cc(t, 'slow', 1.5, h, .3); } }); } },
      { name: 'Glacier step', icon: 'blink', type: 'dir', rng: 6, w: 1.5, cd: 13, cdL: .6, mp: 75, ai: 'escape', txt: l => `Blinks away and leaves a frost burst behind: ${val(200, 50, l)} magic damage and a 1.1 second root.`,
        cast(g, h, a, l) { const p = { x: h.x, y: h.y }; g.fx('ice', p, { r: 4.2, c: 0xbfe9ff }); g.area(p.x, p.y, 4.2, h.team, t => { g.dmg(h, t, val(200, 50, l) + .55 * h.pow, 'mag', { skill: 1 }); g.cc(t, 'root', 1.1, h); }); g.put(h, h.x + a.dx * 6, h.y + a.dy * 6); g.fx('smoke', h, { c: 0xdaf3ff }); } },
      { name: 'Whiteout', icon: 'snow', type: 'self', rng: 6.5, r: 6.5, cd: 48, cdL: 4, mp: 140, ai: 'dmgult', ult: 1, txt: l => `A blizzard follows her for 4 seconds: ${val(95, 42, l)} magic damage twice a second, then freezes everyone inside for 1.2 seconds.`,
        cast(g, h, a, l) { g.buff(h, 'ms', 4, .15, h); g.zone(h, { follow: h, x: h.x, y: h.y, r: 6.5, dur: 4, tick: .5, look: 'blizzard', c: 0xd8f2ff, on: (z, last) => g.area(z.x, z.y, 6.5, h.team, t => { g.dmg(h, t, val(95, 42, l) + .24 * h.pow, 'mag', { skill: 1 }); if (last) g.cc(t, 'stun', 1.2, h); else g.cc(t, 'slow', .8, h, .35); }) }); } }
    ]
  },
  rafe: {
    name: 'Rafe', title: 'Wanted in nine valleys', role: 'Marksman', slot: 'bot', color: '#a8672c', diff: 1,
    lore: 'Steady damage from behind the line. Save Quickstep for the assassin, not for chasing.',
    base: { hp: 2360, hpG: 165, atk: 128, atkG: 11, arm: 18, armG: 3.2, mr: 15, mrG: 1.7, as: 1, asG: .022, ms: 5.7, rng: 8.6, reg: 7, mp: 420, mpG: 80 },
    build: ['swiftboots', 'repeater', 'widow', 'marrow', 'giant', 'cleaver'],
    passive: { name: 'Fourth round', icon: 'bullet', txt: 'Every fourth basic attack deals 65% more damage and splashes around the target.' },
    onAtk(g, h, t) { h.stk = (h.stk || 0) + 1; if (h.stk >= 4) { h.stk = 0; g.passive(h); g.fx('boom', t, { r: 2.2, c: 0xffc46b }); g.area(t.x, t.y, 2.6, h.team, u => g.dmg(h, u, h.atk * .65, 'phy', {})); } },
    skills: [
      { name: 'Slug shot', icon: 'bullet', type: 'dir', rng: 12, w: 1.4, cd: 7, cdL: .35, mp: 50, ai: 'dmg', txt: l => `A heavy round that passes through enemies for ${val(200, 45, l)} physical damage and slows by 30%.`,
        cast(g, h, a, l) { g.proj(h, { dx: a.dx, dy: a.dy, sp: 32, rng: 12, w: .8, look: 'slug', c: 0xffd08a, pierce: 1, hit: t => { g.dmg(h, t, val(200, 45, l) + .75 * bonusAtk(h), 'phy', { skill: 1 }); g.cc(t, 'slow', 1.2, h, .3); } }); } },
      { name: 'Quickstep', icon: 'dash', type: 'dir', rng: 5, w: 1.5, cd: 10, cdL: .5, mp: 50, ai: 'escape', txt: l => `Rolls a short distance and gains ${val(30, 5, l)}% attack speed for 3 seconds.`,
        cast(g, h, a, l) { g.dash(h, h.x + a.dx * 5, h.y + a.dy * 5, { sp: 26 }); g.buff(h, 'as', 3, val(30, 5, l) / 100, h); } },
      { name: 'Full barrel', icon: 'fan', type: 'dir', rng: 12, cone: .42, cd: 40, cdL: 4, mp: 110, ai: 'dmgult', ult: 1, txt: l => `Empties 14 rounds in a cone over 1.8 seconds, ${val(75, 32, l)} physical damage each. He can walk while firing.`,
        cast(g, h, a, l) { const b = Math.atan2(a.dy, a.dx); g.buff(h, 'noatk', 1.8, 1, h); g.buff(h, 'aim', 1.8, b, h); for (let i = 0; i < 14; i++) g.after(i * .13, () => { if (h.dead || h.stun) return; const q = b + (g.rnd() - .5) * .5; h.f = b; g.proj(h, { dx: Math.cos(q), dy: Math.sin(q), sp: 34, rng: 12, w: .7, look: 'slug', c: 0xffd08a, hit: t => g.dmg(h, t, val(75, 32, l) + .34 * bonusAtk(h), 'phy', { skill: 1 }) }); g.sfx('shot', h); }); } }
    ]
  },
  wrenna: {
    name: 'Wrenna', title: 'Never missed twice', role: 'Marksman', slot: 'bot', color: '#7c9b2e', diff: 2,
    lore: 'The longest reach in the game. Her ultimate crosses the whole map, so watch the other lanes.',
    base: { hp: 2330, hpG: 162, atk: 126, atkG: 10.8, arm: 18, armG: 3.1, mr: 15, mrG: 1.7, as: 1.01, asG: .023, ms: 5.7, rng: 9.3, reg: 7, mp: 420, mpG: 82 },
    build: ['swiftboots', 'giant', 'repeater', 'widow', 'marrow', 'cleaver'],
    passive: { name: 'Steady aim', icon: 'target', txt: 'Each attack on the same target grants 4% attack speed, up to 32%.' },
    onAtk(g, h, t) { if (h.stT !== t.id) { h.stT = t.id; h.stk = 0; } if (h.stk === 7) g.passive(h); h.stk = Math.min(8, (h.stk || 0) + 1); g.buff(h, 'aim8', 3, h.stk * .04, h); },
    skills: [
      { name: 'Split arrows', icon: 'fan', type: 'self', rng: 9, cd: 13, cdL: .6, mp: 60, ai: 'buff', txt: l => `For 5 seconds basic attacks also hit two more enemies for ${val(45, 6, l)}% damage, with 20% attack speed.`,
        cast(g, h, a, l) { g.buff(h, 'split', 5, val(45, 6, l) / 100, h); g.buff(h, 'as', 5, .2, h); g.buff(h, 'glow', 5, 0xcdea5a, h); } },
      { name: 'Briar snare', icon: 'thorn', type: 'pos', rng: 10, r: 3.2, cd: 11, cdL: .5, mp: 65, ai: 'dmg', txt: l => `Thorns cover the ground for 3 seconds, dealing ${val(75, 20, l)} damage twice a second and slowing by 45%.`,
        cast(g, h, a, l) { g.zone(h, { x: a.x, y: a.y, r: 3.2, dur: 3, tick: .5, look: 'briar', c: 0x8fbf3a, on: z => g.area(z.x, z.y, 3.2, h.team, t => { g.dmg(h, t, val(75, 20, l) + .16 * bonusAtk(h), 'phy', { skill: 1 }); g.cc(t, 'slow', .7, h, .45); }) }); } },
      { name: 'Skyfall arrow', icon: 'arrow', type: 'dir', rng: 80, w: 2.4, cd: 50, cdL: 5, mp: 120, ai: 'snipe', ult: 1, txt: l => `A giant arrow crosses the map. The first hero hit takes ${val(400, 170, l)} physical damage and is stunned for up to 1.6 seconds.`,
        cast(g, h, a, l) { const sx = h.x, sy = h.y; g.proj(h, { dx: a.dx, dy: a.dy, sp: 30, rng: 80, w: 1.3, look: 'sky', c: 0xe6ff8a, heroOnly: 1, hit: (t, p) => { const far = Math.min(1, Math.hypot(p.x - sx, p.y - sy) / 25); g.fx('boom', p, { r: 4, c: 0xcdea5a }); g.area(p.x, p.y, 4, h.team, u => { g.dmg(h, u, val(400, 170, l) + 1 * bonusAtk(h), 'phy', { skill: 1 }); g.cc(u, 'stun', .7 + .9 * far, h); }); } }); } }
    ]
  },
  tallow: {
    name: 'Tallow', title: 'The cartographer of hollows', role: 'Skirmisher', slot: 'jungle', color: '#a9743a', diff: 2,
    lore: 'Reads the jungle like his own chart. His tracks give away anyone he touches, so strike first and call the fight.',
    base: { hp: 2420, hpG: 170, atk: 120, atkG: 10, arm: 18, armG: 3.3, mr: 15, mrG: 1.8, as: .98, asG: .02, ms: 5.9, rng: 6.5, reg: 8, mp: 430, mpG: 82 },
    build: ['swiftboots', 'warpath', 'repeater', 'cleaver', 'lastword', 'dawn'],
    passive: { name: 'Dust Trail', icon: 'target', txt: 'Enemy heroes you damage leave glowing footprints for 4 seconds, seen through fog, bushes and invisibility. Deals 15% more damage to jungle monsters and epic objectives.' },
    mod: (g, h, t, a) => t.kind === 'monster' ? a * 1.15 : a,
    onDmg(g, h, t) { if (t.kind === 'hero') { if (!(t.print && t.print[h.team] > g.t)) g.passive(h); g.track(t, h.team, 4); t.print = t.print || [0, 0]; t.print[h.team] = g.t + 4; } },
    skills: [
      { name: 'Survey Line', icon: 'arrow', type: 'dir', rng: 9, w: 1, cd: 8, cdL: .4, mp: 55, ai: 'dmg', txt: l => `Lays a chalk tripwire for 3.5 seconds. Each enemy that crosses it takes ${val(175, 45, l)} magic damage, loses 18% magic resist for 3 seconds and is pinged on the map.`,
        cast(g, h, a, l) { const x = h.x, y = h.y, dx = a.dx, dy = a.dy, len = 9, hit = new Set(); g.zone(h, { x: x + dx * len / 2, y: y + dy * len / 2, x0: x, y0: y, x1: x + dx * len, y1: y + dy * len, r: len / 2, dur: 3.5, tick: .1, look: 'wire', c: 0xfff1c0, on: () => { for (const t of g.units) if (!hit.has(t.id) && g.foe(t, h.team) && segDist(t.x, t.y, x, y, dx, dy, len) < t.r + .3) { hit.add(t.id); g.dmg(h, t, val(175, 45, l) + .4 * bonusAtk(h), 'mag', { skill: 1 }); g.buff(t, 'mrshred', 3, .18, h); if (t.kind === 'hero') g.ev.push({ k: 'ping', x: t.x, y: t.y, team: h.team }); } } }); } },
      { name: 'Quarry Flare', icon: 'target', type: 'pos', rng: 10, r: 4, cd: 11, cdL: .5, mp: 70, ai: 'dmg', txt: l => `A flare drifts for 3 seconds, lighting a wide area and exposing hidden enemies. Deals ${val(50, 12, l)} magic damage twice a second (up to 450 on a monster) and drifts towards an epic objective nearby.`,
        cast(g, h, a, l) { const taken = new Map(); g.zone(h, { x: a.x, y: a.y, vx: a.dx * 1.2, vy: a.dy * 1.2, r: 4, dur: 3, tick: .5, look: 'flare', sight: 1, c: 0xffa63a, on: z => { let boss = null; for (const u of g.units) if (u.boss && !u.dead && Math.hypot(u.x - z.x, u.y - z.y) < 9) boss = u; if (boss) { const n = Math.hypot(boss.x - z.x, boss.y - z.y) || 1; z.vx = (boss.x - z.x) / n * Math.min(2.4, n * 2); z.vy = (boss.y - z.y) / n * Math.min(2.4, n * 2); } z.x += z.vx * .5; z.y += z.vy * .5; g.area(z.x, z.y, 4, h.team, t => { g.track(t, h.team, .7); let v = val(50, 12, l) + .08 * bonusAtk(h); if (t.kind === 'monster') { const had = taken.get(t.id) || 0; v = Math.min(v, (450 - had) / 1.15); if (v <= 0) return; taken.set(t.id, had + v * 1.15); } g.dmg(h, t, v, 'mag', { skill: 1 }); }); } }); } },
      { name: 'Perimeter Claim', icon: 'target', type: 'pos', rng: 9, r: 5, cd: 52, cdL: 4, mp: 110, ai: 'dmgult', ult: 1, txt: l => `Claims a six-sided zone for 6 seconds: ${val(120, 60, l)} magic damage on cast, enemies inside stay revealed and slowed by 20%, and hits from you or allies add ${val(55, 15, l)} true damage (once every 0.8 seconds per target).`,
        cast(g, h, a, l) { const x = a.x, y = a.y, R = 5; g.zone(h, { x, y, r: R, dur: 6, tick: .25, look: 'claim', sight: 1, c: 0xf0b040, claim: val(55, 15, l), next: new Map(), on: z => g.area(x, y, R, h.team, t => { if (!inHex(t.x, t.y, z)) return; g.track(t, h.team, .5); g.cc(t, 'slow', .35, h, .2); }) }); g.fx('boom', { x, y }, { r: R, c: 0xf0b040 }); g.area(x, y, R, h.team, t => { if (inHex(t.x, t.y, { x, y, r: R })) g.dmg(h, t, val(120, 60, l) + .5 * bonusAtk(h), 'mag', { skill: 1, noproc: 1 }); }); } }
    ]
  }
};
for (const k in HEROES) HEROES[k].id = k;
const HERO_IDS = Object.keys(HEROES);
/* Inside a flat-sided hexagon of radius z.r centred on z. */
function inHex(x, y, z) { for (let k = 0; k < 3; k++) { const q = k * Math.PI / 3 + Math.PI / 6; if (Math.abs((x - z.x) * Math.cos(q) + (y - z.y) * Math.sin(q)) > z.r * .866) return false; } return true; }
globalThis.inHex = inHex;
/* Distance from a point to a segment given by its start, unit direction and length. */
function segDist(px, py, x, y, dx, dy, len) { const s = Math.max(0, Math.min(len, (px - x) * dx + (py - y) * dy)); return Math.hypot(px - x - dx * s, py - y - dy * s); }

const SPELLS = {
  blink: { name: 'Blink', icon: 'blink', cd: 90, type: 'dir', rng: 6.5, txt: 'Teleport a short distance, even through walls.', cast(g, h, a) { g.fx('smoke', h, { c: 0xffffff }); g.put(h, h.x + a.dx * 6.5, h.y + a.dy * 6.5); g.fx('smoke', h, { c: 0xffffff }); } },
  smite: { name: 'Smite', icon: 'bolt', cd: 30, type: 'mob', rng: 7, txt: 'Deal heavy true damage to a monster or minion. Made for junglers.', cast(g, h, a) { g.fx('bolt', a.t, { c: 0xffe066 }); g.dmg(h, a.t, 650 + 90 * h.lvl, 'true', { smite: 1 }); } },
  mend: { name: 'Mend', icon: 'heart', inborn: 1, cd: 75, type: 'self', rng: 8, txt: 'Heal yourself and the nearest hurt ally for 18% of max HP.', cast(g, h) { g.heal(h, h, h.mhp * .18); const o = g.heroes.filter(u => u.team === h.team && u !== h && !u.dead && g.d(u, h) < 9).sort((a, b) => a.hp / a.mhp - b.hp / b.mhp)[0]; if (o) g.heal(h, o, o.mhp * .18); g.fx('nova', h, { r: 5, c: 0x9dff9d }); } },
  finish: { name: 'Finisher', icon: 'skull', cd: 80, type: 'unit', rng: 7, txt: 'True damage to an enemy hero, more if they are nearly dead.', cast(g, h, a) { g.fx('bolt', a.t, { c: 0xff5a4a }); g.dmg(h, a.t, 160 + 22 * h.lvl + (a.t.mhp - a.t.hp) * .13, 'true', {}); } },
  sprint: { name: 'Sprint', icon: 'wind', cd: 70, type: 'self', rng: 0, txt: 'Move 45% faster for 6 seconds and ignore slows.', cast(g, h) { g.buff(h, 'ms', 6, .45, h); g.buff(h, 'noslow', 6, 1, h); g.fx('nova', h, { r: 3, c: 0xbff0ff }); } },
  cleanse: { name: 'Shake off', icon: 'spin', cd: 85, type: 'self', rng: 0, free: 1, txt: 'Remove every control effect and ignore new ones for 1.4 seconds. Works while stunned.', cast(g, h) { g.cleanse(h); g.buff(h, 'immune', 1.4, 1, h); g.fx('nova', h, { r: 3, c: 0xffffff }); } },
  ward: { name: 'Bulwark', icon: 'shield', cd: 75, type: 'self', rng: 0, txt: 'Shield yourself for 500 plus 90 per level. Allies nearby get half.', cast(g, h) { for (const u of g.heroes) if (u.team === h.team && !u.dead && g.d(u, h) < 8) g.buff(u, 'shield', 4, (500 + 90 * h.lvl) * (u === h ? 1 : .5), h); g.fx('nova', h, { r: 6, c: 0xffe6a0 }); } }
};
for (const k in SPELLS) SPELLS[k].id = k;
const SPELL_FOR = { roam: 'ward', top: 'finish', jungle: 'smite', mid: 'blink', bot: 'blink' };

/* Item stats: atk pow hp arm mr as crit critD ls(lifesteal) sv(skill vamp) cdr ms(flat) pen mpen(%) mp reg.
   fx: named passive handled in sim.js. */
const ITEMS = {
  blade: { n: 'Short blade', g: 'Attack', p: 250, i: 'sword', s: { atk: 12 } },
  grip: { n: 'Quick grip', g: 'Attack', p: 330, i: 'glove', s: { as: .1 } },
  keen: { n: 'Keen edge', g: 'Attack', p: 420, i: 'dagger', s: { crit: .08 } },
  fang: { n: 'Leech fang', g: 'Attack', p: 400, i: 'fang', s: { ls: .06 } },
  spark: { n: 'Spark charm', g: 'Magic', p: 280, i: 'orb', s: { pow: 22 } },
  bead: { n: 'Focus bead', g: 'Magic', p: 320, i: 'gem', s: { cdr: .05, mp: 200 } },
  vest: { n: 'Hide vest', g: 'Defence', p: 260, i: 'vest', s: { arm: 14 } },
  cloth: { n: 'Warding cloth', g: 'Defence', p: 260, i: 'cloak', s: { mr: 14 } },
  ruby: { n: 'River ruby', g: 'Defence', p: 320, i: 'gem2', s: { hp: 240 } },
  boots: { n: 'Leather boots', g: 'Boots', p: 250, i: 'boot', s: { ms: .5 } },
  swiftboots: { n: 'Swift boots', g: 'Boots', p: 710, i: 'boot', c: ['boots', 'grip'], s: { ms: .9, as: .15 } },
  ironboots: { n: 'Iron boots', g: 'Boots', p: 710, i: 'boot', c: ['boots', 'vest'], s: { ms: .9, arm: 24 } },
  wardboots: { n: 'Warded boots', g: 'Boots', p: 710, i: 'boot', c: ['boots', 'cloth'], s: { ms: .9, mr: 24 }, fx: 'tough', t: 'Control effects last 25% less.' },
  sageboots: { n: 'Sage boots', g: 'Boots', p: 710, i: 'boot', c: ['boots', 'bead'], s: { ms: .9, cdr: .1, mpenF: 10 } },
  cleaver: { n: 'Headsman\'s cleaver', g: 'Attack', p: 2100, i: 'axe', c: ['blade', 'blade', 'keen'], s: { atk: 65, pen: .3 } },
  widow: { n: 'Widow\'s edge', g: 'Attack', p: 2300, i: 'dagger', c: ['keen', 'keen', 'blade'], s: { atk: 70, crit: .25, critD: .4 } },
  repeater: { n: 'Gale repeater', g: 'Attack', p: 1950, i: 'bow', c: ['grip', 'grip', 'keen'], s: { as: .4, crit: .2, ms: .3 } },
  giant: { n: 'Giantfeller', g: 'Attack', p: 2200, i: 'bow', c: ['grip', 'blade', 'blade'], s: { atk: 40, as: .22 }, fx: 'giant', t: 'Basic attacks deal 5% of the target\'s current HP.' },
  marrow: { n: 'Marrow fang', g: 'Attack', p: 2100, i: 'fang', c: ['fang', 'blade', 'blade'], s: { atk: 60, ls: .2 } },
  lastword: { n: 'Last word', g: 'Attack', p: 2150, i: 'sword', c: ['blade', 'blade', 'bead'], s: { atk: 65, cdr: .1 }, fx: 'last', t: 'Deal 18% more damage to heroes below 40% HP.' },
  warpath: { n: 'Warpath plate', g: 'Attack', p: 2050, i: 'fist', c: ['ruby', 'blade', 'bead'], s: { atk: 45, hp: 600, cdr: .1 }, fx: 'warpath', t: 'Each hit on a hero adds 2.5% damage for 4 seconds, up to 5 times.' },
  conduit: { n: 'Conduit staff', g: 'Magic', p: 1900, i: 'staff', c: ['spark', 'spark', 'bead'], s: { pow: 90, cdr: .1, mp: 400 }, fx: 'flow', t: 'Mana regenerates twice as fast.' },
  comet: { n: 'Comet rod', g: 'Magic', p: 2600, i: 'staff', c: ['spark', 'spark', 'spark'], s: { pow: 120 }, fx: 'comet', t: 'Raises total magic power by 22%.' },
  prism: { n: 'Hollow prism', g: 'Magic', p: 2050, i: 'gem', c: ['spark', 'spark'], s: { pow: 75, mpen: .35 } },
  frosttome: { n: 'Frostbite tome', g: 'Magic', p: 2000, i: 'book', c: ['spark', 'ruby'], s: { pow: 75, hp: 450 }, fx: 'frost', t: 'Skill hits slow by 20% for 1.5 seconds.' },
  everburn: { n: 'Everburn lantern', g: 'Magic', p: 1950, i: 'lamp', c: ['spark', 'ruby'], s: { pow: 70, hp: 300, cdr: .05 }, fx: 'burn', t: 'Skill hits burn for 1.2% max HP a second for 3 seconds.' },
  leechroot: { n: 'Leechroot wand', g: 'Magic', p: 1950, i: 'staff', c: ['spark', 'spark'], s: { pow: 80, sv: .2, cdr: .05 } },
  bell: { n: 'Pilgrim bell', g: 'Magic', p: 1700, i: 'lamp', c: ['bead', 'ruby'], s: { hp: 450, cdr: .15, pow: 40 }, fx: 'bell', t: 'Your heals are 22% stronger.' },
  bramble: { n: 'Bramble mail', g: 'Defence', p: 1900, i: 'vest', c: ['vest', 'vest'], s: { arm: 75, atk: 15 }, fx: 'bramble', t: 'Reflects 22% of basic attack damage and halves the attacker\'s healing.' },
  oath: { n: 'Oathkeeper shield', g: 'Defence', p: 1950, i: 'shieldi', c: ['ruby', 'vest'], s: { hp: 650, arm: 35 }, fx: 'oath', t: 'Dropping below 30% HP grants a 900 shield. Once per 60 seconds.' },
  stillwater: { n: 'Stillwater cloak', g: 'Defence', p: 2000, i: 'cloak', c: ['cloth', 'ruby'], s: { mr: 58, hp: 600, cdr: .05 }, fx: 'still', t: 'Takes 12% less damage from skills.' },
  titan: { n: 'Titan heart', g: 'Defence', p: 2100, i: 'heart', c: ['ruby', 'ruby', 'ruby'], s: { hp: 1250, reg: 15 }, fx: 'titan', t: 'Out of combat, recover 2.5% max HP a second.' },
  crest: { n: 'Frozen crest', g: 'Defence', p: 2000, i: 'shieldi', c: ['vest', 'bead'], s: { arm: 58, cdr: .15, mp: 300 }, fx: 'crest', t: 'Nearby enemy heroes attack 25% slower.' },
  dawn: { n: 'Second dawn', g: 'Defence', p: 2200, i: 'sun', c: ['vest', 'cloth'], s: { arm: 40, mr: 32, hp: 300 }, fx: 'dawn', t: 'Come back to life with 35% HP after a killing blow. Once per 150 seconds.' }
};
for (const k in ITEMS) ITEMS[k].id = k;
const STAT_LABEL = { atk: 'Physical attack', pow: 'Magic power', hp: 'HP', arm: 'Armor', mr: 'Magic resist', as: 'Attack speed', crit: 'Crit chance', critD: 'Crit damage', ls: 'Lifesteal', sv: 'Skill vamp', cdr: 'Cooldown cut', ms: 'Move speed', pen: 'Armor pierced', mpen: 'Resist pierced', mpenF: 'Resist ignored', mp: 'Mana', reg: 'HP regen' };
const STAT_PCT = { as: 1, crit: 1, critD: 1, ls: 1, sv: 1, cdr: 1, pen: 1, mpen: 1 };
Object.assign(globalThis, { HEROES, HERO_IDS, SPELLS, SPELL_FOR, ITEMS, STAT_LABEL, STAT_PCT, val });
