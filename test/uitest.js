// Drives the real page in Chromium at phone size. Usage: node test/uitest.js [shotDir]
// Three.js comes from cdnjs; offline, set THREE_JS to a local copy of three r128 (three.min.js).
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
let pw; try { pw = require('playwright'); } catch { pw = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright'); }
const root = path.join(__dirname, '..'), shots = process.argv[2];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json', '.mp3': 'audio/mpeg' };
const server = http.createServer((q, r) => { const f = path.join(root, q.url.split('?')[0].replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(f)] || 'text/plain' }); r.end(e ? '' : d); }); });
(async () => {
  await new Promise(ok => server.listen(0, ok)); const url = `http://localhost:${server.address().port}/`;
  const browser = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 844, height: 390 } }), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/cdnjs.cloudflare.com/**', r => process.env.THREE_JS ? r.fulfill({ path: process.env.THREE_JS, contentType: 'text/javascript' }) : r.continue());
    await page.route('**/fonts.g*/**', r => r.abort());
    await page.route('**/config.js', r => r.fulfill({ contentType: 'text/javascript', body: "globalThis.ONLINE={url:'',key:''};" }));   // no outside services in this test
    /* The launch screen waits for a tap. */
    const enter = async p => { await p.waitForSelector('#load.ready', { timeout: 60000 }); await p.click('#enter'); };
    const start = async () => { await enter(page); await page.evaluate(() => { LB.skipCoach(); LB.begin(); }); await page.waitForSelector('#hud:not([hidden])', { timeout: 60000 }); };
    const openSettings = async () => { await page.click('#menuBtn'); await page.click('.opt:has-text("Settings")'); await page.waitForTimeout(350); };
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

    /* ---------- Home screen ---------- */
    const apartAll = async (ids, label) => { const got = []; for (const c of ids) if (await page.locator(c).isVisible()) got.push([c, await box(c)]); for (let i = 0; i < got.length; i++) for (let j = i + 1; j < got.length; j++) { const [a, p] = got[i], [c, q] = got[j]; assert(p.x + p.width <= q.x + 1 || q.x + q.width <= p.x + 1 || p.y + p.height <= q.y + 1 || q.y + q.height <= p.y + 1, `${a} overlaps ${c} ${label}`); } };
    const meta = fn => page.evaluate(fn);
    await page.goto(url); await page.evaluate(() => localStorage.clear()); await page.reload(); await enter(page); await page.waitForTimeout(600);
    for (const [w, h] of [[667, 320], [667, 375], [740, 360], [844, 390], [932, 430]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(500); await apartAll(['#pBtn', '.money', '#top .acts', '#status', '#rail', '#plate', '#chatbar', '#side', '#tabs', '#go'], `at ${w}x${h}`);
      for (const c of ['#rail', '#side', '#go', '#tabs', '#top .acts']) { const b = await box(c); assert(b.x >= -1 && b.y >= -1 && b.x + b.width <= w + 1 && b.y + b.height <= h + 1, `${c} fits at ${w}x${h}`); } }
    await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(400); await shot('home');
    const panel = async (open, title) => { await page.click(open); await page.waitForTimeout(450); assert.strictEqual(await page.textContent('#sheet h3'), title); const b = await box('#sheet'); assert(b.width <= 360, `${title} is a narrow panel`); };
    for (const [open, title] of [['#rail [data-go="events"]', 'Events'], ['#rail [data-go="pass"]', 'Battle pass'], ['#rail [data-go="quests"]', 'Daily quests'], ['#tabs [data-go="inventory"]', 'Inventory'], ['#top [data-go="gems"]', 'Coins and gems'], ['#friends header button', 'Friends']]) { await panel(open, title); await shut(); }
    const coins = () => meta(() => Meta.state.coins);
    let c = await coins(); await panel('#top [data-go="mail"]', 'Mail'); await page.click('[data-act="claim"]'); assert.strictEqual(await coins(), c + 300, 'mail pays'); await shut();
    c = await coins(); await panel('#rail [data-go="rewards"]', 'Daily rewards'); await page.click('[data-act="claim"]'); assert.strictEqual(await coins(), c + 100, 'first day reward'); assert(await page.locator('[data-act="claim"]').isDisabled(), 'only once a day'); await shut();
    await panel('#top [data-go="gift"]', 'Daily chest'); await page.click('[data-act="open"]'); assert.strictEqual(await page.locator('[data-act="open"]').count(), 0); await shut();
    await panel('#rail [data-go="shop"]', 'Skin shop'); await page.click('[data-act="coins"][data-v="rafe"]'); assert.strictEqual(await meta(() => Meta.skinOf('rafe')), 'frost', 'a bought skin is worn'); await shot('skin'); await shut(); await page.waitForTimeout(300);
    assert(await page.locator('#splash').isHidden(), 'a worn skin shows on the 3D model');
    await panel('#tabs [data-go="champions"]', 'Champions'); await page.click('[data-act="hero"][data-v="wrenna"]'); assert.strictEqual(await page.textContent('#hName'), 'Wrenna'); await page.click('[data-act="hero"][data-v="rafe"]'); await shut();
    await panel('#tabs [data-go="loadout"]', 'Loadout'); for (const act of ['spell', 'slot']) assert.strictEqual(new Set(await page.$$eval(`#sheet [data-act="${act}"]`, a => a.map(x => Math.round(x.getBoundingClientRect().top)))).size, 1, `all six on one line: ${act}`); await page.click('[data-act="spell"][data-v="sprint"]'); await page.click('[data-act="slot"][data-v="0"]'); await page.click('[data-act="item"][data-v="bramble"]'); assert.strictEqual(await meta(() => Meta.state.builds.rafe[0]), 'bramble'); await shut();
    await panel('#modeBtn', 'Game mode'); await page.click('[data-act="mode"][data-v="3"]'); await shut(); assert.strictEqual(await page.textContent('#modeName'), 'Skirmish 3v3');
    await panel('#tabs [data-go="guild"]', 'Guild'); await page.fill('#guildIn', 'Night Owls'); await page.click('[data-act="make"]'); assert.strictEqual(await meta(() => Meta.state.guild.name), 'Night Owls'); await shut();
    await panel('#chatbar', 'World chat'); await page.fill('#chatIn', 'hello there'); await page.press('#chatIn', 'Enter'); assert(await meta(() => Meta.state.chat.some(m => m.text === 'hello there' && !m.bot))); await shut();
    await panel('#pBtn', 'Profile'); await page.fill('#nameIn', 'Tester'); await page.click('[data-act="name"]'); await shut(); assert.strictEqual(await page.textContent('#pName'), 'Tester');
    /* A match carries the loadout, skin and companion in, and pays out at the end. */
    await meta(() => { Meta.invite('khimz'); }); await page.click('#play'); await page.waitForSelector('#hud:not([hidden])', { timeout: 60000 });
    assert.deepStrictEqual(await meta(() => [LB.G.mode, LB.G.me.hero, LB.G.me.spell, LB.G.me.build[0], !!LB.G.me.tint, LB.G.heroes.some(h => h.team === 0 && h.name === 'Khimz')]), [3, 'rafe', 'sprint', 'bramble', true, true]);
    await page.click('#listBtn'); await page.waitForTimeout(400); assert((await box('#sheet')).height < 390 * .75, 'the scoreboard leaves the match in view'); await shot('score'); await shut();
    await meta(() => { LB.G.me.gold = 3000; }); await page.click('#shopBtn'); await page.waitForTimeout(400); assert((await box('#sheet')).width <= 300, 'the shop is a narrow panel'); await shot('shop'); await shut();
    c = await coins(); await meta(() => { LB.G.kill(LB.G.core1, LB.G.me); }); await page.waitForSelector('#again', { timeout: 30000 });
    assert(await coins() > c, 'winning pays coins'); assert.strictEqual(await meta(() => Meta.state.history.length), 1); await page.click('#change');
    /* Watching a friend's match: no controls, no rewards. */
    c = await coins(); await meta(() => LB.watch(Meta.friends()[0])); await page.waitForSelector('#watchBar:not([hidden])', { timeout: 60000 }); await page.waitForSelector('#hud:not([hidden])', { timeout: 60000 });
    assert(await page.locator('#pad').isHidden() && await page.locator('#stick').isHidden()); await page.click('#stopWatch'); assert.strictEqual(await coins(), c);

    await page.evaluate(() => localStorage.clear()); await page.reload(); await start();
    assert.strictEqual(Math.round((await box('#stick')).width), 112, 'default joystick');
    assert(await page.locator('#fps').isHidden(), 'frame rate off by default');
    await page.waitForTimeout(500); const normalSpan = await camHeight();

    await openSettings(); const t0 = await page.evaluate(() => LB.G.t); await page.waitForTimeout(600);
    assert.strictEqual(await page.evaluate(() => LB.G.t), t0, 'paused while the sheet is open');
    await choose('stick', 136); await choose('zoom', 1.18); await choose('fps', true);
    assert.deepStrictEqual(await page.$$eval('#sheet [data-vol]', a => a.map(x => x.dataset.vol)), ['master', 'music', 'sfx', 'voice', 'ui']);
    await page.locator('#sheet [data-vol="sfx"]').fill('40'); assert.strictEqual(await page.evaluate(() => Sound.volume('sfx')), .4, 'the SFX slider sets the volume');
    await shot('settings-landscape');
    assert.strictEqual(await page.getAttribute('[data-set="stick"][data-v="136"]', 'aria-checked'), 'true');
    for (const b of await page.locator('[data-set]').all()) assert((await b.boundingBox()).height >= 32, 'choices are tall enough to tap');
    /* Every setting can be reached: scrolled to the foot, the last row is wholly inside the panel. */
    for (const [w, h] of [[844, 384], [667, 320], [1280, 720], [1920, 1080]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(500);
      const at = await page.evaluate(() => { const s = document.querySelector('#sheet'), b = s.querySelector('.body'); b.scrollTop = b.scrollHeight; const r = x => x.getBoundingClientRect(); return { sheet: r(s), body: r(b), last: r(b.querySelector('.prefs').lastElementChild), head: r(s.querySelector('header')), shut: r(s.querySelector('#shut')), wide: innerWidth, high: innerHeight, over: b.scrollHeight - b.clientHeight }; });
      assert(at.sheet.top >= 0 && at.sheet.bottom <= at.high && Math.abs(at.wide - at.sheet.right - 8) < 1 && at.sheet.width <= 300, `Settings sits at the right, inside ${w}x${h}`);
      assert(at.last.bottom <= at.body.bottom + 1 && at.shut.top >= 0 && at.head.top >= at.sheet.top - 1, `the last setting and the close button are in reach at ${w}x${h}`);
      if (h >= 720) assert(at.over <= 0 && at.sheet.height < h * .8, `no scrolling or empty stretch at ${w}x${h}: ${at.over}, ${at.sheet.height}`); }
    await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(500);
    await shut(); await page.waitForTimeout(1500);

    const s = await dragStick();
    assert.strictEqual(Math.round(s.b.width), 136, 'large joystick');
    assert(Math.abs(s.b.x + 68 - 100) < 1 && Math.abs(s.b.y + 68 - 290) < 1, 'centred under the thumb');
    assert(Math.abs(s.len - 1) < .01, 'full drag moves at full speed');
    assert(Math.abs(s.travel - 58) < 2, 'travel scales with size, got ' + s.travel);
    assert(await camHeight() > normalSpan * 1.12, 'far camera sees more ground');
    assert(/^\d+ fps/.test(await page.textContent('#fps')), 'frame rate text');
    await shot('match-landscape');
    /* No button or readout may sit on another, on short and wide phones alike. */
    const apart = (a, b) => a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y;
    for (const [w, h] of [[667, 375], [740, 360], [844, 390], [932, 430]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(700); await page.evaluate(() => { LB.G.me.gold = 3000; }); await page.waitForTimeout(400);
      const ids = ['#map', '#sndBtn', '#menuBtn', '#cmdBtn', '#score', '#shopBtn', '#cartBtn', '#listBtn', '#quick', '#fps', '#stick', ...['Blink', 'Mend', 'Recall to base', 'Attack', 'Attack minions', 'Attack turret', 'Attack champions only'].map(n => `.pb[aria-label="${n}"]`)], got = []; for (const c of ids) { const b = await page.locator(c).count() ? await box(c) : null; if (b) got.push([c, b]); }
      for (let i = 0; i < got.length; i++) for (let j = i + 1; j < got.length; j++) { const [a, p] = got[i], [c, q] = got[j]; assert(apart(p, q), `${a} overlaps ${c} at ${w}x${h}`); } }
    const mid = await box('.pb[aria-label="Recall to base"]'), spellB = await box('.pb[aria-label="Blink"]');
    assert(Math.abs((mid.x + spellB.x + spellB.width) / 2 - 932 / 2) < 2 && spellB.y + spellB.height > 430 - 24, 'recall, Mend and spell sit at the bottom middle');
    const mend = await box('.pb[aria-label="Mend"]'); assert(Math.abs(mend.x + mend.width / 2 - 932 / 2) < 2, 'Mend is in the middle');
    await page.evaluate(() => { LB.G.me.hp = LB.G.me.mhp / 2; }); await page.click('.pb[aria-label="Mend"]'); await page.waitForTimeout(600);
    assert(await page.evaluate(() => LB.G.me.cdH > 0), 'tapping Mend casts it');
    await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(500);
    await openSettings(); await shut();

    /* Settings for camera pan speed, HUD size and button size. */
    const setOpt = (k, v) => page.locator(`#sheet [data-opt="${k}"]`).fill(String(v));
    const sizes = async () => ({ atk: (await box('.pb[aria-label="Attack"]')).width, mend: (await box('.pb[aria-label="Mend"]')).width, map: (await box('#map')).width, shop: (await box('#shopBtn')).height });
    const panned = async () => {
      await page.evaluate(() => { const m = LB.G.me; m.x = m.px = 70; m.y = m.py = 70; }); await page.waitForTimeout(1500);
      const a = await page.evaluate(() => ({ ...LB.View.focus })); await page.mouse.move(520, 180); await page.mouse.down(); await page.mouse.move(580, 180, { steps: 4 }); await page.waitForTimeout(2000);
      const b = await page.evaluate(() => ({ ...LB.View.focus })); await page.mouse.up(); await page.waitForTimeout(500); return Math.hypot(b.x - a.x, b.y - a.y);
    };
    const usual = await sizes(), slow = await panned();
    await openSettings(); await setOpt('pan', 200); await setOpt('hudSize', 120); await setOpt('btnSize', 130); await shot('settings-sizes'); await shut(); await page.waitForTimeout(600);
    const large = await sizes(), fast = await panned();
    for (const [k, by] of [['atk', 1.3], ['mend', 1.3], ['map', 1.2], ['shop', 1.2]]) assert(Math.abs(large[k] / usual[k] - by) < .03, `${k} should be ${by} times, was ${(large[k] / usual[k]).toFixed(2)}`);
    assert(slow > 1 && Math.abs(fast / slow - 2) < .3, `pan speed: ${slow.toFixed(1)} then ${fast.toFixed(1)}`);
    for (const [w, h] of [[667, 375], [844, 390]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(700); await page.evaluate(() => { LB.G.me.gold = 3000; }); await page.waitForTimeout(400);
      const ids = ['#map', '#sndBtn', '#menuBtn', '#cmdBtn', '#score', '#shopBtn', '#cartBtn', '#listBtn', '#quick', '#stick', ...['Blink', 'Mend', 'Recall to base', 'Attack', 'Attack minions', 'Attack turret', 'Attack champions only'].map(n => `.pb[aria-label="${n}"]`)], got = []; for (const c of ids) { const b = await page.locator(c).count() ? await box(c) : null; if (b) got.push([c, b]); }
      for (let i = 0; i < got.length; i++) for (let j = i + 1; j < got.length; j++) { const [a, p] = got[i], [c, q] = got[j]; assert(apart(p, q), `${a} overlaps ${c} at ${w}x${h} with large sizes`); }
      await shot(`sizes-large-${w}`); }
    await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(500);
    await openSettings(); await setOpt('pan', 100); await setOpt('hudSize', 80); await setOpt('btnSize', 80); await shut(); await page.waitForTimeout(600);
    assert(Math.abs((await sizes()).atk / usual.atk - .8) < .03, 'buttons shrink too'); await shot('sizes-small');
    await openSettings(); await setOpt('hudSize', 100); await setOpt('btnSize', 100); await shut();

    /* A core falls: VICTORY shows, then the results, and the finale clears itself away. */
    await page.evaluate(() => { const G = LB.G, c = G.units.find(u => u.kind === 'core' && u.team !== G.me.team); G.invuln = () => false; G.dmg(G.me, c, 1e7, 'true', {}); });
    await page.waitForSelector('#finale.win', { timeout: 90000 }); assert.strictEqual(await page.getAttribute('#finale h2', 'aria-label'), 'VICTORY'); await shot('victory');
    await page.waitForSelector('#sheet.end', { timeout: 90000 }); await page.waitForSelector('#finale', { state: 'detached', timeout: 90000 });

    await page.reload(); await start();
    assert.strictEqual(Math.round((await box('#stick')).width), 136, 'joystick kept after reload');
    assert.strictEqual(await page.evaluate(() => LB.View.zoom), 1.18, 'camera kept after reload');
    assert(await page.locator('#fps').isVisible(), 'frame rate kept after reload');

    await page.evaluate(() => { localStorage.setItem('lb.stick', '9999'); localStorage.setItem('lb.zoom', '"huge"'); localStorage.setItem('lb.fps', '"yes"'); });
    await page.reload(); await start();
    assert.strictEqual(Math.round((await box('#stick')).width), 112, 'junk joystick value');
    assert.strictEqual(await page.evaluate(() => LB.View.zoom), 1, 'junk camera value');
    assert(await page.locator('#fps').isHidden(), 'junk frame rate value');

    /* Landscape only: a phone held upright still gets a landscape game, drawn sideways, and touches follow it. */
    await page.close(); // two 3D matches at once starve each other in the software renderer
    const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    phone.on('pageerror', e => errors.push(e.message));
    await phone.route('**/cdnjs.cloudflare.com/**', r => process.env.THREE_JS ? r.fulfill({ path: process.env.THREE_JS, contentType: 'text/javascript' }) : r.continue());
    await phone.route('**/fonts.g*/**', r => r.abort());
    await phone.route('**/config.js', r => r.fulfill({ contentType: 'text/javascript', body: "globalThis.ONLINE={url:'',key:''};" }));   // no outside services in this test
    await phone.goto(url); await phone.waitForSelector('iframe');
    assert.strictEqual(await phone.locator('#app').count(), 0, 'the game loads once, inside the frame');
    const game = phone.frames().find(f => f !== phone.mainFrame());
    await enter(game);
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
    /* With a thumb on the joystick, a second finger can still press a button, and presses it once. */
    await game.evaluate(() => { LB.G.me.gold = 9000; }); await game.waitForSelector('#quick:not([hidden])'); await phone.waitForTimeout(400);
    const quick = await game.locator('#quick').boundingBox(), thumb = { x: 100, y: 220, id: 0 }, other = { x: quick.x + quick.width / 2, y: quick.y + quick.height / 2, id: 1 };
    const fingers = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints }), items = () => game.evaluate(() => LB.G.me.items.length), had = await items();
    await fingers('touchStart', [{ x: 100, y: 120, id: 0 }]); await fingers('touchMove', [thumb]); await fingers('touchStart', [thumb, other]); await phone.waitForTimeout(90); await fingers('touchEnd', [other]); await phone.waitForTimeout(500);
    assert.strictEqual(await items(), had + 1, 'the suggested item can be bought while moving');
    assert(await game.evaluate(() => Math.hypot(LB.G.input.mx, LB.G.input.my) > .9), 'the hero keeps walking while the other finger taps');
    await fingers('touchEnd', []);
    /* Dragging empty screen looks around, and letting go comes back. The phone is upright here: game (x, y) is phone (390 - y, x). */
    const view = () => game.evaluate(() => LB.View.focus), far = async () => { const [v, h] = [await view(), await game.evaluate(() => ({ x: LB.G.me.x, y: LB.G.me.y }))]; return Math.hypot(v.x - h.x, v.y - h.y); };
    await phone.waitForTimeout(900);
    await fingers('touchStart', [{ x: 240, y: 500, id: 0 }]); for (let i = 1; i <= 6; i++) { await fingers('touchMove', [{ x: 240 + i * 10, y: 500 + i * 25, id: 0 }]); await phone.waitForTimeout(90); } await phone.waitForTimeout(900);
    assert(await far() > 4, 'dragging empty screen moves the view, got ' + await far());
    await fingers('touchEnd', []); await phone.waitForTimeout(1500);
    assert(await far() < 3, 'the view returns to the hero, got ' + await far());
    await game.evaluate(() => { LB.G.me.gold = 3000; LB.openShop(); }); await phone.waitForTimeout(600);
    const scrolled = () => game.evaluate(() => document.querySelector('#sheet .body').scrollTop);
    await touch('touchStart', 120, 700); for (let i = 1; i <= 8; i++) { await touch('touchMove', 120 + i * 15, 700); await phone.waitForTimeout(80); } await touch('touchEnd'); await phone.waitForTimeout(800);
    assert(await scrolled() > 40, 'the shop scrolls with a swipe along the game, got ' + await scrolled());
    /* So does Settings, swiped by its names and choices (a swipe on a slider moves the slider). */
    await game.evaluate(() => { document.querySelector('#shut').click(); document.querySelector('#menuBtn').click(); [...document.querySelectorAll('.opt')].find(b => /Settings/.test(b.textContent)).click(); }); await phone.waitForTimeout(700);
    await game.evaluate(() => Promise.all(document.querySelector('#sheet').getAnimations().map(a => a.finished.catch(() => 0)))); // measured while still opening, the swipe would miss the panel
    const name = await game.evaluate(() => { const r = document.querySelector('#sheet [role=radiogroup] b').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }), px = 390 - name[1], py = name[0];
    await touch('touchStart', px, py); for (let i = 1; i <= 8; i++) { await touch('touchMove', px + i * 15, py); await phone.waitForTimeout(80); } await touch('touchEnd'); await phone.waitForTimeout(800);
    assert(await scrolled() > 40, 'Settings scrolls with a swipe along the game, got ' + await scrolled());
    await phone.setViewportSize({ width: 844, height: 390 }); await phone.waitForTimeout(600);
    assert.deepStrictEqual(await game.evaluate(() => [innerWidth, innerHeight]), [844, 390], 'turning the phone keeps the same screen');
    assert.strictEqual(await phone.locator('iframe').evaluate(f => getComputedStyle(f).transform), 'none', 'no turn needed once the phone is sideways');

    const tablet = await browser.newPage({ viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true });
    await tablet.route('**/cdnjs.cloudflare.com/**', r => process.env.THREE_JS ? r.fulfill({ path: process.env.THREE_JS, contentType: 'text/javascript' }) : r.continue());
    await tablet.route('**/fonts.g*/**', r => r.abort());
    await tablet.route('**/config.js', r => r.fulfill({ contentType: 'text/javascript', body: "globalThis.ONLINE={url:'',key:''};" }));   // no outside services in this test
    await tablet.goto(url); await tablet.waitForTimeout(1000);
    assert.strictEqual(await tablet.locator('#app').count(), 1, 'a tablet is not turned');
    assert(!tablet.url().includes('wide.html'), 'a tablet stays on the game page');

    assert.deepStrictEqual(errors, []);
    console.log('ui test passed');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e.message); process.exit(1); });
