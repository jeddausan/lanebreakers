/* Lanebreakers - the audio manager. It plays what the manifest describes (audio/manifest.js) and knows nothing
   about champions, so new ones need no change here.

   Buses: master, then music, sfx, voice and ui, each with its own volume.
   Voices: a fixed pool. Each kind of sound, each group and the whole mix have a limit, and when one is full the
   least important, oldest sound gives way. Combat sounds are placed in 3D around what the camera looks at.
   Each event has several takes, and pitch and loudness vary a little from play to play. */
'use strict';
const Sound = (() => {
  const BUSES = ['music', 'sfx', 'voice', 'ui'], TRIM = { master: 1, music: .5, sfx: 1, voice: 1, ui: .9 };
  const level = { master: 1, music: .7, sfx: .8, voice: .8, ui: .8 };
  const data = { base: '', voices: 24, range: 30, kinds: {}, groups: {}, events: {}, music: {}, ui: {}, common: {}, voice: {} };
  const buffers = new Map(), loading = new Map(), last = new Map(), took = new Map(), failed = new Set(), ear = { x: 0, y: 0 };
  let AC = null, on = true, bus = null, voices = [], wanted = null, playing = null, deck = null;

  /* Adds (or replaces) sounds. New champions only ever need this. */
  function register(m) { if (!m) return; for (const k in m) if (m[k] && typeof m[k] === 'object') data[k] = { ...data[k], ...m[k] }; else data[k] = m[k]; }
  const event = key => { const e = data.events[key]; return e ? { ...data.kinds[e.kind], ...e } : null; };

  /* Browsers only let sound start from a tap or a key, so call unlock() from one. */
  function unlock() {
    if (!on) return;
    if (!AC) {
      try { AC = new (globalThis.AudioContext || globalThis.webkitAudioContext)(); } catch { return; }
      const comp = AC.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; comp.connect(AC.destination);
      const master = AC.createGain(); master.connect(comp); bus = { master };
      for (const b of BUSES) { bus[b] = AC.createGain(); bus[b].connect(master); }
      voices = Array.from({ length: data.voices }, chain);
      deck = makeDeck(); levels(); preload(Object.keys(data.events).filter(k => event(k).preload)); if (wanted) startMusic();
    }
    if (AC.state === 'suspended' && !(globalThis.document && document.hidden)) AC.resume();
    /* A phone may refuse to start music outside a tap; the next tap gets it going. */
    resumeDeck();
  }
  /* One place in the pool: loudness and position, reused for every sound that takes it. */
  function chain() {
    const gain = AC.createGain(), pan = AC.createPanner();
    pan.panningModel = 'equalpower'; pan.distanceModel = 'linear'; pan.refDistance = 6; pan.maxDistance = data.range; pan.rolloffFactor = .85;
    gain.connect(pan);
    return { gain, pan, src: null, key: '', group: '', priority: 0, start: 0, end: 0, bus: null };
  }
  function levels() { if (bus) for (const b in level) { bus[b].gain.cancelScheduledValues(AC.currentTime); bus[b].gain.value = level[b] * TRIM[b]; } }
  function setVolume(b, v) { if (!(b in level)) return; level[b] = Math.max(0, Math.min(1, +v || 0)); levels(); }
  function enable(v) { on = v; if (!v) { if (deck) deck.pause(); if (AC) AC.suspend(); } else unlock(); }

  /* ---------- Files ---------- */
  function load(file) {
    if (buffers.has(file)) return Promise.resolve(buffers.get(file));
    if (!loading.has(file)) loading.set(file, fetch(data.base + file)
      .then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(a => new Promise((yes, no) => AC.decodeAudioData(a, yes, no)))
      .then(b => { buffers.set(file, b); return b; })
      .catch(() => { failed.add(file); return null; })
      .finally(() => loading.delete(file)));
    return loading.get(file);
  }
  function preload(keys) { if (!AC) return Promise.resolve(); return Promise.all(keys.flatMap(k => (data.events[k] && data.events[k].files || []).map(load))); }

  /* ---------- Playing ---------- */
  function listener(x, y) { ear.x = x; ear.y = y; }
  const drop = v => { if (!v.src) return; v.src.onended = null; try { v.src.stop(); } catch { } v.src.disconnect(); v.src = null; v.end = 0; };
  const weakest = list => list.reduce((a, v) => !a || v.priority < a.priority || v.priority === a.priority && v.start < a.start ? v : a, null);
  /* A voice for a sound of this importance, or null if everything playing matters more. */
  function claim(key, e, priority) {
    const now = AC.currentTime, busy = voices.filter(v => v.src && v.end > now);
    const same = busy.filter(v => v.key === key); if (same.length >= (e.max ?? 3)) return same.reduce((a, v) => v.start < a.start ? v : a);
    const group = busy.filter(v => v.group === e.group); if (group.length >= (data.groups[e.group] ?? data.voices)) { const w = weakest(group); return w.priority <= priority ? w : null; }
    const free = voices.find(v => !v.src || v.end <= now); if (free) return free;
    const w = weakest(busy); return w.priority <= priority ? w : null;
  }
  /* o: x and y in the match, vol, priority, id (who made it). Returns true if the sound will be heard. */
  function emit(key, o = {}) {
    const e = event(key); if (!e || !on || !AC || !level.master || !level[e.bus]) return false;
    const now = AC.currentTime, gapKey = e.perSource ? key + ':' + o.id : key; if (now - (last.get(gapKey) ?? -9) < (e.gap ?? .045)) return false;
    const placed = e.spatial !== false && o.x !== undefined, dx = placed ? o.x - ear.x : 0, dy = placed ? o.y - ear.y : 0;
    if (placed && !o.everywhere && Math.hypot(dx, dy) > data.range * .95) return false;
    const vol = (e.vol ?? 1) * (o.vol ?? 1); if (vol < .02) return false;
    let take = Math.floor(Math.random() * e.files.length); if (e.files.length > 1 && take === took.get(key)) take = (take + 1) % e.files.length;
    const file = e.files[take], start = () => begin(key, e, file, vol, o.priority ?? e.priority ?? 1, placed && !o.everywhere ? dx : 0, placed && !o.everywhere ? dy : 0, !placed || o.everywhere);
    last.set(gapKey, now); took.set(key, take);
    if (buffers.has(file)) return start();
    /* Not loaded yet: still play it if it arrives at once, never late. */
    load(file).then(b => { if (b && AC.currentTime - now < .2) start(); });
    return true;
  }
  function begin(key, e, file, vol, priority, dx, dy, flat) {
    const v = claim(key, e, priority), buf = buffers.get(file); if (!v || !buf) return false;
    drop(v);
    const now = AC.currentTime, rate = 1 + (Math.random() * 2 - 1) * (e.pitch || 0), crowd = voices.filter(x => x.src && x.end > now).length;
    /* In a crowded fight the small sounds step back. */
    v.gain.gain.value = vol * (1 + (Math.random() * 2 - 1) * (e.volVar || 0)) * (crowd > 10 && priority < 3 ? .6 : 1);
    /* Seen from above: across the screen is left and right, up the screen is further away. */
    place(v.pan, flat ? 0 : dx, flat ? 0 : -5, flat ? -1 : -dy);
    const to = bus[e.bus] || bus.sfx; if (v.bus !== to) { if (v.bus) v.pan.disconnect(); v.pan.connect(to); v.bus = to; }
    const src = AC.createBufferSource(); src.buffer = buf; src.playbackRate.value = rate; src.connect(v.gain); src.onended = () => { if (v.src === src) { src.disconnect(); v.src = null; } };
    Object.assign(v, { src, key, group: e.group, priority, start: now, end: now + buf.duration / rate }); src.start();
    return true;
  }
  function place(p, x, y, z) { if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else p.setPosition(x, y, z); }
  /* By short name, for the interface: Sound.play('tap'). */
  const play = (name, vol = 1) => emit(data.ui[name] || data.common[name] || name, { vol });

  /* ---------- The announcer: one line at a time, the important ones first, with the music turned down under it ---------- */
  let lines = [], speaking = 0, waiting = 0;
  /* Small remarks (priority 3 and under) are only said when nothing else is waiting; a line that waits too long is dropped. */
  function announce(name) {
    const key = data.voice[name] || name, e = event(key); if (!e || !on || !AC || !level.master || !level.voice) return false;
    const priority = e.priority ?? 1, now = AC.currentTime;
    if (priority <= 3 && (speaking > now || lines.length) || lines.some(l => l.key === key)) return false;
    lines.push({ key, priority, t: now }); lines.sort((a, b) => b.priority - a.priority || a.t - b.t); lines.length = Math.min(lines.length, 3);
    speak(); return true;
  }
  function speak() {
    clearTimeout(waiting); const now = AC.currentTime; lines = lines.filter(l => now - l.t < 5); if (!lines.length) return;
    if (speaking > now) { waiting = setTimeout(speak, (speaking - now) * 1000 + 30); return; }
    const l = lines.shift();
    if (emit(l.key, { priority: l.priority })) { const b = buffers.get(event(l.key).files[0]), d = b ? b.duration : 1.6; speaking = now + d + .15; duck(d); }
    if (lines.length) speak();
  }
  function duck(d) { const g = bus.music.gain, v = level.music * TRIM.music, now = AC.currentTime; g.cancelScheduledValues(now); g.setTargetAtTime(v * .35, now, .05); g.setTargetAtTime(v, now + d, .2); }
  /* Forget what is waiting to be said (a match ended or was left). */
  function hush() { lines = []; speaking = 0; clearTimeout(waiting); }

  /* ---------- Music: a looped file when the manifest names one, otherwise the tunes in music.js ----------
     Files stream through one audio element: unpacked like the effects, a six minute track would take 100 MB. */
  function makeDeck() {
    if (!globalThis.Audio || !AC.createMediaElementSource) return null;
    const el = new Audio(); el.loop = true; el.preload = 'auto';
    /* A file that will not load gives way to the game's own tune. */
    el.onerror = () => { const f = data.music[playing]; if (!f || failed.has(f)) return; failed.add(f); tune(playing); };
    AC.createMediaElementSource(el).connect(bus.music); return el;
  }
  const tune = name => { if (typeof Tunes !== 'undefined') Tunes.play(AC, bus.music, name); };
  function resumeDeck() { if (deck && on && deck.paused && data.music[playing] && !failed.has(data.music[playing]) && !(globalThis.document && document.hidden)) { const p = deck.play(); if (p) p.catch(() => { }); } }
  function startMusic() {
    if (!AC || wanted === playing) return; playing = wanted;
    if (deck) deck.pause(); if (typeof Tunes !== 'undefined') Tunes.stop();
    if (!wanted) return;
    const file = data.music[wanted];
    if (!file || !deck || failed.has(file)) return tune(wanted);
    deck.src = data.base + file; resumeDeck();
  }
  function music(name) { wanted = name || null; startMusic(); }

  if (globalThis.document) {
    document.addEventListener('visibilitychange', () => { if (!AC || !on) return; if (document.hidden) { if (deck) deck.pause(); AC.suspend(); } else { AC.resume(); resumeDeck(); } });
    document.addEventListener('pointerdown', () => { if (AC) unlock(); }, true);
  }
  register(globalThis.SOUND_MANIFEST);

  return { register, unlock, enable, setVolume, volume: b => level[b], preload, emit, play, announce, hush, music, listener, get data() { return data; }, get track() { return wanted; }, get running() { return !!AC && AC.state === 'running'; }, get playing() { return AC ? voices.filter(v => v.src && v.end > AC.currentTime).map(v => ({ key: v.key, group: v.group, priority: v.priority, bus: v.bus === bus.ui ? 'ui' : 'sfx' })) : []; }, get failed() { return [...failed]; } };
})();
globalThis.Sound = Sound;
