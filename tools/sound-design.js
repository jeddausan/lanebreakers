/* Lanebreakers - what every sound is made of. `node tools/make-sounds.js` turns this into audio files and
   audio/manifest.js. Each champion has a material of their own, so a fight can be followed by ear.
   To use a recording instead of a synthesised sound, put the file in audio/custom/ and list it in CUSTOM.

   Layers: o() a tone, n() filtered noise, pl() a plucked string, cr() crackle, tk() metal ticks, bb() bubbles.
   Times are seconds, f/to are hertz, v is loudness, t0 is when the layer starts. */
'use strict';
const o = (w, f, to, d, v, x = {}) => ({ k: 'osc', w, f, to, d, v, ...x });
const n = (type, f, to, d, v, x = {}) => ({ k: 'noise', type, f, to, d, v, ...x });
const pl = (f, d, v, x = {}) => ({ k: 'pluck', f, d, v, ...x });
const cr = (f, rate, d, v, x = {}) => ({ k: 'crackle', f, rate, d, v, ...x });
const tk = (f, count, span, v, x = {}) => ({ k: 'ticks', f, count, span, v, d: .05, ...x });
const bb = (f, count, span, v, x = {}) => ({ k: 'bubbles', f, count, span, v, d: .07, ...x });
/* Several notes of one kind, one after another. */
const seq = (notes, gap, w, d, v, x = {}) => notes.map((f, i) => o(w, f, f, d, v, { t0: i * gap + (x.t0 || 0), a: x.a || .004, fm: x.fm }));
const bell = (f, d, v, x = {}) => o('sine', f, f, d, v, { fm: [3.5, 1.6, .1], ...x });
const clang = (f, d, v, x = {}) => o('sine', f, f * .98, d, v, { fm: [1.41, 4, .4], ...x });
const thud = (f, to, d, v, x = {}) => o('sine', f, to, d, v, { a: .002, ...x });
const sound = (layers, post = {}) => ({ layers: layers.flat(), ...post });

