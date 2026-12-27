/* Lanebreakers - screens, controls, shop, sound and the main loop. */
'use strict';
{
  const $ = id => document.getElementById(id), app = $('app'), esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('lb.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('lb.' + k, JSON.stringify(v)); } catch { } } };
  let pick = store.get('hero', 'rafe'), spell = store.get('spell', null), diff = store.get('diff', 0), sound = store.get('sound', true), G = null, me = null, screen = 'lobby', paused = false, acc = 0, last = 0, spin = -.3, faces = {}, coachI = store.get('coached', false) ? 99 : 0, mode = store.get('mode', 5), entered = false, pv = null, watching = null, stage = '';
  if (!HEROES[pick]) pick = 'rafe'; if (spell && (!SPELLS[spell] || SPELLS[spell].inborn)) spell = null; if (mode !== 1 && mode !== 3) mode = 5;
  /* Smite is for junglers, and nobody jungles in a duel. */
  const mySpell = () => { const s = spell || SPELL_FOR[HEROES[pick].slot]; return !spell && s === 'smite' && mode === 1 ? 'finish' : s; };
  const lum = h => { const n = parseInt(h.slice(1), 16); return (.3 * (n >> 16) + .59 * (n >> 8 & 255) + .11 * (n & 255)) / 255; };
  /* The painted portraits replace the model ones; a picture that fails to load leaves the model portrait. */
  const paintedFaces = () => Promise.all(HERO_IDS.map(id => new Promise(done => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 144; c.getContext('2d').drawImage(i, 0, 0, 144, 144); faces[id] = c; done(); }; i.onerror = done; i.src = `art/${id}-face.webp`; })));
  let model = store.get('model', false);
  /* What the home screen is showing: the champion picked, or one being previewed with a skin. */
  const shown = () => pv ? pv.hero : pick, tint = () => pv ? (pv.series ? Meta.SKINS[pv.series].tint : null) : Meta.tintOf(pick);
  /* A skin only exists on the 3D model, so wearing one shows the model. */
  const useModel = () => model || tint() !== null;
  function showArt() { const s = $('splash'), id = shown(), src = `art/${id}.webp`; if (s.getAttribute('src') !== src) { s.classList.remove('in'); s.onload = () => s.classList.add('in'); s.onerror = () => { model = true; s.hidden = true; }; s.src = src; s.alt = `Painting of ${HEROES[id].name}`; } s.hidden = useModel(); $('viewBtn').textContent = useModel() ? 'Art' : '3D'; $('viewBtn').setAttribute('aria-label', useModel() ? 'Show painting' : 'Show 3D model'); $('viewBtn').disabled = tint() !== null; }
  const face = id => { const c = document.createElement('canvas'); c.width = c.height = 144; if (faces[id]) c.getContext('2d').drawImage(faces[id], 0, 0); return c; };
  const clock = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');

  /* ---------- Sound (audio.js) ---------- */
  const audio = () => Sound.unlock(), play = (n, v) => Sound.play(n, v);
  if (!sound) Sound.enable(false);
  const vol = e => me ? clamp(1 - Math.hypot(e.x - me.x, e.y - me.y) / 24, 0, 1) : 1;

  /* ---------- Lobby ---------- */
  function lobby() { View.setLobby(shown(), tint()); showArt(); Lobby.render(); }
  $('viewBtn').onclick = () => { model = !model; store.set('model', model); play('tap'); showArt(); };
  { let d = null; $('turn').onpointerdown = e => { d = e.clientX; e.target.setPointerCapture(e.pointerId); }; $('turn').onpointermove = e => { if (d !== null) { spin += (e.clientX - d) * .012; d = e.clientX; } }; $('turn').onpointerup = $('turn').onpointercancel = () => { d = null; }; }
  $('howBtn').onclick = e => openSheet(e.currentTarget, 'How to play', `<div class="how"><div><h3>Goal</h3><ul><li>5v5 is fought on all three lanes. 3v3 and 1v1 use the middle lane only, and a 1v1 has no bosses.</li><li>Break the enemy core at the far corner. Turrets in a lane fall in order, and one full lane must be open before the core can be hurt.</li><li>Let your minions walk in first. Turrets shoot them before you, and take far less damage when no minions are near.</li></ul></div><div><h3>Controls on a phone</h3><ul><li>Drag on the left half to move. Hold the red button to attack.</li><li>Drag any empty part of the screen, or the map, to look around. Let go to come back.</li><li>Tap a skill to aim at the best target by itself, or drag it to aim and release to cast. Hold it to read what it does.</li><li>Recall, Mend and your battle spell sit at the bottom middle. Every hero has Mend.</li><li>On the home screen, pick your champion under Champions and your battle spell and items under Loadout.</li><li>Tap the yellow plus to level a skill. Tap the gold button to shop from anywhere.</li></ul></div><div><h3>Keyboard and mouse</h3><ul><li>WASD to move, Space to attack, Q E R for skills aimed at the mouse, F for the battle spell, G to Mend.</li><li>B to recall, P for the shop, Tab for the scoreboard, 1 2 3 to level skills.</li></ul></div><div><h3>Worth fighting for</h3><ul><li>Ember and azure brutes give a damage or mana buff for 75 seconds.</li><li>The Tidewyrm surfaces at 2:00 and gives the team gold and shields.</li><li>The Colossus wakes at 8:00. Beat it and it marches down a lane for you.</li></ul></div></div>`, false, false, 'side');
  $('setBtn').innerHTML = icon('gear'); $('setBtn').onclick = e => { audio(); play('tap'); openPrefs(e.currentTarget); };
  $('play').onclick = () => { audio(); play('horn'); begin(); };
  $('stopWatch').onclick = () => { play('tap'); leave(); };

  /* ---------- Starting and ending a match ---------- */
  function show(s) { screen = s; app.dataset.screen = s; $('scene').hidden = s !== 'lobby'; $('lobby').hidden = s !== 'lobby'; $('versus').hidden = s !== 'versus'; $('hud').hidden = s !== 'play'; }
  const soon = p => Promise.race([p, new Promise(ok => setTimeout(ok, 8000))]);
  function begin(watch) {
    closeAll(); watching = watch || null; pv = null;
    G = new Game(watching ? { hero: watching.hero, diff, botPlayer: true } : { hero: pick, spell: mySpell(), diff, mode, allies: Meta.allies() }); me = G.me; $('hud').classList.toggle('watching', !!watching); $('watchBar').hidden = !watching;
    if (watching) { me.name = watching.n; $('watchBar').firstElementChild.textContent = `Watching ${watching.n}`; }
    else { me.build = Meta.state.builds[me.hero]; me.tint = Meta.tintOf(me.hero); for (const f of Meta.friends()) { const h = f.invited && G.heroes.find(h => h.team === 0 && h !== me && h.hero === f.hero); if (h) h.name = f.n; } } Sound.music(null); CombatAudio.start(G); play('count'); show('versus'); $('cmdBtn').hidden = G.mode === 1; [...document.querySelectorAll('#versus .side')].forEach((el, t) => { el.replaceChildren(...G.heroes.filter(h => h.team === 1 - t).map((h, i) => { const fg = document.createElement('figure'), cp = document.createElement('figcaption'); fg.style.setProperty('--c', h.def.color); fg.style.setProperty('--i', i); if (h === me) fg.className = 'me'; cp.textContent = h.name; fg.append(face(h.hero), cp); return fg; })); });
    /* The versus screen waits a little for the models of everyone in this match. */
    const g = G; Promise.all([soon(Sculpts.load(G.heroes.map(h => h.hero))), new Promise(ok => setTimeout(ok, 60))]).then(() => { if (G !== g) return; View.start(G); buildPad(); drawMapBase(); setTimeout(() => { show('play'); View.resize(); Sound.music('battle'); paused = false; acc = 0; coach(); }, 1500); });
  }
  function leave() { closeAll(); CombatAudio.stop(); G = me = null; watching = null; paused = false; Sound.music('lobby'); show('lobby'); View.resize(); lobby(); }
  /* The core has fallen: the controls step aside, the camera goes to the blast, then the verdict, then the numbers. */
  function ending() {
    const game = G; closeAll(); $('hud').classList.add('ending'); Sound.music(null); let shown = false;
    const results = () => { if (G === game && !shown) { shown = true; finish(); } };
    setTimeout(() => { if (G !== game) return; const win = game.over.win === me.team; play(win ? 'win' : 'lose'); HUD.finale(win, watching ? (win ? 'Their team won' : 'Their team lost') : win ? 'The enemy core is destroyed' : 'Your core has fallen', results); }, 1700);
  }
  function finish() {
    const win = G.over.win === me.team, mvp = best(G.over.win);
    if (watching) { openSheet(null, 'Match over', `<div class="result ${win ? '' : 'lose'}"><b>${win ? 'Their team won' : 'Their team lost'}</b>${clock(G.over.t)} played.</div><button class="btn go" type="button" id="change">Back to home</button>`, true); $('change').onclick = leave; return; }
    const got = Meta.record({ win, mode: G.mode, diff, hero: me.hero, k: me.k, d: me.de, a: me.as_, cs: me.cs, gold: Math.round(me.earned), time: Math.round(G.over.t) });
    openSheet(null, win ? 'Victory' : 'Defeat', `<div class="result ${win ? '' : 'lose'}"><b>${win ? 'Core destroyed' : 'Your core fell'}</b>${clock(G.over.t)} played. MVP: ${esc(mvp.name)}, ${G.rating(mvp).toFixed(1)}. You scored ${G.rating(me).toFixed(1)} and earned ${got.coins} coins and ${got.xp} experience.${got.level ? ` Level ${got.level}!` : ''}</div><div class="acts"><button class="btn go" type="button" id="again">Play again</button><button class="btn pale" type="button" id="change">Home</button></div><div style="height:16px"></div><div id="sb"></div>`, true); $('sheet').classList.add('score'); scoreRows($('sb')); $('again').onclick = () => begin(); $('change').onclick = leave; $('sheet').classList.add('end');
  }

  /* ---------- Menus and sheets, opened from their trigger ---------- */
  let anchor = null, sheetTick = null;
  function origin(el, from) { const r = el.getBoundingClientRect(); if (!from) { el.style.transformOrigin = '50% 50%'; return; } const a = from.getBoundingClientRect(); el.style.transformOrigin = `${a.left + a.width / 2 - r.left}px ${a.top + a.height / 2 - r.top}px`; }
  function replay(el) { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; }
  function menu(from, opts, cls) {
    const p = $('pop'); if (!p.hidden && anchor === from) { closeAll(); return; } closeAll(); play('open'); p.className = 'pop' + (cls ? ' ' + cls : ''); anchor = from; $('veil').hidden = false; p.hidden = false; p.style.left = p.style.top = '0px'; p.innerHTML = opts.map((o, i) => `<button class="opt" type="button" style="--i:${i}" ${o.on === undefined ? '' : `role="radio" aria-checked="${o.on}"`} data-o="${i}">${o.a ? art(o.a) : icon(o.i)}<span><b>${esc(o.n)}</b>${o.t ? `<small>${esc(o.t)}</small>` : ''}</span></button>`).join('');
    const a = from.getBoundingClientRect(), b = app.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight; p.style.left = clamp(a.left - b.left + (a.left + a.width / 2 > b.width / 2 ? a.width - w : 0), 8, Math.max(8, b.width - w - 8)) + 'px'; const below = a.bottom - b.top + 8, above = a.top - b.top - h - 8; p.style.top = clamp(below + h < b.height - 8 ? below : above > 8 ? above : 8, 8, Math.max(8, b.height - h - 8)) + 'px'; origin(p, from); replay(p); p.onclick = e => { const o = e.target.closest('[data-o]'); if (o) { play('tap'); const x = opts[+o.dataset.o]; closeAll(); x.go(); } };
  }
  function openSheet(from, title, html, locked, short, kind) { closeAll(); if (!locked) play('open'); const s = $('sheet'); s.classList.remove('shop', 'score', 'side', 'end'); s.classList.toggle('short', !!short); if (kind) s.classList.add(kind); $('veil').classList.toggle('clear', kind === 'side'); anchor = from; $('veil').hidden = false; s.hidden = false; s.innerHTML = `<header><h3>${esc(title)}</h3>${locked ? '' : `<button class="rb" type="button" id="shut" aria-label="Close">${icon('close')}</button>`}</header><div class="body">${html}</div>`; hintMore(s.querySelector('.body')); if (!locked) $('shut').onclick = closeAll; $('veil').dataset.lock = locked ? 1 : ''; origin(s, from); replay(s); }
  /* A panel with more below fades at its foot, so nothing looks cut off by accident. */
  function hintMore(b) { const f = () => b.classList.toggle('more', b.scrollHeight - b.clientHeight - b.scrollTop > 2); b.addEventListener('scroll', f, { passive: true }); new ResizeObserver(f).observe(b); new MutationObserver(f).observe(b, { childList: true, subtree: true }); }
  function closeAll() { if (screen === 'lobby' && pv) { pv = null; setTimeout(lobby); } $('pop').hidden = $('sheet').hidden = $('veil').hidden = true; $('veil').dataset.lock = ''; anchor = null; sheetTick = null; if (screen === 'play' && G && !G.over) paused = false; }
  $('veil').onclick = () => { if (!$('veil').dataset.lock) closeAll(); };

  const best = team => G.heroes.filter(h => h.team === team).sort((a, b) => G.rating(b) - G.rating(a))[0];
  function scoreRows(el) {
    const stars = G.over ? [best(G.over.win), best(1 - G.over.win)] : null;
    el.replaceChildren(...[me.team, 1 - me.team].map(t => { const d = document.createElement('div'); d.className = 'team' + (t === me.team ? '' : ' e'); d.innerHTML = `<h4><span>${t === me.team ? 'Your team' : 'Enemy team'}</span><span>${G.kills[t]} ${G.kills[t] === 1 ? 'kill' : 'kills'}</span></h4><div class="row head"><span></span><span>Hero</span><span>K / D / A</span><span>Gold</span><span>Damage</span></div>`; for (const h of G.heroes.filter(h => h.team === t)) { const r = document.createElement('div'); r.className = 'row' + (h === me ? ' me' : ''); r.style.setProperty('--c', h.def.color); r.append(face(h.hero)); r.insertAdjacentHTML('beforeend', `<span>${esc(h.name)}<small>${stars ? `<b class="rate">${G.rating(h).toFixed(1)}</b>${h === stars[0] ? ' <b class="mvp">MVP</b>' : h === stars[1] ? ' Best' : ''} · took ${(h.dt / 1000).toFixed(1)}k` : `Level ${h.lvl}${h.dead ? ', down ' + Math.ceil(h.resp) + 's' : ''}`}</small><em>${h.items.map(art).join('')}</em></span><span>${h.k} / ${h.de} / ${h.as_}</span><span>${(h.earned / 1000).toFixed(1)}k</span><span>${(h.dd / 1000).toFixed(1)}k</span>`); d.append(r); } return d; }));
  }
  const openScore = () => { openSheet($('listBtn'), 'Scoreboard', '<div id="sb"></div>'); $('sheet').classList.add('score'); $('veil').classList.add('clear'); scoreRows($('sb')); };

  /* ---------- Shop ---------- */
  let tab = 'For you', sellI = -1; const IC = { Attack: '#c33a27', Magic: '#6a4bb5', Defence: '#2f7d6b', Boots: '#8a5a2c' };
  const statTxt = I => Object.entries(I.s).map(([k, v]) => k === 'ms' ? `+${Math.round(v * 16)}% move speed` : `+${STAT_PCT[k] ? Math.round(v * 100) + '%' : v} ${STAT_LABEL[k].toLowerCase()}`).join(', ');
  function shopBody() {
    const own = me.items, list = tab === 'For you' ? [...new Set([G.nextItem(me), ...(me.build || me.def.build)].filter(Boolean))].sort((a, b) => own.includes(a) - own.includes(b)) : Object.keys(ITEMS).filter(k => ITEMS[k].g === tab), body = document.querySelector('#sheet .body'); if (!body) return;
    body.innerHTML = `<div class="slots">${[0, 1, 2, 3, 4, 5].map(i => own[i] ? `<button class="slot ${sellI === i ? 'sell' : 'on'}" type="button" data-s="${i}" aria-label="${esc(ITEMS[own[i]].n)}">${sellI === i ? 'Sell ' + Math.round(ITEMS[own[i]].p * .6) : art(own[i])}</button>` : '<span class="slot"></span>').join('')}</div><p class="note">${sellI >= 0 && own[sellI] ? esc(ITEMS[own[sellI]].n) + ': ' + esc(statTxt(ITEMS[own[sellI]])) + '. Tap again to sell.' : own.length ? 'Tap an owned item for details or to sell it.' : 'You can buy from anywhere on the map, even while down.'}</p><div class="tabs">${['For you', 'Attack', 'Magic', 'Defence', 'Boots'].map(t => `<button type="button" data-t="${t}" aria-pressed="${t === tab}">${t}</button>`).join('')}</div><div class="items">${list.map((id, i) => { const I = ITEMS[id], p = G.price(me, id), no = G.canBuy(me, id), has = own.includes(id); return `<div class="item ${has ? 'own' : ''}" style="--i:${i};--ic:${IC[I.g]}"><i>${art(id)}</i><div><b>${esc(I.n)}</b><small>${esc(statTxt(I))}</small>${I.t ? `<small>${esc(I.t)}</small>` : ''}${I.c && !has ? `<small>From ${[...new Set(I.c)].map(c => { const n = I.c.filter(q => q === c).length; return (n > 1 ? n + ' x ' : '') + ITEMS[c].n.toLowerCase(); }).join(', ')}</small>` : ''}</div>${has && I.p > 600 ? '<span style="text-align:center;font-weight:700">Owned</span>' : `<button class="btn ${no ? 'no' : 'go'}" type="button" data-b="${id}">${p}</button>`}</div>`; }).join('')}</div>`;
  }
  function openShop(e) { if (!G || screen !== 'play' || G.over) return; sellI = -1; openSheet(e && e.currentTarget instanceof Element ? e.currentTarget : $('shopBtn'), 'Shop', '', false, false, 'side'); $('sheet').classList.add('shop'); const h = document.querySelector('#sheet header h3'); const b = document.querySelector('#sheet .body'); shopBody(); let g0 = -1; sheetTick = () => { const g = Math.floor(me.gold); h.textContent = `Shop: ${g} gold`; const aff = Object.keys(ITEMS).filter(k => !G.canBuy(me, k)).length + '|' + me.items.join(); if (g0 !== aff) { if (g0 !== -1) { const y = b.scrollTop, a = b.querySelector('.items'); shopBody(); b.scrollTop = y; b.querySelectorAll('.item').forEach(e => e.style.animation = 'none'); } g0 = aff; } };
    b.onclick = e => { const q = s => e.target.closest(s); let x; if (x = q('[data-t]')) { tab = x.dataset.t; sellI = -1; play('tap'); shopBody(); } else if (x = q('[data-b]')) { const why = G.canBuy(me, x.dataset.b); if (why) { tip(why); x.textContent = why === 'Not enough gold' ? 'Too costly' : why.length > 14 ? 'No room' : why; setTimeout(() => sheetTick && shopBody(), 900); play('bad', .4); } else { G.buy(me, x.dataset.b); sellI = -1; } } else if (x = q('[data-s]')) { const i = +x.dataset.s; if (sellI === i) { G.sell(me, i); sellI = -1; } else sellI = i; shopBody(); b.querySelectorAll('.item').forEach(e => e.style.animation = 'none'); } }; }

  /* ---------- Touch pad ---------- */
  const PB = {}; let held = null, stick = null, atkBy = null;
  /* id, centre x and y measured from the bottom right corner, size */
  const LAY = [['atk', 42, 42, 54], ['s0', 110, 34, 40], ['s1', 90, 92, 40], ['s2', 34, 110, 40], ['mini', 146, 80, 30], ['tur', 130, 126, 30], ['hero', 168, 34, 30]];
  /* recall, Mend and the battle spell sit at the bottom middle: x from the centre line, y from the bottom, size */
  const MID = { rec: [-42, 24, 32], s4: [0, 24, 32], s3: [42, 24, 32] };
  /* Skills 0 to 2 are the hero's own, 3 is the battle spell, 4 is the Mend everyone carries. */
  const skillAt = i => i === 4 ? SPELLS.mend : i === 3 ? SPELLS[me.spell] : me.def.skills[i];
  function buildPad() {
    $('cancel').firstElementChild.innerHTML = icon('close'); $('pad').innerHTML = $('mid').innerHTML = ''; for (const [id, x, y, z] of [...LAY, ...Object.entries(MID).map(([k, v]) => [k, ...v])]) { const b = document.createElement('button'), si = id[0] === 's' ? +id[1] : -1, s = si < 0 ? null : skillAt(si); b.type = 'button'; b.className = 'pb' + (z < 34 ? ' sm' : '') + (id === 'atk' ? ' main' : si >= 0 && si < 3 ? ' skill' : ''); b.style.cssText = `width:${z}px;height:${z}px;left:${(MID[id] ? x : -x) - z / 2}px;top:${-y - z / 2}px`; b.innerHTML = (s ? art(s.name) : icon({ atk: 'attack', mini: 'minion', tur: 'tower', hero: 'target', rec: 'recall' }[id])) + '<span class="cd" hidden></span>' + (si >= 0 && si < 3 ? '<span class="pips"></span>' : ''); b.setAttribute('aria-label', s ? s.name : { atk: 'Attack', mini: 'Attack minions', tur: 'Attack turret', hero: 'Attack champions only', rec: 'Recall to base' }[id]); $(MID[id] ? 'mid' : 'pad').append(b); PB[id] = { b, si, s, cd: b.querySelector('.cd'), pips: b.querySelector('.pips'), st: '' }; b.addEventListener('contextmenu', e => e.preventDefault()); b.addEventListener('pointerdown', e => padDown(id, e)); b.addEventListener('pointermove', e => padMove(id, e)); b.addEventListener('pointerup', e => padUp(id, e)); b.addEventListener('pointercancel', e => padUp(id, e, true)); }
    for (const [k, i] of [['cmdBtn', 'flag'], ['menuBtn', 'gear'], ['cartBtn', 'cart']]) $(k).innerHTML = icon(i); $('sndBtn').innerHTML = icon(sound ? 'sound' : 'mute'); $('listBtn').innerHTML = '<span>Scoreboard</span>' + icon('chev'); HUD.start(G, me); document.querySelector('#shopBtn span').innerHTML = icon('coin');
  }
  const MODE = { atk: 'any', mini: 'minion', tur: 'turret', hero: 'hero' };
  function padDown(id, e) {
    e.preventDefault(); audio(); if (e.target.closest('.up')) { const i = PB[id].si; if (G.learn(me, i)) play('lvl', .5); return; } PB[id].b.setPointerCapture(e.pointerId); PB[id].b.classList.add('held');
    if (MODE[id]) { G.input.atk = MODE[id]; atkBy = id; return; } if (id === 'rec') { if (me.safe) tip('Already at base'); G.startRecall(me); if (me.recall) play('recall'); return; }
    held = { id, x: e.clientX, y: e.clientY, aim: null, moved: false, pid: e.pointerId }; guideNow();
    const h = held; setTimeout(() => { if (held === h && !h.moved) { h.read = true; info(PB[id].si); } }, 350);
  }
  /* Press and hold a skill to read it. Reading never casts; dragging still aims. */
  function info(i) {
    const s = skillAt(i), lv = i >= 3 ? 1 : Math.max(1, me.sk[i]), cd = i >= 3 ? s.cd : (s.cd - s.cdL * (lv - 1)) * (1 - me.cdr);
    $('info').innerHTML = `<b>${esc(s.name)}</b><span>${esc(typeof s.txt === 'function' ? s.txt(lv) : s.txt)}</span><small>${+cd.toFixed(1)}s cooldown${s.mp ? `, ${s.mp} mana` : ''}${i < 3 && !me.sk[i] ? i === 2 && me.lvl < 4 ? '. Unlocks at level 4' : '. Not learned yet' : ''}</small>`; $('info').hidden = false;
  }
  function guideNow(hot) { if (!held) { View.guide(null); return; } const p = PB[held.id]; if (!held.aim && p.s.type !== 'self' && !me.dead) { const t = G.autoAim(me, p.s); View.guide(p.s, t ? G.aimAt(me, p.s, t) : p.s.type === 'dir' || p.s.type === 'pos' ? { dx: Math.cos(me.f), dy: Math.sin(me.f), x: me.x + Math.cos(me.f) * Math.min(6, p.s.rng), y: me.y + Math.sin(me.f) * Math.min(6, p.s.rng) } : null, hot); } else View.guide(p.s, held.aim, hot); }
  function padMove(id, e) {
    if (!held || held.id !== id || held.pid !== e.pointerId) return; const dx = e.clientX - held.x, dy = e.clientY - held.y, d = Math.hypot(dx, dy), s = PB[id].s; if (d > 14) { held.moved = true; $('info').hidden = true; } if (!held.moved || s.type === 'self') return; $('cancel').classList.add('on'); const r = $('cancel').getBoundingClientRect(); held.hot = Math.hypot(e.clientX - (r.left + r.right) / 2, e.clientY - (r.top + r.bottom) / 2) < 28; $('cancel').classList.toggle('hot', held.hot);
    const ux = dx / (d || 1), uy = -dy / (d || 1), q = Math.min(1, d / 76); held.aim = { dx: ux, dy: uy, x: me.x + ux * s.rng * q, y: me.y + uy * s.rng * q }; if (s.type === 'unit' || s.type === 'mob') { let b = null, bs = .6; for (const u of G.units) { if (u.dead || u.team === me.team || !G.valid(me, u) || (s.type === 'unit') !== (u.kind === 'hero') || u.kind === 'turret' || u.kind === 'core') continue; const D = G.d(u, me); if (D > s.rng + 1.5) continue; const c = ((u.x - me.x) * ux + (u.y - me.y) * uy) / (D || 1); if (c > bs) { bs = c; b = u; } } held.aim.t = b; } guideNow(held.hot);
  }
  function padUp(id, e, lost) {
    PB[id].b.classList.remove('held'); if (MODE[id] && atkBy === id) { G.input.atk = null; atkBy = null; return; } if (!held || held.id !== id || held.pid !== e.pointerId) return; const h = held; held = null; $('cancel').classList.remove('on', 'hot'); $('info').hidden = true; View.guide(null); if (lost || h.hot || (h.read && !h.moved)) return; castNow(PB[id].si, h.moved ? h.aim : null);
  }
  function castNow(i, aim) { const s = skillAt(i); if (G.cast(me, i, s.type === 'self' ? null : aim)) { if (coachI === 3) nextCoach(); } }

  /* A quick tap on an enemy locks it as your target; a tap on open ground lets go. */
  function tapAt(e) {
    if (!G || G.over || watching || paused || me.dead) return; const b = app.getBoundingClientRect(), u = View.unitAt(e.clientX - b.left, e.clientY - b.top);
    if (u && G.focusOn(me, u)) play('tap'); else if (me.focus) G.focusOn(me, null);
  }
  const lz = $('leftZone'), stk = $('stick'), nub = stk.firstElementChild;
  lz.addEventListener('pointerdown', e => { audio(); e.preventDefault(); if (stick) return; lz.setPointerCapture(e.pointerId); stick = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp, far: 0 }; const b = app.getBoundingClientRect(); const r = pref('stick') / 2; stk.style.left = e.clientX - b.left - r + 'px'; stk.style.bottom = b.bottom - e.clientY - r + 'px'; });
  lz.addEventListener('pointermove', e => { if (!stick || stick.id !== e.pointerId) return; let dx = e.clientX - stick.x, dy = e.clientY - stick.y; stick.far = Math.max(stick.far, Math.hypot(dx, dy)); const d = Math.hypot(dx, dy), m = 52 * pref('stick') / 128 * 1.05; if (d > m) { dx *= m / d; dy *= m / d; } nub.style.transform = `translate(${dx}px,${dy}px)`; stk.style.setProperty('--a', Math.atan2(dx, -dy) + 'rad'); stk.classList.toggle('on', d > 7); const v = d > 7 ? Math.max(.55, Math.min(1, d / m)) : 0; G.input.mx = v * (dx / (Math.hypot(dx, dy) || 1)); G.input.my = -v * (dy / (Math.hypot(dx, dy) || 1)); if (coachI === 0 && d > 20) setTimeout(nextCoach, 1500), coachI = .5; });
  const stickEnd = e => { if (!stick || stick.id !== e.pointerId) return; if (e.type === 'pointerup' && stick.far < 8 && e.timeStamp - stick.at < 250) tapAt(e); stick = null; nub.style.transform = ''; stk.classList.remove('on'); stk.style.left = stk.style.bottom = ''; if (G) G.input.mx = G.input.my = 0; }; lz.addEventListener('pointerup', stickEnd); lz.addEventListener('pointercancel', stickEnd);

  /* ---------- Controls and view settings, kept on this device ---------- */
  const PREFS = [
    { k: 'stick', n: 'Joystick', d: 112, o: [[96, 'Small'], [112, 'Medium'], [136, 'Large']] },
    { k: 'zoom', n: 'Camera', d: 1, o: [[.85, 'Near'], [1, 'Normal'], [1.18, 'Far']] },
    { k: 'gfx', n: 'Graphics', d: 'auto', o: [['auto', 'Auto'], ['high', 'High'], ['medium', 'Medium'], ['low', 'Low']] },
    { k: 'fps', n: 'Frame rate', d: false, o: [[false, 'Hidden'], [true, 'Shown']] }];
  const pref = k => { const p = PREFS.find(p => p.k === k), v = store.get(k, p.d); return p.o.some(o => o[0] === v) ? v : p.d; };
  /* Volumes, 0 to 100. Music and effects take over from the old Off / Low / High choices. */
  const VOLS = [['master', 'Master', 100], ['music', 'Music', 70, 'music'], ['sfx', 'SFX', 80, 'sfx'], ['voice', 'Voice', 90], ['ui', 'UI', 80]];
  const vols = k => { const [, , d, old] = VOLS.find(v => v[0] === k), was = old && store.get(old, null), v = store.get('vol.' + k, null); return typeof v === 'number' ? Math.max(0, Math.min(100, v)) : [0, 1, 2].includes(was) ? [0, d * .6, d][was] : d; };
  /* Feel and size, in percent: key, name, default, least, most. */
  const DIALS = [['pan', 'Pan speed', 100, 50, 200], ['hudSize', 'HUD size', 100, 80, 120], ['btnSize', 'Buttons', 100, 80, 130]];
  const dial = k => { const [, , d, lo, hi] = DIALS.find(x => x[0] === k), v = store.get(k, d); return typeof v === 'number' ? Math.max(lo, Math.min(hi, v)) : d; };
  let panK = 1;
  function applyPrefs() { panK = dial('pan') / 100; for (const [k, v] of [['--hud', 'hudSize'], ['--btn', 'btnSize']]) document.documentElement.style.setProperty(k, dial(v) / 100); const q = pref('gfx'); if (q !== lastQ) { lastQ = q; autoQ = q === 'auto'; judge = null; View.setTier(autoQ ? 'high' : q); } stk.style.setProperty('--d', pref('stick') + 'px'); View.setZoom(pref('zoom')); $('fps').hidden = !pref('fps'); for (const [k] of VOLS) Sound.setVolume(k, vols(k) / 100); }
  /* One slider row. `unit` follows the number ('%' or nothing). */
  const slider = (name, data, min, max, v, unit, label = name) => `<label class="set range"><b>${name}</b><input type="range" min="${min}" max="${max}" step="5" value="${v}" ${data} aria-label="${label}"><i>${v}${unit}</i></label>`;
  function openPrefs(from) {
    openSheet(from || $('menuBtn'), 'Settings', `<div class="prefs"><section class="group"><h4>Audio</h4>${VOLS.map(([k, n]) => slider(n, `data-vol="${k}"`, 0, 100, Math.round(vols(k)), '', n + ' volume')).join('')}</section><section class="group"><h4>Gameplay</h4>${PREFS.map(p => `<div class="set" role="radiogroup" aria-label="${p.n}"><b>${p.n}</b><div class="seg">${p.o.map(([v, t]) => `<button class="btn pale" type="button" role="radio" aria-checked="${pref(p.k) === v}" data-set="${p.k}" data-v="${v}">${t}</button>`).join('')}</div></div>`).join('')}${DIALS.map(([k, n, , lo, hi]) => slider(n, `data-opt="${k}"`, lo, hi, dial(k), '%')).join('')}</section><p class="credit">Music: “Good Day To Die” by Miguel Johnson · “Six Coffin Nails” by Kerosyn</p></div>`, false, false, 'side'); paused = true;
    document.querySelector('#sheet .body').onclick = e => { const b = e.target.closest('[data-set]'); if (!b) return; store.set(b.dataset.set, b.dataset.set === 'gfx' ? b.dataset.v : JSON.parse(b.dataset.v)); for (const x of b.parentElement.children) x.setAttribute('aria-checked', x === b); applyPrefs(); play('tap'); };
    for (const s of document.querySelectorAll('#sheet input[type=range]')) {
      const vol = s.dataset.vol, apply = () => { s.nextElementSibling.textContent = vol ? s.value : s.value + '%'; if (vol) { store.set('vol.' + vol, +s.value); Sound.setVolume(vol, s.value / 100); } else { store.set(s.dataset.opt, +s.value); applyPrefs(); } };
      /* Read the finger in the slider's own space, so it follows along even when the game is drawn sideways. */
      const drag = e => { const r = s.getBoundingClientRect(), lo = +s.min; s.value = lo + Math.max(0, Math.min(1, (e.clientX - r.left - 7) / (r.width - 14))) * (s.max - lo); apply(); };
      s.oninput = apply; s.onchange = () => { audio(); if (vol !== 'music') play(vol === 'voice' ? 'gold' : 'tap'); };
      s.onpointerdown = e => { e.preventDefault(); s.setPointerCapture(e.pointerId); drag(e); }; s.onpointermove = e => { if (s.hasPointerCapture(e.pointerId)) drag(e); }; s.onpointerup = () => s.onchange();
    }
  }
  /* ---------- Keyboard and mouse ---------- */
  const keys = {}; let mouse = { x: 0, y: 0 }; app.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { const b = app.getBoundingClientRect(); mouse = { x: e.clientX - b.left, y: e.clientY - b.top }; } });
  const kmove = () => { if (!G || stick) return; const x = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), y = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), l = Math.hypot(x, y) || 1; G.input.mx = x / l; G.input.my = y / l; if ((x || y) && coachI === 0) { coachI = .5; setTimeout(nextCoach, 1500); } };
  addEventListener('keydown', e => { if (e.repeat || screen !== 'play' || !G || G.over) return; keys[e.code] = 1; audio(); if (e.code === 'Escape' && !$('sheet').hidden) { closeAll(); return; } if (watching) return; const sk = { KeyQ: 0, KeyE: 1, KeyR: 2, KeyF: 3, KeyG: 4 }[e.code]; if (sk !== undefined && $('sheet').hidden) { const s = skillAt(sk), p = View.groundAt(mouse.x, mouse.y); let t = null; for (const u of G.units) if (!u.dead && u.team !== me.team && G.valid(me, u) && u.mob !== false && Math.hypot(u.x - p.x, u.y - p.y) < 2.6 && ((s.type === 'unit') === (u.kind === 'hero') || s.type === 'dir' || s.type === 'pos')) t = u; castNow(sk, (s.type === 'unit' || s.type === 'mob') && !t ? null : G.aimAt(me, s, { x: p.x, y: p.y }) && { ...G.aimAt(me, s, { x: p.x, y: p.y }), t }); } else if (e.code === 'Space' || e.code === 'KeyJ') { G.input.atk = 'any'; e.preventDefault(); } else if (e.code === 'KeyB') G.startRecall(me); else if (e.code === 'KeyP') $('sheet').hidden ? openShop() : closeAll(); else if (e.code === 'Tab') { e.preventDefault(); $('sheet').hidden ? openScore() : closeAll(); } else if (/Digit[123]/.test(e.code)) G.learn(me, +e.code[5] - 1); kmove(); });
  addEventListener('keyup', e => { keys[e.code] = 0; if (!G) return; if (e.code === 'Space' || e.code === 'KeyJ') G.input.atk = null; kmove(); });
  addEventListener('blur', () => { for (const k in keys) keys[k] = 0; if (G) { G.input.mx = G.input.my = 0; G.input.atk = null; } });

  /* A phone only makes a "click" from the first finger down, so with a thumb on the joystick every other
     button would be dead. Taps by another finger are turned into clicks here, and if a browser sends its
     own click for the same tap, that one is dropped so nothing is bought twice. */
  { const taps = new Map(); let made = null, madeAt = 0;
    addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' || e.isPrimary) return; const b = e.target.closest?.('button'); if (b && !b.closest('#pad, #mid')) taps.set(e.pointerId, { b, x: e.clientX, y: e.clientY }); }, true);
    addEventListener('pointercancel', e => taps.delete(e.pointerId), true);
    addEventListener('pointerup', e => { const t = taps.get(e.pointerId); if (!t) return; taps.delete(e.pointerId); if (Math.hypot(e.clientX - t.x, e.clientY - t.y) > 14 || t.b.disabled || !t.b.contains(document.elementFromPoint(e.clientX, e.clientY))) return; made = t.b; madeAt = e.timeStamp; t.b.click(); }, true);
    addEventListener('click', e => { if (e.isTrusted && made && e.timeStamp - madeAt < 600 && made.contains(e.target)) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  }
  $('cartBtn').onclick = openShop; $('sndBtn').onclick = () => { sound = !sound; store.set('sound', sound); Sound.enable(sound); $('sndBtn').innerHTML = icon(sound ? 'sound' : 'mute'); $('sndBtn').setAttribute('aria-pressed', !sound); };
  $('shopBtn').onclick = openShop; $('listBtn').onclick = openScore; $('quick').onclick = () => { const id = G.nextItem(me); if (id) G.buy(me, id); };
  $('cmdBtn').onclick = e => { const go = (k, txt) => () => { G.call = { k, t: G.t + 14, lane: G.lanes.slice().sort((a, b) => laneAt(a, me.x, me.y).d - laneAt(b, me.x, me.y).d)[0] }; say(txt, 'a', true); play('horn', .6); }; menu(e.currentTarget, [{ i: 'attack', n: 'Attack', t: 'Everyone pushes the lane you are in.', go: go('attack', 'Pushing with you') }, { i: 'gather', n: 'Gather', t: 'Allies come to you.', go: go('gather', 'On the way') }, { i: 'retreat', n: 'Fall back', t: 'Allies leave the fight and head home.', go: go('retreat', 'Falling back') }]); };
  $('menuBtn').onclick = e => { const screenDoc = window.frameElement?.ownerDocument || document; menu(e.currentTarget, [{ i: 'check', n: 'Resume', go() { } }, { i: 'orb', n: sound ? 'Sound is on' : 'Sound is off', t: 'Tap to switch', go() { sound = !sound; store.set('sound', sound); Sound.enable(sound); } }, ...(screenDoc.fullscreenEnabled ? [{ i: 'gather', n: screenDoc.fullscreenElement ? 'Leave full screen' : 'Full screen', go() { const p = screenDoc.fullscreenElement ? screenDoc.exitFullscreen() : screenDoc.documentElement.requestFullscreen(); if (p && p.catch) p.catch(() => tip('Full screen is not available here')); } }] : []), { i: 'gear', n: 'Settings', t: 'Sound, controls and graphics', go: () => openPrefs() }, { i: 'close', n: 'Leave match', t: 'Ends this match and returns to hero select.', go: leave }]); paused = true; };

  /* ---------- Minimap ---------- */
  let mapBase = null, peek = null, pings = []; const mc = $('map'), mx = mc.getContext('2d');
  function drawMapBase() { if (mapBase) return; const b = View.minimapBase(); mapBase = document.createElement('canvas'); mapBase.width = mapBase.height = 264; const x = mapBase.getContext('2d'); x.drawImage(b, 0, 0, 264, 264); x.fillStyle = 'rgba(29,23,38,.25)'; x.fillRect(0, 0, 264, 264); x.strokeStyle = 'rgba(29,40,29,.7)'; x.lineCap = 'round'; const k = 264 / M; for (const w of WALLS) { x.lineWidth = w.r * 2 * k; x.beginPath(); x.moveTo(w.a[0] * k, 264 - w.a[1] * k); x.lineTo(w.b[0] * k, 264 - w.b[1] * k); x.stroke(); } }
  function drawMap() {
    if (!mapBase) return; const k = 264 / M, P = u => [u.x * k, 264 - u.y * k]; mx.drawImage(mapBase, 0, 0); const dot = (u, r, c, o = '#1d1726') => { const [a, b] = P(u); mx.beginPath(); mx.arc(a, b, r, 0, 7); mx.fillStyle = c; mx.fill(); mx.lineWidth = 2; mx.strokeStyle = o; mx.stroke(); };
    for (const c of G.camps) if (c.u && !c.u.dead) dot(c, c.kind === 'ember' || c.kind === 'azure' ? 5 : 3.5, c.kind === 'ember' ? '#ff9a3d' : c.kind === 'azure' ? '#7fd4ff' : '#ffe9b8'); for (const b in G.boss) if (G.boss[b].u) dot(PITS[b], 10, b === 'wyrm' ? '#3fe0d2' : '#d98cf5');
    /* when the bosses and your own buff camps come back */
    const due = (p, at, c) => { if (!(at > G.t) || !isFinite(at)) return; const [a, b] = P(p); mx.font = '800 26px Figtree,sans-serif'; mx.textAlign = 'center'; mx.textBaseline = 'middle'; mx.lineWidth = 6; mx.strokeStyle = '#14101f'; const s = clock(at - G.t); mx.strokeText(s, a, b); mx.fillStyle = c; mx.fillText(s, a, b); };
    for (const b in G.boss) if (!G.boss[b].u) due(PITS[b], G.boss[b].next, b === 'wyrm' ? '#8ff5ea' : '#eab8ff'); for (const c of G.camps) if (!c.u && c.side === me.team && (c.kind === 'ember' || c.kind === 'azure')) due(c, c.next, '#ffe9b8');
    for (const u of G.units) { if (u.dead) continue; const ally = u.team === me.team, c = ally ? '#4b97ff' : '#ff4b3a'; if (u.kind === 'turret' || u.kind === 'core') { const [a, b] = P(u), r = u.kind === 'core' ? 11 : 7; mx.beginPath(); const Q = u.kind === 'core' ? [[0, -1.5], [1.1, 0], [0, 1.5], [-1.1, 0]] : [[-.9, 1.2], [-.65, -.3], [-1, -.3], [-1, -1.2], [-.5, -1.2], [-.5, -.75], [-.2, -.75], [-.2, -1.2], [.2, -1.2], [.2, -.75], [.5, -.75], [.5, -1.2], [1, -1.2], [1, -.3], [.65, -.3], [.9, 1.2]]; Q.forEach(([x, y], n) => mx[n ? 'lineTo' : 'moveTo'](a + x * r, b + y * r)); mx.closePath(); mx.lineWidth = 3; mx.strokeStyle = '#0c0f1c'; mx.stroke(); mx.fillStyle = c; mx.fill(); } else if (u.kind === 'minion' && (ally || u.seen[me.team])) { const [a, b] = P(u); mx.fillStyle = c; mx.fillRect(a - 2.5, b - 2.5, 5, 5); } }
    pings = pings.filter(p => p.until > G.t && p.until < G.t + 3); for (const p of pings) { const [a, b] = P(p); mx.beginPath(); mx.arc(a, b, 8 + (p.until - G.t) % .5 * 36, 0, 7); mx.lineWidth = 4; mx.strokeStyle = '#ffc84a'; mx.stroke(); }
    for (const h of G.heroes) { if (h.dead || (h.team !== me.team && !h.seen[me.team])) continue; const [a, b] = P(h), r = h === me ? 15 : 13; mx.save(); mx.beginPath(); mx.arc(a, b, r, 0, 7); mx.fillStyle = h.def.color; mx.fill(); mx.clip(); if (faces[h.hero]) mx.drawImage(faces[h.hero], a - r, b - r, r * 2, r * 2); mx.restore(); mx.beginPath(); mx.arc(a, b, r, 0, 7); mx.lineWidth = 4; mx.strokeStyle = h === me ? '#fff' : h.team === me.team ? '#4b97ff' : '#ff4b3a'; mx.stroke(); }
    if (coachI > 0 && coachI < 2.5 && me.slot !== 'jungle') { const s = LANE_LEN[me.ai.lane] * .36, p = lanePt(me.ai.lane, s), [a, b] = P(p); mx.beginPath(); mx.arc(a, b, 12 + Math.sin(G.t * 6) * 5, 0, 7); mx.lineWidth = 5; mx.strokeStyle = '#ffe27a'; mx.stroke(); }
  }
  const mapPeek = e => { const r = mc.getBoundingClientRect(); peek = { x: clamp((e.clientX - r.left) / r.width, 0, 1) * M, y: (1 - clamp((e.clientY - r.top) / r.height, 0, 1)) * M }; }; mc.onpointerdown = e => { mc.setPointerCapture(e.pointerId); mapPeek(e); }; mc.onpointermove = e => { if (peek) mapPeek(e); }; mc.onpointerup = mc.onpointercancel = () => { peek = null; };
  /* Look around by dragging any empty part of the screen: the view goes the way the finger goes, as on the
     map, and returns to your hero when you let go. */
  { const hud = $('hud'); let drag = null;
    hud.addEventListener('pointerdown', e => { if (drag || !G || e.target.closest('button, canvas, #leftZone') || (e.pointerType === 'mouse' && e.button !== 0)) return; e.preventDefault(); audio(); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp, from: null }; hud.setPointerCapture(e.pointerId); });
    hud.addEventListener('pointermove', e => { if (!drag || drag.id !== e.pointerId) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.from) { if (Math.hypot(dx, dy) < 10) return; drag.from = View.focus; }
      const cx = app.clientWidth / 2, cy = app.clientHeight / 2, a = View.groundAt(cx, cy), b = View.groundAt(cx + dx, cy + dy); const k = 1.6 * panK; peek = { x: clamp(drag.from.x + (b.x - a.x) * k, 8, M - 8), y: clamp(drag.from.y + (b.y - a.y) * k, 8, M - 8) }; });
    const end = e => { if (!drag || drag.id !== e.pointerId) return; if (drag.from) peek = null; else if (e.type === 'pointerup' && e.timeStamp - drag.at < 350) tapAt(e); drag = null; }; hud.addEventListener('pointerup', end); hud.addEventListener('pointercancel', end);
  }

  /* ---------- Messages ---------- */
  let tipT = 0; function tip(t) { $('tip').textContent = t; $('tip').classList.add('on'); clearTimeout(tipT); tipT = setTimeout(() => $('tip').classList.remove('on'), 1100); }
  function say(txt, cls, sm, a, b) { const d = document.createElement('div'); d.className = 'say ' + (cls || '') + (sm ? ' sm' : ''); if (a) d.append(face(a)); const t = document.createElement('span'); t.textContent = txt; d.append(t); if (b) d.append(face(b)); const B = $('banner'); while (B.children.length > 1) B.firstChild.remove(); B.append(d); setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 240); }, sm ? 1900 : 2600); }
  const COACH = () => [matchMedia('(pointer:coarse)').matches ? 'Drag anywhere on the left side to walk.' : 'Walk with W A S D.', me.slot === 'jungle' ? 'You are the jungler. Hunt the dots between the lanes on the map. Your Smite spell hits them hard.' : `Head for the ${{ top: 'top', mid: 'middle', bot: 'bottom' }[me.ai.lane]} lane. It is pulsing on the map.`, 'Hold the red button to attack. Last hits on minions pay the most gold. Their bar turns yellow when one hit will do.', 'Tap a skill to auto-aim, or drag it to aim yourself.', 'Tap the dark box under your gold to buy the next suggested item.'];
  let coachT = 0; function coach() { clearTimeout(coachT); if (coachI >= 5 || screen !== 'play') { $('coach').textContent = ''; if (coachI >= 5) store.set('coached', true); return; } const L = COACH(); $('coach').textContent = L[Math.floor(coachI)]; replay($('coach')); if (coachI !== 0) coachT = setTimeout(nextCoach, coachI === 3 ? 14000 : 7500); } function nextCoach() { coachI = Math.floor(coachI) + 1; if (G) coach(); }

  /* What took you down: the last hit's owner, then the three biggest sources of harm. */
  function recap(el, R) {
    el.replaceChildren(); if (!R) return; const head = document.createElement('p'); head.textContent = 'Taken down by ' + R.by.name; el.append(head);
    for (const r of R.rows) { const li = document.createElement('p'); li.className = 'hurt'; li.append(r.hero ? face(r.hero) : document.createElement('i')); li.insertAdjacentHTML('beforeend', `<span><b>${esc(r.name)}</b> ${esc(r.what)}</span><em>${r.a.toLocaleString('en-US')}</em>`); el.append(li); }
  }

  /* ---------- Per-frame interface updates ---------- */
  let hudT = 0; const set = (el, v) => { if (el._v !== v) { el._v = v; el.textContent = v; } };
  function hud() {
    HUD.update(G, me); set($('gold'), Math.floor(me.gold).toLocaleString('en-US')); set(document.querySelector('#score .a'), String(G.kills[me.team])); set(document.querySelector('#score .e'), String(G.kills[1 - me.team])); set($('clock'), clock(G.t)); set($('kda'), `${me.k} / ${me.de} / ${me.as_}`);
    for (const id in PB) { const p = PB[id]; if (p.si < 0) { if (id === 'atk') continue; continue; } const i = p.si, cd = i === 4 ? me.cdH : i === 3 ? me.cdS : me.cd[i], max = i >= 3 ? p.s.cd : (p.s.cd - p.s.cdL * Math.max(0, me.sk[i] - 1)) * (1 - me.cdr), un = i < 3 && !me.sk[i], up = i < 3 && me.pts > 0 && me.sk[i] < G.maxSk(me, i); const nm = i < 3 && !un && me.mana < p.s.mp; p.cd.hidden = !(cd > 0); if (cd > 0) { p.cd.style.setProperty('--q', (100 - cd / max * 100).toFixed(0) + '%'); set(p.cd, cd >= 1 ? String(Math.ceil(cd)) : cd.toFixed(1)); } p.b.classList.toggle('off', un); p.b.classList.toggle('nomana', nm); if (p.pips) set(p.pips, un ? (i === 2 && me.lvl < 4 ? 'Lv 4' : '0') : me.sk[i] + ' / ' + (i === 2 ? 3 : 6)); const u = p.b.querySelector('.up'); if (up && !u) p.b.insertAdjacentHTML('beforeend', '<i class="up" role="button" aria-label="Level up skill"></i>'); else if (!up && u) u.remove(); }
    const nx = G.nextItem(me), q = $('quick'); if (nx && G.price(me, nx) <= me.gold) { if (q.hidden) q.hidden = false; if (q._v !== nx) { q._v = nx; q.innerHTML = art(nx); q.setAttribute('aria-label', `Buy ${ITEMS[nx].n}`); } } else q.hidden = true; const d = $('dead'); d.hidden = !me.dead; if (me.dead) { set(d.querySelector('b'), 'Back in ' + Math.ceil(me.resp)); if (d._recap !== me.recap) { d._recap = me.recap; recap(d.querySelector('div'), me.recap); } } const r = $('recall'); r.hidden = !me.recall; if (me.recall) r.querySelector('i').style.setProperty('--q', (100 - me.recall / 5 * 100) + '%');
  }
  function events() {
    for (const e of G.ev) {
      View.handle(e); CombatAudio.handle(e);
      if (e.k === 'say') { const mine = e.team === me.team; say(e.txt, e.team === 2 ? '' : mine ? 'a' : 'e', false, e.a && G.byId.get(e.a)?.hero, e.b && G.byId.get(e.b)?.hero); if (!e.v || !Sound.volume('voice')) play(e.team === 2 || mine ? 'horn' : 'bad'); } else if (e.k === 'kill') { const a = G.byId.get(e.a), b = G.byId.get(e.b); if (b === me) play('defeated'); else if (a === me) play('takedown'); if (!G.ev.some(x => x.k === 'say' && x.b === e.b)) say(a ? 'took down' : 'was taken by ' + (e.by === 'minion' ? 'minions' : e.by === 'turret' ? 'a turret' : 'the wild'), b.team === me.team ? 'e' : 'a', true, a ? a.hero : b.hero, a ? b.hero : null); }
      else if (e.k === 'ping') { if (e.team === me.team) { pings.push({ x: e.x, y: e.y, until: G.t + 2 }); play('tap'); } } else if (e.k === 'tip') tip(e.txt); else if (e.k === 'num' && e.c === 'gold') play('gold'); else if (e.k === 'num' && e.c === 'heal' && e.id === me.id && e.s !== undefined) play('heal', .6); else if (e.k === 'lvl' && e.id === me.id) play('lvl', .8); else if (e.k === 'over') { G.input.atk = null; ending(); }
    } G.ev.length = 0;
  }

  /* ---------- Main loop ---------- */
  let judge = null, fpsN = 0, fpsT = 0;
  function loop(now) {
    requestAnimationFrame(loop); const raw = (now - last) / 1000 || .016, dt = Math.min(.1, raw); last = now;
    fpsN++; fpsT += raw; if (fpsT >= .5) { set($('fps'), `${Math.round(fpsN / fpsT)} fps, ${GFX.tier[0].toUpperCase() + GFX.tier.slice(1)}`); fpsN = fpsT = 0; }
    if (screen === 'lobby' || screen === 'versus') { if (screen === 'lobby') { const W = app.clientWidth, H = app.clientHeight, open = !$('sheet').hidden && $('sheet').classList.contains('side'), right = open ? $('sheet').offsetLeft : $('side').offsetLeft, left = W > H ? W * .18 : 0, box = { x: left, y: 48, width: Math.max(120, right - left), height: H - 88 }, key = [box.x, box.width, H].map(Math.round).join(); if (key !== stage) { stage = key; app.style.setProperty('--stx', box.x + 'px'); app.style.setProperty('--stw', box.width + 'px'); } Lobby.tick(dt); View.lobbyFrame(dt, useModel() && box, spin); } return; }
    if (!G) return; if (!paused) { acc += dt; let n = 0; while (acc >= STEP && n++ < 5) { G.update(); acc -= STEP; } if (acc > STEP) acc = 0; events(); if (!G) return; }
    if (held) guideNow(held.hot); CombatAudio.update(View.focus.x, View.focus.y); View.frame(paused ? 0 : dt, Math.min(1, acc / STEP), peek || (me.dead ? (G.heroes.find(h => h.id === (me.lastBy && me.lastBy.id) && !h.dead && h.seen[me.team]) && me.resp > me.respM - 2.5 ? { x: me.x, y: me.y } : { x: me.x, y: me.y }) : null)); hudT += dt; if (hudT > .1) { hudT = 0; hud(); drawMap(); if (sheetTick) sheetTick(); }
    if (autoQ && !paused && G.t > 3) { if (!judge) judge = autoQuality(GFX.tier); const t = judge.frame(raw); if (t) View.setTier(t); }
  }
  addEventListener('resize', () => View.resize()); new ResizeObserver(() => View.resize()).observe(app);
  document.addEventListener('visibilitychange', () => { if (document.hidden && screen === 'play' && G && !G.over && $('pop').hidden) $('menuBtn').click(); });
  document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('dblclick', e => e.preventDefault());

  let autoQ = true, lastQ = null;
  function boot() {
    if (!window.THREE) { $('loadTxt').textContent = 'The 3D library could not load. Check your connection and reload.'; return; }
    try { View.init($('gl'), $('ov')); applyPrefs(); } catch (e) { $('loadTxt').textContent = 'This browser cannot draw 3D graphics, which the game needs.'; return; }
    /* Every save is also offered to the player's account, when they have one. */
    const metaStore = { get: store.get, set(k, v) { store.set(k, v); if (k === 'meta') Account.changed(); } };
    Meta.init(metaStore); Scene.init($('scene')); faces = View.portraits();
    /* The chosen champion's model comes first and the others follow in the background; on a slow line the built-in ones stand in until theirs arrive. */
    const sculpt = Sculpts.load([pick]); let open = false; const arrived = id => { if (open && screen === 'lobby' && shown() === id) lobby(); }; sculpt.then(() => { arrived(pick); return Sculpts.rest(arrived); });
    Promise.all([paintedFaces(), soon(sculpt)]).then(() => {
      open = true;
      Lobby.init({ openSheet, closeAll, art, esc, clock, play, unlock: audio, watch: f => begin(f),
        get pick() { return pick; }, setPick(id) { pick = id; store.set('hero', id); lobby(); }, preview(hero, series) { pv = hero ? { hero, series } : null; lobby(); },
        get spell() { return mySpell(); }, setSpell(v) { spell = v; store.set('spell', v); }, get mode() { return mode; }, setMode(v) { mode = v; store.set('mode', v); Lobby.render(); }, get diff() { return diff; }, setDiff(v) { diff = v; store.set('diff', v); },
        /* Google refuses to sign anyone in inside a frame, so the whole window goes. */
        signIn: () => Account.signIn(new URL('./', location.href).href, url => (window.frameElement ? window.parent : window).location.assign(url)) });
      Account.start({ store, meta: Meta, metaStore, onChange: () => Lobby.account() });
      show('lobby'); lobby(); requestAnimationFrame(loop); $('loadTxt').hidden = true; $('enter').hidden = false; $('load').classList.add('ready'); setTimeout(() => View.terrain(), 400); });
  }
  /* The launch screen waits for a tap, which is also what lets the browser play sound. */
  function enter() { if (entered || !$('load').classList.contains('ready')) return; entered = true; audio(); play('launch'); Sound.music('lobby'); $('load').classList.add('off'); }
  $('load').onclick = enter;
  window.LB = { get G() { return G; }, begin, enter, set mode(m) { mode = m; Lobby.render(); }, watch: f => begin(f), View, openShop, openScore, set diff(d) { diff = d; }, set pick(p) { pick = p; lobby(); }, skipCoach() { coachI = 99; coach(); } };
  setTimeout(boot, 30);
}
