/* Lanebreakers - the heroes and their animation. Parts hang from joints and face +z.
   Colours may end in a surface letter: |m metal, |s skin, |l leather, |g glowing. */
'use strict';
const HERO_MODELS = (() => {
  const PI = Math.PI;
  const limb = (len, r0, r1, c) => [['s', [r0 * .96, 14, 10], c, [0, 0, 0]], ['a', [[[r1 * .94, -len], [r1 * 1.02, -len * .82], [r0 * .93, -len * .52], [r0 * 1.12, -len * .27], [r0 * .96, 0]], 16], c], ['s', [r1 * .94, 12, 9], c, [0, -len, 0]]];
  const head = skin => [
    ['c', [.11, .13, .24, 10], skin, [0, .02, 0]], ['s', [.26, 18, 14], skin, [0, .31, 0], [0, 0, 0], [.92, 1.08, .97]], ['s', [.17, 14, 10], skin, [0, .2, .07], [0, 0, 0], [.95, .8, 1]],
    ...[1, -1].map(k => ['s', [.05, 8, 6], skin, [k * .245, .31, 0], [0, 0, 0], [.5, 1, .8]])];
  const torso = (c, w = 1, d = .68) => [['a', [[[.2, -.02], [.25, .16], [.34, .42], [.42, .66], [.38, .84], [.2, .96], [.1, .99]], 18], c, [0, 0, 0], [0, 0, 0], [w, 1, d * w]]];
  const hips = (c, belt, w = 1) => [['c', [.24 * w, .27 * w, .32, 14], c, [0, -.06, 0], [0, 0, 0], [1, 1, .74]], ['c', [.27 * w, .27 * w, .11, 16], belt, [0, .08, 0], [0, 0, 0], [1, 1, .76]], ['o', [.085], '#f0c45a|m', [0, .08, .21 * w], [0, 0, 0], [1, 1, .5]]];
  const thigh = (c, w = 1) => limb(.8, .18 * w, .125 * w, c);
  const shin = (c, boot, trim, w = 1) => [...limb(.62, .125 * w, .09 * w, c), ['c', [.15 * w, .12 * w, .48, 12], boot, [0, -.55, 0]], ['t', [.14 * w, .032, 16], trim, [0, -.33, 0], [PI / 2, 0, 0]], ['b', [.21 * w, .14, .4], boot, [0, -.78, .08]], ['s', [.105 * w, 10, 8], boot, [0, -.77, .27], [0, 0, 0], [1, .65, 1.1]], ['b', [.23 * w, .05, .46], '#1c1412|l', [0, -.84, .08]]];
  const upper = (c, w = 1) => limb(.56, .13 * w, .095 * w, c);
  const fore = (sleeve, cuff, hand, w = 1) => [...limb(.48, .1 * w, .075 * w, sleeve), ['c', [.12 * w, .095 * w, .3, 12], cuff, [0, -.34, 0]], ['s', [.118 * w, 12, 9], hand, [0, -.58, .01], [0, 0, 0], [.95, 1.15, .9]], ['s', [.052 * w, 8, 6], hand, [0, -.53, .11]]];
  /* A shoulder plate that sits over the arm; k = 1 left, -1 right. */
  const pauldron = (k, c, rim, s = 1) => [['s', [.23 * s, 16, 10], c, [k * .04, .05, 0], [0, 0, k * -.35], [1, .78, 1.05]], ['t', [.21 * s, .035, 18], rim, [k * .07, -.02, 0], [PI / 2, k * -.35, 0]], ['s', [.19 * s, 14, 8], c, [k * .1, -.09, 0], [0, 0, k * -.55], [1, .6, 1]]];
  const blade = (len, w, c, edge) => [['e', [[[-w, 0], [w, 0], [w * .9, len * .78], [0, len], [-w * .9, len * .78]], .045], c, [0, -.57, .1], [PI / 2, 0, 0]], ['b', [.03, .02, len * .72], edge, [0, -.546, .1 + len * .4]], ['b', [w * 4, .09, .09], '#d9a93c|m', [0, -.57, .08]], ['c', [.045, .045, .3, 8], '#3b2416|l', [0, -.57, -.07], [PI / 2, 0, 0]], ['o', [.075], '#d9a93c|m', [0, -.57, -.25]]];
  const robe = (c, hem, r = .62, y = -1.5) => [['a', [[[r, y], [r * .86, y + .35], [r * .56, y + .9], [.29, -.04], [.26, .1]], 22], c, [0, 0, 0], [0, 0, 0], [1, 1, .82]], ['t', [r, .04, 32], hem, [0, y + .03, 0], [PI / 2, 0, 0], [1, .82, 1]], ['b', [.2, -y - .15, .04], hem, [0, y / 2, r * .5], [-.22, 0, 0]]];
  const cape = (c, lining, w = .84, n = 3, len = .56) => Array.from({ length: n }, (_, i) => { const a = w * (1 + i * .16), b = w * (1 + (i + 1) * .16); return [['v', [a, b, len + .03, .15 + i * .04, i === n - 1 ? .12 : 0], c, [0, 0, -.02]]]; });

  const base = o => ({ h: 3.55, hip: 1.62, hipX: .17, shoulder: [.46, .8], neck: .97, scale: 1, ...o });

  /* Pointed ears, fur trim, spikes: small shared details. */
  const ears = skin => [1, -1].map(k => ['k', [.05, .24, 6], skin, [k * .28, .37, -.02], [0, 0, k * -1.15]]);
  const fur = (c, y, r, t = .11) => ['t', [r, t, 18], c, [0, y, -.02], [PI / 2, 0, 0], [1, .84, 1]];
  const flame = (p, s = 1) => [['o', [.11 * s], '#e8900c|g', p, [0, 0, 0], [.8, 1.3, .8]], ['k', [.1 * s, .36 * s, 7], '#c2360a|g', [p[0], p[1] + .2 * s, p[2]]], ['k', [.05 * s, .2 * s, 6], '#ff8a1f|g', [p[0] + .09 * s, p[1] + .08 * s, p[2]], [0, 0, -.5]]];

  return {
    gorrun: () => { const R = '#7d8089|t', D = '#565963|t', G = '#69c9f2|g', M = '#6f8f3a'; const rock = (r, p, c = R, s = [1, 1, 1], q = [0, 0, 0]) => ['r', [r], c, p, q, s]; const crack = (p, len, z = 0) => ['b', [.055, len, .05], G, p, [0, 0, z]];
      return base({ h: 3.9, hip: 1.35, hipX: .4, shoulder: [.92, .92], neck: 1.05,
        pelvis: [rock(.45, [0, .02, 0], D, [1.25, .7, .9]), rock(.2, [0, -.1, .3], R), crack([0, .02, .42], .26, .5)],
        chest: [rock(.72, [0, .62, -.02], R, [1.25, .95, .86]), rock(.3, [.28, .7, .4], D, [1.1, .9, .7]), rock(.3, [-.28, .7, .4], D, [1.1, .9, .7]), rock(.44, [0, .16, .06], D, [1.15, .8, .9]), crack([0, .62, .66], .56), crack([.17, .5, .63], .34, -.8), crack([-.17, .5, .63], .34, .8), rock(.36, [.62, 1.08, -.15], R), rock(.34, [-.62, 1.05, -.1], D), rock(.26, [.56, 1.34, -.14], M, [1.3, .4, 1]), rock(.26, [-.45, 1.2, -.15], M, [1.3, .4, 1])],
        head: [rock(.3, [0, .22, .14], R, [1, .95, 1]), ['b', [.46, .12, .2], D, [0, .35, .34], [.2, 0, 0]], ['s', [.055, 10, 8], G, [.12, .25, .42]], ['s', [.055, 10, 8], G, [-.12, .25, .42]], rock(.15, [0, .03, .33], D, [1.7, .85, 1])],
        thigh: [rock(.29, [0, -.22, 0], D, [1, 1.35, 1]), rock(.2, [0, -.55, .02], R)], shin: [rock(.28, [0, -.2, 0], R, [1, 1.4, 1.05]), rock(.3, [0, -.52, .12], D, [1.15, .6, 1.4]), crack([0, -.2, .3], .3, .2)],
        upperL: [rock(.4, [.06, .04, 0], R), rock(.2, [.12, .3, 0], M, [1.4, .4, 1.1]), rock(.24, [.08, -.4, 0], D, [1, 1.4, 1]), crack([.12, -.1, .36], .34, .4)],
        foreL: [rock(.32, [.04, -.18, .02], R, [1, 1.3, 1]), rock(.45, [.06, -.66, .08], D, [1, 1.05, 1.05]), rock(.15, [.2, -.95, .22], R), rock(.15, [-.1, -.97, .26], R), crack([.08, -.62, .53], .36, .35), crack([.06, -.2, .34], .26, -.4)], upperR: 'mirror', foreR: 'mirror' }); },

    liora: () => { const S = '#f2c9a0|s', H = '#ead08a', N = '#22386a', W = '#f6f0e0', G = '#e5a93b|m', L = '#ffd86a|g', B = '#6b4326|l';
      return base({ staff: true,
        pelvis: [...hips(W, B), ...robe(W, G, .6, -1.5), ...[1, -1].map(k => ['e', [[[-.1, 0], [.1, 0], [.28, -1.35], [-.04, -1.42]], .045], N, [k * .27, .05, 0], [0, k * 1.15, k * .1]]), ['b', [.2, .26, .14], B, [.3, -.12, .14]]],
        chest: [...torso(W, .9), ['a', [[[.23, .02], [.3, .34], [.41, .66], [.38, .84]], 18], N, [0, 0, -.016], [0, 0, 0], [.95, 1, .66]], ['b', [.16, .66, .04], W, [0, .42, .27], [-.12, 0, 0]], ['a', [[[.5, .6], [.45, .82], [.22, 1.0]], 20], N, [0, 0, -.02], [0, 0, 0], [1, 1, .74]], ['t', [.5, .024, 28], G, [0, .6, -.02], [PI / 2, 0, 0], [1, .74, 1]], ['o', [.085], G, [0, .8, .37], [0, 0, 0], [1, 1, .5]], ['b', [.06, .8, .03], B, [0, .3, .3], [0, 0, .7]]],
        head: [...head(S), ['s', [.27, 16, 12], H, [0, .36, -.03]], ['s', [.11, 10, 8], H, [.19, .2, .12], [0, 0, 0], [.8, 1.9, .8]], ['s', [.11, 10, 8], H, [-.19, .2, .12], [0, 0, 0], [.8, 1.9, .8]], ['s', [.34, 18, 14], N, [0, .41, -.12], [-.14, 0, 0], [1.02, 1.04, .96]], ['k', [.17, .42, 8], N, [0, .6, -.34], [-1.0, 0, 0]], ['t', [.285, .026, 26], G, [0, .36, .11], [.05, 0, 0], [1, 1.14, 1]]],
        thigh: thigh(W, .82), shin: shin(W, B, G, .9), upperL: upper(W, .95), upperR: upper(W, .95), foreL: fore(W, B, S, .9), foreR: fore(W, B, S, .9),
        held: [['c', [.04, .045, 2.7, 8], B, [0, .25, 0]], ['c', [.055, .055, .3, 8], '#d8d3c4|l', [0, .05, 0]], ['c', [.22, .15, .1, 6], G, [0, 1.62, 0]], ['c', [.17, .17, .34, 6], L, [0, 1.84, 0]], ...[0, 1, 2, 3, 4, 5].map(i => ['c', [.02, .02, .36, 4], G, [Math.cos(i * PI / 3) * .175, 1.84, Math.sin(i * PI / 3) * .175]]), ['k', [.27, .24, 6], G, [0, 2.13, 0]], ['t', [.08, .022, 12], G, [0, 2.31, 0]], ['o', [.08], G, [0, -1.12, 0], [0, 0, 0], [1, 2, 1]]],
        cape: cape(N, G, .76, 3, .48) }); },

    drexa: () => { const S = '#c98a68|s', C = '#8b2525', I = '#7d858f|m', D = '#525a62|m', L = '#5c3d2e|l', H = '#3a2418', F = '#b9a387', G = '#b08a5a|m';
      return base({ h: 3.6, hipX: .2, shoulder: [.54, .8],
        pelvis: [...hips('#4a3428|l', L, 1.1), ['o', [.14], I, [0, .09, .29], [0, 0, 0], [1, 1, .35]], ['e', [[[-.19, 0], [.19, 0], [.16, -.66], [.05, -.56], [-.04, -.8], [-.16, -.6]], .05], C, [0, .02, .22]], ['e', [[[-.22, 0], [.22, 0], [.24, -.6], [-.24, -.5]], .05], C, [0, .02, -.25]], ...[1, -1].flatMap(k => [['b', [.12, .2, .42], D, [k * .33, -.08, 0], [0, 0, k * .18]], ['b', [.12, .2, .4], I, [k * .37, -.27, 0], [0, 0, k * .22]], ['b', [.12, .2, .36], D, [k * .41, -.46, 0], [0, 0, k * .26]], ...[-.12, 0, .12].map(x => ['b', [.075, .46, .04], L, [k * .1 + x, -.22, .235]])])],
        chest: [...torso(S, 1.0), ['a', [[[.355, .42], [.44, .66], [.4, .85], [.2, .97]], 16], L, [0, 0, .004], [0, 0, 0], [1.06, 1, .73]], ['a', [[[.25, .78], [.22, .97], [.13, 1.0]], 16], I, [0, 0, .02], [0, 0, 0], [1.2, 1, .9]], ['b', [.07, .8, .03], L, [0, .55, .34], [0, 0, .65]], ['b', [.07, .8, .03], L, [0, .55, .345], [0, 0, -.65]], ['o', [.08], I, [0, .56, .37], [0, 0, 0], [1, 1, .4]], ...[.14, .26].map(y => ['b', [.26, .022, .02], '#a86a4c|s', [0, y, .215]])],
        head: [...head(S, '#4a2a18', H), ['s', [.27, 16, 12], '#6a4a38', [0, .37, -.05], [0, 0, 0], [.97, .92, 1]], ...[0, 1, 2, 3, 4].map(i => ['k', [.09, .36 - i * .025, 7], H, [0, .64 - i * i * .018, .14 - i * .11], [.5 - i * .42, 0, 0]]), ['s', [.12, 10, 8], H, [.04, .55, .17], [0, 0, .5], [1.3, .7, 1]]],
        thigh: thigh('#4a3a2e|l', 1.1), shin: [...shin(L, L, D, 1.12), ['s', [.13, 12, 8], D, [0, -.02, .09], [0, 0, 0], [1, 1.2, .7]], fur(F, -.3, .16, .06)], upperL: [...upper(S, 1.3), ...pauldron(1, D, I, 1.4), ['k', [.07, .26, 8], I, [.18, .28, 0], [0, 0, -.6]], ['k', [.06, .22, 8], I, [.3, .1, .06], [0, 0, -1.1]], ['k', [.06, .22, 8], I, [.02, .34, .06], [0, 0, -.1]]], upperR: [...upper(S, 1.3), ...pauldron(-1, L, G, 1.0)], foreL: [...fore(S, D, L, 1.3), fur(F, -.19, .13, .04)],
        foreR: [...fore(S, D, L, 1.3), ['c', [.05, .05, 2.1, 8], L, [0, -.57, .55], [PI / 2, 0, 0]], ['c', [.062, .062, .5, 8], C, [0, -.57, -.1], [PI / 2, 0, 0]], ['o', [.08], I, [0, -.57, -.52]], ...[1, -1].map(k => ['e', [[[0, -.12], [k * .26, -.44], [k * .56, -.38], [k * .66, .02], [k * .56, .42], [k * .24, .46], [0, .14]], .07], k > 0 ? I : D, [0, -.57, 1.34], [PI / 2, 0, 0]]), ['k', [.09, .36, 8], I, [0, -.57, 1.78], [PI / 2, 0, 0]], ['b', [.05, .09, .2], C, [.24, -.57, 1.34]]] }); },

    tavrik: () => { const S = '#dca884|s', T = '#2a5a64', D = '#1f2f3a', F = '#efe7d8', I = '#b6bcc2|m', L = '#5b3b24|l', R = '#b89a68|l', Y = '#9a938a';
      return base({ h: 3.75, scale: 1.04, hipX: .22, shoulder: [.58, .82],
        pelvis: [...hips(T, L, 1.2), ['a', [[[.46, -.72], [.38, -.3], [.3, .06]], 20], T, [0, 0, 0], [0, 0, 0], [1, 1, .82]], fur(F, -.72, .46, .05), ['b', [.09, .72, .03], F, [0, -.34, .37], [-.17, 0, 0]], ['b', [.2, .22, .14], L, [.36, -.06, .2], [0, .5, 0]], ['t', [.17, .03, 16], R, [-.42, -.14, .08], [0, 1.2, 0]], ['t', [.14, .03, 16], R, [-.45, -.18, .08], [0, 1.2, .3]]],
        chest: [...torso(T, 1.2), ['b', [.1, .66, .04], F, [0, .44, .335], [-.12, 0, 0]], fur(F, .93, .29, .12), ['e', [[[-.28, 0], [-.06, -.34], [-.04, 0]], .05], F, [0, .92, .32]], ['e', [[[.28, 0], [.06, -.34], [.04, 0]], .05], F, [0, .92, .32]], ['b', [.09, .95, .03], L, [0, .5, .345], [0, 0, .65]], ...[.24, .42, .6].map(y => ['b', [.18, .04, .03], L, [.02, y, .355]])],
        head: [...head(S, '#2a3a4a', Y), ['s', [.28, 16, 12], Y, [0, .38, -.08], [0, 0, 0], [.98, .96, 1]], ['s', [.15, 12, 9], Y, [0, .6, .06], [0, 0, 0], [1.25, .6, 1.1]], ['k', [.14, .3, 10], '#b4aea4', [0, -.1, .19], [PI - .25, 0, 0]]],
        thigh: thigh(D, 1.25), shin: shin(D, L, L, 1.28), upperL: [...upper(T, 1.35), ['b', [.1, .22, .2], '#8a7a58|l', [.19, -.2, 0]]], upperR: upper(T, 1.35), foreL: [...fore(T, L, L, 1.3), fur(F, -.2, .13, .06)],
        foreR: [...fore(T, L, L, 1.3), fur(F, -.2, .13, .06), ['c', [.05, .05, 3.0, 8], L, [0, -.57, .5], [PI / 2, 0, 0]], ['c', [.075, .075, .3, 8], R, [0, -.57, 1.7], [PI / 2, 0, 0]], ['e', [[[-.07, 0], [.07, 0], [.05, .42], [0, .62], [-.05, .42]], .05], I, [0, -.57, 2.02], [PI / 2, 0, 0]], ['e', [[[0, 0], [.3, -.16], [.22, .08], [0, .22]], .045], I, [0, -.57, 2.18], [PI / 2, 0, 0]], ['e', [[[0, 0], [-.24, -.12], [-.17, .06], [0, .18]], .045], I, [0, -.57, 1.96], [PI / 2, 0, 0]]] }); },

    sable: () => { const S = '#c98f72|s', V = '#3b1f43', D = '#1d1b22', P = '#5a3a62|l', G = '#c59b27|m', I = '#c9ced8|m', Z = '#3a2630|l';
      const dagger = [['e', [[[-.05, 0], [.08, 0], [.1, .2], [.05, .28], [.11, .42], [.06, .5], [.08, .66], [0, .86], [-.07, .6], [-.05, .3]], .04], I, [0, -.57, .1], [PI / 2, 0, 0]], ['b', [.26, .07, .07], G, [0, -.57, .07]], ['c', [.045, .045, .28, 8], V, [0, -.57, -.08], [PI / 2, 0, 0]], ['o', [.07], G, [0, -.57, -.25]]];
      return base({ h: 3.45, shoulder: [.44, .78],
        pelvis: [...hips(D, Z), ['o', [.07], G, [0, .08, .2], [0, 0, 0], [1, 1, .4]], ['b', [.18, .2, .13], Z, [.28, -.04, .14], [0, .5, 0]], ['e', [[[-.14, 0], [.14, 0], [.12, -.5], [.02, -.42], [-.06, -.72], [-.16, -.46]], .04], V, [-.14, 0, .21]], ['e', [[[-.24, 0], [.24, 0], [.32, -.8], [.14, -.62], [.02, -.9], [-.14, -.6], [-.3, -.72]], .04], V, [0, 0, -.24]]],
        chest: [...torso(P, .92), ['b', [.07, .9, .03], Z, [0, .45, .29], [0, 0, .6]], ['b', [.07, .9, .03], Z, [0, .45, .295], [0, 0, -.6]], ['o', [.065], G, [0, .46, .33], [0, 0, 0], [1, 1, .4]], fur(V, .94, .2, .09), ['e', [[[-.3, 0], [.3, 0], [0, -.34]], .04], V, [0, .98, .28], [-.22, 0, 0]]],
        head: [...head(S), ['s', [.262, 16, 12], D, [0, .24, .0], [0, 0, 0], [.95, .7, .94]], ['s', [.34, 18, 14], V, [0, .4, -.09], [-.12, 0, 0], [1.02, 1.06, .98]], ['k', [.18, .4, 8], V, [0, .66, -.22], [-.75, 0, 0]], ['t', [.262, .045, 22], V, [0, .36, .13], [.05, 0, 0], [1, 1.14, 1]]],
        thigh: thigh(D, .95), shin: [...shin(D, Z, Z, .95), ['s', [.11, 12, 8], P, [0, -.03, .08], [0, 0, 0], [1, 1.25, .7]]], upperL: [...upper(D, .95), ...pauldron(1, P, G, .92)], upperR: [...upper(D, .95), ...pauldron(-1, P, G, .92)], foreL: [...fore(D, P, Z), ...dagger], foreR: [...fore(D, P, Z), ...dagger],
        cape: cape(V, D, .6, 3, .42) }); },

    kiri: () => { const S = '#d9a074|s', T = '#1b6b73', D = '#175058', W = '#ebf5f6', P = '#bfe0e2', H = '#17131a', I = '#c4d2da|m', Y = '#b8975a|m', B = '#d8d2c2|l', L = '#4a3424|l';
      const moon = [['e', [[[0, -.14], [.34, -.02], [.56, .28], [.6, .66], [.44, .42], [.2, .18], [0, .1]], .045], I, [0, -.57, .2], [PI / 2, 0, 0]], ['e', [[[0, -.14], [-.2, -.24], [-.3, -.48], [-.08, -.34], [.04, -.26]], .045], I, [0, -.57, .06], [PI / 2, 0, 0]], ['c', [.05, .05, .34, 8], L, [0, -.57, .06], [PI / 2, 0, 0]]];
      return base({ h: 3.45, shoulder: [.43, .78],
        pelvis: [...hips(T, L), ['o', [.09], Y, [0, .08, .22], [0, 0, 0], [1, 1, .4]], ['e', [[[-.13, 0], [.13, 0], [.16, -.86], [.02, -.74], [-.12, -.92]], .04], P, [.06, 0, .21]], ...[1, -1].map(k => ['e', [[[-.11, 0], [.11, 0], [.2, -.55], [-.04, -.62]], .035], T, [k * .25, .02, -.06], [0, k * 1.2, k * .12]])],
        chest: [...torso(T, .88), ['b', [.07, .62, .03], W, [.09, .6, .28], [-.1, 0, .42]], ['b', [.07, .5, .03], W, [-.11, .66, .28], [-.1, 0, -.5]], fur(W, .95, .19, .11), ['s', [.13, 12, 9], W, [.06, .9, .2], [0, 0, 0], [1.3, .8, .8]], ['t', [.29, .02, 20], Y, [0, .17, 0], [PI / 2, 0, 0], [1, .7, 1]]],
        head: [...head(S, '#2a1810', H), ['s', [.29, 18, 14], H, [0, .39, -.05], [0, 0, 0], [1.02, .98, 1.02]], ['s', [.1, 10, 8], H, [.17, .46, .17], [0, 0, .6], [1.2, .6, .9]], ['s', [.1, 10, 8], H, [-.16, .47, .17], [0, 0, -.7], [1.2, .6, .9]], ...[1, -1].map(k => ['k', [.05, .42, 6], H, [k * .25, .2, .07], [PI, 0, k * .12]]), ['s', [.13, 12, 9], H, [0, .7, -.12]], ['t', [.09, .03, 14], '#2a9c8c', [0, .66, -.14], [.6, 0, 0]], ['a', [[[.02, -.85], [.1, -.6], [.17, -.25], [.13, .02], [.06, .12]], 10], H, [0, .66, -.34], [.75, 0, 0]]],
        thigh: thigh(D, 1.12), shin: [...shin(B, L, T, .85), ...[-.14, -.3, -.46].map(y => ['t', [.12, .018, 12], '#b9b2a0|l', [0, y, 0], [PI / 2 + .12, 0, 0]])], upperL: [...upper(S, .85), ['t', [.12, .035, 14], T, [0, -.2, 0], [PI / 2, 0, 0]]], upperR: upper(S, .85), foreL: [...fore(B, T, S, .85), ...moon], foreR: [...fore(B, T, S, .85), ...moon],
        cape: cape(P, W, .3, 4, .4) }); },

    ignara: () => { const S = '#7a4634|s', A = '#2a2426|m', D = '#1e1a1a', O = '#e25822|g', Y = '#d98a06|g', F = '#c2300a|g', G = '#b08a4a|m';
      const panel = (w, len, p, q) => [['e', [[[-w, 0], [w, 0], [w * 1.25, -len * .78], [0, -len], [-w * 1.25, -len * .78]], .045], D, p, q], ['e', [[[-w * 1.2, 0], [w * 1.2, 0], [0, -len * .26]], .05], O, [p[0], p[1] - len * .76, p[2]], q]];
      return base({ staff: true,
        pelvis: [...hips(A, G), ...panel(.17, 1.45, [0, .02, .22], [-.1, 0, 0]), ...panel(.24, 1.4, [0, .02, -.24], [.12, 0, 0]), ...[1, -1].flatMap(k => panel(.14, 1.3, [k * .3, .02, 0], [0, k * 1.57, k * .14]))],
        chest: [...torso(A, .92), ['a', [[[.355, .42], [.44, .66], [.4, .83]], 16], D, [0, 0, .006], [0, 0, 0], [.95, 1, .7]], ['o', [.11], Y, [0, .68, .31], [0, 0, 0], [1, 1.3, .45]], ['o', [.07], F, [0, .34, .25], [0, 0, 0], [1, 1.3, .45]], fur(G, .94, .19, .035), ...[1, -1].flatMap(k => [['b', [.035, .34, .02], F, [k * .14, .56, .3], [0, 0, k * -.6]], ['b', [.04, .46, .03], G, [k * .2, .4, .26], [0, 0, k * -.25]]])],
        head: [...head(S), ['s', [.285, 16, 12], '#c2480a|g', [0, .42, -.06]], ['k', [.19, .72, 8], F, [0, .88, -.08], [-.14, 0, 0]], ...[0, 1, 2, 3, 4, 5, 6].map(i => { const a = -1.5 + i * .5; return ['k', [.085, .34 + (i % 3) * .1, 6], i % 2 ? '#d9700a|g' : F, [Math.sin(a) * .26, .5 + Math.cos(a) * .2, -.14 - (i % 2) * .08], [-.5 - (i % 3) * .2, 0, -a * .8]]; }), ['k', [.13, .54, 8], F, [.17, .74, -.08], [-.12, 0, -.5]], ['k', [.13, .54, 8], F, [-.17, .74, -.08], [-.12, 0, .5]], ['k', [.1, .5, 7], Y, [.03, .8, .06], [.12, 0, -.1]], ['k', [.07, .36, 7], Y, [.15, .66, .08], [.1, 0, -.42]], ['k', [.07, .36, 7], Y, [-.15, .66, .08], [.1, 0, .42]], ['k', [.1, .42, 7], F, [0, .66, -.3], [-.8, 0, 0]]],
        thigh: thigh(D, .85), shin: [...shin(D, A, G, .9), ['o', [.07], F, [0, -.05, .12], [0, 0, 0], [1, 1.4, .5]]], upperL: [...upper(A, .9), ...pauldron(1, A, G, 1.05), ['k', [.09, .3, 4], D, [.18, .24, 0], [0, 0, -.7]]], upperR: [...upper(A, .9), ...pauldron(-1, A, G, 1.05), ['k', [.09, .3, 4], D, [-.18, .24, 0], [0, 0, .7]]], foreL: [...fore(A, G, S, .9), ...flame([0, -.76, .06])], foreR: [...fore(A, G, S, .9), ...flame([0, -.76, .06], 1.15)] }); },

    nivara: () => { const S = '#c2d8ee|s', B = '#2d5b88', N = '#162642', W = '#eaf4fc', H = '#e6f0f8', I = '#8fdcff|g', C = '#bfe6ff|m', Z = '#22416a|l';
      return base({ staff: true,
        pelvis: [...hips(B, C), ...robe(N, I, .56, -1.5), ...[1, -1].map(k => ['e', [[[-.13, 0], [.13, 0], [.36, -1.34], [-.02, -1.46]], .045], W, [k * .27, .06, -.02], [0, k * 1.0, k * .08]]), ['e', [[[-.11, 0], [.11, 0], [.17, -.98], [0, -1.16], [-.17, -.98]], .045], W, [0, -.02, .33], [-.16, 0, 0]], ['o', [.1], C, [0, -.5, .47], [0, 0, 0], [.7, 1.8, .4]]],
        chest: [...torso(B, .9), ['b', [.12, .6, .03], W, [0, .42, .27], [-.12, 0, 0]], ['a', [[[.52, .6], [.46, .82], [.22, 1.0]], 20], B, [0, 0, -.02], [0, 0, 0], [1, 1, .76]], fur(W, .93, .24, .11), fur(W, .62, .5, .045), ['o', [.09], I, [0, .76, .39], [0, 0, 0], [1, 1.5, .5]]],
        head: [...head(S), ...ears(S), ['s', [.29, 18, 14], H, [0, .39, -.06]], ['s', [.11, 10, 8], H, [.2, .26, .09], [0, 0, 0], [.8, 2.1, .9]], ['s', [.11, 10, 8], H, [-.2, .26, .09], [0, 0, 0], [.8, 2.1, .9]], ...[0, 1, 2, 3, 4, 5].map(i => ['s', [.14 - i * .012, 10, 8], H, [(i % 2 - .5) * .05, .12 - i * .16, -.34 - i * .015]]), ['t', [.265, .018, 24], C, [0, .5, 0], [PI / 2 - .15, 0, 0]], ['o', [.05], I, [0, .53, .27]]],
        thigh: thigh(N, .85), shin: shin(N, Z, C, .9), upperL: upper(W, .95), upperR: upper(W, .95), foreL: fore(N, C, S, .9), foreR: fore(N, C, S, .9),
        held: [['c', [.038, .045, 2.9, 8], C, [0, .3, 0]], ['c', [.055, .055, .4, 8], Z, [0, .02, 0]], ['o', [.2], I, [0, 2.12, 0], [0, 0, 0], [.6, 2.4, .4]], ...[1, -1].flatMap(k => [['o', [.09], C, [k * .2, 1.86, 0], [0, 0, k * -.7], [.7, 2.6, .6]], ['o', [.07], I, [k * .17, 1.62, 0], [0, 0, k * -1.0], [.7, 2.2, .6]]]), ['t', [.12, .03, 14], C, [0, 1.66, 0], [PI / 2, 0, 0]], ['o', [.08], I, [0, -1.22, 0], [0, 0, 0], [1, 2.6, 1]]],
        cape: cape(C, W, .74, 3, .5) }); },

    rafe: () => { const S = '#d49a70|s', C = '#6e4a32', K = '#563825|l', B = '#3a2618|l', R = '#8e2323', W = '#e8dcc0', I = '#8a9098|m', G = '#d4a359|m', H = '#3a2416', P = '#33302e';
      const gun = [['b', [.12, .22, .15], B, [0, -.6, .0], [.4, 0, 0]], ['b', [.14, .24, .2], G, [0, -.76, .12]], ['c', [.09, .09, .17, 6], I, [0, -.8, .13]], ['c', [.062, .062, .6, 10], I, [0, -1.14, .16]], ['c', [.076, .076, .08, 10], G, [0, -1.4, .16]], ['b', [.07, .42, .06], K, [0, -1.02, .07]], ['b', [.03, .08, .07], I, [0, -.67, .25], [.5, 0, 0]], ['s', [.032, 8, 6], '#ffb347|g', [0, -1.46, .16]]];
      const tail = (p, q, pts) => ['e', [pts, .045], C, p, q];
      return base({ h: 3.65,
        pelvis: [...hips(P, B, 1.05), ['b', [.16, .14, .04], G, [0, .08, .22]], ...[1, -1].map(k => ['b', [.12, .42, .24], B, [k * .31, -.22, .04], [0, 0, k * .12]]), ...[1, -1].map(k => tail([k * .25, .08, .1], [-.05, k * .95, k * .09], [[-.11, 0], [.11, 0], [.2, -1.12], [.04, -1.0], [-.08, -1.2]])), tail([0, .08, -.26], [.13, 0, 0], [[-.3, 0], [.3, 0], [.38, -1.14], [.16, -1.02], [.02, -1.22], [-.2, -1.0], [-.36, -1.12]])],
        chest: [...torso(W, .96), ['a', [[[.27, .0], [.36, .4], [.45, .67], [.4, .86], [.23, .96]], 18], C, [0, 0, -.03], [0, 0, 0], [1.06, 1, .72]], ...[1, -1].map(k => ['e', [[[0, 0], [k * .2, -.06], [k * .02, -.46]], .04], K, [k * .07, .9, .31], [-.14, 0, 0]]), ...[.14, .3, .46].map(y => ['s', [.026, 8, 6], G, [0, y, .31]]), ['b', [.13, .92, .04], B, [0, .46, .335], [0, 0, -.62]], ...[0, 1, 2, 3, 4].map(i => ['c', [.028, .028, .13, 8], G, [-.2 + i * .098, .2 + i * .135, .368], [0, 0, -.62]]), fur(R, .95, .19, .08), ['k', [.19, .34, 4], R, [0, .83, .26], [PI + .28, 0, 0]]],
        head: [...head(S, '#3a2a18', H), ['s', [.27, 14, 10], H, [0, .34, -.08], [0, 0, 0], [1.05, .96, .98]], ...[1, -1].map(k => ['s', [.09, 10, 8], H, [k * .23, .22, -.04], [0, 0, 0], [.7, 1.8, 1]]), ['c', [.56, .56, .035, 32], C, [0, .52, 0], [.09, 0, 0]], ['t', [.54, .032, 32], K, [0, .52, 0], [PI / 2 + .09, 0, 0]], ['a', [[[.3, 0], [.27, .2], [.21, .3], [.11, .27], [0, .25]], 22], C, [0, .52, 0], [.06, 0, 0]], ['t', [.29, .032, 28], B, [0, .59, 0], [PI / 2 + .06, 0, 0]]],
        thigh: thigh(P), shin: [...shin(P, K, B), fur(K, -.3, .15, .045), ['o', [.055], G, [0, -.76, -.2], [0, 0, 0], [1, 1, .4]]], upperL: upper(C, 1.05), upperR: upper(C, 1.05), foreL: [...fore(C, K, B, 1.05), ...gun], foreR: [...fore(C, K, B, 1.05), ...gun] }); },

    wrenna: () => { const S = '#dda67c|s', G = '#2e5a35', M = '#54843a', K = '#563923|l', B = '#7a5030|l', Z = '#c67c41|m', H = '#4f6e30', W = '#8a5a30|l', C = '#e8dcc0';
      return base({ h: 3.5, shoulder: [.43, .78],
        pelvis: [...hips(K, B), ['o', [.07], Z, [0, .08, .21], [0, 0, 0], [1, 1, .4]], ...[0, 1, 2, 3].map(i => { const a = i * PI / 2; return ['e', [[[-.15, 0], [.15, 0], [.09, -.45], [0, -.66], [-.09, -.45]], .04], i % 2 ? G : M, [Math.sin(a) * .26, .02, Math.cos(a) * .21], [-Math.cos(a) * .14, a, 0]]; }), ['b', [.16, .2, .13], B, [.3, -.06, .08], [0, .6, 0]]],
        chest: [...torso(M, .9), ['a', [[[.24, .02], [.32, .34], [.4, .6]], 16], K, [0, 0, .004], [0, 0, 0], [.94, 1, .67]], ['b', [.07, .92, .03], B, [0, .46, .3], [0, 0, .62]], fur(G, .94, .21, .1), ['e', [[[-.32, 0], [.32, 0], [.06, -.3]], .045], G, [0, .98, .28], [-.2, 0, 0]], ['o', [.055], Z, [.22, .86, .33], [0, 0, 0], [1, 1, .4]], ['c', [.13, .1, .78, 12], K, [-.18, .52, -.38], [0, 0, .42]], ...[0, 1, 2, 3].flatMap(i => { const x = -.34 - (i % 2) * .1, z = -.36 - (i > 1 ? .08 : 0); return [['c', [.014, .014, .34, 6], W, [x, 1.0, z], [0, 0, .42]], ['k', [.05, .18, 4], C, [x - .07, 1.17, z], [0, 0, .42]]]; })],
        head: [...head(S), ...ears(S), ['s', [.29, 18, 14], H, [0, .39, -.06], [0, 0, 0], [1.01, .98, 1.01]], ['s', [.12, 10, 8], H, [.1, .55, .15], [0, 0, .4], [1.5, .6, 1]], ['s', [.12, 10, 8], H, [-.12, .54, .15], [0, 0, -.5], [1.4, .6, 1]], ...[0, 1, 2, 3, 4].map(i => ['s', [.1 - i * .008, 10, 8], H, [.2 + (i % 2) * .025, .18 - i * .13, .08 + i * .02]]), ...[0, 1, 2, 3].map(i => ['s', [.12 - i * .012, 10, 8], H, [0, .2 - i * .15, -.3 - i * .02]])],
        thigh: thigh('#2a3a26', .9), shin: [...shin('#2a3a26', K, Z, .94), ['s', [.11, 12, 8], M, [0, -.04, .08], [0, 0, 0], [1, 1.3, .7]]], upperL: [...upper(M, .9), ...pauldron(1, B, Z, .9)], upperR: [...upper(M, .9), ...pauldron(-1, B, Z, .9)], foreR: fore(S, K, B, .9),
        foreL: [...fore(S, K, B, .9), ...[1, -1].flatMap(k => [['c', [.045, .034, .66, 8], W, [0, -.66, k * .32], [PI / 2 + k * .24, 0, 0]], ['c', [.034, .018, .52, 8], W, [0, -.48, k * .82], [PI / 2 + k * .62, 0, 0]], ['k', [.05, .2, 6], Z, [0, -.34, k * 1.05], [k * PI / 2, 0, 0]], ['o', [.06], Z, [0, -.66, k * .3], [0, 0, 0], [.6, .6, 2]]]), ['c', [.008, .008, 2.06, 4], C, [0, -.34, 0], [PI / 2, 0, 0]], ['b', [.09, .16, .2], K, [0, -.57, 0]]],
        cape: cape(G, M, .7, 3, .48) }); },

    tallow: () => { const S = '#c79570|s', U = '#4e3629', K = '#6a4a34|l', W = '#f2e9d8', A = '#d9822b|g', G = '#c8a04a|m', O = '#4b4a34', B = '#3a2618|l', H = '#8a6a48';
      const ring = (r, q) => ['t', [r, .028, 24], G, [0, -1.02, .14], q];
      const bow = [['b', [.14, .86, .13], U + '|l', [0, -.86, .06]], ['b', [.1, .3, .2], B, [0, -.5, -.02], [.4, 0, 0]], ['b', [.09, .5, .05], G, [0, -.98, .14]], ring(.34, [PI / 2, 0, 0]), ring(.27, [PI / 2, .7, 0]), ring(.27, [PI / 2, -.7, 0]), ...[1, -1].map(k => ['b', [.5, .06, .06], G, [k * .24, -1.16, .12], [0, 0, k * .32]]), ['c', [.008, .008, .9, 4], W, [0, -1.0, .13], [0, 0, PI / 2]], ['o', [.11], A, [0, -.9, .2]], ['c', [.022, .022, .4, 6], W, [0, -1.34, .18]], ['o', [.065], A, [0, -1.6, .18], [0, 0, 0], [.7, 2, .7]]];
      return base({ h: 3.6,
        pelvis: [...hips(O, B, 1.02), ['o', [.07], G, [0, .08, .22], [0, 0, 0], [1, 1, .4]], ...[1, -1].map(k => ['b', [.18, .24, .15], K, [k * .3, -.08, .12], [0, k * .5, 0]]), ...[.1, .19].map(x => ['c', [.028, .028, .2, 8], '#dff0ee|g', [x, -.18, .25]]), ...[1, -1].map(k => ['e', [[[-.13, 0], [.13, 0], [.2, -.78], [.04, -.66], [-.1, -.86]], .04], W, [k * .24, .02, -.05], [0, k * 1.1, k * .1]])],
        chest: [...torso(W, .94), ['b', [.08, .94, .03], B, [0, .46, .3], [0, 0, .62]], ['b', [.08, .94, .03], B, [0, .46, .305], [0, 0, -.62]], ['a', [[[.54, .5], [.46, .8], [.22, 1.02]], 20], U, [0, 0, -.02], [0, 0, 0], [1, 1, .76]], ...[-.34, -.12, .12, .34].map((x, i) => ['e', [[[-.1, 0], [.1, 0], [0, -.2 - (i % 2) * .08]], .03], U, [x, .52, .34 - Math.abs(x) * .2]]), fur(H, .94, .22, .09), ['c', [.085, .085, .03, 16], G, [.22, .74, .39], [PI / 2 - .2, 0, 0]], ['c', [.06, .06, .035, 16], W, [.22, .74, .4], [PI / 2 - .2, 0, 0]]],
        head: [...head(S), ['s', [.262, 16, 12], W, [0, .215, .0], [0, 0, 0], [.97, .76, .95]], ['s', [.27, 14, 10], U, [0, .36, -.08], [0, 0, 0], [1.02, .95, .96]], ['c', [.6, .6, .035, 32], U, [0, .51, 0], [.08, 0, .05]], ['a', [[[.29, 0], [.27, .16], [.2, .25], [0, .23]], 22], U, [0, .51, 0], [.05, 0, .05]], ['t', [.285, .032, 28], B, [0, .56, 0], [PI / 2 + .05, 0, 0]]],
        thigh: thigh(O, .98), shin: [...shin(O, K, B, 1.0), fur(B, -.32, .15, .04)], upperL: upper(W, 1.0), upperR: upper(W, 1.0), foreL: fore(W, K, B, 1.0), foreR: [...fore(W, K, B, 1.0), ...bow],
        cape: cape(U, H, .72, 3, .4) }); }
  };
})();

