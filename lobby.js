/* Lanebreakers - the home screen and everything reached from it. Progress lives in meta.js.
   Every panel is a see-through sheet at the side, so the champion stays in view. */
'use strict';
const Lobby = (() => {
  const $ = id => document.getElementById(id);
  let A, redrawProfile = null, accSaid = '', asked = false, tab = 'home', banner = 0, bannerT = 0, chatT = 0, statusT = 0, ping = null, battery = null, shopSeries = 'frost', loadSlot = -1, held = false, pickCrest = 'shield', champ = null;
  const num = n => Number(n).toLocaleString('en-US');
  const reward = r => [r.coins && `${num(r.coins)} coins`, r.gems && `${r.gems} gems`, r.skin && 'a skin'].filter(Boolean).join(' and ');
  const bar = (have, need) => `<span class="meter"><i style="width:${Math.min(100, have / need * 100)}%"></i></span>`;
  const botTag = '<em class="bot">Bot</em>';
  const skinName = id => { const [s, h] = id.split(':'); return `${Meta.SKINS[s].n} ${HEROES[h].name}`; };
  const MODES = { 5: ['Classic 5v5', 'Three lanes, jungle and both bosses.'], 3: ['Skirmish 3v3', 'One lane with jungle and bosses.'], 1: ['Duel 1v1', 'One lane, one rival, no bosses.'] };

  /* One outline style for everything in the side bar, the bottom tabs and the top bar. */
  const line = d => s(d, 1.8);
  Object.assign(ICONS, {
    cart: line('M3 4h2.5l2 11h10l2-8H6.5M9 19.5v.5M17 19.5v.5'), cal: line('M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M8 14h3M13 14h3M8 17h3'),
    badge: s('M12 3l8 3v6c0 4.5-3.5 7.5-8 9-4.5-1.5-8-4.5-8-9V6zM12 8l1.3 2.7 2.9.4-2.1 2 .5 2.9-2.6-1.4-2.6 1.4.5-2.9-2.1-2 2.9-.4z', 1.6),
    clip: line('M6 5h12v16H6zM9 5V3h6v2M9 13l2 2 4-4'), gift: line('M4 11v9h16v-9M3 7h18v4H3zM12 7v13M12 7c-2-5-8-3-4 0M12 7c2-5 8-3 4 0'),
    mail: line('M3 6h18v12H3zM3 7l9 7 9-7'), home: line('M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10'), helm: line('M4 20v-9a8 8 0 0116 0v9l-4-2v-5H8v5zM12 13v8'),
    swords: line('M4 4l11 11M20 4L9 15M6 14l4 4M18 14l-4 4M5 19l2 2M19 19l-2 2'), bag: line('M5 9h14l1 12H4zM9 9V6a3 3 0 016 0v3'), guild: line('M5 3h14v12l-7 6-7-6zM9 8h6M12 8v8'),
    gem: f('M6 3h12l4 6-10 12L2 9z'), plus: s('M12 5v14M5 12h14', 2.8), useradd: f('M9 4a4 4 0 110 8 4 4 0 010-8zM2 21c0-4 3-7 7-7s7 3 7 7z') + s('M19 7v6M16 10h6', 2),
    chat: f('M4 4h16v12H9l-5 4zm4 5v2h2V9zm3 0v2h2V9zm3 0v2h2V9z'), down: s('M6 9l6 6 6-6', 2.4), go: s('M9 5l7 7-7 7', 2.4), wifi: s('M3 9a13 13 0 0118 0M6.5 13a8 8 0 0111 0', 2.2) + f('M12 16a2 2 0 100 4 2 2 0 000-4z'),
    cell: s('M3 8h15v8H3zM21 11v2', 1.8) + f('M5 10h9v4H5z')
  });

  /* ---------- Side panels ---------- */
  const body = () => document.querySelector('#sheet .body');
  function panel(from, title, draw, acts = {}, cls) {
    A.openSheet(from, title, ''); $('sheet').classList.add('side'); if (cls) $('sheet').classList.add(cls); $('veil').classList.add('clear');
    const b = body(); const redraw = () => { const y = b.scrollTop; b.innerHTML = draw(); b.scrollTop = y; };
    b.onclick = e => { const t = e.target.closest('[data-act]'); if (!t || !acts[t.dataset.act]) return; A.play('tap'); acts[t.dataset.act](t.dataset.v, t); if (body() === b && !$('sheet').hidden) { redraw(); b.querySelectorAll('[style*="--i"]').forEach(e => e.style.animation = 'none'); } render(); };
    redraw(); return redraw;
  }
  const row = (i, inner, cls = '') => `<div class="line ${cls}" style="--i:${i}">${inner}</div>`;
  const btn = (act, v, label, cls = 'pale', off) => `<button class="btn ${cls}" type="button" data-act="${act}" data-v="${v}" ${off ? 'disabled' : ''}>${label}</button>`;
  const pic = id => `<img class="pic" src="art/${id}-face.webp" alt="">`;

  /* ---------- Champions: the champion you pick here is the one you play ---------- */
  function champions(from) {
    champ = champ || A.pick; let skill = 0; const select = id => { champ = id; A.setPick(id); A.preview(null); };
    select(A.pick);
    panel(from, 'Champions', () => {
      const D = HEROES[champ], st = Meta.state.stats[champ], wear = Meta.skinOf(champ);
      const kit = [{ n: D.passive.name, t: 'Passive. ' + D.passive.txt }, ...D.skills.map((k, i) => ({ n: k.name, t: (i === 2 ? 'Ultimate, unlocks at level 4. ' : '') + k.txt(1) + ` ${k.cd}s cooldown.` }))];
      return `<div class="grid6">${HERO_IDS.map(id => `<button type="button" class="face" data-act="hero" data-v="${id}" aria-pressed="${id === champ}" aria-label="${HEROES[id].name}">${pic(id)}<span>${HEROES[id].name}</span></button>`).join('')}</div>
        <p class="lead"><b>${D.name}</b> ${D.role}. ${D.title}.</p>
        <div class="kit">${kit.map((k, i) => `<button type="button" class="sk" data-act="skill" data-v="${i}" aria-pressed="${i === skill}" aria-label="${A.esc(k.n)}">${art(k.n)}</button>`).join('')}</div>
        <p class="note"><b>${A.esc(kit[skill].n)}</b> ${A.esc(kit[skill].t)}</p>
        <div class="chips">${btn('wear', '', 'Original', wear ? 'pale' : 'go')}${Object.entries(Meta.SKINS).map(([k, K]) => { const own = Meta.state.skins.includes(k + ':' + champ); return `<button type="button" class="btn ${wear === k ? 'go' : 'pale'}" data-act="${own ? 'wear' : 'shop'}" data-v="${k}"><i class="dotc" style="background:#${K.tint.toString(16)}"></i>${K.n}${own ? '' : ' (shop)'}</button>`; }).join('')}</div>
        <p class="note">${st ? `${st.n} played, ${st.w} won. ${st.k} / ${st.d} / ${st.a} in all.` : 'Not played yet.'}</p>`;
    }, {
      hero: v => { select(v); skill = 0; }, skill: v => { skill = +v; }, wear: v => { Meta.equip(champ, v || null); A.preview(null); }, shop: v => { shopSeries = v; shop(from); }
    });
  }

  /* ---------- Shop: skins only, bought with what you earn ---------- */
  function shop(from) {
    Meta.seeSkins(); let note = '';
    panel(from, 'Skin shop', () => `<p class="note">${num(Meta.state.coins)} coins, ${num(Meta.state.gems)} gems. Tap a champion to preview. ${note}</p>
      <div class="chips">${Object.entries(Meta.SKINS).map(([k, K]) => btn('series', k, K.n, k === shopSeries ? 'go' : 'pale')).join('')}</div>
      ${HERO_IDS.map((h, i) => { const K = Meta.SKINS[shopSeries], id = shopSeries + ':' + h, own = Meta.state.skins.includes(id); return row(i, `<button type="button" class="who" data-act="try" data-v="${h}">${pic(h)}<span><b>${HEROES[h].name}</b><small>${K.n}</small></span></button>${own ? btn('wear', h, Meta.skinOf(h) === shopSeries ? 'Wearing' : 'Wear', Meta.skinOf(h) === shopSeries ? 'go' : 'pale') : btn('coins', h, `${K.coins} coins`, 'go') + btn('gems', h, `${K.gems} gems`)}`, 'sell'); }).join('')}`,
      {
        series: v => { shopSeries = v; note = ''; A.preview(null); }, try: h => { A.preview(h, shopSeries); note = `Previewing ${skinName(shopSeries + ':' + h)}.`; }, wear: h => { Meta.equip(h, Meta.skinOf(h) === shopSeries ? null : shopSeries); A.preview(h, Meta.skinOf(h)); },
        coins: h => { const why = Meta.buy(shopSeries + ':' + h, 'coins'); note = why || 'Yours now.'; if (!why) { A.play('buy'); A.preview(h, shopSeries); } }, gems: h => { const why = Meta.buy(shopSeries + ':' + h, 'gems'); note = why || 'Yours now.'; if (!why) { A.play('buy'); A.preview(h, shopSeries); } }
      });
  }

  /* ---------- Loadout: battle spell and the order your items are suggested in ---------- */
  function loadout(from) {
    loadSlot = -1;
    const h = () => A.pick, build = () => (Meta.state.builds[h()] || HEROES[h()].build).slice(0, 6), finals = Object.keys(ITEMS).filter(k => ITEMS[k].c);
    panel(from, 'Loadout', () => `<p class="lead"><b>${HEROES[h()].name}</b> Change champion in Champions.</p>
      <h4>Battle spell</h4><div class="kit">${Object.values(SPELLS).filter(x => !x.inborn).map(x => `<button type="button" class="sk" data-act="spell" data-v="${x.id}" aria-pressed="${x.id === A.spell}" aria-label="${x.name}">${art(x.name)}</button>`).join('')}</div>
      <p class="note"><b>${SPELLS[A.spell].name}</b> ${SPELLS[A.spell].txt} Recall and Mend are always carried too.</p>
      <h4>Item order</h4><div class="kit">${build().map((id, i) => `<button type="button" class="sk sq" data-act="slot" data-v="${i}" aria-pressed="${i === loadSlot}" aria-label="Slot ${i + 1}: ${ITEMS[id].n}">${art(id)}</button>`).join('')}</div>
      ${loadSlot < 0 ? `<p class="note">Tap a slot to change it. The shop and the quick-buy button follow this order.</p>${Meta.state.builds[h()] ? btn('reset', '', 'Use the recommended items') : ''}`
        : `<p class="note">Pick the item for slot ${loadSlot + 1}.</p><div class="grid6">${finals.map(k => `<button type="button" class="face sq" data-act="item" data-v="${k}" aria-label="${ITEMS[k].n}">${art(k)}<span>${ITEMS[k].n}</span></button>`).join('')}</div>`}`,
      { spell: v => A.setSpell(v), slot: v => { loadSlot = loadSlot === +v ? -1 : +v; }, item: k => { const b = build(); b[loadSlot] = k; Meta.setBuild(h(), b); loadSlot = -1; }, reset: () => Meta.setBuild(h(), null) });
  }

  function inventory(from) {
    panel(from, 'Inventory', () => { const S = Meta.state; return `<p class="lead"><b>${num(S.coins)}</b> coins, <b>${num(S.gems)}</b> gems</p><h4>Your skins</h4>${S.skins.length ? S.skins.map((id, i) => { const [k, h] = id.split(':'), on = Meta.skinOf(h) === k; return row(i, `<button type="button" class="who" data-act="try" data-v="${id}">${pic(h)}<span><b>${HEROES[h].name}</b><small>${Meta.SKINS[k].n}</small></span></button>${btn('wear', id, on ? 'Wearing' : 'Wear', on ? 'go' : 'pale')}`); }).join('') : `<p class="note">No skins yet. Play matches to earn coins, then visit the shop.</p>${btn('shop', '', 'Open the skin shop', 'go')}`}`; },
      { try: id => { const [k, h] = id.split(':'); A.preview(h, k); }, wear: id => { const [k, h] = id.split(':'); Meta.equip(h, Meta.skinOf(h) === k ? null : k); A.preview(h, Meta.skinOf(h)); }, shop: () => shop(from) });
  }

  /* ---------- Events, battle pass, quests, daily rewards ---------- */
  function eventsPanel(from) {
    panel(from, 'Events', () => Meta.events().map((e, i) => row(i, `<span><b>${e.n}</b><small>${e.t} ${e.active ? 'On today.' : 'Next on ' + e.next + '.'}</small>${e.goal ? bar(e.have, e.goal) + `<small>${e.have} / ${e.goal}. Prize: ${reward(e.reward)}.</small>` : ''}</span>${e.goal ? btn('claim', e.id, e.claimed ? 'Claimed' : 'Claim', e.ready ? 'go' : 'pale', !e.ready) : `<em class="tag ${e.active ? 'on' : ''}">${e.active ? 'Active' : 'Soon'}</em>`}`)).join(''), { claim: id => { if (Meta.claimEvent(id)) A.play('lvl'); } });
  }
  function passPanel(from) {
    panel(from, 'Battle pass', () => { const P = Meta.pass(); return `<p class="lead"><b>Tier ${P.tier}</b> of ${P.tiers.length}. Matches and quests fill it.</p>${bar(P.have, P.need)}<div class="tiers">${P.tiers.map(t => `<button type="button" class="tier ${t.claimed ? 'done' : t.open ? 'open' : ''}" data-act="tier" data-v="${t.i}" ${!t.open || t.claimed ? 'disabled' : ''}><b>${t.i + 1}</b><span>${t.skin ? skinName(t.skin) : reward(t)}</span><small>${t.claimed ? 'Claimed' : t.open ? 'Claim' : 'Locked'}</small></button>`).join('')}</div>`; }, { tier: v => { if (Meta.claimTier(+v)) A.play('lvl'); } });
  }
  function questPanel(from) {
    panel(from, 'Daily quests', () => Meta.quests().map((q, i) => row(i, `<span><b>${q.n}</b>${bar(q.have, q.goal)}<small>${num(q.have)} / ${num(q.goal)}. ${q.coins} coins and ${q.pass} pass points.</small></span>${btn('claim', q.id, q.claimed ? 'Claimed' : 'Claim', q.ready ? 'go' : 'pale', !q.ready)}`)).join('') + '<p class="note">Three new quests every day.</p>', { claim: id => { if (Meta.claimQuest(id)) A.play('gold'); } });
  }
  function rewardPanel(from) {
    panel(from, 'Daily rewards', () => { const L = Meta.login(); return `<div class="days">${L.days.map((d, i) => `<span class="day ${i === L.day ? (L.done ? 'done' : 'open') : i < L.day ? 'done' : ''}"><small>Day ${i + 1}</small><b>${d.coins ? d.coins + ' coins' : ''}${d.gems ? ' ' + d.gems + ' gems' : ''}</b></span>`).join('')}</div>${btn('claim', '', L.done ? 'Come back tomorrow' : "Claim today's reward", L.done ? 'pale' : 'go', L.done)}<p class="note">Claim every day to move along. Missing a day starts the week again.</p>`; }, { claim: () => { if (Meta.claimLogin()) A.play('lvl'); } });
  }
  function giftPanel(from) {
    let got = null;
    panel(from, 'Daily chest', () => `<p class="lead">${got ? `The chest held <b>${reward(got)}</b>.` : Meta.giftReady() ? 'A free chest is waiting.' : "You have opened today's chest. Another one arrives tomorrow."}</p>${Meta.giftReady() ? btn('open', '', 'Open the chest', 'go') : ''}`, { open: () => { got = Meta.claimGift(); if (got) A.play('lvl'); } });
  }
  function mailPanel(from) {
    panel(from, 'Mail', () => Meta.state.mail.map((m, i) => row(i, `<span><b>${A.esc(m.t)}</b><small>${A.esc(m.b)}${m.coins || m.gems ? ` Attached: ${reward(m)}.` : ''}</small></span>${m.coins || m.gems ? btn('claim', m.id, m.claimed ? 'Claimed' : 'Claim', m.claimed ? 'pale' : 'go', m.claimed) : ''}`)).join('') || '<p class="note">No mail.</p>', { claim: id => { if (Meta.claimMail(id)) A.play('gold'); } }); Meta.readMail(); render();
  }
  const earnPanel = from => panel(from, 'Coins and gems', () => '<p class="lead">Both are earned by playing. There is nothing to buy with money.</p><p class="note">Coins come from every match, daily quests, rewards and the battle pass. Gems come from the daily chest, login streaks, events and the guild.</p>' + btn('quests', '', 'See today\'s quests', 'go'), { quests: () => questPanel(from) });

  /* ---------- Profile, friends, chat, guild ---------- */
  /* Sign-in and the player name. Nothing shows until a project is configured (config.js). */
  const nameField = (act, value, label) => `<div class="field"><input id="nameIn" maxlength="14" value="${A.esc(value)}" aria-label="Your name" autocomplete="off">${btn(act, '', label)}</div>`;
  function accountBlock() {
    const a = Account.info, note = t => `<p class="note" role="status">${A.esc(t)}</p>`, said = accSaid ? note(accSaid) : '';
    if (a.state === 'off') return nameField('name', Meta.state.name, 'Save');
    if (a.state === 'loading') return note('Loading your account…');
    if (a.state === 'out') return nameField('name', Meta.state.name, 'Save') + note(a.error || 'Sign in to keep your progress on any phone and own your name.') + btn('signin', '', 'Sign in with Google', 'go');
    if (a.state === 'retry') return note(a.error) + btn('retry', '', 'Try again', 'go') + btn('signout', '', 'Sign out');
    if (a.state === 'naming') return note('Choose your player name. Nobody else can have it.') + nameField('claim', '', 'Choose') + said + btn('signout', '', 'Sign out');
    return nameField('claim', a.name, 'Save') + said + note(a.error || 'Signed in. Your progress is saved online.') + btn('signout', '', 'Sign out');
  }
  const profileOpen = () => redrawProfile && !$('sheet').hidden && !!$('sheet').querySelector('[data-profile]');
  /* The account changed: redraw what shows it, and ask a new player for their name once. */
  function account() {
    if (!A) return; render();
    if (profileOpen()) redrawProfile(); else if (Account.info.state === 'naming' && !asked && !$('lobby').hidden && $('sheet').hidden) { asked = true; profile($('pBtn')); }
  }
  function profile(from) {
    accSaid = ''; const claim = async () => { const typed = $('nameIn').value; accSaid = await Account.claim(typed); if (profileOpen()) { redrawProfile(); if (accSaid) $('nameIn').value = typed; } render(); };
    redrawProfile = panel(from, 'Profile', () => { const S = Meta.state, L = Meta.level(), games = Object.values(S.stats), n = games.reduce((t, g) => t + g.n, 0), w = games.reduce((t, g) => t + g.w, 0); return `<i data-profile hidden></i>${accountBlock()}<p class="lead"><b>Level ${L.n}</b> ${L.have} / ${L.need} experience</p>${bar(L.have, L.need)}<p class="note">${n} matches, ${w} won.</p><h4>Recent matches</h4>${S.history.length ? S.history.slice(0, 10).map((m, i) => row(i, `${pic(m.hero)}<span><b>${m.win ? 'Victory' : 'Defeat'}</b><small>${m.mode}v${m.mode} with ${HEROES[m.hero].name}. ${m.k} / ${m.d} / ${m.a}. ${A.clock(m.time)}.</small></span>`)).join('') : '<p class="note">None yet.</p>'}`; }, { name: () => { Meta.rename($('nameIn').value); }, claim, signin: () => A.signIn(), signout: () => Account.signOut(), retry: () => Account.retry() });
  }
  const status = f => f.state === 'match' ? `In match (${A.clock(f.secs)})` : 'In lobby';
  const clash = f => A.mode === 1 ? 'No allies in a duel' : '';
  function friendsPanel(from) {
    panel(from, 'Friends', () => `<p class="note">These are computer companions. Invite up to four and their champion joins your next match, if nobody else on your team has that position.</p>${Meta.friends().map((f, i) => row(i, `${pic(f.hero)}<span><b>${f.n} ${botTag}</b><small>${status(f)}, plays ${HEROES[f.hero].name}</small></span>${f.state === 'match' ? btn('watch', f.id, 'Watch') : btn('invite', f.id, f.invited ? 'Invited' : 'Invite', f.invited ? 'go' : 'pale', !!clash(f))}${btn('drop', f.id, 'Remove')}`, 'friend')).join('')}${Meta.state.friends.length < Meta.MAX_FRIENDS ? btn('add', '', 'Add a companion', 'go') : ''}`,
      { watch: id => watch(id), invite: id => Meta.invite(id), drop: id => Meta.removeFriend(id), add: () => Meta.addFriend() });
  }
  function watch(id) { const f = Meta.friends().find(f => f.id === id); if (f) { A.closeAll(); A.watch(f); } }
  function chatPanel(from) {
    const send = () => { if (Meta.say($('chatIn').value)) { redraw(); b.scrollTop = 1e6; render(); Typing.focus($('chatIn')); } };
    const redraw = panel(from, 'World chat', () => `<p class="note">Practice chat. Only computer players are here, and nothing you type leaves this device.</p>${Meta.state.chat.map(m => `<p class="msg"><b>${A.esc(m.who)}</b> ${m.bot ? botTag : ''} ${A.esc(m.text)}</p>`).join('')}<div class="field"><input id="chatIn" maxlength="80" placeholder="Say something" aria-label="Message">${btn('send', '', 'Send', 'go')}</div>`, { send });
    const b = body(); b.scrollTop = 1e6; b.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'chatIn') { e.preventDefault(); send(); } });
  }
  function guildPanel(from) {
    panel(from, 'Guild', () => {
      const g = Meta.guild();
      if (!g) return `<p class="note">Found a guild. Your guild mates are computer players, and you work to a weekly goal together.</p><div class="field"><input id="guildIn" maxlength="18" placeholder="Guild name" aria-label="Guild name">${btn('make', '', 'Create', 'go')}</div><div class="kit">${Meta.CRESTS.map(c => `<button type="button" class="sk" data-act="crest" data-v="${c}" aria-pressed="${c === pickCrest}" aria-label="${c} crest">${icon(c)}</button>`).join('')}</div>`;
      return `<p class="lead"><span class="crest">${icon(g.crest)}</span> <b>${A.esc(g.name)}</b></p><p class="note">This week: ${g.have} / ${g.goal} guild takedowns. Prize: ${reward(g.reward)}.</p>${bar(g.have, g.goal)}${btn('claim', '', g.claimed ? 'Claimed this week' : 'Claim prize', g.ready ? 'go' : 'pale', !g.ready)}<h4>Members</h4>${row(0, `<span><b>${A.esc(Meta.state.name)}</b><small>${g.mine} takedowns</small></span>`)}${g.members.map((m, i) => row(i + 1, `${pic(m.hero)}<span><b>${m.n} ${botTag}</b><small>${m.score} takedowns</small></span>`)).join('')}${btn('leave', '', 'Leave guild')}`;
    }, { crest: c => { pickCrest = c; }, make: () => { if (Meta.createGuild($('guildIn').value, pickCrest)) A.play('lvl'); }, claim: () => { if (Meta.claimGuild()) A.play('lvl'); }, leave: () => Meta.leaveGuild() });
  }
  function modePanel(from) {
    panel(from, 'Game mode', () => [5, 3, 1].map((n, i) => `<button type="button" class="line pickline" style="--i:${i}" data-act="mode" data-v="${n}" aria-pressed="${A.mode === n}"><span><b>${MODES[n][0]}</b><small>${MODES[n][1]}</small></span></button>`).join('') + `<h4>Computer skill</h4><div class="chips">${['Easy', 'Normal', 'Hard'].map((n, i) => btn('diff', i, n, A.diff === i ? 'go' : 'pale')).join('')}</div>`, { mode: v => A.setMode(+v), diff: v => A.setDiff(+v) });
  }

  /* ---------- Home screen ---------- */
  const SLIDES = [
    { tag: 'New skins', n: 'Frostguard series', t: 'Now in the shop', hero: 'nivara', go: e => { shopSeries = 'frost'; shop(e); } },
    { tag: 'Season 1', n: 'Battle pass', t: 'Twenty tiers to earn', hero: 'tavrik', go: e => passPanel(e) },
    { tag: 'Events', n: 'Season opener', t: 'Win 3 matches this week', hero: 'ignara', go: e => eventsPanel(e) },
    { tag: 'New modes', n: '1v1 and 3v3', t: 'Shorter fights', hero: 'drexa', go: e => modePanel(e) }
  ];
  function slide(i) {
    banner = (i + SLIDES.length) % SLIDES.length; const S = SLIDES[banner], el = $('banner1'); el.innerHTML = `<img src="art/${S.hero}.webp" alt=""><span><em>${S.tag}</em><b>${S.n}</b><small>${S.t}</small></span>`; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; [...$('dots').children].forEach((d, j) => d.setAttribute('aria-current', j === banner));
  }
  function render() {
    const S = Meta.state, L = Meta.level(), D = HEROES[A.pick];
    $('pName').textContent = S.name; $('pLvl').textContent = 'Lv. ' + L.n; $('pBar').style.width = L.have / L.need * 100 + '%'; $('pFace').src = `art/${A.pick}-face.webp`; $('coins').textContent = num(S.coins); $('gems').textContent = num(S.gems);
    const dots = Meta.dots(); for (const el of document.querySelectorAll('#lobby [data-dot]')) el.classList.toggle('dot', !!dots[el.dataset.dot]);
    $('hName').textContent = D.name; $('hTitle').textContent = D.title; $('hRole').innerHTML = icon({ Tank: 'shield', Support: 'heart', Fighter: 'fist', Assassin: 'eye', Mage: 'orb', Marksman: 'swords', Skirmisher: 'eye' }[D.role.split(/[ /]/)[0]] || 'swords'); $('hRole').setAttribute('aria-label', D.role);
    const list = Meta.friends(); $('friendN').textContent = `${list.length} / ${Meta.MAX_FRIENDS}`;
    $('friendList').innerHTML = list.slice(0, 3).map(f => `<div class="friend">${pic(f.hero)}<span><b>${f.n} ${botTag}</b><small>${status(f)}</small></span><button type="button" class="mini" data-f="${f.id}" data-do="${f.state === 'match' ? 'watch' : 'invite'}" aria-pressed="${f.invited}" aria-label="${f.state === 'match' ? 'Watch ' : 'Invite '}${f.n}" ${f.state !== 'match' && clash(f) ? 'disabled' : ''}>${icon(f.state === 'match' ? 'eye' : f.invited ? 'check' : 'plus')}</button></div>`).join('') || '<p class="note">No companions yet.</p>';
    const last = S.chat.at(-1); $('chatLine').textContent = last ? `${last.who}: ${last.text}` : 'Say something';
    $('modeName').textContent = MODES[A.mode][0];
  }
  function showStatus() {
    $('netIcon').classList.toggle('bad', !navigator.onLine); $('ping').textContent = !navigator.onLine ? 'Offline' : ping === null ? '' : ping + ' ms'; $('batt').hidden = battery === null; if (battery !== null) $('batt').querySelector('span').textContent = Math.round(battery * 100) + '%';
  }
  /* The real round trip to wherever the game is served from. */
  function measure() { const t = performance.now(); fetch('manifest.webmanifest', { method: 'HEAD', cache: 'no-store' }).then(() => { ping = Math.round(performance.now() - t); showStatus(); }).catch(() => { ping = null; showStatus(); }); }
  function tick(dt) {
    bannerT += dt; chatT += dt; statusT += dt;
    const still = held || !$('sheet').hidden || matchMedia('(prefers-reduced-motion: reduce)').matches || $('side').querySelector(':focus-visible'); if (still) bannerT = 0; if (bannerT > 5) { bannerT = 0; slide(banner + 1); }
    if (chatT > 23) { chatT = 0; if ($('sheet').hidden) { Meta.chatter(); render(); } }
    if (statusT > 10) { statusT = 0; measure(); render(); }
  }
  function home() { tab = 'home'; A.closeAll(); A.preview(null); for (const b of document.querySelectorAll('#tabs button')) b.setAttribute('aria-current', b.dataset.go === tab); }

  function init(api) {
    A = api;
    const OPEN = { home, champions, loadout, inventory, guild: guildPanel, shop, events: eventsPanel, pass: passPanel, quests: questPanel, rewards: rewardPanel, gift: giftPanel, mail: mailPanel, coins: earnPanel, gems: earnPanel, profile, friends: friendsPanel, chat: chatPanel, mode: modePanel };
    for (const el of document.querySelectorAll('#lobby [data-icon]')) el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon));
    $('lobby').addEventListener('click', e => {
      const d = e.target.closest('[data-do]'); if (d) { A.play('tap'); if (d.dataset.do === 'watch') watch(d.dataset.f); else { Meta.invite(d.dataset.f); render(); } return; }
      const t = e.target.closest('[data-go]'); if (!t) return; A.unlock(); A.play('tap'); champ = A.pick; OPEN[t.dataset.go](t);
    });
    $('banner1').onclick = e => { A.play('tap'); SLIDES[banner].go(e.currentTarget); };
    $('dots').innerHTML = SLIDES.map((x, i) => `<button type="button" aria-label="Banner ${i + 1}"></button>`).join(''); [...$('dots').children].forEach((b, i) => b.onclick = () => { bannerT = 0; slide(i); });
    { let x = null; $('banner1').addEventListener('pointerdown', e => { x = e.clientX; }); $('banner1').addEventListener('pointerup', e => { if (x !== null && Math.abs(e.clientX - x) > 32) { bannerT = 0; slide(banner + (e.clientX < x ? 1 : -1)); e.stopPropagation(); } x = null; }); }
    $('side').addEventListener('pointerdown', () => { held = true; }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { held = false; });
    navigator.getBattery?.().then(b => { const up = () => { battery = b.level; showStatus(); }; b.addEventListener('levelchange', up); up(); });
    addEventListener('online', () => { measure(); showStatus(); }); addEventListener('offline', showStatus);
    slide(0); render(); measure(); showStatus();
  }
  return { init, render, tick, watch, account };
})();
