/* Lanebreakers - the valley: textured ground, river, trees, rocks and grass. */
'use strict';
const TERRAIN = (() => {
  const rand = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(977);
  let grass = [], scene;
  const TAU = 6.283;

  /* A canvas that tiles: every mark is repeated across the edges. */
  function tile(S, base, paint) {
    const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.fillStyle = base; x.fillRect(0, 0, S, S);
    const wrap = (a, b, r, draw) => { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) if (a + ox > -r && a + ox < S + r && b + oy > -r && b + oy < S + r) draw(a + ox, b + oy); };
    paint(x, wrap);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
  }
  const blot = (x, wrap, n, S, r0, r1, cols, al) => { for (let i = 0; i < n; i++) { const a = rand() * S, b = rand() * S, r = r0 + rand() * (r1 - r0), c = cols[rand() * cols.length | 0], q = rand() * TAU, sq = .5 + rand() * .5; wrap(a, b, r, (X, Y) => { x.globalAlpha = al; x.fillStyle = c; x.beginPath(); x.ellipse(X, Y, r, r * sq, q, 0, TAU); x.fill(); x.globalAlpha = 1; }); } };
  function textures() {
    const grassT = tile(512, '#8d8d8d', (x, wrap) => {
      blot(x, wrap, 260, 512, 14, 52, ['#6f6f6f', '#a9a9a9', '#7d7d7d', '#9c9c9c'], .28);
      for (let i = 0; i < 5200; i++) { const a = rand() * 512, b = rand() * 512, l = 5 + rand() * 11, d = (rand() - .5) * 7, v = 70 + rand() * 150 | 0; wrap(a, b, l, (X, Y) => { x.strokeStyle = `rgba(${v},${v},${v},.75)`; x.lineWidth = 1 + rand() * 1.4; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + d * .3, Y - l * .7, X + d, Y - l); x.stroke(); }); }
    });
    const dirtT = tile(512, '#b99c6c', (x, wrap) => {
      blot(x, wrap, 300, 512, 10, 44, ['#a78a5c', '#caae7e', '#ad9266', '#c4a473'], .34);
      for (let i = 0; i < 620; i++) { const a = rand() * 512, b = rand() * 512, r = 2.5 + rand() * rand() * 15, q = rand() * TAU, sq = .55 + rand() * .4; wrap(a, b, r + 4, (X, Y) => { x.fillStyle = 'rgba(70,50,28,.42)'; x.beginPath(); x.ellipse(X + 2, Y + 3, r, r * sq, q, 0, TAU); x.fill(); x.fillStyle = ['#c9b48c', '#b59d74', '#d6c29a', '#a99270'][i & 3]; x.beginPath(); x.ellipse(X, Y, r, r * sq, q, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,240,205,.34)'; x.beginPath(); x.ellipse(X - r * .18, Y - r * .22, r * .55, r * sq * .5, q, 0, TAU); x.fill(); }); }
      blot(x, wrap, 2400, 512, .7, 2, ['#7d6640', '#e8d5ab'], .45);
    });
    const stoneT = tile(512, '#57544d', x => {
      const rows = 6, h = 512 / rows;
      for (let j = 0; j < rows; j++) for (let i = -1; i < 6; i++) { const w = 512 / 5, X = i * w + (j % 2) * w / 2, Y = j * h, v = 138 + rand() * 46 | 0, g = () => (rand() - .5) * 8;
        for (const ox of [0, 512]) { x.fillStyle = `rgb(${v},${v - 4},${v - 14})`; x.beginPath(); x.moveTo(X + ox + 5 + g(), Y + 5 + g()); x.lineTo(X + ox + w - 5 + g(), Y + 5 + g()); x.lineTo(X + ox + w - 5 + g(), Y + h - 5 + g()); x.lineTo(X + ox + 5 + g(), Y + h - 5 + g()); x.fill(); x.strokeStyle = 'rgba(255,250,235,.3)'; x.lineWidth = 3; x.beginPath(); x.moveTo(X + ox + 7, Y + h - 9); x.lineTo(X + ox + 7, Y + 7); x.lineTo(X + ox + w - 9, Y + 7); x.stroke(); } }
      blot(x, () => { }, 0, 512, 1, 1, ['#000'], 0);
      for (let i = 0; i < 2200; i++) { x.fillStyle = rand() < .5 ? 'rgba(40,36,30,.22)' : 'rgba(255,250,235,.18)'; x.fillRect(rand() * 512, rand() * 512, 1 + rand() * 3, 1 + rand() * 3); }
    });
    return { grassT, dirtT, stoneT };
  }

  /* Which ground is where: red = road, green = paving, blue = river bank and bed. */
  function splatMap() {
    const S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), k = S / M;
    x.fillStyle = '#000'; x.fillRect(0, 0, S, S); x.setTransform(k, 0, 0, -k, 0, S); x.lineJoin = x.lineCap = 'round'; x.globalCompositeOperation = 'lighter';
    const layer = (draw) => { x.save(); draw(); x.restore(); };
    layer(() => { x.filter = `blur(${k * .7}px)`; x.strokeStyle = '#f00'; x.lineWidth = 10.4; for (const n in LANES) { x.beginPath(); LANES[n].forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke(); } for (const c2 of CAMPS) { x.fillStyle = '#c00'; x.beginPath(); x.arc(c2.x, c2.y, 3.2, 0, TAU); x.fill(); } });
    layer(() => { x.fillStyle = '#0f0'; for (const p of CORE) { x.beginPath(); x.arc(p.x, p.y, 14.6, 0, TAU); x.fill(); } for (const n in PITS) { x.beginPath(); x.arc(PITS[n].x, PITS[n].y, 6.6, 0, TAU); x.fill(); } for (const t of TURRETS) { x.beginPath(); x.arc(t.x, t.y, 3, 0, TAU); x.fill(); } });
    layer(() => { x.filter = `blur(${k * .6}px)`; x.strokeStyle = '#00f'; x.lineWidth = 16.4; x.beginPath(); riverPath().forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); });
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
  }
  const riverPath = () => { const p = [[-4, M + 4]]; for (let i = 1; i < 28; i++) { const s = i / 28 * M, o = Math.sin(i * 1.1) * 1.1; p.push([s + o, M - s + o]); } p.push([M + 4, -4]); return p; };

  function ground() {
    const T = textures(), mat = new THREE.MeshStandardMaterial({ roughness: .94, metalness: 0, envMapIntensity: .25 });
    const U = { splat: { value: splatMap() }, grassT: { value: T.grassT }, dirtT: { value: T.dirtT }, stoneT: { value: T.stoneT }, size: { value: M } };
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = 'varying vec3 vW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
      sh.fragmentShader = 'uniform sampler2D splat,grassT,dirtT,stoneT;uniform float size;varying vec3 vW;\n' +
        'float h21(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}\n' +
        sh.fragmentShader.replace('#include <map_fragment>', `
          vec2 p=vec2(vW.x,-vW.z);float inside=step(0.,p.x)*step(p.x,size)*step(0.,p.y)*step(p.y,size);
          float n1=vn(p*.11),n2=vn(p*.37+7.),n3=vn(p*1.3+3.);
          vec3 s=texture2D(splat,clamp(p/size,0.,1.)).rgb*inside;
          s.r=smoothstep(.25,.75,s.r+(n3-.5)*.5+(n2-.5)*.35);s.b=smoothstep(.2,.8,s.b+(n2-.5)*.4);
          float g=texture2D(grassT,p/9.).r*.65+texture2D(grassT,p/23.+.37).r*.35;
          float fall=smoothstep(-9.,9.,p.x+p.y-size+(n1-.5)*22.);
          vec3 spring=mix(vec3(.055,.155,.025),vec3(.175,.34,.055),n1*.6+n2*.4);
          vec3 autumn=mix(vec3(.21,.1,.022),vec3(.47,.27,.05),n1*.6+n2*.4);
          vec3 col=mix(spring,autumn,fall)*(.25+g*1.5);
          vec3 dirt=texture2D(dirtT,p/8.).rgb;dirt=pow(dirt,vec3(2.2))*(.72+n1*.35);
          vec3 stone=pow(texture2D(stoneT,p/7.5).rgb,vec3(2.2))*(.85+n2*.35);
          vec3 sand=vec3(.36,.26,.12)*(.8+.4*texture2D(dirtT,p/5.).r);
          float edge=smoothstep(0.,.5,s.r)*(1.-smoothstep(.5,1.,s.r));
          col*=1.-edge*.3;col=mix(col,dirt*.66,s.r);col=mix(col,sand,s.b);col=mix(col,vec3(.05,.12,.11),smoothstep(.8,1.,s.b));col=mix(col,stone,smoothstep(.3,.7,s.g));
          diffuseColor.rgb*=col;`);
    };
    const geo = new THREE.PlaneGeometry(420, 420); const m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.position.set(M / 2, 0, -M / 2); m.receiveShadow = true; scene.add(m);
  }

  function river() {
    const path = riverPath(), pts = [], uv = [], idx = []; let len = 0;
    path.forEach(([x, y], i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * 6.4, ny = dx / l * 6.4; if (i) len += Math.hypot(x - path[i - 1][0], y - path[i - 1][1]); pts.push(x + nx, .07, -(y + ny), x - nx, .07, -(y - ny)); uv.push(1, len, -1, len); if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { time: GFX.time },
      vertexShader: 'varying vec2 u;varying vec3 w;void main(){u=uv;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `uniform float time;varying vec2 u;varying vec3 w;
        float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        float wave(vec2 p){return n(p*.8+vec2(time*.5,time*.23))*.6+n(p*1.9-vec2(time*.35,time*.6))*.4;}
        void main(){vec2 p=w.xz;float e=abs(u.x),c=wave(p);
          vec3 nor=normalize(vec3((c-wave(p+vec2(.25,0.)))*2.2,1.,(c-wave(p+vec2(0.,.25)))*2.2));
          vec3 v=normalize(cameraPosition-w),l=normalize(vec3(-.45,.75,.4));
          vec3 col=mix(vec3(.004,.07,.11),vec3(.03,.27,.26),smoothstep(.25,.95,e));
          float fr=pow(1.-max(dot(nor,v),0.),3.);col=mix(col,vec3(.3,.5,.75),fr*.8);
          float sp=pow(max(dot(reflect(-l,nor),v),0.),70.);col+=vec3(3.2,2.8,2.1)*sp;
          col+=vec3(.05,.16,.17)*smoothstep(.62,.8,n(vec2(u.y*.5-time*.9,u.x*4.)+c))*(1.-e);
          float foam=smoothstep(.88,.99,e+(c-.5)*.3+sin(u.y*1.7+time*2.)*.03);col=mix(col,vec3(.75,.86,.84),foam*.8);
          gl_FragColor=vec4(col,(1.-smoothstep(.96,1.,e))*mix(.93,.7,smoothstep(.5,1.,e)));
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }` });
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 1; scene.add(m);
  }

  /* Instances grouped by area, so only what the camera (and the sun) can see is drawn. */
  const dummy = new THREE.Object3D(), col = new THREE.Color();
  function scatter(geo, list, mat, cast) {
    const cells = new Map(); for (const o of list) { const k = Math.floor(o.x / 28) + ',' + Math.floor(o.y / 28); (cells.get(k) || cells.set(k, []).get(k)).push(o); }
    const out = [];
    for (const cell of cells.values()) {
      const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
      const cx = cell.reduce((s, o) => s + o.x, 0) / cell.length, cy = cell.reduce((s, o) => s + o.y, 0) / cell.length;
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, 2, -cy), Math.max(...cell.map(o => Math.hypot(o.x - cx, o.y - cy))) + 7);
      const m = new THREE.InstancedMesh(g, mat, cell.length);
      cell.forEach((o, i) => { dummy.position.set(o.x, o.z || 0, -o.y); dummy.rotation.set(o.tx || 0, o.r || 0, o.tz || 0); dummy.scale.set(o.s, o.s * (o.h || 1), o.s); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); m.setColorAt(i, col.copy(lin(o.c || '#ffffff'))); });
      m.castShadow = !!cast; m.receiveShadow = true; scene.add(m); out.push(m);
    }
    return out;
  }

  function sway(m) {
    const prev = m.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => { prev(sh, r); sh.uniforms.time = GFX.time; sh.vertexShader = 'uniform float time;\n' + sh.vertexShader.replace('vPbr=pbr;', 'vPbr=pbr;\nfloat ph=instanceMatrix[3].x*.7+instanceMatrix[3].z*.5;float bend=max(position.y,0.);transformed.x+=(sin(time*1.7+ph)*.11+sin(time*3.3+ph*2.)*.04)*bend;transformed.z+=cos(time*1.3+ph)*.06*bend;'); };
    m.customProgramCacheKey = () => 'lb-sway'; m.side = THREE.DoubleSide; return m;
  }
  /* A clump of flat tapered blades, dark at the root and light at the tip. */
  function clump(blades, h, w) {
    const P = [], N = [], C = [], B = [];
    for (let i = 0; i < blades; i++) { const a = rand() * TAU, d = rand() * .34, x = Math.cos(a) * d, z = Math.sin(a) * d, q = rand() * TAU, ex = Math.cos(q) * w, ez = Math.sin(q) * w, lx = Math.cos(a) * h * .34 * rand(), lz = Math.sin(a) * h * .34 * rand(), H = h * (.6 + rand() * .55);
      for (const [px, py, pz, v] of [[x - ex, 0, z - ez, .42], [x + ex, 0, z + ez, .42], [x + lx, H, z + lz, 1.35]]) { P.push(px, py, pz); N.push(0, 1, 0); C.push(v, v, v); B.push(.9, 0, 0); } }
    const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', P], ['normal', N], ['color', C], ['pbr', B]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); return g;
  }

  const TREE = () => build([['c', [.2, .36, 1.7, 8], '#6b4a30', [0, .85, 0]], ['c', [.08, .16, .9, 6], '#6b4a30', [.35, 1.6, .1], [0, 0, -.7]], ['f', [1.2], '#ffffff', [0, 2.55, 0], [0, 0, 0], [1, .82, 1]], ['f', [.85], '#d8d8d8', [.85, 2, .35]], ['f', [.8], '#c2c2c2', [-.8, 2.1, -.3]], ['f', [.72], '#eeeeee', [.1, 3.35, -.1]], ['f', [.62], '#cfcfcf', [-.35, 2.25, .75]], ['f', [.55], '#e2e2e2', [.4, 2.9, -.7]]]);
  const PINE = () => build([['c', [.18, .3, 1.1, 7], '#6b4a30', [0, .55, 0]], ...[[1.45, 1.5, 1.45, '#a8a8a8'], [1.2, 1.4, 2.2, '#c4c4c4'], [.95, 1.3, 2.9, '#dedede'], [.66, 1.2, 3.6, '#ffffff']].map(([r, h, y, c]) => ['k', [r, h, 11], c, [0, y, 0], [0, y, 0]])]);
  const ROCK = () => build([['r', [1], '#ffffff|t', [0, .45, 0], [.3, .2, 0], [1.2, .95, 1.05]], ['r', [.62], '#d4d4d4|t', [.82, .25, .3], [0, .8, .3]], ['r', [.48], '#bcbcbc|t', [-.75, .22, .45]], ['r', [.3], '#e8e8e8|t', [.2, .1, -.95]]]);

  function plants() {
    const rock = GFX.material(), leaf = GFX.material(), trees = [], pines = [], rocks = [], blades = [], tufts = [], flowers = [];
    const G = ['#4f9c3a', '#3c8538', '#6cab3e', '#2f7440'], A = ['#e0721f', '#cc4722', '#eb9d24', '#b93a20'];
    const red = (a, b, j = 0) => a + b + (rand() - .5) * j > M, leafC = (a, b) => (red(a, b, 14) ? A : G)[rand() * 4 | 0];
    for (const w of WALLS) { const l = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), n = Math.max(2, Math.round(l / 1.7)); for (let i = 0; i <= n; i++) { const t = i / n, a = w.a[0] + (w.b[0] - w.a[0]) * t + (rand() - .5) * .9, b = w.a[1] + (w.b[1] - w.a[1]) * t + (rand() - .5) * .9; if (i % 2 === 0) rocks.push({ x: a, y: b, s: w.r * (.85 + rand() * .3), r: rand() * 6, h: .8 + rand() * .6, c: red(a, b) ? '#a5846a' : '#848d86' }); else (rand() < .6 ? trees : pines).push({ x: a, y: b, s: .85 + rand() * .35, r: rand() * 6, c: leafC(a, b) }); } }
    for (let i = 0; i < 620; i++) { const e = i % 4, s = -12 + rand() * (M + 24), o = 1.6 - rand() * rand() * 17, p = e === 0 ? [s, o] : e === 1 ? [s, M - o] : e === 2 ? [o, s] : [M - o, s]; if (e === 1 && p[1] > M + 11) continue; if (Math.abs(p[0] + p[1] - M) < 9) continue; (rand() < .62 ? trees : pines).push({ x: p[0], y: p[1], s: 1 + rand() * .75, r: rand() * 6, c: leafC(p[0], p[1]) }); }
    for (const b of BUSHES) { const n = b.r * b.r * 6 | 0; for (let i = 0; i < n; i++) { const q = rand() * TAU, r = Math.sqrt(rand()) * b.r * .95, a = b.x + Math.cos(q) * r, d = b.y + Math.sin(q) * r; blades.push({ x: a, y: d, s: .85 + rand() * .45, r: rand() * 6, c: red(a, d) ? ['#d79a2e', '#c4812a', '#eab447'][rand() * 3 | 0] : ['#47a84f', '#62bd4d', '#318f49'][rand() * 3 | 0] }); } }
    const open = (a, b) => { if (Math.abs(a + b - M) < 13) return false; for (const n in LANES) if (laneAt(n, a, b).d < 6.4) return false; return Math.hypot(a - 20, b - 20) > 16 && Math.hypot(a - 120, b - 120) > 16 && !CAMPS.some(c => Math.hypot(c.x - a, c.y - b) < 3.6); };
    for (let i = 0; i < 20000 && tufts.length < 7000; i++) { const a = 2 + rand() * (M - 4), b = 2 + rand() * (M - 4); if (!open(a, b)) continue; tufts.push({ x: a, y: b, s: .55 + rand() * .75, r: rand() * 6, c: red(a, b, 16) ? ['#b77a24', '#d29a34', '#9c5f1f'][rand() * 3 | 0] : ['#4c9436', '#6fb23f', '#3d7f34'][rand() * 3 | 0] }); }
    for (let i = 0; i < 4000 && flowers.length < 700; i++) { const a = 4 + rand() * 132, b = 4 + rand() * 132; if (!open(a, b) || navBlocked(a, b)) continue; flowers.push({ x: a, y: b, z: .28 + rand() * .2, s: .08 + rand() * .07, r: rand() * 6, c: red(a, b) ? ['#ffcf5a', '#ff8a3c', '#fff0c0'][rand() * 3 | 0] : ['#ffffff', '#ff9cc4', '#ffe45c', '#b7a2ff'][rand() * 3 | 0] }); }
    scatter(TREE(), trees, leaf, true); scatter(PINE(), pines, leaf, true); scatter(ROCK(), rocks, rock, true);
    scatter(clump(11, 1.9, .085), blades, sway(GFX.material()), true);
    grass = [...scatter(clump(7, .62, .06), tufts, sway(GFX.material())), ...scatter(build([['o', [1], '#ffffff']]), flowers, GFX.material())];
  }

  function build3d(s) { scene = s; ground(); river(); plants(); }
  return { build: build3d, detail(on) { for (const m of grass) m.visible = on; } };
})();
globalThis.TERRAIN = TERRAIN;
