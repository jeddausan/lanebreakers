/* Rules that differ by match size, and the Mend every hero carries. */
'use strict';
const assert = require('assert'), path = require('path');
for (const f of ['data.js', 'sim.js', 'ai.js']) require(path.join(__dirname, '..', f));
const run = (g, s) => { for (let i = 0; i < s * 30; i++) { g.update(); g.ev.length = 0; } };

for (const [mode, lanes, turrets, bosses] of [[1, ['mid'], 6, false], [3, ['mid'], 6, true], [5, ['top', 'mid', 'bot'], 18, true]]) {
  for (const id of HERO_IDS) {
    const g = new Game({ seed: 7, hero: id, mode });
    assert.strictEqual(g.me.hero, id, `${mode}v${mode}: the player gets ${id}`);
    for (const t of [0, 1]) assert.strictEqual(g.heroes.filter(h => h.team === t).length, mode, `${mode}v${mode} team size`);
    assert.strictEqual(new Set(g.heroes.map(h => h.hero)).size, mode * 2, 'no hero appears twice');
  }
  const g = new Game({ seed: 11, mode, botPlayer: true });
  assert.deepStrictEqual(g.lanes, lanes);
  assert.strictEqual(g.units.filter(u => u.kind === 'turret').length, turrets, `${mode}v${mode} turrets`);
  run(g, 8);
  assert(g.invuln(g.core0) && g.invuln(g.core1), `${mode}v${mode}: cores start shielded`);
  assert.deepStrictEqual([...new Set(g.units.filter(u => u.kind === 'minion').map(u => u.lane))].sort(), [...lanes].sort(), 'minions only walk active lanes');
  for (const h of g.heroes) assert(lanes.includes(g.laneOf(h)), `${h.name} is sent to an active lane`);
  for (const t of g.units) if (t.kind === 'turret' && t.team === 1) t.dead = true;
  assert(!g.invuln(g.core1), `${mode}v${mode}: core opens when its turrets are gone`);
  assert.strictEqual(Number.isFinite(g.boss.wyrm.next), bosses, `${mode}v${mode} bosses`);
}
{
  const g = new Game({ seed: 3, hero: 'sable', mode: 1 });
  for (const h of g.heroes) { assert.notStrictEqual(h.slot, 'jungle', 'nobody jungles in a duel'); assert.notStrictEqual(h.spell, 'smite', 'a duel does not default to Smite'); }
}
{
  const g = new Game({ seed: 4, hero: 'rafe', mode: 5, allies: ['liora', 'drexa'] }), mine = g.heroes.filter(h => h.team === 0).map(h => h.hero);
  assert(mine.includes('liora') && mine.includes('drexa') && mine.includes('rafe'), 'invited companions join your team');
  g.me.build = ['bramble']; g.me.gold = 9999; assert.strictEqual(g.nextItem(g.me), 'bramble', 'your own build is followed');
}
assert(SPELLS.mend.inborn, 'Mend is built in');
assert(!Object.values(SPELL_FOR).includes('mend'), 'no position defaults to the built-in spell');
{
  const g = new Game({ seed: 5, hero: 'rafe', spell: 'mend' });
  assert.notStrictEqual(g.me.spell, 'mend', 'Mend cannot also take the spell slot');
  run(g, 1);
  g.me.hp = g.me.mhp * .4; const before = g.me.hp;
  assert(g.cast(g.me, 4), 'Mend casts');
  assert(Math.abs(g.me.hp - before - g.me.mhp * .18) < 2, 'heals 18% of max HP');
  assert(g.me.cdH > 70 && g.me.cdS === 0, 'it has its own cooldown');
  assert(!g.cast(g.me, 4), 'cooling down');
  run(g, 76); assert.strictEqual(g.me.cdH, 0, 'comes back after its cooldown');
}
{
  const g = new Game({ seed: 9, mode: 5 }); run(g, 2);
  const bot = g.heroes.find(h => h.bot); [bot.x, bot.y] = [70, 70]; bot.safe = false; bot.hp = bot.mhp * .3; bot.hurtT = g.t;
  g.think(bot); assert(bot.cdH > 0, 'a hurt bot uses Mend');
}
console.log('mode tests passed');
