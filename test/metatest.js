/* The lobby's saved progress: rewards pay once, and only for what was earned. */
'use strict';
const assert = require('assert'); require('../meta.js');
const disk = {}, store = { get: k => disk[k] && JSON.parse(disk[k]), set: (k, v) => { disk[k] = JSON.stringify(v); } };
let day = new Date(2026, 11, 28, 12); // a Monday
const clock = () => new Date(day), next = n => { day.setDate(day.getDate() + (n || 1)); };
const M = Meta.init(store, clock), S = () => M.state;
const match = o => ({ win: true, mode: 5, diff: 0, hero: 'rafe', k: 5, d: 2, a: 3, cs: 40, gold: 7000, time: 600, ...o });

assert.strictEqual(S().coins, 1200); assert.strictEqual(M.level().n, 1); assert.strictEqual(M.quests().length, 3);
assert(!M.claimQuest(M.quests()[0].id), 'nothing to claim before playing');
const got = M.record(match()); assert.strictEqual(got.coins, 120 + 25 + 9); assert.strictEqual(S().coins, 1200 + got.coins);
M.record(match({ mode: 1 })); M.record(match({ mode: 3 }));
assert.strictEqual(M.level().n, 2, 'experience raises the level'); assert(S().mail.some(m => m.id === 'lvl2'), 'a level up sends mail');
for (const q of M.quests()) { assert(q.ready, q.n + ' is done after three good matches'); const c = S().coins; assert(M.claimQuest(q.id)); assert.strictEqual(S().coins, c + q.coins); assert(!M.claimQuest(q.id), 'quests pay once'); }
const ev = M.events().find(e => e.id === 'season'); assert(ev.ready, 'three wins finish the season opener'); assert(M.claimEvent('season')); assert(!M.claimEvent('season'), 'events pay once');
assert(M.pass().tier >= 1); assert(M.claimTier(0)); assert(!M.claimTier(0)); assert(!M.claimTier(19), 'a locked tier stays locked');

const d0 = M.login(); assert.strictEqual(d0.day, 0); assert(M.claimLogin()); assert(!M.claimLogin(), 'one login reward a day');
next(); assert.strictEqual(M.login().day, 1, 'the streak moves on'); assert(M.claimLogin());
next(3); assert.strictEqual(M.login().day, 0, 'a missed day restarts the streak');
assert(M.claimGift()); assert(!M.claimGift()); next(); assert(M.giftReady());
assert(M.claimMail('welcome')); assert(!M.claimMail('welcome'));

S().coins = 1000; assert.strictEqual(M.buy('frost:rafe'), 'Not enough coins'); assert.strictEqual(M.buy('ember:rafe'), null); assert.strictEqual(S().coins, 100); assert.strictEqual(M.skinOf('rafe'), 'ember');
assert.strictEqual(M.buy('ember:rafe'), 'Already owned'); assert(!M.equip('rafe', 'night'), 'cannot wear what you do not own'); assert(M.equip('rafe', null)); assert.strictEqual(M.tintOf('rafe'), null);
assert.strictEqual(M.buy('nope:rafe'), 'No such skin');

assert.strictEqual(M.friends().length, 3); assert(M.invite('khimz')); assert.deepStrictEqual(M.allies(), ['liora']); M.record(match()); assert.deepStrictEqual(M.allies(), [], 'an invitation lasts one match');
while (M.addFriend()); assert.strictEqual(M.friends().length, 12);
assert(M.say('hello')); assert.strictEqual(S().chat.at(-1).bot, true, 'only computer players answer'); assert(!M.say('   '));
assert(!M.createGuild('  ')); assert(M.createGuild('Night Owls', 'sun')); day = new Date(2027, 0, 10, 12); assert(!M.guild().ready, 'computer mates alone do not finish the goal'); for (let i = 0; i < 4; i++) M.record(match({ k: 10, a: 5 })); assert(M.guild().ready, 'the player\'s takedowns finish it'); assert(M.claimGuild()); assert(!M.claimGuild());
assert(M.rename('  Jed   D  ')); assert.strictEqual(S().name, 'Jed D'); assert(!M.rename(''));
const again = Meta.init(store, clock); assert.strictEqual(again.state.name, 'Jed D', 'progress is kept'); assert(again.state.skins.includes('ember:rafe'));
disk.meta = JSON.stringify({ coins: 'lots', name: 7 }); assert.strictEqual(Meta.init(store, clock).state.coins, 1200, 'junk is ignored');
console.log('meta tests passed');
