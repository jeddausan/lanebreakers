// The champion records match the game, point at real files and cannot be approved early. Also checks the model reader.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const { inspect, problems } = require('../tools/check-model');
const root = path.join(__dirname, '..'), base = path.join(root, 'assets', 'champions'), read = f => JSON.parse(fs.readFileSync(f));
const ctx = { console }; ctx.globalThis = ctx; ctx.window = ctx; vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(root, 'data.js'), 'utf8') + ';this.H = HEROES', ctx);
const reg = read(path.join(base, 'registry.json'));
assert.deepStrictEqual([...reg.champions].sort(), Object.keys(ctx.H).sort(), 'registry lists every hero in data.js, and only those');
for (const id of reg.champions) {
  const dir = path.join(base, id), c = read(path.join(dir, 'champion.json')), H = ctx.H[id];
  assert.deepStrictEqual([c.id, c.name, c.class, c.position], [id, H.name, H.role, H.slot], `${id} matches data.js`);
  assert(reg.stages.includes(c.status), `${id} status`);
  assert.deepStrictEqual(Object.keys(c.qa), reg.qa, `${id} QA lines`);
  for (const f of [c.concept, ...Object.values(c.references), c.model, ...c.textures, ...c.gameArt, ...c.renders, ...c.weapons.flatMap(w => [w.reference, w.model])].filter(Boolean)) assert(fs.existsSync(path.join(dir, f)), `${id}: missing file ${f}`);
  if (['Approved', 'Integrated'].includes(c.status)) assert(c.model && c.approvedBy && Object.values(c.qa).every(v => v === 'pass'), `${id} cannot be ${c.status} without a model, passed QA and a sign-off`);
}

/* A two-triangle file built here, to prove the reader counts what it should. */
const json = Buffer.from(JSON.stringify({ asset: { version: '2.0' }, meshes: [{ primitives: [{ attributes: { POSITION: 0, TEXCOORD_0: 0 }, indices: 1 }] }], accessors: [{ count: 4 }, { count: 6 }], skins: [{ joints: [0, 1] }], nodes: [{ name: 'hips' }, { name: 'spine' }] }).padEnd(512));
const head = Buffer.alloc(20); head.write('glTF'); head.writeUInt32LE(2, 4); head.writeUInt32LE(20 + json.length, 8); head.writeUInt32LE(json.length, 12); head.write('JSON', 16);
const r = inspect(Buffer.concat([head, json]));
assert.deepStrictEqual([r.triangles, r.primitives, r.uv, r.joints], [2, 1, true, ['hips', 'spine']]);
assert.deepStrictEqual(problems(r, { triangles: 1, primitives: 3, bytes: 1e6, textureSize: 1024 }), ['2 triangles, budget 1', 'no textures inside the file']);
assert.throws(() => inspect(Buffer.from('not a model at all, sorry')), /not a binary glTF/);
console.log('champion test passed');
