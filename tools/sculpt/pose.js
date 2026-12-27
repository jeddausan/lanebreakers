// pose.js <id>: a champion from $WORK/<id>/ in the game's own rig and materials, twelve pictures in $WORK/<id>/pose.jpg.
// look.json there holds its options for LIST in sculpts.js, for example {"height":3.4,"hands":"LR","bright":0.8}. Needs Playwright; offline, set THREE_JS.
const fs = require('fs'), http = require('http'), path = require('path'), root = path.join(__dirname, '../..'), id = process.argv[2], dir = path.join(process.env.WORK, id);
let pw; try { pw = require('playwright'); } catch { pw = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright'); }
const T = { '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.html': 'text/html', '.jpg': 'image/jpeg', '.png': 'image/png' };
const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = u.startsWith('/scratch/') ? path.join(dir, u.slice(9)) : path.join(root, u); fs.readFile(f, (e, d) => { if (u === '/sculpts.js') { const L = { ...JSON.parse(fs.readFileSync(dir + '/look.json')), body: `/scratch/${id}.glb` }; if (fs.existsSync(dir + '/w.glb')) L.weapon = '/scratch/w.glb'; d = String(d).replace(new RegExp('^    ' + id + ':.*\\n', 'm'), '').replace('const LIST = {', `const LIST = { ${id}: ${JSON.stringify(L)}, `); } r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : d); }); });
s.listen(0, async () => {
  const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.stack.slice(0, 300))); p.on('console', m => { if (/error|warning/.test(m.type()) && !/404|ReadPixels/.test(m.text())) errs.push(m.text().slice(0, 300)); });
  await p.route('**/cdnjs.cloudflare.com/**', r => process.env.THREE_JS ? r.fulfill({ path: process.env.THREE_JS, contentType: 'text/javascript' }) : r.continue());
  await p.goto(`http://localhost:${s.address().port}/dev/champions.html?id=${id}`); await p.evaluate(() => DEV.ready); await p.waitForTimeout(800);
  const png = await p.evaluate(async id => {
    const c = document.createElement('canvas'), R = new THREE.WebGLRenderer({ canvas: c, antialias: true, preserveDrawingBuffer: true }); R.setSize(480, 480, false); GFX.init(R); R.setClearColor(0x6a7a86);
    const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(22, 1, .1, 80); sc.environment = GFX.environment(); sc.add(new THREE.HemisphereLight(0xdde8ff, 0x8a6a50, .6)); for (const [k, i, x, y, z] of [[0xfff0d6, 1.5, -4, 8, 7], [0x9fc4ff, 1.0, 5, 4, -6]]) { const l = new THREE.DirectionalLight(k, i); l.position.set(x, y, z); sc.add(l); }
    const r = heroRig(id); sc.add(r.root); const all = document.createElement('canvas'); all.width = 1920; all.height = 1440; const g = all.getContext('2d'), h = r.h;
    [['stand', 0], ['stand', -.7], ['stand', -1.57], ['stand', 3.14], ['walk', -.6, 1.57], ['walk', 2.4, 4.7], ['atk', -.7, .28], ['atk', -.7, .5], ['cast', 0, .5], ['atk', -1.57, .5], ['face', 0], ['face', -1]].forEach(([k, turn, q], i) => {
      poseRig(r, k === 'walk' ? q : 0, k === 'walk' ? 1 : 0, k === 'atk' || k === 'cast' ? { k, q } : null, 0); r.root.rotation.y = turn; r.root.updateMatrixWorld(true); const y = h * .5;
      if (k === 'face') { const v = r.head.getWorldPosition(new THREE.Vector3()); cam.position.set(v.x, v.y + .3, v.z + 4.2); cam.lookAt(v.x, v.y + .25, v.z); } else { cam.position.set(0, y + 2, h * 3.6); cam.lookAt(0, y, 0); }
      R.render(sc, cam); g.drawImage(c, (i % 4) * 480, (i / 4 | 0) * 480); });
    return all.toDataURL('image/jpeg', .9); }, id);
  fs.writeFileSync(dir + '/pose.jpg', Buffer.from(png.split(',')[1], 'base64')); console.log([...new Set(errs)].slice(0, 6).join('\n') || 'no errors', await p.evaluate(i => Sculpts.has(i), id)); await b.close(); s.close();
});
