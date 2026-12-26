/* Lanebreakers - the two tunes, synthesised as they play. Both were written for this game.
   audio.js runs this on the music bus unless the manifest names a music file. */
'use strict';
const Tunes = (() => {
  let AC, out, verb, noise, timer = 0, track = null, step = 0, nextT = 0;
  function setup(ac, bus) {
    AC = ac; out = bus;
    noise = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    /* A short hall: decaying noise used as the echo of a room. */
    verb = AC.createConvolver(); const n = AC.sampleRate * 1.4 | 0, ir = AC.createBuffer(2, n, AC.sampleRate); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); for (let i = 0; i < n; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); } verb.buffer = ir;
    const wet = AC.createGain(); wet.gain.value = .3; verb.connect(wet).connect(out);
  }

  /* ---------- Building blocks ---------- */
  function env(t, v, a, d) { const g = AC.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, v), t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); return g; }
  function tone(o) {
    const { type = 'sine', f, to = f, d = .1, v = .2, at = 0, a = .004, t = AC.currentTime + at, bus = out, echo = 0, cut = 0, detune = 0 } = o;
    const s = AC.createOscillator(), g = env(t, v, a, d); s.type = type; s.detune.value = detune; s.frequency.setValueAtTime(f, t); s.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + a + d);
    if (cut) { const q = AC.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = cut; s.connect(q).connect(g); } else s.connect(g);
    g.connect(bus); if (echo) { const e = AC.createGain(); e.gain.value = echo; g.connect(e).connect(verb); } s.start(t); s.stop(t + a + d + .02);
  }
  function hiss(o) {
    const { f, to = f, d = .1, v = .2, q = 1, at = 0, a = .003, type = 'bandpass', t = AC.currentTime + at, bus = out, echo = 0 } = o;
    const s = AC.createBufferSource(), c = AC.createBiquadFilter(), g = env(t, v, a, d); s.buffer = noise; c.type = type; c.Q.value = q; c.frequency.setValueAtTime(f, t); c.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + a + d);
    s.connect(c).connect(g).connect(bus); if (echo) { const e = AC.createGain(); e.gain.value = echo; g.connect(e).connect(verb); } s.start(t, Math.random() * .4); s.stop(t + a + d + .02);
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
    const bar = (i / 16 | 0) % T.chords.length, s = i % 16, c = T.chords[bar], sp = 60 / T.bpm / 4, note = T.lead[bar][s], M = { bus: out, t };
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
    while (nextT < AC.currentTime + .25) { beat(T, track, step, nextT); step++; nextT += sp; }
  }
  function play(ac, bus, name) { if (ac !== AC) setup(ac, bus); if (name === track) return; track = TUNES[name] ? name : null; step = 0; nextT = 0; if (!timer) timer = setInterval(tick, 60); }
  function stop() { track = null; }
  return { play, stop };
})();