/* ---------- Champions. Skills are in the order data.js lists them; the third is the ultimate. ---------- */
const CHAMPIONS = {
  gorrun: {   // living stone
    attack: sound([n('bp', 220, 700, .2, .8, { a: .05, q: 1.2 }), o('saw', 90, 55, .16, .3, { a: .03 })]),
    hit: sound([thud(120, 38, .22, 1), cr(900, 260, .16, .7), n('lp', 1800, 200, .1, .5)]),
    passive: sound([clang(210, .25, .35), cr(2400, 90, .2, .5), o('sine', 70, 90, .5, .5, { a: .1 })]),
    death: sound([n('lp', 900, 60, 1.3, .9, { a: .02 }), cr(700, 180, 1.1, .8), thud(90, 26, .9, 1, { t0: .35 })], { verb: .2 }),
    respawn: sound([cr(500, 140, .9, .6), o('saw', 40, 110, .9, .35, { a: .5 }), bell(196, .5, .2, { t0: .6 })], { verb: .3 }),
    skills: [
      { cast: sound([cr(1600, 420, .25, .9), thud(160, 40, .3, .9), n('hp', 1800, 900, .08, .5)]), impact: sound([thud(100, 30, .35, 1), cr(600, 200, .3, .8)], { drive: 1.6 }) },
      { cast: sound([cr(350, 160, .5, .8), n('bp', 300, 900, .4, .4, { a: .15 }), o('tri', 98, 147, .5, .4, { a: .15 }), seq([392, 494], .09, 'sine', .3, .15, { t0: .2 })], { verb: .2 }), impact: sound([thud(140, 60, .2, .7), n('lp', 700, 200, .18, .5)]) },
      { cast: sound([n('lp', 90, 900, .7, .7, { a: .45 }), o('saw', 45, 130, .7, .4, { a: .5 }), cr(400, 120, .6, .6, { t0: .1 })]), impact: sound([thud(85, 22, 1, 1), n('lp', 2600, 70, .9, .9), cr(800, 300, .7, .8, { t0: .03 }), n('hp', 3000, 1500, .1, .5)], { drive: 2, verb: .3 }) }
    ]
  },
  liora: {    // lantern glass and warm bells
    attack: sound([bell(988, .16, .5), n('bp', 1400, 3200, .12, .3, { a: .02, q: 2 })]),
    hit: sound([bell(1319, .22, .55), bell(1661, .18, .3, { t0: .02 }), n('hp', 5000, 3000, .05, .25)]),
    passive: sound([seq([784, 1175], .08, 'sine', .4, .35, { fm: [3.5, 1, .1] })], { verb: .35 }),
    death: sound([seq([784, 622, 523, 392], .16, 'sine', .6, .45, { fm: [3.5, 1.2, .1] }), n('hp', 4000, 1500, .7, .12)], { verb: .5 }),
    respawn: sound([seq([523, 659, 784, 1047], .09, 'sine', .6, .4, { fm: [3.5, 1, .1] }), o('tri', 262, 262, .9, .25, { a: .3 })], { verb: .5 }),
    skills: [
      { cast: sound([bell(740, .25, .6), n('bp', 900, 2600, .2, .35, { a: .06, q: 3 })], { verb: .2 }), projectile: sound([o('sine', 880, 1100, .45, .35, { a: .1, vib: [11, 25] }), o('sine', 1320, 1650, .4, .18, { a: .12, vib: [9, 30] })]), impact: sound([bell(587, .5, .7), bell(880, .45, .4, { t0: .015 }), n('hp', 3500, 6000, .2, .25), thud(180, 70, .15, .4)], { verb: .35 }) },
      { cast: sound([seq([523, 659, 784], .05, 'tri', .55, .35), n('bp', 500, 1800, .45, .25, { a: .2, q: 1.5 }), o('sine', 262, 330, .6, .3, { a: .15 })], { verb: .45 }) },
      { cast: sound([o('saw', 262, 262, 1.4, .14, { a: .35, lp: 1800, vib: [5, 3] }), o('saw', 330, 330, 1.4, .12, { a: .4, lp: 1800, vib: [5.5, 4] }), o('saw', 392, 392, 1.4, .12, { a: .45, lp: 2000, vib: [6, 4] }), seq([1047, 1319, 1568, 2093], .12, 'sine', .7, .25, { fm: [3.5, 1, .1], t0: .2 })], { verb: .55 }), impact: sound([bell(784, .35, .35), n('hp', 4000, 7000, .25, .15)], { verb: .4 }) }
    ]
  },
  drexa: {    // a heavy iron axe and war drum
    attack: sound([n('bp', 350, 1900, .17, .9, { a: .06, q: 1.4 }), o('saw', 130, 80, .1, .18)]),
    hit: sound([clang(320, .2, .55), thud(150, 45, .18, .9), n('bp', 2400, 900, .08, .6)], { drive: 1.5 }),
    passive: sound([thud(70, 40, .3, .9), o('saw', 82, 62, .45, .35, { a: .08, lp: 500, vib: [23, 6] })], { drive: 2.2 }),
    death: sound([clang(190, .7, .5), thud(110, 30, .6, 1, { t0: .18 }), o('saw', 180, 55, .7, .35, { lp: 700 }), cr(1400, 60, .5, .4, { t0: .2 })], { verb: .25 }),
    respawn: sound([thud(95, 55, .3, .9), thud(95, 55, .3, .9, { t0: .22 }), clang(440, .5, .35, { t0: .44 })], { verb: .3 }),
    skills: [
      { cast: sound([n('bp', 300, 2200, .2, .9, { a: .1 }), n('bp', 400, 2600, .2, .8, { t0: .14, a: .08 }), clang(262, .22, .25, { t0: .2 })]), impact: sound([clang(380, .3, .6), thud(130, 40, .22, .8)], { drive: 1.6 }) },
      { cast: sound([n('lp', 300, 1700, .34, .8, { a: .18 }), o('saw', 70, 160, .32, .35, { a: .1 }), tk(2200, 4, .25, .2)]), impact: sound([thud(130, 34, .32, 1), clang(150, .25, .4), n('lp', 2000, 150, .2, .7)], { drive: 1.8 }) },
      { cast: sound([thud(80, 38, .6, 1), o('saw', 73, 147, .9, .45, { a: .3, lp: 900, vib: [19, 7] }), o('saw', 110, 220, .9, .3, { a: .35, lp: 1100, vib: [21, 9] }), n('bp', 200, 1500, .8, .35, { a: .4 }), thud(80, 38, .5, .9, { t0: .42 })], { drive: 2.4, verb: .25 }) }
    ]
  },
  tavrik: {   // tide, rope and harpoon chain
    attack: sound([n('bp', 600, 2400, .14, .65, { a: .03, q: 2 }), o('tri', 165, 120, .09, .35, { vib: [40, 18] })]),
    hit: sound([thud(170, 60, .14, .8), n('lp', 2600, 300, .14, .7), bb(500, 5, .12, .35)]),
    passive: sound([bb(700, 6, .2, .5), n('bp', 3200, 1800, .12, .35, { q: 3 })]),
    death: sound([n('lp', 2200, 150, 1, .8, { a: .08 }), bb(300, 14, .8, .45), tk(1700, 8, .6, .25), thud(90, 30, .5, .8, { t0: .2 })], { verb: .3 }),
    respawn: sound([n('lp', 200, 2400, .8, .7, { a: .5 }), bb(600, 9, .6, .35, { t0: .2 }), bell(330, .5, .25, { t0: .5 })], { verb: .35 }),
    skills: [
      { cast: sound([pl(110, .25, .7), n('bp', 800, 3000, .15, .5, { a: .02 }), tk(2600, 6, .14, .3)]), projectile: sound([tk(2300, 16, .42, .45), n('bp', 1500, 900, .4, .2, { q: 4, a: .05 })]), impact: sound([thud(190, 55, .18, 1), clang(500, .14, .45), tk(1800, 7, .22, .35, { t0: .08 })]) },
      { cast: sound([n('lp', 500, 3400, .4, .9, { a: .2 }), n('bp', 900, 300, .35, .5, { t0: .15, q: 1.2 }), bb(450, 7, .3, .35, { t0: .1 })]), impact: sound([n('lp', 3000, 400, .2, .8), bb(380, 6, .15, .4), thud(130, 50, .15, .5)]) },
      { cast: sound([n('bp', 300, 2400, .32, .7, { a: .2 }), tk(2000, 9, .3, .35), o('saw', 98, 196, .3, .3, { a: .15, lp: 900 })]), impact: sound([thud(95, 28, .6, 1), n('lp', 4000, 200, .5, .9), bb(300, 12, .4, .5), clang(280, .3, .35)], { drive: 1.5, verb: .25 }) }
    ]
  },
  sable: {    // thin steel and a swallowed moon
    attack: sound([n('hp', 6500, 2200, .09, .7, { a: .015 }), o('sine', 3200, 2100, .07, .12)]),
    hit: sound([n('bp', 4200, 1600, .07, .9, { q: 2.5 }), clang(1400, .09, .3), thud(160, 70, .08, .5)]),
    passive: sound([o('sine', 1560, 2340, .2, .3, { a: .02 }), n('hp', 7000, 9000, .15, .25, { a: .08 })], { verb: .3 }),
    death: sound([o('tri', 520, 90, .9, .45, { vib: [7, 14] }), n('hp', 2000, 500, .8, .3), clang(880, .3, .2, { t0: .5 })], { verb: .5 }),
    respawn: sound([n('hp', 900, 7000, .7, .4, { a: .55 }), o('tri', 130, 520, .7, .3, { a: .5 }), clang(1760, .25, .2, { t0: .68 })], { verb: .4 }),
    skills: [
      { cast: sound([n('bp', 1200, 7000, .18, .9, { a: .05, q: 1.6 }), o('saw', 330, 110, .16, .2, { lp: 1400 })]), impact: sound([n('bp', 5200, 1500, .1, .9, { q: 3 }), clang(1100, .14, .4)]) },
      { cast: sound([[0, 1, 2, 3, 4].map(i => n('hp', 5200 + i * 300, 2600, .05, .65, { t0: i * .022 }))]), projectile: sound([n('bp', 5200, 3000, .22, .3, { q: 6, a: .04 })]), impact: sound([clang(1900, .07, .45), n('hp', 4000, 2500, .04, .4)]) },
      { cast: sound([n('lp', 120, 3200, .42, .8, { a: .38 }), o('saw', 55, 220, .42, .4, { a: .36, lp: 1200 }), o('sine', 1200, 200, .3, .25, { t0: .3 })], { verb: .35 }), impact: sound([n('bp', 6000, 800, .16, 1, { q: 2 }), clang(760, .35, .55), thud(110, 30, .4, .9, { t0: .02 })], { drive: 1.4, verb: .3 }) }
    ]
  },
  kiri: {     // the high wind
    attack: sound([n('bp', 900, 3200, .13, .8, { a: .04, q: 4 }), o('sine', 1400, 1900, .08, .1, { a: .03 })]),
    hit: sound([n('bp', 3400, 1300, .08, .8, { q: 3 }), thud(220, 90, .08, .5), o('sine', 2100, 1700, .06, .2)]),
    passive: sound([n('bp', 700, 2400, .4, .5, { a: .2, q: 5 }), o('sine', 1175, 1760, .3, .18, { a: .12, vib: [8, 20] })]),
    death: sound([n('bp', 2000, 250, 1.1, .7, { q: 3 }), o('sine', 990, 260, 1, .3, { vib: [6, 30] })], { verb: .45 }),
    respawn: sound([n('bp', 300, 3000, .8, .7, { a: .55, q: 3 }), seq([1175, 1568], .09, 'sine', .3, .2, { t0: .55 })], { verb: .4 }),
    skills: [
      { cast: sound([n('bp', 600, 3400, .3, .9, { a: .08, q: 5 })]), projectile: sound([n('bp', 1700, 2300, .5, .45, { q: 9, a: .18 }), o('sine', 1750, 2350, .5, .12, { a: .2, vib: [13, 40] })]), impact: sound([n('bp', 4200, 1800, .1, .9, { q: 3 }), o('sine', 1800, 900, .1, .25)]) },
      { cast: sound([n('bp', 2600, 500, .5, .7, { a: .03, q: 2 }), o('sine', 1320, 660, .45, .2, { vib: [10, 25] })], { verb: .4 }) },
      { cast: sound([[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => n('bp', 1600 + (i % 3) * 900, 5200, .1, .7, { t0: i * .15, a: .03, q: 4 })), n('bp', 400, 900, 1.5, .35, { a: .4, q: 2 })], { verb: .25 }), impact: sound([n('bp', 5200, 2000, .07, .9, { q: 3 }), clang(1500, .08, .25)]) }
    ]
  },
  ignara: {   // furnace fire
    attack: sound([n('lp', 250, 1700, .18, .8, { a: .05 }), cr(2600, 130, .16, .45)]),
    hit: sound([n('lp', 3000, 250, .16, .8), cr(3800, 220, .2, .6), thud(140, 60, .1, .5)]),
    passive: sound([cr(3200, 180, .45, .7), n('bp', 1400, 900, .4, .2, { a: .1 })]),
    death: sound([n('lp', 2400, 80, 1.2, .9, { a: .03 }), cr(2400, 120, 1.2, .7), o('saw', 160, 40, .9, .3, { lp: 600 })], { verb: .25 }),
    respawn: sound([n('lp', 120, 3000, .75, .9, { a: .55 }), cr(3000, 160, .8, .5, { t0: .3 }), thud(90, 45, .35, .6, { t0: .55 })], { verb: .2 }),
    skills: [
      { cast: sound([n('lp', 400, 2600, .25, .8, { a: .1 }), cr(2800, 150, .25, .5)]), projectile: sound([n('bp', 700, 1100, .5, .5, { a: .1, q: 1.2 }), cr(3200, 200, .5, .55)]), impact: sound([thud(110, 30, .45, 1), n('lp', 3400, 120, .5, .9), cr(2600, 260, .5, .6, { t0: .05 })], { drive: 1.6, verb: .2 }) },
      { cast: sound([n('bp', 300, 4200, .7, .7, { a: .65, q: 2 }), o('saw', 98, 392, .7, .25, { a: .6, lp: 1500 })]), impact: sound([thud(90, 26, .55, 1), n('lp', 5200, 150, .5, 1), cr(3200, 300, .45, .7)], { drive: 2, verb: .25 }) },
      { cast: sound([o('saw', 52, 208, 1.1, .45, { a: .7, lp: 1000, vib: [27, 6] }), n('lp', 150, 2800, 1.1, .8, { a: .8 }), cr(2200, 140, 1.1, .5)], { drive: 1.6, verb: .35 }), impact: sound([thud(75, 20, .9, 1), n('lp', 2600, 70, .85, 1), cr(1800, 280, .7, .7, { t0: .05 }), n('hp', 2500, 1200, .12, .5)], { drive: 2.2, verb: .35 }) }
    ]
  },
  nivara: {   // ice
    attack: sound([o('sine', 2400, 3100, .1, .35, { fm: [2.76, 1.4, .2] }), n('hp', 5500, 8000, .11, .35, { a: .03 })]),
    hit: sound([tk(3600, 7, .08, .6), n('hp', 4500, 2500, .09, .6), thud(200, 90, .07, .3)]),
    passive: sound([o('sine', 1976, 1976, .5, .3, { fm: [2.76, 1, .1] }), tk(4400, 5, .2, .3)], { verb: .4 }),
    death: sound([tk(3000, 26, .7, .55), n('hp', 6000, 1500, .9, .35), o('sine', 1200, 150, .9, .3, { fm: [2.76, 1.5, .3] })], { verb: .45 }),
    respawn: sound([n('hp', 1500, 7500, .8, .35, { a: .55 }), seq([1047, 1397, 1760, 2349], .09, 'sine', .45, .25, { fm: [2.76, .8, .1], t0: .1 })], { verb: .45 }),
    skills: [
      { cast: sound([n('hp', 2500, 7000, .18, .6, { a: .06 }), o('sine', 1400, 2800, .16, .35, { fm: [1.5, 2, .3] })]), projectile: sound([o('sine', 3100, 2700, .45, .2, { fm: [2.76, .7, .2], vib: [15, 40] }), n('hp', 6000, 7500, .45, .25, { a: .12 })]), impact: sound([tk(3300, 10, .1, .8), n('hp', 3800, 2000, .12, .7), thud(180, 70, .1, .5)], { verb: .2 }) },
      { cast: sound([o('sine', 600, 2400, .16, .4, { fm: [2.76, 1.5, .2] }), n('bp', 3000, 8000, .2, .5, { a: .05 }), cr(5200, 240, .3, .5, { t0: .08 })], { verb: .3 }), impact: sound([cr(4200, 300, .25, .7), tk(3000, 8, .12, .5), thud(150, 55, .14, .5)]) },
      { cast: sound([n('bp', 500, 1600, 1.6, .8, { a: .6, q: 2.5 }), n('hp', 4000, 6000, 1.5, .35, { a: .7 }), seq([2349, 1760, 2093, 1568], .3, 'sine', .5, .18, { fm: [2.76, .8, .1], t0: .2 })], { verb: .45 }), impact: sound([tk(3800, 6, .1, .5), n('bp', 2600, 1400, .16, .4, { q: 2 })]) }
    ]
  },
  rafe: {     // gunpowder, steel and spurs
    attack: sound([n('hp', 2200, 900, .05, 1), n('lp', 3200, 200, .16, .9), thud(150, 45, .12, .9), clang(2400, .05, .12, { t0: .05 })], { drive: 2.2, verb: .14 }),
    hit: sound([n('bp', 1500, 500, .07, .9, { q: 1.5 }), thud(130, 55, .09, .7)]),
    passive: sound([tk(3200, 6, .2, .5), bell(1568, .3, .4, { t0: .22 }), clang(520, .1, .4, { t0: .2 })]),
    death: sound([n('lp', 2600, 150, .3, .8), clang(300, .35, .35, { t0: .12 }), thud(100, 35, .4, .9, { t0: .22 }), tk(2900, 5, .4, .25, { t0: .4 })], { verb: .3 }),
    respawn: sound([tk(3100, 5, .18, .45), clang(700, .12, .45, { t0: .3 }), clang(900, .14, .45, { t0: .45 }), bell(1047, .4, .25, { t0: .5 })], { verb: .2 }),
    skills: [
      { cast: sound([n('hp', 1800, 600, .06, 1), n('lp', 2600, 90, .34, 1), thud(120, 30, .3, 1), o('saw', 300, 60, .2, .25, { lp: 1200 })], { drive: 2.6, verb: .25 }), projectile: sound([o('sine', 2100, 800, .24, .3, { a: .03 }), n('bp', 3400, 1500, .24, .3, { q: 5, a: .03 })]), impact: sound([thud(150, 50, .15, .9), clang(900, .14, .35), n('lp', 2400, 400, .1, .6)]) },
      { cast: sound([n('lp', 900, 2200, .18, .6, { a: .05 }), tk(3800, 4, .24, .4, { t0: .05 }), thud(110, 60, .08, .5, { t0: .2 })]) },
      { cast: sound([clang(600, .1, .6), tk(2800, 8, .22, .5), clang(820, .12, .6, { t0: .26 }), o('tri', 220, 440, .35, .25, { a: .2 })]), impact: sound([n('bp', 2000, 600, .06, .9), thud(160, 60, .07, .6)]) }
    ]
  },
  wrenna: {   // bowstring, wood and thorns
    attack: sound([pl(196, .18, 1), n('bp', 1500, 3600, .12, .35, { a: .02, q: 3, t0: .015 })]),
    hit: sound([thud(260, 90, .07, .9), n('bp', 1200, 700, .05, .7, { q: 4 }), pl(98, .08, .3)]),
    passive: sound([pl(587, .2, .45), pl(880, .2, .35, { t0: .06 }), bell(1760, .15, .15, { t0: .1 })]),
    death: sound([pl(147, .5, .6), n('bp', 900, 300, .6, .6, { q: 2 }), cr(1800, 90, .5, .5, { t0: .15 }), thud(100, 40, .35, .7, { t0: .3 })], { verb: .3 }),
    respawn: sound([cr(3000, 140, .6, .35), pl(262, .4, .5, { t0: .2 }), pl(392, .4, .45, { t0: .32 }), pl(523, .5, .4, { t0: .44 })], { verb: .35 }),
    skills: [
      { cast: sound([pl(196, .2, .8), pl(247, .2, .7, { t0: .06 }), pl(294, .24, .7, { t0: .12 })], { verb: .2 }) },
      { cast: sound([cr(1400, 200, .4, .8), o('saw', 80, 140, .35, .2, { a: .1, lp: 700, vib: [31, 9] }), n('bp', 2200, 900, .3, .4, { q: 1.5 })]), impact: sound([cr(2600, 180, .14, .7), n('bp', 1600, 800, .08, .5)]) },
      { cast: sound([o('saw', 70, 150, .45, .3, { a: .35, lp: 800, vib: [34, 7] }), pl(65, .7, 1, { t0: .4 }), n('bp', 700, 4200, .5, .7, { t0: .42, a: .08, q: 2 }), o('saw', 294, 294, .8, .15, { t0: .45, a: .06, lp: 1600 })], { verb: .4 }), impact: sound([thud(90, 26, .7, 1), n('lp', 3400, 120, .55, .9), cr(2400, 240, .5, .6, { t0: .04 }), pl(73, .4, .5)], { drive: 1.6, verb: .35 }) }
    ]
  },
  tallow: {   // chalk, brass compass and flare powder
    attack: sound([clang(1250, .07, .45), n('bp', 2600, 1700, .09, .6, { q: 3 }), pl(330, .09, .35)]),
    hit: sound([n('bp', 1900, 900, .07, .8, { q: 2 }), thud(190, 80, .09, .6), clang(2000, .05, .2)]),
    passive: sound([n('bp', 2600, 2100, .09, .5, { q: 6 }), n('bp', 3100, 2500, .09, .45, { q: 6, t0: .13 })]),
    death: sound([n('bp', 2400, 600, .8, .5, { q: 3 }), clang(420, .6, .35, { t0: .1 }), thud(100, 35, .5, .8, { t0: .25 }), cr(2000, 80, .6, .35)], { verb: .35 }),
    respawn: sound([n('bp', 1500, 3400, .5, .5, { a: .1, q: 5 }), seq([698, 1047, 1397], .12, 'tri', .35, .3, { t0: .25 })], { verb: .35 }),
    skills: [
      { cast: sound([n('bp', 2800, 2200, .22, .9, { q: 4, am: 70 }), pl(440, .3, .5, { t0: .18 })]), impact: sound([pl(880, .18, .8), n('hp', 3000, 1800, .06, .6), thud(170, 70, .08, .4)]) },
      { cast: sound([n('bp', 1200, 5200, .5, .8, { a: .1, q: 2 }), cr(4200, 260, .55, .5), thud(200, 80, .1, .7, { t0: .5 })], { verb: .25 }), impact: sound([cr(3600, 220, .22, .7), n('lp', 1600, 500, .2, .3)]) },
      { cast: sound([thud(110, 34, .5, 1), n('lp', 2200, 200, .2, .8), seq([523, 622, 784, 932, 1047, 1245], .07, 'tri', .4, .3, { t0: .1 }), o('saw', 131, 131, 1, .14, { t0: .1, a: .3, lp: 900 })], { verb: .4 }), impact: sound([clang(1050, .14, .45), n('bp', 3000, 1500, .08, .5, { q: 3 })]) }
    ]
  }
};

