/* Typing on a phone held sideways while its screen stays upright: the game draws its own keyboard.
   node test/typingtest.js [shotDir]   (needs Playwright; offline, set THREE_JS like uitest.js) */
'use strict';
const assert = require('assert'), http = require('http'), fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const root = path.join(__dirname, '..'), shots = process.argv[2];
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png' };
const server = http.createServer((q, r) => { const f = path.join(root, q.url.split('?')[0].replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(f)] || 'text/plain' }); r.end(e ? '' : d); }); });

server.listen(0, async () => {
  const browser = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), errors = [];
  const url = `http://localhost:${server.address().port}/`;
  const open = async options => {
    const page = await browser.newPage(options); page.on('pageerror', e => errors.push(e.message));
    await page.route('**/cdnjs.cloudflare.com/**', r => process.env.THREE_JS ? r.fulfill({ path: process.env.THREE_JS, contentType: 'text/javascript' }) : r.continue());
    await page.route('**/fonts.g*/**', r => r.abort());
    await page.route('**/config.js', r => r.fulfill({ contentType: 'text/javascript', body: "globalThis.ONLINE={url:'',key:''};" }));
    await page.goto(url);
    return page;
  };
  const enter = async g => { await g.waitForSelector('#load.ready', { timeout: 120000 }); await g.evaluate(() => LB.enter()); };
  try {
    const phone = await open({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });
    await phone.waitForSelector('iframe'); const g = await (await phone.waitForSelector('iframe')).contentFrame(); await enter(g); await phone.waitForTimeout(800);
    const tap = async sel => { await g.locator(sel).first().tap(); await phone.waitForTimeout(120); };
    const key = k => tap(`#keys [data-k="${k}"]`), type = async t => { for (const c of t) await key(c.toLowerCase()); };
    const shown = () => g.locator('#keys').isVisible(), value = id => g.inputValue('#' + id);
    const clear = async id => { for (let n = (await value(id)).length; n > 0; n--) await key('del'); };
    /* The field being typed in stays on screen, above the keyboard. */
    const clearOfKeys = id => g.evaluate(i => { const f = document.getElementById(i).getBoundingClientRect(), k = document.getElementById('keys').getBoundingClientRect(); return f.top >= 0 && f.bottom <= k.top && k.bottom <= innerHeight + 1 && k.left >= 0 && k.right <= innerWidth + 1; }, id);

    await tap('#pBtn'); await phone.waitForTimeout(400);
    assert.strictEqual(await g.getAttribute('#nameIn', 'readonly'), '', 'the phone keyboard is kept away from the first tap');
    await tap('#nameIn');
    assert(await shown(), 'the game keyboard opens');
    await phone.waitForTimeout(300); assert(await clearOfKeys('nameIn'), 'the name field is above the keyboard');
    await clear('nameIn'); await type('Jed'); await key('page'); await type('7'); await key(' '); await key('page'); await type('ph');
    assert.strictEqual(await value('nameIn'), 'Jed7 ph', 'capital first, numbers and space');
    await type('abcdefghij'); assert.strictEqual((await value('nameIn')).length, 14, 'the length limit holds');
    for (let i = 0; i < 7; i++) await key('del');
    if (shots) await phone.screenshot({ path: path.join(shots, 'typing-name.png') });
    await key('done'); assert(!await shown(), 'Done closes it');
    await tap('[data-act="name"]'); assert.strictEqual(await g.textContent('#pName'), 'Jed7 ph', 'the typed name is saved');
    await tap('#nameIn'); assert(await shown()); await tap('#sheet header button'); assert(!await shown(), 'closing the panel closes the keyboard');

    await tap('[data-go="chat"]'); await phone.waitForTimeout(400); await tap('#chatIn'); await phone.waitForTimeout(300);
    assert(await clearOfKeys('chatIn'), 'the message field is above the keyboard');
    await type('Hi'); await key('done'); await phone.waitForTimeout(300);
    assert((await g.textContent('#sheet .body')).includes('Hi'), 'Send posts the message');
    assert(await shown() && await value('chatIn') === '', 'ready for the next message');
    await type('Yo'); await tap('[data-act="send"]'); await phone.waitForTimeout(300);
    assert.strictEqual(await g.evaluate(() => Meta.state.chat.filter(m => !m.bot).at(-1).text), 'Yo', 'the Send button in the panel still works');
    if (shots) await phone.screenshot({ path: path.join(shots, 'typing-chat.png') });
    await tap('#sheet header button'); assert(!await shown());

    /* Turned by the phone itself (rotation lock off): its own keyboard fits, so the game's stays away. */
    await tap('[data-go="guild"]'); await phone.waitForTimeout(400); await tap('#guildIn'); assert(await shown());
    await phone.setViewportSize({ width: 812, height: 375 }); await phone.waitForTimeout(600);
    assert(!await shown(), 'turning the phone closes the game keyboard');
    await tap('#guildIn'); assert(!await shown());
    assert.strictEqual(await g.getAttribute('#guildIn', 'readonly'), null, 'the phone keyboard can be used');
    await phone.close();

    const desk = await open({ viewport: { width: 932, height: 430 } }); await enter(desk); await desk.waitForTimeout(500);
    await desk.click('#pBtn'); await desk.click('#nameIn');
    assert.strictEqual(await desk.getAttribute('#nameIn', 'readonly'), null);
    assert(!await desk.locator('#keys').isVisible(), 'computers keep their own keyboard');

    assert.deepStrictEqual(errors, []);
    console.log('typing test passed');
  } catch (e) { console.error(e.message || e, errors); process.exitCode = 1; }
  await browser.close(); server.close();
});