const _hg = {}, _faces = {};
let FACE = null;
/* Outline geometry needs normals shared by every corner at the same spot, or the line breaks at edges. */
function smooth(geo) {
  if (geo.attributes.onorm) return geo;
  const p = geo.attributes.position, n = geo.attributes.normal, sum = new Map(), key = i => `${Math.round(p.getX(i) * 500)},${Math.round(p.getY(i) * 500)},${Math.round(p.getZ(i) * 500)}`, out = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const k = key(i), v = sum.get(k) || sum.set(k, new THREE.Vector3()).get(k); v.x += n.getX(i); v.y += n.getY(i); v.z += n.getZ(i); }
  for (let i = 0; i < p.count; i++) { const v = sum.get(key(i)), L = v.length() || 1; out.set([v.x / L, v.y / L, v.z / L], i * 3); }
  geo.setAttribute('onorm', new THREE.BufferAttribute(out, 3)); return geo;
}
/* The front of the skull, with the painting projected straight on to it. */
function facePatch() {
  const r = .274, g = new THREE.SphereGeometry(r, 24, 20, Math.PI / 2 - 1.15, 2.3, .72, 1.78); g.scale(.92, 1.08, .97);
  const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / .45 + .5, (p.getY(i) + .005) / .48 + .5); return g;
}
function faceMat(id) {
  if (_faces[id]) return _faces[id].clone();
  const t = new THREE.TextureLoader().load(`art/${id}-skin.webp`, () => { for (const m of t.users) m.visible = true; t.users.length = 0; }); t.encoding = THREE.sRGBEncoding;
  const m = new THREE.MeshLambertMaterial({ map: t, emissiveMap: t, emissive: 0x555555, color: 0x999999, transparent: true, depthWrite: false }); t.users = [m]; m.visible = false; _faces[id] = m;
  const c = m.clone(); c.visible = false; t.users.push(c); return c;
}
const MIRROR = { upperR: 'upperL', foreR: 'foreL' };
/* What poseRig needs to know about how a hero fights. */
const heroTraits = id => ({ ranged: HEROES[id].base.rng > 5, big: id === 'gorrun', two: id === 'rafe', bow: id === 'wrenna', dual: id === 'sable' || id === 'kiri', xbow: id === 'tallow' });
function heroRig(id, tint) {
  const own = globalThis.Sculpts && Sculpts.rig(id, tint); if (own) return own;
  const key = tint ? id + tint : id, D = _hg[key] || (_hg[key] = (() => {
    const m = HERO_MODELS[id](), g = {};
    for (const k of ['pelvis', 'chest', 'head', 'thigh', 'shin', 'upperL', 'upperR', 'foreL', 'foreR', 'held']) if (m[k]) g[k] = build(m[k] === 'mirror' ? mirrorRows(m[MIRROR[k]]) : m[k], tint);
    g.cape = (m.cape || []).map(rows => build(rows, tint)); return { m, g };
  })());
  const { m, g } = D, mat = GFX.material(0x9fc4ff, .3, true), ink = GFX.ink(), root = new THREE.Group(), tilt = new THREE.Group(); root.add(tilt); tilt.scale.setScalar(m.scale);
  const part = (geo, parent, x = 0, y = 0, z = 0) => { const o = geo ? new THREE.Mesh(geo, mat) : new THREE.Group(); o.position.set(x, y, z); parent.add(o); if (geo) { const line = new THREE.Mesh(smooth(geo), ink); line.userData.ink = 1; o.add(line); } return o; };
  const pelvis = part(g.pelvis, tilt, 0, m.hip), chest = part(g.chest, pelvis, 0, .1), head = part(g.head, chest, 0, m.neck);
  let face = null; if (id !== 'gorrun') { head.scale.setScalar(1.12); face = new THREE.Mesh(FACE || (FACE = facePatch()), faceMat(id)); face.position.set(0, .31, 0); face.userData.ink = 1; head.add(face); }
  const leg = k => { const t = part(g.thigh, pelvis, k * m.hipX, -.02), s = part(g.shin, t, 0, -.8 + (m.hip < 1.5 ? .12 : 0)); return [t, s]; };
  const arm = (k, u, f) => { const a = part(g[u], chest, k * m.shoulder[0], m.shoulder[1]), b = part(g[f], a, 0, -.56); return [a, b]; };
  const [lL, sL] = leg(1), [lR, sR] = leg(-1), [aL, fL] = arm(1, 'upperL', 'foreL'), [aR, fR] = arm(-1, 'upperR', 'foreR');
  const held = g.held ? part(g.held, fR, 0, -.57, .02) : null;
  let at = chest, y = .84; const capes = g.cape.map((geo, i) => { at = part(geo, at, 0, y, i ? 0 : -.34); geo.computeBoundingBox(); y = geo.boundingBox.min.y + .03; return at; });
  return { id, ink, face, root, tilt, pelvis, chest, head, lL, lR, sL, sR, aL, aR, fL, fR, held, capes, mat, h: m.h, hip: m.hip, staff: !!m.staff, ...heroTraits(id) };
}

