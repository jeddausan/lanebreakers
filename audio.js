/* Lanebreakers - sound effects and music. Everything is synthesised in the browser, so there is nothing
   to download. The two tunes were written for this game. */
'use strict';
const Sound = (() => {
  let AC, master, sfxG, musG, verb, noise, timer = 0, track = null, step = 0, nextT = 0, on = true;
  const level = { music: 2, sfx: 2 }, GAIN = { music: [0, .22, .42], sfx: [0, .45, .85] }, last = {};

  /* Browsers only let sound start from a tap or a key, so call unlock() from one. */
  function unlock() {
    if (!on) return;
    if (!AC) {
      try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
      const comp = AC.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; comp.connect(AC.destination);
      master = AC.createGain(); master.connect(comp);
      sfxG = AC.createGain(); sfxG.connect(master); musG = AC.createGain(); musG.connect(master);
      noise = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      /* A short hall: decaying noise used as the echo of a room. */
      verb = AC.createConvolver(); const n = AC.sampleRate * 1.4 | 0, ir = AC.createBuffer(2, n, AC.sampleRate); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); for (let i = 0; i < n; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); } verb.buffer = ir;
      const wet = AC.createGain(); wet.gain.value = .3; verb.connect(wet).connect(master);
      levels(); if (track) start();
    }
    if (AC.state === 'suspended' && !document.hidden) AC.resume();
  }
  function levels() { if (!AC) return; sfxG.gain.value = GAIN.sfx[level.sfx]; musG.gain.value = GAIN.music[level.music]; }
  function set(k, v) { level[k] = GAIN[k][v] === undefined ? 2 : v; levels(); }
  function enable(v) { on = v; if (!v) { if (AC) AC.suspend(); } else unlock(); }

  /* ---------- Building blocks ---------- */
  function env(t, v, a, d) { const g = AC.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, v), t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); return g; }
  function tone(o) {
    const { type = 'sine', f, to = f, d = .1, v = .2, at = 0, a = .004, t = AC.currentTime + at, bus = sfxG, echo = 0, cut = 0, detune = 0 } = o;
    const s = AC.createOscillator(), g = env(t, v, a, d); s.type = type; s.detune.value = detune; s.frequency.setValueAtTime(f, t); s.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + a + d);
    if (cut) { const q = AC.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = cut; s.connect(q).connect(g); } else s.connect(g);
    g.connect(bus); if (echo) { const e = AC.createGain(); e.gain.value = echo; g.connect(e).connect(verb); } s.start(t); s.stop(t + a + d + .02);
  }
  function hiss(o) {
    const { f, to = f, d = .1, v = .2, q = 1, at = 0, a = .003, type = 'bandpass', t = AC.currentTime + at, bus = sfxG, echo = 0 } = o;
    const s = AC.createBufferSource(), c = AC.createBiquadFilter(), g = env(t, v, a, d); s.buffer = noise; c.type = type; c.Q.value = q; c.frequency.setValueAtTime(f, t); c.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + a + d);
    s.connect(c).connect(g).connect(bus); if (echo) { const e = AC.createGain(); e.gain.value = echo; g.connect(e).connect(verb); } s.start(t, Math.random() * .4); s.stop(t + a + d + .02);
  }
  const chime = (notes, gap, o) => notes.forEach((f, i) => tone({ type: 'triangle', f, d: .28, v: .16, at: i * gap, echo: .5, ...o }));

  /* ---------- Effects. v is how near it happened, k a little random pitch so repeats differ. ---------- */
  const SFX = {
    swing: (v, k) => { hiss({ f: 500 * k, to: 2600 * k, d: .14, v: .34 * v, q: 1.6 }); hiss({ f: 3200 * k, d: .05, v: .1 * v, at: .05, type: 'highpass' }); },
    shot: (v, k) => { hiss({ f: 3400 * k, to: 500, d: .09, v: .36 * v }); tone({ type: 'square', f: 420 * k, to: 90, d: .07, v: .08 * v, cut: 1800 }); tone({ f: 150, to: 55, d: .09, v: .22 * v }); },
    hit: (v, k) => { hiss({ f: 1400 * k, to: 220, d: .08, v: .42 * v }); tone({ f: 200 * k, to: 60, d: .11, v: .42 * v }); },
    cast: (v, k) => { hiss({ f: 500 * k, to: 3600, d: .24, v: .24 * v, q: 3, a: .03, echo: .4 }); tone({ type: 'triangle', f: 330 * k, to: 880 * k, d: .2, v: .1 * v, echo: .6 }); tone({ f: 660 * k, to: 1320 * k, d: .16, v: .06 * v, at: .03 }); },
    boom: (v, k) => { hiss({ f: 900, to: 50, d: .55, v: .75 * v, type: 'lowpass', echo: .5 }); tone({ f: 120 * k, to: 30, d: .5, v: .75 * v }); hiss({ f: 2400, to: 900, d: .07, v: .25 * v }); },
    ult: v => { tone({ type: 'sawtooth', f: 98, to: 392, d: .45, v: .16 * v, cut: 1600, a: .05, echo: .6 }); tone({ type: 'sawtooth', f: 147, to: 588, d: .45, v: .12 * v, cut: 2200, a: .05 }); hiss({ f: 200, to: 4200, d: .45, v: .3 * v, q: 1.5, a: .12, echo: .5 }); tone({ f: 70, to: 35, d: .6, v: .5 * v, at: .25 }); },
    heal: v => chime([660, 880, 1109, 1319], .055, { type: 'sine', v: .11 * v, d: .3 }),
    mend: v => { chime([523, 659, 784, 1047, 1319], .06, { type: 'sine', v: .14 * v, d: .45 }); hiss({ f: 2000, to: 7000, d: .5, v: .05 * v, a: .1, echo: .6 }); },
    recall: v => { tone({ f: 220, to: 660, d: 1.1, v: .1 * v, a: .4, echo: .7 }); tone({ f: 330, to: 990, d: 1.1, v: .06 * v, a: .5, echo: .7 }); },
    gold: v => { tone({ type: 'square', f: 1568, d: .05, v: .05 * v, cut: 5000 }); tone({ type: 'square', f: 2093, d: .14, v: .05 * v, at: .045, cut: 5000, echo: .3 }); },
    lvl: v => chime([523, 659, 784, 1047], .07, { v: .17 * v }),
    buy: v => { chime([988, 1319, 1760], .045, { v: .13 * v, d: .16 }); hiss({ f: 6000, d: .08, v: .06 * v, type: 'highpass' }); },
    horn: v => [196, 247, 294].forEach((f, i) => { for (const dt of [-7, 7]) tone({ type: 'sawtooth', f, d: .55, v: .055 * v, at: i * .11, a: .03, cut: 1500, detune: dt, echo: .6 }); }),
    bad: v => chime([392, 311, 233], .13, { v: .17 * v, d: .35 }),
    die: v => { tone({ type: 'sawtooth', f: 260, to: 45, d: .7, v: .16 * v, cut: 900, echo: .5 }); hiss({ f: 700, to: 70, d: .6, v: .35 * v, type: 'lowpass' }); },
    tap: v => { tone({ type: 'triangle', f: 700, to: 520, d: .05, v: .12 * v }); tone({ f: 1400, d: .025, v: .05 * v }); },
    open: v => { hiss({ f: 900, to: 3000, d: .1, v: .07 * v, q: 2 }); tone({ type: 'triangle', f: 440, to: 660, d: .09, v: .08 * v }); },
    count: v => { tone({ f: 90, to: 45, d: .35, v: .6 * v }); hiss({ f: 300, to: 60, d: .3, v: .3 * v, type: 'lowpass', echo: .6 }); },
    launch: v => { hiss({ f: 200, to: 5000, d: .5, v: .25 * v, a: .25, echo: .6 }); tone({ f: 80, to: 40, d: .7, v: .6 * v, at: .3 }); chime([294, 440, 587, 880], .07, { v: .14 * v }); },
    win: v => [[392, 494, 587], [440, 554, 659], [523, 659, 784]].forEach((c, i) => c.forEach(f => tone({ type: 'sawtooth', f, d: i === 2 ? 1.4 : .3, v: .06 * v, at: i * .26, a: .02, cut: 2400, echo: .6 }))),
    lose: v => [[294, 349, 440], [262, 311, 392], [220, 262, 330]].forEach((c, i) => c.forEach(f => tone({ type: 'triangle', f, d: i === 2 ? 1.6 : .4, v: .09 * v, at: i * .36, a: .04, echo: .6 })))
  };
  function play(n, v = 1) {
    if (!on || !AC || !level.sfx || !SFX[n] || v < .05) return;
    const t = AC.currentTime; if (t - (last[n] ?? -1) < .045) return; last[n] = t;
    try { SFX[n](v, .94 + Math.random() * .12); } catch { }
  }

  /* ---------- Music: each bar is a chord, and sixteen steps of drums, bass and tune. ---------- */
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);      // MIDI note number to pitch
  const TUNES = {
    /* Menu: slow and wide, D minor. */
    lobby: { bpm: 76, chords: [[50, 57, 62, 65], [46, 53, 58, 62], [41, 48, 57, 60], [48, 55, 60, 64]],
      lead: [[74, 0, 0, 0, 0, 0, 77, 0, 76, 0, 0, 0, 74, 0, 0, 0], [70, 0, 0, 0, 0, 0, 0, 0, 74, 0, 0, 0, 77, 0, 0, 0], [72, 0, 0, 0, 0, 0, 69, 0, 72, 0, 0, 0, 77, 0, 76, 0], [76, 0, 0, 0, 0, 0, 0, 0, 72, 0, 0, 0, 0, 0, 0, 0]] },
    /* Battle: driving, E minor, with drums. */
    battle: { bpm: 112, chords: [[40, 52, 55, 59], [36, 48, 52, 55], [43, 50, 55, 59], [38, 50, 54, 57], [40, 52, 55, 59], [45, 52, 57, 60], [36, 48, 52, 55], [47, 51, 54, 59]],
      lead: [[64, 0, 0, 67, 0, 0, 71, 0, 0, 0, 69, 0, 67, 0, 0, 0], [72, 0, 0, 0, 71, 0, 67, 0, 0, 0, 0, 0, 0, 0, 0, 0], [74, 0, 0, 71, 0, 0, 67, 0, 71, 0, 74, 0, 0, 0, 0, 0], [73, 0, 0, 0, 74, 0, 69, 0, 0, 0, 0, 0, 66, 0, 0, 0], [76, 0, 0, 74, 0, 0, 71, 0, 0, 0, 67, 0, 71, 0, 0, 0], [76, 0, 0, 0, 72, 0, 69, 0, 0, 0, 0, 0, 0, 0, 0, 0], [72, 0, 0, 74, 0, 0, 76, 0, 0, 0, 79, 0, 76, 0, 0, 0], [78, 0, 0, 0, 75, 0, 71, 0, 0, 0, 0, 0, 0, 0, 0, 0]] }
  };
  function beat(T, name, i, t) {
    const bar = (i / 16 | 0) % T.chords.length, s = i % 16, c = T.chords[bar], sp = 60 / T.bpm / 4, note = T.lead[bar][s], M = { bus: musG, t };
    if (name === 'lobby') {
      if (s === 0) { for (const n of c.slice(1)) for (const dt of [-6, 6]) tone({ ...M, type: 'sawtooth', f: hz(n), d: sp * 14, a: sp * 5, v: .035, cut: 900, detune: dt, echo: .5 }); tone({ ...M, f: hz(c[0] - 12), d: sp * 14, a: .08, v: .22 }); }
      if (s % 2 === 0) tone({ ...M, type: 'triangle', f: hz(c[1 + [0, 1, 2, 1, 2, 1, 0, 1][s / 2]] + 12), d: sp * 2.4, v: .06, echo: .7 });
      if (note) tone({ ...M, f: hz(note), d: sp * 6, a: .03, v: .13, echo: .9 });
    } else {
      /* Drums: kick on the beat, snare on two and four, hats in between. A fill closes every fourth bar. */
      if (s === 0 || s === 8 || s === 10) tone({ ...M, f: 140, to: 42, d: .16, v: .55 });
      if (s === 4 || s === 12 || (bar % 4 === 3 && s > 12)) { hiss({ ...M, f: 1800, to: 900, d: .12, v: .2, echo: .25 }); tone({ ...M, type: 'triangle', f: 220, to: 120, d: .08, v: .14 }); }
      if (s % 2 === 0) hiss({ ...M, f: 8000, d: s % 4 === 2 ? .07 : .03, v: s % 4 === 2 ? .08 : .045, type: 'highpass' });
      if (s % 2 === 0) tone({ ...M, type: 'sawtooth', f: hz(c[0] + (s === 6 || s === 14 ? 12 : 0)), d: sp * 1.6, v: .14, cut: 520 });
      if (s === 0 || s === 6) for (const n of c.slice(1)) tone({ ...M, type: 'sawtooth', f: hz(n), d: sp * (s ? 3 : 5), a: .02, v: .04, cut: 1700, echo: .4 });
      if (note) for (const dt of [-8, 8]) tone({ ...M, type: 'square', f: hz(note), d: sp * 3, a: .015, v: .032, cut: 2600, detune: dt, echo: .6 });
    }
  }
  /* Notes are queued a little ahead, so a busy frame does not make the music stumble. */
  function tick() {
    if (!AC || AC.state !== 'running' || !track) return;
    const T = TUNES[track], sp = 60 / T.bpm / 4; if (nextT < AC.currentTime) nextT = AC.currentTime + .05;
    while (nextT < AC.currentTime + .25) { if (level.music) beat(T, track, step, nextT); step++; nextT += sp; }
  }
  function start() { if (!timer) timer = setInterval(tick, 60); nextT = 0; step = 0; }
  function music(name) { if (name === track) return; track = TUNES[name] ? name : null; if (AC && track) start(); }

  document.addEventListener('visibilitychange', () => { if (!AC || !on) return; if (document.hidden) AC.suspend(); else AC.resume(); });
  document.addEventListener('pointerdown', () => { if (AC) unlock(); }, true);

  return { unlock, set, enable, play, music, get track() { return track; }, get running() { return !!AC && AC.state === 'running'; } };
})();
