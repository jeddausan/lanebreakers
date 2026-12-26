/* Lanebreakers - painted art for every ability, battle spell and item, on a 48 x 48 grid. */
'use strict';
const ART = (() => {
  /* A layer is a filled path, or a stroked one when given a width. */
  const F = (d, c, o = 1) => `<path d="${d}" fill="${c}" opacity="${o}"/>`;
  const S = (d, c, w = 3, o = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`;
  const O = (x, y, r, c, o = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="${o}"/>`;
  const at = (x, y, k, body, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k}) translate(-24 -24)">${body}</g>`;

  /* Shared shapes */
  const sword = (steel, gold, shade = '#8fa0ad') => F('M38 6l4 4-20 22-6-6z', steel) + F('M42 10l-20 22-3-3z', shade) + F('M11 23l14 14-3 2-4-2-6 6-5-5 6-6-3-5z', gold) + O(8, 40, 3, gold);
  const dagger = (steel, gold) => F('M34 6l8 0 0 8-18 17-7-7z', steel) + F('M42 6l0 8-18 17-3-3z', '#7d8a9c') + S('M12 22l14 14', gold, 5) + S('M14 34l-7 7', '#4a2c1c', 6) + O(6, 42, 3, gold);
  const shield = (face, rim) => F('M24 4l17 6v13c0 11-7 18-17 22C14 41 7 34 7 23V10z', rim) + F('M24 9l12 5v10c0 8-5 13-12 16-7-3-12-8-12-16V14z', face) + F('M24 9v31c-7-3-12-8-12-16V14z', '#fff', .18);
  const boot = (leather, trim) => F('M15 6h15v20l11 6c2 2 2 8 0 10H12V26z', leather) + F('M12 38h29v4H12z', '#2a1a12') + F('M14 6h17v5H14z', trim) + S('M17 17h9M17 23h9', trim, 2);
  const gem = (a, b, c) => F('M14 8h20l9 12-19 22L5 20z', b) + F('M14 8l-9 12h12z', a) + F('M34 8l9 12H31z', c) + F('M17 20h14L24 42z', a, .7) + F('M14 8h20l-3 12H17z', '#fff', .35);
  const flame = (x, y, k) => at(x, y, k, F('M24 2c2 11 15 14 15 29a15 15 0 01-30 0c0-7 4-10 4-16 5 2 6 6 6 9 5-6 6-13 5-22z', '#ff6a12') + F('M24 18c1 7 9 8 9 18a9 9 0 01-18 0c0-4 2-6 3-9 2 2 3 4 3 5 3-3 4-8 3-14z', '#ffc23a') + F('M24 31c3 3 5 5 5 9a5 5 0 01-10 0c0-4 3-5 5-9z', '#fff6c2'));
  const snow = (x, y, k, c = '#eafaff') => at(x, y, k, [0, 60, 120].map(a => `<g transform="rotate(${a} 24 24)">${S('M24 4v40M18 8l6 6 6-6M18 40l6-6 6 6', c, 3.4)}</g>`).join('') + O(24, 24, 5, c));
  const heart = (x, y, k, a, b) => at(x, y, k, F('M24 43C11 33 4 26 4 17a11 11 0 0120-6 11 11 0 0120 6c0 9-7 16-20 26z', a) + F('M24 37C14 29 9 24 9 17a6 6 0 0111-3c-5 3-6 12 4 23z', b));
  const star = (x, y, r, c, n = 4, inner = .32) => { let d = ''; for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI - Math.PI / 2, q = i % 2 ? r * inner : r; d += (i ? 'L' : 'M') + (x + Math.cos(a) * q).toFixed(1) + ' ' + (y + Math.sin(a) * q).toFixed(1); } return F(d + 'z', c); };
  const arrow = (c, tip) => S('M6 42L32 16', c, 4) + F('M44 4l-4 17-13-13z', tip) + S('M6 34l8 8M10 30l8 8', tip, 3);
  const lines = c => S('M4 14h12M2 24h16M6 34h12', c, 3, .85);
  const bowShape = (wood, string) => S('M14 5c18 3 29 14 29 29', wood, 5) + S('M14 5L43 34', string, 1.6);
  const staff = (wood, head) => S('M9 42L31 18', wood, 5) + head;
  const book = (cover, page, mark) => F('M8 7h30a3 3 0 013 3v31H11a3 3 0 01-3-3z', cover) + F('M11 36h30v5H11z', page) + S('M14 7v29', '#000', 2, .25) + mark;
  const lamp = (frame, light) => S('M17 10a7 7 0 0114 0', frame, 3) + F('M14 12h20l-2 5H16z', frame) + F('M16 17h16l2 19H14z', light) + O(24, 27, 6, '#fff', .9) + S('M24 17v19', frame, 2) + F('M12 36h24l-3 6H15z', frame);
  const fang = (a, b) => F('M11 7c4 3 9 3 13 3s9 0 13-3c2 15-6 27-11 36-5-7-4-17-8-19-3 3-3 7-4 11C9 27 9 17 11 7z', a) + F('M37 7c2 15-6 27-11 36 2-11 6-23 4-32z', b);
  const vest = (a, b) => F('M15 5c3 6 15 6 18 0l10 6-5 10v22H10V21L5 11z', a) + F('M24 12v31H10V21L5 11l10-6c1 4 5 7 9 7z', b, .45) + S('M24 14v27', '#2a1a12', 2);

  /* [dark background, light background, drawing] */
  const D = {
    /* Gorrun */
    'Living rock': ['#4a3320', '#c98a3c', F('M8 34l6-18 12-8 13 8 3 17-9 9H15z', '#a89580') + F('M26 8l13 8 3 17-16-5z', '#7b6a58') + S('M19 20l6 8-3 9M25 28l9-3', '#ffb63c', 3)],
    'Fault line': ['#3b2312', '#d9822b', F('M2 36l12-6 8 4 10-10 14-4v28H2z', '#6b4a2c') + S('M6 40l12-7 3 5 8-14 6 2 9-18', '#ffdf7a', 4) + star(38, 9, 8, '#fff2b8')],
    'Granite skin': ['#3a3026', '#b7955c', shield('#9d8d79', '#e0b35a') + S('M17 18l7 6-4 8M24 24l8-4', '#ffd873', 2.6)],
    'Mountainfall': ['#4a1f10', '#e0802c', F('M11 4l27 2 4 17-12 10-18-5-5-13z', '#8d7a66') + F('M38 6l4 17-12 10-3-15z', '#66574a') + S('M5 43c6-7 12-9 19-9s13 2 19 9', '#ffd06a', 4) + S('M13 34l-7-3M35 34l7-3', '#ffd06a', 3)],
    /* Liora */
    'Afterglow': ['#6a4a10', '#f2b632', O(24, 24, 17, '#fff0a8', .35) + heart(24, 25, .72, '#fff7d6', '#ffd45c') + star(38, 10, 7, '#fff') + star(9, 36, 5, '#fff')],
    'Lantern bolt': ['#54300c', '#f0a92c', S('M3 40l14-13M5 29l9-8M17 44l9-10', '#ffe9a0', 3, .8) + O(30, 18, 13, '#ffd45c') + O(30, 18, 8, '#fff6c8') + star(30, 18, 17, '#fff', 4, .14)],
    'Kindle': ['#7a3a0c', '#f7c64a', S('M10 40c-6-12 0-20 6-22M38 40c6-12 0-20-6-22', '#fff3b0', 3) + heart(24, 23, .62, '#fff', '#ffcf5a') + S('M24 34v9M20 39h8', '#fff', 3)],
    'Long dawn': ['#8a3a1a', '#ffcf52', [...Array(9)].map((_, i) => { const a = Math.PI * (1 + i / 8); return S(`M${24 + Math.cos(a) * 16} ${33 + Math.sin(a) * 16}L${24 + Math.cos(a) * 24} ${33 + Math.sin(a) * 24}`, '#fff2b0', 3); }).join('') + F('M11 33a13 13 0 0126 0z', '#fff8d8') + S('M3 35h42M9 41h30', '#ffe08a', 3)],
    /* Drexa */
    'Grudge': ['#4a0f0c', '#d8432f', F('M12 22v-9a4 4 0 018-1 4 4 0 018-1 4 4 0 018 2 4 4 0 016 3v13c0 9-6 15-14 15S12 37 12 29z', '#e8b08a') + S('M20 12v11M28 11v12M36 14v10', '#8a3a24', 2) + F('M13 36h24v8H13z', '#7a1c14') + S('M5 8l6 6M43 6l-5 6M24 2v5', '#ffd06a', 3)],
    'Wide cleave': ['#3d0d0a', '#e0552f', S('M6 33C8 14 30 4 43 17', '#ffd9a0', 7, .55) + S('M9 31c3-13 20-22 32-13', '#fff', 2.5) + S('M10 42l22-22', '#7a4a2a', 4) + F('M28 12c10-2 14 6 11 14-3-6-9-9-15-8z', '#e6edf3')],
    'Shoulder rush': ['#4d130c', '#e86a2c', lines('#ffd9a0') + F('M20 10c14-2 24 8 24 14s-10 16-24 14l7-14z', '#c7d0d8') + F('M27 24l-7-14c14-2 24 8 24 14z', '#eef3f7') + S('M31 18l6 6-6 6', '#b52a18', 3.5)],
    'Red hour': ['#2a0306', '#c81e1e', O(24, 24, 18, '#ff5a2a', .4) + flame(24, 23, .92) + F('M15 25l7 3-6 2zM33 25l-7 3 6 2z', '#3a0306')],
    /* Tavrik */
    'Barbed': ['#0d3038', '#2f8f9e', S('M10 40L34 14', '#d6e4e6', 4) + F('M43 5l-4 16-12-12z', '#eef6f7') + F('M30 16l-11 1 7 6zM34 20l-1 11-6-7z', '#d6e4e6') + F('M14 8c4 6 6 8 6 11a6 6 0 01-12 0c0-3 2-5 6-11z', '#e8473a')],
    'Harpoon': ['#08252e', '#27798a', S('M3 45c10-2 6-10 14-14', '#c9a86a', 3) + S('M16 32l17-17', '#8a6238', 5) + F('M45 3l-5 18-5-6-8 3 3-8-6-5z', '#eef6f7')],
    'Tide sweep': ['#0a2c3c', '#2aa0ac', F('M3 37c2-20 17-31 33-27-10 1-12 9-7 13 4 3 9 0 9-4 7 8 5 21-7 27-10 5-22 1-28-9z', '#c8f4f4') + F('M10 37c2-11 9-17 17-18-4 6-1 13 7 13-6 8-17 11-24 5z', '#4cc4d0') + O(41, 9, 3, '#fff') + O(35, 4, 2, '#fff')],
    'Headhunter': ['#14141c', '#2b7686', S('M24 2v10M24 36v10M2 24h10M36 24h10', '#ff6a4a', 3.4) + F('M24 9a13 13 0 00-8 23v7h16v-7A13 13 0 0024 9z', '#eee7d8') + O(19, 23, 4, '#14141c') + O(29, 23, 4, '#14141c') + F('M24 27l3 5h-6z', '#14141c')],
    /* Sable */
    'Exposed': ['#1b1035', '#6a4bb5', F('M2 24c6-10 13-15 22-15s16 5 22 15c-6 10-13 15-22 15S8 34 2 24z', '#e7deff') + O(24, 24, 10, '#7b4fe0') + F('M24 15c3 5 3 13 0 18-3-5-3-13 0-18z', '#12082a') + O(28, 20, 2.4, '#fff')],
    'Cut through': ['#160d30', '#5c3fae', S('M3 40L30 13', '#c9b6ff', 8, .35) + S('M8 44L26 26', '#c9b6ff', 3, .7) + at(28, 20, .8, dagger('#eef0fb', '#a98cff')) + S('M6 12l36 26', '#fff', 1.6)],
    'Knife fan': ['#1a0f38', '#7350c8', [-58, -29, 0, 29, 58].map(a => `<g transform="rotate(${a} 24 42)">${F('M24 5l3.5 10-1.5 15h-4l-1.5-15z', '#eef0fb') + S('M20 31h8M24 31v7', '#b79cff', 2.6)}</g>`).join('') + O(24, 42, 4, '#d9c8ff')],
    'Eclipse step': ['#07030f', '#4a2f92', O(24, 24, 18, '#b99aff', .35) + O(24, 24, 14, '#f0e8ff') + O(29, 20, 13, '#150a2c') + at(19, 30, .55, dagger('#fff', '#a98cff')) + star(40, 39, 6, '#fff')],
    /* Kiri */
    'Tailwind': ['#0c3a2c', '#3fae7a', S('M4 18h24a6 6 0 10-6-7M4 26h34a6 6 0 11-6 7M4 34h17a5 5 0 11-4 7', '#e9fff4', 3.6) + F('M7 7c7-2 11 1 12 5-6 1-10-1-12-5z', '#a8f5cf')],
    'Gust blade': ['#093526', '#35a06c', F('M6 8c24-2 36 14 34 34-4-17-14-27-34-34z', '#eafff5') + F('M5 19c17 0 25 9 25 23-5-11-12-18-25-23z', '#a8f5cf') + S('M6 31c9 2 13 6 13 13', '#d4ffe8', 3)],
    'Vanish': ['#0a2a24', '#2e8a6a', F('M24 6c8 0 11 6 11 12l8 26H5l8-26c0-6 3-12 11-12z', '#cfeee0', .3) + S('M24 6c8 0 11 6 11 12l8 26H5l8-26c0-6 3-12 11-12z', '#eafff5', 2.4) + O(19, 19, 2.8, '#eafff5') + O(29, 19, 2.8, '#eafff5') + S('M2 30h9M37 26h9M4 39h10M34 37h10', '#a8f5cf', 2.6, .9)],
    'Thousand cuts': ['#06261c', '#2fae7c', [0, 1, 2, 3, 4, 5].map(i => `<g transform="rotate(${i * 60} 24 24)">${F('M26 3c11 3 16 11 15 19-4-9-10-14-18-15z', '#eafff5')}</g>`).join('') + S('M13 13l22 22M35 13L13 35', '#a8f5cf', 3) + O(24, 24, 4, '#fff')],
    /* Ignara */
    'Smoulder': ['#3a0d06', '#c4471a', flame(24, 20, .72) + F('M8 38c6-6 26-6 32 0l-3 6H11z', '#2a0d08') + O(16, 39, 2.4, '#ff8a2a') + O(27, 41, 2, '#ffc23a') + O(34, 38, 1.8, '#ff8a2a')],
    'Cinder orb': ['#400f04', '#e0601a', S('M3 42l16-15M4 30l10-8M18 45l9-10', '#ffb03a', 4, .85) + O(30, 19, 14, '#ff6a12') + O(31, 18, 9, '#ffc23a') + O(33, 16, 4.5, '#fff6c2')],
    'Flashpoint': ['#4a0a05', '#e8531a', star(24, 24, 23, '#ffb01f', 9, .5) + star(24, 24, 15, '#ffe25a', 7, .5) + O(24, 24, 6, '#fff')],
    'Falling sun': ['#2b0538', '#d6461a', S('M2 4l19 17M14 2l12 13M2 18l13 11', '#ffb43a', 4.5) + O(29, 29, 15, '#ff7a12') + O(30, 28, 10, '#ffcf3a') + O(32, 26, 5, '#fff8d0') + S('M4 45h40', '#ff9a3a', 3)],
    /* Nivara */
    'Rimebound': ['#0d2c50', '#4aa3e0', snow(24, 24, .86)],
    'Ice lance': ['#0a2548', '#3f95d6', S('M3 45l13-13M3 35l7-7M13 45l7-7', '#bfe9ff', 3, .8) + F('M45 3L32 30 14 36l6-18z', '#cdeeff') + F('M45 3L32 30l-6-8z', '#8fd4ff') + F('M45 3L20 18l6 4z', '#fff')],
    'Glacier step': ['#0b2244', '#5bb4ea', F('M3 43l8-17 6 8 5-15 8 19 4-7 11 12z', '#bfe9ff') + F('M22 19l8 19-9 5z', '#7fc8f5') + S('M8 17c8-13 24-13 32-2', '#fff', 3.4) + F('M45 20l-12-2 9-9z', '#fff')],
    'Whiteout': ['#16335c', '#8cc8f0', S('M5 15c10-9 29-9 38 2M3 27c12 9 30 9 42-2M9 39c9 6 22 5 29-2', '#fff', 3.6, .75) + snow(17, 21, .32) + snow(32, 29, .42) + snow(31, 11, .2)],
    /* Rafe */
    'Fourth round': ['#2e1808', '#a8672c', [0, 1, 2, 3, 4, 5].map(i => { const a = i * Math.PI / 3 - Math.PI / 2; return O(24 + Math.cos(a) * 12, 24 + Math.sin(a) * 12, 5.4, i === 3 ? '#ffd23a' : '#d9c6a8'); }).join('') + O(24, 24, 4, '#d9c6a8') + S('M24 3a21 21 0 110 42 21 21 0 010-42', '#8a8f98', 2.6) + star(24, 36, 8, '#fff6c2')],
    'Slug shot': ['#2a1606', '#c07a2a', lines('#ffe0a0') + F('M17 16h16c8 0 13 5 13 8s-5 8-13 8H17z', '#ffcf4a') + F('M17 16h7v16h-7z', '#a8672c') + F('M30 16h3c8 0 13 5 13 8H30z', '#fff0b0')],
    'Quickstep': ['#331a08', '#b9712e', lines('#ffe9c0') + at(29, 23, .82, boot('#8a5226', '#ffd27a')) + S('M14 44h30', '#ffd9a0', 2.6, .8)],
    'Full barrel': ['#3a1204', '#d86a1e', [-34, 0, 34].map(a => `<g transform="rotate(${a} 8 40)">${F('M28 34h9c4 0 7 3 7 6s-3 6-7 6h-9z', '#ffcf4a') + S('M12 40h12', '#fff0b0', 3, .8)}</g>`).join('') + star(9, 39, 10, '#fff6c2', 6, .45)],
    /* Wrenna */
    'Steady aim': ['#1c2a0a', '#7c9b2e', S('M24 7a17 17 0 110 34 17 17 0 010-34', '#eaffb8', 3.2) + S('M24 15a9 9 0 110 18 9 9 0 010-18', '#eaffb8', 2.4) + S('M24 2v12M24 34v12M2 24h12M34 24h12', '#fff', 2.6) + O(24, 24, 3.4, '#ff6a4a')],
    'Split arrows': ['#1f2e0c', '#8aac32', [-36, 0, 36].map(a => `<g transform="rotate(${a} 24 44)">${S('M24 40V13', '#e9d9b0', 3) + F('M24 2l6 13H18z', '#f4f7e8') + S('M24 34l-5 6M24 34l5 6', '#c8ee6a', 2.6)}</g>`).join('')],
    'Briar snare': ['#152205', '#5f7d1e', S('M24 8c22 0 22 32 0 32S2 8 24 8', '#9ac23a', 4) + F('M8 12l8 3-6 6zM40 12l-8 3 6 6zM8 36l8-3-6-6zM40 36l-8-3 6-6zM24 2l4 9h-8zM24 46l4-9h-8z', '#e6ffa8') + S('M16 30c6 4 12-2 16-12', '#c8ee6a', 2.6) + O(24, 24, 3, '#fff')],
    /* Tallow */
    'Dust Trail': ['#2a1a0e', '#8a5a2a', O(16, 33, 6, '#ffc35a') + O(13, 22, 3, '#ffc35a') + O(20, 21, 2.6, '#ffc35a') + O(32, 19, 6, '#ffe29a') + O(29, 8, 3, '#ffe29a') + O(36, 8, 2.6, '#ffe29a') + S('M6 43c10-2 16 1 26-4', '#d9822b', 2, .7)],
    'Survey Line': ['#2b2010', '#a9743a', S('M5 40L43 9', '#fff6d8', 3.4) + O(6, 39, 5, '#c8a04a') + O(42, 10, 5, '#c8a04a') + star(24, 25, 9, '#ffd45c', 4, .25) + S('M14 16l6 5M29 34l6 5', '#fff6d8', 2.4, .6)],
    'Quarry Flare': ['#3a1606', '#d9702a', S('M8 42c4-10 9-17 18-23', '#ffd9a0', 3, .7) + O(30, 16, 11, '#ff8a2a', .5) + O(30, 16, 6.5, '#ffd45c') + O(30, 16, 3, '#fff') + star(30, 16, 16, '#ffe7a8', 8, .3)],
    'Perimeter Claim': ['#1c2416', '#8a7a3a', S('M14 7h20l10 17-10 17H14L4 24z', '#ffd45c', 3.4) + F('M14 7h20l10 17-10 17H14L4 24z', '#ffd45c', .18) + S('M24 33V15M24 15l10 4-10 4', '#fff6d8', 3) + O(24, 34, 3, '#fff6d8')],
    'Skyfall arrow': ['#12233a', '#6f9a2c', S('M8 2v14M17 4v9M39 30v14M31 36v9', '#d6ff8a', 2.6, .7) + arrow('#e9d9b0', '#f4ffd0') + S('M13 35L36 12', '#d6ff5a', 9, .25) + star(40, 8, 9, '#fff', 4, .2)],
    /* Battle spells */
    'Blink': ['#102060', '#3f7fe8', S('M7 41c3-6 6-8 10-9', '#bcd4ff', 3, .6) + star(27, 21, 20, '#fff') + star(27, 21, 9, '#8fc4ff', 4, .4) + star(11, 34, 8, '#d6e6ff')],
    'Smite': ['#40280a', '#e0a81e', O(24, 26, 17, '#fff0a8', .3) + F('M30 1L11 27h11l-5 20 21-29H26z', '#fff2a0') + F('M30 1L22 27l-5 20 21-29H26z', '#ffc71e') + S('M5 41l7-3M43 39l-7-2', '#fff', 2.6)],
    'Mend': ['#0c3a18', '#3fbf5a', heart(24, 24, .9, '#d8ffd8', '#8df06a') + F('M20 14h8v7h7v8h-7v7h-8v-7h-7v-8h7z', '#1f8a3a')],
    'Finisher': ['#2a0508', '#b81e2a', at(24, 22, .95, F('M24 6a16 16 0 00-10 29v7h20v-7A16 16 0 0024 6z', '#f1e8da') + O(18, 22, 4.6, '#2a0508') + O(30, 22, 4.6, '#2a0508') + F('M24 27l3 6h-6z', '#2a0508')) + S('M5 6l38 36', '#ff5a4a', 4) + S('M5 6l38 36', '#fff', 1.4)],
    'Sprint': ['#06384a', '#1fb0d0', S('M2 12h13M2 22h9M4 40h12', '#d8fbff', 3, .9) + at(29, 23, .85, boot('#eafcff', '#5fd8f0')) + S('M15 12c6-6 12-6 15-4', '#fff', 3)],
    'Shake off': ['#3a2a60', '#9a7ae0', S('M9 30a16 16 0 0127-17M39 18a16 16 0 01-27 17', '#fff', 4.4) + F('M41 6l-1 14-12-4zM7 42l1-14 12 4z', '#fff') + star(24, 24, 9, '#ffe98a')],
    'Bulwark': ['#4a3208', '#d9a62c', O(24, 24, 21, '#fff0a8', .3) + shield('#fff0b8', '#c98a1e') + star(24, 22, 10, '#c98a1e', 5, .45)],
    /* Attack items */
    blade: ['#3a1210', '#b23a28', sword('#e6edf3', '#c9963a')],
    grip: ['#38140e', '#c2512e', F('M12 22V11a3.500 3.500 0 017 0V8a3.500 3.500 0 017 0v3a3.500 3.500 0 017 0v3a3.500 3.500 0 016 1v13l-4 8v8H16v-8l-8-9c-2-4 2-7 4-4z', '#a8703c') + F('M16 36h20v8H16z', '#5a3418') + S('M3 14h6M2 22h5', '#ffe0a0', 2.6)],
    keen: ['#2e1018', '#a82c48', dagger('#eef3f8', '#d8a23e') + star(35, 11, 9, '#fff', 4, .18)],
    fang: ['#3a0810', '#a81c2c', fang('#f4ead8', '#c9b79a') + F('M26 40c2 3 3 4 3 5a3 3 0 01-6 0c0-1 1-2 3-5z', '#ff4a4a')],
    cleaver: ['#2e0c08', '#9c2a1c', S('M7 43L30 16', '#6b4226', 5) + F('M24 8l9-5c10 4 13 13 9 22l-9 6c2-9-2-18-9-23z', '#dfe7ee') + F('M33 3c10 4 13 13 9 22l-9 6c7-9 8-19 0-28z', '#8d9baa') + O(32, 14, 2.4, '#8a1c10')],
    widow: ['#22061c', '#7c1450', dagger('#efe0f0', '#c04a8a') + S('M8 6c8 2 12 6 14 12M40 40c-6-2-10-6-12-10', '#e86ab0', 2.4) + F('M37 24c2 4 3 5 3 6a3 3 0 01-6 0c0-1 1-2 3-6z', '#ff3a6a')],
    repeater: ['#14302a', '#2a8a6a', bowShape('#b9793a', '#eafff5') + S('M5 45l24-24M2 34l18-18M14 46l18-18', '#dffff0', 2.6) + F('M36 14l-2 10-8-8zM27 6l-2 10-8-8zM43 25l-10 2 8 8z', '#fff')],
    giant: ['#2a1c08', '#9a6c1c', bowShape('#8a5a2c', '#f4e6c2') + S('M7 41l26-26', '#c9a86a', 5) + F('M45 3l-5 20-7-7-7-7z', '#ffe08a') + S('M30 25l6-1M23 18l1-6', '#fff', 2.4)],
    marrow: ['#20041a', '#8a1040', fang('#f4ead8', '#b89a8a') + S('M17 14c0 8 4 11 7 16', '#c81e3c', 3) + O(14, 39, 3.6, '#ff3a4a') + O(37, 33, 2.6, '#ff3a4a')],
    lastword: ['#140c24', '#5a2c8a', sword('#e9e0ff', '#e0b23c', '#9a86c8') + S('M6 9l12 12M9 4l8 8', '#ff6a6a', 2.6) + star(39, 9, 9, '#fff', 4, .16)],
    warpath: ['#3a1606', '#b8541c', F('M8 12l9-6c2 5 12 5 14 0l9 6-4 9v21H12V21z', '#c7ced6') + F('M24 10v32H12V21l-4-9 9-6c1 3 4 4 7 4z', '#8b95a0') + F('M19 18h10l-5 14z', '#ffb43a') + S('M12 33h24', '#5a3418', 3)],
    /* Magic items */
    spark: ['#1c0e48', '#5c3ac8', O(24, 25, 14, '#a98cff') + O(24, 25, 9, '#e6dcff') + star(24, 25, 21, '#fff', 4, .13) + star(37, 11, 6, '#ffe98a')],
    bead: ['#0c1c48', '#2c5cc8', O(24, 24, 17, '#3f8cff') + O(24, 24, 11, '#8fc4ff') + O(19, 18, 5, '#eaf6ff') + S('M5 34c8 9 30 9 38 0', '#d9b45a', 3)],
    conduit: ['#0a2440', '#1c7ab8', staff('#8a6238', F('M34 3l10 10-7 13-15-4-1-13z', '#7fe0ff') + F('M34 3l3 23-15-4z', '#d8f8ff')) + S('M17 7l4 6-5 2 5 7M40 30l-5 3 4 3-5 6', '#fff27a', 2.4)],
    comet: ['#260a40', '#8a2cb8', staff('#6a4a8a', O(33, 16, 10, '#ff8ad8') + O(34, 15, 5.5, '#fff')) + S('M27 9C17 4 9 8 4 16M25 14c-8-2-14 2-17 8', '#ffb8ea', 3)],
    prism: ['#100a30', '#4a2aa0', F('M24 3l19 34H5z', '#8ad8ff') + F('M24 3v34H5z', '#c8a6ff') + F('M24 15l9 17H15z', '#12082e') + S('M2 30l14-6M32 24l14 6M33 27l13 9', '#fff', 2.2)],
    frosttome: ['#08264a', '#2a7ac0', book('#2f6fa8', '#eaf6ff', snow(27, 21, .46))],
    everburn: ['#3a1004', '#c2500c', lamp('#c9902c', '#ff7a12') + flame(24, 26, .38)],
    leechroot: ['#10280c', '#3f7a2a', S('M8 44c6-6 8-12 12-14s4-8 12-13', '#8a5a2c', 5) + S('M20 30c-6-2-8-6-8-10M27 22c6 2 10 0 12-4', '#6f9a3a', 3) + O(35, 12, 8, '#e8485a') + O(33, 10, 3, '#ffd0d4') + S('M29 5c6-4 14 1 14 8', '#9ad65a', 2.6)],
    bell: ['#3a2a08', '#b8901c', F('M24 5a4 4 0 014 4c8 2 9 10 9 18l6 9H5l6-9c0-8 1-16 9-18a4 4 0 014-4z', '#ffd86a') + F('M24 9c-8 2-9 10-9 18l-4 9H5l6-9c0-8 2-16 13-18z', '#fff0b0') + O(24, 40, 4.6, '#c9902c') + S('M4 14c-2 4-2 8 0 11M44 14c2 4 2 8 0 11', '#fff', 2.4)],
    /* Defence items */
    vest: ['#2a1a0c', '#8a5a2a', vest('#b07a42', '#000')],
    cloth: ['#0c2432', '#2c7a8a', F('M24 4c6 0 9 4 9 8 6 9 10 20 10 30-6 3-11 1-13-2-3 4-9 4-12 0-2 3-7 5-13 2 0-10 4-21 10-30 0-4 3-8 9-8z', '#6fc4c8') + F('M24 9c3 0 5 2 5 5l-5 7-5-7c0-3 2-5 5-5z', '#143a44') + S('M17 24l-5 15M31 24l5 15M24 24v16', '#d8ffff', 2)],
    ruby: ['#300810', '#b01c3c', gem('#ff7a8a', '#e0243c', '#a80e2a') + star(14, 14, 6, '#fff')],
    bramble: ['#10220c', '#3f6a2c', vest('#8b959c', '#000') + F('M5 11L1 3l10 3zM43 11l4-8-10 3zM10 26l-8 1 8 5zM38 26l8 1-8 5z', '#d8e4c0') + S('M10 38c8-10 14 2 28-12', '#8ac23a', 3)],
    oath: ['#141c40', '#3a5ac0', shield('#4a6ad8', '#e0b23c') + S('M24 14v20M16 21h16', '#fff0b0', 4)],
    stillwater: ['#062a34', '#1c8a96', F('M24 4c7 0 10 4 10 9 7 9 10 19 10 29H4c0-10 3-20 10-29 0-5 3-9 10-9z', '#3fa8b8') + F('M24 10c4 0 6 2 6 6 0 3-3 6-6 9-3-3-6-6-6-9 0-4 2-6 6-6z', '#08303a') + S('M10 33q7-5 14 0t14 0M13 39q5-4 11 0t11 0', '#d8fbff', 2.4)],
    titan: ['#380a0a', '#a81c1c', heart(24, 25, .94, '#c9302c', '#ff7a5a') + S('M5 24h11l4-8 6 16 4-8h13', '#ffe9a0', 3)],
    crest: ['#0c2a50', '#3a8ad0', shield('#bfe6ff', '#5a7aa8') + snow(24, 23, .46, '#2a6ab0')],
    dawn: ['#3a1040', '#e0702c', S('M11 36C2 26 6 10 17 6c-4 8 0 12 4 14M37 36c9-10 5-26-6-30 4 8 0 12-4 14', '#ffd86a', 3.6) + O(24, 29, 10, '#fff0b0') + star(24, 29, 16, '#fff', 8, .5) + S('M5 43h38', '#ffcf5a', 3)],
    /* Boots */
    boots: ['#2a180a', '#8a5a2c', boot('#a8703c', '#e0c08a')],
    swiftboots: ['#0a3028', '#2a9a78', lines('#d8fff0') + at(29, 24, .9, boot('#3fae7a', '#fff0a8'))],
    ironboots: ['#1c2430', '#5a6c80', boot('#aeb8c4', '#e0b23c') + O(19, 33, 2, '#3a4450') + O(30, 36, 2, '#3a4450')],
    wardboots: ['#1a1048', '#5a48c0', boot('#6a54c8', '#d8ccff') + O(34, 16, 10, '#bfaaff', .45) + at(35, 16, .42, shield('#e6dcff', '#8a70e0'))],
    sageboots: ['#08244a', '#2a6ab8', boot('#2f6fa8', '#ffe08a') + star(37, 14, 9, '#fff') + star(9, 34, 6, '#bfe0ff')]
  };
  let n = 0;
  /* A framed tile: dark to light backdrop, the drawing, and a soft gloss. */
  function art(key) {
    const a = D[key]; if (!a) return ''; const id = 'art' + (++n);
    return `<svg class="art" viewBox="0 0 48 48" aria-hidden="true"><defs><radialGradient id="${id}" cx=".36" cy=".3" r=".85"><stop offset="0" stop-color="${a[1]}"/><stop offset="1" stop-color="${a[0]}"/></radialGradient></defs><rect width="48" height="48" fill="url(#${id})"/><g transform="translate(24 24) scale(.84) translate(-24 -23)"><g opacity=".4" transform="translate(1.4 2)" style="filter:brightness(0)">${a[2]}</g>${a[2]}</g><path d="M0 0h48v17C34 23 12 23 0 30z" fill="#fff" opacity=".1"/></svg>`;
  }
  art.has = k => !!D[k];
  return art;
})();
globalThis.art = ART;
