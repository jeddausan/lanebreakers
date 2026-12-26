/* Lanebreakers - landscape is forced on mobile phones. A web page cannot turn the phone (iPhones refuse), so
   wide.html runs the game in a frame as long as the screen's long side, drawn sideways whenever the phone is
   upright. Inside the frame touches, sizes and media queries are those of an ordinary landscape screen. */
(() => {
  if (!matchMedia('(pointer:coarse)').matches || Math.min(screen.width, screen.height) >= 600) { location.replace('./'); return; }
  const frame = document.querySelector('iframe'), safe = document.getElementById('safe');
  function fit() {
    const W = innerWidth, H = innerHeight, turned = H > W;
    frame.style.width = (turned ? H : W) + 'px'; frame.style.height = (turned ? W : H) + 'px';
    frame.style.transform = turned ? `translateX(${W}px) rotate(90deg)` : 'none';
    /* The frame cannot see the notch, so hand it the safe areas, turned along with the picture. */
    const s = getComputedStyle(safe), t = s.paddingTop, r = s.paddingRight, b = s.paddingBottom, l = s.paddingLeft, root = frame.contentDocument?.documentElement;
    /* Tells typing.js that the phone's own keyboard would come up across the picture. */
    root?.toggleAttribute('data-turned', turned);
    /* Tall phones have rounded corners that the insets do not fully cover, so keep a little room at least. */
    const rounded = Math.max(screen.width, screen.height) / Math.min(screen.width, screen.height) >= 2, least = rounded ? [4, 20, 4, 20] : [0, 0, 0, 0];
    if (root) (turned ? [r, b, l, t] : [t, r, b, l]).forEach((v, i) => root.style.setProperty(['--st', '--sr', '--sb', '--sl'][i], Math.max(least[i], parseFloat(v) || 0) + 'px'));
  }
  frame.addEventListener('load', fit); addEventListener('resize', fit); addEventListener('orientationchange', fit); addEventListener('pageshow', fit);
  if (window.visualViewport) visualViewport.addEventListener('resize', fit);
  /* An iPhone opened from the home screen reports its size and notch a moment late. */
  for (const ms of [300, 1200]) setTimeout(fit, ms);
  /* Android can turn the screen itself: at once when installed, or from the first tap in a browser. iPhones refuse both,
     which is why the frame above draws the game sideways. */
  const turn = () => { const p = screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape'); if (p && p.catch) p.catch(() => {}); };
  turn();
  frame.addEventListener('load', () => {
    if (!/Android/i.test(navigator.userAgent) || !frame.contentDocument) return;
    frame.contentDocument.addEventListener('pointerup', () => {
      if (document.fullscreenElement) return turn();
      const p = document.documentElement.requestFullscreen && document.documentElement.requestFullscreen({ navigationUI: 'hide' }); if (p && p.then) p.then(turn, () => {});
    }, { once: true });
  });
  /* Google sends a sign-in code back to the address of the whole page: hand it to the game, then tidy the address. */
  fit(); frame.src = 'index.html' + location.search + location.hash; if (location.search || location.hash) history.replaceState(null, '', location.pathname);
})();
