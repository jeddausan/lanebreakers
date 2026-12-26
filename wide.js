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
    if (root) (turned ? [r, b, l, t] : [t, r, b, l]).forEach((v, i) => root.style.setProperty(['--st', '--sr', '--sb', '--sl'][i], v));
  }
  frame.addEventListener('load', fit); addEventListener('resize', fit); addEventListener('orientationchange', fit);
  fit(); frame.src = 'index.html';
})();
