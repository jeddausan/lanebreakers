/* Lanebreakers - what the match sounds like. Reads the match state and its events and asks the audio manager for
   sounds named in the manifest; like the view, it must never change the match. Nothing here names a champion:
   the manifest says which sound belongs to which hero and ability. */
'use strict';
const CombatAudio = (() => {
  let g = null, snd = null, me = null, hp = new Map(), told = {}, wiped = [false, false];
  const champ = u => u && u.kind === 'hero' ? snd.data.champions[u.hero] : null;
  const ability = (id, i) => { const u = g.byId.get(id); if (!u) return [null, null]; return [u, i >= 3 ? snd.data.spells[i === 4 ? 'mend' : u.spell] : champ(u) && champ(u).skills[i]]; };
  /* Enemies you cannot see make no sound. */
  const heard = u => !u || u.kind === 'turret' || u.kind === 'core' || u.team === me.team || !!(u.seen && u.seen[me.team]);
  const at = (p, vol = 1, x = {}) => ({ x: p.x, y: p.y, vol, id: p.id, ...x });
  /* Your own sounds are louder and outrank everyone else's. */
  const own = (u, p, vol = 1) => u === me ? at(p, vol, { priority: 5.5, everywhere: true }) : at(p, vol * .8);
  const emit = (key, o) => { if (key) snd.emit(key, o); };

  function start(game, sound = Sound) {
    g = game; snd = sound; me = g.me; hp = new Map(); told = {}; wiped = [false, false];
    const keys = [];
    for (const h of g.heroes) { const c = champ(h); if (c) keys.push(c.attack, c.hit, c.passive, c.death, ...c.skills.flatMap(s => [s.cast, s.projectile, s.impact])); const sp = snd.data.spells[h.spell]; if (sp) keys.push(...Object.values(sp)); }
    keys.push(...Object.values(snd.data.common), ...Object.values(snd.data.voice));
    snd.preload(keys.filter(Boolean)); snd.hush(); told.welcome = false;
  }
  function stop() { if (snd) snd.hush(); g = null; }

  function handle(e) {
    if (!g) return; const C = snd.data.common, u = e.id !== undefined ? g.byId.get(e.id) : null;
    switch (e.k) {
      case 'sfx':
        if (e.n === 'buy') snd.play('buy');
        else if (e.n === 'turret') emit(C.turretShot, at(e, .7));
        else if (champ(u) && heard(u)) emit(champ(u).attack, own(u, e));
        break;
      case 'hit':
        if (!u || !heard(u)) break;
        if (u.kind === 'hero') emit(champ(u) && champ(u).hit, own(u, e, e.h ? 1 : .6));
        else if (u.kind === 'minion') emit(C.minionHit, at(e, .5));
        else if (u.kind === 'monster') emit(C.monsterHit, at(e, .8));
        else emit(C.turretHit, at(e, .9));
        break;
      case 'cast': { const [h, s] = ability(e.id, e.i); if (s && heard(h)) emit(s.cast, own(h, e)); break; }
      case 'proj': case 'impact': { const [h, s] = ability(e.id, e.i); if (s && heard(h)) emit(e.k === 'proj' ? s.projectile : s.impact, own(h, e, .9)); break; }
      case 'fx': {
        if (e.n !== 'boom' && e.n !== 'slam') break;
        const [h, s] = e.tag ? ability(e.tag.id, e.tag.i) : [null, null];
        if (s && s.impact) { if (heard(h)) emit(s.impact, own(h, e, .9)); }
        else emit(e.n === 'boom' ? C.explosion : C.slam, at(e, e.r > 3 ? 1 : .6));
        break;
      }
      case 'passive': if (champ(u) && heard(u)) emit(champ(u).passive, own(u, e)); break;
      case 'respawn': if (champ(u) && heard(u)) emit(champ(u).respawn, own(u, e)); break;
      case 'die':
        if (e.kind === 'hero') emit(champ(u) && champ(u).death, own(u, e));
        else if (e.kind === 'minion') emit(C.minionDie, at(e, .5));
        else if (e.kind === 'monster') emit(C.monsterDie, at(e, .9));
        else if (e.kind === 'turret') emit(C.towerFall, at(e, 1, { everywhere: true }));
        else emit(C.coreFall, { vol: 1 });
        break;
      case 'say': if (e.v) snd.announce(e.v); break;
      case 'kill': {
        const a = g.byId.get(e.a), b = g.byId.get(e.b); if (!b) break;
        if (g.ev.some(x => x.k === 'say' && x.b === e.b)) break;   // that death already has a bigger line
        snd.announce(b === me ? 'youDied' : a === me ? 'youSlew' : b.team === me.team ? 'allyDied' : 'enemyDied');
        break;
      }
      case 'over': snd.hush(); snd.announce(e.win === me.team ? 'victory' : 'defeat'); break;
    }
  }

  /* Once a frame: where the camera listens from, and the things that are states rather than events. */
  function update(x, y) {
    if (!g) return; snd.listener(x, y); if (g.over) return;
    if (!told.welcome && g.t > .4) told.welcome = snd.announce('welcome');
    if (!told.minions && g.wave > 0) { told.minions = true; snd.announce('minions'); }
    for (const u of g.units) {
      if (u.team !== me.team || u.kind !== 'turret' && u.kind !== 'core') continue;
      const before = hp.get(u.id); hp.set(u.id, u.hp); if (before === undefined || u.hp >= before - .5 || u.dead) continue;
      const base = u.kind === 'core' || u.tier === 2, k = base ? 'baseAttacked' : 'turretAttacked';
      if (g.t - (told[k] ?? -99) > (base ? 20 : 30) && snd.announce(k)) told[k] = g.t;
    }
    for (const team of [0, 1]) {
      const side = g.heroes.filter(h => h.team === team), all = side.length > 1 && side.every(h => h.dead);
      if (all && !wiped[team]) snd.announce(team === me.team ? 'wiped' : 'ace');
      wiped[team] = all;
    }
  }
  return { start, stop, handle, update };
})();
globalThis.CombatAudio = CombatAudio;