/* ---------- Battle spells everyone can carry ---------- */
const SPELL_SOUNDS = {
  blink: { cast: sound([o('sine', 400, 2600, .16, .5, { a: .02 }), n('hp', 2000, 8000, .18, .4, { a: .08 }), o('sine', 2600, 700, .12, .3, { t0: .14 })], { verb: .3 }) },
  smite: { cast: sound([n('hp', 3000, 1200, .08, 1), n('lp', 4200, 200, .35, .8), o('saw', 880, 110, .25, .4)], { drive: 1.8, verb: .25 }), impact: sound([thud(120, 40, .25, .8), n('lp', 2000, 300, .15, .6)]) },
  mend: { cast: sound([seq([523, 659, 784, 1047, 1319], .06, 'sine', .45, .35), n('hp', 2000, 7000, .5, .1, { a: .15 })], { verb: .45 }) },
  finish: { cast: sound([o('saw', 660, 82, .35, .4, { lp: 2400 }), thud(100, 28, .5, 1, { t0: .12 }), clang(330, .4, .4, { t0: .12 })], { drive: 1.6, verb: .25 }), impact: sound([clang(240, .2, .4), thud(130, 45, .18, .8)]) },
  sprint: { cast: sound([n('bp', 500, 3600, .45, .7, { a: .18, q: 2 }), o('tri', 330, 990, .3, .2, { a: .1 })]) },
  cleanse: { cast: sound([n('hp', 6000, 1500, .3, .5), seq([1319, 988, 1760], .05, 'sine', .3, .3)], { verb: .3 }) },
  ward: { cast: sound([clang(330, .5, .4), o('tri', 165, 247, .5, .35, { a: .08 }), n('bp', 900, 1800, .35, .3, { a: .12 })], { verb: .3 }) }
};

