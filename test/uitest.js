// Drives the real page in Chromium at phone size. Usage: node test/uitest.js [shotDir]
// Three.js comes from cdnjs; offline, set THREE_JS to a local copy of three r128 (three.min.js).
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
let pw; try { pw = require('playwright'); } catch { pw = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright'); }
const root = path.join(__dirname, '..'), shots = process.argv[2];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((q, r) => { const f = path.join(root, q.url.split('?')[0].replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(f)] || 'text/plain' }); r.end(e ? '' : d); }); });
(async () => {
  await new Promise(ok => server.listen(0, ok)); const url = `http://localhost:${server.address().port}/`;
  const browser = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } }), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/cdnjs.cloudflare.com/**', r => process.env.THREE_JS ? r.fulfill({ path: process.env.THREE_JS, contentType: 'text/javascript' }) : r.continue());
    await page.route('**/fonts.g*/**', r => r.abort());
    const start = async () => { await page.waitForSelector('#load.off', { state: 'attached', timeout: 60000 }); await page.evaluate(() => { LB.skipCoach(); LB.begin(); }); await page.waitForSelector('#hud:not([hidden])', { timeout: 60000 }); };
    const openSettings = async () => { await page.click('#menuBtn'); await page.click('.opt:has-text("Controls and view")'); await page.waitForTimeout(350); };
    const choose = (set, v) => page.click(`[data-set="${set}"][data-v="${v}"]`);
    const shut = () => page.click('#shut');
    const box = sel => page.locator(sel).boundingBox();
    const dragStick = async () => {
      await page.mouse.move(100, 640); await page.mouse.down(); const b = await box('#stick');
      await page.mouse.move(300, 640); const len = await page.evaluate(() => Math.hypot(LB.G.input.mx, LB.G.input.my)); const nub = await box('#stick i'); await page.mouse.up();
      return { b, len, travel: nub.x + nub.width / 2 - (b.x + b.width / 2) };
    };
    const camHeight = () => page.evaluate(() => { const a = LB.View.groundAt(195, 100), b = LB.View.groundAt(195, 700); return a.y - b.y; });
    const shot = async name => { if (shots) await page.screenshot({ path: path.join(shots, name + '.png') }); };

    await page.goto(url); await page.evaluate(() => localStorage.clear()); await page.reload(); await start();
    assert.strictEqual(Math.round((await box('#stick')).width), 128, 'default joystick');
    assert(await page.locator('#fps').isHidden(), 'frame rate off by default');
    await page.waitForTimeout(500); const normalSpan = await camHeight();

    await openSettings(); const t0 = await page.evaluate(() => LB.G.t); await page.waitForTimeout(600);
    assert.strictEqual(await page.evaluate(() => LB.G.t), t0, 'paused while the sheet is open');
    await choose('stick', 160); await choose('zoom', 1.18); await choose('fps', true); await shot('settings-portrait');
    assert.strictEqual(await page.getAttribute('[data-set="stick"][data-v="160"]', 'aria-checked'), 'true');
    for (const b of await page.locator('[data-set]').all()) assert((await b.boundingBox()).height >= 48, 'choices are 48px tall');
    await shut(); await page.waitForTimeout(1500);

    const s = await dragStick();
    assert.strictEqual(Math.round(s.b.width), 160, 'large joystick');
    assert(Math.abs(s.b.x + 80 - 100) < 1 && Math.abs(s.b.y + 80 - 640) < 1, 'centred under the thumb');
    assert(Math.abs(s.len - 1) < .01, 'full drag moves at full speed');
    assert(Math.abs(s.travel - 65) < 2, 'travel scales with size, got ' + s.travel);
    assert(await camHeight() > normalSpan * 1.12, 'far camera sees more ground');
    assert(/^\d+ fps/.test(await page.textContent('#fps')), 'frame rate text');
    await shot('match-portrait');
    /* Nothing in the top bar may sit on anything else, portrait or landscape. */
    for (const [w, h] of [[390, 844], [360, 800], [844, 390]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(700); await page.evaluate(() => { LB.G.me.gold = 3000; }); await page.waitForTimeout(400);
      const ids = ['#map', '#tools', '#cmdBtn', '#score', '#shopBtn', '#quick', ...['Blink'].map(n => `.pb[aria-label="${n}"]`)], got = []; for (const c of ids) { const b = await page.locator(c).count() ? await box(c) : null; if (b) got.push([c, b]); }
      for (let i = 0; i < got.length; i++) for (let j = i + 1; j < got.length; j++) { const [a, p] = got[i], [c, q] = got[j]; assert(p.x + p.width <= q.x || q.x + q.width <= p.x || p.y + p.height <= q.y || q.y + q.height <= p.y, `${a} overlaps ${c} at ${w}x${h}`); } }
    await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(500);
    const apart = (a, b) => a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y;
    for (const width of [390, 360]) { await page.setViewportSize({ width, height: 800 }); await page.waitForTimeout(700); const f = await box('#fps'); for (const c of ['#map', '#tools', '#shopBtn', '#quick', '#score', '#cmdBtn']) { const b = await box(c); if (b) assert(apart(f, b), `frame rate covers ${c} at ${width}px`); } }
    await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(800); await shot('match-landscape');
    await openSettings(); await shot('settings-landscape'); await shut(); await page.setViewportSize({ width: 390, height: 844 });

    await page.reload(); await start();
    assert.strictEqual(Math.round((await box('#stick')).width), 160, 'joystick kept after reload');
    assert.strictEqual(await page.evaluate(() => LB.View.zoom), 1.18, 'camera kept after reload');
    assert(await page.locator('#fps').isVisible(), 'frame rate kept after reload');

    await page.evaluate(() => { localStorage.setItem('lb.stick', '9999'); localStorage.setItem('lb.zoom', '"huge"'); localStorage.setItem('lb.fps', '"yes"'); });
    await page.reload(); await start();
    assert.strictEqual(Math.round((await box('#stick')).width), 128, 'junk joystick value');
    assert.strictEqual(await page.evaluate(() => LB.View.zoom), 1, 'junk camera value');
    assert(await page.locator('#fps').isHidden(), 'junk frame rate value');

    assert.deepStrictEqual(errors, []);
    console.log('ui test passed');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e.message); process.exit(1); });
