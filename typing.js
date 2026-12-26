/* Lanebreakers - a keyboard drawn by the game, for a phone held sideways while its screen stays upright
   (an iPhone with rotation lock, or any phone the page could not turn). A web page cannot turn the phone's own
   keyboard, so it would come up across the picture. When the phone turns by itself, its own keyboard is used.
   wide.js marks the page with data-turned while it is drawing the game sideways. */
'use strict';
const Typing = (() => {
  const TEXT = 'input:not([type]),input[type=text],textarea';
  const PAGES = { abc: ['qwertyuiop', 'asdfghjkl', '⇧zxcvbnm⌫'], num: ['1234567890', '-/:()&@"_', ".,?!';#+⌫"] };
  let el = null, id = '', page = 'abc', shift = false, wait = 0;
  const turned = () => document.documentElement.hasAttribute('data-turned');
  const isText = t => !!(t && t.matches && t.matches(TEXT));
  const field = () => id ? document.getElementById(id) : null;
  /* A read-only field never calls up the phone's keyboard. */
  function own(f) { f.readOnly = turned(); if (turned()) f.setAttribute('inputmode', 'none'); else f.removeAttribute('inputmode'); }

  const key = (k, label, cls = '') => `<button type="button" tabindex="-1" data-k="${k}" class="${cls}">${label}</button>`;
  function build() {
    const names = { '⇧': 'shift', '⌫': 'del' };
    el.innerHTML = PAGES[page].map(r => `<div>${[...r].map(c => names[c] ? key(names[c], c, 'w') : key(c === '"' ? '&quot;' : c, c)).join('')}</div>`).join('') +
      `<div>${key('page', page === 'abc' ? '123' : 'ABC', 'w')}${key(' ', 'space', 'space')}${key('done', id === 'chatIn' ? 'Send' : 'Done', 'w go')}</div>`;
    cases();
  }
  /* A capital first, as on a phone. */
  const capital = () => page === 'abc' && (shift || !(field() && field().value));
  function cases() {
    const up = capital(), s = el.querySelector('[data-k="shift"]');
    for (const b of el.querySelectorAll('button')) if (/^[a-z]$/.test(b.dataset.k)) b.textContent = up ? b.dataset.k.toUpperCase() : b.dataset.k;
    if (s) s.setAttribute('aria-pressed', up);
  }

  function open(f) {
    if (!turned() || !f.id) return;
    own(f); if (id !== f.id || el.hidden) { id = f.id; page = 'abc'; shift = false; build(); }
    el.hidden = false; const app = document.getElementById('app'); app.classList.add('typing'); app.style.setProperty('--kbh', el.offsetHeight + 'px'); reveal(f);
  }
  /* The panel is now shorter: keep the field being typed in above the keyboard, and the end of a long line in view. */
  function reveal(f) {
    const b = f.closest('.body'); if (b) { const over = f.getBoundingClientRect().bottom - b.getBoundingClientRect().bottom + 8; if (over > 0) b.scrollTop += over; }
    f.scrollLeft = f.scrollWidth;
  }
  function close() { stop(); if (!el || el.hidden) return; el.hidden = true; id = ''; document.getElementById('app').classList.remove('typing'); }

  function press(k) {
    const f = field(); if (!f) return close();
    if (k === 'shift') { shift = !shift; return cases(); }
    if (k === 'page') { page = page === 'abc' ? 'num' : 'abc'; return build(); }
    const before = f.value;
    if (k === 'del') f.value = [...before].slice(0, -1).join('');
    else { const c = capital() ? k.toUpperCase() : k; if (before.length < (f.maxLength > 0 ? f.maxLength : 200)) f.value += c; shift = false; }
    if (f.value !== before) f.dispatchEvent(new Event('input', { bubbles: true }));
    cases(); reveal(f);
  }
  function done() {
    const f = field(); if (!f || f.id !== 'chatIn') return close();
    f.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
  }
  function stop() { clearTimeout(wait); wait = 0; if (el) for (const b of el.querySelectorAll('.down')) b.classList.remove('down'); }

  function init() {
    el = document.createElement('div'); el.id = 'keys'; el.hidden = true; el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Keyboard'); document.getElementById('app').append(el);
    /* Letters land as the finger does, so fast two-thumb typing works; holding delete repeats. */
    el.addEventListener('pointerdown', e => {
      const b = e.target.closest('button'); e.preventDefault(); if (!b || b.dataset.k === 'done') return;
      stop(); b.classList.add('down'); const k = b.dataset.k; press(k);
      if (k === 'del') { const again = ms => { wait = setTimeout(() => { press('del'); again(80); }, ms); }; again(400); }
    });
    for (const n of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(n, stop);
    el.addEventListener('click', e => { if (e.target.closest('[data-k="done"]')) done(); });
    document.addEventListener('pointerdown', e => { if (isText(e.target)) own(e.target); }, true);
    document.addEventListener('focusin', e => { if (isText(e.target)) { own(e.target); open(e.target); } });
    /* A tap anywhere else puts it away, before whatever was tapped does its own work. */
    document.addEventListener('click', e => { if (isText(e.target)) open(e.target); else if (!el.contains(e.target)) close(); }, true);
    /* Fields that appear while turned are made ready before the first tap reaches them. */
    const ready = () => { for (const f of document.querySelectorAll(TEXT)) own(f); };
    new MutationObserver(ready).observe(document.getElementById('app'), { childList: true, subtree: true });
    /* The frame keeps its size when the phone turns, so watch the mark instead of the window. */
    new MutationObserver(() => { if (!turned()) close(); ready(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-turned'] });
  }
  /* For code that moves to a field itself. */
  function focus(f) { own(f); f.focus(); }
  init();
  return { focus };
})();
