// Sculpted champions in the real page: they load, move, fade and take a skin; a missing or stuck file leaves the built-in model.
// Usage: node test/sculpttest.js. Needs Playwright; offline, set THREE_JS to a local three r128 (three.min.js).
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
let pw; try { pw = require('playwright'); } catch { pw = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright'); }
const root = path.join(__dirname, '..'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => { const f = path.join(root, q.url.split('?')[0].replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : d); }); });
(async () => {
  await new Promise(ok => server.listen(0, ok)); const url = `http://localhost:${server.address().port}/`;
  const browser = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  /* glb: what to do with a request for a model file */
  const open = async glb => {
    const ctx = await browser.newContext({ viewport: { width: 640, height: 320 } }), page = await ctx.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error' && /THREE|shader|WebGL/i.test(m.text())) errors.push(m.text()); });
    await page.route('**/cdnjs.cloudflare.com/**', r => process.env.THREE_JS ? r.fulfill({ path: process.env.THREE_JS, contentType: 'text/javascript' }) : r.continue());
    await page.route('**/fonts.g*/**', r => r.abort()); await page.route('**/config.js', r => r.fulfill({ contentType: 'text/javascript', body: "globalThis.ONLINE={url:'',key:''};" }));
    if (glb) await page.route('**/*.glb', glb);
    await page.addInitScript(() => { localStorage.setItem('lb.hero', '"tavrik"'); localStorage.setItem('lb.gfx', '"medium"'); });
    await page.goto(url); await page.waitForSelector('#load.ready', { timeout: 40000 }); return { page, errors, ctx };
  };
  try {
    { const { page, errors, ctx } = await open(); await page.click('#enter'); await page.waitForFunction(() => Object.keys(Sculpts.LIST).every(Sculpts.has), null, { timeout: 60000 }).catch(() => { throw new Error('not every listed model loads'); });
      const r = await page.evaluate(() => {
        const a = heroRig('tavrik'), b = heroRig('tavrik'), c = heroRig('tavrik', 0x9fd8ff), all = Object.keys(HEROES).filter(id => !!heroRig(id).sculpted !== (id in Sculpts.LIST)), P = new THREE.Vector3(), up = r => { r.root.updateMatrixWorld(true); const q = r.held.getWorldQuaternion(new THREE.Quaternion()); return new THREE.Vector3(0, 1, 0).applyQuaternion(q); };
        const feet = r => { r.root.updateMatrixWorld(true); return r.sL.getWorldPosition(P).y; };
        poseRig(a, 0, 0, null, 0); const stand = up(a), knee = feet(a); poseRig(a, 0, 0, { k: 'atk', q: .7 }, 0); const strike = up(a); poseRig(a, 1.57, 1, null, 0); const walk = a.lL.rotation.x; poseRig(b, 0, 0, null, 0);
        const im = c.mat.map.image, px = Array.from(im.getContext('2d').getImageData(0, 0, im.width, im.height).data).some(v => v > 0);
        return { wrong: all, own: a.pelvis !== b.pelvis && a.mat !== b.mat && a.lL.rotation.x !== b.lL.rotation.x, shared: a.mat.map === b.mat.map, stand: stand.y, strike: strike.z, walk, knee, skin: c.mat.map !== a.mat.map && px };
      });
      assert.deepStrictEqual(r.wrong, [], 'exactly the listed heroes wear their sculpts'); assert(r.own, 'two on the field move apart'); assert(r.shared, 'they share one picture'); assert(r.skin, 'a skin repaints him');
      assert(r.stand > .95, 'the harpoon stands upright at rest'); assert(r.strike > .9, 'and points at the enemy in a strike'); assert(Math.abs(r.walk) > .5, 'legs swing'); assert(r.knee > .5 && r.knee < 1.6, 'he stands on the ground');
      /* In a match, made invisible: body, harpoon and outlines all fade. */
      await page.evaluate(() => { LB.skipCoach(); LB.begin(); }); await page.waitForSelector('#hud:not([hidden])', { timeout: 60000 });
      const seen = await page.evaluate(async () => { const m = LB.G.me; LB.G.buff(m, 'inv', 30, 1, m); await new Promise(ok => setTimeout(ok, 1500)); const rig = LB.View.rigOf(m); return [!!rig.sculpted, rig.mat.opacity, ...rig.also.map(k => k.opacity), ...rig.inks.map(k => k.opacity)]; });
      assert.deepStrictEqual(seen, [true, .35, .35, .35, .35], 'all of him fades');
      assert.deepStrictEqual(errors, []); await ctx.close(); }
    { const [a, b] = await Promise.all([open(r => r.fulfill({ status: 404, body: '' })), open(() => { /* never answers */ })]);
      for (const { page, errors, ctx } of [a, b]) { assert.deepStrictEqual(await page.evaluate(() => [Sculpts.has('tavrik'), !!heroRig('tavrik').sculpted, !!heroRig('tavrik').chest]), [false, false, true], 'the built-in Tavrik stands in'); assert.deepStrictEqual(errors, []); await ctx.close(); } }
    console.log('sculpt test passed');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e.message); process.exit(1); });
