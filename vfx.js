/* Lanebreakers - a signature effect for every ability and battle spell, plus weapon swings and muzzle flashes.
   Drawing only: the view hands in its effect tools, and FXKit supplies the shapes. */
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

  const num = c => parseInt(c.slice(1), 16);
  function play(K, move, c, d, u, x, y, a, ult) {
    const { decal, light, spark, streak, shake } = K, F = FXKit, E = F.emit, n = num(c), m = num(d), fx = Math.cos(a), fy = Math.sin(a);
    const ahead = (r, side = 0) => [x + fx * r - fy * side, y + fy * r + fx * side];
    /* Every cast: a turning circle underfoot and a flash at the hands. */
    decal('magic', n, x, y, ult ? 7.5 : 4, ult ? 7.5 : 4, a, ult ? 1 : .55, { spin: ult ? 2.4 : 1.8, from: .4, hold: 1, op: .9 });
    spark(x + fx * .8, y + fy * .8, 2, n, ult ? 3.6 : 2.2, .18); light(x, y, n, ult ? 5 : 2.6, ult ? .7 : .35);
    E(x, y, .3, { n: ult ? 26 : 10, c: n, c2: m, shape: 'star', mode: 'ring', radius: ult ? 2.2 : 1.1, speed: .6, up: 3, grav: 1, size: .7, life: .7 });
    if (ult) {
      decal('disc', 0x120c22, x, y, 10, 10, 0, .9, { dark: 1, from: .5, op: .4 }); F.burst(x, y, 1.6, n, 5, .18);
      F.pillar(x, y, n, 1.3, 1); F.flash(n, .14); shake(.3, x, y);
      E(x, y, 1.4, { n: 60, c: m, c2: n, shape: 'spark', mode: 'implode', radius: 6, life: .4, size: 1.3, grav: 0, drag: 0 });
      decal('rays', m, x, y, 12, 12, 0, .8, { spin: .9, from: .3, op: .7 });
      F.later(.34, () => { decal('shock', m, x, y, 13, 13, 0, .6, { from: .1 }); F.dome(x, y, 5, n, .55); });
    }
    switch (move) {
      case 'stomp': { const [X, Y] = ahead(1.6); decal('fissure', m, X, Y, 4.5, 4.5, a, 1, { hold: 1 }); F.rocks(X, Y, 10, 5); E(X, Y, .3, { dust: 1, shape: 'smoke', n: 10, c: 0xb9a282, mode: 'ring', radius: .5, speed: 7, drag: 3, size: 2, grow: 1.7, life: .7, alpha: .6 }); shake(.3, x, y); break; }
      case 'guard': F.crystals(x, y, 1.9, m === 0xe8f8ff ? 0xb8c4d2 : m, 11, 1.1, { glow: .25, h: 1.1 }); F.dome(x, y, 2.6, n, .6); E(x, y, .4, { n: 24, c: n, c2: m, shape: 'shard', mode: 'ring', radius: 1.6, speed: .4, up: 4, grav: -3, size: .6, life: .9 }); break;
      case 'leap': F.rocks(x, y, 9, 5); E(x, y, .2, { dust: 1, shape: 'smoke', n: 14, c: 0xb9a282, mode: 'ring', radius: .4, speed: 8, drag: 3, size: 2.2, grow: 1.8, life: .8, alpha: .6 }); E(x, y, .5, { n: 26, c: n, shape: 'spark', mode: 'disc', radius: 1, speed: .5, up: 14, grav: -8, size: 1.4, life: .5 }); break;
      case 'flare': { const [X, Y] = ahead(1.4); spark(X, Y, 1.8, 0xffffff, 3.4, .16); decal('rays', n, X, Y, 4, 4, 0, .4, { spin: 3 }); E(X, Y, 1.6, { n: 26, c: m, c2: n, shape: 'star', mode: 'cone', dir: a, arc: 1.1, speed: 9, drag: 3, up: 1, grav: -2, size: .9, life: .55 }); break; }
      case 'heal': F.pillar(x, y, n, 1.1, .8, 9); decal('shock', n, x, y, 9, 9, 0, .7, { from: .1 }); E(x, y, .6, { n: 40, c: m, c2: n, mode: 'ring', radius: .5, speed: 16, drag: 2.4, up: .5, grav: 0, size: .9, life: .7 }); E(x, y, .2, { n: 30, c: n, c2: m, shape: 'star', mode: 'disc', radius: 2.6, up: 3.5, speed: .3, grav: .5, size: .9, life: 1.1 }); break;
      case 'dawn': decal('rays', n, x, y, 17, 17, 0, 1.1, { spin: .7, from: .2, op: .8 }); for (let i = 0; i < 6; i++) { const q = i / 6 * TAU, X = x + Math.cos(q) * 4.5, Y = y + Math.sin(q) * 4.5; F.later(i * .05, () => { F.pillar(X, Y, n, .5, .9, 10); E(X, Y, .3, { n: 8, c: m, shape: 'star', up: 4, speed: 1, grav: 0, size: .9, life: .8 }); }); } break;
      case 'cleave': for (let i = 0; i < 3; i++) F.slash(x, y, .8 + i * .45, a + i * 2.1, 4.2 - i * .4, i === 1 ? m : n, .42, { arc: 4.4 }); E(x, y, 1, { n: 34, c: m, c2: n, shape: 'spark', mode: 'ring', radius: 2.6, speed: 9, drag: 3, up: 2, grav: -8, size: 1.2, life: .45 }); shake(.2, x, y); break;
      case 'rush': for (let i = 0; i < 5; i++) F.later(i * .055, () => { const [X, Y] = ahead(i * 1.4); E(X, Y, .3, { dust: 1, shape: 'smoke', n: 5, c: 0xcbb089, speed: 2, up: 1.5, size: 1.8, grow: 1.8, life: .6, alpha: .55 }); E(X, Y, 1, { n: 8, c: m, c2: n, shape: 'spark', mode: 'cone', dir: a + Math.PI, arc: 1.4, speed: 9, up: 2, size: 1.1, life: .35 }); if (i % 2) F.slash(X, Y, 1.3, a, 2.4, n, .24, { arc: 1.9 }); }); streak(x, y, x + fx * 7, y + fy * 7, n, 1.6, .4, 1); break;
      case 'fury': F.pillar(x, y, n, 1.2, .9, 9); decal('shock', n, x, y, 8, 8, 0, .55, { from: .1 }); F.dome(x, y, 3.2, n, .5); E(x, y, .2, { n: 46, c: m, c2: 0x501000, mode: 'ring', radius: 1.2, speed: .6, up: 7, grav: 2, size: 1.4, life: .8 }); shake(.3, x, y); break;
      case 'throw': { const [X, Y] = ahead(1.5); spark(X, Y, 1.4, 0xffffff, 2.6, .14); E(X, Y, 1.3, { n: 26, c: m, c2: n, shape: 'spark', mode: 'cone', dir: a, arc: .8, speed: 12, up: 2, grav: -12, size: 1, life: .4 }); E(x, y, .2, { n: 14, c: n, shape: 'ring', mode: 'disc', radius: 1.2, up: 1.5, speed: 1, grav: -5, size: .6, life: .5 }); break; }
      case 'tide': for (let i = 0; i < 3; i++) F.later(i * .06, () => F.slash(x, y, .5 + i * .35, a, 2.6 + i * 1.5, i === 1 ? m : n, .46, { arc: 2.3, width: .5, reverse: i % 2 })); E(x, y, .4, { n: 46, c: m, c2: n, mode: 'cone', dir: a, arc: 1.8, speed: 13, drag: 2.4, up: 4, grav: -13, size: .8, life: .65 }); E(x, y, .3, { dust: 1, shape: 'smoke', n: 10, c: 0xbfeeee, mode: 'cone', dir: a, arc: 1.8, speed: 9, drag: 3, size: 1.8, grow: 1.6, life: .6, alpha: .4 }); break;
      case 'mark': { const [X, Y] = ahead(3); decal('magic', 0xff5a3a, X, Y, 3.4, 3.4, 0, .8, { spin: -5, from: 1.7 }); E(x, y, 1.6, { n: 30, c: n, c2: m, shape: 'spark', mode: 'implode', radius: 3, life: .28, size: 1.2, grav: 0, drag: 0 }); F.later(.2, () => F.slash(X, Y, 2.2, a, 2.4, m, .3, { arc: 2.6, tilt: .7 })); break; }
      case 'streak': streak(x, y, x + fx * 7, y + fy * 7, n, 1.2, .4, 1.3); streak(x, y, x + fx * 7, y + fy * 7, m, .3, .5, 1.3); for (let i = 0; i < 6; i++) F.later(i * .035, () => { const [X, Y] = ahead(i * 1.2); E(X, Y, 1.2, { n: 7, c: m, c2: n, speed: 1.2, up: .6, grav: 0, size: 1.1, life: .45 }); E(X, Y, .9, { dust: 1, shape: 'smoke', n: 2, c: 0x2a1a50, speed: .6, size: 2, grow: 1.5, life: .55, alpha: .6 }); }); F.later(.18, () => { const [X, Y] = ahead(6); F.slash(X, Y, 1.4, a, 2.2, m, .3, { arc: 3, tilt: .5 }); }); break;
      case 'fan': for (let i = -2; i <= 2; i++) { const q = a + i * .15; streak(x, y, x + Math.cos(q) * 4, y + Math.sin(q) * 4, i % 2 ? n : m, .2, .25, 1.3); E(x + Math.cos(q), y + Math.sin(q), 1.3, { n: 5, c: m, c2: n, shape: 'spark', mode: 'cone', dir: q, arc: .15, speed: 16, drag: 2, up: 0, grav: 0, size: 1.3, life: .3 }); } F.slash(x, y, 1.3, a, 2.2, n, .26, { arc: 1.8 }); break;
      case 'eclipse': decal('disc', m, x, y, 8, 8, 0, .8, { dark: 1, from: .4, op: .75 }); E(x, y, 1.2, { n: 40, c: n, c2: 0x200860, shape: 'glow', mode: 'implode', radius: 4, life: .35, size: 1.4, grav: 0, drag: 0 }); E(x, y, .8, { dust: 1, shape: 'smoke', n: 16, c: 0x1c0f38, mode: 'disc', radius: 1.2, speed: 2, up: 2, size: 2.6, grow: 1.8, life: .9, alpha: .7 }); break;
      case 'gale': decal('swirl', n, x, y, 4.5, 4.5, 0, .5, { spin: -14, z: .9 }); E(x, y, .5, { n: 22, c: m, c2: n, shape: 'leaf', mode: 'ring', radius: 1.3, speed: 4, up: 3, grav: -3, size: .7, life: .7 }); F.slash(x, y, 1.2, a, 2.8, n, .3, { arc: 2.6 }); break;
      case 'vanish': E(x, y, 1, { dust: 1, shape: 'smoke', n: 16, c: n, mode: 'disc', radius: .9, speed: 2.4, up: 1.6, size: 2.4, grow: 1.8, life: .8, alpha: .55 }); E(x, y, .6, { n: 24, c: m, c2: n, shape: 'leaf', mode: 'ring', radius: .8, speed: 3, up: 4, grav: -4, size: .65, life: .8 }); spark(x, y, 1.6, m, 4, .2); break;
      case 'tempest': for (let i = 0; i < 9; i++) F.later(i * .17, () => { const q = i * 2.4, r = 1 + (i % 3); F.slash(x + Math.cos(q) * r, y + Math.sin(q) * r, .8 + (i % 4) * .4, q, 3.2, i % 2 ? n : m, .34, { arc: 3.4, tilt: (i % 3 - 1) * .5, reverse: i % 2 }); E(x, y, .5, { n: 10, c: n, shape: 'leaf', mode: 'ring', radius: 2 + (i % 3) * 1.5, speed: 3, up: 3, grav: -3, size: .7, life: .7 }); }); decal('swirl', n, x, y, 13, 13, 0, 1.7, { spin: -9, hold: 1, op: .6, z: .2 }); break;
      case 'embers': { const [X, Y] = ahead(1.3); spark(X, Y, 1.8, 0xfff2c0, 3, .16); E(X, Y, 1.6, { n: 30, c: 0xffe9a0, c2: n, shape: 'ember', mode: 'cone', dir: a, arc: 1.2, speed: 8, drag: 2.5, up: 2.5, grav: -3, size: .8, life: .6 }); break; }
      case 'kindle': E(x + fx, y + fy, 2, { n: 30, c: m, c2: n, shape: 'ember', mode: 'implode', radius: 2.4, life: .28, size: .8, grav: 0, drag: 0 }); F.later(.28, () => spark(x + fx, y + fy, 2, 0xffe0a0, 3, .2)); E(x, y, .2, { n: 16, c: n, c2: 0x601800, mode: 'ring', radius: 1.2, speed: .3, up: 4, grav: 2, size: 1, life: .6 }); break;
      case 'inferno': E(x, y, .2, { n: 80, c: 0xffe9a0, c2: n, mode: 'ring', radius: 2.6, speed: 1.4, up: 7, grav: 2, size: 1.6, life: .9 }); E(x, y, .5, { n: 30, c: m, shape: 'ember', mode: 'disc', radius: 4, speed: 2, up: 9, grav: -6, size: .7, life: 1.1 }); decal('scorch', 0x200c04, x, y, 7, 7, 0, 1.8, { grow: 0, dark: 1, op: .5 }); shake(.45, x, y); break;
      case 'shards': { E(x + fx, y + fy, 1.5, { n: 28, c: m, c2: n, shape: 'shard', mode: 'cone', dir: a, arc: .9, speed: 13, drag: 2.6, up: 1.5, grav: -8, size: .8, life: .45 }); decal('frost', n, x + fx * 1.5, y + fy * 1.5, 3.4, 3.4, a, .8, { hold: 1 }); for (let i = -2; i <= 2; i++) streak(x, y, x + Math.cos(a + i * .18) * 3.4, y + Math.sin(a + i * .18) * 3.4, n, .14, .25, 1.6); break; }
      case 'frost': F.crystals(x, y, 1.6, 0xcdeeff, 9, .9, { glow: .7 }); E(x, y, 1, { n: 26, c: m, c2: n, shape: 'star', mode: 'disc', radius: 1.6, speed: 2, up: 2, grav: -2, size: .9, life: .8 }); break;
      case 'whiteout': F.dome(x, y, 6.5, n, .8); decal('frost', n, x, y, 14, 14, 0, 2.2, { from: .2, hold: 1, op: .7 }); E(x, y, 1, { n: 100, c: 0xffffff, c2: n, shape: 'star', mode: 'ring', radius: .8, speed: 17, drag: 2.4, up: 3, grav: -4, size: 1, life: .9 }); break;
      case 'muzzle': { const X = x + fx * 1.4, Y = y + fy * 1.4; spark(X, Y, 2.1, 0xfff6d0, 3.2, .1); spark(X, Y, 2.1, n, 4, .16); E(X, Y, 2.1, { n: 20, c: 0xfff6d0, c2: m, shape: 'spark', mode: 'cone', dir: a, arc: .9, speed: 17, drag: 4, up: 1, grav: -6, size: 1.2, life: .3 }); E(X, Y, 2, { dust: 1, shape: 'smoke', n: 5, c: 0xb8b0a4, mode: 'cone', dir: a, speed: 3, up: 1.5, size: 1.3, grow: 2, life: .7, alpha: .45 }); light(X, Y, n, 3, .18); shake(.12, x, y); break; }
      case 'dust': E(x, y, .2, { dust: 1, shape: 'smoke', n: 14, c: 0xcbb089, mode: 'ring', radius: .3, speed: 5, drag: 3, size: 1.7, grow: 1.8, life: .65, alpha: .6 }); streak(x, y, x + fx * 4, y + fy * 4, m, .7, .25, .6); E(x, y, .8, { n: 10, c: m, shape: 'spark', mode: 'cone', dir: a + Math.PI, arc: 1, speed: 8, up: 1, size: 1, life: .3 }); break;
      case 'barrage': for (let i = 0; i < 14; i++) F.later(i * .13, () => { if (u.dead || u.stun) return; const q = a + (rnd() - .5) * .4, X = (u.rx ?? u.x) + Math.cos(q) * 1.5, Y = (u.ry ?? u.y) + Math.sin(q) * 1.5; spark(X, Y, 2.1, i % 2 ? n : 0xfff6d0, 3.4, .1); E(X, Y, 2.1, { n: 9, c: 0xfff6d0, c2: m, shape: 'spark', mode: 'cone', dir: q, arc: .5, speed: 16, drag: 4, up: 1, size: 1.1, life: .24 }); E(X, Y, 1.8, { n: 1, c: 0xffd060, shape: 'shard', mode: 'cone', dir: a + 1.8, speed: 3, up: 5, grav: -20, drag: 0, size: .35, life: .6 }); light(X, Y, n, 2.4, .1); shake(.14, X, Y); }); break;
      case 'quiver': decal('rays', n, x, y, 5, 5, 0, .5, { spin: -3 }); E(x, y, .3, { n: 26, c: n, c2: m, shape: 'leaf', mode: 'ring', radius: 1.3, speed: .8, up: 5, grav: -2, size: .7, life: .9 }); E(x, y, 1, { n: 14, c: m, c2: n, shape: 'spark', mode: 'disc', radius: 1, speed: .2, up: 9, grav: 0, size: 1.4, life: .5 }); break;
      case 'briar': E(x + fx * 1.4, y + fy * 1.4, 1.2, { n: 26, c: n, c2: m, shape: 'leaf', mode: 'cone', dir: a, arc: 1.3, speed: 9, drag: 2.4, up: 3, grav: -8, size: .7, life: .7 }); F.crystals(x + fx * 1.8, y + fy * 1.8, 1, 0x5f7f24, 6, .7, { glow: .15, h: .8, shatter: false }); break;
      case 'skyfall': F.pillar(x, y, n, .7, .6); streak(x, y, x + fx * 11, y + fy * 11, m, 1, .55, 1.6); streak(x, y, x + fx * 14, y + fy * 14, 0xffffff, .25, .45, 1.6); E(x + fx, y + fy, 1.8, { n: 36, c: 0xffffff, c2: n, shape: 'spark', mode: 'cone', dir: a, arc: 1.4, speed: 18, drag: 4, up: 2, size: 1.4, life: .4 }); shake(.35, x, y); break;
      case 'strike': { const [X, Y] = ahead(2); F.lightning(X, Y, 14, X, Y, .2, m, .32, .26); F.lightning(X + 1, Y, 12, X, Y, .2, n, .24, .12); spark(X, Y, 1, n, 3.4, .22); decal('shock', n, X, Y, 4.4, 4.4, 0, .4, { from: .1 }); E(X, Y, .4, { n: 22, c: m, c2: n, shape: 'spark', speed: 11, up: 5, grav: -14, size: 1, life: .45 }); shake(.2, x, y); break; }
    }
  }
  /* What a skill does to the body it lands on: one contact frame for everyone, then the hero's own matter. */
  function hit(K, by, i, x, y, a, onHero) {
    const s = HERO[by.hero] && HERO[by.hero][i], spell = i === 3 && SPELL[by.spell], set = spell || s; if (!set) return;
    const F = FXKit, E = F.emit, n = num(set[0]), m = num(set[1]), ult = i === 2, k = (ult ? 1.5 : 1) * (onHero ? 1 : .7), fx = Math.cos(a), fy = Math.sin(a);
    F.burst(x, y, 1.4, n, 2.1 * k);
    const spray = (c, c2, count, shape, o) => E(x, y, 1.3, { n: Math.round(count * k), c, c2, shape, mode: 'cone', dir: a, arc: 2.2, speed: 11, drag: 2.6, up: 3.5, grav: -13, size: .9, life: .42, ...o });
    if (ult) { F.wave(x, y, 3.6, n, .42); K.light(x, y, n, 4, .3); if (onHero) K.shake(.22, x, y); }
    switch (spell ? 'spell' : by.hero) {
      case 'gorrun': F.rocks(x, y, ult ? 10 : 6, 4.5, 0x8c7a63, .2); E(x, y, .3, { dust: 1, shape: 'smoke', n: 8, c: 0xb9a282, mode: 'ring', radius: .4, speed: 6, drag: 3, size: 1.8, grow: 1.7, life: .55, alpha: .65 }); spray(m, n, 8, 'spark'); K.decal('fissure', m, x, y, 3 * k, 3 * k, a, .9, { hold: 1 }); break;
      case 'liora': E(x, y, .3, { n: Math.round(14 * k), c: n, c2: m, shape: 'star', mode: 'disc', radius: .7, speed: .6, up: 7, grav: -3, size: 1, life: .7 }); F.pillar(x, y, n, .45 * k, .34, 5); break;
      case 'drexa': F.slash(x, y, 1.4, a + .7, 1.9 * k, n, .28, { arc: 2.4, tilt: .9 }); F.slash(x, y, 1.4, a - .7, 1.9 * k, n, .28, { arc: 2.4, tilt: -.9, reverse: 1 }); spray(0xffd9a0, n, 20, 'spark'); spray(0xb01c10, 0x400000, 9, 'shard', { speed: 6, size: .5, life: .5 }); break;
      case 'tavrik': spray(m, n, 18, 'glow', { arc: 3, speed: 8, up: 6, grav: -20, size: .55, life: .55 }); F.wave(x, y, 2.2 * k, n, .34); spray(0xe8ffff, n, 6, 'ring', { speed: 3, size: .8 }); break;
      case 'sable': F.slash(x, y, 1.5, a + 2.2, 1.7 * k, n, .3, { arc: 3.2, tilt: .8 }); E(x, y, 1.2, { dust: 1, shape: 'smoke', n: 8, c: 0x241640, speed: 2.4, up: 1.4, size: 2, grow: 1.6, life: .6, alpha: .75 }); E(x, y, 1.3, { n: Math.round(14 * k), c: m, c2: n, shape: 'spark', mode: 'implode', radius: 2.4, life: .22, size: 1.1, grav: 0, drag: 0 }); break;
      case 'kiri': F.slash(x, y, 1.6, a + .9, 1.5 * k, n, .22, { arc: 2.6, width: .26, tilt: .8 }); F.later(.06, () => F.slash(x, y, 1.2, a - 1.4, 1.5 * k, m, .22, { arc: 2.6, width: .26, tilt: -.8, reverse: 1 })); spray(m, n, 14, 'leaf', { grav: -5, size: .6, life: .55 }); break;
      case 'ignara': E(x, y, 1, { n: Math.round(24 * k), c: m, c2: n, shape: 'ember', mode: 'disc', radius: .5, speed: 3, up: 6, grav: 2, size: .9, life: .6 }); E(x, y, 1.4, { dust: 1, shape: 'smoke', n: 5, c: 0x2c1c18, speed: 1.2, up: 2.6, grav: 1, size: 1.6, grow: 2, life: .9, alpha: .6 }); K.decal('scorch', 0x200c04, x, y, 2.6 * k, 2.6 * k, a, 1.4, { grow: 0, dark: 1, op: .55 }); break;
      case 'nivara': spray(m, n, 14, 'shard', { arc: 4, speed: 8, grav: -18, size: .8, life: .55 }); E(x, y, .5, { dust: 1, shape: 'smoke', n: 5, c: 0xd8f2ff, mode: 'disc', radius: .6, speed: 1.4, up: .4, grav: -1, size: 2, grow: 1.6, life: .9, alpha: .5 }); K.decal('frost', n, x, y, 3 * k, 3 * k, a, 1, { hold: 1 }); if (ult) F.crystals(x, y, 1, 0xcdeeff, 6, .8, { glow: .7, h: .9 }); break;
      case 'rafe': spray(n, m, 18, 'spark', { arc: 1.4, speed: 17, size: 1.1, life: .3 }); E(x + fx * .4, y + fy * .4, 1.3, { dust: 1, shape: 'smoke', n: 4, c: 0xb8a890, speed: 2, up: 1.4, size: 1.3, grow: 1.9, life: .5, alpha: .55 }); break;
      case 'wrenna': spray(n, 0x3a6a10, 16, 'leaf', { grav: -8, size: .7, life: .55 }); spray(m, n, 8, 'spark', { speed: 13, life: .26 }); break;
      case 'tallow': spray(0xfff6d8, m, 14, 'spark'); E(x, y, 1, { dust: 1, shape: 'smoke', n: 7, c: 0xe8dcb8, mode: 'ring', radius: .3, speed: 4, drag: 3, size: 1.3, grow: 1.8, life: .5, alpha: .65 }); break;
      default: spray(0xffffff, n, 18, 'spark');
    }
  }
  function cast(K, u, i, x, y, a, ult) { const s = i === 4 ? SPELL.mend : i === 3 ? SPELL[u.spell] : HERO[u.hero] && HERO[u.hero][i]; if (s) play(K, s[2], s[0], s[1], u, x, y, a, ult); }
  const color = hero => num(HERO[hero] ? HERO[hero][0][0] : '#fff0c0');
  /* The visible part of a basic attack. */
  function attack(K, u, x, y, a, rig) {
    const c = color(u.hero), fx = Math.cos(a), fy = Math.sin(a), E = FXKit.emit;
    if (!rig.ranged) {
      u.swing = !u.swing; u.blow = ((u.blow || 0) + 1) % 3; const heavy = !u.blow, big = heavy ? 1.3 : 1, sw = u.swing, ahead = r => [x + fx * r, y + fy * r];
      const cut = (z, r, col, dur, o) => FXKit.slash(x, y, z, a, r * big, col, dur, o);
      const [hx, hy] = ahead(2);
      switch (u.hero) {
        case 'gorrun': cut(1.5, 3.1, c, .28, { arc: 2.1, width: .55, reverse: sw, tilt: sw ? .6 : -.6 }); K.decal('shock', c, hx, hy, 3.4 * big, 3.4 * big, 0, .3, { from: .2 }); E(hx, hy, .2, { dust: 1, shape: 'smoke', n: 5, c: 0xbca788, mode: 'ring', radius: .3, speed: 4, drag: 3, size: 1.3, grow: 1.7, life: .45, alpha: .55 }); FXKit.rocks(hx, hy, heavy ? 7 : 3, 3.4, 0x8c7a63, .17); if (heavy) { K.decal('fissure', c, hx, hy, 3.6, 3.6, a, .6, { hold: 1 }); K.shake(.18, x, y); } break;
        case 'drexa': cut(1.6, 3, c, .26, { arc: 3.1, width: .5, reverse: sw, tilt: sw ? .3 : -.3 }); cut(1.45, 2.3, 0xffd9a0, .2, { arc: 2.6, reverse: sw, tilt: sw ? .3 : -.3 }); E(hx, hy, 1.3, { n: heavy ? 18 : 9, c: 0xffe0a0, c2: c, shape: 'spark', mode: 'cone', dir: a, arc: 2, speed: 10, up: 3, grav: -10, size: 1, life: .3 }); if (heavy) K.shake(.14, x, y); break;
        case 'tavrik': { const [ex, ey] = ahead(3.4 * big); K.streak(x + fx, y + fy, ex, ey, c, .55 * big, .18, 1.5); cut(1.3, 2.6, c, .24, { arc: 1.7, reverse: sw }); E(hx, hy, 1.2, { n: heavy ? 16 : 8, c: 0xffffff, c2: c, mode: 'cone', dir: a, arc: 1.2, speed: 8, up: 3, grav: -13, size: .55, life: .35 }); break; }
        case 'sable': cut(1.7, 2.4, c, .17, { arc: 2.2, width: .28, tilt: .85 }); FXKit.later(.07, () => cut(1.5, 2.4, 0xe8dcff, .17, { arc: 2.2, width: .28, tilt: -.85, reverse: 1 })); E(hx, hy, 1.4, { n: 8, c: 0xe8dcff, c2: c, shape: 'spark', speed: 7, up: 2, grav: -6, size: .9, life: .25 }); if (heavy) E(hx, hy, 1, { dust: 1, shape: 'smoke', n: 5, c: 0x241640, speed: 2, up: 1, size: 1.6, grow: 1.7, life: .5, alpha: .6 }); break;
        case 'kiri': cut(1.5, 2.5, c, .2, { arc: 2.6, width: .34, reverse: sw, tilt: sw ? .5 : -.5 }); cut(.9, 2.9, 0xffffff, .18, { arc: 1.8, width: .18, reverse: !sw }); E(hx, hy, 1, { n: heavy ? 12 : 6, c, c2: 0x2a7a50, shape: 'leaf', speed: 4, up: 3, grav: -5, size: .5, life: .5 }); break;
        default: cut(1.6, rig.big ? 3 : 2.4, c, .24, { arc: 2.3, reverse: sw, tilt: sw ? .35 : -.35 });
      }
      E(x + fx * 1.8, y + fy * 1.8, 1.3, { n: heavy ? 10 : 5, c: 0xfff0d0, c2: c, shape: 'spark', mode: 'cone', dir: a, arc: 1.6, speed: 8, up: 2, grav: -8, size: .9, life: .28 });
    } else {
      const X = x + fx * 1.2, Y = y + fy * 1.2; K.spark(X, Y, 2.2, c, rig.two ? 2.2 : 1.7, .12); K.spark(X, Y, 2.2, 0xffffff, .9, .08); K.light(X, Y, c, 1.4, .14);
      E(X, Y, 2.1, { n: 7, c: 0xffffff, c2: c, shape: 'spark', mode: 'cone', dir: a, arc: 1, speed: 9, drag: 4, up: .6, size: .9, life: .22 });
    }
  }
  return { cast, hit, attack, color, has: (hero, i) => !!(HERO[hero] && HERO[hero][i]), SPELL };
})();
globalThis.VFX = VFX;
