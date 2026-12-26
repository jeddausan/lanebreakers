/* Lanebreakers - the parts of the match HUD that only report: the turret counts beside the score and
   the trim on the joystick. Reads the match, never changes it. */
'use strict';
const HUD = (() => {
  const $ = id => document.getElementById(id);
  let made = false, T = {}, towers = [0, 0];
  const set = (el, v) => { if (el._v !== v) { el._v = v; el.textContent = v; } };

  function make() {
    if (made) return; made = true;
    $('score').insertAdjacentHTML('beforeend', ['a', 'e'].map(s => `<span class="towers ${s}" title="Turrets destroyed">${icon('tower')}<em>0</em></span>`).join('') + '<i class="hex" aria-hidden="true"></i>');
    T = { a: document.querySelector('#score .towers.a em'), e: document.querySelector('#score .towers.e em') };
    $('stick').insertAdjacentHTML('beforeend', '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="33"/>' + [0, 90, 180, 270].map(a => `<path d="M44 12l6-7 6 7" transform="rotate(${a} 50 50)"/>`).join('') + '</svg>');
  }

  /* VICTORY or DEFEAT across the screen. Calls done() after the show, or at once on a tap. */
  const CREST = {
    win: '<path class="a" d="M14 66l-6-44 24 18L48 8l16 32 24-18-6 44z"/><path class="b" d="M16 72h64v12H16z"/><path class="c" d="M48 40l9 14-9 14-9-14z"/>',
    lose: '<path class="a" d="M12 12h32l-8 22 12 12-10 16 6 26C26 78 12 62 12 40z"/><path class="a" d="M52 12h32v28c0 22-14 38-32 48l-4-24 12-18-14-12z"/>'
  };
  function finale(win, sub, done) {
    $('finale')?.remove(); const el = document.createElement('div'); el.id = 'finale'; el.className = win ? 'win' : 'lose'; el.setAttribute('role', 'status');
    const word = win ? 'VICTORY' : 'DEFEAT';
    el.innerHTML = '<i class="rays"></i><i class="flash"></i>' + Array.from({ length: 36 }, (_, i) => `<i class="mote" style="--x:${(i * 37 + 11) % 100}%;--d:${(i * 53) % 900}ms;--s:${3 + i * 7 % 6}px;--w:${(i * 29) % 80 - 40}px"></i>`).join('') +
      `<svg class="crest" viewBox="0 0 96 96" aria-hidden="true">${CREST[win ? 'win' : 'lose']}</svg><h2 aria-label="${word}">${[...word].map((c, i) => `<span style="--i:${i}" aria-hidden="true">${c}</span>`).join('')}</h2><p></p><small>Tap to continue</small>`;
    el.querySelector('p').textContent = sub; $('hud').append(el);
    let gone = false; const go = () => { if (gone || !el.isConnected) return; gone = true; el.classList.add('out'); setTimeout(() => el.remove(), 300); done(); };
    /* a short guard, so a thumb already pressing a skill does not skip the show */
    setTimeout(() => el.addEventListener('pointerdown', go), 600); setTimeout(go, 3400);
  }

  function start(G, me) {
    make(); $('finale')?.remove(); $('hud').classList.remove('ending');
    towers = [0, 1].map(t => G.units.filter(u => u.kind === 'turret' && u.team === t).length);
  }

  function update(G, me) {
    if (!made || !me) return;
    const up = [0, 0]; for (const u of G.units) if (u.kind === 'turret' && !u.dead) up[u.team]++;
    set(T.a, String(towers[1 - me.team] - up[1 - me.team])); set(T.e, String(towers[me.team] - up[me.team]));
  }
  return { start, update, finale };
})();
globalThis.HUD = HUD;
