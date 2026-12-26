/* Lanebreakers - every model is built here from simple shapes with painted vertices.
   A shape row is [kind, dims, colour, [x,y,z], [rx,ry,rz], [sx,sy,sz]]. Models face +z. */
'use strict';
const _cols = {};
const lin = c => _cols[c] || (_cols[c] = new THREE.Color(c).convertSRGBToLinear());
function shape(kind, d) {
  switch (kind) {
    case 'b': return new THREE.BoxGeometry(d[0], d[1], d[2]);
    case 's': return new THREE.SphereGeometry(d[0], d[1] || 12, d[2] || 9);
    case 'c': return new THREE.CylinderGeometry(d[0], d[1], d[2], d[3] || 10, 1, !!d[4]);
    case 'k': return new THREE.ConeGeometry(d[0], d[1], d[2] || 8);
    case 't': return new THREE.TorusGeometry(d[0], d[1], 6, d[2] || 14, d[3] || Math.PI * 2);
    case 'i': return new THREE.IcosahedronGeometry(d[0], d[1] || 0);
    case 'o': return new THREE.OctahedronGeometry(d[0], 0);
    case 'a': return new THREE.LatheGeometry(d[0].map(p => new THREE.Vector2(p[0], p[1])), d[1] || 16);
    case 'e': { const sh = new THREE.Shape(d[0].map(p => new THREE.Vector2(p[0], p[1]))); const g = new THREE.ExtrudeGeometry(sh, { depth: d[1], bevelEnabled: false }); g.translate(0, 0, -d[1] / 2); return g; }
    case 'r': case 'f': { const g = new THREE.IcosahedronGeometry(d[0], 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = Math.sin(x * 37.7 / d[0] + y * 91.3 / d[0] + z * 53.1 / d[0]) * 43758.5453, k = 1 + (n - Math.floor(n) - .5) * (kind === 'r' ? .42 : .3); p.setXYZ(i, x * k, y * k, z * k); } return g; }
  }
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
/* Surface of a colour, written after a bar: m metal, g glowing, s skin, l leather, t stone. [roughness, metal, glow] */
const SURF = { d: [.86, 0, 0], m: [.3, .82, 0], g: [.5, 0, 2.6], s: [.62, 0, 0], l: [.55, .08, 0], t: [.95, 0, 0] };
function build(rows) {
  const P = [], N = [], C = [], B = [];
  for (const [k, d, col, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]] of rows) {
    let g = shape(k, d); if (g.index) g = g.toNonIndexed(); if (k === 'i' || k === 'o' || k === 'r' || k === 'f') g.computeVertexNormals();
    _e.set(r[0], r[1], r[2]); _q.setFromEuler(_e); _v.set(p[0], p[1], p[2]); _s.set(s[0], s[1], s[2]); _m.compose(_v, _q, _s); g.applyMatrix4(_m);
    const a = g.attributes.position.array, n = g.attributes.normal.array, [hex, sf = 'd'] = col.split('|'), c = lin(hex), sv = SURF[sf];
    for (let i = 0; i < a.length; i += 3) { P.push(a[i], a[i + 1], a[i + 2]); N.push(n[i], n[i + 1], n[i + 2]); C.push(c.r, c.g, c.b); B.push(sv[0], sv[1], sv[2]); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('pbr', new THREE.Float32BufferAttribute(B, 3)); g.computeBoundingSphere(); return g;
}
const mirrorRows = rows => rows.map(([k, d, c, p = [0, 0, 0], r = [0, 0, 0], s]) => [k, d, c, [-p[0], p[1], p[2]], [r[0], -r[1], -r[2]], s]);

/* ---------- Minions, monsters, buildings ---------- */
const TEAM_COL = ['#2f7bff', '#f0412f'], TEAM_DARK = ['#174a9e', '#96231a'];
const minionRows = (sub, team) => { const C = TEAM_COL[team], D = TEAM_DARK[team], W = '#f1e4c8', I = '#ccd3d8'; const base = [['s', [.42, 10, 8], W, [0, 1.02, 0]], ['s', [.06, 6, 5], '#221a1a', [.15, 1.05, .37]], ['s', [.06, 6, 5], '#221a1a', [-.15, 1.05, .37]], ['c', [.3, .4, .55, 8], C, [0, .5, 0]], ['b', [.2, .22, .3], D, [.17, .11, .03]], ['b', [.2, .22, .3], D, [-.17, .11, .03]]];
  if (sub === 'melee') return [...base, ['s', [.45, 10, 6], C, [0, 1.12, -.03], [0, 0, 0], [1, .8, 1]], ['k', [.1, .35, 5], W, [0, 1.6, 0]], ['b', [.08, .08, .75], I, [-.45, .62, .35]], ['c', [.3, .3, .08, 10], D, [.42, .6, .22], [1.57, 0, 0]]];
  if (sub === 'ranged') return [...base, ['k', [.48, .75, 9], C, [0, 1.5, -.05], [-.15, 0, 0]], ['c', [.52, .52, .06, 12], D, [0, 1.18, 0]], ['c', [.04, .04, 1.1, 5], '#6d4a2c', [-.42, .75, .2]], ['o', [.17], team ? '#ffb199' : '#a9d0ff', [-.42, 1.4, .2]]];
  return [['b', [1, .5, 1.4], '#7a5532', [0, .6, 0]], ['b', [1.06, .16, 1.46], C, [0, .82, 0]], ['c', [.34, .34, .16, 12], D, [.58, .36, .42], [0, 0, 1.57]], ['c', [.34, .34, .16, 12], D, [-.58, .36, .42], [0, 0, 1.57]], ['c', [.34, .34, .16, 12], D, [.58, .36, -.42], [0, 0, 1.57]], ['c', [.34, .34, .16, 12], D, [-.58, .36, -.42], [0, 0, 1.57]], ['c', [.24, .32, 1.3, 10], '#4a5157', [0, 1.15, .4], [1.25, 0, 0]], ['t', [.26, .07, 12], C, [0, 1.33, .95], [-.3, 0, 0]]]; };
const MOB_ROWS = {
  brute: (a, b, g) => [['i', [.85, 1], a, [0, 1.35, 0], [0, .3, 0], [1.15, 1, .9]], ['i', [.5, 1], a, [0, 2.1, .4]], ['k', [.16, .75, 6], '#efe2c4', [.42, 2.5, .3], [0, 0, -.7]], ['k', [.16, .75, 6], '#efe2c4', [-.42, 2.5, .3], [0, 0, .7]], ['s', [.09], g, [.18, 2.15, .84]], ['s', [.09], g, [-.18, 2.15, .84]], ['i', [.42, 1], b, [1.12, 1, .35], [0, 0, 0], [.9, 1.5, .9]], ['i', [.42, 1], b, [-1.12, 1, .35], [0, 0, 0], [.9, 1.5, .9]], ['i', [.36], b, [.45, .4, 0], [0, 0, 0], [1, 1.2, 1]], ['i', [.36], b, [-.45, .4, 0], [0, 0, 0], [1, 1.2, 1]], ['k', [.2, .7, 6], g, [0, 2.1, -.7], [-.9, 0, 0]], ['k', [.24, .8, 6], g, [.3, 1.6, -.75], [-1.2, 0, 0]], ['k', [.24, .8, 6], g, [-.3, 1.6, -.75], [-1.2, 0, 0]]],
  beetle: () => [['s', [.85, 12, 8], '#5c6b57', [0, .75, -.1], [0, 0, 0], [1, .72, 1.15]], ['b', [.06, .1, 1.8], '#38442f', [0, 1.32, -.1]], ['i', [.3], '#a6b39c', [.4, 1.15, -.3]], ['i', [.34], '#a6b39c', [-.35, 1.18, .1]], ['s', [.4, 10, 8], '#3c4636', [0, .6, .95]], ['s', [.08], '#f6d64a', [.17, .72, 1.28]], ['s', [.08], '#f6d64a', [-.17, .72, 1.28]], ['k', [.13, .7, 6], '#d9ceb2', [0, .95, 1.35], [.9, 0, 0]], ...[-.5, 0, .5].flatMap(z => [['c', [.07, .05, .7, 5], '#2d3527', [.85, .35, z], [0, 0, .7]], ['c', [.07, .05, .7, 5], '#2d3527', [-.85, .35, z], [0, 0, -.7]]])],
  howler: () => [['s', [.5, 10, 8], '#8c8296', [0, .95, -.1], [0, 0, 0], [.9, .9, 1.6]], ['s', [.55, 10, 8], '#b9b0c2', [0, 1.1, .4], [0, 0, 0], [1, 1, .9]], ['s', [.36, 10, 8], '#8c8296', [0, 1.45, .85]], ['b', [.26, .22, .5], '#b9b0c2', [0, 1.35, 1.2]], ['s', [.07], '#2a2030', [0, 1.45, 1.45]], ['k', [.12, .4, 5], '#8c8296', [.2, 1.85, .75]], ['k', [.12, .4, 5], '#8c8296', [-.2, 1.85, .75]], ['s', [.06], '#ffe04a', [.15, 1.53, 1.16]], ['s', [.06], '#ffe04a', [-.15, 1.53, 1.16]], ...[[.28, .45], [-.28, .45], [.28, -.6], [-.28, -.6]].map(p => ['c', [.12, .09, .85, 6], '#6d6478', [p[0], .42, p[1]]]), ['k', [.18, .9, 6], '#b9b0c2', [0, 1.2, -1.15], [-2, 0, 0]]],
  wyrm: () => { const o = []; for (let i = 0; i < 9; i++) { const q = i / 8; o.push(['s', [.95 - q * .3, 10, 8], i % 2 ? '#1c9c9a' : '#2bbfb4', [Math.sin(q * 5) * .7, .5 + q * 2.6, -1.4 + q * 1.9 + Math.sin(q * 3) * .4]]); if (i > 1) o.push(['k', [.22, .9, 5], '#ff8f5a', [Math.sin(q * 5) * .7, 1.35 + q * 2.6, -1.9 + q * 1.9], [-.8, 0, 0]]); } o.push(['s', [.85, 12, 9], '#2bbfb4', [-.65, 3.6, 1.1], [0, 0, 0], [.95, .8, 1.25]], ['b', [.9, .24, 1.1], '#d6fff2', [-.65, 3.15, 1.5]], ['s', [.15], '#ffe04a', [-.25, 3.9, 1.8]], ['s', [.15], '#ffe04a', [-1.05, 3.9, 1.8]], ['k', [.26, 1.2, 5], '#ff8f5a', [0, 4.2, .6], [-.9, 0, -.6]], ['k', [.26, 1.2, 5], '#ff8f5a', [-1.3, 4.2, .6], [-.9, 0, .6]], ['t', [1.9, .3, 18], '#9be8df', [0, .12, -.6], [1.57, 0, 0]]); return o; },
  colossus: (t) => { const g = t === undefined ? '#c46be0' : TEAM_COL[t], a = '#6e6a80', b = '#4c485e'; return [['i', [1.5, 1], a, [0, 3, 0], [0, .4, 0], [1.2, 1, .85]], ['i', [.9], b, [0, 1.9, 0], [0, 0, 0], [1.1, .8, .9]], ['i', [.62, 1], a, [0, 4.3, .55]], ['s', [.14], g, [.24, 4.35, 1.12]], ['s', [.14], g, [-.24, 4.35, 1.12]], ['o', [.55], g, [0, 3.1, 1.2], [0, 0, 0], [.8, 1.3, .5]], ['i', [.75, 1], b, [1.95, 3.3, .1]], ['i', [.75, 1], b, [-1.95, 3.3, .1]], ['i', [.75, 1], a, [2.2, 1.7, .5], [0, 0, 0], [.95, 1.35, 1]], ['i', [.75, 1], a, [-2.2, 1.7, .5], [0, 0, 0], [.95, 1.35, 1]], ['i', [.65], b, [.75, .75, 0], [0, 0, 0], [1, 1.4, 1.1]], ['i', [.65], b, [-.75, .75, 0], [0, 0, 0], [1, 1.4, 1.1]], ['o', [.5], g, [.9, 4.5, -.5], [0, 0, -.5], [.6, 1.8, .6]], ['o', [.5], g, [-.9, 4.5, -.5], [0, 0, .5], [.6, 1.8, .6]], ['o', [.4], g, [0, 4.9, -.6], [-.4, 0, 0], [.6, 1.8, .6]]]; }
};
const turretRows = (team, tier) => { const C = TEAM_COL[team], S = team ? '#cbb9a4' : '#d9dbd3', D = team ? '#8d7868' : '#8e979c', h = 3.6 + tier * .5; return [['c', [1.75, 2, .6, 8], D, [0, .3, 0]], ['c', [1.15, 1.5, h, 8], S, [0, .6 + h / 2, 0]], ['c', [1.2, 1.2, .35, 8], C, [0, h * .55, 0]], ['c', [1.6, 1.15, .6, 8], D, [0, h + .7, 0]], ...[0, 1, 2, 3].map(i => ['b', [.42, .6, .42], S, [Math.cos(i * 1.571 + .785) * 1.25, h + 1.25, Math.sin(i * 1.571 + .785) * 1.25], [0, -i * 1.571 + .785, 0]]), ...[0, 1, 2, 3].map(i => ['b', [.5, 1.9, .5], D, [Math.cos(i * 1.571) * 1.5, 1.2, Math.sin(i * 1.571) * 1.5], [Math.sin(i * 1.571) * -.25, 0, Math.cos(i * 1.571) * .25]]), ['b', [.7, 1.1, .16], C, [0, 2.4, 1.32], [-.09, 0, 0]]]; };
const rubbleRows = () => [['c', [1.7, 2, .5, 8], '#8c8880', [0, .25, 0]], ['i', [.7], '#a49f94', [.6, .7, .3]], ['i', [.55], '#7d786f', [-.7, .6, .5]], ['i', [.6], '#a49f94', [-.2, .7, -.7]], ['c', [.9, 1.1, .8, 8], '#a49f94', [0, .7, 0], [.15, 0, .2]]];
const coreRows = team => { const C = TEAM_COL[team], S = team ? '#cbb9a4' : '#d9dbd3', D = team ? '#8d7868' : '#8e979c'; return [['c', [3.4, 3.9, .7, 10], D, [0, .35, 0]], ['c', [2.5, 3, .7, 10], S, [0, 1, 0]], ['c', [2.6, 2.6, .18, 10], C, [0, 1.42, 0]], ...[0, 1, 2, 3, 4].map(i => { const q = i / 5 * 6.283; return ['k', [.45, 3.6, 5], D, [Math.cos(q) * 2.7, 2.2, Math.sin(q) * 2.7], [Math.sin(q) * -.35, 0, Math.cos(q) * .35]]; })]; };
Object.assign(globalThis, { build, mirrorRows, minionRows, MOB_ROWS, turretRows, rubbleRows, coreRows, TEAM_COL, lin });
