/* Sound: the manifest covers every hero and ability, the manager keeps its limits, and bot matches really
   trigger what was made.  node test/audiotest.js */
'use strict';
const fs = require('fs'), path = require('path'), assert = require('assert'), crypto = require('crypto');
const root = path.join(__dirname, '..');

/* Just enough of a browser's audio for the manager to run here. */
const param = () => ({ value: 0, cancelScheduledValues() { }, setTargetAtTime() { }, setValueAtTime() { }, linearRampToValueAtTime() { } });
const node = x => ({ connect: to => to, disconnect() { }, ...x });
let ctx;
globalThis.AudioContext = class {
  constructor() { ctx = this; this.currentTime = 10; this.state = 'running'; this.destination = node(); this.sources = []; }
  createGain() { return node({ gain: param() }); }
  createPanner() { return node({ positionX: param(), positionY: param(), positionZ: param() }); }
  createDynamicsCompressor() { return node({ threshold: param(), ratio: param() }); }
  createBufferSource() { const s = node({ playbackRate: param(), start: () => this.sources.push(s), stop() { } }); return s; }
  decodeAudioData(a, yes) { yes({ duration: .5 }); }
  createMediaElementSource(el) { return node({ el }); }
  resume() { } suspend() { }
};
/* The element long tracks stream through. */
const decks = [];
globalThis.Audio = class { constructor() { this.paused = true; decks.push(this); } play() { this.paused = false; return Promise.resolve(); } pause() { this.paused = true; } };
globalThis.fetch = async file => ({ ok: fs.existsSync(path.join(root, file)), status: 404, arrayBuffer: async () => new ArrayBuffer(8) });
for (const f of ['data', 'sim', 'ai', 'audio/manifest', 'audio', 'combat-audio']) require(path.join(root, f + '.js'));
const M = SOUND_MANIFEST, keys = Object.keys(M.events);

/* ---------- The manifest ---------- */
for (const [id, hero] of Object.entries(HEROES)) {
  const c = M.champions[id]; assert(c, `${id} has no sounds`);
  for (const k of ['attack', 'hit', 'passive', 'death', 'respawn']) assert(M.events[c[k]], `${id} has no ${k} sound`);
  assert.deepStrictEqual(c.skills.map(s => s.name), hero.skills.map(s => s.name), `${id}: skill names differ from data.js`);
  c.skills.forEach((s, i) => { assert(M.events[s.cast], `${id} ${s.name} has no cast sound`); assert.strictEqual(M.events[s.cast].kind, hero.skills[i].ult ? 'ultimate' : 'cast', `${id} ${s.name}: wrong kind`); });
}
for (const id of Object.keys(SPELLS)) assert(M.spells[id] && M.events[M.spells[id].cast], `spell ${id} has no sound`);
let bytes = 0; const seen = new Map();
for (const [key, e] of Object.entries(M.events)) {
  assert(M.kinds[e.kind], `${key}: unknown kind ${e.kind}`); assert(e.files.length, `${key}: no files`);
  for (const f of e.files) {
    const p = path.join(root, M.base, f); assert(fs.existsSync(p), `${key}: ${f} is missing`); const data = fs.readFileSync(p); assert(data.length > 500, `${key}: ${f} is nearly empty`); bytes += data.length;
    const h = crypto.createHash('sha1').update(data).digest('hex'); assert(!seen.has(h), `${key} and ${seen.get(h)} are the same recording`); seen.set(h, key);
  }
  if (/^(attack|hit|impact)$/.test(e.kind)) assert(e.files.length >= 3, `${key} needs variations`);
}
for (const k of ['firstBlood', 'doubleKill', 'tripleKill', 'maniac', 'savage', 'ourTurretDown', 'enemyTurretDown', 'baseAttacked']) assert(M.events[M.voice[k]], `no voice line for ${k}`);
assert(bytes < 4 * 1024 * 1024, `the sounds weigh ${(bytes / 1048576).toFixed(1)} MB, more than 4`);

