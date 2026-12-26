/* Lanebreakers - a signature effect for every ability and battle spell, plus weapon swings and muzzle flashes.
   Drawing only: the view hands in its effect tools. */
'use strict';
const VFX = (() => {
  const TAU = Math.PI * 2, rnd = Math.random;
  /* [colour, second colour, move] in skill order, ultimate last. */
  const HERO = {
    tallow: [['#fff1c0', '#f0b040', 'muzzle'], ['#ffa63a', '#ffe0a0', 'skyfall'], ['#f0b040', '#fff0c0', 'dawn']],
    gorrun: [['#69c9f2', '#8a8f98', 'stomp'], ['#8fd8ff', '#e8f8ff', 'guard'], ['#69c9f2', '#a8a8b0', 'leap']],
    liora: [['#ffd45c', '#fff6c8', 'flare'], ['#ffe08a', '#ffffff', 'heal'], ['#fff0a0', '#ffc83a', 'dawn']],
    drexa: [['#ff5a2a', '#ffd9a0', 'cleave'], ['#ff8a3a', '#cbb089', 'rush'], ['#ff2a1a', '#ff9a3a', 'fury']],
    tavrik: [['#8fe8f0', '#e8ffff', 'throw'], ['#3fd0d8', '#ffffff', 'tide'], ['#7fe6ff', '#ff6a4a', 'mark']],
    sable: [['#a98cff', '#e8dcff', 'streak'], ['#c9b6ff', '#6a4bb5', 'fan'], ['#8a5cff', '#1a0f38', 'eclipse']],
    kiri: [['#a8f5cf', '#ffffff', 'gale'], ['#3fe0a0', '#d8fff0', 'vanish'], ['#8ff5c8', '#ffffff', 'tempest']],
    ignara: [['#ff7a1f', '#ffd23a', 'embers'], ['#ff4a12', '#ffc23a', 'kindle'], ['#ff2a0a', '#ffb01f', 'inferno']],
    nivara: [['#8fdcff', '#ffffff', 'shards'], ['#bfe9ff', '#4aa3e0', 'frost'], ['#dff5ff', '#7fc8f5', 'whiteout']],
    rafe: [['#ffcf4a', '#ff8a2a', 'muzzle'], ['#e8b070', '#ffffff', 'dust'], ['#ff9a2a', '#fff0b0', 'barrage']],
    wrenna: [['#d6ff5a', '#ffffff', 'quiver'], ['#8ac23a', '#e6ffa8', 'briar'], ['#eaff9a', '#6f9a2c', 'skyfall']]
  };
  const SPELL = { blink: ['#8fc4ff', '#ffffff', 'vanish'], smite: ['#ffd23a', '#fff6c8', 'strike'], mend: ['#6dff8a', '#d8ffd8', 'heal'], finish: ['#ff3a3a', '#ffb0a0', 'strike'], sprint: ['#5fd8f0', '#ffffff', 'gale'], cleanse: ['#c8a8ff', '#ffffff', 'flare'], ward: ['#ffd86a', '#fff6c8', 'guard'] };

  function play(K, move, c, d, x, y, a, ult) {
    const { decal, puff, column, light, spark, streak } = K, n = parseInt(c.slice(1), 16), m = parseInt(d.slice(1), 16), fx = Math.cos(a), fy = Math.sin(a), big = ult ? 1.5 : 1;
    const around = (count, r, f) => { for (let i = 0; i < count; i++) { const q = i / count * TAU; f(x + Math.cos(q) * r, y + Math.sin(q) * r, q, i); } };
    decal('rune', n, x, y, 4.2 * big, 4.2 * big, a, ult ? .9 : .5, { spin: ult ? 2.6 : 1.6, from: .45, hold: 1, op: .95 });
    light(x, y, n, ult ? 5 : 2.6, ult ? .7 : .35);
    if (ult) { column(x, y, n, .7, 1.7); decal('ring', m, x, y, 13, 13, 0, .65, { from: .15 }); }
    switch (move) {
      case 'stomp': decal('burst', m, x + fx * 2, y + fy * 2, 4, 4, a, .45); around(12, 1.2, (X, Y) => puff(X, Y, .2, 0x9a8468, 2, 3, .6, .9, -9, 5)); break;
      case 'guard': around(10, 1.5, (X, Y) => puff(X, Y, .3, n, 2, .2, .8, .6, 2, 2.6)); decal('ring', m, x, y, 4, 4, 0, .5, { z: 1.8 }); break;
      case 'leap': puff(x, y, .3, m, 24, 6, .6, 1, -9, 4); decal('burst', n, x, y, 6, 6, 0, .5); break;
      case 'flare': spark(x + fx, y + fy, 2.2, m, 3.4, .25); puff(x, y, 1.8, n, 14, 3, .5, .6, -2, 2); break;
      case 'heal': around(14, 1.7, (X, Y, q, i) => puff(X, Y, .2 + i * .1, i % 2 ? n : m, 2, .15, 1.1, .55, 2.5, 1.5)); column(x, y, n, .6, 1.1); break;
      case 'dawn': around(16, 3, (X, Y) => { streak(x, y, X, Y, n, .18, .5, 1.2); puff(X, Y, .4, m, 2, 1, .8, .7, 2, 2); }); break;
      case 'cleave': decal('swoosh', n, x + fx * 1.6, y + fy * 1.6, 7, 7, a, .32, { z: 1.4, from: .7, spin: -5 }); puff(x + fx * 2.5, y + fy * 2.5, 1, m, 14, 6, .4, .5, -6, 3); break;
      case 'rush': streak(x, y, x + fx * 6, y + fy * 6, n, 1.3, .35, 1); around(8, .8, (X, Y) => puff(X, Y, .2, m, 2, 3, .5, .9, -5, 2)); break;
      case 'fury': around(12, 1.3, (X, Y) => puff(X, Y, .2, n, 4, .3, .9, 1, 4, 4)); decal('burst', m, x, y, 7, 7, 0, .6); break;
      case 'throw': streak(x, y, x + fx * 5, y + fy * 5, m, .25, .3, 1.5); puff(x + fx, y + fy, 1.5, n, 10, 4, .35, .5, -3, 1); break;
      case 'tide': decal('swoosh', n, x + fx * 2, y + fy * 2, 8, 8, a, .45, { z: .5, from: .5, spin: -4 }); for (let i = 0; i < 26; i++) { const q = a + (rnd() - .5) * 1.8, r = 1 + rnd() * 4; puff(x + Math.cos(q) * r, y + Math.sin(q) * r, .2, rnd() < .5 ? n : m, 1, 1.4, .6, .8, -8, 4); } break;
      case 'mark': decal('sel', m, x + fx * 3, y + fy * 3, 3, 3, 0, .6, { from: 1.8 }); spark(x, y, 2.6, n, 3, .3); break;
      case 'streak': streak(x, y, x + fx * 7, y + fy * 7, n, .9, .35, 1.3); streak(x, y, x + fx * 7, y + fy * 7, m, .25, .45, 1.3); puff(x, y, 1, n, 12, 3, .5, .8, 0, 1); break;
      case 'fan': for (let i = -3; i <= 3; i++) { const q = a + i * .2; streak(x, y, x + Math.cos(q) * 5, y + Math.sin(q) * 5, i % 2 ? n : m, .18, .3, 1.3); } break;
      case 'eclipse': decal('disc', m, x, y, 8, 8, 0, .7, { dark: 1, from: .4, op: .8 }); puff(x, y, 1.6, n, 30, 5, .7, .8, 0, 1); break;
      case 'gale': for (let i = 0; i < 24; i++) { const q = rnd() * TAU, r = .4 + rnd() * 1.6; puff(x + Math.cos(q) * r, y + Math.sin(q) * r, .2 + i * .09, i % 3 ? n : m, 1, 2.4, .55, .45, 1, 1); } decal('spin', n, x, y, 4, 4, 0, .4, { spin: -18, z: .9 }); break;
      case 'vanish': puff(x, y, 1.2, n, 26, 3.5, .7, 1.2, 1, 1.5); spark(x, y, 1.8, m, 4, .2); break;
      case 'tempest': for (let i = 0; i < 6; i++) decal('swoosh', i % 2 ? n : m, x, y, 8, 8, i * 1.05, .5, { z: .5 + i * .35, spin: -11, from: .5 }); break;
      case 'embers': puff(x + fx, y + fy, 1.8, n, 18, 3, .7, .7, 2, 2); spark(x + fx, y + fy, 2.2, m, 2.8, .25); break;
      case 'kindle': around(10, 1.4, (X, Y) => puff(X, Y, .2, n, 3, .3, .8, .8, 3, 3)); puff(x, y, .5, m, 12, 2, .8, .6, 2, 3); break;
      case 'inferno': around(18, 2.6, (X, Y, q) => { puff(X, Y, .2, q % 1 < .5 ? n : m, 5, .6, 1.1, 1.2, 4, 4); }); decal('burst', m, x, y, 9, 9, 0, .7); break;
      case 'shards': for (let i = -2; i <= 2; i++) streak(x, y, x + Math.cos(a + i * .18) * 3.4, y + Math.sin(a + i * .18) * 3.4, n, .14, .25, 1.6); puff(x + fx, y + fy, 1.6, m, 14, 3, .5, .45, -5, 2); break;
      case 'frost': decal('burst', n, x, y, 6, 6, 0, .7); around(12, 1.8, (X, Y) => puff(X, Y, .2, m, 3, 1, .8, .7, -2, 2)); break;
      case 'whiteout': for (let i = 0; i < 70; i++) { const q = rnd() * TAU, r = rnd() * 6; puff(x + Math.cos(q) * r, y + Math.sin(q) * r, 1 + rnd() * 4, i % 3 ? n : m, 1, 3, 1.2, .5, -2, 0); } break;
      case 'muzzle': spark(x + fx * 1.4, y + fy * 1.4, 2.1, n, 3, .14); puff(x + fx * 1.4, y + fy * 1.4, 2.1, m, 14, 5, .3, .5, -5, 1); light(x + fx * 1.4, y + fy * 1.4, n, 3, .18); break;
      case 'dust': around(10, .6, (X, Y) => puff(X, Y, .2, n, 2, 3, .55, 1, -3, 1.5)); streak(x, y, x + fx * 4, y + fy * 4, m, .5, .25, .6); break;
      case 'barrage': for (let i = 0; i < 5; i++) setTimeout(() => { const q = a + (rnd() - .5) * .4; spark(x + Math.cos(q) * 1.5, y + Math.sin(q) * 1.5, 2.1, n, 3.2, .12); puff(x + Math.cos(q) * 1.5, y + Math.sin(q) * 1.5, 2.1, m, 8, 6, .3, .5, -5, 1); }, i * 110); break;
      case 'quiver': around(8, 1.2, (X, Y) => streak(X, Y, X + (X - x) * .3, Y + (Y - y) * .3, n, .16, .45, 2)); puff(x, y, 2, m, 14, 2, .7, .45, 1, 2); break;
      case 'briar': decal('burst', n, x + fx * 3, y + fy * 3, 5, 5, a, .6); for (let i = 0; i < 24; i++) puff(x + rnd() * 3 - 1.5, y + rnd() * 3 - 1.5, .2, i % 2 ? n : m, 1, 2, .9, .5, -4, 3); break;
      case 'skyfall': column(x, y, n, .5, .5); streak(x, y, x + fx * 9, y + fy * 9, m, .5, .5, 1.6); puff(x, y, 3, n, 24, 4, .8, .6, -4, 3); break;
      case 'strike': spark(x + fx * 2, y + fy * 2, 2, m, 5, .25); decal('burst', n, x + fx * 2, y + fy * 2, 4, 4, a, .4); break;
    }
  }
  function cast(K, u, i, x, y, a, ult) { const s = i === 3 ? SPELL[u.spell] : HERO[u.hero] && HERO[u.hero][i]; if (s) play(K, s[2], s[0], s[1], x, y, a, ult); }
  /* The visible part of a basic attack. */
  function attack(K, u, x, y, a, rig) {
    const c = parseInt(HERO[u.hero][0][0].slice(1), 16), fx = Math.cos(a), fy = Math.sin(a);
    if (!rig.ranged) K.decal('swoosh', c, x + fx * 1.2, y + fy * 1.2, rig.big ? 5 : 3.8, rig.big ? 5 : 3.8, a, .26, { z: 1.7, from: .65, spin: -7 });
    else { const Y = y + fy * 1.2, X = x + fx * 1.2; K.spark(X, Y, 2.2, c, rig.two ? 2 : 1.5, .12); K.light(X, Y, c, 1.4, .14); }
  }
  return { cast, attack, has: (hero, i) => !!(HERO[hero] && HERO[hero][i]), SPELL };
})();
globalThis.VFX = VFX;
