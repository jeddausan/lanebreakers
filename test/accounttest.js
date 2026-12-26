/* Accounts without a network: names, and which save wins between two devices. */
'use strict';
const assert = require('assert');
require('../data.js'); require('../meta.js'); require('../account.js');

/* A stand-in for the database, behaving like the rules in supabase/migrations. */
function server() {
  const profiles = [], saves = []; let tick = 0, down = false;
  const stamp = () => `t${++tick}`;
  const run = (table, op, values, filters, one) => {
    if (down) return { error: { message: 'offline' } };
    const rows = table === 'lb_saves' ? saves : profiles, hit = () => rows.filter(r => filters.every(([k, v]) => r[k] === v));
    const taken = (n, id) => profiles.some(p => p.id !== id && p.name.toLowerCase() === n.toLowerCase());
    let out;
    if (op === 'select') out = hit();
    else if (op === 'insert') { if (taken(values.name, values.id)) return { error: { code: '23505' } }; rows.push({ ...values }); out = []; }
    else if (op === 'update') { out = hit(); if (values.name && out.some(r => taken(values.name, r.id))) return { error: { code: '23505' } }; for (const r of out) Object.assign(r, JSON.parse(JSON.stringify(values)), table === 'lb_saves' ? { updated_at: stamp() } : {}); }
    else { let r = rows.find(r => r.user_id === values.user_id); if (!r) rows.push(r = {}); Object.assign(r, JSON.parse(JSON.stringify(values)), { updated_at: stamp() }); out = [r]; }
    return { data: one ? out[0] ? JSON.parse(JSON.stringify(out[0])) : null : JSON.parse(JSON.stringify(out)) };
  };
  const client = id => {
    const session = id ? { user: { id } } : null;
    return {
      auth: { getSession: async () => ({ data: { session } }), onAuthStateChange() { }, signOut: async () => ({}), signInWithOAuth: async o => ({ data: { url: 'https://example.test/auth?to=' + o.options.redirectTo } }) },
      from(table) {
        const q = { op: 'select', values: null, filters: [], one: false };
        const api = { select() { return api; }, eq(k, v) { q.filters.push([k, v]); return api; }, maybeSingle() { q.one = true; return api; }, single() { q.one = true; return api; } };
        for (const op of ['insert', 'update', 'upsert']) api[op] = v => { q.op = op; q.values = v; return api; };
        api.then = (yes, no) => Promise.resolve(run(table, q.op, q.values, q.filters, q.one)).then(yes, no);
        return api;
      }
    };
  };
  return { client, saves, profiles, set down(v) { down = v; } };
}

/* A device keeps its own storage between visits. */
function device() {
  const disk = {};
  const store = { get: (k, d) => k in disk && disk[k] !== 'null' ? JSON.parse(disk[k]) : d, set: (k, v) => { disk[k] = JSON.stringify(v === undefined ? null : v); } };
  const metaStore = { get: store.get, set: (k, v) => { store.set(k, v); if (k === 'meta') Account.changed(); } };
  return {
    store,
    async open(srv, user) { Meta.init(metaStore); await Account.attach({ client: srv.client(user), store, metaStore, meta: Meta }); },
    meta: () => store.get('meta')
  };
}
const earn = n => { Meta.state.coins += n; Meta.rename(Meta.state.name); };

