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
    const page = await browser.newPage({ viewport: { width: 844, height: 390 } }), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/cdnjs.cloudflare.com/**', r => process.env.THREE_JS ? r.fulfill({ path: process.env.THREE_JS, contentType: 'text/javascript' }) : r.continue());
    await page.route('**/fonts.g*/**', r => r.abort());
    const start = async () => { await page.waitForSelector('#load.off', { state: 'attached', timeout: 60000 }); await page.evaluate(() => { LB.skipCoach(); LB.begin(); }); await page.waitForSelector('#hud:not([hidden])', { timeout: 60000 }); };
    const openSettings = async () => { await page.click('#menuBtn'); await page.click('.opt:has-text("Controls and view")'); await page.waitForTimeout(350); };
    const choose = (set, v) => page.click(`[data-set="${set}"][data-v="${v}"]`);
    const shut = () => page.click('#shut');
    const box = sel => page.locator(sel).boundingBox();
    const dragStick = async () => {
      await page.mouse.move(100, 290); await page.mouse.down(); const b = await box('#stick');
      await page.mouse.move(300, 290); const len = await page.evaluate(() => Math.hypot(LB.G.input.mx, LB.G.input.my)); const nub = await box('#stick i'); await page.mouse.up();
      return { b, len, travel: nub.x + nub.width / 2 - (b.x + b.width / 2) };
    };
    const camHeight = () => page.evaluate(() => { const a = LB.View.groundAt(422, 80), b = LB.View.groundAt(422, 310); return a.y - b.y; });
    const shot = async name => { if (shots) await page.screenshot({ path: path.join(shots, name + '.png') }); };

    await page.goto(url); await page.evaluate(() => localStorage.clear()); await page.reload(); await start();
    assert.strictEqual(Math.round((await box('#stick')).width), 128, 'default joystick');
    assert(await page.locator('#fps').isHidden(), 'frame rate off by default');
    await page.waitForTimeout(500); const normalSpan = await camHeight();

    await openSettings(); const t0 = await page.evaluate(() => LB.G.t); await page.waitForTimeout(600);
    assert.strictEqual(await page.evaluate(() => LB.G.t), t0, 'paused while the sheet is open');
    await choose('stick', 160); await choose('zoom', 1.18); await choose('fps', true); await shot('settings-landscape');
    assert.strictEqual(await page.getAttribute('[data-set="stick"][data-v="160"]', 'aria-checked'), 'true');
    for (const b of await page.locator('[data-set]').all()) assert((await b.boundingBox()).height >= 48, 'choices are 48px tall');
    await shut(); await page.waitForTimeout(1500);

    const s = await dragStick();
    assert.strictEqual(Math.round(s.b.width), 160, 'large joystick');
    assert(Math.abs(s.b.x + 80 - 100) < 1 && Math.abs(s.b.y + 80 - 290) < 1, 'centred under the thumb');
    assert(Math.abs(s.len - 1) < .01, 'full drag moves at full speed');
    assert(Math.abs(s.travel - 65) < 2, 'travel scales with size, got ' + s.travel);
    assert(await camHeight() > normalSpan * 1.12, 'far camera sees more ground');
    assert(/^\d+ fps/.test(await page.textContent('#fps')), 'frame rate text');
    await shot('match-landscape');
    /* No button or readout may sit on another, on short and wide phones alike. */
    const apart = (a, b) => a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y;
    for (const [w, h] of [[667, 375], [740, 360], [844, 390], [932, 430]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(700); await page.evaluate(() => { LB.G.me.gold = 3000; }); await page.waitForTimeout(400);
      const ids = ['#map', '#tools', '#cmdBtn', '#score', '#shopBtn', '#quick', '#fps', '#stick', ...['Blink', 'Recall to base', 'Attack', 'Attack minions', 'Attack turret'].map(n => `.pb[aria-label="${n}"]`)], got = []; for (const c of ids) { const b = await page.locator(c).count() ? await box(c) : null; if (b) got.push([c, b]); }
      for (let i = 0; i < got.length; i++) for (let j = i + 1; j < got.length; j++) { const [a, p] = got[i], [c, q] = got[j]; assert(apart(p, q), `${a} overlaps ${c} at ${w}x${h}`); } }
    const mid = await box('.pb[aria-label="Recall to base"]'), spellB = await box('.pb[aria-label="Blink"]');
    assert(Math.abs((mid.x + spellB.x + spellB.width) / 2 - 932 / 2) < 2 && spellB.y + spellB.height > 430 - 24, 'recall and spell sit at the bottom middle');
    await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(500);
    await openSettings(); await shut();

    await page.reload(); await start();
    assert.strictEqual(Math.round((await box('#stick')).width), 160, 'joystick kept after reload');
    assert.strictEqual(await page.evaluate(() => LB.View.zoom), 1.18, 'camera kept after reload');
    assert(await page.locator('#fps').isVisible(), 'frame rate kept after reload');

    await page.evaluate(() => { localStorage.setItem('lb.stick', '9999'); localStorage.setItem('lb.zoom', '"huge"'); localStorage.setItem('lb.fps', '"yes"'); });
    await page.reload(); await start();
    assert.strictEqual(Math.round((await box('#stick')).width), 128, 'junk joystick value');
    assert.strictEqual(await page.evaluate(() => LB.View.zoom), 1, 'junk camera value');
    assert(await page.locator('#fps').isHidden(), 'junk frame rate value');

    /* Landscape only: a phone held upright still gets a landscape game, drawn sideways, and touches follow it. */
    await page.close(); // two 3D matches at once starve each other in the software renderer
    const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    phone.on('pageerror', e => errors.push(e.message));
    await phone.route('**/cdnjs.cloudflare.com/**', r => process.env.THREE_JS ? r.fulfill({ path: process.env.THREE_JS, contentType: 'text/javascript' }) : r.continue());
    await phone.route('**/fonts.g*/**', r => r.abort());
    await phone.goto(url); await phone.waitForSelector('iframe');
    assert.strictEqual(await phone.locator('#app').count(), 0, 'the game loads once, inside the frame');
    const game = phone.frames().find(f => f !== phone.mainFrame());
    await game.waitForSelector('#load.off', { state: 'attached', timeout: 60000 });
    assert.deepStrictEqual(await game.evaluate(() => [innerWidth, innerHeight]), [844, 390], 'landscape inside an upright phone');
    await game.evaluate(() => { LB.skipCoach(); LB.begin(); }); await game.waitForSelector('#hud:not([hidden])', { timeout: 60000 }); await phone.waitForTimeout(800);
    const cdp = await phone.context().newCDPSession(phone), touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y }] });
    /* The game's left edge is at the top of the phone, and its "right" is down the phone. */
    await touch('touchStart', 100, 120); await touch('touchMove', 100, 220); await phone.waitForTimeout(600);
    const right = await game.evaluate(() => [LB.G.input.mx, LB.G.input.my]); await touch('touchMove', 20, 120); await phone.waitForTimeout(600);
    const down = await game.evaluate(() => [LB.G.input.mx, LB.G.input.my]); await touch('touchEnd');
    assert(right[0] > .99 && Math.abs(right[1]) < .01, 'dragging down the phone walks right, got ' + right);
    assert(down[1] < -.99 && Math.abs(down[0]) < .01, 'dragging left on the phone walks down, got ' + down);
    if (shots) await phone.screenshot({ path: path.join(shots, 'upright-phone.png') });
    await game.evaluate(() => { LB.G.me.gold = 3000; LB.openShop(); }); await phone.waitForTimeout(600);
    const scrolled = () => game.evaluate(() => document.querySelector('#sheet .body').scrollTop);
    await touch('touchStart', 110, 420); for (let i = 1; i <= 8; i++) { await touch('touchMove', 110 + i * 15, 420); await phone.waitForTimeout(80); } await touch('touchEnd'); await phone.waitForTimeout(800);
    assert(await scrolled() > 40, 'the shop scrolls with a swipe along the game, got ' + await scrolled());
    await phone.setViewportSize({ width: 844, height: 390 }); await phone.waitForTimeout(600);
    assert.deepStrictEqual(await game.evaluate(() => [innerWidth, innerHeight]), [844, 390], 'turning the phone keeps the same screen');
    assert.strictEqual(await phone.locator('iframe').evaluate(f => getComputedStyle(f).transform), 'none', 'no turn needed once the phone is sideways');

    const tablet = await browser.newPage({ viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true });
    await tablet.route('**/cdnjs.cloudflare.com/**', r => process.env.THREE_JS ? r.fulfill({ path: process.env.THREE_JS, contentType: 'text/javascript' }) : r.continue());
    await tablet.route('**/fonts.g*/**', r => r.abort());
    await tablet.goto(url); await tablet.waitForTimeout(1000);
    assert.strictEqual(await tablet.locator('#app').count(), 1, 'a tablet is not turned');
    assert(!tablet.url().includes('wide.html'), 'a tablet stays on the game page');

    assert.deepStrictEqual(errors, []);
    console.log('ui test passed');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e.message); process.exit(1); });
