/* Lanebreakers - light, materials, shadows and the final picture (glow, colour, vignette). */
'use strict';
const GFX = (() => {
  let R, sun, can = false, tier = 'high', W = 1, H = 1, rt, chain = [], quad, qcam, qscene;
  const time = { value: 0 };
  const M_EXTRACT = {}, V = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const pass = (frag, uniforms) => new THREE.ShaderMaterial({ uniforms, vertexShader: V, fragmentShader: frag, depthTest: false, depthWrite: false });

  function init(renderer) {
    R = renderer; R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = .94;
    R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
    const gl = R.getContext(); can = R.capabilities.isWebGL2 && !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    qcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); qscene = new THREE.Scene(); quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; qscene.add(quad);
    M_EXTRACT.m = pass('uniform sampler2D t;uniform vec2 px;varying vec2 v;void main(){vec3 c=(texture2D(t,v+px).rgb+texture2D(t,v-px).rgb+texture2D(t,v+vec2(px.x,-px.y)).rgb+texture2D(t,v-vec2(px.x,-px.y)).rgb)*.25;float b=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(1.15,2.1,b),1.);}', { t: { value: null }, px: { value: new THREE.Vector2() } });
    M_EXTRACT.blur = pass('uniform sampler2D t;uniform vec2 d;varying vec2 v;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*.316;c+=(texture2D(t,v+d*3.231).rgb+texture2D(t,v-d*3.231).rgb)*.07;gl_FragColor=vec4(c,1.);}', { t: { value: null }, d: { value: new THREE.Vector2() } });
    M_EXTRACT.out = pass(`uniform sampler2D t,b0,b1,b2;uniform float hurt;varying vec2 v;
      vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){vec3 c=texture2D(t,v).rgb+texture2D(b0,v).rgb*.5+texture2D(b1,v).rgb*.45+texture2D(b2,v).rgb*.4;
        c=aces(c*.9);c=mix(c,c*c*(3.-2.*c),.3);float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,1.12);c*=mix(vec3(.94,.98,1.07),vec3(1.05,1.01,.95),smoothstep(.05,.7,l));
        vec2 q=v-.5;float e=dot(q,q);c*=1.-e*.42;c=mix(c,vec3(.55,.02,.02),hurt*smoothstep(.08,.45,e));
        c=pow(clamp(c,0.,1.),vec3(1./2.2));c+=(fract(sin(dot(v,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;gl_FragColor=vec4(c,1.);}`, { t: { value: null }, b0: { value: null }, b1: { value: null }, b2: { value: null }, hurt: { value: 0 } });
  }

  /* A soft sky to light and reflect from, so metal reads as metal. */
  function environment() {
    const s = new THREE.Scene(), m = new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){vec3 d=normalize(p);vec3 c=mix(vec3(.16,.13,.09),vec3(.75,.8,.86),smoothstep(-.25,.2,d.y));c=mix(c,vec3(.25,.42,.85),smoothstep(.2,.9,d.y));c+=vec3(5.,4.3,3.2)*pow(max(dot(d,normalize(vec3(-.45,.75,.4))),0.),60.);gl_FragColor=vec4(c,1.);\n#include <encodings_fragment>\n}' });
    s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), m)); const p = new THREE.PMREMGenerator(R), t = p.fromScene(s, .02).texture; p.dispose(); return t;
  }

  /* One material for every built model. Roughness, metal and glow come from the `pbr` vertex attribute. */
  function material(rim = 0x000000, rimK = 0, toon = false) {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, envMapIntensity: .55 });
    m.userData.rim = { value: new THREE.Color(rim).convertSRGBToLinear().multiplyScalar(rimK) };
    m.onBeforeCompile = sh => {
      sh.uniforms.rim = m.userData.rim;
      sh.vertexShader = 'attribute vec3 pbr;\nvarying vec3 vPbr;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPbr=pbr;');
      sh.fragmentShader = 'uniform vec3 rim;\nvarying vec3 vPbr;\n' + sh.fragmentShader
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vPbr.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vPbr.y;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor.rgb*vPbr.z;\ntotalEmissiveRadiance+=rim*pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.5);');
    };
    if (toon) {
      /* Painted look: light falls in flat bands, with warm plum shadows, as in the hero paintings. */
      const paint = m.onBeforeCompile;
      m.onBeforeCompile = sh => { paint(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <tonemapping_fragment>', `{ vec3 base = diffuseColor.rgb; float s = dot(gl_FragColor.rgb, vec3(.3,.6,.1)) / max(dot(base, vec3(.3,.6,.1)), .015);
          vec3 cel = base * mix(vec3(.46,.36,.46), vec3(1.0,.98,.95), smoothstep(.56,.68,s)); cel += base * .3 * smoothstep(1.35,1.5,s);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, cel + totalEmissiveRadiance, .72 * (1. - metalnessFactor * .5)); }\n#include <tonemapping_fragment>`); };
    }
    m.customProgramCacheKey = () => toon ? 'lb-toon' : 'lb-pbr';
    return m;
  }

  /* Ink line: the back faces of the same shape, pushed out along smoothed normals and darkened. */
  let inked = true; const inks = new Set();
  function ink(width = .03) {
    const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }); m.color.setScalar(.07); m.visible = inked;
    m.onBeforeCompile = sh => { sh.uniforms.inkW = { value: width }; sh.vertexShader = 'attribute vec3 onorm;\nuniform float inkW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += onorm * inkW;'); };
    m.customProgramCacheKey = () => 'lb-ink'; inks.add(m); return m;
  }

  function lights(scene, shadows) {
    scene.add(new THREE.HemisphereLight(0xc4dcff, 0x54482f, .44));
    const s = new THREE.DirectionalLight(0xffdfae, 1.68); s.position.set(-24, 40, 18); scene.add(s);
    if (shadows) { sun = s; s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -.0006; s.shadow.normalBias = .04; const c = s.shadow.camera; c.left = c.bottom = -36; c.right = c.top = 36; c.near = 5; c.far = 110; scene.add(s.target); }
    return s;
  }
  /* Keep the shadow box around the camera focus, stepping in whole texels so edges do not crawl. */
  function follow(x, y) { if (!sun) return; const k = 72 / sun.shadow.mapSize.x, X = Math.round(x / k) * k, Z = Math.round(-y / k) * k; sun.target.position.set(X, 0, Z); sun.position.set(X - 24, 40, Z + 18); }

  function targets() {
    [rt, ...chain].forEach(t => t && t.dispose()); rt = null; chain = []; if (!can || tier === 'low') return;
    const opt = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false };
    rt = new THREE.WebGLMultisampleRenderTarget(W, H, { ...opt, depthBuffer: true }); rt.samples = tier === 'high' ? 4 : 2;
    for (let i = 1; i <= 3; i++) { const w = Math.max(1, W >> i), h = Math.max(1, H >> i); chain.push(new THREE.WebGLRenderTarget(w, h, opt), new THREE.WebGLRenderTarget(w, h, opt)); }
  }
  function resize(w, h) { w = Math.max(1, Math.floor(w)); h = Math.max(1, Math.floor(h)); if (w === W && h === H && (rt || !can || tier === 'low')) return; W = w; H = h; targets(); }
  function setTier(t, scene) {
    tier = t; inked = t !== 'low'; inks.forEach(m => m.visible = inked); if (sun) { const n = t === 'high' ? 2048 : 1024; if (sun.shadow.mapSize.x !== n) { sun.shadow.mapSize.set(n, n); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } } sun.castShadow = t !== 'low'; }
    targets(); if (scene) scene.traverse(o => { if (o.material) o.material.needsUpdate = true; });
  }
  const draw = (m, to) => { quad.material = m; R.setRenderTarget(to); R.render(qscene, qcam); };
  function render(scene, cam, hurt = 0) {
    if (!rt) { R.toneMapping = THREE.ACESFilmicToneMapping; R.setRenderTarget(null); R.render(scene, cam); return; }
    R.toneMapping = THREE.NoToneMapping; R.setRenderTarget(rt); R.render(scene, cam);
    const { m, blur, out } = M_EXTRACT; let src = rt.texture;
    for (let i = 0; i < 3; i++) {
      const a = chain[i * 2], b = chain[i * 2 + 1];
      if (i === 0) { m.uniforms.t.value = src; m.uniforms.px.value.set(.5 / a.width, .5 / a.height); draw(m, a); src = a.texture; }
      blur.uniforms.t.value = src; blur.uniforms.d.value.set(1 / a.width, 0); draw(blur, b);
      blur.uniforms.t.value = b.texture; blur.uniforms.d.value.set(0, 1 / a.height); draw(blur, a); src = a.texture;
    }
    out.uniforms.t.value = rt.texture; out.uniforms.b0.value = chain[0].texture; out.uniforms.b1.value = chain[2].texture; out.uniforms.b2.value = chain[4].texture; out.uniforms.hurt.value = hurt; draw(out, null);
  }
  /* A colour brighter than white, so it glows. */
  const hot = (hex, k = 1) => new THREE.Color(hex).convertSRGBToLinear().multiplyScalar(k);
  return { init, environment, material, ink, lights, follow, resize, setTier, render, hot, time, get tier() { return tier; }, get glow() { return !!rt; } };
})();
globalThis.GFX = GFX;