(async () => {
  const srv = server(), phone = device(), laptop = device();

  /* A guest earns coins, then signs in for the first time: the progress goes up with them. */
  Meta.init({ get: phone.store.get, set: phone.store.set }); earn(500);
  await phone.open(srv, 'ann');
  assert.strictEqual(Account.info.state, 'naming', 'a new player is asked for a name');
  assert.strictEqual(srv.saves[0].data.coins, 1700, 'guest progress is uploaded');
  assert(!('chat' in srv.saves[0].data), 'bot chat stays on the device');
  assert.strictEqual(await Account.claim('ab'), 'Use 3 to 14 letters, numbers, spaces or _');
  assert.strictEqual(await Account.claim('<b>Ann</b>'), 'Use 3 to 14 letters, numbers, spaces or _');
  assert.strictEqual(await Account.claim('  Ann   PH '), '');
  assert.strictEqual(Account.info.name, 'Ann PH'); assert.strictEqual(Meta.state.name, 'Ann PH');
  earn(100); await Account.flush();
  assert.strictEqual(srv.saves[0].data.coins, 1800);

  /* The same account on a second device gets the cloud save, not that device's guest progress. */
  Meta.init({ get: laptop.store.get, set: laptop.store.set }); earn(9000);
  await laptop.open(srv, 'ann');
  assert.strictEqual(Account.info.state, 'in'); assert.strictEqual(Meta.state.coins, 1800); assert.strictEqual(Meta.state.name, 'Ann PH');
  earn(200); await Account.flush();

  /* Back on the phone, which is now behind. */
  await phone.open(srv, 'ann');
  assert.strictEqual(Meta.state.coins, 2000, 'the newer cloud save wins');

  /* Played offline: the unsent progress goes up next time. */
  srv.down = true; earn(50); await Account.flush();
  assert.strictEqual(Account.info.error, 'Not saved online yet.'); assert.strictEqual(phone.meta().coins, 2050, 'still saved on the device');
  srv.down = false; await phone.open(srv, 'ann');
  assert.strictEqual(srv.saves[0].data.coins, 2050, 'unsent progress is sent');

  /* Two devices open at once: the one that is behind cannot overwrite the other. */
  await laptop.open(srv, 'ann'); earn(10); await Account.flush(); assert.strictEqual(srv.saves[0].data.coins, 2060);
  Meta.init({ get: phone.store.get, set: phone.store.set }); await Account.attach({ client: srv.client('ann'), store: phone.store, metaStore: { get: phone.store.get, set: phone.store.set }, meta: Meta });
  assert.strictEqual(Meta.state.coins, 2060);
  srv.saves[0].data.coins = 2500; srv.saves[0].updated_at = 'elsewhere'; earn(1); await Account.flush();
  assert.strictEqual(srv.saves[0].data.coins, 2500, 'a stale device takes the newer save'); assert.strictEqual(Meta.state.coins, 2500);

  /* Someone else signs in on the same phone: they start fresh, and Ann keeps hers. */
  await Account.signOut(); assert.strictEqual(Account.info.state, 'out');
  await phone.open(srv, 'ben');
  assert.strictEqual(Meta.state.coins, 1200, 'a new account does not inherit another player\'s progress');
  assert.strictEqual(await Account.claim('ann ph'), 'That name is taken');
  assert.strictEqual(await Account.claim('Ben'), '');
  assert.strictEqual(srv.saves.find(s => s.user_id === 'ann').data.coins, 2500);

  /* The account cannot be reached: the game carries on. */
  srv.down = true; await laptop.open(srv, 'ann');
  assert.strictEqual(Account.info.state, 'retry'); assert(Meta.state.coins > 0);
  srv.down = false; await Account.retry(); assert.strictEqual(Account.info.state, 'in'); assert.strictEqual(Meta.state.coins, 2500);

  /* The button stays hidden until the project is filled in and Google is on. */
  const settings = google => async () => ({ json: async () => ({ external: { google } }) }), C = { url: 'https://example.test', key: 'k' };
  assert.strictEqual(await Account.offered({ url: '', key: '' }, settings(true)), false);
  assert.strictEqual(await Account.offered(C, settings(false)), false);
  assert.strictEqual(await Account.offered(C, settings(true)), true);
  assert.strictEqual(await Account.offered(C, async () => { throw new Error('offline'); }), true);

  let went = ''; await Account.signIn('https://example.test/game/', u => { went = u; });
  assert(went.endsWith('to=https://example.test/game/'));
  console.log('account tests passed');
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
