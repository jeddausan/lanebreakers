/* Lanebreakers - everything that lasts between matches: profile, coins and gems, quests, battle pass,
   events, mail, skins, loadouts, guild and companions. No DOM here, so it also runs in Node for tests.
   There is no server: it is all kept on this device, friends and guild mates are computer players,
   and coins and gems are only ever earned by playing. */
'use strict';
const Meta = (() => {
  /* ---------- Fixed data ---------- */
  const SKINS = {
    frost: { n: 'Frostguard', tint: 0x9fd8ff, coins: 1200, gems: 80 },
    ember: { n: 'Emberforged', tint: 0xff7a3c, coins: 900, gems: 60 },
    night: { n: 'Nightfall', tint: 0x9a6bff, coins: 900, gems: 60 },
    verdant: { n: 'Verdant', tint: 0x6fdc7a, coins: 900, gems: 60 }
  };
  const BOTS = [['khimz', 'Khimz', 'liora'], ['joel', 'JoelPH', 'drexa'], ['selyn', 'Selyn', 'sable'], ['marlo', 'Marlo', 'gorrun'], ['tessa', 'Tessa', 'wrenna'], ['orin', 'Orin', 'tavrik'],
    ['pia', 'Pia', 'nivara'], ['dax', 'Dax', 'rafe'], ['juno', 'Juno', 'kiri'], ['bram', 'Bram', 'ignara'], ['wren', 'Sefa', 'tallow'], ['ivo', 'Ivo', 'gorrun']].map(([id, n, hero]) => ({ id, n, hero }));
  const MAX_FRIENDS = 12;
  const QUESTS = [
    { id: 'play2', n: 'Play 2 matches', goal: 2, coins: 150, pass: 60, add: () => 1 },
    { id: 'win1', n: 'Win a match', goal: 1, coins: 200, pass: 80, add: r => r.win ? 1 : 0 },
    { id: 'take8', n: 'Take part in 8 takedowns', goal: 8, coins: 150, pass: 60, add: r => r.k + r.a },
    { id: 'duel', n: 'Play a 1v1', goal: 1, coins: 100, pass: 50, add: r => r.mode === 1 ? 1 : 0 },
    { id: 'trio', n: 'Play a 3v3', goal: 1, coins: 100, pass: 50, add: r => r.mode === 3 ? 1 : 0 },
    { id: 'cs40', n: 'Get 40 last hits', goal: 40, coins: 150, pass: 60, add: r => r.cs },
    { id: 'gold', n: 'Earn 6,000 match gold', goal: 6000, coins: 150, pass: 60, add: r => r.gold }
  ];
  const LOGIN = [{ coins: 100 }, { coins: 150 }, { gems: 10 }, { coins: 200 }, { coins: 250 }, { gems: 20 }, { coins: 500, gems: 30 }];
  const TIER_XP = 200, TIERS = Array.from({ length: 20 }, (_, i) => i === 9 ? { skin: 'verdant:liora' } : i === 19 ? { skin: 'frost:tavrik' } : i % 4 === 3 ? { gems: 20 } : { coins: 100 + i * 10 });
  const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const EVENTS = [
    { id: 'weekend', n: 'Double coin weekend', t: 'Matches pay twice the coins.', days: [6, 0], coins: 2 },
    { id: 'duels', n: 'Duel days', t: '1v1 matches give half again as much experience.', days: [2, 4], xp: 1.5, mode: 1 },
    { id: 'season', n: 'Season opener', t: 'Win 3 matches this week.', days: [0, 1, 2, 3, 4, 5, 6], goal: 3, reward: { coins: 300, gems: 30 } }
  ];
  const CRESTS = ['shield', 'sun', 'skull', 'eye', 'heart', 'bolt'];
  const CHAT = ['LFG 5v5', 'Anyone up for a duel?', 'That Colossus fight was close.', 'Tidewyrm spawns at two minutes, be ready.', 'Good game all.', 'Need a jungler for 3v3.', 'Tallow sees everything.', 'Do not dive the turret without minions.'];
  const REPLIES = ['Sounds good.', 'On my way.', 'Ha, same.', 'Invite me.', 'Good luck out there.', 'I will take mid.'];

  /* ---------- Dates ---------- */
  const dayKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const weekKey = d => { const a = new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7); return 'w' + dayKey(a); };   // weeks start on Monday
  const hash = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

  /* ---------- Saved state ---------- */
  const fresh = () => ({ name: 'Player', xp: 0, coins: 1200, gems: 60, skins: [], equip: {}, builds: {}, day: '', quests: [], passXp: 0, passClaimed: [], streak: 0, lastLogin: '', lastGift: '',
    mail: [{ id: 'welcome', t: 'Welcome to Lanebreakers', b: 'Here is something to start you off. Coins and gems are only earned by playing.', coins: 300, gems: 20, read: false, claimed: false }],
    guild: null, friends: ['khimz', 'joel', 'selyn'], invited: [], chat: [{ who: 'Marlo', text: 'LFG 5v5', bot: true }], history: [], stats: {}, events: {}, seenSkins: false });
  let S = fresh(), io = { get: () => null, set: () => { } }, now = () => new Date();
  const save = () => io.set('meta', S);

  function init(store, clock) {
    io = store || io; now = clock || (() => new Date());
    const old = io.get('meta'); S = fresh(); if (old && typeof old === 'object') for (const k in S) if (old[k] !== undefined && typeof old[k] === typeof S[k]) S[k] = old[k];
    if (old && old.guild && typeof old.guild === 'object') S.guild = old.guild;
    refresh(); return api;
  }
  /* Three quests a day, the same ones all day. */
  function refresh() {
    const today = dayKey(now()); if (S.day !== today) { S.day = today; const pool = QUESTS.slice(), pick = []; let h = hash(today); while (pick.length < 3) { pick.push(pool.splice(h % pool.length, 1)[0]); h = Math.imul(h, 48271) >>> 0; } S.quests = pick.map(q => ({ id: q.id, have: 0, claimed: false })); }
    if (S.guild && S.guild.week !== weekKey(now())) Object.assign(S.guild, { week: weekKey(now()), mine: 0, claimed: false });
    for (const id in S.events) if (S.events[id].week !== weekKey(now())) delete S.events[id];
    save();
  }
  const pay = r => { S.coins += r.coins || 0; S.gems += r.gems || 0; if (r.skin) { if (S.skins.includes(r.skin)) S.gems += 40; else S.skins.push(r.skin); } };

  /* ---------- Profile ---------- */
  const level = () => ({ n: 1 + Math.floor(S.xp / 400), have: S.xp % 400, need: 400 });
  const rename = n => { n = String(n).replace(/\s+/g, ' ').trim().slice(0, 14); if (!n) return false; S.name = n; save(); return true; };

  /* ---------- Events ---------- */
  function events() {
    const d = now().getDay();
    return EVENTS.map(e => { const active = e.days.includes(d), st = S.events[e.id] || { have: 0, claimed: false }; let next = ''; if (!active) for (let i = 1; i < 7; i++) if (e.days.includes((d + i) % 7)) { next = DAY_NAMES[(d + i) % 7]; break; } return { ...e, active, next, have: e.goal ? Math.min(e.goal, st.have) : 0, claimed: !!st.claimed, ready: !!e.goal && st.have >= e.goal && !st.claimed }; });
  }
  function claimEvent(id) { const e = events().find(e => e.id === id); if (!e || !e.ready) return false; pay(e.reward); S.events[id].claimed = true; save(); return e.reward; }

  /* ---------- After a match: r = {win, mode, diff, hero, k, d, a, cs, gold, time} ---------- */
  function record(r) {
    refresh(); const active = events().filter(e => e.active), dm = [1, 1.25, 1.5][r.diff] || 1;
    let coins = Math.round(((r.win ? 120 : 60) + r.k * 5 + r.a * 3) * dm), xp = Math.round(((r.win ? 120 : 60) + r.k * 4 + r.a * 2) * dm);
    for (const e of active) { if (e.coins) coins *= e.coins; if (e.xp && (!e.mode || e.mode === r.mode)) xp = Math.round(xp * e.xp); }
    const before = level().n; S.coins += coins; S.xp += xp; S.passXp += r.win ? 100 : 60;
    for (const q of S.quests) { const Q = QUESTS.find(x => x.id === q.id); if (Q) q.have = Math.min(Q.goal, q.have + Q.add(r)); }
    if (r.win) { const st = S.events.season || (S.events.season = { week: weekKey(now()), have: 0, claimed: false }); st.have++; }
    if (S.guild) S.guild.mine += r.k + r.a;
    const h = S.stats[r.hero] || (S.stats[r.hero] = { n: 0, w: 0, k: 0, d: 0, a: 0 }); h.n++; h.w += r.win ? 1 : 0; h.k += r.k; h.d += r.d; h.a += r.a;
    S.history.unshift({ ...r, date: dayKey(now()) }); S.history.length = Math.min(S.history.length, 30);
    const up = level().n; if (up > before) S.mail.unshift({ id: 'lvl' + up, t: `You reached level ${up}`, b: 'Well played.', coins: 200, gems: 5, read: false, claimed: false });
    S.invited = []; save(); return { coins, xp, level: up > before ? up : 0 };
  }

  /* ---------- Quests, battle pass, daily rewards, gift, mail ---------- */
  const quests = () => { refresh(); return S.quests.map(q => { const Q = QUESTS.find(x => x.id === q.id); return { ...Q, have: q.have, claimed: q.claimed, ready: q.have >= Q.goal && !q.claimed }; }); };
  function claimQuest(id) { const q = quests().find(q => q.id === id); if (!q || !q.ready) return false; S.quests.find(x => x.id === id).claimed = true; S.coins += q.coins; S.passXp += q.pass; save(); return { coins: q.coins, pass: q.pass }; }
  const pass = () => { const tier = Math.min(TIERS.length, Math.floor(S.passXp / TIER_XP)); return { tier, have: tier === TIERS.length ? TIER_XP : S.passXp % TIER_XP, need: TIER_XP, tiers: TIERS.map((r, i) => ({ ...r, i, open: i < tier, claimed: S.passClaimed.includes(i) })) }; };
  function claimTier(i) { const t = pass().tiers[i]; if (!t || !t.open || t.claimed) return false; pay(t); S.passClaimed.push(i); save(); return t; }
  function login() { const today = dayKey(now()), y = now(); y.setDate(y.getDate() - 1); const done = S.lastLogin === today, running = done || S.lastLogin === dayKey(y), streak = running ? S.streak : 0, day = done ? (streak - 1) % 7 : streak % 7; return { days: LOGIN, day, done }; }
  function claimLogin() { const L = login(); if (L.done) return false; const y = now(); y.setDate(y.getDate() - 1); S.streak = S.lastLogin === dayKey(y) ? S.streak + 1 : 1; S.lastLogin = dayKey(now()); pay(LOGIN[L.day]); save(); return LOGIN[L.day]; }
  const giftReady = () => S.lastGift !== dayKey(now());
  function claimGift() { if (!giftReady()) return false; const h = hash('gift' + dayKey(now()) + S.name), r = h % 5 === 0 ? { gems: 15 } : { coins: 60 + h % 90 }; S.lastGift = dayKey(now()); pay(r); save(); return r; }
  const readMail = () => { for (const m of S.mail) m.read = true; save(); };
  function claimMail(id) { const m = S.mail.find(m => m.id === id); if (!m || m.claimed) return false; m.claimed = true; pay(m); save(); return { coins: m.coins, gems: m.gems }; }

  /* ---------- Skins and loadouts ---------- */
  function buy(id, currency) { const [series, hero] = id.split(':'), K = SKINS[series]; if (!K || !hero) return 'No such skin'; if (S.skins.includes(id)) return 'Already owned'; const cur = currency === 'gems' ? 'gems' : 'coins'; if (S[cur] < K[cur]) return cur === 'gems' ? 'Not enough gems' : 'Not enough coins'; S[cur] -= K[cur]; S.skins.push(id); S.equip[hero] = series; save(); return null; }
  function equip(hero, series) { if (series && !S.skins.includes(series + ':' + hero)) return false; if (series) S.equip[hero] = series; else delete S.equip[hero]; save(); return true; }
  const skinOf = hero => S.equip[hero] && SKINS[S.equip[hero]] && S.skins.includes(S.equip[hero] + ':' + hero) ? S.equip[hero] : null;
  const tintOf = hero => skinOf(hero) ? SKINS[S.equip[hero]].tint : null;
  function setBuild(hero, list) { if (list && list.length) S.builds[hero] = list.slice(0, 6); else delete S.builds[hero]; save(); }

  /* ---------- Companions (all computer players) ---------- */
  const bot = id => BOTS.find(b => b.id === id);
  /* What each is up to, from the time of day, so it holds still while you look at it. */
  function friends() {
    const t = Math.floor(now().getTime() / 1000);
    return S.friends.map(bot).filter(Boolean).map((b, i) => { const q = hash(b.id) % 997 + t, turn = Math.floor(q / 600) % 3, inMatch = (turn + i) % 3 === 1; return { ...b, state: inMatch ? 'match' : 'lobby', secs: inMatch ? q % 600 : 0, invited: S.invited.includes(b.id) }; });
  }
  function addFriend() { if (S.friends.length >= MAX_FRIENDS) return false; const b = BOTS.find(b => !S.friends.includes(b.id)); if (!b) return false; S.friends.push(b.id); save(); return b; }
  function removeFriend(id) { S.friends = S.friends.filter(x => x !== id); S.invited = S.invited.filter(x => x !== id); save(); }
  function invite(id) { if (!S.friends.includes(id)) return false; if (S.invited.includes(id)) S.invited = S.invited.filter(x => x !== id); else { S.invited.push(id); if (S.invited.length > 4) S.invited.shift(); } save(); return S.invited.includes(id); }
  const allies = () => S.invited.map(bot).filter(Boolean).map(b => b.hero);

  /* ---------- Practice chat ---------- */
  function say(text) { text = String(text).trim().slice(0, 80); if (!text) return false; S.chat.push({ who: S.name, text, bot: false }); const h = hash(text + S.chat.length); S.chat.push({ who: BOTS[h % BOTS.length].n, text: REPLIES[(h >>> 8) % REPLIES.length], bot: true }); S.chat = S.chat.slice(-40); save(); return true; }
  function chatter() { const h = hash('c' + S.chat.length + Math.floor(now().getTime() / 1000)); S.chat.push({ who: BOTS[h % BOTS.length].n, text: CHAT[(h >>> 8) % CHAT.length], bot: true }); S.chat = S.chat.slice(-40); save(); }

  /* ---------- Guild ---------- */
  function createGuild(name, crest) { name = String(name).replace(/\s+/g, ' ').trim().slice(0, 18); if (!name) return false; S.guild = { name, crest: CRESTS.includes(crest) ? crest : CRESTS[0], week: weekKey(now()), mine: 0, claimed: false }; save(); return true; }
  const leaveGuild = () => { S.guild = null; save(); };
  const GUILD_GOAL = 60, GUILD_REWARD = { coins: 400, gems: 25 };
  function guild() {
    if (!S.guild) return null; refresh(); const days = (now().getDay() + 6) % 7 + 1;
    const members = BOTS.slice(0, 7).map(b => ({ ...b, score: (hash(b.id + S.guild.week) % 3 + 1) * days }));
    const total = S.guild.mine + members.reduce((n, m) => n + m.score, 0) / 4 | 0;
    return { ...S.guild, members, goal: GUILD_GOAL, have: Math.min(GUILD_GOAL, total), ready: total >= GUILD_GOAL && !S.guild.claimed, reward: GUILD_REWARD };
  }
  function claimGuild() { const g = guild(); if (!g || !g.ready) return false; S.guild.claimed = true; pay(GUILD_REWARD); save(); return GUILD_REWARD; }

  /* ---------- What deserves a red dot ---------- */
  const dots = () => ({ shop: !S.seenSkins, events: events().some(e => e.ready), pass: pass().tiers.some(t => t.open && !t.claimed), quests: quests().some(q => q.ready), rewards: !login().done, gift: giftReady(), mail: S.mail.some(m => !m.read || !m.claimed && (m.coins || m.gems)), guild: !!(guild() && guild().ready) });

  const api = { init, refresh, level, rename, record, events, claimEvent, quests, claimQuest, pass, claimTier, login, claimLogin, giftReady, claimGift, readMail, claimMail, buy, equip, skinOf, tintOf, setBuild, friends, addFriend, removeFriend, invite, allies, say, chatter, createGuild, leaveGuild, guild, claimGuild, dots,
    seeSkins() { S.seenSkins = true; save(); }, get state() { return S; }, SKINS, BOTS, CRESTS, MAX_FRIENDS };
  return api;
})();
globalThis.Meta = Meta;
