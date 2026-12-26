/* Lanebreakers - painted art for every ability, battle spell and item.
   art/icons.webp is Jed's icon sheet cut into 80 px tiles, 9 to a row, in the order of the names below.
   Tallow's abilities are not on the sheet, so they are still drawn here. */
'use strict';
const ART = (() => {
  const SHEET = ["Living rock", "Fault line", "Granite skin", "Mountainfall", "Afterglow", "Lantern bolt", "Kindle", "Long dawn", "Grudge", "Wide cleave", "Shoulder rush", "Red hour", "Barbed", "Harpoon", "Tide sweep", "Headhunter", "Exposed", "Cut through", "Knife fan", "Eclipse step", "Tailwind", "Gust blade", "Vanish", "Thousand cuts", "Smoulder", "Cinder orb", "Flashpoint", "Falling sun", "Rimebound", "Ice lance", "Glacier step", "Whiteout", "Fourth round", "Slug shot", "Quickstep", "Full barrel", "Steady aim", "Split arrows", "Briar snare", "Skyfall arrow", "Blink", "Smite", "Mend", "Finisher", "Sprint", "Shake off", "Bulwark", "blade", "grip", "keen", "fang", "spark", "bead", "vest", "cloth", "ruby", "boots", "swiftboots", "ironboots", "wardboots", "sageboots", "cleaver", "widow", "repeater", "giant", "marrow", "lastword", "warpath", "conduit", "comet", "prism", "frosttome", "everburn", "leechroot", "bell", "bramble", "oath", "stillwater", "titan", "crest", "dawn"];
  const at_ = {}; SHEET.forEach((k, i) => at_[k] = `${i % 9 * 80} ${Math.floor(i / 9) * 80} 80 80`);

  /* A layer is a filled path, or a stroked one when given a width. */
  const F = (d, c, o = 1) => `<path d="${d}" fill="${c}" opacity="${o}"/>`;
  const S = (d, c, w = 3, o = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`;
  const O = (x, y, r, c, o = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="${o}"/>`;
  const star = (x, y, r, c, n = 4, inner = .32) => { let d = ''; for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI - Math.PI / 2, q = i % 2 ? r * inner : r; d += (i ? 'L' : 'M') + (x + Math.cos(a) * q).toFixed(1) + ' ' + (y + Math.sin(a) * q).toFixed(1); } return F(d + 'z', c); };

  /* [dark background, light background, drawing] */
  const D = {
    'Dust Trail': ['#2a1a0e', '#8a5a2a', O(16, 33, 6, '#ffc35a') + O(13, 22, 3, '#ffc35a') + O(20, 21, 2.6, '#ffc35a') + O(32, 19, 6, '#ffe29a') + O(29, 8, 3, '#ffe29a') + O(36, 8, 2.6, '#ffe29a') + S('M6 43c10-2 16 1 26-4', '#d9822b', 2, .7)],
    'Survey Line': ['#2b2010', '#a9743a', S('M5 40L43 9', '#fff6d8', 3.4) + O(6, 39, 5, '#c8a04a') + O(42, 10, 5, '#c8a04a') + star(24, 25, 9, '#ffd45c', 4, .25) + S('M14 16l6 5M29 34l6 5', '#fff6d8', 2.4, .6)],
    'Quarry Flare': ['#3a1606', '#d9702a', S('M8 42c4-10 9-17 18-23', '#ffd9a0', 3, .7) + O(30, 16, 11, '#ff8a2a', .5) + O(30, 16, 6.5, '#ffd45c') + O(30, 16, 3, '#fff') + star(30, 16, 16, '#ffe7a8', 8, .3)],
    'Perimeter Claim': ['#1c2416', '#8a7a3a', S('M14 7h20l10 17-10 17H14L4 24z', '#ffd45c', 3.4) + F('M14 7h20l10 17-10 17H14L4 24z', '#ffd45c', .18) + S('M24 33V15M24 15l10 4-10 4', '#fff6d8', 3) + O(24, 34, 3, '#fff6d8')]
  };
  let n = 0;
  /* A framed tile: dark to light backdrop, the drawing, and a soft gloss. */
  function art(key) {
    if (at_[key]) return `<svg class="art" viewBox="${at_[key]}" aria-hidden="true"><image href="art/icons.webp" width="720" height="720"/></svg>`;
    const a = D[key]; if (!a) return ''; const id = 'art' + (++n);
    return `<svg class="art" viewBox="0 0 48 48" aria-hidden="true"><defs><radialGradient id="${id}" cx=".36" cy=".3" r=".85"><stop offset="0" stop-color="${a[1]}"/><stop offset="1" stop-color="${a[0]}"/></radialGradient></defs><rect width="48" height="48" fill="url(#${id})"/><g transform="translate(24 24) scale(.84) translate(-24 -23)"><g opacity=".4" transform="translate(1.4 2)" style="filter:brightness(0)">${a[2]}</g>${a[2]}</g><path d="M0 0h48v17C34 23 12 23 0 30z" fill="#fff" opacity=".1"/></svg>`;
  }
  art.has = k => !!(at_[k] || D[k]);
  return art;
})();
globalThis.art = ART;