/* ---------- Everything that is not a champion ---------- */
const COMMON = {
  minionHit: sound([thud(240, 100, .06, .6), n('bp', 1600, 900, .05, .5, { q: 2 })]),
  minionDie: sound([thud(150, 50, .18, .7), n('lp', 1400, 200, .2, .5)]),
  monsterHit: sound([thud(110, 45, .12, .9), n('lp', 900, 200, .1, .6)]),
  monsterDie: sound([o('saw', 140, 45, .8, .6, { lp: 600, vib: [14, 12] }), n('lp', 700, 80, .7, .5), thud(70, 30, .4, .8, { t0: .4 })], { verb: .3, drive: 1.4 }),
  turretShot: sound([o('square', 180, 720, .14, .4, { lp: 2200, a: .08 }), n('lp', 2800, 300, .18, .7, { t0: .06 }), thud(160, 60, .14, .6, { t0: .06 })]),
  turretHit: sound([n('lp', 2400, 300, .2, .8), thud(140, 50, .18, .8), clang(600, .12, .25)]),
  towerFall: sound([thud(70, 22, 1.2, 1), n('lp', 1800, 50, 1.6, .9), cr(900, 220, 1.4, .8, { t0: .1 }), thud(60, 24, .8, .9, { t0: .55 })], { drive: 1.6, verb: .35 }),
  coreFall: sound([o('saw', 55, 440, .9, .35, { a: .8, lp: 2000 }), thud(60, 18, 2, 1, { t0: .9 }), n('lp', 4000, 40, 2.2, 1, { t0: .9 }), cr(1200, 260, 1.8, .7, { t0: 1 }), bell(220, 1.6, .3, { t0: .9 })], { drive: 1.6, verb: .45 }),
  explosion: sound([thud(120, 30, .5, 1), n('lp', 900, 60, .55, .8), n('hp', 2400, 900, .07, .35)], { verb: .25 }),
  slam: sound([thud(95, 28, .45, 1), cr(700, 200, .3, .6), n('lp', 1200, 100, .35, .7)]),
  hit: sound([n('lp', 1400, 220, .08, .7), thud(200, 60, .11, .7)]),
  swing: sound([n('bp', 500, 2600, .14, .8, { a: .03, q: 1.6 })]),
  shot: sound([n('lp', 3400, 500, .09, .8), thud(150, 55, .09, .6)]),
  heal: sound([seq([660, 880, 1109, 1319], .055, 'sine', .3, .3)], { verb: .35 }),
  recall: sound([o('sine', 220, 660, 1.1, .4, { a: .4 }), o('sine', 330, 990, 1.1, .25, { a: .5 }), n('bp', 600, 2400, 1.1, .15, { a: .6, q: 3 })], { verb: .5 })
};
const UI = {
  tap: sound([o('tri', 700, 520, .05, .5), o('sine', 1400, 1400, .025, .2)]),
  open: sound([n('bp', 900, 3000, .1, .35, { q: 2 }), o('tri', 440, 660, .09, .35)]),
  gold: sound([o('square', 1568, 1568, .05, .2, { lp: 5000 }), o('square', 2093, 2093, .14, .2, { lp: 5000, t0: .045 })], { verb: .2 }),
  buy: sound([seq([988, 1319, 1760], .045, 'tri', .16, .4), n('hp', 6000, 6000, .08, .2)]),
  lvl: sound([seq([523, 659, 784, 1047], .07, 'tri', .3, .4)], { verb: .3 }),
  horn: sound([[196, 247, 294].map((f, i) => [o('saw', f * .996, f * .996, .55, .2, { t0: i * .11, a: .03, lp: 1500 }), o('saw', f * 1.004, f * 1.004, .55, .2, { t0: i * .11, a: .03, lp: 1500 })]).flat()], { verb: .4 }),
  bad: sound([seq([392, 311, 233], .13, 'tri', .35, .5)], { verb: .25 }),
  takedown: sound([seq([587, 880, 1175], .08, 'tri', .35, .45), thud(110, 45, .3, .6)], { verb: .35 }),
  defeated: sound([o('saw', 260, 45, .7, .35, { lp: 900 }), n('lp', 700, 70, .6, .6)], { verb: .35 }),
  count: sound([thud(90, 45, .35, 1), n('lp', 300, 60, .3, .6)], { verb: .4 }),
  launch: sound([n('lp', 200, 5000, .5, .5, { a: .3 }), thud(80, 40, .7, .9, { t0: .3 }), seq([294, 440, 587, 880], .07, 'tri', .35, .3)], { verb: .4 }),
  win: sound([[[392, 494, 587], [440, 554, 659], [523, 659, 784]].map((c, i) => c.map(f => o('saw', f, f, i === 2 ? 1.6 : .3, .16, { t0: i * .26, a: .02, lp: 2400 }))).flat()], { verb: .45 }),
  lose: sound([[[294, 349, 440], [262, 311, 392], [220, 262, 330]].map((c, i) => c.map(f => o('tri', f, f, i === 2 ? 1.8 : .4, .25, { t0: i * .36, a: .04 }))).flat()], { verb: .45 })
};

