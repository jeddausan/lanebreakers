/* Lanebreakers - the building blocks of the skill effects: shaped particles, shockwaves, light pillars,
   crystals, rubble, blade sweeps, lightning, shot trails and status auras. Drawing only. */
'use strict';
const FXKit = (() => {
  const TAU = Math.PI * 2, rnd = Math.random, between = (a, b) => a + rnd() * (b - a);
  const out3 = q => 1 - (1 - q) ** 3, back = q => 1 + 2.2 * (q - 1) ** 3 + 1.2 * (q - 1) ** 2;
  let scene = null, tex = null, quality = 1, T = 0;
  const live = [], timers = [];
  let flashA = 0, flashC = '255,255,255';

  /* Materials made per effect are left to the garbage collector and not disposed: disposing the last one of a
     kind also throws away its compiled shader, and the next cast would stall while it is rebuilt. */

  /* ---------- Textures ---------- */
  function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; }
  const soft = (x, cx, cy, r, stops) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); stops.forEach(([o, a]) => g.addColorStop(o, `rgba(255,255,255,${a})`)); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); };
  /* Particle shapes, eight 128px cells: glow, spark, star, smoke, shard, leaf, ring, ember. */
  const SHAPE = { glow: 0, spark: 1, star: 2, smoke: 3, shard: 4, leaf: 5, ring: 6, ember: 7 };
  function atlas() {
    const t = canvas(512, 256, x => {
      const at = (i, f) => { x.save(); x.translate((i % 4) * 128 + 64, (i >> 2) * 128 + 64); f(); x.restore(); };
      at(0, () => soft(x, 0, 0, 62, [[0, 1], [.3, .7], [1, 0]]));
      at(1, () => { x.scale(1, .13); soft(x, 0, 0, 62, [[0, 1], [.45, .85], [1, 0]]); });
      at(2, () => { soft(x, 0, 0, 34, [[0, 1], [.4, .5], [1, 0]]); for (const [r, w] of [[0, 62], [Math.PI / 2, 62], [Math.PI / 4, 34], [-Math.PI / 4, 34]]) { x.save(); x.rotate(r); x.scale(1, .08); soft(x, 0, 0, w, [[0, 1], [1, 0]]); x.restore(); } });
      at(3, () => { let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 16; i++) soft(x, (R() - .5) * 56, (R() - .5) * 56, 18 + R() * 16, [[0, .42], [1, 0]]); });
      at(4, () => { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, -60); x.lineTo(14, -6); x.lineTo(5, 58); x.lineTo(-13, 6); x.closePath(); x.fill(); x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.moveTo(0, -60); x.lineTo(30, 4); x.lineTo(5, 58); x.closePath(); x.fill(); });
      at(5, () => { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, -56); x.quadraticCurveTo(38, -8, 0, 56); x.quadraticCurveTo(-38, -8, 0, -56); x.fill(); x.strokeStyle = 'rgba(0,0,0,.45)'; x.lineWidth = 4; x.beginPath(); x.moveTo(0, -46); x.lineTo(0, 46); x.stroke(); });
      at(6, () => soft(x, 0, 0, 62, [[0, 0], [.62, 0], [.8, 1], [1, 0]]));
      at(7, () => { soft(x, 0, 0, 40, [[0, 1], [.55, .9], [1, 0]]); });
    }); t.flipY = false; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
  }
  /* Ground paintings the view's decal() can use by name. */
  function textures(into) {
    into.burst = canvas(256, 256, x => { x.translate(128, 128); soft(x, 0, 0, 62, [[0, 1], [.5, .55], [1, 0]]); x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, r = i % 2 ? 22 + (i * 7) % 11 : 64 + (i * 37) % 60; x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } x.fill(); });
    into.shock = canvas(512, 512, x => { soft(x, 256, 256, 252, [[0, 0], [.7, 0], [.86, .4], [.93, 1], [.97, .5], [1, 0]]); x.strokeStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 120; i++) { const a = rnd() * TAU, r = between(176, 236); x.lineWidth = between(1, 4); x.beginPath(); x.moveTo(256 + Math.cos(a) * r, 256 + Math.sin(a) * r); x.lineTo(256 + Math.cos(a) * (r + between(8, 34)), 256 + Math.sin(a) * (r + between(8, 34))); x.stroke(); } });
    into.magic = canvas(512, 512, x => {
      x.translate(256, 256); x.strokeStyle = '#fff'; x.fillStyle = '#fff'; const ring = (r, w) => { x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); };
      soft(x, 0, 0, 250, [[0, .28], [.75, .06], [1, 0]]); ring(240, 7); ring(222, 3); ring(172, 3); ring(96, 4);
      x.lineWidth = 3; for (let k = 0; k < 2; k++) { x.beginPath(); for (let i = 0; i <= 3; i++) { const a = i * TAU / 3 + k * Math.PI / 3; x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 170, Math.sin(a) * 170); } x.stroke(); }
      let s = 11; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 24; i++) { x.save(); x.rotate(i * TAU / 24); x.translate(0, -197); x.lineWidth = 3; x.beginPath(); x.moveTo(-8 + R() * 6, -12); for (let k = 0; k < 4; k++) x.lineTo(-9 + R() * 18, -12 + k * 8); x.stroke(); x.restore(); }
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6; x.beginPath(); x.arc(Math.cos(a) * 172, Math.sin(a) * 172, 13, 0, TAU); x.stroke(); }
    });
    into.swirl = canvas(512, 512, x => { x.translate(256, 256); for (let arm = 0; arm < 5; arm++) for (let i = 0; i < 90; i++) { const q = i / 90, a = arm * TAU / 5 + q * 2.6, r = 24 + q * 220; soft(x, Math.cos(a) * r, Math.sin(a) * r, 8 + q * 26, [[0, .22 * (1 - q * .6)], [1, 0]]); } });
    into.rays = canvas(512, 512, x => { x.translate(256, 256); soft(x, 0, 0, 250, [[0, .7], [.3, .25], [1, 0]]); for (let i = 0; i < 28; i++) { const a = i * TAU / 28, w = i % 2 ? .035 : .07, r = i % 2 ? 190 : 248; const g = x.createRadialGradient(0, 0, 20, 0, 0, r); g.addColorStop(0, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, r, a - w, a + w); x.fill(); } });
    into.scorch = canvas(256, 256, x => { soft(x, 128, 128, 126, [[0, .9], [.5, .65], [1, 0]]); for (let i = 0; i < 40; i++) { const a = rnd() * TAU, r = between(40, 100); soft(x, 128 + Math.cos(a) * r, 128 + Math.sin(a) * r, between(8, 24), [[0, .6], [1, 0]]); } });
    into.fissure = canvas(512, 512, x => { x.translate(256, 256); x.strokeStyle = '#fff'; x.lineCap = 'round'; for (let i = 0; i < 9; i++) { let a = i * TAU / 9 + between(-.2, .2), px = 0, py = 0, w = 13; for (let k = 0; k < 7; k++) { a += between(-.55, .55); const nx = px + Math.cos(a) * between(24, 44), ny = py + Math.sin(a) * between(24, 44); x.lineWidth = w; x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke(); if (k === 3) { x.lineWidth = w * .4; x.beginPath(); x.moveTo(nx, ny); x.lineTo(nx + Math.cos(a + 1) * 40, ny + Math.sin(a + 1) * 40); x.stroke(); } px = nx; py = ny; w *= .76; } } soft(x, 0, 0, 60, [[0, .7], [1, 0]]); });
    into.frost = canvas(512, 512, x => { x.translate(256, 256); soft(x, 0, 0, 248, [[0, .34], [.7, .24], [1, 0]]); x.strokeStyle = 'rgba(255,255,255,.9)'; const branch = (px, py, a, len, w) => { if (len < 14) return; const nx = px + Math.cos(a) * len, ny = py + Math.sin(a) * len; x.lineWidth = w; x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke(); branch(nx, ny, a, len * .68, w * .7); branch(nx, ny, a + .9, len * .45, w * .6); branch(nx, ny, a - .9, len * .45, w * .6); }; for (let i = 0; i < 8; i++) branch(0, 0, i * TAU / 8, 88, 7); });
  }

  /* ---------- Particles: two draw calls, one that adds light and one for dust and smoke ---------- */
  function system(n, additive, map) {
    const A = { x: new Float32Array(n * 3), c: new Float32Array(n * 4), s: new Float32Array(n), a: new Float32Array(n * 2) }, ps = Array.from({ length: n }, () => ({ l: 0 }));
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(A.x, 3)); geo.setAttribute('pc', new THREE.BufferAttribute(A.c, 4)); geo.setAttribute('ps', new THREE.BufferAttribute(A.s, 1)); geo.setAttribute('pa', new THREE.BufferAttribute(A.a, 2));
    const mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: map }, k: { value: 1 } }, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: 'attribute vec4 pc;attribute float ps;attribute vec2 pa;varying vec4 c;varying vec2 a;uniform float k;void main(){c=pc;a=pa;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=ps*k/-p.z;gl_Position=projectionMatrix*p;}',
      fragmentShader: 'uniform sampler2D map;varying vec4 c;varying vec2 a;void main(){vec2 p=gl_PointCoord-.5;float s=sin(a.y),o=cos(a.y);p=vec2(o*p.x+s*p.y,o*p.y-s*p.x)+.5;if(p.x<0.||p.x>1.||p.y<0.||p.y>1.)discard;vec4 t=texture2D(map,(p+vec2(mod(a.x,4.),floor(a.x/4.)))/vec2(4.,2.));gl_FragColor=vec4(c.rgb*' + (additive ? 'c.rgb*1.5' : '1.') + '*t.rgb,c.a*t.a);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}'
    });
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = additive ? 9 : 8; scene.add(pts);
    let head = 0;
    return {
      mat, take() { head = (head + 1) % n; return ps[head]; },
      step(dt) {
        for (let i = 0; i < n; i++) {
          const p = ps[i]; if (p.l <= 0) { A.s[i] = 0; continue; } p.l -= dt; if (p.l <= 0) { A.s[i] = 0; continue; }
          const q = 1 - p.l / p.m, d = Math.max(0, 1 - p.drag * dt);
          p.vx *= d; p.vy *= d; p.vz *= d; p.vy += p.g * dt; p.px += p.vx * dt; p.py += p.vy * dt; p.pz += p.vz * dt; if (p.py < .06) { p.py = .06; p.vy *= -.3; p.vx *= .7; p.vz *= .7; }
          A.x[i * 3] = p.px; A.x[i * 3 + 1] = p.py; A.x[i * 3 + 2] = p.pz;
          A.c[i * 4] = p.r0 + (p.r1 - p.r0) * q; A.c[i * 4 + 1] = p.g0 + (p.g1 - p.g0) * q; A.c[i * 4 + 2] = p.b0 + (p.b1 - p.b0) * q; A.c[i * 4 + 3] = p.al * Math.min(1, (1 - q) * 1.7) * Math.min(1, q * 14 + .3);
          A.s[i] = p.s0 + (p.s1 - p.s0) * q; p.rot += p.spin * dt;
          A.a[i * 2] = p.shape; A.a[i * 2 + 1] = p.align ? Math.atan2(p.vy - p.vz * .55, p.vx) : p.rot;
        }
        for (const k in geo.attributes) geo.attributes[k].needsUpdate = true;
      }
    };
  }
  let light = null, dust = null;
  const C0 = () => new THREE.Color(), a0 = C0(), a1 = C0();
  /* Throw particles. Heights are up, x and y are map positions.
     mode: burst (every way), ring (outwards from a circle), disc (anywhere in a circle), rise, implode (inwards), cone (towards dir). */
  function emit(x, y, z, o) {
    const sys = o.dust ? dust : light; if (!sys) return;
    const count = Math.max(1, Math.round((o.n ?? 12) * quality)), mode = o.mode || 'burst', R = o.radius || 0;
    a0.set(o.c ?? 0xffffff); a1.set(o.c2 ?? o.c ?? 0xffffff);
    for (let i = 0; i < count; i++) {
      const p = sys.take(); let ang = rnd() * TAU, r = 0, sp = (o.speed ?? 4) * between(.35, 1), vy = (o.up ?? 1) * between(.3, 1.3), h = z + (o.zr ? rnd() * o.zr : 0);
      if (mode === 'ring') { ang = i / count * TAU + between(-.1, .1); r = R; }
      else if (mode === 'disc' || mode === 'rise') { r = Math.sqrt(rnd()) * R; if (mode === 'rise') sp *= .15; }
      else if (mode === 'implode') { r = R * between(.6, 1); }
      else if (mode === 'cone') { ang = (o.dir || 0) + between(-.5, .5) * (o.arc ?? .6); r = R * rnd(); }
      p.px = x + Math.cos(ang) * r; p.pz = -(y + Math.sin(ang) * r); p.py = h;
      if (mode === 'implode') { const t = (o.life ?? .5); p.vx = -Math.cos(ang) * r / t; p.vz = Math.sin(ang) * r / t; vy = (o.to ?? z - h) / t; } else { p.vx = Math.cos(ang) * sp; p.vz = -Math.sin(ang) * sp; }
      p.vy = vy; p.g = o.grav ?? -4; p.drag = o.drag ?? 1.4;
      p.l = p.m = (o.life ?? .6) * (mode === 'implode' ? 1 : between(.65, 1.25));
      const size = (o.size ?? .6) * between(.7, 1.35); p.s0 = size; p.s1 = size * (o.grow ?? .35);
      const j = between(.85, 1.12); p.r0 = Math.min(1, a0.r * j); p.g0 = Math.min(1, a0.g * j); p.b0 = Math.min(1, a0.b * j); p.r1 = a1.r; p.g1 = a1.g; p.b1 = a1.b; p.al = o.alpha ?? 1;
      p.shape = SHAPE[o.shape || 'glow']; p.align = o.shape === 'spark'; p.rot = o.shape === 'glow' || o.shape === 'ring' || o.shape === 'star' ? 0 : rnd() * TAU; p.spin = p.rot ? between(-4, 4) : 0;
    }
  }

  /* Smooth noise, used to break shapes apart as they end instead of only fading them. */
  const NOISE = 'float lbh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float lbn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(lbh(i),lbh(i+vec2(1.,0.)),f.x),mix(lbh(i+vec2(0.,1.)),lbh(i+vec2(1.,1.)),f.x),f.y);}';
  /* Premultiplied: alpha is how much of the ground the colour hides. 0 only adds light, which washes out on
     bright sand and planks; a solid body with a light rim stays readable. */
  const over = m => { m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; return m; };
  const flatVert = 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
  /* The material of a ground painting: cut eats it away from 0 (whole) to 1 (gone). */
  const painting = () => over(new THREE.ShaderMaterial({ uniforms: { map: { value: null }, c: { value: new THREE.Color() }, o: { value: 1 }, cut: { value: 0 }, cover: { value: 0 }, seed: { value: 0 } }, vertexShader: flatVert, transparent: true, depthWrite: false,
    fragmentShader: 'uniform sampler2D map;uniform vec3 c;uniform float o,cut,cover,seed;varying vec2 u;' + NOISE + 'void main(){vec4 s=texture2D(map,u);float k=1.,rim=0.;if(cut>.001){float n=lbn(u*9.+seed)*.65+lbn(u*23.+seed)*.35;k=smoothstep(cut-.06,cut+.02,n);rim=k-smoothstep(cut+.02,cut+.13,n);}float a=s.a*o*k;gl_FragColor=vec4(c*s.rgb*(1.+rim*1.8)*a,a*cover);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}' }));

  /* ---------- Solid and glowing shapes ---------- */
  const add = (o, step, dispose) => { scene.add(o); const e = { o, t: 0, step, dispose }; live.push(e); step(e, 0); return e; };
  const later = (t, fn) => timers.push({ t, fn });
  const at = (o, x, y, z) => o.position.set(x, z, -y);
  const G = {};
  const glowVert = 'varying vec3 n,v;varying vec2 u;void main(){u=uv;n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=-p.xyz;gl_Position=projectionMatrix*p;}';
  const tail = '\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}';
  const shader = (color, frag, extra = {}) => new THREE.ShaderMaterial({ uniforms: { c: { value: GFX.hot(color, extra.k || 1.1) }, o: { value: 1 }, t: { value: 0 } }, vertexShader: glowVert, fragmentShader: 'uniform vec3 c;uniform float o,t;varying vec3 n,v;varying vec2 u;' + (extra.head || '') + 'void main(){' + frag + tail, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  /* A bubble of force, brightest at its rim. */
  const fresnel = color => shader(color, 'float f=pow(1.-abs(dot(normalize(n),normalize(v))),2.4);float k=t>0.?smoothstep(t*1.3-.5,t*1.3-.25,lbn(u*vec2(24.,9.))):1.;gl_FragColor=vec4(c,(f*.5+.012)*o*k);', { head: NOISE });
  function dome(x, y, r, color, dur) {
    if (quality < .6) return; const m = fresnel(color), o = new THREE.Mesh(G.dome || (G.dome = new THREE.SphereGeometry(1, 28, 12, 0, TAU, 0, Math.PI / 2)), m); at(o, x, y, 0);
    add(o, e => { const q = e.t / dur, k = r * (.25 + .75 * out3(Math.min(1, q))); o.scale.set(k, k * .7, k); m.uniforms.o.value = (1 - q) * Math.min(1, 3.2 / r); m.uniforms.t.value = q; return q < 1; });
  }
  /* A front of force running out along the ground: thin hot edge, coloured band, torn apart as it spends itself. */
  function wave(x, y, r, color, dur, z = .13) {
    const m = over(new THREE.ShaderMaterial({ uniforms: { c: { value: GFX.hot(color, 1.1) }, t: { value: 0 }, o: { value: 1 }, seed: { value: rnd() * 40 } }, vertexShader: flatVert, transparent: true, depthWrite: false,
      fragmentShader: 'uniform vec3 c;uniform float t,o,seed;varying vec2 u;' + NOISE + 'void main(){vec2 p=u*2.-1.;float d=length(p),f=.14+.83*(1.-pow(1.-t,3.)),w=mix(.4,.09,t);float band=smoothstep(f-w,f,d)*(1.-smoothstep(f,f+.025,d));float n=lbn(p/max(d,.001)*7.+seed+d*2.);band*=smoothstep(t*1.15-.4,t*1.15-.12,n);float h=smoothstep(f-w*.3,f,d);float a=band*o*(1.-t*t*.85);gl_FragColor=vec4((mix(c*.6,c*1.35,h)+vec3(h*.7*(1.-t)))*a,a*.65*(1.-h*.7));\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}' }));
    const o = new THREE.Mesh(G.flat || (G.flat = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2)), m); at(o, x, y, z); o.scale.set(r, 1, r); o.renderOrder = 4;
    add(o, e => { const q = Math.min(1, e.t / dur); m.uniforms.t.value = q; return e.t < dur; });
  }
  /* The instant something lands: a jagged star for a few frames, dark behind and white in the middle. */
  function burst(x, y, z, color, size, dur = .13) {
    const group = new THREE.Group(), rot = rnd() * TAU, part = (c, k, blend, op, order) => { const m = new THREE.SpriteMaterial({ map: tex.burst, color: c, transparent: true, depthWrite: false, depthTest: false, blending: blend, rotation: rot }), s = new THREE.Sprite(m); s.userData = { k, op }; s.renderOrder = order; group.add(s); return s; };
    part(new THREE.Color(0x140a1c), 1.3, THREE.NormalBlending, .6, 10); part(GFX.hot(color, .95), 1, THREE.NormalBlending, .92, 11); part(GFX.hot(0xffffff, 1), .34, THREE.AdditiveBlending, .9, 12);
    at(group, x, y, z);
    add(group, e => { const q = e.t / dur, grow = .65 + .55 * out3(Math.min(1, q)), fade = q < .55 ? 1 : Math.max(0, (1 - q) / .45); for (const s of group.children) { s.scale.setScalar(size * s.userData.k * grow); s.material.opacity = s.userData.op * fade; } return q < 1; });
  }
  /* A shaft of light with energy running up it. */
  function pillar(x, y, color, r, dur, h = 14) {
    const m = shader(color, 'float s=.55+.45*sin(u.x*44.+sin(u.y*9.-t*14.)*2.+t*3.);float a=(1.-u.y)*(1.-u.y)*o*(.45+.55*s);gl_FragColor=vec4(c,a*.7);'), o = new THREE.Mesh(G.pil || (G.pil = new THREE.CylinderGeometry(1, 1, 1, 20, 1, true)), m);
    add(o, e => { const q = e.t / dur, k = r * (1 - q * .55) * Math.min(1, q * 6 + .35); o.scale.set(k, h, k); at(o, x, y, h / 2); m.uniforms.o.value = Math.min(1, (1 - q) * 2.2) * .85; m.uniforms.t.value = T; return q < 1; });
  }
  /* A blade's sweep: a curved band that is drawn across and then fades from its tail. */
  function slash(x, y, z, angle, r, color, dur, o = {}) {
    const arc = o.arc ?? 2.4, seg = 28, pos = [], uv = [], idx = [];
    for (let i = 0; i <= seg; i++) { const q = i / seg, a = -arc / 2 + arc * q, thick = r * (o.width ?? .42) * Math.sin(Math.PI * Math.min(.98, q * .9 + .05)); pos.push(Math.cos(a) * (r - thick), 0, -Math.sin(a) * (r - thick), Math.cos(a) * r, 0, -Math.sin(a) * r); uv.push(q, 0, q, 1); if (i < seg) { const k = i * 2; idx.push(k, k + 1, k + 3, k, k + 3, k + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = over(shader(color, 'float head=min(1.,t*2.4),tl=max(0.,t*1.7-.7);float a=step(u.x,head)*smoothstep(tl,head+.001,u.x);float er=max(0.,t*1.7-.55);if(er>0.)a*=smoothstep(er-.12,er+.08,lbn(vec2(u.x*16.,u.y*4.))*.75+u.y*.25);float body=smoothstep(.08,.6,u.y),edge=smoothstep(.74,.96,u.y);float k=a*o*(.3+.7*body);vec3 col=mix(c*.18,c*1.05,body)+vec3(edge*1.3);gl_FragColor=vec4(col*k,k*.85*(1.-edge*.6));', { k: 1.2, head: NOISE }));
    const mesh = new THREE.Mesh(g, m); at(mesh, x, y, z); mesh.rotation.set(o.tilt || 0, angle, 0, 'YXZ'); mesh.renderOrder = 10;
    const dir = o.reverse ? -1 : 1; mesh.scale.z = dir;
    add(mesh, e => { const q = e.t / dur; m.uniforms.t.value = q; m.uniforms.o.value = Math.min(1, (1 - q) * 3); return q < 1; }, () => g.dispose());
  }
  /* A jagged bolt that writhes while it lasts. */
  function lightning(x0, y0, z0, x1, y1, z1, color, dur, width = .16) {
    const seg = 14, g = new THREE.BufferGeometry(), pos = new Float32Array((seg + 1) * 6), idx = [];
    for (let i = 0; i < seg; i++) { const k = i * 2; idx.push(k, k + 1, k + 3, k, k + 3, k + 2); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
    const m = new THREE.MeshBasicMaterial({ color: GFX.hot(color, 1.9), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), o = new THREE.Mesh(g, m); o.frustumCulled = false; let last = -1;
    add(o, e => {
      const q = e.t / dur, step = Math.floor(e.t * 22);
      if (step !== last) { last = step; for (let i = 0; i <= seg; i++) { const s = i / seg, j = (i && i < seg) ? .55 * Math.sin(Math.PI * s) + .2 : 0, X = x0 + (x1 - x0) * s + between(-j, j), Z = z0 + (z1 - z0) * s + between(-j, j), Y = y0 + (y1 - y0) * s + between(-j, j), w = width * (1 - s * .5); pos.set([X - w, Z, -Y, X + w, Z, -Y], i * 6); } g.attributes.position.needsUpdate = true; }
      m.opacity = (1 - q) * (.6 + .4 * rnd()); return q < 1;
    }, () => g.dispose());
  }
  const solids = {};
  const solid = (color, glow) => solids[color + ':' + glow] || (solids[color + ':' + glow] = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).convertSRGBToLinear(), emissive: new THREE.Color(color).convertSRGBToLinear(), emissiveIntensity: glow, roughness: .25, metalness: .15, flatShading: true }));
  /* Spikes of ice, stone or thorn that punch out of the ground and shatter. */
  function crystals(x, y, r, color, n, dur, o = {}) {
    const g = G.cr || (G.cr = new THREE.ConeGeometry(1, 1, 5, 1)); const group = new THREE.Group(); const list = [];
    const count = Math.max(3, Math.round(n * Math.min(1, quality + .2)));
    for (let i = 0; i < count; i++) { const a = i / count * TAU + between(-.3, .3), d = r * (o.inner && i % 2 ? between(.15, .5) : between(.6, .95)), h = between(.9, 2.3) * (o.h ?? 1), m = new THREE.Mesh(g, solid(color, o.glow ?? .5)); m.userData = { h, w: h * between(.16, .28), x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, d: between(0, .12) }; m.rotation.set(-Math.sin(a) * .35, rnd() * TAU, -Math.cos(a) * .35); group.add(m); list.push(m); }
    add(group, e => { for (const m of list) { const u = m.userData, q = Math.max(0, Math.min(1, (e.t - u.d) / .22)), end = Math.max(0, 1 - Math.max(0, e.t - dur + .28) / .28), h = u.h * back(q) * end; m.visible = h > .01; m.scale.set(u.w * end, Math.max(.01, h), u.w * end); at(m, u.x, u.y, h * .42); } return e.t < dur; }, () => { if (o.shatter !== false) emit(x, y, .8, { n: 26, c: color, c2: 0xffffff, shape: 'shard', mode: 'disc', radius: r, speed: 4, up: 3, grav: -12, size: .5, life: .55 }); });
  }
  /* Rubble thrown up and left to fall. */
  function rocks(x, y, n, speed, color = 0x8c7a63, size = .28) {
    const g = G.rk || (G.rk = new THREE.DodecahedronGeometry(1, 0)), group = new THREE.Group(), list = [], count = Math.round(n * quality);
    for (let i = 0; i < count; i++) { const m = new THREE.Mesh(g, solid(color, 0)), a = rnd() * TAU, s = between(.3, 1) * speed; m.userData = { x, y, z: .3, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: between(3, 8), r: between(-9, 9), s: between(.5, 1.3) * size }; m.castShadow = true; group.add(m); list.push(m); }
    add(group, (e, dt) => { for (const m of list) { const u = m.userData; u.vz -= 22 * dt; u.x += u.vx * dt; u.y += u.vy * dt; u.z += u.vz * dt; if (u.z < u.s * .6) { u.z = u.s * .6; u.vz *= -.32; u.vx *= .6; u.vy *= .6; u.r *= .6; } at(m, u.x, u.y, u.z); m.rotation.x += u.r * dt; m.rotation.y += u.r * .7 * dt; m.scale.setScalar(u.s * Math.max(0, Math.min(1, (1.3 - e.t) * 2.5))); } return e.t < 1.3; });
  }

  /* ---------- Shot trails ---------- */
  function trail(color, width, n = 14) {
    const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 6), col = new Float32Array(n * 6), idx = [], pts = [];
    for (let i = 0; i < n - 1; i++) { const k = i * 2; idx.push(k, k + 1, k + 3, k, k + 3, k + 2); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx);
    const m = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), o = new THREE.Mesh(g, m), c = GFX.hot(color, 1.15).clone(); o.frustumCulled = false; scene.add(o); let gone = false;
    const draw = () => { for (let i = 0; i < n; i++) { const p = pts[Math.min(i, pts.length - 1)], q = pts[Math.min(i + 1, pts.length - 1)], r = pts[Math.min(pts.length - 1, Math.max(0, i - 1))]; if (!p) return; let dx = r[0] - q[0], dy = r[1] - q[1]; const l = Math.hypot(dx, dy) || 1, k = 1 - i / (n - 1), w = width * k; dx /= l; dy /= l; pos.set([p[0] - dy * w, p[2], -(p[1] + dx * w), p[0] + dy * w, p[2], -(p[1] - dx * w)], i * 6); const b = k * k; col.set([c.r * b, c.g * b, c.b * b, c.r * b, c.g * b, c.b * b], i * 6); } g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; };
    const drop = () => { scene.remove(o); g.dispose(); };
    return {
      push(x, y, z) { pts.unshift([x, y, z]); if (pts.length > n) pts.pop(); draw(); },
      /* The tail catches up with the head after the shot has landed. */
      release() { if (gone) return; gone = true; live.push({ o, t: 0, step: () => { pts.pop(); if (pts.length < 2) return false; draw(); return true; }, dispose: drop }); }
    };
  }

  /* ---------- Status auras: what has hold of a hero is visible on them ---------- */
  function aura(o, u, x, y, dt) {
    const a = o.aura || (o.aura = { acc: 0 }), h = o.h || 3, has = k => u.buffs.find(b => b.k === k && b.t > 0);
    const shield = u.shield > 0 && !u.dead;
    if (shield && !a.bubble) { const m = fresnel(0x8fd8ff); a.bubble = new THREE.Mesh(G.ball || (G.ball = new THREE.SphereGeometry(1, 24, 16)), m); a.bubble.scale.set(1.25, h * .55, 1.25); a.bubble.position.y = h * .5; o.obj.add(a.bubble); }
    if (a.bubble) { a.bubble.visible = shield; a.bubble.material.uniforms.o.value = .55 + Math.sin(T * 6) * .1; }
    if (u.dead) return; a.acc += dt; if (a.acc < .07) return; a.acc = 0;
    if (u.stun) for (let i = 0; i < 3; i++) { const q = T * 7 + i * TAU / 3; emit(x + Math.cos(q) * .8, y + Math.sin(q) * .8, h + .5, { n: 1, c: 0xffe680, shape: 'star', size: 1, life: .14, speed: 0, up: 0, grav: 0 }); }
    if (u.root) emit(x, y, .25, { n: 3, c: 0xbfe9ff, shape: 'shard', mode: 'ring', radius: .9, speed: .2, up: .2, grav: 0, size: .7, life: .25 });
    else if (u.slow > 0) emit(x, y, .3, { n: 1, c: 0x9fdcff, shape: 'star', mode: 'disc', radius: .8, speed: .3, up: 1, grav: -1, size: .5, life: .45 });
    const glow = has('glow'); if (glow) emit(x, y, .2, { n: 3, c: glow.v, c2: 0x200000, mode: 'ring', radius: .75, speed: .2, up: 3, grav: 2, size: .75, life: .5 });
    if (has('amb')) emit(x, y, 1, { n: 1, c: 0x8ff5c8, shape: 'leaf', mode: 'disc', radius: .7, speed: .5, up: 1, grav: -1, size: .45, life: .5 });
    if (u.buffs.some(b => b.k === 'dot' && b.t > 0)) emit(x, y, 1.2, { n: 1, c: 0xff7a3a, c2: 0x551100, shape: 'ember', mode: 'disc', radius: .5, speed: .4, up: 2, grav: 1, size: .35, life: .4 });
  }

  /* ---------- Frame ---------- */
  function init(s, viewTex) { scene = s; tex = viewTex; textures(viewTex); const map = atlas(); light = system(2600, true, map); dust = system(700, false, map); }
  function step(dt, t, pointScale, q) {
    T = t; quality = q; light.step(dt); dust.step(dt); light.mat.uniforms.k.value = dust.mat.uniforms.k.value = pointScale;
    for (let i = timers.length - 1; i >= 0; i--) { const k = timers[i]; k.t -= dt; if (k.t <= 0) { timers.splice(i, 1); k.fn(); } }
    for (let i = live.length - 1; i >= 0; i--) { const e = live[i]; e.t += dt; if (!e.step(e, dt)) { live.splice(i, 1); scene.remove(e.o); if (e.dispose) e.dispose(); } }
    flashA = Math.max(0, flashA - dt * 2.2);
  }
  /* A wash of colour over the whole picture, for ultimates. */
  const flash = (color, a) => { flashC = `${color >> 16 & 255},${color >> 8 & 255},${color & 255}`; flashA = Math.max(flashA, a); };
  function paint(x, W, H) { if (flashA <= .005) return; const g = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .15, W / 2, H / 2, Math.max(W, H) * .65); g.addColorStop(0, `rgba(${flashC},${flashA * .25})`); g.addColorStop(1, `rgba(${flashC},${flashA})`); x.fillStyle = g; x.fillRect(0, 0, W, H); }
  function clear() { timers.length = 0; flashA = 0; for (const e of live.splice(0)) { scene.remove(e.o); if (e.dispose) e.dispose(); } }
  return { init, step, emit, later, painting, wave, burst, dome, pillar, slash, lightning, crystals, rocks, trail, aura, flash, paint, clear };
})();
globalThis.FXKit = FXKit;
