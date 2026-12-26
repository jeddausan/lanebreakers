// Taking a cast back: the cancel spot above the ultimate. node test/aimtest.js [shotDir]   (THREE_JS as in uitest.js)
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
let pw; try { pw = require('playwright'); } catch { pw = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright'); }
const root = path.join(__dirname, '..'), shots = process.argv[2], TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const server = http.createServer((q, r) => { const f = path.join(root, q.url.split('?')[0].replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : d); }); });
(async () => {
  await new Promise(ok => server.listen(0, ok));
  const browser = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 } }), errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.route('**/cdnjs.cloudflare.com/**', r => process.env.THREE_JS ? r.fulfill({ path: process.env.THREE_JS, contentType: 'text/javascript' }) : r.continue());
    if (!process.env.FONTS) await page.route('**/fonts.g*/**', r => r.abort());
    await page.route('**/config.js', r => r.fulfill({ contentType: 'text/javascript', body: "globalThis.ONLINE={url:'',key:''};" }));
    await page.addInitScript(() => localStorage.setItem('lb.gfx', '"low"'));
    await page.goto(`http://localhost:${server.address().port}/`); await page.waitForSelector('#load.ready', { timeout: 60000 }); await page.click('#enter');
    await page.evaluate(() => { LB.skipCoach(); LB.begin(); }); await page.waitForSelector('#hud:not([hidden])', { timeout: 60000 }); await page.waitForTimeout(400);
    const box = s => page.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, cx: r.x + r.width / 2, cy: r.y + r.height / 2 }; }, s);
    /* a skill that is aimed, in the ultimate's place; casting it is counted */
    await page.evaluate(() => { const G = LB.G, m = G.me; m.sk = [1, 1, 1]; m.lvl = 6; window.casts = 0; const cast = G.cast; G.cast = function (h, ...a) { if (h === m) { window.casts++; return true; } return cast.call(this, h, ...a); }; });
    const ult = '#pad .pb.skill:nth-of-type(4)', hot = () => page.evaluate(() => document.querySelector('#cancel').classList.contains('hot'));
    for (const [w, h, btn] of [[844, 390, 1], [667, 320, 1], [932, 430, 1.3], [667, 375, .8]]) {
      await page.setViewportSize({ width: w, height: h }); await page.evaluate(b => document.documentElement.style.setProperty('--btn', b), btn); await page.waitForTimeout(300);
      const at = `${w}x${h}, buttons ${btn}`, u = await box(ult), before = await page.evaluate(() => casts);
      await page.mouse.move(u.cx, u.cy); await page.mouse.down(); await page.mouse.move(u.cx - 20, u.cy - 10); await page.waitForTimeout(260); const c = await box('#cancel');
      assert(c.y + c.h < u.y && Math.abs(c.cx - u.cx) < 4, `cancel is straight above the ultimate at ${at}`); assert(c.y > 40 && c.x + c.w <= w, `cancel is on the screen at ${at}: ${JSON.stringify(c)}`);
      for (const s of ['#cartBtn', '#listBtn', '#shopBtn']) { const b = await box(s); assert(b.y + b.h <= c.y - 8 || b.x + b.w < c.x || !b.w, `${s} is clear of cancel at ${at}`); }
      if (shots) await page.screenshot({ path: path.join(shots, `aim-${w}.png`) });
      await page.mouse.move(c.cx, c.cy, { steps: 4 }); assert(await hot(), `cancel lights up at ${at}`); await page.mouse.up(); assert.strictEqual(await page.evaluate(() => casts), before, `letting go on cancel casts nothing at ${at}`);
      await page.mouse.move(u.cx, u.cy); await page.mouse.down(); await page.mouse.move(u.cx, u.cy - 60, { steps: 4 }); assert(!await hot(), `aiming up is not a cancel at ${at}`); await page.mouse.up(); assert.strictEqual(await page.evaluate(() => casts), before + 1, `aiming up casts at ${at}`);
    }
    assert.deepStrictEqual(errors, []); console.log('aim tests passed');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