/* Standing still, per hero: arms as [shoulder pitch, elbow, spread], legs wide and bent, hips turned. */
const STANCE = {
  gorrun: { l: [-.35, -.6, .34], r: [-.35, -.6, -.34], wide: .1, lean: .1 },
  liora: { l: [-.15, -.35, .55], wide: .06, turn: .2 },
  drexa: { l: [.05, -.4, .34], r: [-.35, -2.15, -.3], wide: .17, turn: .25 },
  tavrik: { l: [-.3, -.8, .22], r: [-.2, -1.38, -.3], wide: .13, turn: -.2 },
  sable: { l: [-.35, -.65, .62], r: [-.35, -.65, -.62], wide: .3, bend: .42, lean: .2 },
  kiri: { l: [-.5, -1.0, .6], r: [-.2, -.55, -.55], wide: .28, bend: .34, lean: .12, turn: .25 },
  ignara: { l: [-.55, -1.3, .5], r: [-.2, -.55, -.62], wide: .15, turn: .2 },
  nivara: { l: [.02, -.25, .26], turn: .12 },
  rafe: { l: [-.55, -1.9, .42], r: [-1.35, -.18, -.3], wide: .15, turn: .28 },
  wrenna: { l: [-.3, -.6, .52], r: [-.5, -1.25, .3], wide: .13, turn: .3 },
  tallow: { wide: .15, bend: .14, turn: .25 }
};
/* A sculpted arm was not made hanging straight down: straighten it (at.upper, at.fore), then bend it like any other. */
const _a = new THREE.Quaternion(), _b = new THREE.Quaternion();
function bendArm(arm, fore, at, x, z, elbow) {
  _a.setFromEuler(_e.set(x, 0, z)); _b.copy(_a).multiply(fore.quaternion.setFromEuler(_e.set(elbow, 0, 0))); arm.quaternion.copy(_a).multiply(at.upper);
  fore.quaternion.copy(arm.quaternion).invert().multiply(_b).multiply(at.fore);
}
/* Pose a rig. w = walk cycle phase, mv = moving 0..1, an = {k,q} action progress 0..1, t = time */
function poseRig(r, w, mv, an, t) {
  const s = Math.sin(w), c = Math.cos(w), br = Math.sin(t * 2.2), still = 1 - mv;
  r.lL.rotation.set(-s * .72 * mv - .03 * still, 0, .05); r.lR.rotation.set(s * .72 * mv - .03 * still, 0, -.05);
  r.sL.rotation.x = Math.max(0, c) * 1.15 * mv + .06; r.sR.rotation.x = Math.max(0, -c) * 1.15 * mv + .06;
  r.pelvis.position.y = r.hip + (Math.abs(c) * .09 - .03) * mv + br * .014 * still; r.pelvis.rotation.set(0, s * .1 * mv, 0);
  let aim = .05 + (r.staff ? .1 : .5) * mv; /* how far a spear tips forward */
  let lean = .14 * mv, twist = -s * .2 * mv, nod = -.08 * mv;
  let lx = s * .6 * mv + br * .03 * still, rx = -s * .6 * mv - br * .03 * still, lz = .14, rz = -.14, le = -.28 - .4 * mv, re = -.28 - .4 * mv;
  if (r.big) { lz = .24; rz = -.24; }
  if (r.two) { lx = lx * .5 - .12; rx = rx * .5 - .12; le = re = -.75; }
  if (r.staff) { rx = -s * .2 * mv - .12; re = -.85; rz = -.2; }
  if (r.bow) { lx = s * .25 * mv - .1; le = -.3; lz = .24; }
  if (r.xbow) { rx = -.5 - s * .08 * mv; re = -1.0; rz = .06; lx = -.85; le = -.75; lz = -.34; }
  if (r.dual) { lz = .3; rz = -.3; le = re = -.55 - .2 * mv; lx += .25 * mv; rx += .25 * mv; lean += .12 * mv; }
  const S = STANCE[r.id];
  if (S) {
    const k = still, to = (a, b) => b === undefined ? a : a + (b - a) * k;
    lx = to(lx, S.l && S.l[0]); le = to(le, S.l && S.l[1]); lz = to(lz, S.l && S.l[2]); rx = to(rx, S.r && S.r[0]); re = to(re, S.r && S.r[1]); rz = to(rz, S.r && S.r[2]); lean += (S.lean || 0) * k;
    const wide = (S.wide || 0) * k, bend = (S.bend || 0) * k;
    r.lL.rotation.z += wide; r.lR.rotation.z -= wide; r.lL.rotation.x -= bend; r.lR.rotation.x -= bend * .6; r.sL.rotation.x += bend * 2; r.sR.rotation.x += bend * 1.3;
    r.pelvis.position.y -= 1.45 * (1 - Math.cos(bend)) + 1.4 * (1 - Math.cos(wide)); r.pelvis.rotation.y += (S.turn || 0) * k; twist -= (S.turn || 0) * .5 * k;
  }
  if (an) {
    const q = an.q, wind = Math.min(1, q / .32), hit = q < .32 ? 0 : 1 - (1 - (q - .32) / .68) ** 3, back = q > .7 ? (q - .7) / .3 : 0, e = 1 - (1 - (q < .32 ? wind : 1 - (q - .32) / .68)) ** 3, mix = (a, b, k) => a + (b - a) * k;
    if (an.k === 'atk') {
      if (r.bow) { lx = mix(lx, -1.55, e); le = mix(le, -.05, e); lz = mix(lz, .05, e); rx = mix(rx, -1.3, e); re = mix(re, -1.9, e); rz = mix(rz, .25, e); twist = -.75 * e; }
      else if (r.two) { const k = Math.min(1, e * 1.3), kick = q > .32 && q < .55 ? .22 : 0; lx = mix(lx, -1.52 - kick, k); rx = mix(rx, -1.52 - kick, k); le = mix(le, -.08, k); re = mix(re, -.08, k); lz = mix(lz, -.04, k); rz = mix(rz, .04, k); }
      else if (r.xbow) { rx = mix(rx, -1.45, e); re = mix(re, -.12, e); lx = mix(lx, -1.35, e); le = mix(le, -.45, e); lz = mix(lz, -.42, e); twist = -.15 * e; }
      else if (r.staff) { rx = mix(rx, -1.35, e); re = mix(re, -.3, e); lx = mix(lx, .4, e); twist = .35 * e; lean += .12 * e; aim = mix(.05, .5, e); }
      else {
        /* Wind up over the shoulder, then cut across. */
        const up = q < .32 ? wind : 1; rx = q < .32 ? mix(rx, -2.55, up) : mix(mix(-2.55, -.35, hit), rx, back); re = q < .32 ? mix(re, -1.2, up) : mix(mix(-1.2, -.15, hit), re, back); rz = q < .32 ? mix(rz, -.7, up) : mix(mix(-.7, .25, hit), rz, back);
        twist = q < .32 ? -.75 * wind : mix(mix(-.75, .8, hit), 0, back); lean += q < .32 ? -.1 * wind : mix(.3 * hit, 0, back); lx = mix(lx, .55, e); le = mix(le, -.9, e);
        aim = q < .32 ? mix(aim, 1.15, wind) : mix(mix(1.15, 1.5, hit), aim, back);
        if (r.big || r.dual) { lx = rx; le = re; lz = -rz; twist *= r.dual ? .6 : .3; }
      }
    } else { lx = mix(lx, -2.5, e); le = mix(le, -.45, e); lz = mix(lz, .55, e); rx = mix(rx, r.staff ? -2.2 : -2.5, e); re = mix(re, -.45, e); rz = mix(rz, -.55, e); lean -= .16 * e; nod -= .22 * e; r.pelvis.position.y += .1 * e; }
  }
  r.chest.rotation.set(lean, twist, 0); r.chest.scale.setScalar(1 + br * .008 * still); r.head.rotation.set(nod - lean * .5, -twist * .65, 0);
  if (r.arms) { bendArm(r.aL, r.fL, r.arms.L, lx, lz, le); bendArm(r.aR, r.fR, r.arms.R, rx, rz, re); }
  else { const rest = r.rest || 0; r.aL.rotation.set(lx, 0, lz - rest); r.aR.rotation.set(rx, 0, rz + rest); r.fL.rotation.x = le; r.fR.rotation.x = re; }
  /* A spear keeps its own line whatever the arm does: upright at rest, at the enemy in a strike. */
  const line = (o, arm, fore, k) => o.quaternion.copy(r.pelvis.quaternion).multiply(r.chest.quaternion).multiply(arm.quaternion).multiply(fore.quaternion).invert().multiply(_q.setFromEuler(_e.set(aim, 0, k * .14 * (1 - Math.min(1, aim)))));
  if (r.spear) { if (r.held) line(r.held, r.aR, r.fR, 1); if (r.heldL) line(r.heldL, r.aL, r.fL, -1); }
  else if (r.held) r.held.rotation.set(-(rx + re + lean) * .85, 0, -rz * .8);
  r.capes.forEach((o, i) => o.rotation.x = (i ? .03 : .1) + (i ? .1 : .34) * mv + Math.sin(t * (2 + mv * 5) - i * .9) * (.035 + mv * .09) + (i ? 0 : -lean));
}
Object.assign(globalThis, { HERO_MODELS, heroTraits, heroRig, poseRig });