/* Recordings that replace synthesised sounds: event key to files under audio/, for example
   'rafe.attack': ['custom/rafe-1.mp3', 'custom/rafe-2.mp3']. */
const CUSTOM = {};
/* Music files, if there are any: { lobby: 'custom/lobby.mp3', battle: 'custom/battle.mp3' }. Without them the game's own tunes play. */
const MUSIC = { lobby: 'custom/lobby-good-day-to-die.mp3', battle: 'custom/battle-six-coffin-nails.mp3' };

/* How each kind of sound behaves. max: copies at once. gap: seconds between two. priority decides who is cut first. */
const KINDS = {
  attack: { bus: 'sfx', vol: .5, max: 2, gap: .06, pitch: .06, volVar: .12, priority: 2, group: 'attack', takes: 3 },
  hit: { bus: 'sfx', vol: .5, max: 3, gap: .05, pitch: .08, volVar: .15, priority: 2, group: 'impact', takes: 3 },
  cast: { bus: 'sfx', vol: .75, max: 2, gap: .08, pitch: .04, volVar: .08, priority: 3, group: 'skill', takes: 2 },
  projectile: { bus: 'sfx', vol: .4, max: 2, gap: .1, pitch: .08, volVar: .15, priority: 1.5, group: 'projectile', takes: 2 },
  impact: { bus: 'sfx', vol: .7, max: 3, gap: .09, pitch: .06, volVar: .12, priority: 2.5, group: 'impact', takes: 3 },
  ultimate: { bus: 'sfx', vol: 1, max: 1, gap: .2, pitch: .02, volVar: .05, priority: 5, group: 'ultimate', takes: 2 },
  passive: { bus: 'sfx', vol: .4, max: 1, gap: 1.5, perSource: true, pitch: .04, volVar: .1, priority: 1, group: 'passive', takes: 2 },
  death: { bus: 'sfx', vol: .85, max: 2, gap: .15, pitch: .03, volVar: .06, priority: 4, group: 'death', takes: 2 },
  respawn: { bus: 'sfx', vol: .65, max: 1, gap: .3, pitch: .02, volVar: .05, priority: 3, group: 'death', takes: 1 },
  creature: { bus: 'sfx', vol: .3, max: 2, gap: .09, pitch: .12, volVar: .2, priority: 0, group: 'creature', takes: 3 },
  structure: { bus: 'sfx', vol: .9, max: 1, gap: .3, pitch: .02, volVar: .04, priority: 4.5, group: 'structure', takes: 1 },
  effect: { bus: 'sfx', vol: .7, max: 3, gap: .08, pitch: .07, volVar: .12, priority: 2, group: 'impact', takes: 3 },
  voice: { bus: 'voice', vol: 1, max: 1, gap: 2.5, pitch: 0, volVar: 0, priority: 5, group: 'voice', spatial: false, takes: 1, preload: true },
  ui: { bus: 'ui', vol: .7, max: 2, gap: .045, pitch: 0, volVar: 0, priority: 6, group: 'ui', spatial: false, takes: 1, preload: true }
};
/* Most sounds allowed at once from one group, so a team fight stays readable. */
const GROUPS = { attack: 6, impact: 7, skill: 6, projectile: 4, ultimate: 3, passive: 2, death: 3, creature: 4, structure: 2, voice: 1, ui: 4 };

