/* Things players of other lane games expect: a locked target, a death recap, a quicker walk out of
   base and a rating for every player. */
'use strict';
const assert = require('assert'), path = require('path');
for (const f of ['data.js', 'sim.js', 'ai.js']) require(path.join(__dirname, '..', f));
const run = (g, s) => { for (let i = 0; i < s * 30; i++) { g.update(); g.ev.length = 0; } };
const duel = (hero = 'rafe') => {
  const g = new Game({ seed: 21, hero, mode: 5 }); run(g, 1);
  const me = g.me, foes = g.heroes.filter(h => h.team !== me.team), place = (u, x, y) => { u.x = u.px = x; u.y = u.py = y; u.seen[0] = u.seen[1] = true; };
  for (const h of g.heroes) place(h, h.team ? 125 : 15, h.team ? 125 : 15);
  place(me, 70, 70); return { g, me, foes, place };
};

/* A locked target wins over the automatic choice, for attacks and for aimed skills. */
{
  const { g, me, foes: [near, far], place } = duel();
  place(near, 73, 70); place(far, 75, 70); far.hp = far.mhp; near.hp = near.mhp * .3;
  assert.strictEqual(g.pick(me, 'any'), near, 'without a lock the weak, close hero is chosen');
  assert(g.focusOn(me, far), 'an enemy in sight can be locked');
  assert.strictEqual(g.pick(me, 'any'), far, 'the attack button follows the lock');
  assert.strictEqual(g.pick(me, 'hero'), far, 'so does the hero button');
  assert.strictEqual(g.autoAim(me, me.def.skills[0]), far, 'and aimed skills');
  far.x = 120; assert.strictEqual(g.pick(me, 'any'), near, 'a lock out of reach is set aside');
  far.x = 75; far.dead = true; assert.strictEqual(g.pick(me, 'any'), near, 'a dead target is set aside');
  assert(!g.focusOn(me, g.heroes.find(h => h.team === me.team && h !== me)), 'allies cannot be locked');
  g.focusOn(me, null); assert.strictEqual(me.focus, 0, 'tapping empty ground lets go');
}

/* The recap names whoever hurt you in the last ten seconds, biggest first. */
{
  const { g, me, foes: [a, b], place } = duel();
  place(a, 73, 70); place(b, 74, 70); me.hp = me.mhp = 1000;
  g.dmg(b, me, 5000, 'true'); me.dead = false; me.hp = 1000; me.log = [];
  g.dmg(a, me, 100, 'true', { basic: 1 });
  g.t += 12;                                         // too old to count
  g.tagged({ id: a.id, i: 0 }, () => g.dmg(a, me, 300, 'true', { skill: 1 }));
  g.dmg(a, me, 150, 'true', { basic: 1 }); g.dmg(a, me, 50, 'true', { basic: 1 });
  g.dmg(b, me, 9999, 'true', { basic: 1 });
  assert(me.dead, 'the hero goes down');
  const R = me.recap;
  assert.strictEqual(R.by.name, b.name, 'the killer is named');
  assert.deepStrictEqual(R.rows.map(r => [r.name, r.what, r.a]), [[b.name, 'Basic attack', 9999], [a.name, a.def.skills[0].name, 300], [a.name, 'Basic attack', 200]]);
  assert.strictEqual(R.rows[1].hero, a.hero, 'with the portrait to show');
}

/* Leaving base is quick, until something hits you. */
{
  const { g, me } = duel(); const f = FOUNT[me.team];
  g.put(me, f.x, f.y); run(g, .2); const fast = me.ms;
  assert(fast > me.def.base.ms * 1.25, 'faster at home');
  g.put(me, 70, 70); run(g, 3); assert(me.ms > me.def.base.ms * 1.25, 'still faster a little way out');
  run(g, 3); assert(Math.abs(me.ms - me.def.base.ms) < .01, 'and back to normal after five seconds');
  g.put(me, f.x, f.y); run(g, .2); g.put(me, 70, 70); g.dmg(g.heroes.find(h => h.team !== me.team), me, 10, 'true'); run(g, .1);
  assert(Math.abs(me.ms - me.def.base.ms) < .01, 'a hit ends it at once');
}

/* Damage to buildings is counted, and everyone gets a rating out of ten. */
{
  const { g, me } = duel(); const tower = g.units.find(u => u.kind === 'turret' && u.team !== me.team && u.tier === 0);
  g.dmg(me, tower, 500, 'true'); assert(me.td > 0, 'turret damage is counted');
  const team = g.heroes.filter(h => h.team === 0), [star, poor] = team;
  g.kills = [10, 2]; Object.assign(star, { k: 8, de: 0, as_: 2, dd: 30000, dt: 8000, earned: 9000 }); Object.assign(poor, { k: 0, de: 9, as_: 1, dd: 2000, dt: 3000, earned: 3000 });
  for (const h of g.heroes) { const r = g.rating(h); assert(r >= 3 && r <= 10 && Math.round(r * 10) === r * 10, `${h.name} rated ${r}`); }
  assert(g.rating(star) > g.rating(poor) + 2, 'playing well shows');
  const tank = team[2], idle = team[3]; Object.assign(tank, { k: 1, de: 3, as_: 8, dd: 6000, dt: 40000, earned: 6000 }); Object.assign(idle, { k: 1, de: 3, as_: 1, dd: 6000, dt: 5000, earned: 6000 });
  assert(g.rating(tank) > g.rating(idle) + .8, 'soaking damage and helping kills counts, not only damage dealt');
}
console.log('gameplay tests passed');
