// Reads a delivered .glb and compares it with the champion's budget. Usage: node tools/check-model.js <id> [file]
const fs = require('fs'), path = require('path');

function inspect(buf) {
  if (buf.length < 20 || buf.toString('ascii', 0, 4) !== 'glTF' || buf.readUInt32LE(4) !== 2) throw new Error('not a binary glTF 2.0 (.glb) file');
  const n = buf.readUInt32LE(12), j = JSON.parse(buf.toString('utf8', 20, 20 + n)), bin = buf.subarray(28 + n);
  let triangles = 0, primitives = 0, uv = true;
  for (const m of j.meshes || []) for (const p of m.primitives) {
    primitives++; if (p.attributes.TEXCOORD_0 === undefined) uv = false;
    const count = j.accessors[p.indices ?? p.attributes.POSITION].count; if ((p.mode ?? 4) === 4) triangles += count / 3;
  }
  const textures = (j.images || []).map(im => {
    if (im.bufferView === undefined) return { size: null };
    const v = j.bufferViews[im.bufferView], d = bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
    if (d.toString('ascii', 1, 4) === 'PNG') return { size: Math.max(d.readUInt32BE(16), d.readUInt32BE(20)) };
    for (let i = 2; i + 9 < d.length;) { const mark = d[i + 1]; if (mark >= 0xc0 && mark <= 0xc3) return { size: Math.max(d.readUInt16BE(i + 5), d.readUInt16BE(i + 7)) }; i += 2 + d.readUInt16BE(i + 2); }
    return { size: null };
  });
  const joints = [...new Set((j.skins || []).flatMap(s => s.joints))].map(i => j.nodes[i].name || `node ${i}`);
  return { triangles, primitives, uv, textures, joints, clips: (j.animations || []).map(a => a.name), bytes: buf.length };
}

function problems(r, budget) {
  const out = [];
  if (r.triangles > budget.triangles) out.push(`${r.triangles} triangles, budget ${budget.triangles}`);
  if (r.primitives > budget.primitives) out.push(`${r.primitives} draw calls, budget ${budget.primitives}`);
  if (r.bytes > budget.bytes) out.push(`${r.bytes} bytes, budget ${budget.bytes}`);
  if (r.textures.some(t => t.size > budget.textureSize)) out.push(`texture larger than ${budget.textureSize}px`);
  if (!r.textures.length) out.push('no textures inside the file');
  if (!r.uv) out.push('a mesh has no UVs');
  if (!r.joints.length) out.push('not rigged (no skin)');
  return out;
}
module.exports = { inspect, problems };

if (require.main === module) {
  const [id, file] = process.argv.slice(2); if (!id) { console.error('usage: node tools/check-model.js <id> [file]'); process.exit(2); }
  const dir = path.join(__dirname, '..', 'assets', 'champions', id), rec = JSON.parse(fs.readFileSync(path.join(dir, 'champion.json')));
  const f = file || path.join(dir, 'model', id + '.glb'); if (!fs.existsSync(f)) { console.error(`no model yet: ${f}`); process.exit(1); }
  const r = inspect(fs.readFileSync(f)), bad = problems(r, rec.budget);
  console.log(r); console.log(bad.length ? 'Over budget or incomplete:\n- ' + bad.join('\n- ') : 'Within budget.'); process.exit(bad.length ? 1 : 0);
}
