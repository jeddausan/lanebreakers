/* Lanebreakers - 3D view. Reads the match state every frame, never changes it.
   Ground x,y in the match becomes x,-z in the scene. */
'use strict';
const View = (() => {
  let R, scene, cam, ov, ctx, W = 1, H = 1, dpr = 1, g = null, sun, T = 0, shake = 0, lobby, lobbyCam, lobbyRig, quality = 1, zoom = 1, closing = 0;
  const units = new Map(), projM = new Map(), zoneM = new Map(), fxs = [], nums = [], pool = {}, focus = { x: 20, y: 20 };
  const V3 = THREE.Vector3, tmp = new V3(), dummy = new THREE.Object3D(), col = new THREE.Color(), easeOut = t => 1 - (1 - t) ** 3;
  const rand = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(4242);
  let minions = {}, fogC, fogT, fogM, tex = {}, me = null, aim = {}, terrainMade = false, deadSat = 0;

  function init(canvas, overlay) {
    R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); GFX.init(R); ov = overlay; ctx = ov.getContext('2d');
    scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(38, 1, 1, 220); sun = GFX.lights(scene, true); for (let i = 0; i < 3; i++) { const l = new THREE.PointLight(0xffffff, 0, 14, 2); l.left = 0; lamps.push(l); scene.add(l); } const env = GFX.environment(); scene.environment = env;
    lobby = new THREE.Scene(); lobby.environment = env; lobbyCam = new THREE.PerspectiveCamera(30, 1, .1, 60); lobby.add(new THREE.HemisphereLight(0xdde8ff, 0x8a6a50, .55)); const l = new THREE.DirectionalLight(0xfff0d6, 1.6); l.position.set(-4, 8, 7); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -.001; const sc = l.shadow.camera; sc.left = sc.bottom = -4; sc.right = sc.top = 4; lobby.add(l); const back = new THREE.DirectionalLight(0x9fc4ff, 1.1); back.position.set(5, 4, -6); lobby.add(back);
    const ped = new THREE.Mesh(build([['c', [1.25, 1.35, .24, 24], '#e9d3a2', [0, -.12, 0]], ['c', [1.45, 1.55, .22, 24], '#b99a63', [0, -.34, 0]]]), GFX.material()); ped.receiveShadow = true; lobby.add(ped); lobby.userData.ped = ped;
    makeTextures(); resize();
  }
  function resize() { if (!ov) return; const b = ov.parentElement.getBoundingClientRect(); W = Math.max(1, b.width); H = Math.max(1, b.height); dpr = Math.min(window.devicePixelRatio || 1, 2) * quality; R.setPixelRatio(dpr); R.setSize(W, H, false); const q = Math.min(window.devicePixelRatio || 1, 2); GFX.resize(W * dpr, H * dpr); ov.width = W * q; ov.height = H * q; ctx.setTransform(q, 0, 0, q, 0, 0); cam.aspect = lobbyCam.aspect = W / H; cam.updateProjectionMatrix(); lobbyCam.updateProjectionMatrix(); }
  const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; };
  function makeTextures() {
    const rg = (x, r0, r1, st) => { const q = x.createRadialGradient(128, 128, r0, 128, 128, r1); st.forEach(([o, c]) => q.addColorStop(o, c)); return q; };
    tex.ring = canvasTex(256, 256, x => { x.fillStyle = rg(x, 60, 126, [[0, 'rgba(255,255,255,0)'], [.72, 'rgba(255,255,255,.35)'], [.9, '#fff'], [1, 'rgba(255,255,255,0)']]); x.fillRect(0, 0, 256, 256); });
    tex.disc = canvasTex(256, 256, x => { x.fillStyle = rg(x, 0, 126, [[0, 'rgba(255,255,255,.55)'], [.8, 'rgba(255,255,255,.4)'], [.95, '#fff'], [1, 'rgba(255,255,255,0)']]); x.fillRect(0, 0, 256, 256); });
    tex.glow = canvasTex(64, 64, x => { const q = x.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(.35, 'rgba(255,255,255,.75)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 64, 64); });
    tex.sel = canvasTex(256, 256, x => { x.strokeStyle = '#fff'; x.lineWidth = 14; x.beginPath(); x.arc(128, 128, 112, 0, 7); x.stroke(); });
    tex.range = canvasTex(512, 512, x => { x.strokeStyle = '#fff'; x.lineWidth = 5; x.beginPath(); x.arc(256, 256, 250, 0, 7); x.stroke(); });
    tex.spin = canvasTex(256, 256, x => { for (let i = 0; i < 3; i++) { x.save(); x.translate(128, 128); x.rotate(i * 2.09); for (let k = 0; k < 40; k++) { x.strokeStyle = `rgba(255,255,255,${k / 40})`; x.lineWidth = 6 + k * .7; x.beginPath(); x.arc(0, 0, 100, k * .04, k * .04 + .06); x.stroke(); } x.restore(); } });
    tex.cone = canvasTex(256, 256, x => { const q = x.createRadialGradient(128, 128, 20, 128, 128, 126); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.8, 'rgba(255,255,255,.7)'); q.addColorStop(.96, '#fff'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.beginPath(); x.moveTo(128, 128); x.arc(128, 128, 126, -1.05, 1.05); x.fill(); });
    tex.crack = canvasTex(256, 64, x => { x.strokeStyle = '#fff'; x.lineWidth = 9; x.lineJoin = 'round'; for (let k = 0; k < 3; k++) { x.lineWidth = [12, 5, 4][k]; x.beginPath(); x.moveTo(4, 32); for (let i = 1; i <= 12; i++) x.lineTo(4 + i * 20.5, 32 + Math.sin(i * 2.3 + k * 2) * (k ? 24 : 12)); x.stroke(); } });
    tex.slash = canvasTex(256, 256, x => { x.translate(128, 128); for (const r of [.7, -.8]) { x.save(); x.rotate(r); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(0, 0, 122, 9, 0, 0, 7); x.fill(); x.restore(); } });
    tex.rune = canvasTex(256, 256, x => { x.translate(128, 128); x.strokeStyle = '#fff'; x.fillStyle = '#fff'; const c = (r, w) => { x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); }; c(122, 4); c(108, 2); c(70, 3); for (let k = 0; k < 2; k++) { x.lineWidth = 3; x.beginPath(); for (let i = 0; i <= 3; i++) { const a = i * 2.094 + k * 1.047 - 1.57; x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 106, Math.sin(a) * 106); } x.stroke(); } for (let i = 0; i < 24; i++) { x.save(); x.rotate(i / 24 * 6.283); x.fillRect(-2, -121, 4, 4 + (i % 3) * 4); if (i % 4 === 0) { x.beginPath(); x.moveTo(0, -100); x.lineTo(6, -88); x.lineTo(0, -76); x.lineTo(-6, -88); x.fill(); } x.restore(); } });
    tex.swoosh = canvasTex(256, 256, x => { x.translate(128, 128); for (let i = 0; i < 40; i++) { const t = i / 40; x.strokeStyle = `rgba(255,255,255,${t * t})`; x.lineWidth = 4 + t * 26; x.beginPath(); x.arc(0, 0, 104 - (1 - t) * 6, -1.5 + t * 2.6, -1.5 + t * 2.6 + .09); x.stroke(); } });
    tex.burst = canvasTex(256, 256, x => { x.translate(128, 128); x.fillStyle = '#fff'; for (let i = 0; i < 18; i++) { x.save(); x.rotate(i / 18 * 6.283 + rand() * .2); const l = 70 + rand() * 56; x.beginPath(); x.moveTo(-5 - rand() * 4, -26); x.lineTo(0, -l); x.lineTo(5 + rand() * 4, -26); x.fill(); x.restore(); } });
    tex.beam = canvasTex(64, 16, x => { const q = x.createLinearGradient(0, 0, 64, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.5, '#fff'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 64, 16); });
    tex.hex = canvasTex(256, 256, x => { const hex = r => { x.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; x[i ? 'lineTo' : 'moveTo'](128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } x.closePath(); }; x.fillStyle = 'rgba(255,255,255,.16)'; hex(126); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 7; hex(122); x.stroke(); x.lineWidth = 2; hex(98); x.stroke(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + Math.cos(a) * 122, 128 + Math.sin(a) * 122); x.globalAlpha = .35; x.stroke(); x.globalAlpha = 1; x.fillStyle = '#fff'; x.beginPath(); x.arc(128 + Math.cos(a) * 118, 128 + Math.sin(a) * 118, 8, 0, 7); x.fill(); } });
    tex.arrow = canvasTex(64, 256, x => { const q = x.createLinearGradient(0, 256, 0, 0); q.addColorStop(0, 'rgba(255,255,255,.45)'); q.addColorStop(1, '#fff'); x.fillStyle = q; x.beginPath(); x.moveTo(10, 256); x.lineTo(10, 42); x.lineTo(0, 42); x.lineTo(32, 0); x.lineTo(64, 42); x.lineTo(54, 42); x.lineTo(54, 256); x.fill(); });
  }

  /* ---------- Terrain ---------- */
  const w3 = (o, x, y, z = 0) => o.position.set(x, z, -y);
  function groundCanvas(S) {
    const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), k = S / M; x.setTransform(k, 0, 0, -k, 0, S);
    /* Spring on the blue side, autumn on the red side */
    const q = x.createLinearGradient(48, 48, 92, 92); q.addColorStop(0, '#69a84a'); q.addColorStop(.46, '#83b04c'); q.addColorStop(.54, '#c0a146'); q.addColorStop(1, '#cd8a3b'); x.fillStyle = q; x.fillRect(0, 0, M, M);
    for (let i = 0; i < 900; i++) { const a = rand() * M, b = rand() * M, red = a + b > M; x.globalAlpha = .1 + rand() * .13; x.fillStyle = red ? (rand() < .5 ? '#e0a64c' : '#a9682c') : (rand() < .5 ? '#8cc65c' : '#4c8a3c'); x.beginPath(); x.ellipse(a, b, 1 + rand() * 5, .8 + rand() * 3, rand() * 3, 0, 7); x.fill(); } x.globalAlpha = 1;
    /* River */
    const river = (w, st) => { x.strokeStyle = st; x.lineWidth = w; x.lineCap = 'butt'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(-4, M + 4); for (let i = 1; i < 28; i++) { const s = i / 28 * M, o = Math.sin(i * 1.1) * 1.1; x.lineTo(s + o, M - s + o); } x.lineTo(M + 4, -4); x.stroke(); };
    river(17, '#b9a06a'); river(15.4, '#e3cf98'); river(13.6, '#3fb7b5'); river(10.5, '#2a9fab'); river(5, '#1f8b9d');
    /* Lanes */
    const lane = (w, st, a = 1) => { x.globalAlpha = a; x.strokeStyle = st; x.lineWidth = w; x.lineCap = 'round'; x.lineJoin = 'round'; for (const n in LANES) { x.beginPath(); LANES[n].forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke(); } x.globalAlpha = 1; };
    lane(13.4, '#7f6a3f', .5); lane(12.2, '#d9bd84'); lane(9.4, '#e6cf9b'); lane(3.6, '#efdcae', .8);
    for (let i = 0; i < 2600; i++) { const n = ['top', 'mid', 'bot'][i % 3], p = lanePt(n, rand() * LANE_LEN[n]), o = (rand() - .5) * 12.6; x.globalAlpha = .3 + rand() * .4; x.fillStyle = ['#c3a56b', '#f2e3bd', '#b08f57', '#d9c08a'][i & 3]; x.beginPath(); x.ellipse(p.x + p.nx * o + rand(), p.y + p.ny * o + rand(), .15 + rand() * .4, .12 + rand() * .28, rand() * 3, 0, 7); x.fill(); } x.globalAlpha = 1;
    /* Bases and pits */
    for (const [i, p] of CORE.entries()) { x.fillStyle = i ? '#c9a487' : '#b9bfae'; x.beginPath(); x.arc(p.x, p.y, 15, 0, 7); x.fill(); x.fillStyle = i ? '#d9b89d' : '#ccd2c2'; x.beginPath(); x.arc(p.x, p.y, 13.6, 0, 7); x.fill(); x.strokeStyle = i ? '#b78a6b' : '#9ba694'; x.lineWidth = .3; for (let r = 3; r < 14; r += 2.6) { x.beginPath(); x.arc(p.x, p.y, r, 0, 7); x.stroke(); } for (let a = 0; a < 24; a++) { const s = a / 24 * 6.283; x.beginPath(); x.moveTo(p.x + Math.cos(s) * 5.6, p.y + Math.sin(s) * 5.6); x.lineTo(p.x + Math.cos(s) * 13.6, p.y + Math.sin(s) * 13.6); x.stroke(); } const f = FOUNT[i]; x.fillStyle = i ? '#e8685a' : '#5b9bff'; x.beginPath(); x.arc(f.x, f.y, 7, 0, 7); x.fill(); x.fillStyle = i ? '#ffd9cc' : '#d7e8ff'; x.beginPath(); x.arc(f.x, f.y, 5.8, 0, 7); x.fill(); }
    for (const k2 in PITS) { const p = PITS[k2]; x.fillStyle = '#8f8a80'; x.beginPath(); x.arc(p.x, p.y, 7, 0, 7); x.fill(); x.fillStyle = k2 === 'wyrm' ? '#2f8f99' : '#75698a'; x.beginPath(); x.arc(p.x, p.y, 6, 0, 7); x.fill(); x.strokeStyle = '#c9c3b4'; x.lineWidth = .5; x.stroke(); }
    for (const c2 of CAMPS) { x.globalAlpha = .55; x.fillStyle = c2.kind === 'ember' ? '#7e3a22' : c2.kind === 'azure' ? '#2c5d86' : '#6b5a3a'; x.beginPath(); x.arc(c2.x, c2.y, 3.4, 0, 7); x.fill(); x.globalAlpha = 1; }
    for (const t of TURRETS) { x.fillStyle = 'rgba(95,84,60,.55)'; x.beginPath(); x.arc(t.x, t.y, 3, 0, 7); x.fill(); }
    return { c, x };
  }
  function terrain() {
    if (terrainMade) return; terrainMade = true; TERRAIN.build(scene); TERRAIN.detail(GFX.tier !== 'low');
    fogC = document.createElement('canvas'); fogC.width = fogC.height = 128; fogT = new THREE.CanvasTexture(fogC); fogM = new THREE.Mesh(new THREE.PlaneGeometry(M, M), new THREE.MeshBasicMaterial({ map: fogT, transparent: true, depthWrite: false, toneMapped: false })); fogM.rotation.x = -Math.PI / 2; fogM.position.set(M / 2, .11, -M / 2); fogM.renderOrder = 2; scene.add(fogM);
    for (const sub of ['melee', 'ranged', 'siege']) for (const team of [0, 1]) { const m = new THREE.InstancedMesh(build(minionRows(sub, team)), GFX.material(TEAM_COL[team], .3), 80); m.count = 0; m.frustumCulled = false; m.castShadow = true; scene.add(m); minions[sub + team] = m; }
    const sh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex.glow, color: 0x0a0a18, transparent: true, opacity: .42, depthWrite: false }), 200); sh.geometry.rotateX(-Math.PI / 2); sh.frustumCulled = false; sh.renderOrder = 2; scene.add(sh); minions.shadow = sh; FXKit.init(scene, tex); makeAim();
  }

  /* ---------- Particles live in FXKit; this is the short way to throw a few glowing ones. ---------- */
  function puff(x, y, z, c, n, sp, life, size, grav = -6, up = 2) { FXKit.emit(x, y, z, { n, c, speed: sp, life, size, grav, up, drag: 0, grow: .4 }); }
  const fxScale = () => GFX.tier === 'low' ? .35 : GFX.tier === 'medium' ? .65 : 1;

  /* ---------- Flat ground effects ---------- */
  /* Paintings that are part of an effect cover the ground and break up; guides and warnings only add light. */
  const BODY = { magic: 1, swirl: 1, rays: 1, frost: 1, fissure: 1, crack: 1, scorch: 1 };
  function decal(map, c, x, y, sx, sy, rot, dur, o = {}) {
    if (map === 'shock') { FXKit.wave(x, y, Math.max(sx, sy) * .52, c, dur * 1.15, o.z || .13); return; }
    const key = 'd'; let m = (pool[key] = pool[key] || []).pop(); if (!m) { m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), FXKit.painting()); m.rotation.order = 'YXZ'; }
    const u = m.material.uniforms, dark = o.dark || map === 'disc' && o.op < .6, big = Math.max(sx, sy) > 8; u.map.value = tex[map]; u.c.value.copy(GFX.hot(c, dark ? 1 : BODY[map] ? 1.05 : 1.25)); u.cover.value = dark ? 1 : BODY[map] ? .6 : 0; u.seed.value = Math.random() * 40; u.cut.value = 0;
    m.rotation.set(-Math.PI / 2, rot, 0); w3(m, x, y, o.z || .12); m.renderOrder = o.ro || 3; m.visible = true; scene.add(m);
    const f = { m, t: 0, dur, sx, sy, o, key, rot, body: BODY[map] && !dark, op: (o.op ?? .9) * (big && !dark ? .6 : 1) }; fxs.push(f); stepFx(f, 0); return f;
  }
  function stepFx(f, dt) {
    f.t += dt; const q = Math.min(1, f.t / f.dur), o = f.o, e = easeOut(q), s = o.grow === 0 ? 1 : (o.from ?? .3) + (1 - (o.from ?? .3)) * e, u = f.m.material.uniforms; f.m.scale.set(f.sx * s, f.sy * s, 1);
    u.o.value = f.op * (o.hold ? Math.min(1, (1 - q) * 5) * Math.min(1, q * 8) : f.body ? 1 - q ** 4 : 1 - q * q); u.cut.value = !f.body ? 0 : o.hold ? Math.max(0, (q - .72) / .28) * .8 : Math.max(0, (q - .3) / .7) * .8;
    if (o.spin) f.m.rotation.y = f.rot + o.spin * f.t; if (o.fall) f.m.position.y = o.fall * (1 - q); return q < 1;
  }
  const RED = 0xff4030, SKY = 0x9fd0ff;
  function effect(e) {
    const c = e.c || 0xffffff, r = e.r || 2; const vis = near(e.x, e.y, 34); if (!vis && e.n !== 'warn') return;
    const E = FXKit.emit, x = e.x, y = e.y;
    const smoke = (n, color, radius, speed, alpha = .55, size = 2.4) => E(x, y, .3, { dust: 1, shape: 'smoke', n, c: color, mode: 'disc', radius, speed, drag: 2.4, up: 1.4, grav: .6, size, grow: 1.8, life: 1, alpha });
    const sparks = (n, color, speed, up = 6, z = .6) => E(x, y, z, { n, c: 0xffffff, c2: color, shape: 'spark', speed, up, grav: -16, drag: 1, size: 1.1, life: .55 });
    switch (e.n) {
      case 'nova':
        decal('shock', c, x, y, r * 2.3, r * 2.3, 0, .5, { from: .1 }); decal('magic', c, x, y, r * 1.6, r * 1.6, 0, .6, { from: .6, spin: 1.6, op: .7 }); FXKit.dome(x, y, r, c, .45);
        E(x, y, .5, { n: 30, c: 0xffffff, c2: c, shape: 'spark', mode: 'ring', radius: .4, speed: r * 3, drag: 3, up: 1.5, grav: -3, size: 1.2, life: .5 });
        E(x, y, .3, { n: 16, c, shape: 'star', mode: 'disc', radius: r * .8, up: 2.6, speed: .4, grav: .5, size: .8, life: .8 }); light(x, y, c, 3, .35); break;
      case 'boom':
        spark(x, y, 1.2, 0xfff6e0, r * .8, .1); spark(x, y, 1, c, r * 1.4, .24);
        decal('shock', c, x, y, r * 2.8, r * 2.8, 0, .42, { from: .1 }); decal('disc', c, x, y, r * 2, r * 2, 0, .34, { from: .4 }); decal('rays', c, x, y, r * 2.8, r * 2.8, Math.random() * 6, .3, { from: .5 });
        decal('scorch', 0x1a0e08, x, y, r * 1.9, r * 1.9, Math.random() * 6, 1.8, { grow: 0, dark: 1, op: .5 }); FXKit.dome(x, y, r * .95, c, .34);
        E(x, y, .6, { n: 30, c: 0xffd070, c2: c, mode: 'disc', radius: r * .3, speed: r * 2.6, drag: 3.4, up: 3.6, grav: -4, size: 1.6, grow: .2, life: .5 });
        smoke(9, 0x4a3a34, r * .6, 1.2, .5); sparks(24, c, r * 4.2, 7);
        if (r >= 3) { FXKit.rocks(x, y, 9, r * 1.6, 0x5a4636, .22); bump(.45, e); } light(x, y, c, 4.5, .45); break;
      case 'slam':
        decal('fissure', c, x, y, r * 2.2, r * 2.2, Math.random() * 6, 1.4, { from: .5, hold: 1, op: .85 }); decal('shock', 0xfff0d0, x, y, r * 2.7, r * 2.7, 0, .5, { from: .1 });
        decal('scorch', 0x2a1d10, x, y, r * 2, r * 2, 0, 1.7, { grow: 0, dark: 1, op: .55 }); FXKit.dome(x, y, r * 1.05, c, .45);
        FXKit.rocks(x, y, 18, r * 1.7, 0x8c7a63, .34); FXKit.crystals(x, y, r * .85, 0x9a8260, 10, .9, { glow: .06, h: .8, shatter: false });
        E(x, y, .3, { dust: 1, shape: 'smoke', n: 24, c: 0xc3ac8a, mode: 'ring', radius: .6, speed: r * 2.6, drag: 3, up: 1, grav: 0, size: 2.6, grow: 1.9, life: .9, alpha: .6 });
        sparks(20, c, r * 3, 6, .3); light(x, y, c, 3.5, .35); bump(r > 4 ? .8 : .35, e); break;
      case 'ice':
        decal('frost', c, x, y, r * 2.3, r * 2.3, 0, 1.5, { from: .25, hold: 1, op: .85 }); decal('shock', 0xffffff, x, y, r * 2.6, r * 2.6, 0, .45, { from: .1 });
        FXKit.crystals(x, y, r, 0xcdeeff, 17, 1.1, { glow: .75, h: 1.15, inner: true }); FXKit.dome(x, y, r, c, .4);
        E(x, y, .5, { n: 30, c: 0xffffff, c2: c, shape: 'shard', mode: 'ring', radius: .6, speed: r * 2.4, drag: 2.4, up: 3, grav: -10, size: .8, life: .6 });
        smoke(10, 0xd8f2ff, r * .8, 1.4, .35); light(x, y, c, 3.5, .4); break;
      case 'crack': {
        const dx = Math.cos(e.a), dy = Math.sin(e.a);
        decal('crack', 0xffb347, x + dx * e.len / 2, y + dy * e.len / 2, e.len, e.w * 1.3, e.a, .8, { from: .7 });
        for (let i = 1; i <= 6; i++) FXKit.later(i * .032, () => { const X = x + dx * i / 6 * e.len, Y = y + dy * i / 6 * e.len; decal('fissure', c, X, Y, e.w * 1.4, e.w * 1.4, Math.random() * 6, .9, { hold: 1 }); FXKit.crystals(X, Y, .7, 0x8a7a68, 4, .75, { glow: .1, h: 1.25, shatter: false }); FXKit.rocks(X, Y, 3, 4); FXKit.pillar(X, Y, c, .3, .32, 4); puff(X, Y, .3, 0xcbb089, 5, 2.4, .5, .7, -9, 5); bump(.25, { x: X, y: Y }); });
        break; }
      case 'spin': {
        const q = Math.random() * 6.3;
        FXKit.slash(x, y, 1.2, q, r, c, .42, { arc: 4.6 }); FXKit.slash(x, y, .7, q + Math.PI, r * .85, 0xfff0d0, .38, { arc: 4 });
        decal('shock', c, x, y, r * 2.3, r * 2.3, 0, .35, { from: .4 }); E(x, y, 1, { n: 26, c: 0xffffff, c2: c, shape: 'spark', mode: 'ring', radius: r * .7, speed: 8, drag: 3, up: 2, grav: -9, size: 1.1, life: .4 }); break; }
      case 'cone':
        decal('cone', c, x, y, r * 2, r * 2, e.a, .38, { from: .5, z: .6 });
        for (let i = 0; i < 3; i++) FXKit.later(i * .05, () => FXKit.slash(x, y, .8 + i * .3, e.a, r * (.55 + i * .22), c, .4, { arc: 2.2, width: .36, reverse: i % 2 }));
        E(x, y, .6, { n: 34, c: 0xffffff, c2: c, mode: 'cone', dir: e.a, arc: 1.8, speed: r * 2.6, drag: 2.4, up: 4, grav: -14, size: .7, life: .55 }); break;
      case 'slashx': {
        const q = Math.random() * 6.3;
        spark(x, y, 1.5, c, 3, .14); decal('slash', c, x, y, 3.6, 3.6, Math.random() * 3, .26, { z: 1.6, ro: 12, from: .4 });
        FXKit.slash(x, y, 1.6, q, 1.9, c, .28, { arc: 2.8, tilt: .7 }); FXKit.slash(x, y, 1.4, q + 2.2, 1.9, 0xffffff, .28, { arc: 2.8, tilt: -.7, reverse: 1 });
        E(x, y, 1.4, { n: 14, c: 0xffffff, c2: c, shape: 'spark', speed: 9, up: 3, grav: -10, size: 1, life: .35 }); break; }
      case 'storm':
        decal('ring', c, x, y, r * 2, r * 2, 0, e.dur, { grow: 0, hold: 1 }); decal('swirl', c, x, y, r * 2.1, r * 2.1, 0, e.dur, { grow: 0, hold: 1, spin: -9, z: .5, op: .7 });
        for (let i = 0; i < 16; i++) FXKit.later(i * e.dur / 16, () => { const q = Math.random() * 6.3, d = r * (.2 + Math.random() * .7); FXKit.slash(x + Math.cos(q) * d, y + Math.sin(q) * d, .6 + Math.random() * 1.6, Math.random() * 6.3, 1.4 + Math.random() * 1.4, i % 3 ? c : 0xffffff, .24, { arc: 2.8, tilt: Math.random() - .5 }); });
        break;
      case 'smoke':
        E(x, y, 1, { dust: 1, shape: 'smoke', n: 14, c: new THREE.Color(c).multiplyScalar(.55).getHex(), mode: 'disc', radius: .8, speed: 2.4, up: 1.4, size: 2.4, grow: 1.8, life: .9, alpha: .65 });
        E(x, y, 1, { n: 18, c, mode: 'disc', radius: .6, speed: 3, up: 3, grav: -2, size: .8, life: .6 }); break;
      case 'bolt':
        FXKit.lightning(x, y, 15, x, y, .2, c, .34, .3); FXKit.lightning(x + 1.2, y - .6, 12, x, y, .2, 0xffffff, .2, .1); spark(x, y, 1, c, 3.6, .2);
        decal('shock', c, x, y, 5.4, 5.4, 0, .4, { from: .1 }); FXKit.pillar(x, y, c, .5, .4); sparks(24, c, 9, 7); FXKit.dome(x, y, 2.6, c, .3); light(x, y, c, 4, .35); bump(.25, e); break;
      case 'beam':
        FXKit.pillar(x, y, c, 1.1, .9); decal('magic', c, x, y, 3.8, 3.8, 0, 1.1, { spin: 2, from: .4, hold: 1 }); decal('shock', c, x, y, 5, 5, 0, .5, { from: .1 });
        E(x, y, .3, { n: 28, c: 0xffffff, c2: c, shape: 'star', mode: 'ring', radius: 1.1, speed: .3, up: 5, grav: 0, size: .8, life: 1 }); break;
      case 'meteor': {
        const m = ball(c, .9), tl = FXKit.trail(c, 1.5, 18), head = new THREE.Sprite(glowMat(c, 2.2)); head.scale.setScalar(4.5); m.o.add(head); m.own = head.material; m.t = 0;
        m.fn = dt => { m.t += dt; const q = m.t / .5, X = x - (1 - q) * 7, Y = y + (1 - q) * 5, Z = 1 + (1 - q) * 16; w3(m.o, X, Y, Z); tl.push(X, Y, Z); E(X, Y, Z, { n: 3, c: 0xfff0b0, c2: c, shape: 'ember', speed: 1.4, up: .5, grav: 0, size: 1.1, life: .4 }); E(X, Y, Z, { dust: 1, shape: 'smoke', n: 1, c: 0x3a2c28, speed: .4, up: .3, grav: 0, size: 1.8, grow: 2, life: .7, alpha: .5 }); if (q < 1) return true; tl.release(); return false; }; anims.push(m); break; }
      case 'warn': {
        const col = e.team === (me ? me.team : 0) ? SKY : RED;
        decal('sel', col, x, y, r * 2, r * 2, 0, e.dur, { grow: 0, hold: 1 }); decal('disc', col, x, y, r * 2, r * 2, 0, e.dur, { from: .1, hold: 1, op: .35 }); decal('magic', col, x, y, r * 1.8, r * 1.8, 0, e.dur, { grow: 0, hold: 1, spin: 2.5, op: .5 }); break; }
    }
  }
  const anims = []; const geos = {}, basic = {}; const bmat = c => basic[c] || (basic[c] = new THREE.MeshBasicMaterial({ color: GFX.hot(c, 1.6) }));
  /* Short flashes of real light. The lamps stay in the scene so shaders never have to rebuild. */
  const lamps = [];
  function light(x, y, c, k, dur) { if (!near(x, y, 30)) return; const l = lamps.reduce((a, b) => a.left < b.left ? a : b); l.color.copy(GFX.hot(c, 1)); l.position.set(x, 2.6, -y); l.peak = k; l.left = l.dur = dur; }
  function stepLamps(dt) { for (const l of lamps) { l.left = Math.max(0, l.left - dt); l.intensity = l.left ? l.peak * l.left / l.dur : 0; } }
  const glowMat = (c, k) => new THREE.SpriteMaterial({ map: tex.glow, color: GFX.hot(c, k), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  function spark(x, y, z, c, size, dur) { const mt = glowMat(c, 1.5), o = new THREE.Sprite(mt); w3(o, x, y, z); scene.add(o); const a = { o, t: 0 }; a.fn = dt => { a.t += dt; const q = a.t / dur; o.scale.setScalar(size * (.6 + q)); mt.opacity = Math.max(0, 1 - q * q); return q < 1; }; anims.push(a); }
  /* A core does not just vanish: its crystal tears free, climbs through a string of blasts, and bursts. */
  function coreFall(u, cr) {
    const c = u.team ? 0xff6a55 : 0x6aa5ff, x = u.x, y = u.y, z0 = cr.position.y, s0 = cr.scale.x, E = FXKit.emit, a = { o: cr, t: 0 }; let next = .1;
    w3(cr, x, y, z0); scene.add(cr);
    a.fn = dt => {
      a.t += dt; const q = Math.min(1, a.t / 1.5);
      cr.position.y = z0 + (1 - (1 - q) ** 3) * 4; cr.rotation.y += dt * (3 + q * 24); cr.material.emissiveIntensity = 1.4 + q * 5; cr.scale.setScalar(s0 * (1 + q * .25 + Math.sin(a.t * 34) * .07 * q));
      if (a.t > next && q < 1) { next += .24; const px = x + (Math.random() - .5) * 6, py = y + (Math.random() - .5) * 6, pz = 1 + Math.random() * 4; spark(px, py, pz, c, 3.2, .25); E(px, py, pz, { n: 14, c: 0xffffff, c2: c, shape: 'shard', speed: 8, up: 5, grav: -15, size: .7, life: .7 }); bump(.22, u); }
      if (q < 1) return true;
      FXKit.pillar(x, y, c, 3.4, 1.6); FXKit.dome(x, y, 8, c, .7); FXKit.crystals(x, y, 5, c, 16, 2.4); FXKit.rocks(x, y, 34, 14, 0x9aa0ac, .5); light(x, y, c, 6, .9);
      decal('shock', 0xffffff, x, y, 24, 24, 0, .8, { from: .08 }); decal('shock', c, x, y, 17, 17, 0, 1.1, { from: .1 }); spark(x, y, cr.position.y, 0xffffff, 12, .45);
      E(x, y, cr.position.y, { n: 110, c: 0xffffff, c2: c, shape: 'shard', speed: 17, up: 8, grav: -16, size: .9, life: 1.3 }); E(x, y, 2, { dust: 1, shape: 'smoke', n: 16, c: 0x6a6472, speed: 3, up: 2, grav: 0, size: 3, grow: 2.4, life: 1.8, alpha: .5 }); bump(.9, u);
      return false;
    };
    anims.push(a);
  }
  function streak(x, y, X, Y, c, w, dur, z) { const mt = new THREE.MeshBasicMaterial({ map: tex.beam, color: GFX.hot(c, 2.2), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), o = new THREE.Mesh(geos.pl || (geos.pl = new THREE.PlaneGeometry(1, 1)), mt), L = Math.hypot(X - x, Y - y); o.rotation.order = 'YXZ'; o.rotation.set(-Math.PI / 2, Math.atan2(Y - y, X - x) - Math.PI / 2, 0); w3(o, (x + X) / 2, (y + Y) / 2, z); o.scale.set(w, L, 1); scene.add(o); const a = { o, t: 0 }; a.fn = dt => { a.t += dt; const q = a.t / dur; o.scale.x = w * (1 - q * .7); mt.opacity = 1 - q; return q < 1; }; anims.push(a); }
  const KIT = { decal: (...a) => decal(...a), light, spark, streak, shake: (a, x, y) => bump(a, { x, y }) };
  function ball(c, r) { const o = new THREE.Mesh(geos.ball || (geos.ball = new THREE.IcosahedronGeometry(1, 1)), bmat(c)); o.scale.setScalar(r); scene.add(o); return { o }; }
  function spike(x, y) { const o = new THREE.Mesh(geos.sp || (geos.sp = new THREE.ConeGeometry(.35, 2.2, 5)), bmat(0xd4f1ff)); o.rotation.set((Math.random() - .5) * .6, 0, (Math.random() - .5) * .6); scene.add(o); const a = { o, t: 0 }; a.fn = dt => { a.t += dt; const q = a.t < .15 ? a.t / .15 : 1 - Math.max(0, a.t - .6) / .4; w3(o, x, y, q * 1.1 - .9); return a.t < 1; }; anims.push(a); }
  function bump(a, e) { if (me && Math.hypot(e.x - focus.x, e.y - focus.y) < 16) shake = Math.max(shake, a); }
  const near = (x, y, r) => Math.hypot(x - focus.x, y - focus.y) < r * Math.max(1, zoom);

  /* ---------- Units ---------- */
  function mobRows(u) { const m = MOB_ROWS; return u.sub === 'ember' ? m.brute('#c4492c', '#8d2f20', '#ffb13d') : u.sub === 'azure' ? m.brute('#3f7fc4', '#28568d', '#9fe8ff') : u.sub === 'beetle' ? m.beetle() : u.sub === 'howler' ? m.howler() : u.sub === 'wyrm' ? m.wyrm() : m.colossus(u.kind === 'minion' ? u.team : undefined); }
  function addUnit(u) {
    const o = { u, w: 0, mv: 0, rot: 0, flash: 0 }; if (u.kind === 'hero') { o.rig = heroRig(u.hero, u.tint); o.obj = o.rig.root; o.tilt = o.rig.tilt; o.h = o.rig.h; o.rig.mat.userData.rim.value.set(u.team === (me ? me.team : 0) ? '#3f9bff' : '#ff4a32').convertSRGBToLinear().multiplyScalar(o.rig.sculpted ? .4 : .95); o.obj.traverse(m => { if (m.isMesh && !m.userData.ink) m.castShadow = m.receiveShadow = true; }); const ring = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({ map: tex.sel, transparent: true, depthWrite: false, color: u === me ? 0xfff2a0 : u.team === (me ? me.team : 0) ? 0x58a6ff : 0xff5442 })); ring.rotation.x = -Math.PI / 2; ring.position.y = .1; ring.renderOrder = 3; o.obj.add(ring); o.ring = ring; }
    else if (u.kind === 'turret' || u.kind === 'core') { const G = new THREE.Group(), key = u.kind + u.team + (u.tier || 0); geos[key] = geos[key] || build(u.kind === 'core' ? coreRows(u.team) : turretRows(u.team, u.tier)); const m = new THREE.Mesh(geos[key], geos.lam || (geos.lam = GFX.material())); m.castShadow = m.receiveShadow = true; G.add(m); const k = u.kind === 'core', cr = new THREE.Mesh(new THREE.OctahedronGeometry(k ? 1.7 : .62, 0), new THREE.MeshStandardMaterial({ color: lin(TEAM_COL[u.team]), emissive: lin(TEAM_COL[u.team]), emissiveIntensity: 1.8, roughness: .2, metalness: .3 })); cr.scale.y = 1.6; cr.position.y = k ? 4.6 : 5.6 + u.tier * .5; G.add(cr); o.cr = cr; o.body = m; o.obj = G; o.hp = u.hp;
      const hk = 'halo' + u.team + (k ? 1 : 0); geos[hk] = geos[hk] || build(haloRows(u.team, k)); o.halo = new THREE.Mesh(geos[hk], geos.lam); o.halo.position.y = cr.position.y; G.add(o.halo);
      const foot = new THREE.Mesh(new THREE.PlaneGeometry(k ? 12 : 6.6, k ? 12 : 6.6), new THREE.MeshBasicMaterial({ map: tex.sel, transparent: true, opacity: .55, depthWrite: false, color: GFX.hot(u.team ? 0xff6a55 : 0x5aa8ff, 1.5), blending: THREE.AdditiveBlending })); foot.rotation.x = -Math.PI / 2; foot.position.y = .12; foot.renderOrder = 2; G.add(foot); o.foot2 = foot;
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(.1, .17, 1, 8, 1, true).rotateX(Math.PI / 2).translate(0, 0, .5), new THREE.MeshBasicMaterial({ color: GFX.hot(0xff1a10, 1.7), transparent: true, opacity: 0, depthWrite: false, depthTest: false })); beam.renderOrder = 7; beam.frustumCulled = false; const core = new THREE.Mesh(beam.geometry, new THREE.MeshBasicMaterial({ color: GFX.hot(0xffd8b0, 2.6), transparent: true, depthWrite: false, depthTest: false })); core.scale.set(.35, .35, 1); core.renderOrder = 8; core.frustumCulled = false; beam.add(core); beam.position.y = cr.position.y; beam.visible = false; G.add(beam); o.beam = beam; o.h = k ? 8 : 7.4 + u.tier * .5; const rr = new THREE.Mesh(new THREE.PlaneGeometry((u.rng + .9) * 2, (u.rng + .9) * 2), new THREE.MeshBasicMaterial({ map: tex.range, transparent: true, opacity: 0, depthWrite: false, color: RED })); rr.rotation.x = -Math.PI / 2; rr.position.y = .1; rr.renderOrder = 2; G.add(rr); o.range = rr; w3(G, u.x, u.y); }
    else { const key = u.sub + (u.kind === 'minion' ? u.team : ''); geos[key] = geos[key] || build(mobRows(u)); o.obj = new THREE.Group(); o.tilt = new THREE.Mesh(geos[key], GFX.material(u.kind === 'minion' ? TEAM_COL[u.team] : '#ffb060', .4)); o.tilt.castShadow = true; o.obj.add(o.tilt); if (u.boss) o.obj.scale.setScalar(u.sub === 'colossus' ? 1 : .95); else if (u.sub === 'colossus') o.obj.scale.setScalar(.72); o.h = { ember: 3, azure: 3, beetle: 1.9, howler: 2.2, wyrm: 5.2, colossus: u.kind === 'minion' ? 4.2 : 5.6 }[u.sub]; }
    scene.add(o.obj); units.set(u.id, o); return o;
  }
  const seen = u => !g || !me || u.team === me.team || u.seen[me.team];
  function drawUnits(dt, al) {
    for (const k in minions) minions[k].count = 0; const sh = minions.shadow; let ns = 0; const addSh = (x, y, s) => { if (ns < 200) { dummy.position.set(x + .12, .08, -y + .08); dummy.rotation.set(0, 0, 0); dummy.scale.set(s, 1, s); dummy.updateMatrix(); sh.setMatrixAt(ns++, dummy.matrix); } };
    for (const u of g.units) {
      const x = u.px + (u.x - u.px) * al, y = u.py + (u.y - u.py) * al; u.rx = x; u.ry = y;
      if (u.kind === 'minion' && u.sub !== 'colossus') { if (u.dead || u.wait > 0 || !seen(u) || !near(x, y, 40)) continue; const m = minions[u.sub + u.team]; if (!m || m.count >= 80) continue; u.rf = turn(u.rf ?? u.f, u.f, dt * 10); const w = T * 11 + u.id, an = u.anim ? Math.sin(Math.min(1, u.anim.t / u.anim.d) * Math.PI) : 0; dummy.position.set(x, u.sub === 'siege' ? 0 : Math.abs(Math.sin(w)) * .13 * (u.mv ? 1 : 0) + (u.air ? Math.sin(u.air.t / u.air.d * 3.14) * 2 : 0), -y); dummy.rotation.set(an * .4 + (u.stun ? .15 : 0), Math.atan2(Math.cos(u.rf), -Math.sin(u.rf)), u.mv && u.sub !== 'siege' ? Math.sin(w) * .1 : 0); const s = u.sup ? 1.55 : 1.28; dummy.scale.set(s, s, s); dummy.updateMatrix(); m.setMatrixAt(m.count++, dummy.matrix); addSh(x, y, u.sub === 'siege' ? 2.6 : 1.7); continue; }
      let o = units.get(u.id); if (!o) { if (u.dead && u.kind !== 'turret') continue; o = addUnit(u); }
      if (u.kind === 'turret' || u.kind === 'core') { if (u.dead) { if (!o.broken) { o.broken = 1; o.obj.remove(o.cr); if (u.kind === 'core') coreFall(u, o.cr); o.obj.remove(o.range); o.obj.remove(o.halo); o.obj.remove(o.foot2); o.obj.remove(o.beam); o.body.geometry = geos.rub || (geos.rub = build(rubbleRows())); effect({ n: 'slam', x: u.x, y: u.y, r: 6, c: u.team ? 0xff6a55 : 0x6aa5ff }); } continue; } o.cr.rotation.y += dt * (u.tgt ? 4 : 1.2); o.cr.position.y += Math.sin(T * 2 + u.id) * .003; o.halo.rotation.y -= dt * (u.tgt ? 2.6 : .7); o.halo.position.y = o.cr.position.y + Math.sin(T * 1.6 + u.id) * .12;
        /* struck: the crystal flares and stone chips fly */
        if (u.hp < o.hp - .5) { o.flash = 1; if (seen(u) && near(u.x, u.y, 30) && Math.random() < .5) FXKit.emit(u.x, u.y, 2.6, { n: 6, c: 0xfff0d0, c2: u.team ? 0xff6a55 : 0x6aa5ff, shape: 'shard', speed: 7, up: 4, grav: -16, size: .5, life: .4 }); } o.hp = u.hp; o.flash = Math.max(0, o.flash - dt * 5); o.cr.material.emissiveIntensity = 1.25 + o.flash * 3 + (u.tgt ? .5 : 0);
        /* aimed at you: a red line from the crystal */
        const aimed = !!me && u.tgt === me && !me.dead; o.beam.visible = aimed; if (aimed) { const dx = (me.rx ?? me.x) - u.x, dy = (me.ry ?? me.y) - u.y, dz = 1.4 - o.beam.position.y; o.beam.lookAt(u.x + dx, 1.4, -(u.y + dy)); o.beam.scale.set(1, 1, Math.hypot(dx, dy, dz)); o.beam.material.opacity = .72 + Math.sin(T * 18) * .2; } if (me && u.team !== me.team) { const d = Math.hypot(me.x - u.x, me.y - u.y), want = !me.dead && d < u.rng + 6 ? (u.tgt === me ? .95 : .4) : 0; o.range.material.opacity += (want - o.range.material.opacity) * Math.min(1, dt * 8); o.range.visible = o.range.material.opacity > .01; } else o.range.visible = false; addSh(u.x + 1, u.y - .4, u.kind === 'core' ? 13 : 7); continue; }
      const vis = seen(u) && !(u.dead && T - (o.deadT || T) > 1) && near(x, y, 44); if (u.dead && !o.deadT) o.deadT = T; if (!u.dead && o.deadT) { o.deadT = 0; o.tilt.rotation.set(0, 0, 0); } o.obj.visible = vis && !(u.unt && u.lock && u.hero === 'kiri' && Math.sin(T * 60) > 0); if (!vis) continue;
      u.rf = turn(u.rf ?? u.f, u.f, dt * 14); o.obj.rotation.y = Math.atan2(Math.cos(u.rf), -Math.sin(u.rf)); const air = (u.hop || 0) + (u.air ? Math.sin(u.air.t / u.air.d * 3.14) * 2.4 : 0); w3(o.obj, x, y, air); addSh(x, y, u.kind === 'hero' ? 2.2 : u.r * 2.8);
      if (u.kind === 'hero') { const sp = Math.hypot(u.x - u.px, u.y - u.py) / STEP; o.mv += ((u.mv || u.dash ? 1 : 0) - o.mv) * Math.min(1, dt * 12); o.w += dt * (4 + sp * 1.4); let an = null; if (u.anim) an = { k: u.anim.k, q: Math.min(1, u.anim.t / u.anim.d) }; if (u.recall) an = { k: 'cast', q: .4 }; poseRig(o.rig, o.w, u.lock ? 0 : o.mv, an, T + u.id); if (me && u.print && u.team !== me.team && u.print[me.team] > g.t && !u.dead && T - (o.step || 0) > .18) { o.step = T; o.foot = -(o.foot || 1); decal('disc', 0xffb347, x - Math.sin(u.rf || 0) * .3 * o.foot, y + Math.cos(u.rf || 0) * .3 * o.foot, .75, .45, u.rf || 0, 3, { from: .9, op: 1 }); } if (u.anim && u.anim.k === 'atk') { if (!o.swung && u.anim.t / u.anim.d > .28) { o.swung = 1; VFX.attack(KIT, u, x, y, u.rf, o.rig); } if (u.anim.t / u.anim.d < .2) o.swung = 0; } else o.swung = 0; const M1 = o.rig.mat, inv = u.inv > 0, bush = u.bush >= 0; const op = inv ? .35 : bush && u.team === me?.team ? .6 : 1; if (M1.opacity !== op) { M1.opacity = op; M1.transparent = op < 1; M1.needsUpdate = true; for (const k of [...(o.rig.inks || [o.rig.ink]), ...(o.rig.also || [])]) { k.opacity = op; k.transparent = op < 1; k.needsUpdate = true; } if (o.rig.face) o.rig.face.material.opacity = op; } o.flash = Math.max(0, o.flash - dt * 6); const gl = g.has(u, 'glow'); M1.emissive.setHex(gl ? gl.v : u.stun ? 0x4a78a8 : 0xffffff); M1.emissiveIntensity = Math.max(o.flash * .55, gl ? .22 + Math.sin(T * 9) * .1 : u.stun ? .3 : 0); for (const k of o.rig.also || []) k.emissiveIntensity = M1.emissiveIntensity; FXKit.aura(o, u, x, y, dt); if (u.em && Math.random() < .12) puff(x, y, .2, 0xff7a3a, 1, .8, .7, .4, 3, 1); if (u.az && Math.random() < .12) puff(x, y, .2, 0x6ac4ff, 1, .8, .7, .4, 3, 1); if (u.recall && Math.random() < .6) puff(x, y, .2, u.team ? 0xff8a7a : 0x8ab8ff, 1, 1.4, .8, .5, 5, 2.4); }
      else { if (u.anim && u.anim.k === 'atk') { const q = u.anim.t / u.anim.d; if (!o.swung && q > .45) { o.swung = 1; if (GFX.tier !== 'low') { if (u.kind === 'minion') FXKit.emit(x + Math.cos(u.rf) * .8, y + Math.sin(u.rf) * .8, .8, { n: 3, c: 0xffffff, c2: u.team ? 0xff6a55 : 0x6aa5ff, shape: 'spark', mode: 'cone', dir: u.rf, speed: 5, up: 1, size: .6, life: .18 }); else if (u.kind !== 'turret' && u.kind !== 'core') FXKit.slash(x, y, 1, u.rf, u.r * 1.9, 0xffe0b0, .22, { arc: 2.2 }); } } if (q < .2) o.swung = 0; } const an = u.anim ? Math.sin(Math.min(1, u.anim.t / u.anim.d) * Math.PI) : 0; o.tilt.rotation.x = an * .35; o.tilt.position.y = u.mv ? Math.abs(Math.sin(T * 8 + u.id)) * .15 : Math.sin(T * 1.8 + u.id) * .04; o.tilt.position.z = an * .5; o.flash = Math.max(0, o.flash - dt * 6); o.tilt.material.emissive.setHex(0xffffff); o.tilt.material.emissiveIntensity = o.flash * .4; }
      if (u.dead) { const q = Math.min(1, (T - o.deadT) / .5); o.tilt.rotation.x = -1.5 * easeOut(q); o.obj.position.y = -Math.max(0, T - o.deadT - .6) * 2; }
    }
    sh.count = ns; sh.instanceMatrix.needsUpdate = true; for (const k in minions) minions[k].instanceMatrix.needsUpdate = true;
    for (const [id, o] of units) if (!g.byId.has(id) && o.u.kind !== 'turret') { scene.remove(o.obj); units.delete(id); }
  }
  const turn = (a, b, k) => { let d = b - a; d = Math.atan2(Math.sin(d), Math.cos(d)); return a + d * Math.min(1, k); };

  /* ---------- Projectiles and zones ---------- */
  const PJ = { a_rafe: () => [['s', [.14, 8, 6], '#ffffff', [0, 0, 0], [0, 0, 0], [1, 1, 4.6]]], a_wrenna: () => [['c', [.05, .05, 1.7, 5], '#8a6238', [0, 0, -.2], [1.57, 0, 0]], ['k', [.17, .55, 4], '#ffffff', [0, 0, .85], [1.57, 0, 0]], ['b', [.36, .03, .42], '#ffffff', [0, 0, -.95]], ['b', [.03, .36, .42], '#ffffff', [0, 0, -.95]]], a_liora: () => [['i', [.3, 1], '#ffffff'], ['t', [.5, .05, 6, 18], '#ffffff']], a_ignara: () => [['i', [.34, 1], '#ffffff'], ['k', [.3, .9, 7], '#ffb060', [0, 0, -.55], [-1.57, 0, 0]]], a_nivara: () => [['o', [.3], '#ffffff', [0, 0, 0], [0, 0, 0], [.75, .75, 2.6]], ['o', [.16], '#ffffff', [.26, .1, -.4], [0, 0, 0], [.6, .6, 2]], ['o', [.14], '#ffffff', [-.24, -.06, -.55], [0, 0, 0], [.6, .6, 2]]], a_tallow: () => [['o', [.24], '#ffffff', [0, 0, .1], [0, 0, 0], [.8, .8, 2.4]], ['b', [.5, .06, .06], '#ffffff', [0, 0, -.2]], ['b', [.06, .5, .06], '#ffffff', [0, 0, -.2]]], shot: () => [['i', [.22, 1], '#ffffff']], pellet: () => [['i', [.16, 0], '#ffffff']], bolt: () => [['i', [.42, 1], '#ffffff']], orb: () => [['i', [.46, 1], '#ffffff']], fire: () => [['i', [.55, 1], '#ffffff']], knife: () => [['k', [.16, 1.1, 4], '#ffffff', [0, 0, 0], [1.57, 0, 0]], ['b', [.4, .07, .08], '#cccccc', [0, 0, -.4]]], lance: () => [['o', [.4], '#ffffff', [0, 0, 0], [0, 0, 0], [.6, .6, 3]]], slug: () => [['s', [.16, 8, 6], '#ffffff', [0, 0, 0], [0, 0, 0], [1, 1, 3]]], harpoon: () => [['c', [.06, .06, 2, 6], '#8a6238', [0, 0, -.6], [1.57, 0, 0]], ['k', [.24, .8, 4], '#ffffff', [0, 0, .7], [1.57, 0, 0]]], gust: () => [['t', [.9, .16, 14, 3], '#ffffff', [0, 0, 0], [1.57, 0, .07]]], sky: () => [['c', [.14, .14, 3.6, 6], '#ffffff', [0, 0, -1], [1.57, 0, 0]], ['k', [.55, 1.5, 4], '#ffffff', [0, 0, 1.4], [1.57, 0, 0]], ['b', [1, .08, .8], '#ddffaa', [0, 0, -2.6]]] };
  const pmats = {}; const pm = c => pmats[c] || (pmats[c] = new THREE.MeshBasicMaterial({ color: GFX.hot(c, 2), vertexColors: true })); const gm = {};
  let ropeG, rope;
  /* Trail width and length by kind, and what flies off it. */
  const WAKE = { a_rafe: [.17, 14], a_wrenna: [.15, 13], a_liora: [.4, 12], a_ignara: [.46, 12], a_nivara: [.28, 13], a_tallow: [.22, 11], shot: [.13, 8], pellet: [.1, 8], bolt: [.34, 10], orb: [.65, 15], fire: [.8, 15], knife: [.16, 9], lance: [.5, 18], slug: [.2, 11], harpoon: [.09, 8], gust: [.8, 12], sky: [1.2, 22] };
  const SHED = {
    a_liora: (x, y, z, c) => FXKit.emit(x, y, z, { n: 1, c: 0xffffff, c2: c, shape: 'star', speed: 1.4, up: .4, grav: -1, size: .7, life: .35 }),
    a_ignara: (x, y, z, c) => FXKit.emit(x, y, z, { n: 2, c: 0xffd070, c2: c, shape: 'ember', speed: 1.4, up: 1, grav: 1, size: .55, life: .35 }),
    a_nivara: (x, y, z, c) => FXKit.emit(x, y, z, { n: 1, c: 0xffffff, c2: c, shape: 'shard', speed: 1.4, up: .3, grav: -5, size: .42, life: .35 }),
    a_wrenna: (x, y, z, c) => { if (Math.random() < .5) FXKit.emit(x, y, z, { n: 1, c, shape: 'leaf', speed: 1.2, up: .6, grav: -3, size: .45, life: .4 }); },
    a_tallow: (x, y, z, c) => FXKit.emit(x, y, z, { dust: 1, shape: 'smoke', n: 1, c: 0xd8c8a0, speed: .4, up: .4, grav: 0, size: .7, grow: 2, life: .4, alpha: .45 }),
    fire: (x, y, z, c) => { FXKit.emit(x, y, z, { n: 3, c: 0xfff0b0, c2: c, shape: 'ember', speed: 2, up: 1, grav: 1, size: .8, life: .4 }); FXKit.emit(x, y, z, { dust: 1, shape: 'smoke', n: 1, c: 0x3a2c28, speed: .5, up: 1, grav: 0, size: 1.2, grow: 2, life: .55, alpha: .4 }); },
    orb: (x, y, z, c) => FXKit.emit(x, y, z, { n: 2, c: 0xffffff, c2: c, shape: 'star', speed: 2.4, up: 1, grav: -1, size: .8, life: .45 }),
    lance: (x, y, z, c) => { FXKit.emit(x, y, z, { n: 2, c: 0xffffff, c2: c, shape: 'shard', speed: 2, up: .5, grav: -6, size: .55, life: .4 }); FXKit.emit(x, y, z, { n: 1, c, shape: 'star', speed: .6, up: 0, grav: 0, size: .9, life: .35 }); },
    gust: (x, y, z, c) => FXKit.emit(x, y, z, { n: 2, c, shape: 'leaf', mode: 'ring', radius: .8, speed: 2, up: 1, grav: -2, size: .6, life: .45 }),
    sky: (x, y, z, c) => { FXKit.emit(x, y, z, { n: 4, c: 0xffffff, c2: c, shape: 'star', speed: 3, up: 1, grav: -2, size: 1.2, life: .55 }); FXKit.emit(x, y, z, { n: 2, c, shape: 'leaf', speed: 3, up: 2, grav: -5, size: .7, life: .6 }); },
    harpoon: (x, y, z, c) => { if (Math.random() < .5) FXKit.emit(x, y, z, { n: 1, c, shape: 'ring', speed: .8, up: .5, grav: -5, size: .4, life: .35 }); }
  };
  /* What a shot does where it lands. */
  function impact(h) {
    const { look, c, x, y, z } = h, E = FXKit.emit; if (!near(x, y, 30)) return;
    if (look === 'pellet') { E(x, y, z, { n: 4, c: 0xffffff, c2: c, shape: 'spark', speed: 6, up: 2, grav: -10, size: .6, life: .2 }); return; }
    const sparks = (n, speed, c2 = c) => E(x, y, z, { n, c: 0xffffff, c2, shape: 'spark', speed, up: 3, grav: -12, drag: 2, size: 1, life: .3 });
    if (look === 'bolt') { spark(x, y, z - .3, c, 3.4, .2); decal('shock', c, x, y, 4.2, 4.2, 0, .35, { from: .15 }); FXKit.dome(x, y, 1.7, c, .3); sparks(20, 12); light(x, y, c, 3, .3); return; }
    if (!look.startsWith('a_')) return;
    spark(x, y, 1.3, c, 1.8, .12); decal('shock', c, x, y, 2.4, 2.4, 0, .24, { from: .25 });
    if (look === 'a_rafe') { sparks(12, 13, 0xffb040); E(x, y, .5, { dust: 1, shape: 'smoke', n: 3, c: 0xb8a890, speed: 2, up: 1, size: 1, grow: 1.8, life: .45, alpha: .5 }); }
    else if (look === 'a_wrenna') { sparks(6, 8); E(x, y, 1.2, { n: 9, c, c2: 0x3a6a10, shape: 'leaf', speed: 4, up: 3, grav: -8, size: .55, life: .5 }); }
    else if (look === 'a_liora') E(x, y, 1.2, { n: 14, c: 0xffffff, c2: c, shape: 'star', mode: 'ring', radius: .3, speed: 5, drag: 3, up: 1, grav: -2, size: .9, life: .4 });
    else if (look === 'a_ignara') { E(x, y, 1, { n: 14, c: 0xffd070, c2: c, shape: 'ember', speed: 5, up: 3, grav: -5, size: .8, life: .45 }); FXKit.dome(x, y, 1.1, c, .22); }
    else if (look === 'a_nivara') { E(x, y, 1.2, { n: 12, c: 0xffffff, c2: c, shape: 'shard', speed: 6, up: 3, grav: -12, size: .55, life: .4 }); decal('frost', c, x, y, 2.2, 2.2, Math.random() * 6, .7, { hold: 1, op: .7 }); }
    else if (look === 'a_tallow') { sparks(8, 9); E(x, y, .8, { dust: 1, shape: 'smoke', n: 4, c: 0xe8dcb8, speed: 2.4, up: 1, size: .9, grow: 1.8, life: .45, alpha: .55 }); }
  }
  function drawProj(dt, al) {
    const live = new Set(); let rp = null; for (const p of g.projs) { const x = p.px + (p.x - p.px) * al, y = p.py + (p.y - p.py) * al; if (!near(x, y, 40)) continue; live.add(p.id); const look = p.look === 'shot' && p.src && PJ['a_' + p.src.hero] ? 'a_' + p.src.hero : p.look; let m = projM.get(p.id); if (!m) { geos['p' + look] = geos['p' + look] || build(PJ[look]()); m = new THREE.Mesh(geos['p' + look], pm(p.c)); if (look === 'bolt') { spark(x, y, p.z || 1.2, p.c, 3.6, .2); FXKit.emit(x, y, p.z || 1.2, { n: 14, c: 0xffffff, c2: p.c, shape: 'spark', mode: 'implode', radius: 1.8, life: .18, size: .8, grav: 0, drag: 0 }); } const s = new THREE.Sprite(gm[p.c] || (gm[p.c] = glowMat(p.c, 1.3))); s.scale.setScalar(look === 'shot' || look === 'slug' || look === 'a_rafe' || look === 'a_wrenna' ? 1.5 : look.startsWith('a_') ? 2 : 2.8); m.add(s); if (SHED[look] && look !== 'harpoon' && !look.startsWith('a_')) { const h = new THREE.Sprite(gm.hot || (gm.hot = glowMat(0xffffff, 1.6))); h.scale.setScalar(1.1); m.add(h); } const w = WAKE[look] || WAKE.shot; m.userData.trail = FXKit.trail(p.c, w[0], w[1]); scene.add(m); projM.set(p.id, m); } const z = p.z || 1.2; w3(m, x, y, z); m.rotation.y = p.look === 'gust' ? T * -22 : Math.atan2(p.dx, -p.dy); m.userData.trail.push(x, y, z); if (SHED[look]) SHED[look](x, y, z, p.c); m.userData.hit = { look, c: p.c, x, y, z }; if (p.rope) rp = [p.src.rx ?? p.src.x, p.src.ry ?? p.src.y, x, y]; }
    for (const [id, m] of projM) if (!live.has(id)) { if (m.userData.hit) impact(m.userData.hit); m.userData.trail.release(); scene.remove(m); projM.delete(id); }
    if (!rope) { ropeG = new THREE.CylinderGeometry(.05, .05, 1, 5); ropeG.rotateX(Math.PI / 2); rope = new THREE.Mesh(ropeG, bmat(0x9a7448)); scene.add(rope); } rope.visible = !!rp; if (rp) { const dx = rp[2] - rp[0], dy = rp[3] - rp[1]; w3(rope, (rp[0] + rp[2]) / 2, (rp[1] + rp[3]) / 2, 1.2); rope.scale.z = Math.hypot(dx, dy); rope.rotation.y = Math.atan2(dx, -dy); }
  }
  /* A turning painting laid over a zone. */
  function layer(m, map, color, scale, spin, op) { const l = new THREE.Mesh(m.geometry, FXKit.painting()), U = l.material.uniforms; U.map.value = tex[map]; U.c.value.copy(GFX.hot(color, .85)); U.cover.value = .72; U.o.value = 0; l.rotation.order = 'YXZ'; l.rotation.x = -Math.PI / 2; l.renderOrder = 4; l.userData = { scale, spin, op: op * .7 }; scene.add(l); (m.userData.layers = m.userData.layers || []).push(l); }
  /* What a zone raises the moment it appears. */
  function raise(z, m) {
    if (z.look !== 'wire' && z.look !== 'claim') layer(m, 'ring', z.c, 1.03, 0, 1.3);
    if (z.look === 'blizzard') { layer(m, 'swirl', z.c, 1.05, -4, .7); layer(m, 'frost', z.c, .95, .25, .5); }
    else if (z.look === 'dawn') { layer(m, 'rays', z.c, 1.05, .6, .55); layer(m, 'magic', z.c, .9, -.9, .7); FXKit.pillar(z.x, z.y, z.c, 1.2, z.dur, 11); }
    else if (z.look === 'briar') { layer(m, 'fissure', z.c, 1.05, 0, .65); FXKit.crystals(z.x, z.y, z.r, 0x5f7f24, 24, z.dur, { glow: .2, h: .8, inner: true, shatter: false }); }
    else if (z.look === 'claim') { layer(m, 'magic', z.c, .8, .8, .75); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; FXKit.pillar(z.x + Math.cos(a) * z.r, z.y + Math.sin(a) * z.r, z.c, .22, z.dur, 5); } }
    else if (z.look === 'flare') layer(m, 'rays', z.c, 1, -.7, .45);
    else if (z.look === 'wire') { FXKit.pillar(z.x0, z.y0, z.c, .16, z.dur, 3); FXKit.pillar(z.x1, z.y1, z.c, .16, z.dur, 3); }
  }
  function drawZones(dt) {
    const live = new Set(); for (const z of g.zones) { live.add(z.id); let m = zoneM.get(z.id); if (!m) { m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: z.look === 'claim' ? tex.hex : z.look === 'wire' ? null : tex.disc, color: GFX.hot(z.c, z.look === 'claim' || z.look === 'wire' ? 1.8 : 1), transparent: true, opacity: 0, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.renderOrder = 3; scene.add(m); zoneM.set(z.id, m); raise(z, m); } const f = z.follow; w3(m, f ? f.rx ?? f.x : z.x, f ? f.ry ?? f.y : z.y, .11); const q = Math.min(1, z.t * 4), k = z.r * 2 * easeOut(q); m.scale.set(k, k, 1); m.material.opacity = .24 * Math.min(1, (z.dur - z.t) * 4 + .1);
      for (const l of m.userData.layers || []) { const u = l.userData; w3(l, f ? f.rx ?? f.x : z.x, f ? f.ry ?? f.y : z.y, .16); l.scale.set(k * u.scale, k * u.scale, 1); l.rotation.y = z.t * u.spin; l.material.uniforms.o.value = u.op * Math.min(1, (z.dur - z.t) * 3, z.t * 5); l.material.uniforms.cut.value = Math.max(0, 1 - (z.dur - z.t) * 2.5) * .8; }
      if (z.look === 'wire') { w3(m, (z.x0 + z.x1) / 2, (z.y0 + z.y1) / 2, .2); m.scale.set(z.r * 2, .16, 1); m.rotation.z = Math.atan2(z.y1 - z.y0, z.x1 - z.x0); m.material.opacity = Math.min(1, (z.dur - z.t) * 4); if (Math.random() < .5) { const t = Math.random(); puff(z.x0 + (z.x1 - z.x0) * t, z.y0 + (z.y1 - z.y0) * t, .3, 0xfff1c0, 1, .4, .5, .35, 1, .6); } continue; }
      if (z.look === 'claim') { m.material.opacity = .9 * Math.min(1, (z.dur - z.t) * 3); if (Math.random() < .6) { const a = Math.floor(Math.random() * 6) * Math.PI / 3; puff(z.x + Math.cos(a) * z.r, z.y + Math.sin(a) * z.r, .2, 0xffd070, 1, .2, .9, .5, 3, 1); } continue; }
      if (z.look === 'flare') { puff(z.x, z.y, 3.2, 0xffd070, 2, .8, .5, .9, 1, .5); puff(z.x, z.y, 3, 0xff7a2a, 1, 1.4, 1, .6, -3, 0); if (Math.random() < .2) light(z.x, z.y, 0xffa63a, 3, .4); continue; } const n = z.look === 'blizzard' ? 5 : 2; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * z.r, X = m.position.x + Math.cos(a) * r, Y = -m.position.z + Math.sin(a) * r; if (z.look === 'blizzard') puff(X, Y, 4.5, 0xffffff, 1, 2.6, .8, .38, -5, -1); else if (z.look === 'dawn') puff(X, Y, .1, 0xffe08a, 1, .3, 1, .45, 2.5, 1.2); else puff(X, Y, .1, 0x8fbf3a, 1, .5, .5, .4, -2, 2); } }
    for (const [id, m] of zoneM) if (!live.has(id)) { for (const l of m.userData.layers || []) { scene.remove(l); } scene.remove(m); zoneM.delete(id); }
  }

  /* ---------- Aim guides ---------- */
  function makeAim() { const mk = (t, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex[t], color: c, transparent: true, opacity: .75, depthWrite: false, depthTest: false })); m.rotation.order = 'YXZ'; m.rotation.x = -Math.PI / 2; m.visible = false; m.renderOrder = 8; scene.add(m); return m; }; aim = { ring: mk('range', 0xffffff), dir: mk('arrow', 0xffffff), pos: mk('disc', 0xffffff), cone: mk('cone', 0xffffff), lock: mk('sel', 0xff4a36) }; }
  function guide(s, a, cancel) { const c = cancel ? 0xff5442 : 0x3f8cff; for (const k of ['ring', 'dir', 'pos', 'cone']) aim[k].visible = false; if (!s || !me || me.dead) return; const x = me.rx ?? me.x, y = me.ry ?? me.y, set = (m, X, Y, w, h, r) => { m.visible = true; m.material.color.setHex(c); w3(m, X, Y, .14); m.scale.set(w, h, 1); m.rotation.y = r; }; const rg = Math.min(s.rng || s.r || 0, 16); if (rg) set(aim.ring, x, y, rg * 2, rg * 2, 0); aim.ring.material.opacity = .9; aim.ring.material.color.setHex(cancel ? 0xff5442 : 0xffffff); if (!a) return; const q = Math.atan2(a.dy, a.dx); if (s.type === 'dir') { if (s.cone) set(aim.cone, x, y, s.rng * 2, s.rng * 2 * Math.min(1.1, s.cone), q); else { const L = Math.min(s.rng, 16); set(aim.dir, x + a.dx * L / 2, y + a.dy * L / 2, (s.w || 1.5) + .5, L, q - Math.PI / 2); } } else if (s.type === 'pos') set(aim.pos, a.x, a.y, s.r * 2, s.r * 2, 0); else if (a.t) set(aim.pos, a.t.x, a.t.y, 3, 3, 0); }

  /* ---------- Fog of war ---------- */
  let fogN = 0; function fog() { if (fogN++ % 8) return; const x = fogC.getContext('2d'), k = 128 / M; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, 128, 128); x.fillStyle = 'rgba(18,24,48,.5)'; x.fillRect(0, 0, 128, 128); x.globalCompositeOperation = 'destination-out'; for (const z of g.zones) if (z.sight && z.team === me.team) { const R = z.r * 1.6 * k, X = z.x * k, Y = 128 - z.y * k, q = x.createRadialGradient(X, Y, R * .5, X, Y, R); q.addColorStop(0, '#000'); q.addColorStop(1, 'transparent'); x.fillStyle = q; x.beginPath(); x.arc(X, Y, R, 0, 7); x.fill(); } for (const u of g.units) { if (u.dead || u.team !== me.team || (u.kind === 'minion' && u.id % 2)) continue; const r = u.sight * k, a = u.x * k, b = 128 - u.y * k, q = x.createRadialGradient(a, b, r * .7, a, b, r); q.addColorStop(0, '#000'); q.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = q; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } fogT.needsUpdate = true; }

  /* ---------- Overlay: bars, names, numbers ---------- */
  function project(x, y, z) { tmp.set(x, z, -y).project(cam); return [(tmp.x * .5 + .5) * W, (-tmp.y * .5 + .5) * H]; }
  const rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); };
  const OUT = '#1d1726';
  function overlay(dt) {
    ctx.clearRect(0, 0, W, H); FXKit.paint(ctx, W, H); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const mt = me ? me.team : 0;
    const placed = [];
    for (const u of [...g.units].sort((a, b) => (b === me) - (a === me))) {
      if (u.dead || !seen(u) || u.wait > 0 || !near(u.rx ?? u.x, u.ry ?? u.y, 34)) continue; const o = units.get(u.id), h = u.kind === 'minion' && u.sub !== 'colossus' ? 2.3 : o ? o.h : 3, air = (u.hop || 0), [x, y] = project(u.rx ?? u.x, u.ry ?? u.y, h + .5 + air); if (x < -60 || x > W + 60 || y < -20 || y > H + 20) continue; const fr = u.hp / u.mhp, ally = u.team === mt;
      if (u.kind === 'hero') { const w = 66, X = Math.round(x - w / 2); let Y = Math.round(y - 6);
        /* Your bar keeps its place; others step upward until they no longer overlap. */
        for (let n = 0; n < 4 && placed.some(p => Math.abs(p[0] - X) < w + 12 && Math.abs(p[1] - Y) < 22); n++) Y -= 22; placed.push([X, Y]);
        ctx.save(); ctx.translate(x, Y); ctx.scale(.85, .85); ctx.translate(-x, -Y);
        const hc = u === me ? '#5fd24a' : ally ? '#4a9cf0' : '#ee5040';
        ctx.fillStyle = 'rgba(12,10,22,.82)'; rr(X - 3, Y - 3, w + 6, 15, 5); ctx.fill(); ctx.strokeStyle = u === me ? '#f6d57a' : 'rgba(255,255,255,.3)'; ctx.lineWidth = 1; ctx.stroke();
        const tot = Math.max(u.mhp, u.hp + u.shield), hw = w * u.hp / tot; u.lagHp = u.lagHp === undefined || u.lagHp < u.hp ? u.hp : u.lagHp + (u.hp - u.lagHp) * Math.min(1, dt * 5);
        ctx.fillStyle = 'rgba(255,240,210,.8)'; ctx.fillRect(X, Y, w * u.lagHp / tot, 7); ctx.fillStyle = hc; ctx.fillRect(X, Y, hw, 7);
        if (u.shield > 0) { ctx.fillStyle = '#f4f1e6'; ctx.fillRect(X + hw, Y, Math.min(w - hw, w * u.shield / tot), 7); }
        ctx.fillStyle = 'rgba(12,10,22,.75)'; const st = 1000 / tot * w; if (st > 4) for (let q = st; q < w; q += st) ctx.fillRect(X + q, Y, 1, 4);
        ctx.fillStyle = '#4fb4ff'; ctx.fillRect(X, Y + 8, w * u.mana / u.mmp, 2);
        const lx = X - 9, ly = Y + 4, xp = u.lvl >= MAX_LVL ? 1 : Math.min(1, u.xp / XP_NEED(u.lvl));
        ctx.fillStyle = '#14101f'; ctx.beginPath(); ctx.arc(lx, ly, 12.5, 0, 7); ctx.fill();
        /* the ring fills with experience and starts again at each level */
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.beginPath(); ctx.arc(lx, ly, 10.5, 0, 7); ctx.stroke(); if (xp > 0) { ctx.strokeStyle = u === me ? '#ffd75e' : ally ? '#63c2ff' : '#ff7a62'; ctx.beginPath(); ctx.arc(lx, ly, 10.5, -Math.PI / 2, -Math.PI / 2 + xp * Math.PI * 2); ctx.stroke(); } ctx.fillStyle = '#fff'; ctx.font = '800 10px Figtree,sans-serif'; ctx.fillText(u.lvl, lx, ly + 1);
        const lab = u.stun ? 'Stunned' : u.root ? 'Rooted' : u.recall ? 'Recalling' : u === me ? '' : u.name; if (lab) text(lab, x, Y - 10, 11, u.stun || u.root ? '#ffe27a' : '#fff'); ctx.restore(); }
      else { const big = u.boss || u.kind === 'core' || u.kind === 'turret' || u.sub === 'colossus', w = big ? 76 : u.kind === 'monster' ? 44 : 30, hh = big ? 7 : 4; if (fr >= 1 && !big && u.kind === 'minion' && u.sub !== 'siege') { ctx.globalAlpha = .75; } ctx.fillStyle = OUT; ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, hh + 2); const low = me && !me.dead && !ally && u.kind === 'minion' && u.hp < me.atk * 1.02; ctx.fillStyle = low ? '#ffe27a' : u.kind === 'monster' ? '#ffb347' : ally ? '#4ba0ff' : '#ff4b3a'; ctx.fillRect(x - w / 2, y, w * fr, hh); ctx.globalAlpha = 1; if (big && g.invuln && (u.kind === 'turret' || u.kind === 'core') && u.team !== mt && near(u.x, u.y, 18) && g.invuln(u)) text('Protected', x, y - 10, 13, '#ffe9b8'); }
    }
    for (let i = nums.length - 1; i >= 0; i--) { const n = nums[i]; n.t += dt; const q = n.t / n.d; if (q >= 1) { nums.splice(i, 1); continue; } const [x, y] = project(n.x, n.y, 2.6); const e = easeOut(q); ctx.globalAlpha = q > .6 ? (1 - q) / .4 : 1; text(n.a, x + n.ox * e * 34, y - 14 - e * 34, n.sz * .68 * (1 + .5 * Math.max(0, 1 - q * 6)), n.c); ctx.globalAlpha = 1; }
  }
  function text(s, x, y, sz, c) { ctx.font = '800 ' + Math.round(sz) + 'px Figtree,sans-serif'; ctx.lineWidth = 3.5; ctx.lineJoin = 'round'; ctx.strokeStyle = OUT; ctx.strokeText(s, x, y); ctx.fillStyle = c; ctx.fillText(s, x, y); }
  const NC = { phy: '#ffd9a0', mag: '#8fd4ff', true: '#ffffff', crit: '#ff9a2e', heal: '#8df06a', gold: '#ffd84a', info: '#ffe9b8' };
  function number(e) { if (!me) return; const mine = e.s === me.id || e.id === me.id; if (!mine || !near(e.x, e.y, 26)) return; if (e.dot && e.a < 12) return; const toMe = e.id === me.id && e.c !== 'heal' && e.c !== 'gold'; if (nums.length > 40) nums.shift(); nums.push({ x: e.x, y: e.y, a: e.a, t: 0, d: e.c === 'gold' ? .95 : .75, ox: Math.random() * 2 - 1, sz: e.c === 'crit' ? 25 : e.dot ? 14 : e.a > 400 ? 22 : 18, c: toMe ? '#ff6a5a' : NC[e.c] }); }

  const hitAt = new Map();
  function landed(e) {
    const by = g.byId.get(e.id), u = g.byId.get(e.to); if (!by || !u || !near(e.x, e.y, 30) || !seen(u)) return;
    const key = e.id + ':' + e.to; if (T - (hitAt.get(key) ?? -9) < .24) return; hitAt.set(key, T);
    VFX.hit(KIT, by, e.i, e.x, e.y, Math.atan2(e.y - by.y, e.x - by.x), u.kind === 'hero');
  }
  function handle(e) { if (e.k === 'cast') { const u = g.byId.get(e.id); if (u && seen(u) && near(u.x, u.y, 34)) VFX.cast(KIT, u, e.i, u.rx ?? u.x, u.ry ?? u.y, u.f, e.ult); } else if (e.k === 'fx') effect(e); else if (e.k === 'impact') landed(e); else if (e.k === 'num') { number(e); const o = units.get(e.id); if (o && !e.dot && e.c !== 'heal' && e.c !== 'gold') o.flash = 1; } else if (e.k === 'hit') { if (near(e.x, e.y, 26)) { if (e.h) { const by = g.byId.get(e.id), c = VFX.color(by && by.hero); spark(e.x, e.y, 1.3, c, 1.7, .12); FXKit.emit(e.x, e.y, 1.3, { n: 14, c: 0xffffff, c2: c, shape: 'spark', speed: 11, up: 4, grav: -13, drag: 2, size: 1.1, life: .3 }); decal('shock', c, e.x, e.y, 2.8, 2.8, 0, .24, { from: .25 }); decal('slash', 0xffffff, e.x, e.y, 2.6, 2.6, Math.random() * 6, .16, { z: 1.4, ro: 12, from: .6 }); if (by === me) bump(.12, e); } else puff(e.x, e.y, 1.2, 0xe8dcc0, 2, 4, .22, .4, -4, 2); } } else if (e.k === 'die') { if (near(e.x, e.y, 34)) puff(e.x, e.y, .8, e.kind === 'minion' ? (e.team ? 0xff8a75 : 0x86b6ff) : 0xf4e4c0, e.kind === 'hero' ? 26 : 9, 4, .6, .7, -2, 3); if (e.kind === 'hero' && near(e.x, e.y, 34)) { FXKit.pillar(e.x, e.y, 0xbfd8ff, 1, 1); FXKit.dome(e.x, e.y, 3, 0xbfd8ff, .5); decal('shock', 0xffffff, e.x, e.y, 7, 7, 0, .5, { from: .1 }); FXKit.emit(e.x, e.y, 1, { n: 30, c: 0xffffff, c2: 0x6a8cff, shape: 'shard', speed: 7, up: 6, grav: -12, size: .7, life: .8 }); FXKit.emit(e.x, e.y, .6, { n: 12, c: 0xbfd8ff, shape: 'star', mode: 'disc', radius: .8, speed: .3, up: 4, grav: 1, size: 1, life: 1.2 }); bump(.3, e); } } else if (e.k === 'lvl') { const u = g.byId.get(e.id); if (u && seen(u)) effect({ n: 'beam', x: u.x, y: u.y, c: 0xffe27a }); } }

  /* ---------- Frames ---------- */
  /* Draw one of everything behind the versus screen. The driver builds a shader the first time it is needed, which
     holds up a frame; done here, no fight has to wait for it. (Effect materials are never disposed, see fxkit.js.) */
  function warm() {
    const x = focus.x, y = focus.y, c = 0xffffff, own = [], put = (geo, mat) => { const m = new THREE.Mesh(geo, mat); w3(m, x, y, 1); m.receiveShadow = true; scene.add(m); own.push(m); };
    FXKit.wave(x, y, 2, c, 1); FXKit.burst(x, y, 1, c, 1, 1); FXKit.dome(x, y, 2, c, 1); FXKit.pillar(x, y, c, 1, 1); FXKit.slash(x, y, 1, 0, 2, c, 1); FXKit.lightning(x, y, 1, x + 2, y, 1, c, 1); FXKit.crystals(x, y, 1, c, 4, 1, { shatter: false }); FXKit.rocks(x, y, 4, 1);
    const t = FXKit.trail(c, .2); for (let i = 0; i < 4; i++) t.push(x + i * .3, y, 1);
    spark(x, y, 1, c, 1, 1); streak(x, y, x + 2, y, c, .3, 1, 1); decal('magic', c, x, y, 2, 2, 0, 1); for (const k in tex) if (tex[k].isTexture) R.initTexture(tex[k]);
    const box = new THREE.BoxGeometry(1, 1, 1); box.setAttribute('color', new THREE.BufferAttribute(new Float32Array(72).fill(1), 3));
    put(box, bmat(c)); put(box, pm(c)); put(box, new THREE.MeshStandardMaterial());
    for (const map of [tex.disc, tex.hex, null]) put(box, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
    /* a sculpted champion may start out of sight, and has shaders of its own */
    const rigs = [...new Set(g.heroes.map(h => h.hero))].filter(id => Sculpts.has(id)).map(id => { const r = heroRig(id); r.root.traverse(m => { if (m.isMesh && !m.userData.ink) m.castShadow = m.receiveShadow = true; }); w3(r.root, x, y, 0); scene.add(r.root); return r; });
    frame(.06, 1); t.release(); for (const m of own) scene.remove(m); for (const r of rigs) { scene.remove(r.root); r.free(); } box.dispose();
    FXKit.clear(); while (anims.length) scene.remove(anims.pop().o); while (fxs.length) scene.remove(fxs.pop().m); shake = 0;
  }
  function start(game) { for (const [, o] of units) { scene.remove(o.obj); if (o.rig && o.rig.free) o.rig.free(); } units.clear(); for (const [, m] of projM) { if (m.userData.trail) m.userData.trail.release(); scene.remove(m); } projM.clear(); FXKit.clear(); for (const [, m] of zoneM) { for (const l of m.userData.layers || []) scene.remove(l); scene.remove(m); } zoneM.clear(); while (fxs.length) scene.remove(fxs.pop().m); while (anims.length) scene.remove(anims.pop().o); nums.length = 0; g = game; me = g.me; terrain(); focus.x = me.x; focus.y = me.y; for (const u of g.units) addUnit(u); R.setClearColor(0x16260f, 1); warm(); }
  function frame(dt, al, look) {
    T += dt; let tx = me.rx ?? me.x, ty = me.ry ?? me.y; if (look) { tx = look.x; ty = look.y; } let k = look ? Math.min(1, dt * 14) : Math.min(1, dt * 11); /* a match is over: glide to the core that fell */
    const fall = g.over && g.units.find(u => u.kind === 'core' && u.team !== g.over.win); if (fall) { tx = fall.x; ty = fall.y; k = Math.min(1, dt * 3.5); closing = Math.min(1, closing + dt / 1.4); } else closing = 0;
    focus.x += (tx - focus.x) * k; focus.y += (ty - focus.y) * k; if (!fall && Math.hypot(tx - focus.x, ty - focus.y) > 25) { focus.x = tx; focus.y = ty; }
    const asp = W / H, tn = Math.tan(19 * Math.PI / 180), D = clamp(Math.max(27, 10 / (tn * asp)), 27, 50) * zoom * (1 - .2 * (1 - (1 - closing) ** 2)), an = .98; shake = Math.max(0, shake - dt * 2.4); const sx = (Math.random() - .5) * shake, sy = (Math.random() - .5) * shake; const oy = asp < 1 ? -2 : -.6; cam.position.set(focus.x + sx, Math.sin(an) * D + sy, -(focus.y + oy) + Math.cos(an) * D); cam.lookAt(focus.x + sx, 0, -(focus.y + oy));
    drawUnits(dt, al); drawProj(dt, al); drawZones(dt); for (let i = fxs.length - 1; i >= 0; i--) if (!stepFx(fxs[i], dt)) { const f = fxs.splice(i, 1)[0]; scene.remove(f.m); pool[f.key].push(f.m); } for (let i = anims.length - 1; i >= 0; i--) if (!anims[i].fn(dt)) { const a = anims.splice(i, 1)[0]; scene.remove(a.o); }
    drift(dt); FXKit.step(dt, T, H * dpr * 1.45, fxScale()); stepLamps(dt); fog(); GFX.time.value = T; GFX.follow(focus.x, focus.y); const chosen = me.focus && g.byId.get(me.focus), lt = chosen && !chosen.dead ? chosen : me.lockT; aim.lock.visible = !!(lt && !lt.dead && !me.dead && seen(lt) && (lt === chosen || g.input.atk)); if (aim.lock.visible) { w3(aim.lock, lt.rx ?? lt.x, lt.ry ?? lt.y, .15); const s = lt.r * 3 + .8; aim.lock.scale.set(s, s, 1); }
    GFX.render(scene, cam, me.dead ? .35 : Math.max(0, .5 - me.hp / me.mhp) * .9); overlay(dt);
  }
  /* The air is never empty: leaves on the wind, and fireflies over the water. */
  let driftT = 0, fireT = 0;
  function drift(dt) {
    fireT += dt; if (fireT > .09) { fireT = 0; for (const f of TERRAIN.fires) if (near(f.x, f.y, 26)) { FXKit.emit(f.x, f.y, f.z, { n: 3, c: 0xffd060, c2: 0xd02800, mode: 'disc', radius: .2, speed: .2, up: 1.7, grav: 1.4, drag: .5, size: .85, grow: .2, life: .5 }); if (Math.random() < .12) FXKit.emit(f.x, f.y, f.z + .3, { n: 1, c: 0xffe0a0, shape: 'spark', speed: .8, up: 3.5, grav: -1, size: .5, life: .7 }); } }
    driftT += dt; if (driftT < .22 || GFX.tier === 'low') return; driftT = 0;
    const x = focus.x + (Math.random() - .5) * 34, y = focus.y + (Math.random() - .35) * 22, autumn = x + y > M;
    if (Math.abs(x + y - M) < 10) FXKit.emit(x, y, .6, { n: 2, c: 0xd8ff9a, c2: 0x3a8a40, mode: 'disc', radius: 2, speed: .5, up: .5, grav: .05, drag: .3, size: .3, grow: .6, life: 3.2 });
    else FXKit.emit(x, y, 3.5 + Math.random() * 3, { dust: 1, n: 2, shape: 'leaf', c: autumn ? 0x9a3a08 : 0x2f6a14, c2: autumn ? 0xc07a10 : 0x6a9a20, mode: 'disc', radius: 2.5, speed: 1.6, up: -.3, grav: -.35, drag: .25, size: .5, grow: 1, life: 4.5 });
  }
  function groundAt(px, py) { tmp.set(px / W * 2 - 1, -(py / H) * 2 + 1, .5).unproject(cam); const d = tmp.sub(cam.position), t = -cam.position.y / d.y; return { x: cam.position.x + d.x * t, y: -(cam.position.z + d.z * t) }; }
  /* The enemy under a finger, for tap to lock. Heroes are easier to hit than what stands around them. */
  function unitAt(px, py) {
    let best = null, bs = 1e9; if (!g || !me) return null;
    for (const u of g.units) {
      if (u.dead || u.team === me.team || !seen(u) || u.wait > 0 || !near(u.rx ?? u.x, u.ry ?? u.y, 34)) continue; const o = units.get(u.id), h = u.kind === 'minion' && u.sub !== 'colossus' ? 2.3 : o ? o.h : 3, hero = u.kind === 'hero';
      let d = 1e9; for (const k of [.2, .55, .95]) { const [x, y] = project(u.rx ?? u.x, u.ry ?? u.y, h * k); d = Math.min(d, Math.hypot(x - px, y - py)); }
      if (d < (hero ? 40 : 28) && d - (hero ? 14 : 0) < bs) { bs = d - (hero ? 14 : 0); best = u; }
    } return best;
  }
  function setLobby(id, tint) { if (lobbyRig) { lobby.remove(lobbyRig.root); if (lobbyRig.free) lobbyRig.free(); } lobbyRig = heroRig(id, tint); lobbyRig.born = T; lobbyRig.root.traverse(m => { if (m.isMesh && !m.userData.ink) m.castShadow = m.receiveShadow = true; }); lobby.add(lobbyRig.root); }
  function lobbyFrame(dt, box, spin) { T += dt; ctx.clearRect(0, 0, W, H); R.setClearColor(0, 0); R.setScissorTest(false); R.clear(); if (!lobbyRig || !box || box.width < 10) return; const q = Math.min(1, (T - lobbyRig.born) / .28), e = easeOut(q); lobbyRig.root.scale.setScalar(.8 + .2 * e); lobbyRig.root.rotation.y = spin; const phase = (T - lobbyRig.born) % 4.5; poseRig(lobbyRig, 0, 0, phase > 1 && phase < 1.8 ? { k: 'atk', q: (phase - 1) / .8 } : phase > 2.8 && phase < 3.7 ? { k: 'cast', q: (phase - 2.8) / .9 } : null, T); lobbyCam.aspect = box.width / box.height; const need = Math.max(4.7, 3.6 / lobbyCam.aspect) / 2 / Math.tan(15 * Math.PI / 180); lobbyCam.position.set(0, 2.7, need + 1); lobbyCam.lookAt(0, 1.72, 0); lobbyCam.updateProjectionMatrix(); R.toneMapping = THREE.ACESFilmicToneMapping; R.setViewport(box.x, H - box.y - box.height, box.width, box.height); R.setScissor(box.x, H - box.y - box.height, box.width, box.height); R.setScissorTest(true); R.render(lobby, lobbyCam); R.setScissorTest(false); R.setViewport(0, 0, W, H); }
  function portraits(size = 144) { const out = {}, c = R.domElement, pw = W, ph = H, pd = R.getPixelRatio(); R.setPixelRatio(1); R.setSize(size, size, false); R.setClearColor(0, 0); const pc = new THREE.PerspectiveCamera(26, 1, .1, 30); lobby.userData.ped.visible = false; const pl = new THREE.DirectionalLight(0xffffff, .5); pl.position.set(2, 3, 8); lobby.add(pl); for (const id of HERO_IDS) { const r = heroRig(id); poseRig(r, 0, 0, null, 0); r.root.rotation.y = -.35; lobby.add(r.root); const y = r.big ? 2.75 : r.hip + 1.35; pc.position.set(.2, y + .25, r.big ? 5.8 : 3.9); pc.lookAt(0, y - .42, 0); R.render(lobby, pc); const k = document.createElement('canvas'); k.width = k.height = size; k.getContext('2d').drawImage(c, 0, 0); out[id] = k; lobby.remove(r.root); } lobby.remove(pl); lobby.userData.ped.visible = true; R.setPixelRatio(pd); resize(); return out; }
  function setZoom(k) { zoom = k; }
  function setTier(t) { GFX.setTier(t, scene); TERRAIN.detail(t !== 'low'); quality = t === 'high' ? 1 : t === 'medium' ? .75 : .6; resize(); }
  return { init, resize, start, frame, rigOf: u => units.get(u.id)?.rig, lobbyFrame, setLobby, portraits, handle, guide, groundAt, unitAt, setTier, setZoom, terrain, get quality() { return quality; }, get zoom() { return zoom; }, get focus() { return { x: focus.x, y: focus.y }; }, minimapBase: () => groundCanvas(256).c, info: () => R.info.render };
})();
globalThis.View = View;