/* ---------- The announcer: key to [what is said, how important]. `node tools/make-voice.js` speaks them.
   Spelling here is for the ear ("Tide worm"), not the screen. ---------- */
const VOICE = {
  welcome: ['Welcome to Lane Breakers!', 10], minions: ['Minions have spawned.', 2],
  firstBlood: ['First blood!', 8], doubleKill: ['Double kill!', 6], tripleKill: ['Triple kill!', 7], maniac: ['Maniac!', 8], savage: ['Savage!', 9],
  shutdown: ['Shut down!', 5], onARoll: ['On a roll!', 4], rampage: ['Rampage!', 4], untouchable: ['Untouchable!', 4], unreal: ['Unreal!', 4],
  youSlew: ['You have slain an enemy.', 3], youDied: ['You have been slain.', 3], allyDied: ['An ally has been slain.', 2], enemyDied: ['An enemy has been slain.', 2],
  ace: ['Ace! The enemy team is down.', 7], wiped: ['Your team has been wiped out.', 7],
  ourTurretDown: ['Our turret was destroyed.', 6], enemyTurretDown: ['Enemy turret was destroyed.', 5], turretAttacked: ['Our turret is under attack.', 3], baseAttacked: ['Your base is under attack!', 8],
  wyrmUp: ['The Tide worm has surfaced.', 5], colossusUp: ['The Colossus has awoken.', 5], wyrmOurs: ['Your team has slain the Tide worm.', 5], wyrmTheirs: ['The enemy has slain the Tide worm.', 5],
  colossusOurs: ['The Colossus marches for you.', 5], colossusTheirs: ['The Colossus marches for the enemy.', 5],
  victory: ['Victory!', 10], defeat: ['Defeat.', 10]
};

module.exports = { CHAMPIONS, SPELL_SOUNDS, COMMON, UI, VOICE, CUSTOM, MUSIC, KINDS, GROUPS };
