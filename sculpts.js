/* Lanebreakers - sculpted champions. Loads the approved GLB files and hands heroRig() a rig that poseRig can move.
   A champion that is not listed, or whose file will not load, keeps the model built in heroes.js. */
'use strict';
const Sculpts = (() => {
  /* height: head to foot in game units. rest: how far the arms already stand out from the body in the file, in radians.
     spear: the weapon stands upright and points at the enemy in a strike. staff: upright, tipping a little when cast.
     hands: which hands hold a copy of the weapon ('R' when left out). A weapon file has its grip at 0 and points along +z, upright ones along +y.
     bright: how strongly the picture is lit, 1.3 when left out.
     Without rest, the arms are straightened from the joints heldL and heldR, so any pose on the sheet will do.
     The joints must be named as in JOINTS and stand upright, see tools/sculpt/README.md. */
  const LIST = {
    tavrik: { body: 'assets/champions/tavrik/model/tavrik.glb', weapon: 'assets/champions/tavrik/weapons/barbed-coast-harpoon.glb', height: 3.5, rest: .4, spear: true },
    drexa: { body: 'assets/champions/drexa/model/drexa.glb', weapon: 'assets/champions/drexa/weapons/heavy-grudge-battleaxe.glb', height: 3.4 },
    gorrun: { body: 'assets/champions/gorrun/model/gorrun.glb', height: 3.75, bright: 0.62 },
    rafe: { body: 'assets/champions/rafe/model/rafe.glb', weapon: 'assets/champions/rafe/weapons/twin-valley-pistols.glb', height: 3.6, hands: 'LR', bright: 0.95 },
    liora: { body: 'assets/champions/liora/model/liora.glb', weapon: 'assets/champions/liora/weapons/lantern-staff.glb', height: 3.4, staff: true, bright: 1.05 },
    nivara: { body: 'assets/champions/nivara/model/nivara.glb', weapon: 'assets/champions/nivara/weapons/glacial-ice-lance.glb', height: 3.45, staff: true, bright: 0.72 },
    ignara: { body: 'assets/champions/ignara/model/ignara.glb', weapon: 'assets/champions/ignara/weapons/furnace-fire.glb', height: 3.75, hands: 'LR', staff: true },
    sable: { body: 'assets/champions/sable/model/sable.glb', weapon: 'assets/champions/sable/weapons/twin-debt-daggers.glb', height: 3.35, hands: 'LR', bright: 0.78 },
    kiri: { body: 'assets/champions/kiri/model/kiri.glb', weapon: 'assets/champions/kiri/weapons/crescent-wind-blades.glb', height: 3.4, hands: 'LR', bright: 0.74 },
    wrenna: { body: 'assets/champions/wrenna/model/wrenna.glb', weapon: 'assets/champions/wrenna/weapons/recurve-woodland-longbow.glb', height: 3.35, hands: 'L', bright: 0.62 },
    tallow: { body: 'assets/champions/tallow/model/tallow.glb', weapon: 'assets/champions/tallow/weapons/brass-astrolabe-crossbow.glb', height: 3.5, bright: 0.58 }
  };
  const JOINTS = { pelvis: 'pelvis', chest: 'chest', head: 'head', thighL: 'lL', thighR: 'lR', shinL: 'sL', shinR: 'sR', upperL: 'aL', upperR: 'aR', foreL: 'fL', foreR: 'fR' };
  const ARRAYS = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const INK = .014; /* a thinner outline than the built-in models: a thick one cuts through fine features */
  const ready = {}, skins = {};

  /* A plain binary glTF, as Blender writes it: one mesh, its pictures inside the file, nothing compressed. */
  async function read(url) {
    const res = await fetch(url); if (!res.ok) throw new Error(`${url}: ${res.status}`);
    const file = await res.arrayBuffer(), dv = new DataView(file); if (dv.getUint32(0, true) !== 0x46546c67) throw new Error(url + ' is not a GLB');
    const n = dv.getUint32(12, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 20, n))), bin = 28 + n;
    if ((j.extensionsRequired || []).length) throw new Error(url + ' needs ' + j.extensionsRequired);
    const array = i => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], T = ARRAYS[a.componentType], k = SIZE[a.type], at = bin + (v.byteOffset || 0) + (a.byteOffset || 0); if (!T || !k || v.byteStride && v.byteStride !== k * T.BYTES_PER_ELEMENT) throw new Error(url + ' has an unknown layout'); return new T(file.slice(at, at + a.count * k * T.BYTES_PER_ELEMENT)); };
    const picture = (ref, colour) => ref && new Promise((ok, no) => {
      const im = j.images[j.textures[ref.index].source], v = j.bufferViews[im.bufferView], src = URL.createObjectURL(new Blob([new Uint8Array(file, bin + (v.byteOffset || 0), v.byteLength)], { type: im.mimeType }));
      new THREE.TextureLoader().load(src, t => { URL.revokeObjectURL(src); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (colour) t.encoding = THREE.sRGBEncoding; ok(t); }, undefined, () => no(new Error(url + ' has a broken picture')));
    });
    const at = j.nodes.findIndex(o => o.mesh !== undefined), P = j.meshes[j.nodes[at].mesh].primitives[0], A = P.attributes, m = j.materials[P.material], g = new THREE.BufferGeometry();
    for (const [name, to, k] of [['POSITION', 'position', 3], ['NORMAL', 'normal', 3], ['TEXCOORD_0', 'uv', 2], ['JOINTS_0', 'skinIndex', 4], ['WEIGHTS_0', 'skinWeight', 4]]) if (A[name] !== undefined) { const a = array(A[name]); g.setAttribute(to, new THREE.BufferAttribute(a, k, to === 'skinWeight' && !(a instanceof Float32Array))); }
    g.setIndex(new THREE.BufferAttribute(array(P.indices), 1));
    /* The game's one hero material reads its colour and surface per point: white, and matt. */
    const c = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(c * 3).fill(1), 3)); g.setAttribute('pbr', new THREE.BufferAttribute(Float32Array.from({ length: c * 3 }, (_, i) => i % 3 ? 0 : .75), 3));
    const [map, normal] = await Promise.all([picture(m.pbrMetallicRoughness.baseColorTexture, true), picture(m.normalTexture)]);
    return { j, g, map, normal, node: j.nodes[at] };
  }

  async function one(id) {
    const L = LIST[id], [b, w] = await Promise.all([read(L.body), L.weapon && read(L.weapon)]), { j, g } = b;
    g.computeBoundingBox(); const k = L.height / (g.boundingBox.max.y - g.boundingBox.min.y), names = j.skins[0].joints.map(i => j.nodes[i].name), up = {};
    for (const o of j.nodes) for (const i of o.children || []) up[j.nodes[i].name] = o.name;
    const joints = names.map(n => { const o = j.nodes.find(q => q.name === n); if (o.rotation || o.scale) throw new Error(`${id}: joint ${n} is turned at rest`); return { n, up: names.includes(up[n]) ? up[n] : null, p: o.translation.map(v => v * k) }; });
    for (const n of [...Object.keys(JOINTS), ...L.rest === undefined ? ['heldL', 'heldR'] : L.weapon ? ['held'] : []]) if (!names.includes(n)) throw new Error(`${id}: no joint ${n}`);
    g.scale(k, k, k); g.computeBoundingSphere(); smooth(g); if (w) { w.g.scale(k, k, k); w.g.computeBoundingSphere(); smooth(w.g); }
    ready[id] = { L, b, w, joints };
  }
  /* Fetches the named champions (all of them if none are named), each once. Never rejects: whatever fails is reported and stays on its built-in model. */
  const asked = {};
  const load = (ids = Object.keys(LIST)) => Promise.all(ids.filter(id => LIST[id]).map(id => asked[id] || (asked[id] = one(id).catch(e => console.warn('Built-in model used.', e.message)))));
  /* The rest, one at a time so the game is never short of bandwidth or time; each(id) after every champion. */
  const rest = async each => { for (const id of Object.keys(LIST)) if (!asked[id]) { await load([id]); if (ready[id]) each(id); } };

  /* A skin repaints everything but the head, as build() does for the built-in models. */
  function repaint(part, tint, headJoint) {
    const im = part.map.image, W = im.width, H = im.height, sheet = document.createElement('canvas'); sheet.width = W; sheet.height = H; const c = sheet.getContext('2d'); c.drawImage(im, 0, 0);
    const d = c.getImageData(0, 0, W, H), a = d.data, to = new Float32Array(256), from = new Uint8ClampedArray(4096); for (let i = 0; i < 256; i++) to[i] = i / 255 <= .04045 ? i / 255 / 12.92 : ((i / 255 + .055) / 1.055) ** 2.4; for (let i = 0; i < 4096; i++) { const v = i / 4095; from[i] = 255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055); }
    const put = v => from[Math.min(4095, v * 4095 | 0)], q = { r: 0, g: 0, b: 0 };
    for (let i = 0; i < a.length; i += 4) { q.r = to[a[i]]; q.g = to[a[i + 1]]; q.b = to[a[i + 2]]; const o = paintOver(q, tint); a[i] = put(o.r); a[i + 1] = put(o.g); a[i + 2] = put(o.b); }
    c.putImageData(d, 0, 0);
    if (headJoint >= 0) { /* put the real head back: every triangle that moves with the head alone */
      const { uv, skinIndex: J, skinWeight: S } = part.g.attributes, I = part.g.index, mine = i => { for (let k = 0; k < 4; k++) if (J.array[i * 4 + k] === headJoint && S.array[i * 4 + k] > .9 * (S.normalized ? 255 : 1)) return true; return false; };
      c.save(); c.beginPath(); for (let i = 0; i < I.count; i += 3) { const t = [I.getX(i), I.getX(i + 1), I.getX(i + 2)]; if (t.every(mine)) { t.forEach((v, n) => c[n ? 'lineTo' : 'moveTo'](uv.getX(v) * W, uv.getY(v) * H)); c.closePath(); } } c.clip(); c.drawImage(im, 0, 0); c.restore();
    }
    const t = new THREE.CanvasTexture(sheet); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.encoding = THREE.sRGBEncoding; return t;
  }
  let paintOver; { let last = null, t; paintOver = (c, tint) => { if (tint !== last) { last = tint; t = lin('#' + tint.toString(16).padStart(6, '0')); } return retint(c, tint, t); }; }

  /* The same fields as a built-in rig, plus: also (materials that follow mat), rest (arm spread) and free(). */
  function rig(id, tint) {
    const M = ready[id]; if (!M) return null; const { L, b, w, joints } = M, key = id + (tint || '');
    const look = skins[key] || (skins[key] = tint ? { body: repaint(b, tint, joints.findIndex(o => o.n === 'head')), weapon: w && repaint(w, tint, -1) } : { body: b.map, weapon: w && w.map });
    const paint = (map, normal, bones) => { const m = GFX.material(0x9fc4ff, .3, true); m.map = map; m.color.setScalar(L.bright || 1.3); if (normal) { m.normalMap = normal; m.normalScale.set(1, -1); } m.skinning = bones; return m; };
    const mat = paint(look.body, b.normal, true), ink = GFX.ink(INK), root = new THREE.Group(), tilt = new THREE.Group(), r = {}, bone = {}; ink.skinning = true; root.add(tilt);
    for (const o of joints) { bone[o.n] = new THREE.Bone(); bone[o.n].position.fromArray(o.p); if (JOINTS[o.n]) r[JOINTS[o.n]] = bone[o.n]; } for (const o of joints) (bone[o.up] || tilt).add(bone[o.n]);
    root.updateMatrixWorld(true); const skeleton = new THREE.Skeleton(joints.map(o => bone[o.n])), still = new THREE.Matrix4();
    for (const m of [mat, ink]) { const s = new THREE.SkinnedMesh(b.g, m); s.frustumCulled = false; if (m === ink) s.userData.ink = 1; tilt.add(s); s.bind(skeleton, still); }
    let arms = null; if (L.rest === undefined) { arms = {}; for (const s of 'LR') { const down = new THREE.Vector3(0, -1, 0), to = n => new THREE.Quaternion().setFromUnitVectors(bone[n].position.clone().normalize(), down); arms[s] = { upper: to('fore' + s), fore: to('held' + s) }; } }
    const also = []; let line = null, held = null, heldL = null;
    if (w) { /* upright weapons are turned by poseRig, the rest go where the forearm goes */
      const m = paint(look.weapon, w.normal, false), upright = L.spear || L.staff; m.emissive = mat.emissive; m.userData.rim = mat.userData.rim; line = GFX.ink(INK); also.push(m);
      for (const s of L.hands || 'R') { const at = bone[arms ? 'held' + s : 'held'], o = new THREE.Mesh(w.g, m), l = new THREE.Mesh(w.g, line); l.userData.ink = 1; o.add(l); at.add(o); if (upright) { if (s === 'L') heldL = at; else held = at; } else if (arms) o.quaternion.copy(arms[s].fore).invert(); }
    }
    return { ...r, ...heroTraits(id), id, ink, inks: line ? [ink, line] : [ink], face: null, root, tilt, capes: [], mat, also, held, heldL, arms, rest: L.rest, spear: !!(held || heldL), staff: !!L.staff, h: 3.75 * L.height / 3.5, hip: r.pelvis.position.y, sculpted: true, free: () => skeleton.dispose() };
  }
  return { load, rest, rig, has: id => !!ready[id], LIST };
})();
globalThis.Sculpts = Sculpts;
