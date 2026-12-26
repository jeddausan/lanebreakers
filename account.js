/* Lanebreakers - the player's account: Google sign-in, a name nobody else has, and keeping the saved
   progress in step between devices. No drawing here; lobby.js shows it. Off until config.js names a project.
   The progress on this device always stays usable: a failed request only means "not saved online yet". */
'use strict';
const Account = (() => {
  const NAME = /^[A-Za-z0-9_]+( [A-Za-z0-9_]+)*$/;
  let db = null, store = null, meta = null, metaStore = null, tell = () => { }, user = null, name = '', state = 'off', error = '', applying = false, timer = 0, queue = Promise.resolve(), wait = 3000;

  const set = (s, e = '') => { state = s; error = e; tell(); };
  const ok = r => { if (r.error) throw r.error; return r.data; };
  /* Practice chat is bot talk and changes every few seconds: it stays on the device. */
  const snapshot = () => { const { chat, ...rest } = meta.state; return rest; };
  const mark = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0) + ':' + t.length; };
  /* Keys sorted, because the database hands JSON back in its own order. */
  const text = v => Array.isArray(v) ? '[' + v.map(text).join() + ']' : v && typeof v === 'object' ? '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + text(v[k])).join() + '}' : JSON.stringify(v) || 'null';

  /* Make this device's progress `data` (nothing means start fresh). */
  function apply(data) { applying = true; try { metaStore.set('meta', data); meta.init(metaStore); if (name) meta.rename(name); } finally { applying = false; } }
  const synced = (at, data) => store.set('sync', { user: user.id, at, sent: mark(text(data)) });
  const cloud = () => db.from('lb_saves').select('data,updated_at').eq('user_id', user.id).maybeSingle().then(ok);
  async function take(row) { apply(row.data); synced(row.updated_at, snapshot()); }

  /* Send this device's progress up. If another device saved in the meantime, take theirs instead. */
  async function push() {
    const data = JSON.parse(JSON.stringify(snapshot())), was = store.get('sync', null), mine = was && was.user === user.id;
    if (mine && was.sent === mark(text(data))) return;
    if (mine && was.at) {
      const rows = ok(await db.from('lb_saves').update({ data }).eq('user_id', user.id).eq('updated_at', was.at).select('updated_at'));
      if (rows.length) return synced(rows[0].updated_at, data);
      const row = await cloud(); if (row) { await take(row); tell(); return; }
    }
    synced(ok(await db.from('lb_saves').upsert({ user_id: user.id, data }, { onConflict: 'user_id' }).select('updated_at').single()).updated_at, data);
  }

  /* One request at a time, in order. */
  const inTurn = job => (queue = queue.then(job, job));

  async function sync() {
    const row = await cloud(), was = store.get('sync', null);
    if (row && !(was && was.user === user.id && was.at === row.updated_at)) return take(row);
    /* A new account never inherits another account's progress. */
    if (!row && was && was.user && was.user !== user.id) { store.set('sync', null); apply(null); }
    if (!row) store.set('sync', null);
    return push();
  }

  function enter(session) {
    return inTurn(async () => {
      if (!session) { user = null; name = ''; if (state !== 'out') set('out', error); return; }
      if (user && user.id === session.user.id && state !== 'retry') return;   // only the token was renewed
      user = session.user; name = ''; set('loading');
      try {
        const profile = ok(await db.from('lb_profiles').select('name').eq('id', user.id).maybeSingle());
        name = profile ? profile.name : '';
        await sync();
        if (name) meta.rename(name);
        set(name ? 'in' : 'naming');
      } catch { set('retry', 'Could not reach your account. Your progress is safe on this device.'); }
    });
  }

  function flush() {
    clearTimeout(timer); if (!user || state === 'retry' || state === 'loading') return queue;
    return inTurn(async () => { if (!user) return; try { await push(); if (error) set(state); wait = 3000; } catch { if (!error) set(state, 'Not saved online yet.'); wait = Math.min(60000, wait * 2); timer = setTimeout(flush, wait); } });
  }
  /* Called whenever the game saves. */
  function changed() { if (!user || applying) return; clearTimeout(timer); timer = setTimeout(flush, wait); }

  function retry() { if (state === 'retry' && db) return db.auth.getSession().then(r => enter(r.data.session)); return flush(); }

  async function claim(wanted) {
    const n = String(wanted).replace(/\s+/g, ' ').trim();
    if (n.length < 3 || n.length > 14 || !NAME.test(n)) return 'Use 3 to 14 letters, numbers, spaces or _';
    if (!user) return 'Sign in first';
    if (n === name) return '';
    const table = db.from('lb_profiles');
    const r = await (name ? table.update({ name: n }).eq('id', user.id) : table.insert({ id: user.id, name: n })).then(x => x, e => ({ error: e }));
    if (r.error) return r.error.code === '23505' ? 'That name is taken' : r.error.code === '23514' ? 'That name is not allowed' : 'Could not save the name. Try again.';
    name = n; meta.rename(n); set('in'); flush(); return '';
  }

  async function signIn(back, go) {
    const r = await db.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: back, skipBrowserRedirect: true } });
    if (r.error || !r.data.url) return set('out', 'Sign-in could not start. Try again.');
    go(r.data.url);
  }
  async function signOut() { await flush(); clearTimeout(timer); await db.auth.signOut({ scope: 'local' }); user = null; name = ''; set('out'); }

  function attach(o) {
    db = o.client; store = o.store; meta = o.meta; metaStore = o.metaStore; tell = o.onChange || (() => { }); state = 'loading'; user = null; name = ''; error = o.error || ''; wait = 3000;
    /* The library must not be called from inside its own callback, hence the timeout. */
    db.auth.onAuthStateChange((_, session) => setTimeout(() => enter(session), 0));
    return db.auth.getSession().then(r => enter(r.data.session));
  }

  /* Until Google is switched on in the project, the button would strand the player on an error page. */
  async function offered(C, get) {
    if (!C.url || !C.key) return false;
    try { const s = await (await get(C.url + '/auth/v1/settings', { headers: { apikey: C.key } })).json(); return !(s.external && s.external.google === false); }
    catch { return true; }   // offline: a player who is signed in still has an account to show
  }

  /* In the browser: fetch the library only when there are accounts to offer. */
  async function start(o) {
    const C = globalThis.ONLINE || {}; if (!await offered(C, (u, i) => fetch(u, i))) return;
    const why = new URLSearchParams(location.search).get('error_description');
    const run = () => attach({ ...o, error: why ? 'Google sign-in did not finish.' : '', client: globalThis.supabase.createClient(C.url, C.key, { auth: { flowType: 'pkce' } }) });
    const tag = document.createElement('script'); tag.src = 'vendor/supabase.js'; tag.onload = run; document.head.append(tag);
    addEventListener('online', retry); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  }

  return { start, offered, attach, claim, signIn, signOut, changed, flush, retry, get info() { return { state, name, error }; } };
})();
globalThis.Account = Account;
