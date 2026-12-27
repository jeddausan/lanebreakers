// Renders a champion's current model from the standard angles and sets them beside the concept references.
// Usage: node tools/champion-renders.js <id>. Needs Playwright; set THREE_JS to a local three r128 when offline.
const http = require('http'), fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright'); }
const root = path.join(__dirname, '..'), id = process.argv[2], dir = path.join(root, 'assets', 'champions', id || '');
if (!id || !fs.existsSync(path.join(dir, 'champion.json'))) { console.error('usage: node tools/champion-renders.js <champion id>'); process.exit(2); }
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : d); }); });
(async () => {
  await new Promise(ok => server.listen(0, ok)); const url = `http://localhost:${server.address().port}`;
  const browser = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.route('**/cdnjs.cloudflare.com/**', r => process.env.THREE_JS ? r.fulfill({ path: process.env.THREE_JS, contentType: 'text/javascript' }) : r.continue());
    await page.goto(`${url}/dev/champions.html?id=${id}`); await page.evaluate(() => DEV.ready); await page.waitForTimeout(2500); /* painted faces load */
    const out = path.join(dir, 'renders'), rec = JSON.parse(fs.readFileSync(path.join(dir, 'champion.json'))), shots = {};
    fs.mkdirSync(out, { recursive: true });
    for (const v of await page.evaluate(() => DEV.views)) { shots[v] = await page.evaluate(n => DEV.shot(n), v); fs.writeFileSync(path.join(out, v + '.png'), Buffer.from(shots[v].split(',')[1], 'base64')); }
    const fig = (src, label) => `<figure><img src="${src}"><figcaption>${label}</figcaption></figure>`, ref = `${url}/assets/champions/${id}/`;
    await page.setViewportSize({ width: 1400, height: 900 });
    await page.setContent(`<style>body{margin:0;padding:16px;background:#f4eee0;font:14px system-ui}h2{margin:8px 0}div{display:flex;flex-wrap:wrap;gap:8px}figure{margin:0;text-align:center}img{height:320px;display:block}</style>
      <h2>${rec.name}: concept</h2><div>${fig(ref + rec.concept, 'sheet')}${Object.entries(rec.references).filter(([, v]) => v).map(([k, v]) => fig(ref + v, k)).join('')}</div>
      <h2>${rec.name}: current model (${rec.currentModel.kind})</h2><div>${Object.entries(shots).map(([k, v]) => fig(v, k)).join('')}</div>`);
    await page.waitForLoadState('load'); await page.screenshot({ path: path.join(out, 'compare.jpg'), fullPage: true, type: 'jpeg', quality: 85 });
    rec.renders = [...new Set([...rec.renders, 'renders/compare.jpg'])]; rec.updated = new Date().toISOString().slice(0, 10); fs.writeFileSync(path.join(dir, 'champion.json'), JSON.stringify(rec, null, 2) + '\n');
    if (errors.length) throw new Error(errors.join('\n'));
    console.log(`wrote ${path.relative(root, out)}`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e.message); process.exit(1); });
