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
    const flagT = tile(512, '#000', (x, wrap) => {
      const N = 6, S = 512 / N, J = [];
      for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) J.push([(rand() - .5) * S * .55, (rand() - .5) * S * .55]);
      const at = (i, j) => { const q = J[((j % N + N) % N) * (N + 1) + ((i % N + N) % N)]; return [i * S + q[0], j * S + q[1]]; };
      for (let j = -1; j <= N; j++) for (let i = -1; i <= N; i++) {
        const P = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], cx = P.reduce((s, p) => s + p[0], 0) / 4, cy = P.reduce((s, p) => s + p[1], 0) / 4;
        const k = ((j % N + N) % N) * N + ((i % N + N) % N), v = 150 + (k * 47) % 70, pickV = (k * 97 + 31) % 256;
        const inset = p => { const d = Math.hypot(p[0] - cx, p[1] - cy) || 1; return [p[0] - (p[0] - cx) / d * 9, p[1] - (p[1] - cy) / d * 9]; }, Q = P.map(inset);
        const path = o => { x.beginPath(); Q.forEach((p, n) => x[n ? 'lineTo' : 'moveTo'](p[0] + o, p[1] + o)); x.closePath(); };
        x.fillStyle = `rgb(${v},255,${pickV})`; x.lineJoin = 'round'; x.strokeStyle = `rgb(${v},255,${pickV})`; x.lineWidth = 12; path(0); x.stroke(); x.fill();
        x.save(); path(0); x.clip(); x.lineWidth = 9; x.strokeStyle = `rgb(${Math.min(255, v + 55)},255,${pickV})`; path(5); x.stroke(); x.strokeStyle = `rgb(${v - 60},255,${pickV})`; path(-5); x.stroke();
        for (let n = 0; n < 26; n++) { x.fillStyle = `rgb(${v + (rand() - .5) * 60 | 0},255,${pickV})`; x.beginPath(); x.arc(cx + (rand() - .5) * S * .8, cy + (rand() - .5) * S * .8, 1 + rand() * 4, 0, TAU); x.fill(); } x.restore();
      }
    });
    return { grassT, dirtT, stoneT, flagT };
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

  /* Painted once: red is the soft shade where things meet the ground, green is the wear of the cart ruts. */
  function shadeMap(spots) {
    const S = 1024, P = 16, k = S / (M + P * 2), c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, S, S); x.setTransform(k, 0, 0, -k, P * k, S - P * k); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round'; x.lineJoin = 'round';
    const blob = (a, b, r, al) => { const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, `rgba(255,0,0,${al})`); g.addColorStop(.55, `rgba(255,0,0,${al * .6})`); g.addColorStop(1, 'rgba(255,0,0,0)'); x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); };
    for (const [a, b, r, al] of spots) blob(a, b, r, al);
    x.save(); x.filter = `blur(${k * 1.1}px)`; x.strokeStyle = 'rgba(255,0,0,.6)'; for (const w of WALLS) { x.lineWidth = w.r * 4.4; x.beginPath(); x.moveTo(w.a[0], w.a[1]); x.lineTo(w.b[0], w.b[1]); x.stroke(); } x.restore();
    x.save(); x.filter = `blur(${k * .32}px)`; x.strokeStyle = 'rgba(0,255,0,.75)'; x.lineWidth = .75;
    for (const n in LANES) for (const o of [-1.7, 1.7]) { x.beginPath(); for (let s = 0; s <= LANE_LEN[n]; s += 2) { const p = lanePt(n, s), w = o + Math.sin(s * .23 + o) * .5; x[s ? 'lineTo' : 'moveTo'](p.x + p.nx * w, p.y + p.ny * w); } x.stroke(); }
    x.restore();
    x.save(); x.filter = `blur(${k * 1.3}px)`; x.strokeStyle = '#00f'; x.lineWidth = 5.2; for (const n in LANES) { x.beginPath(); LANES[n].forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke(); } x.restore();
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
  }

  function ground(spots) {
    const T = textures(), mat = new THREE.MeshStandardMaterial({ roughness: .94, metalness: 0, envMapIntensity: .25 });
    const U = { splat: { value: splatMap() }, grassT: { value: T.grassT }, dirtT: { value: T.dirtT }, stoneT: { value: T.stoneT }, flagT: { value: T.flagT }, size: { value: M }, shade: { value: shadeMap(spots) }, time: GFX.time, core0: { value: new THREE.Vector2(CORE[0].x, CORE[0].y) }, core1: { value: new THREE.Vector2(CORE[1].x, CORE[1].y) }, pit0: { value: new THREE.Vector2(PITS.wyrm.x, PITS.wyrm.y) }, pit1: { value: new THREE.Vector2(PITS.colossus.x, PITS.colossus.y) } };
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = 'varying vec3 vW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
      sh.fragmentShader = 'uniform sampler2D splat,grassT,dirtT,stoneT,flagT,shade;uniform float size,time;uniform vec2 core0,core1,pit0,pit1;varying vec3 vW;vec3 lbGlow;\n' +
        /* A floor set in stone: grooved rings and spokes, with one ring of light in the owner's colour. */
        'float lbLine(float d,float w){return 1.-smoothstep(w,w*2.,abs(d));}float lbInlay(vec2 q,float R,float spokes,vec3 tint,inout vec3 col){float d=length(q);if(d>R+.6)return 0.;float a=atan(q.y,q.x);float ring=max(max(lbLine(d-R,.12),lbLine(d-R*.66,.08)),lbLine(d-R*.34,.08));float sp=lbLine((fract(a*spokes/6.2832+.5)-.5)*d*6.2832/spokes,.07)*step(R*.34,d)*step(d,R);col*=1.-max(ring,sp)*.42;float lit=lbLine(d-R*.66,.05)+lbLine((fract(a*spokes/6.2832)-.5)*d*6.2832/spokes,.13)*lbLine(d-R*.83,.5);lbGlow+=tint*lit*(.75+.25*sin(time*1.6-d*.5));col=mix(col,col*(.6+tint*1.6),lbLine(d-R*.83,R*.09)*.35);return 1.;}\n' +
        'float h21(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}\n' +
        sh.fragmentShader.replace('#include <map_fragment>', `
          vec2 p=vec2(vW.x,-vW.z);float inside=step(0.,p.x)*step(p.x,size)*step(0.,p.y)*step(p.y,size);
          float n1=vn(p*.11),n2=vn(p*.37+7.),n3=vn(p*1.3+3.);
          vec3 s=texture2D(splat,clamp(p/size,0.,1.)).rgb*inside;
          s.r=smoothstep(.25,.75,s.r+(n3-.5)*.5+(n2-.5)*.35);s.b=smoothstep(.2,.8,s.b+(n2-.5)*.4);
          float g=texture2D(grassT,p/9.).r*.65+texture2D(grassT,p/23.+.37).r*.35;
          float fine=texture2D(grassT,p/3.6+.19).r;
          float fall=smoothstep(-9.,9.,p.x+p.y-size+(n1-.5)*22.);
          vec3 spring=mix(vec3(.028,.095,.026),vec3(.11,.24,.045),n1*.6+n2*.4);
          vec3 autumn=mix(vec3(.14,.065,.018),vec3(.36,.19,.038),n1*.6+n2*.4);
          vec3 col=mix(spring,autumn,fall)*(.25+g*1.5)*(.72+fine*.5);
          vec3 dirt=texture2D(dirtT,p/8.).rgb;dirt=pow(dirt,vec3(2.2))*(.72+n1*.35);
          vec3 stone=pow(texture2D(stoneT,p/7.5).rgb,vec3(2.2))*(.47+n2*.28);
          vec3 sand=vec3(.36,.26,.12)*(.8+.4*texture2D(dirtT,p/5.).r);
          float edge=smoothstep(0.,.5,s.r)*(1.-smoothstep(.5,1.,s.r));
          col*=1.-edge*.3;col=mix(col,dirt*.52*mix(vec3(1.),vec3(1.06,.94,.82),n1),s.r);col=mix(col,sand,s.b);col=mix(col,vec3(.12,.11,.07),smoothstep(.84+(n3-.5)*.3,1.05,s.b));col=mix(col,stone,smoothstep(.3,.7,s.g));
          vec3 sm=texture2D(shade,(p+16.)/(size+32.)).rgb;
          col*=1.-sm.g*s.r*.24*(1.-smoothstep(.3,.7,s.g));col*=mix(vec3(1.),vec3(.3,.33,.45),clamp(sm.r*1.25,0.,1.));
          vec4 fl=texture2D(flagT,p/8.6);
          float laid=step(fl.b,sm.b*(.5+n2*.75)-.05)*smoothstep(.45,.75,fl.g)*s.r*(1.-s.b)*(1.-smoothstep(.3,.7,s.g));
          vec3 flag=mix(vec3(.17,.165,.14),vec3(.25,.22,.16),n1)*(.35+fl.r*fl.r*1.7);
          col=mix(col,flag,laid*.96);
          col*=1.-(1.-smoothstep(.45,.75,fl.g))*smoothstep(.3,.8,sm.b)*s.r*.16;
          /* moss creeping over stone and into the joints */
          float moss=smoothstep(.55,.82,n3*.6+n2*.4)*max(laid*(1.-sm.b*.6),s.g*.7);
          col=mix(col,vec3(.05,.13,.025),moss*.75);
          lbGlow=vec3(0.);
          if(s.g>.3){lbInlay(p-core0,13.6,12.,vec3(.08,.42,1.),col);lbInlay(p-core1,13.6,12.,vec3(1.,.2,.07),col);lbInlay(p-pit0,6.,8.,vec3(.05,.7,.6),col);lbInlay(p-pit1,6.,8.,vec3(.55,.2,.9),col);}
          float cl=vn(p*.034+vec2(time*.055,time*.022))*.65+vn(p*.093-vec2(time*.045,0.))*.35;
          col*=1.-smoothstep(.44,.72,cl)*.34;col*=1.+(1.-smoothstep(.24,.46,cl))*vec3(.1,.07,.02);
          diffuseColor.rgb*=col;`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=lbGlow*1.5;');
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
          float ca=pow(max(0.,1.-abs(n(p*1.6+time*.4)-n(p*1.6-time*.3+4.))*2.2),7.);col+=vec3(.05,.13,.11)*ca*smoothstep(.3,.95,e);
          float foam=smoothstep(.88,.99,e+(c-.5)*.3+sin(u.y*1.7+time*2.)*.03);col=mix(col,vec3(.75,.86,.84),foam*.8);
          gl_FragColor=vec4(col,(1.-smoothstep(.96,1.,e))*mix(.93,.7,smoothstep(.5,1.,e)));
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }` });
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 1; scene.add(m);
  }

  /* Instances grouped by area, so only what the camera (and the sun) can see is drawn. */
  const dummy = new THREE.Object3D(), col = new THREE.Color();
  function scatter(geo, list, mat, cast, size = 28) {
    const cells = new Map(); for (const o of list) { const k = Math.floor(o.x / size) + ',' + Math.floor(o.y / size); (cells.get(k) || cells.set(k, []).get(k)).push(o); }
    const out = [];
    for (const cell of cells.values()) {
      const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
      const cx = cell.reduce((s, o) => s + o.x, 0) / cell.length, cy = cell.reduce((s, o) => s + o.y, 0) / cell.length;
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, 2, -cy), Math.max(...cell.map(o => Math.hypot(o.x - cx, o.y - cy))) + 7);
      const m = new THREE.InstancedMesh(g, mat, cell.length);
      cell.forEach((o, i) => { dummy.position.set(o.x, o.z || 0, -o.y); dummy.rotation.set(o.tx || 0, o.r || 0, o.tz || 0); dummy.scale.set(o.sx || o.s, o.s * (o.h || 1), o.s * (o.d || 1)); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); m.setColorAt(i, col.copy(lin(o.c || '#ffffff'))); });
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

  /* Moss on top of rocks, amber on the autumn side, and light falling on the crowns of trees. */
  function painted(m, key, code) { const prev = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { prev(sh, r); sh.vertexShader = sh.vertexShader.replace('vPbr=pbr;', 'vPbr=pbr;\n' + code); }; m.customProgramCacheKey = () => key; return m; }
  const mossy = () => painted(GFX.material(), 'lb-moss', `float red=step(${M}.,instanceMatrix[3].x-instanceMatrix[3].z);vColor.xyz=mix(vColor.xyz,mix(vec3(.07,.19,.03),vec3(.34,.17,.03),red),smoothstep(.5,.92,normal.y)*.72);vColor.xyz*=mix(.62,1.08,smoothstep(0.,1.3,position.y));`);
  const leafy = () => painted(GFX.material(), 'lb-leaf', 'vColor.xyz*=mix(.6,1.28,smoothstep(1.1,3.9,position.y));');
  /* Cloth that waves more the further it is from its pole. */
  function waving(m) { const prev = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { prev(sh, r); sh.uniforms.time = GFX.time; sh.vertexShader = 'uniform float time;\n' + sh.vertexShader.replace('vPbr=pbr;', 'vPbr=pbr;\nfloat ph=instanceMatrix[3].x+instanceMatrix[3].z;transformed.z+=sin(time*3.2+position.x*4.+ph)*.16*position.x;transformed.y+=sin(time*2.1+position.x*3.+ph)*.05*position.x;'); }; m.customProgramCacheKey = () => 'lb-flag'; m.side = THREE.DoubleSide; return m; }

  const distRiver = (a, b) => Math.abs(a + b - M) / 1.414;
  const onLane = (a, b, d) => Object.keys(LANES).some(n => laneAt(n, a, b).d < d);
  const nearPit = (a, b, d) => Object.values(PITS).some(p => Math.hypot(p.x - a, p.y - b) < d);
  const nearCore = (a, b, d) => CORE.some(p => Math.hypot(p.x - a, p.y - b) < d);
  const red = (a, b) => a + b > M;
  const pick = list => list[rand() * list.length | 0];
  /* Lane-edge stones, river banks, mushrooms, fallen leaves, lanterns, banners and the rings around the lairs.
     Returns the shade spots of whatever stands up. */
  function dressing(more) {
    const stones = [], pebbles = [], reeds = [], lilies = [], blooms = [], shrooms = [], glows = [], fallen = [], lamps = [[], []], pools = [], crystals = [], spots = [];
    /* Both edges of every lane are set with stones. */
    for (const n in LANES) for (let s = 0; s < LANE_LEN[n]; s += .95) for (const side of [-1, 1]) { const p = lanePt(n, s + rand() * .5), o = (5.15 + rand() * .7) * side, a = p.x + p.nx * o, b = p.y + p.ny * o; if (rand() < .22 || nearCore(a, b, 15) || distRiver(a, b) < 8.5 || onLane(a, b, 4.9)) continue; stones.push({ x: a, y: b, s: .2 + rand() * rand() * .55, r: rand() * 6, h: .5 + rand() * .45, c: red(a, b) ? pick(['#94755c', '#836650', '#a2866a']) : pick(['#7d8478', '#6b736a', '#8f948a']) }); }
    for (let i = 0; i < 2600 && pebbles.length < 1100; i++) { const a = rand() * M, b = rand() * M; if (distRiver(a, b) < 9 || nearCore(a, b, 15) || navBlocked(a, b)) continue; pebbles.push({ x: a, y: b, z: .03, s: .06 + rand() * .12, h: .6, r: rand() * 6, c: red(a, b) ? pick(['#8f7048', '#6c5038']) : pick(['#6f7560', '#90927a']) }); }
    /* The river: stones and reeds along the banks, lily pads on the slack water. */
    for (let s = -4; s < M + 4; s += .8) for (const side of [-1, 1]) {
      const at = off => { const o = Math.sin(s / M * 28 * 1.1) * 1.1 + off * side * .707; return [s + o, M - s + o]; };
      if (rand() < .55) { const [a, b] = at(6.5 + rand() * 1.9); if (!onLane(a, b, 6.4) && !nearPit(a, b, 7.5)) stones.push({ x: a, y: b, s: .2 + rand() * rand() * .75, r: rand() * 6, h: .6 + rand() * .5, c: red(a, b) ? '#b09478' : '#8d9a95' }); }
      if (rand() < .2) { const [a, b] = at(6 + rand() * 1.2); if (!onLane(a, b, 7) && !nearPit(a, b, 8)) for (let j = 0; j < 3; j++) reeds.push({ x: a + rand() - .5, y: b + rand() - .5, s: .7 + rand() * .6, r: rand() * 6, c: pick(['#8a9a34', '#a9b04a', '#5f8a3a']) }); }
      if (rand() < .11) { const [a, b] = at(3.4 + rand() * 2.2); if (!onLane(a, b, 7) && !nearPit(a, b, 8)) for (let j = 0, n = 1 + rand() * 3 | 0; j < n; j++) { const X = a + rand() * 2 - 1, Y = b + rand() * 2 - 1; lilies.push({ x: X, y: Y, z: .09 + j * .004, s: .35 + rand() * .45, r: rand() * 6, c: pick(['#3f8f4a', '#58a84e', '#2f7a46']) }); if (rand() < .22) blooms.push({ x: X, y: Y, z: .2, s: .12 + rand() * .06, h: .7, r: rand() * 6, c: pick(['#ffb0d0', '#fff2f6', '#ffd86a']) }); } }
    }
    /* Mushrooms tucked against the rock walls, a few of them glowing. */
    for (const w of WALLS) { const dx = w.b[0] - w.a[0], dy = w.b[1] - w.a[1], l = Math.hypot(dx, dy) || 1; for (let i = 0; i < l; i += 2.3) { if (rand() < .45) continue; const t = i / l, side = rand() < .5 ? -1 : 1, o = (w.r + .65 + rand() * .5) * side, a = w.a[0] + dx * t - dy / l * o, b = w.a[1] + dy * t + dx / l * o, glow = rand() < .3; for (let j = 0, n = 2 + rand() * 3 | 0; j < n; j++) (glow ? glows : shrooms).push({ x: a + rand() * .9 - .45, y: b + rand() * .9 - .45, s: .5 + rand() * .7, r: rand() * 6, c: glow ? '#ffffff' : red(a, b) ? pick(['#e0561f', '#c9372a', '#f0a030']) : pick(['#d94f4f', '#b96ad0', '#e8a03a']) }); } }
    for (let i = 0; i < 9000 && fallen.length < 1500; i++) { const a = rand() * M, b = rand() * M; if (a + b < M + 10 || nearCore(a, b, 15) || distRiver(a, b) < 9) continue; fallen.push({ x: a, y: b, z: .05 + rand() * .03, s: .13 + rand() * .12, h: .14, r: rand() * 6, c: pick(['#d9641c', '#eb9d24', '#a83a18', '#f0c038']) }); }
    /* Lanterns along the lanes, lit in the colour of the side they stand on. */
    for (const n in LANES) for (let s = 9, i = 0; s < LANE_LEN[n] - 9; s += 15.5, i++) { const p = lanePt(n, s), side = i % 2 ? 1 : -1, o = 6.5 * side, a = p.x + p.nx * o, b = p.y + p.ny * o; if (nearCore(a, b, 17) || distRiver(a, b) < 10 || onLane(a, b, 6) || nearPit(a, b, 9) || TURRETS.some(t => Math.hypot(t.x - a, t.y - b) < 5.5)) continue; const team = red(a, b) ? 1 : 0; lamps[team].push({ x: a, y: b, s: 1, r: rand() * 6 }); pools.push({ x: a, y: b, z: .09, s: 3.4, c: team ? '#ff9a48' : '#58b4ff' }); spots.push([a, b, 1.1, .7]); }
    /* Crystals where the brutes live, and a ring of low rune stones round each lair. */
    for (const c of CAMPS) if (c.kind === 'ember' || c.kind === 'azure') for (let i = 0; i < 11; i++) { const q = rand() * TAU, d = 3.7 + rand() * 1.4; crystals.push({ x: c.x + Math.cos(q) * d, y: c.y + Math.sin(q) * d, s: .25 + rand() * .35, h: 1.3 + rand(), r: rand() * 6, tx: rand() * .5 - .25, tz: rand() * .5 - .25, c: c.kind === 'ember' ? '#ff8a3a' : '#5ac8ff' }); }
    for (const [name, p] of Object.entries(PITS)) for (let i = 0; i < 14; i++) { const q = i / 14 * TAU; stones.push({ x: p.x + Math.cos(q) * 7.4, y: p.y + Math.sin(q) * 7.4, s: .55 + rand() * .2, h: .75, r: q, c: name === 'wyrm' ? '#6f9a9c' : '#8a7aa6' }); }

    const stone = mossy(), plain = GFX.material();
    const extra = [
      ...scatter(build([['r', [1], '#ffffff|t', [0, .4, 0]]]), stones, stone),
      ...scatter(build([['o', [1], '#ffffff|t']]), pebbles, plain),
      ...scatter(clump(9, 1.5, .06), reeds, sway(GFX.material())),
      ...scatter(build([['c', [1, 1, .03, 9], '#ffffff', [0, 0, 0]], ['c', [.55, .55, .034, 9], '#c8e8c0', [0, .004, 0]]]), lilies, plain),
      ...scatter(build([['o', [1], '#ffffff']]), blooms, plain),
      ...scatter(build([['c', [.07, .11, .34, 6], '#e9dcc0', [0, .17, 0]], ['s', [.25, 9, 6], '#ffffff', [0, .36, 0], [0, 0, 0], [1, .55, 1]]]), shrooms, plain),
      ...scatter(build([['c', [.05, .08, .3, 6], '#cfe8e0', [0, .15, 0]], ['s', [.2, 9, 6], '#5fe8d0|g', [0, .32, 0], [0, 0, 0], [1, .6, 1]]]), glows, plain),
      ...scatter(build([['o', [1], '#ffffff']]), fallen, plain),
      ...scatter(build([['o', [1], '#ffffff|g', [0, .6, 0]]]), crystals, painted(GFX.material(), 'lb-gem', 'vColor.xyz*=mix(.12,.55,smoothstep(0.,1.6,position.y));'))
    ];
    const post = [['r', [.28], '#8d8a80|t', [0, .14, 0]], ['c', [.07, .1, 2.1, 6], '#4a3b30|l', [0, 1.1, 0]], ['c', [.3, .2, .12, 6], '#3a2f28|m', [0, 2.13, 0]], ['k', [.36, .34, 6], '#3a2f28|m', [0, 2.82, 0]], ['s', [.07, 8, 6], '#d9a93c|m', [0, 3.02, 0]]];
    lamps.forEach((list, team) => scatter(build([...post, ['o', [.25], (team ? '#ffb45a' : '#7ccaff') + '|g', [0, 2.42, 0], [0, 0, 0], [1, 1.45, 1]]]), list, plain, true));
    /* Light spilled on the ground under each lantern. */
    { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.45, 'rgba(255,255,255,.28)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
      const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .55 }); for (const m of scatter(geo, [...pools, ...more].map(o => ({ ...o, h: 1 / o.s })), mat)) { m.receiveShadow = false; m.renderOrder = 2; } }
    /* Two banners beside every turret, in its team's colour. */
    const poles = [], cloth = [];
    for (const t of TURRETS) { let n = 'mid', best = 1e9; for (const k in LANES) { const q = laneAt(k, t.x, t.y); if (q.d < best) { best = q.d; n = k; } } const p = lanePt(n, laneAt(n, t.x, t.y).s); for (const side of [-1, 1]) { const a = t.x + p.nx * 3.5 * side, b = t.y + p.ny * 3.5 * side, o = { x: a, y: b, s: 1, r: Math.atan2(p.ny, p.nx) }; poles.push(o); cloth.push({ ...o, c: t.team ? '#e04432' : '#2f74ee' }); spots.push([a, b, .9, .65]); } }
    scatter(build([['r', [.26], '#8d8a80|t', [0, .12, 0]], ['c', [.055, .08, 3.3, 6], '#5a4632|l', [0, 1.65, 0]], ['k', [.13, .34, 6], '#d9a93c|m', [0, 3.46, 0]], ['b', [.95, .08, .08], '#d9a93c|m', [.47, 3.12, 0]]]), poles, plain, true);
    scatter(build([['b', [.34, 1.25, .04], '#ffffff', [.22, 2.45, 0]], ['b', [.3, 1.14, .04], '#ffffff', [.54, 2.5, 0]], ['b', [.24, .98, .04], '#e8e8e8', [.81, 2.58, 0]]]), cloth, waving(GFX.material()), true);
    for (const t of TURRETS) spots.push([t.x, t.y, 4.2, .8]);
    for (const p of CORE) spots.push([p.x, p.y, 6.5, .75]);
    return { extra, spots };
  }

  const fires = [];
  function masonry() {
    const blocks = [], moss = [], pillars = [[], []], planks = [], posts = [], rails = [], braziers = [], crates = [], barrels = [], pools = [], spots = [];
    const stoneC = (a, b) => red(a, b) ? pick(['#7c6552', '#6c5747', '#8a735e']) : pick(['#646c6a', '#565e5d', '#717a74']);
    for (const w of WALLS) {
      const dx = w.b[0] - w.a[0], dy = w.b[1] - w.a[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, r = Math.atan2(dy, dx);
      /* two courses of blocks, the joints of one over the stones of the other, under flat capstones */
      for (const [z, high, deep, off, step] of [[.34, .68, 1.25, 0, 1.3], [.95, .54, 1.12, .65, 1.15], [1.31, .2, 1.42, .2, 1.5]]) for (let t = off; t < l - .1; t += step) { const len = Math.min(step, l - t) - .14, a = w.a[0] + ux * (t + len / 2), b = w.a[1] + uy * (t + len / 2); blocks.push({ x: a, y: b, z: z + (rand() - .5) * .08, s: 1, h: high * (.86 + rand() * .26), d: deep * (.88 + rand() * .22), r: r + (rand() - .5) * .11, w: len, c: stoneC(a, b) }); if (z > 1.2 && rand() < .3) for (let j = 0; j < 5; j++) moss.push({ x: a + (rand() - .5) * 1.1, y: b + (rand() - .5) * .9, z: 1.4, s: .1 + rand() * .16, h: .6, r: rand() * 6, c: red(a, b) ? pick(['#8a5a1c', '#a0701f']) : pick(['#2f6a2c', '#44803a']) }); }
      for (const [a, b] of [w.a, w.b]) if (!pillars.flat().some(p => Math.hypot(p.x - a, p.y - b) < 2.2)) { const team = red(a, b) ? 1 : 0; pillars[team].push({ x: a, y: b, s: 1, r }); pools.push({ x: a, y: b, z: .1, s: 4.2, c: team ? '#ff7a40' : '#48b0ff' }); spots.push([a, b, 1.9, .8]); }
      if (rand() < .55) { const side = rand() < .5 ? -1 : 1, a = w.a[0] + ux * 1.6 - uy * side * (w.r + .35), b = w.a[1] + uy * 1.6 + ux * side * (w.r + .35); crates.push({ x: a, y: b, s: .8 + rand() * .2, r: rand() * 6 }); barrels.push({ x: a + ux * 1.05, y: b + uy * 1.05, s: .85 + rand() * .2, r: rand() * 6 }); spots.push([a, b, 1.4, .7]); }
    }
    /* A plank bridge wherever a lane crosses the water. The deck is flat, so walking over it is as before. */
    for (const n in LANES) for (let s = 1; s < LANE_LEN[n]; s += .5) {
      const p = lanePt(n, s), q = lanePt(n, s - .5); if ((p.x + p.y - M) * (q.x + q.y - M) > 0 || p.x + p.y === M) continue;
      const tx = p.ny, ty = -p.nx, cross = Math.abs(tx + ty) / 1.414, half = Math.min(9.5, 6.6 / Math.max(.55, cross)), r = Math.atan2(ty, tx), at = (along, side) => [p.x + tx * along - ty * side, p.y + ty * along + tx * side];
      for (let t = -half; t <= half; t += .66) { const [a, b] = at(t, 0); planks.push({ x: a, y: b, z: .1, s: 1, h: .09, d: 8.6 + rand() * .35, w: .58, r, c: pick(['#8a6238', '#77532f', '#9a7245', '#805c36']) }); }
      for (const side of [-4.55, 4.55]) { const [a, b] = at(0, side); rails.push({ x: a, y: b, z: .2, s: 1, h: .22, d: .34, w: half * 2 + .4, r, c: '#5c4128' }); rails.push({ x: a, y: b, z: .86, s: 1, h: .14, d: .16, w: half * 2, r, c: '#6d4c2e' }); for (let t = -half; t <= half + .1; t += half / 2) { const [X, Y] = at(t, side); posts.push({ x: X, y: Y, s: 1, r }); } }
      for (const end of [-1, 1]) for (const side of [-1, 1]) { const [a, b] = at(end * (half + .9), side * 5.6); braziers.push({ x: a, y: b, s: 1, r: rand() * 6 }); fires.push({ x: a, y: b, z: 1.45 }); pools.push({ x: a, y: b, z: .11, s: 5, c: '#ff8a30' }); spots.push([a, b, 1.3, .75]); }
      s += 8;
    }

    const stone = mossy(), plain = GFX.material(), extra = [];
    const lay = (geo, list, mat, cast) => scatter(geo, list, mat, cast, 70);
    /* one stretched cube serves every block, plank and rail */
    const unit = build([['b', [1, 1, 1], '#ffffff|t']]), stretched = list => list.map(o => ({ ...o, sx: o.w }));
    lay(unit, stretched(blocks), plain, true); extra.push(...lay(build([['i', [1, 0], '#ffffff']]), moss, stone));
    lay(unit, stretched([...planks, ...rails]), plain);
    lay(build([['b', [.34, 1.1, .34], '#5c4128|l', [0, .55, 0]], ['k', [.26, .24, 4], '#d9a93c|m', [0, 1.2, 0], [0, .785, 0]]]), posts, plain);
    pillars.forEach((list, team) => { const glow = (team ? '#ff9050' : '#5cc4ff') + '|g', S = (team ? '#877160' : '#737c79') + '|t', D = (team ? '#5a4a3d' : '#4f5755') + '|t';
      lay(build([['b', [1.8, .4, 1.8], D, [0, .2, 0]], ['b', [1.3, 1.6, 1.3], S, [0, 1.15, 0]], ['b', [1.68, .28, 1.68], D, [0, 2.06, 0]], ['b', [1, .24, 1], S, [0, 2.3, 0]], ['o', [.36], glow, [0, 2.95, 0], [0, 0, 0], [1, 1.7, 1]],
        ...[0, 1, 2, 3].map(i => ['o', [.24], glow, [Math.sin(i * 1.5708) * .66, 1.2, Math.cos(i * 1.5708) * .66], [0, i * 1.5708, 0], [1, 1.45, .18]])]), list, plain, true); });
    lay(build([['c', [.5, .62, .3, 8], '#6f706a|t', [0, .15, 0]], ['c', [.2, .3, .75, 8], '#85867e|t', [0, .66, 0]], ['c', [.52, .24, .34, 10], '#3b332c|m', [0, 1.18, 0]], ['t', [.52, .055, 16], '#d9a93c|m', [0, 1.35, 0], [1.5708, 0, 0]], ['s', [.38, 10, 6], '#ff8a20|g', [0, 1.29, 0], [0, 0, 0], [1, .35, 1]]]), braziers, plain);
    extra.push(...lay(build([['b', [.9, .9, .9], '#8a6236|l', [0, .45, 0]], ...[.04, .86].flatMap(y => [['b', [.98, .12, .12], '#5b3f22|l', [0, y, .43]], ['b', [.98, .12, .12], '#5b3f22|l', [0, y, -.43]], ['b', [.12, .12, .98], '#5b3f22|l', [.43, y, 0]], ['b', [.12, .12, .98], '#5b3f22|l', [-.43, y, 0]]]), ['b', [1.12, .1, .04], '#5b3f22|l', [0, .45, .46], [0, 0, .75]]]), crates, plain));
    extra.push(...lay(build([['a', [[[0, 0], [.36, 0], [.46, .3], [.48, .55], [.46, .8], [.36, 1.1], [0, 1.1]], 14], '#7a5230|l'], ...[.24, .84].map(y => ['t', [.46, .035, 16], '#55575c|m', [0, y, 0], [1.5708, 0, 0]])]), barrels, plain));
    return { pools, spots, extra };
  }

  function plants() {
    const rock = mossy(), leaf = leafy(), trees = [], pines = [], rocks = [], blades = [], tufts = [], flowers = [], shrubs = [];
    const G = ['#3f8432', '#2e6d30', '#578f34', '#235c36'], A = ['#c8601a', '#ab3618', '#d08618', '#962a1a'];
    const red = (a, b, j = 0) => a + b + (rand() - .5) * j > M, leafC = (a, b) => (red(a, b, 14) ? A : G)[rand() * 4 | 0];
    for (const w of WALLS) { const dx = w.b[0] - w.a[0], dy = w.b[1] - w.a[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, far = ux < 0 ? -1 : 1;
      for (let t = .2; t < l; t += 1.5) for (const side of [-1, 1]) { if (rand() < .3) continue; const o = side * far * (w.r * .8 + rand() * .5), a = w.a[0] + ux * t - uy * o, b = w.a[1] + uy * t + ux * o;
        if (side > 0 && rand() < .5) pines.push({ x: a, y: b, s: .5 + rand() * .25, r: rand() * 6, c: leafC(a, b) }); else if (rand() < .45) rocks.push({ x: a, y: b, s: .34 + rand() * .3, r: rand() * 6, h: .7 + rand() * .5, c: red(a, b) ? '#a5846a' : '#848d86' }); else for (let j = 0; j < 3; j++) shrubs.push({ x: a + rand() - .5, y: b + rand() - .5, s: .45 + rand() * .3, r: rand() * 6, c: red(a, b) ? ['#c4812a', '#a8641c'][rand() * 2 | 0] : ['#37893f', '#26713c'][rand() * 2 | 0] }); } }
    for (let i = 0; i < 620; i++) { const e = i % 4, s = -12 + rand() * (M + 24), o = 1.6 - rand() * rand() * 17, p = e === 0 ? [s, o] : e === 1 ? [s, M - o] : e === 2 ? [o, s] : [M - o, s]; if (e === 1 && p[1] > M + 11) continue; if (Math.abs(p[0] + p[1] - M) < 9) continue; (rand() < .62 ? trees : pines).push({ x: p[0], y: p[1], s: 1 + rand() * .75, r: rand() * 6, c: leafC(p[0], p[1]) }); }
    for (const b of BUSHES) { const n = b.r * b.r * 6 | 0; for (let i = 0; i < n; i++) { const q = rand() * TAU, r = Math.sqrt(rand()) * b.r * .95, a = b.x + Math.cos(q) * r, d = b.y + Math.sin(q) * r; blades.push({ x: a, y: d, s: .85 + rand() * .45, r: rand() * 6, c: red(a, d) ? ['#d79a2e', '#c4812a', '#eab447'][rand() * 3 | 0] : ['#37893f', '#4c9a3c', '#26713c'][rand() * 3 | 0] }); } }
    const open = (a, b) => { if (Math.abs(a + b - M) < 13) return false; for (const n in LANES) if (laneAt(n, a, b).d < 6.4) return false; return Math.hypot(a - 20, b - 20) > 16 && Math.hypot(a - 120, b - 120) > 16 && !CAMPS.some(c => Math.hypot(c.x - a, c.y - b) < 3.6); };
    for (let i = 0; i < 20000 && tufts.length < 7000; i++) { const a = 2 + rand() * (M - 4), b = 2 + rand() * (M - 4); if (!open(a, b)) continue; tufts.push({ x: a, y: b, s: .55 + rand() * .75, r: rand() * 6, c: red(a, b, 16) ? ['#b77a24', '#d29a34', '#9c5f1f'][rand() * 3 | 0] : ['#3a742a', '#548c30', '#2e6129'][rand() * 3 | 0] }); }
    for (let i = 0; i < 4000 && flowers.length < 700; i++) { const a = 4 + rand() * 132, b = 4 + rand() * 132; if (!open(a, b) || navBlocked(a, b)) continue; flowers.push({ x: a, y: b, z: .28 + rand() * .2, s: .08 + rand() * .07, r: rand() * 6, c: red(a, b) ? ['#ffcf5a', '#ff8a3c', '#fff0c0'][rand() * 3 | 0] : ['#ffffff', '#ff9cc4', '#ffe45c', '#b7a2ff'][rand() * 3 | 0] }); }
    scatter(TREE(), trees, leaf, true); scatter(PINE(), pines, leaf, true); scatter(ROCK(), rocks, rock, true);
    scatter(clump(11, 1.9, .085), blades, sway(GFX.material()), true);
    scatter(clump(10, .9, .1), shrubs, sway(GFX.material()), true);
    grass = [...scatter(clump(7, .62, .06), tufts, sway(GFX.material())), ...scatter(build([['o', [1], '#ffffff']]), flowers, GFX.material())];
    return [...trees.map(o => [o.x, o.y, o.s * 2.7, .85]), ...pines.map(o => [o.x, o.y, o.s * 2.5, .85]), ...rocks.map(o => [o.x, o.y, o.s * 2.3, .8])];
  }

  function build3d(s) { scene = s; const standing = plants(), built = masonry(), d = dressing(built.pools); grass.push(...d.extra, ...built.extra); ground([...standing, ...built.spots, ...d.spots]); river(); }
  return { build: build3d, fires, detail(on) { for (const m of grass) m.visible = on; } };
})();
globalThis.TERRAIN = TERRAIN;
