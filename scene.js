/* Lanebreakers - the painted view behind the home screen: a castle with a beacon over the valley, drawn in code.
   If art/lobby.webp exists it is used instead, so a painting can be dropped in without touching this file. */
'use strict';
const Scene = (() => {
  let painting = null;
  function draw(cv) {
    const W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return; const d = Math.min(2, window.devicePixelRatio || 1); cv.width = W * d; cv.height = H * d;
    const x = cv.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0);
    if (painting) { const k = Math.max(W / painting.width, H / painting.height); x.drawImage(painting, (W - painting.width * k) / 2, (H - painting.height * k) / 2, painting.width * k, painting.height * k); return; }
    let s = 41; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const grad = (y0, y1, stops) => { const g = x.createLinearGradient(0, y0, 0, y1); stops.forEach(([p, c]) => g.addColorStop(p, c)); return g; };
    const glow = (cx, cy, r, c) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, c); g.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); };
    const poly = (pts, fill) => { x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fillStyle = fill; x.fill(); };
    const u = H / 100, cx = W * .66;
    x.fillStyle = grad(0, H, [[0, '#24366e'], [.34, '#5f7cc0'], [.6, '#b9bfe4'], [.74, '#f0d3c8'], [1, '#7488bd']]); x.fillRect(0, 0, W, H);
    glow(W * .16, H * .52, H * .55, 'rgba(255,224,186,.75)');
    /* Clouds: many soft puffs in loose banks. */
    for (const [px, py, sc] of [[.1, .26, 1.3], [.36, .14, .8], [.55, .34, 1], [.86, .2, 1.2], [.98, .44, .9], [.24, .48, .7]]) for (let i = 0; i < 26; i++) { const a = W * px + (R() - .5) * 46 * u * sc, b = H * py + (R() - .5) * 9 * u * sc - Math.abs(R() - .5) * 6 * u; glow(a, b, (4 + R() * 9) * u * sc, R() < .5 ? 'rgba(255,246,242,.34)' : 'rgba(236,214,226,.28)'); }
    /* Ranges of peaks, each nearer one darker. */
    const range = (base, amp, step, fill, snow) => { const pts = [[-40, H]]; for (let a = -40; a < W + 80; a += step * u) { const top = base - (R() * .65 + .35) * amp; pts.push([a, base - R() * amp * .25], [a + step * u * .5, top]); if (snow) pts.snow = (pts.snow || []).concat([[a + step * u * .5, top]]); } pts.push([W + 60, H]); poly(pts, fill); for (const [a, t] of pts.snow || []) poly([[a, t], [a + 4 * u, t + 7 * u], [a + 1.400 * u, t + 5.500 * u], [a - .600 * u, t + 8 * u], [a - 3.600 * u, t + 6.500 * u]], 'rgba(245,248,255,.75)'); };
    range(H * .7, H * .26, 26, '#8b9bcb', true); range(H * .8, H * .2, 21, '#6b7fb4');
    glow(cx, H * .72, H * .5, 'rgba(214,226,255,.6)');
    /* The beacon. */
    const beam = x.createLinearGradient(cx - 5 * u, 0, cx + 5 * u, 0); beam.addColorStop(0, 'rgba(90,190,255,0)'); beam.addColorStop(.5, 'rgba(190,238,255,.95)'); beam.addColorStop(1, 'rgba(90,190,255,0)'); x.fillStyle = beam; x.fillRect(cx - 5 * u, 0, 10 * u, H * .34);
    /* The crag the castle stands on. */
    poly([[cx - 30 * u, H * .66], [cx - 22 * u, H * .58], [cx + 24 * u, H * .57], [cx + 34 * u, H * .68], [cx + 27 * u, H * .9], [cx + 8 * u, H], [cx - 14 * u, H], [cx - 24 * u, H * .84]], grad(H * .57, H, [[0, '#5b6794'], [1, '#2c3660']]));
    for (let i = 0; i < 20; i++) { const a = cx - 24 * u + R() * 50 * u, b = H * .6 + R() * H * .28; poly([[a, b], [a + 2 * u, b + 2 * u], [a + 1 * u, b + (8 + R() * 10) * u], [a - 1.500 * u, b + 6 * u]], R() < .5 ? 'rgba(170,184,226,.22)' : 'rgba(20,26,58,.3)'); }
    const stone = (a, b, w, h) => { x.fillStyle = grad(b, b + h, [[0, '#d9d8ec'], [1, '#8a8fbc']]); x.fillRect(a, b, w, h); x.fillStyle = 'rgba(52,58,104,.28)'; x.fillRect(a + w * .66, b, w * .34, h); };
    const windows = (a, b, w, h, n) => { x.fillStyle = '#4a5390'; for (let i = 0; i < n; i++) x.fillRect(a + w * (.18 + .64 * R()), b + h * (.16 + .66 * R()), .7 * u, 1.800 * u); };
    const teeth = (a, b, w) => { x.fillStyle = '#d3d2e8'; for (let q = a; q < a + w - u; q += 2.400 * u) x.fillRect(q, b - 1.400 * u, 1.400 * u, 1.600 * u); };
    const tower = (a, w, top, bottom, roof) => { stone(a - w / 2, top, w, bottom - top); windows(a - w / 2, top, w, bottom - top, 5); if (roof) poly([[a - w * .68, top], [a, top - w * 1.500], [a + w * .68, top]], grad(top - w * 1.500, top, [[0, '#7d93d8'], [1, '#3b4d92']])); else teeth(a - w / 2, top, w); };
    tower(cx - 19 * u, 6 * u, H * .42, H * .62, true); tower(cx + 21 * u, 7 * u, H * .39, H * .62, true); tower(cx - 11 * u, 7 * u, H * .34, H * .6, true); tower(cx + 12 * u, 6 * u, H * .31, H * .6, true);
    stone(cx - 17 * u, H * .46, 36 * u, H * .14); teeth(cx - 17 * u, H * .46, 36 * u); windows(cx - 17 * u, H * .46, 36 * u, H * .14, 14);
    stone(cx - 8 * u, H * .36, 16 * u, H * .12); teeth(cx - 8 * u, H * .36, 16 * u); windows(cx - 8 * u, H * .36, 16 * u, H * .12, 7);
    /* Two curved pylons cradle the beacon's crystal. */
    for (const k of [-1, 1]) { x.beginPath(); x.moveTo(cx + k * 7 * u, H * .37); x.quadraticCurveTo(cx + k * 10 * u, H * .2, cx + k * 3.500 * u, H * .13); x.quadraticCurveTo(cx + k * 6 * u, H * .24, cx + k * 3.500 * u, H * .37); x.fillStyle = '#c9c8e2'; x.fill(); x.strokeStyle = '#d9b56a'; x.lineWidth = .5 * u; x.stroke(); }
    glow(cx, H * .29, 11 * u, 'rgba(120,214,255,.9)'); poly([[cx, H * .23], [cx + 2.200 * u, H * .29], [cx, H * .36], [cx - 2.200 * u, H * .29]], '#e8fbff');
    for (const a of [cx - 12 * u, cx + 9 * u]) { poly([[a, H * .47], [a + 4 * u, H * .47], [a + 4 * u, H * .575], [a + 2 * u, H * .555], [a, H * .575]], '#2f4ba6'); x.strokeStyle = '#e2be6e'; x.lineWidth = .4 * u; x.stroke(); poly([[a + 2 * u, H * .488], [a + 3 * u, H * .51], [a + 2 * u, H * .535], [a + 1 * u, H * .51]], '#e2be6e'); }
    /* Falls pour from the crag into mist. */
    for (const [a, top, w] of [[cx - 16 * u, .62, 4], [cx + 3 * u, .6, 6], [cx + 20 * u, .65, 3]]) { x.fillStyle = grad(H * top, H * .96, [[0, 'rgba(240,250,255,.95)'], [1, 'rgba(190,214,255,.15)']]); x.fillRect(a, H * top, w * u, H * (.96 - top)); for (let i = 0; i < 6; i++) { x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(a + R() * w * u, H * top + R() * H * .2, .35 * u, (6 + R() * 8) * u); } glow(a + w * u / 2, H * .94, 10 * u, 'rgba(236,242,255,.75)'); }
    /* A bridge to the next rock. */
    const by = H * .7, bx = cx + 30 * u; x.fillStyle = '#8d93bf'; x.fillRect(bx, by, 36 * u, 3 * u); teeth(bx, by, 36 * u); for (let i = 0; i < 4; i++) { const a = bx + i * 9 * u; x.fillStyle = '#6f77a8'; x.fillRect(a, by + 3 * u, 2.400 * u, H * .3); x.beginPath(); x.arc(a + 5.700 * u, by + 3 * u, 3.300 * u, 0, Math.PI); x.strokeStyle = '#8d93bf'; x.lineWidth = 1.200 * u; x.stroke(); }
    for (let i = 0; i < 40; i++) glow(R() * W, H * (.86 + R() * .18), (7 + R() * 11) * u, 'rgba(206,218,250,.26)');
    /* The snowy ledge in front. */
    const px = W * .43; poly([[px - 62 * u, H], [px - 40 * u, H * .9], [px - 12 * u, H * .87], [px + 8 * u, H * .83], [px + 30 * u, H * .86], [px + 52 * u, H * .94], [px + 66 * u, H]], grad(H * .83, H, [[0, '#4a5578'], [1, '#141a33']]));
    poly([[px - 40 * u, H * .9], [px - 12 * u, H * .87], [px + 8 * u, H * .83], [px + 30 * u, H * .86], [px + 52 * u, H * .94], [px + 30 * u, H * .895], [px + 20 * u, H * .91], [px + 6 * u, H * .87], [px - 14 * u, H * .902], [px - 22 * u, H * .895]], '#e9eefc');
    /* Cliffs frame the left edge. */
    poly([[-10, H * .32], [6 * u, H * .36], [10 * u, H * .52], [18 * u, H * .6], [20 * u, H * .82], [30 * u, H], [-10, H]], grad(H * .32, H, [[0, '#39446e'], [1, '#10152c']]));
    /* Darken the edges so text on top reads. */
    x.fillStyle = grad(0, H, [[0, 'rgba(8,12,30,.55)'], [.2, 'rgba(8,12,30,0)'], [.7, 'rgba(8,12,30,0)'], [1, 'rgba(8,12,30,.72)']]); x.fillRect(0, 0, W, H);
  }
  function init(cv) {
    const i = new Image(); i.onload = () => { painting = i; draw(cv); }; i.src = 'art/lobby.webp';
    draw(cv); new ResizeObserver(() => draw(cv)).observe(cv);
  }
  return { init, draw };
})();