(async () => {
  /* ---------- The manager ---------- */
  Sound.unlock(); await Sound.preload(keys);
  assert.deepStrictEqual(Sound.failed, [], 'some files would not load');

  /* ---------- Music: streamed, not unpacked into memory, and credited ---------- */
  const credits = fs.readFileSync(path.join(root, 'audio/CREDITS.md'), 'utf8');
  for (const name of ['lobby', 'battle']) {
    const f = M.music[name]; assert(f, `no ${name} music`);
    const size = fs.statSync(path.join(root, M.base, f)).size; assert(size > 1e5 && size < 6e6, `${f} weighs ${size} bytes`);
    assert(credits.includes(path.basename(f)), `${f} is not credited in audio/CREDITS.md`);
    Sound.music(name); assert.strictEqual(decks.length, 1, 'one element plays all music'); assert(decks[0].src.endsWith(f) && decks[0].loop && !decks[0].paused, `${name} music does not loop from its file`);
  }
  Sound.enable(false); assert(decks[0].paused, 'music keeps playing with sound off');
  Sound.enable(true); assert(!decks[0].paused, 'music does not come back');
  Sound.music(null); assert(decks[0].paused, 'music does not stop');
  const later = s => { ctx.currentTime += s; }, clear = () => { later(30); ctx.sources.length = 0; };
  const atk = M.champions.rafe.attack, kind = M.kinds.attack;

  clear(); assert(Sound.emit(atk, { x: 0, y: 0 })); assert(!Sound.emit(atk, { x: 0, y: 0 }), 'the same sound twice in one instant');
  later(kind.gap + .01); assert(Sound.emit(atk, { x: 0, y: 0 }));
  for (let i = 0; i < 12; i++) { later(kind.gap + .001); Sound.emit(atk, { x: 0, y: 0 }); }
  assert(Sound.playing.filter(v => v.key === atk).length <= kind.max, 'too many copies of one sound at once');

  clear(); for (let i = 0; i < 400; i++) { later(.002); Sound.emit(keys[i % keys.length], { x: 0, y: 0, id: i }); }
  const live = Sound.playing; assert(live.length <= M.voices, `${live.length} voices`);
  for (const [g, cap] of Object.entries(M.groups)) assert(live.filter(v => v.group === g).length <= cap, `group ${g} over its limit`);

  clear(); const names = Object.values(M.champions), ult = c => c.skills[2].cast, small = c => c.attack;
  for (const c of names) { later(.07); Sound.emit(small(c), { x: 0, y: 0 }); }
  assert(Sound.playing.filter(v => v.group === 'attack').length <= M.groups.attack);
  for (const c of names.slice(0, 6)) { later(.25); Sound.emit(ult(c), { x: 0, y: 0 }); }
  assert(Sound.playing.filter(v => v.group === 'ultimate').length <= M.groups.ultimate, 'ultimates pile up');

  clear(); const files = new Set(), rates = []; let same = 0, prev = null;
  const buffersOf = []; const realCreate = ctx.createBufferSource.bind(ctx);
  ctx.createBufferSource = () => { const s = realCreate(); buffersOf.push(s); return s; };
  for (let i = 0; i < 60; i++) { later(1); Sound.emit(M.champions.drexa.hit, { x: 0, y: 0 }); const s = buffersOf[buffersOf.length - 1]; rates.push(s.playbackRate.value); if (s.buffer === prev) same++; prev = s.buffer; files.add(s.buffer); }
  assert.strictEqual(files.size, M.events[M.champions.drexa.hit].files.length, 'not every variation is used'); assert.strictEqual(same, 0, 'a variation repeated twice running');
  const p = M.kinds.hit.pitch; assert(Math.min(...rates) >= 1 - p && Math.max(...rates) <= 1 + p, 'pitch out of range'); assert(new Set(rates).size > 20, 'pitch does not vary');

  clear(); Sound.listener(10, 10);
  assert(!Sound.emit(atk, { x: 90, y: 90 }), 'a fight across the map is heard'); assert(Sound.emit(atk, { x: 12, y: 10 }));
  later(1); assert(Sound.emit(atk, { x: 90, y: 90, everywhere: true }), 'your own sounds must always play');
  for (const b of ['master', 'sfx']) { Sound.setVolume(b, 0); later(1); assert(!Sound.emit(atk, { x: 10, y: 10 }), `${b} at zero still plays`); Sound.setVolume(b, 1); }
  Sound.setVolume('ui', 0); later(1); assert(!Sound.play('tap')); assert(Sound.emit(atk, { x: 10, y: 10 }), 'UI volume must not silence combat'); Sound.setVolume('ui', .8);

  clear(); Sound.hush();
  assert(Sound.announce('firstBlood')); assert(!Sound.announce('youSlew'), 'a small remark talks over a big one');
  assert(Sound.announce('savage')); assert(Sound.announce('enemyTurretDown')); assert.strictEqual(ctx.sources.length, 1, 'two voice lines at once');
  later(2); await new Promise(r => setTimeout(r, 750)); assert.strictEqual(ctx.sources.length, 2, 'the waiting line never came'); Sound.hush();

  /* ---------- Bot matches: does the game really ask for these sounds? ---------- */
  const fired = new Set(), said = new Set();
  const spy = { data: Sound.data, emit: k => fired.add(k), announce: k => { said.add(k); return true; }, play: n => fired.add(M.ui[n] || M.common[n] || n), preload() { }, hush() { }, listener() { } };
  const ids = Object.keys(HEROES);
  for (let m = 0; m < ids.length; m++) {
    const g = new Game({ hero: ids[m], seed: 40 + m, botPlayer: true, diff: 2 }); CombatAudio.start(g, spy);
    for (let i = 0; i < 30 * 60 * 14 && !g.over; i++) {
      g.update(); for (const u of g.units) u.seen = [true, true];
      for (const e of g.ev) CombatAudio.handle(e); CombatAudio.update(0, 0); g.ev.length = 0;
    }
  }
  const wanted = [];
  for (const c of Object.values(M.champions)) wanted.push(c.attack, c.hit, c.passive, c.death, c.respawn, ...c.skills.flatMap(s => [s.cast, s.projectile, s.impact]));
  for (const k of ['minionHit', 'minionDie', 'monsterHit', 'monsterDie', 'turretShot', 'turretHit', 'towerFall', 'coreFall']) wanted.push(M.common[k]);
  const silent = wanted.filter(k => k && !fired.has(k));
  assert.deepStrictEqual(silent, [], 'sounds that no match ever triggered');
  for (const k of ['welcome', 'minions', 'firstBlood', 'doubleKill', 'ourTurretDown', 'enemyTurretDown', 'baseAttacked', 'turretAttacked', 'victory', 'defeat']) assert(said.has(k), `the announcer never said ${k}`);

  /* An enemy you cannot see makes no sound. */
  const g = new Game({ hero: 'rafe', seed: 1, botPlayer: true }); fired.clear(); CombatAudio.start(g, spy);
  const foe = g.heroes.find(h => h.team !== g.me.team); foe.seen = [false, true];
  CombatAudio.handle({ k: 'cast', id: foe.id, i: 0, x: foe.x, y: foe.y }); CombatAudio.handle({ k: 'sfx', n: 'swing', id: foe.id, x: foe.x, y: foe.y });
  assert.strictEqual(fired.size, 0, 'a hidden enemy can be heard');

  console.log(`audio test passed: ${keys.length} events, ${seen.size} files, ${(bytes / 1048576).toFixed(2)} MB`);
  process.exit(0);
})().catch(e => { console.error(e.message || e); process.exit(1); });
