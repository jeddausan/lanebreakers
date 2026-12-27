/* Development dashboard for the champion records in assets/champions. Not part of the game. */
'use strict';
const DEV = (() => {
  const BASE = 'assets/champions/', $ = id => document.getElementById(id), el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const canvas = el('canvas', { width: 960, height: 960 }), R = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  R.setSize(960, 960, false); GFX.init(R); R.setClearColor(0x2a3152);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 80);
  scene.environment = GFX.environment(); scene.add(new THREE.HemisphereLight(0xdde8ff, 0x8a6a50, .6));
  for (const [c, k, x, y, z] of [[0xfff0d6, 1.5, -4, 8, 7], [0x9fc4ff, 1.0, 5, 4, -6]]) { const l = new THREE.DirectionalLight(c, k); l.position.set(x, y, z); scene.add(l); }
  /* name: [turn of the model, framing]. The model faces +z. */
  const VIEWS = { front: [0, 'body'], side: [-Math.PI / 2, 'body'], rear: [Math.PI, 'body'], 'three-quarter': [-.7, 'body'], face: [0, 'face'], 'face-side': [-1.1, 'face'], gameplay: [-.6, 'game'] };
  let rig = null, turn = 0, frame = 'body', anim = 'idle', wire = false, t0 = performance.now();
  function show(id) { if (rig) { scene.remove(rig.root); if (rig.free) rig.free(); } rig = heroRig(id); scene.add(rig.root); }
  function view(name) { [turn, frame] = VIEWS[name]; }
  function draw(time) {
    if (!rig) return;
    const phase = (time % 1.6) / 1.6;
    poseRig(rig, anim === 'walk' ? time * 9 : 0, anim === 'walk' ? 1 : 0, anim === 'attack' || anim === 'cast' ? { k: anim === 'attack' ? 'atk' : 'cast', q: phase } : null, anim === 'still' ? 0 : time);
    rig.root.rotation.y = turn; rig.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(rig.root), mid = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()), head = rig.head.getWorldPosition(new THREE.Vector3());
    const tall = Math.max(size.y, size.x, size.z) * 1.15, D = frame === 'face' ? 2.6 : tall / 2 / Math.tan(15 * Math.PI / 180);
    if (frame === 'face') { head.y += .3; cam.position.set(head.x, head.y, head.z + D); cam.lookAt(head); }
    else if (frame === 'game') { const G = 24; cam.position.set(mid.x, mid.y + Math.sin(.98) * G, mid.z + Math.cos(.98) * G); cam.lookAt(mid); } /* the match camera's angle and distance */
    else { cam.position.set(mid.x, mid.y, mid.z + D); cam.lookAt(mid); }
    R.render(scene, cam);
  }
  const still = () => { anim = 'still'; draw(0); };

  let drag = null;
  canvas.onpointerdown = e => { drag = e.clientX; canvas.setPointerCapture(e.pointerId); }; canvas.onpointermove = e => { if (drag !== null) { turn += (e.clientX - drag) * .012; drag = e.clientX; } }; canvas.onpointerup = () => drag = null;

  const missing = c => [...Object.entries(c.references).filter(([, v]) => !v).map(([k]) => k + ' view'), ...(c.model ? [] : ['model']), ...(c.textures.length || c.model ? [] : ['textures']), ...c.weapons.filter(w => !w.model).map(w => 'weapon model')];
  const passed = c => `${Object.values(c.qa).filter(v => v === 'pass').length} of ${Object.keys(c.qa).length}`;
  const choices = (names, on, act) => { const row = el('div', { className: 'row' }); for (const n of names) row.append(el('button', { type: 'button', textContent: n, ariaPressed: String(n === on), onclick: e => { act(n); for (const b of row.children) b.setAttribute('aria-pressed', b === e.target); } })); return row; };
  function detail(c) {
    const dir = BASE + c.id + '/', img = (src, alt) => el('img', { src: dir + src, alt, title: alt });
    const refs = Object.entries(c.references).filter(([, v]) => v);
    show(c.id); view('three-quarter'); anim = 'idle';
    $('detail').replaceChildren(
      el('section', {}, el('h2', { textContent: c.name + ': concept' }), img(c.concept, 'Concept sheet')),
      el('section', {}, el('h2', { textContent: 'Current 3D model' }), el('p', { textContent: `${c.currentModel.kind}, ${c.currentModel.source}` }), canvas,
        choices(Object.keys(VIEWS), 'three-quarter', view), choices(['idle', 'walk', 'attack', 'cast'], 'idle', n => anim = n), choices(['shaded', 'wireframe'], 'shaded', n => { wire = n === 'wireframe'; rig.mat.wireframe = wire; rig.ink.visible = !wire; })),
      el('section', {}, el('h2', { textContent: 'Reference views' }), el('div', { className: 'refs' }, ...(refs.length ? refs.map(([k, v]) => img(v, k)) : [el('p', { textContent: 'None cut yet. The sheet is the only reference.' })])),
        el('h2', { textContent: 'Visual QA' }), el('p', { textContent: Object.entries(c.qa).map(([k, v]) => `${k}: ${v}`).join(', ') }),
        el('h2', { textContent: 'Review renders' }), el('div', { className: 'refs' }, ...(c.renders.length ? c.renders.map(r => img(r, r.split('/').pop())) : [el('p', { textContent: `None yet. Run node tools/champion-renders.js ${c.id}` })]))));
  }
  const ready = (async () => {
    await Sculpts.load(); const json = async f => (await fetch(BASE + f)).json(), reg = await json('registry.json'), all = await Promise.all(reg.champions.map(id => json(id + '/champion.json')));
    for (const c of all) {
      const tr = el('tr', { tabIndex: 0 }, el('td', {}, el('img', { src: `art/${c.id}-face.webp`, alt: '' })), ...[c.name, c.class, c.status, missing(c).join(', '), passed(c), c.updated, c.approvedBy || 'no'].map(x => el('td', { textContent: x })));
      tr.dataset.id = c.id; tr.onclick = () => { for (const r of $('list').children) r.setAttribute('aria-selected', r === tr); detail(c); }; tr.onkeydown = e => { if (e.key === 'Enter') tr.click(); };
      $('list').append(tr);
    }
    const first = new URLSearchParams(location.search).get('id'); ([...$('list').children].find(r => r.dataset.id === first) || $('list').firstChild).click();
  })();
  (function loop() { requestAnimationFrame(loop); if (anim !== 'still') draw((performance.now() - t0) / 1000); })();
  /* for tools/champion-renders.js */
  return { ready, views: Object.keys(VIEWS), shot(name) { view(name); still(); return canvas.toDataURL('image/png'); } };
})();
