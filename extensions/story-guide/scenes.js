/* The pictures of the story. No words and no amounts live here: they come from the story code (see sample.js).
 *
 *   StoryScenes.make(story, lang)  → { hello, limit, opening, request, tiers, checks, approval, endings, crowd, tour, words }
 *
 * Every scene has draw(), which returns the SVG, and tick(t, q, state), which puts the picture in the state of second t.
 * Play, pause, going back and "no motion" all use that one function.
 * In a right-to-left language the picture is mirrored, so the story also walks from right to left; words and check marks
 * are turned back (see txt and tick).
 */
/* global StoryNumbers */
(function () {
  'use strict';
  const C = { navy: '#1F2A44', deep: '#141C30', coral: '#E8503A', coralD: '#C23A27', coralL: '#FF8A75', amber: '#F0A43A', amberD: '#CF7F14', amberL: '#FFD08A', slate: '#7C8DB5', slateD: '#5B6C96', green: '#22A35A', red: '#D93A3F', skin: '#E9B993', skinD: '#D09B72', line: '#DDE1EA', mute: '#6B7488' };
  const GY = 440; // the ground
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - ((-2 * x + 2) ** 3) / 2);
  const out = (x) => 1 - (1 - x) ** 3;
  const back = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.4 * ((x - 1) ** 3) + 1.4 * ((x - 1) ** 2)); // goes a little too far, then settles
  const p = (t, a, b, f = ease) => f(clamp((t - a) / (b - a)));
  const mix = (a, b, k) => a + (b - a) * k;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let flip = false; let serial = 0;

  /* ---------------------------------------------------------------- small drawings */
  const g = (id, inner, at = '') => `<g data-k="${id}" ${at}>${inner}</g>`;
  const upright = (x, y, inner) => (flip ? `<g transform="translate(${x} ${y}) scale(-1 1) translate(${-x} ${-y})">${inner}</g>` : inner);
  const txt = (x, y, s, o = {}) => upright(x, y, `<text x="${x}" y="${y}" font-size="${o.s || 18}" font-weight="${o.w || 700}" fill="${o.c || C.navy}" text-anchor="${o.a || 'middle'}" ${o.k ? `data-k="${o.k}"` : ''}>${esc(s)}</text>`);
  const ground = (c = C.navy) => `<rect x="-3000" y="${GY}" width="7200" height="900" fill="${c}"/>`;
  const check = (x, y, r, c = C.green) => upright(x, y, `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><path d="M${x - r * 0.45} ${y + r * 0.02} l${r * 0.32} ${r * 0.34} l${r * 0.6} ${-r * 0.68}" stroke="#fff" stroke-width="${r * 0.22}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`);
  const cross = (x, y, r, c = C.red) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><path d="M${x - r * 0.36} ${y - r * 0.36} l${r * 0.72} ${r * 0.72} m0 ${-r * 0.72} l${-r * 0.72} ${r * 0.72}" stroke="#fff" stroke-width="${r * 0.22}" stroke-linecap="round"/>`;
  const sun = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const cloud = (id, x, y, z) => g(id, '<path d="M0 0 a22 22 0 0 1 6 -43 a34 34 0 0 1 64 -8 a27 27 0 0 1 36 51 Z" fill="#fff" opacity=".7"/>', `transform="translate(${x} ${y}) scale(${z})"`);
  const city = (x, c) => [[0, 60, 120], [66, 46, 190], [118, 70, 150], [194, 40, 230], [240, 80, 110], [326, 54, 170]].map(([dx, w, h]) => `<rect x="${x + dx}" y="${GY - h}" width="${w}" height="${h}" rx="4" fill="${c}"/>`).join('');
  const house = (y) => `<g transform="translate(0 ${y})"><path d="M-34 0 V-30 L0 -58 L34 -30 V0 Z" fill="#fff"/><path d="M-42 -26 L0 -62 L42 -26" stroke="${C.navy}" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="-9" y="-24" width="18" height="24" rx="2" fill="${C.navy}"/></g>`;
  const cap = `<path d="M-30 6 V24 C-30 38 30 38 30 24 V6 Z" fill="${C.deep}"/><path d="M0 -24 L62 0 L0 24 L-62 0 Z" fill="${C.navy}"/><path d="M0 -24 L62 0 L0 24 Z" fill="#2B3957"/><path d="M0 0 L42 10 V34" stroke="${C.amber}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="42" cy="38" r="7" fill="${C.amber}"/>`;

  const fullBeard = (r, y) => `<path d="M${-r} ${y + 1} A${r} ${r} 0 0 0 ${r} ${y + 1} C${r - 3} ${y + 7} ${r * 0.62} ${y + 6} ${r * 0.5} ${y + 5} C${r * 0.3} ${y + 3} ${-r * 0.1} ${y + 3} ${-r * 0.32} ${y + 5} C${-r * 0.6} ${y + 6} ${-r + 3} ${y + 7} ${-r} ${y + 1} Z" fill="#2A1D16"/>`;
  const shortBeard = (y) => `<path d="M-9 ${y + 7} C-2 ${y + 2} 8 ${y + 2} 15 ${y + 7} L14 ${y + 15} C10 ${y + 20} -2 ${y + 20} -7 ${y + 15} Z" fill="#2A1D16"/>`;
  const face = (id, r, y, beard) => `<circle cx="0" cy="${y}" r="${r}" fill="${C.skin}"/>${beard ? `${beard === 'short' ? shortBeard(y) : fullBeard(r, y)}<path d="M-4 ${y + 11} Q3 ${y + 15} 10 ${y + 11}" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/>` : `<path d="M-3 ${y + 9} Q3 ${y + 14} 9 ${y + 9}" stroke="${C.navy}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`}<g data-k="${id}Eyes"><circle cx="-5" cy="${y - 3}" r="2.8" fill="${C.navy}"/><circle cx="10" cy="${y - 3}" r="2.8" fill="${C.navy}"/></g>`;
  const person = (id, x, c, d, o = {}) => g(id, `<ellipse cx="4" cy="1" rx="38" ry="6" fill="#000" opacity=".18"/>
    <path d="M-31 0 V-56 C-31 -78 -17 -90 0 -90 C17 -90 31 -78 31 -56 V0 Z" fill="${c}"/><path d="M8 0 V-89 C22 -86 31 -75 31 -56 V0 Z" fill="${d}"/>
    ${o.tie ? `<path d="M-6 -90 L0 -80 L6 -90 Z" fill="#fff"/><path d="M0 -82 L5 -60 L0 -52 L-5 -60 Z" fill="${o.tie}"/>` : ''}${face(id, 24, -112)}
    <path d="M-25 -108 C-29 -142 27 -146 25 -106 C20 -122 4 -126 -6 -124 C-16 -122 -22 -118 -25 -108 Z" fill="${o.hair || C.navy}"/>`, `transform="translate(${x} ${o.y || GY}) scale(${o.z || 1})"`);
  // a man in a white thobe with a headcloth and a black agal. o.plain = a white headcloth, not a red and white one;
  // o.bisht = the color of a cloak with a gold edge over the thobe
  function thobe (id, x, o = {}) {
    const n = 'sg' + (++serial); const cloth = o.plain ? '#F7F8FB' : `url(#${n})`; const gold = '#E3B34C';
    const bisht = o.bisht ? `<path d="M-19 -90 C-40 -86 -50 -66 -52 -40 L-56 -3 H-15 L-11 -78 Z" fill="${o.bisht}"/><path d="M19 -90 C40 -86 50 -66 52 -40 L56 -3 H17 L13 -78 Z" fill="${o.bisht}"/><path d="M34 -84 C46 -76 50 -60 52 -40 L56 -3 H40 Z" fill="#000" opacity=".16"/><path d="M-11 -84 L-15 -3 M13 -84 L17 -3" stroke="${gold}" stroke-width="5.500" fill="none"/><path d="M-11 -84 L-15 -3 M13 -84 L17 -3" stroke="#fff" stroke-width="1" stroke-dasharray="2 3" opacity=".7" fill="none"/>` : '';
    return g(id, `<defs><pattern id="${n}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="#fff"/><path d="M0 1.750 H7 M1.750 0 V7" stroke="${C.red}" stroke-width="1.700"/></pattern></defs>
      <ellipse cx="4" cy="1" rx="40" ry="6" fill="#000" opacity=".18"/>
      <path d="M-14 0 h13 v-6 h-10 Z M4 0 h15 l-5 -6 h-10 Z" fill="${C.navy}"/>
      <path d="M-36 -4 L-31 -58 C-30 -80 -17 -91 0 -91 C17 -91 30 -80 31 -58 L36 -4 Z" fill="#fff"/><path d="M12 -4 L10 -90 C22 -87 30 -78 31 -58 L36 -4 Z" fill="#D5DCE8"/>
      <path d="M1 -76 V-34" stroke="#B8C2D3" stroke-width="2"/><path d="M1 -66 h.1 M1 -56 h.1 M1 -46 h.1" stroke="#8D99B0" stroke-width="4" stroke-linecap="round"/>${bisht}
      <path d="M-31 -112 C-34 -152 36 -152 33 -112 C33 -94 40 -78 47 -54 L26 -42 C22 -58 20 -70 20 -84 H-18 C-18 -70 -20 -58 -24 -42 L-45 -54 C-38 -78 -31 -94 -31 -112 Z" fill="${cloth}"/>
      <path d="M13 -140 C28 -134 33 -126 33 -112 C33 -94 40 -78 47 -54 L26 -42 C22 -58 20 -70 20 -84 C28 -104 26 -126 13 -140 Z" fill="${C.deep}" opacity=".16"/>
      ${face(id, 20, -107, o.beard || true)}
      <path d="M-22 -110 C-20 -128 22 -128 24 -110 C26 -128 14 -134 1 -134 C-12 -134 -24 -128 -22 -110 Z" fill="${cloth}"/>${o.plain ? `<path d="M-22 -110 C-20 -128 22 -128 24 -110" stroke="#D3D9E5" stroke-width="1.500" fill="none"/>` : ''}
      <path d="M-28 -125 Q1 -135 30 -125" stroke="${C.deep}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M-25 -132 Q1 -142 27 -132" stroke="${C.deep}" stroke-width="5" fill="none" stroke-linecap="round"/>`, `transform="translate(${x} ${o.y || GY}) scale(${o.z || 1})"`);
  }
  const crate = (id, s, label, o = {}) => { const r = Math.min(10, s * 0.1); return g(id, `<ellipse cx="${s * 0.04}" cy="1" rx="${s * 0.56}" ry="${Math.max(3, s * 0.03)}" fill="#000" opacity=".18"/>
    <rect x="${-s / 2}" y="${-s}" width="${s}" height="${s}" rx="${r}" fill="${C.amber}"/><path d="M${s * 0.22} ${-s} H${s / 2 - r} Q${s / 2} ${-s} ${s / 2} ${-s + r} V${-r} Q${s / 2} 0 ${s / 2 - r} 0 H${s * 0.22} Z" fill="${C.amberD}" opacity=".55"/>
    <rect x="${-s / 2 + r}" y="${-s + 3}" width="${s - 2 * r}" height="${Math.max(2, s * 0.03)}" rx="2" fill="${C.amberL}"/>${o.icon || ''}${label ? txt(0, o.icon ? -s * 0.2 : -s / 2 + (o.fs || 14) * 0.35, label, { s: o.fs || 14, w: 900 }) : ''}`); };
  /* a gate with a height bar: one post behind and one in front, so that things pass between them */
  const post = (x, top) => `<rect x="${x - 11}" y="${top}" width="22" height="${GY - top}" rx="5" fill="${C.navy}"/><rect x="${x + 2}" y="${top}" width="9" height="${GY - top}" rx="4" fill="${C.deep}"/><circle cx="${x}" cy="${top}" r="14" fill="${C.coral}"/><path d="M${x + 3} ${top - 13.5} A14 14 0 0 1 ${x + 3} ${top + 13.5} A20 20 0 0 0 ${x + 3} ${top - 13.5} Z" fill="${C.coralD}"/>`;
  function bar (id, x, w, label) {
    const n = Math.round(w / 34); const sw = w / n; let s = ''; for (let i = 0; i < n; i += 2) s += `<path d="M${-w / 2 + i * sw + 8} -36 h${sw} l-12 36 h${-sw} Z" fill="${C.coral}"/>`; const c = 'sg' + (++serial);
    return g(id, `<clipPath id="${c}"><rect x="${-w / 2}" y="-36" width="${w}" height="36" rx="7"/></clipPath><rect x="${-w / 2}" y="-36" width="${w}" height="36" rx="7" fill="#fff"/><g clip-path="url(#${c})">${s}<rect x="${-w / 2}" y="-8" width="${w}" height="8" fill="#000" opacity=".12"/></g>${label === null ? '' : `<rect x="-78" y="-32" width="156" height="28" rx="14" fill="${C.navy}"/>${txt(0, -12, label, { s: 17, w: 900, c: '#fff', k: id + 'T' })}`}`, `transform="translate(${x} ${GY})"`);
  }
  const lock = (id, x, y, z = 1) => `<g transform="translate(${x} ${y}) scale(${z})"><path data-k="${id}S" d="M-13 -6 V-20 A13 13 0 0 1 13 -20 V-6" fill="none" stroke="${C.navy}" stroke-width="7"/><rect x="-22" y="-8" width="44" height="36" rx="8" fill="${C.coral}"/><path d="M8 -8 H14 A8 8 0 0 1 22 0 V20 A8 8 0 0 1 14 28 H8 Z" fill="${C.coralD}"/><circle cx="0" cy="7" r="5" fill="#fff"/><rect x="-2.500" y="8" width="5" height="11" rx="2" fill="#fff"/></g>`;

  /* ---------------------------------------------------------------- the small copy of the dashboard, from a list of tiles */
  const BLUE = '#2F9FD0'; const PINK = '#B0357B'; const GREY = '#8E9AB5';
  const wave = (x, y, w, h, c, seed) => { let d = ''; for (let i = 0; i <= 14; i++) d += `${i ? 'L' : 'M'}${(x + w * i / 14).toFixed(1)} ${(y + h * (0.5 + 0.38 * Math.sin(i * 1.3 + seed) * Math.cos(i * 0.5 + seed))).toFixed(1)}`; return `<path d="${d}" fill="none" stroke="${c}" stroke-width="2.200" stroke-linejoin="round"/>`; };
  const head = (x, y, w) => `<circle cx="${x + 9}" cy="${y + 10}" r="4" fill="${C.coralL}"/><rect x="${x + 17}" y="${y + 7}" width="${Math.max(16, Math.min(w * 0.34, 70))}" height="5.500" rx="2.700" fill="${C.navy}"/>`;
  const box = (x, y, w, h, inner) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="#fff" stroke="#E6E9F0"/>${inner}`;
  const TILE = {
    cards: (x, y, w, h, o) => { const n = o.n || 4; const cw = (w - (n - 1) * 3) / n; return [...Array(n)].map((_, i) => { const a = x + i * (cw + 3); const last = o.split && i === n - 1; return box(a, y, cw, h, `<rect x="${a + 7}" y="${y + 8}" width="${cw * 0.45}" height="4.500" rx="2" fill="#B9C0CF"/><rect x="${a + 7}" y="${y + 17}" width="${cw * (i > 2 ? 0.32 : 0.58)}" height="${Math.min(12, h * 0.22)}" rx="3" fill="${C.navy}"/>${last ? `<rect x="${a + 7}" y="${y + h * 0.68}" width="${cw * 0.2}" height="8" rx="2" fill="${C.green}"/><rect x="${a + 8 + cw * 0.2}" y="${y + h * 0.68}" width="${cw * 0.42}" height="8" rx="2" fill="${C.amber}"/><rect x="${a + 9 + cw * 0.62}" y="${y + h * 0.68}" width="${cw * 0.08}" height="8" rx="2" fill="${C.red}"/>` : wave(a + 7, y + h * 0.6, cw - 14, h * 0.32, i === 2 ? BLUE : C.coral, i)}`); }).join(''); },
    insights: (x, y, w, h) => box(x, y, w, h, head(x, y, w) + [0, 1, 2, 3].map((i) => { const cw = (w - 24) / 2; const ch = (h - 32) / 2; const a = x + 9 + (i % 2) * (cw + 6); const b = y + 22 + (i > 1) * (ch + 5); return `<rect x="${a}" y="${b}" width="${cw}" height="${ch}" rx="5" fill="${['#EEF1F8', '#E3E7F0', '#FFF0EC', '#FFE6E0'][i]}"/><circle cx="${a + 13}" cy="${b + ch / 2}" r="7" fill="${[C.slate, C.navy, C.coral, C.red][i]}"/><path d="M${a + 26} ${b + ch * 0.36} h${cw * 0.52} M${a + 26} ${b + ch * 0.66} h${cw * 0.36}" stroke="#8E98AE" stroke-width="3" stroke-linecap="round"/>`; }).join('')),
    filters: (x, y, w, h, o) => { const n = o.n || 8; const cw = (w - 100) / n; const m = y + h / 2; return box(x, y, w, h, `<path d="M${x + 11} ${m - 5} h11 l-4 5 v6 l-3 -2 v-4 Z" fill="${C.coral}"/>${[...Array(n)].map((_, i) => `<rect x="${x + 34 + i * cw}" y="${m - 6.5}" width="${cw - 5}" height="13" rx="4" fill="${i ? '#fff' : '#FFE9E4'}" stroke="${i ? '#C5CBD8' : C.coral}"/>`).join('')}<rect x="${x + w - 56}" y="${m - 6.5}" width="48" height="13" rx="4" fill="${C.coral}"/>`); },
    table: (x, y, w, h, o) => { const n = o.rows || 6; const rh = (h - 30) / n; const c0 = w * 0.29; const cw = (w - c0 - 10) / 5; return box(x, y, w, h, head(x, y, w) + [...Array(n)].map((_, r) => `<rect x="${x + 10}" y="${y + 26 + r * rh}" width="${c0 * (0.65 - r * 0.05)}" height="4.500" rx="2" fill="#9AA3B6"/>${[0, 1, 2, 3, 4].map((c) => `<rect x="${x + c0 + c * cw}" y="${y + 23 + r * rh}" width="${cw - 4}" height="${rh * 0.75}" rx="3" fill="${c === 0 ? '#EEF0F5' : c === 4 ? '#F6F7FB' : (r + c * 2) % 3 ? '#F6C4C0' : '#BFE6CE'}" ${c === 4 ? 'stroke="#B8C0D0" stroke-dasharray="3 2"' : ''}/>`).join('')}`).join('')); },
    bars: (x, y, w, h, o) => { const v = o.v || [0.9, 0.5, 0.3, 0.7]; const rh = (h - 24) / v.length; const cs = o.c || ['#C9CDD6', C.navy, C.slate, C.coral]; return box(x, y, w, h, head(x, y, w) + v.map((k, i) => `<rect x="${x + 12}" y="${y + 21 + i * rh}" width="${Math.max(4, (w - 26) * k)}" height="${rh * 0.66}" rx="2" fill="${cs[i % cs.length]}"/>`).join('')); },
    ring: (x, y, w, h, o) => { const r = Math.min(w * 0.22, (h - 24) * 0.36); const a = x + w / 2; const b = y + 20 + (h - 22) / 2; const len = 2 * Math.PI * r; return box(x, y, w, h, `${head(x, y, w)}<circle cx="${a}" cy="${b}" r="${r}" fill="none" stroke="${GREY}" stroke-width="${r * 0.5}"/><circle cx="${a}" cy="${b}" r="${r}" fill="none" stroke="${C.coral}" stroke-width="${r * 0.5}" stroke-dasharray="${len * (o.v || 0.25)} ${len}" transform="rotate(-90 ${a} ${b})"/>`); },
    lines: (x, y, w, h, o) => { const s = (x + y) % 7; return box(x, y, w, h, `${head(x, y, w)}<path d="M${x + 12} ${y + 18 + (h - 20) * 0.5} H${x + w - 12}" stroke="${C.amber}" stroke-width="2" stroke-dasharray="4 4"/>${wave(x + 12, y + 18, w * (o.two === false ? 0.9 : 0.68), h - 24, BLUE, s)}${o.two === false ? '' : wave(x + w * 0.7, y + 20, w * 0.26, h - 28, PINK, s + 3)}`); },
    columns: (x, y, w, h) => { const n = 26; const cw = (w - 22) / n; return box(x, y, w, h, head(x, y, w) + [...Array(n)].map((_, i) => { const k = (h - 24) * (0.42 + 0.5 * Math.abs(Math.sin(i * 0.8 + 1))); return `<rect x="${x + 12 + i * cw}" y="${y + h - 6 - k}" width="${cw * 0.75}" height="${k}" rx="1.500" fill="${GREY}"/><rect x="${x + 12 + i * cw}" y="${y + h - 6 - k * 0.22}" width="${cw * 0.75}" height="${k * 0.22}" fill="${C.coral}"/>`; }).join('')); }
  };

  // the pieces around the greeting: kind, middle, size
  const HELLO = [['lines', 330, 210, 190, 104, {}], ['ring', 235, 345, 130, 112, { v: 0.35 }], ['bars', 400, 355, 120, 92, {}], ['columns', 870, 210, 190, 104, {}], ['table', 975, 345, 160, 112, { rows: 5 }], ['bars', 805, 355, 110, 92, { v: [0.4, 0.8, 0.6] }]];

  // confetti: where it falls, when, and its color
  const PAPER = [...Array(26)].map((_, i) => [130 + ((i * 367) % 960), ((i * 7) % 10) / 13, [C.coral, C.amber, C.green, C.slate, C.navy][i % 5]]);

  /* ================================================================ the scenes */
  function make (story, lang) {
    const S = story.text[lang]; const A = story.amounts; const L = { ...S, limit: S.chapters.limit }; const rtl = S.dir === 'rtl';
    const comma = (v) => Math.round(v).toLocaleString('en-US'); const put = (pat, v) => String(pat).replace('{n}', v);
    const money = (v) => put(S.money, comma(v)); const short = (v) => put(S.thousands, comma(v / 1000));
    const top = Math.max(A.ask * 2, 1); const hOf = (v) => 300 * Math.sqrt(v / top); // how high an amount stands
    const hero = (id, x, o) => (story.hero === 'thobe' ? thobe(id, x, o) : person(id, x, C.coral, C.coralD, o));
    const chief = (id, x, i) => (story.chiefs === 'bisht' ? thobe(id, x, { y: GY - 40, z: 1.14, plain: true, bisht: ['#6B4427', '#D9BC87'][i], beard: ['full', 'short'][i] }) : person(id, x, ['#7C8DB5', '#FFFFFF'][i], ['#5B6C96', '#CDD5E6'][i], { tie: C.coral, hair: i ? '#5A3E2B' : '#10182B', y: GY - 34, z: 1.06 }));
    const blink = (q, id, t) => { if (q[id + 'Eyes']) q[id + 'Eyes']('scaleAt', 2, -110, 1, (t % 3.1) > 2.95 ? 0.1 : 1); };
    const small = A.small; const tiers = story.tiers.map((r) => ({ ...r, to: r.to || 1e15 }));
    const scenes = {
      // a short welcome: the main character waves, and pieces of a dashboard fly in with some confetti
      hello: { dur: 3.2, still: 1.8, sky: '#FFE0C2', view: [150, 86, 940, 390], draw: () => `
          ${sun(600, 300, 190, '#FFEFDC')}${cloud('cl', 150, 170, 1)}${cloud('cl2', 930, 130, 0.8)}${ground()}
          ${HELLO.map(([k, x, y, w, h, o], i) => g('card' + i, `<rect x="${-w / 2 - 7}" y="${-h / 2 - 7}" width="${w + 14}" height="${h + 14}" rx="12" fill="${C.navy}" opacity=".12"/>${TILE[k](-w / 2, -h / 2, w, h, o)}`)).join('')}
          ${PAPER.map(([, , c], i) => g('bit' + i, `<rect x="-6" y="-4" width="12" height="8" rx="2" fill="${c}"/>`)).join('')}
          ${hero('hero', 600, { z: 1.9 })}${g('arm', `<path d="M0 0 V-74" stroke="${story.hero === 'thobe' ? '#B8C2D3' : C.coralD}" stroke-width="37" stroke-linecap="round"/><circle cx="0" cy="-112" r="17" fill="${C.skin}"/><path d="M-11 -118 l-9 -13 M-5 -124 l-4 -17 M4 -125 l2 -17 M11 -120 l9 -13" stroke="${C.skin}" stroke-width="8" stroke-linecap="round"/><path d="M0 0 V-74" stroke="${story.hero === 'thobe' ? '#fff' : C.coral}" stroke-width="32" stroke-linecap="round"/><path d="M-16 -86 H16" stroke="${story.hero === 'thobe' ? '#D5DCE8' : C.coralD}" stroke-width="7" stroke-linecap="round"/>`)}`,
      tick (t, q) {
        const up = p(t, 0.15, 0.7, back); const hop = Math.abs(Math.sin(t * 2.2)) * 5; q.hero('translate', 600, GY - hop, 1.9); blink(q, 'hero', t);
        q.arm.raw(`translate(651 ${GY - 128 - hop}) rotate(${mix(150, 34, up) + (t > 0.7 ? Math.sin((t - 0.7) * 8) * 17 : 0)})`);
        HELLO.forEach(([, x, y], i) => { const k = p(t, 0.15 + i * 0.1, 0.75 + i * 0.1, back); q['card' + i].raw(`translate(${mix(600, x, k)} ${mix(330, y, k) + Math.sin(t * 1.3 + i * 1.7) * 5}) scale(${Math.max(0.001, k)})`); });
        PAPER.forEach(([x, wait], i) => { const u = (t - 0.3 - wait) / 2.4; q['bit' + i].raw(`translate(${x + Math.sin(t * 2 + i) * 14} ${70 + clamp(u) * 380}) rotate(${i * 40 + t * 160}) scale(1 ${Math.cos(t * 5 + i)})`); q['bit' + i].op(clamp(u * 12) * clamp((1 - u) * 6)); });
        q.cl('translate', 150 + t * 6, 170); q.cl2('translate', 930 + t * 4, 130, 0.8);
      } },

      limit: { dur: 12, still: 5, sky: '#FFD8C8', view: [150, 86, 940, 390], draw: () => `
          ${sun(1010, 120, 70, '#FFEDE4')}${cloud('cl', 130, 190, 1)}${cloud('cl2', 820, 90, 0.7)}${city(860, '#F7B9A3')}${ground()}
          ${post(505, 210)}${small.map((v, i) => crate('box' + i, [36, 46, 58][i], short(v), { fs: [11, 13, 15][i] })).join('')}${post(765, 210)}${bar('bar', 635, 260, money(A.first))}
          ${g('ruler', `<path d="M806 ${GY} V${GY - 74}" stroke="${C.navy}" stroke-width="4"/><path d="M797 ${GY - 2} h18 M797 ${GY - 74} h18" stroke="${C.navy}" stroke-width="4" stroke-linecap="round"/>${L.limit.ruler.map((l, i) => txt(826, GY - 44 + i * 21, l, { s: 17, a: 'start' })).join('')}`)}
          ${hero('hero', 330)}`,
      tick (t, q) {
        q.bar('translate', 635, GY - mix(300, 74, p(t, 0.3, 1.4, back)));
        small.forEach((_, i) => { const u = ((t - 1.6 - i * 1.5 + 60) % 4.8) / 2.6; const on = t > 1.6 + i * 1.5 && u < 1; q['box' + i]('translate', 400 + u * 420, GY); q['box' + i].op(on ? clamp(u * 8) * clamp((1 - u) * 7) : 0); });
        q.ruler.op(p(t, 1.6, 2.4)); q.hero('translate', 330, GY - Math.abs(Math.sin(t * 2.2)) * 3); blink(q, 'hero', t); q.cl('translate', 130 + t * 6, 190); q.cl2('translate', 820 + t * 4, 90, 0.7);
      } },

      // a fixed beam holds the bar down until the customer graduates
      opening: { dur: 16, still: 14.5, sky: '#D8E8D9', view: [150, 60, 940, 420], draw: () => { const y = -193; const half = (id, k) => g(id, `<path d="M${k < 0 ? -141 : 0} ${y - 28} h141 v28 h-141 Z" fill="${C.slateD}"/><path d="M${k < 0 ? -141 : 0} ${y - 8} h141 v8 h-141 Z" fill="#46557B"/><circle cx="${k * 128}" cy="${y - 14}" r="6" fill="#fff"/>`); return `
          ${sun(1010, 130, 66, '#F3FAF0')}${cloud('cl', 130, 160, 1)}${city(880, '#AFCDB4')}${ground()}
          ${post(505, 120)}${post(765, 120)}${bar('bar', 635, 260, money(A.first))}
          <g transform="translate(635 ${GY})">${half('h1', -1)}${half('h2', 1)}${g('sign', `<rect x="-104" y="${y - 32}" width="208" height="36" rx="18" fill="#fff"/>${txt(0, y - 7, L.opening.stop, { s: 18, w: 900 })}`)}</g>
          ${g('up', `<path d="M635 100 V54 M617 72 L635 52 L653 72" stroke="${C.green}" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`)}
          ${g('cap', cap)}${g('tag', `<rect x="-96" y="-22" width="192" height="44" rx="22" fill="${C.green}"/>${txt(0, 7, L.opening.badge, { s: 21, w: 900, c: '#fff' })}`)}${hero('hero', 330)}`; },
      tick (t, q) {
        const k = 210 / A.now; const lo = A.first * k; const mid = A.stop * k - 2; let h = lo;
        if (t < 6.2) { [1.2, 2.9, 4.6].forEach((s) => { if (t >= s) h = mix(lo, mid, p(t, s, s + 0.45, out)) - (mid - lo) * p(t, s + 0.6, s + 1.3) * (t < s + 1.7 ? 1 : 0); }); } else h = lo;
        const go = p(t, 9, 10.6, back); if (t > 9) h = mix(lo, 210, go);
        q.bar('translate', 635, GY - h); q.barT.text(money(t > 9.6 ? A.now : A.first));
        const shake = [1.2, 2.9, 4.6].some((s) => t > s + 0.4 && t < s + 0.75) ? Math.sin(t * 70) * 2.5 : 0; const f = p(t, 7.9, 9.2, (x) => x * x);
        q.h1.raw(`translate(${-f * 150} ${shake + f * 330}) rotate(${-f * 60} -70 -200)`); q.h2.raw(`translate(${f * 150} ${shake + f * 330}) rotate(${f * 60} 70 -200)`); q.h1.op(1 - p(t, 8.8, 9.3)); q.h2.op(1 - p(t, 8.8, 9.3)); q.sign.raw(`translate(0 ${shake})`); q.sign.op(1 - p(t, 7.7, 8));
        const c = p(t, 6.2, 7.9, (x) => x * x); const s = p(t, 9.4, 10.6, back); q.cap('translate', 330, t < 9.4 ? mix(-140, 268, c) : 268 - Math.abs(Math.sin((t - 9.4) * 3)) * 8 * clamp(3 - (t - 9.4) / 2), 1); q.cap.op(t > 6.2 ? 1 : 0);
        q.tag('translate', 330, 208, Math.max(0.001, s)); q.tag.op(s > 0 ? 1 : 0); q.up.op(t > 11 ? 0.45 + 0.55 * Math.abs(Math.sin(t * 2.6)) : 0); q.up.raw(`translate(0 ${t > 11 ? -Math.abs(Math.sin(t * 2.6)) * 10 + 22 : 0})`);
        q.hero('translate', 330, GY); blink(q, 'hero', t); q.cl('translate', 130 + t * 5, 160, 1);
      } },

      request: { dur: 15, still: 12.5, sky: '#FFC2AE', view: [150, 86, 940, 400], draw: () => `
          ${sun(1030, 200, 90, '#FFDCCF')}${city(860, '#F29C84')}${ground()}
          ${post(615, 130)}${g('wrap', crate('big', hOf(A.ask) * 0.94, short(A.ask), { fs: 27, icon: house(-88) }))}${post(875, 130)}${bar('bar', 745, 260, money(A.now))}
          ${g('bump', [[-20, -26], [-34, 0], [-20, 26]].map(([a, b]) => `<path d="M${-a * 0.5} ${b * 0.5} L${-a} ${b}" stroke="${C.navy}" stroke-width="6" stroke-linecap="round"/>`).join(''))}${hero('hero', 270)}
          ${g('phone', `<rect x="-66" y="-196" width="132" height="196" rx="18" fill="${C.navy}"/><rect x="-58" y="-186" width="116" height="176" rx="11" fill="#fff"/>${L.request.phone.map((l, i) => txt(0, -156 + i * 22, l, { s: 15, w: i ? 400 : 900, c: i ? C.mute : C.navy })).join('')}${txt(0, -84, money(A.ask), { s: 17, w: 900, c: C.coral })}<rect x="-44" y="-62" width="88" height="34" rx="17" fill="${C.coral}" data-k="btn"/>${txt(0, -40, L.request.button, { s: 15, c: '#fff' })}`)}
          ${g('note', `<rect x="-78" y="-26" width="156" height="52" rx="10" fill="#fff"/><path d="M-60 -8 h60 M-60 8 h36" stroke="${C.line}" stroke-width="7" stroke-linecap="round"/>${check(50, 0, 14, C.coral)}`)}`,
      tick (t, q) {
        q.bar('translate', 745, GY - hOf(A.now)); const hit = 615 - 14 - hOf(A.ask) * 0.47; let x = mix(400, hit, p(t, 0.6, 2.4, (k) => k * k));
        if (t > 2.4) x = hit - Math.sin(clamp((t - 2.4) / 0.9) * Math.PI) * 26; if (t > 3.5) x = mix(hit, 495, p(t, 3.5, 4.2));
        q.wrap('translate', x, GY); q.big('rotate', t > 2.4 && t < 3.4 ? Math.sin((t - 2.4) * 18) * 2.4 * (3.4 - t) : 0);
        q.bump('translate', 600, GY - 122, t > 2.35 && t < 3.3 ? 1 + (t - 2.35) * 0.5 : 1); q.bump.op(t > 2.35 && t < 3.3 ? 1 - p(t, 2.9, 3.3) : 0);
        q.hero('translate', 270, GY - (t < 2.4 ? Math.abs(Math.sin(t * 6)) * 5 : 0)); blink(q, 'hero', t);
        const k = p(t, 5, 5.9, back); q.phone('translate', 366, GY - 118 * k, 0.001 + k * 0.98); q.phone.op(clamp(k * 3)); q.btn.set('fill', t > 7.4 && t < 7.8 ? C.coralD : C.coral);
        const f = p(t, 7.9, 10); q.note('translate', mix(366, 745, f), mix(250, 96, f) - Math.sin(f * Math.PI) * 60, 0.4 + 0.6 * p(t, 7.9, 8.8, back)); q.note.op(p(t, 7.9, 8.2));
      } },

      tiers: { dur: 22, still: 17, sky: '#FFE7C2', view: [100, 86, 960, 432], slider: true, draw: () => `
          ${sun(180, 130, 56, '#FFF4DF')}${ground()}
          ${tiers.slice(0, 2).map((r) => `<path d="M288 ${GY - hOf(r.to)} H572" stroke="${C.navy}" stroke-width="2" stroke-dasharray="3 7" stroke-linecap="round" opacity=".5"/>${txt(278, GY - hOf(r.to) + 6, short(r.to), { s: 17, a: 'end' })}`).join('')}
          ${[0, 1, 2].map((i) => { const y = GY - [0, 1, 2].map((n) => (n ? hOf(tiers[n - 1].to) : 0))[i] / 2 - (i < 2 ? hOf(tiers[i].to) : hOf(top)) / 2; return `<g transform="translate(168 ${y})">${g('band' + i, `<rect x="-50" y="-16" width="100" height="32" rx="16" fill="#fff" opacity=".6"/>${txt(0, 6, L.tiers.list[i][0], { s: 17, w: 900, c: '#6E5F44' })}`)}${g('now' + i, `<rect x="-54" y="-18" width="108" height="36" rx="18" fill="${C.coral}"/>${txt(0, 7, L.tiers.list[i][0], { s: 19, w: 900, c: '#fff' })}`)}</g>`; }).join('')}
          ${post(304, 118)}${g('w', crate('cr', 100, ''))}${post(556, 118)}${bar('bar', 430, 252, '')}
          ${txt(625, 138, '', { s: 46, w: 900, a: 'start', k: 'name' })}${txt(627, 168, '', { s: 18, w: 400, a: 'start', k: 'range' })}
          ${L.tiers.locks.map((l, i) => { const x = 625 + (i % 2) * 166; const y = 190 + Math.floor(i / 2) * 118; return `<g transform="translate(${x} ${y})"><rect width="154" height="106" rx="14" fill="none" stroke="${C.navy}" stroke-width="2" stroke-dasharray="5 7" opacity=".35"/>${txt(77, 60, l[0], { s: 18, w: 400, c: '#7A6B4E' })}</g><g transform="translate(${x + 77} ${y + 53})">${g('l' + i, `<rect x="-77" y="-53" width="154" height="106" rx="14" fill="#fff"/>${lock('k' + i, -44, -4, 0.92)}${txt(-12, -3, l[0], { s: 21, w: 900, a: 'start' })}${txt(-12, 18, l[1], { s: 14.5, w: 400, a: 'start', c: C.mute })}`)}</g>`; }).join('')}`,
      tick (t, q, st) {
        let v = st.value; const lim = tiers.map((r) => r.to); const step = [lim[0] * 0.45, lim[0] * 0.75, lim[1] * 0.75, A.ask];
        if (v === null) { const a = [[0, step[0]], [1.2, step[0]], [3, step[1]], [6.5, step[1]], [8, step[2]], [12, step[2]], [13.6, step[3]], [22, step[3]]]; let i = 0; while (i < a.length - 2 && t > a[i + 1][0]) i++; v = mix(a[i][1], a[i + 1][1], p(t, a[i][0], a[i + 1][0])); }
        const unit = top / 100; v = Math.round(v / unit) * unit; const h = hOf(v); const n = v <= lim[0] ? 0 : v <= lim[1] ? 1 : 2; const on = tiers[n].locks;
        q.bar('translate', 430, GY - h - 4); q.barT.text(money(v)); q.w('translate', 430, GY, h * 0.94 / 100); [0, 1, 2].forEach((i) => { q['now' + i].op(i === n ? 1 : 0); q['band' + i].op(i === n ? 0 : 1); }); q.name.text(L.tiers.list[n][0]); q.range.text(L.tiers.list[n][1]);
        if (st.first) st.at = [0, 0, 0, 0]; const now = performance.now() / 1000;
        for (let i = 0; i < 4; i++) { let k; if (st.value === null) { const T = [1, 7.05, 12.75, 13.1][i]; k = p(t, T, T + 0.55, back); } else { if (i < on && !(st.on > i)) st.at[i] = now; k = i < on ? p(now - st.at[i], 0, 0.45, back) : 0; } if (st.still) k = i < on ? 1 : 0; q['l' + i]('scale', Math.max(0.001, k)); q['l' + i].op(k > 0.01 ? 1 : 0); }
        st.first = false; st.on = on; st.shown = v; st.top = top;
      } },

      checks: { dur: 13, still: 11, sky: '#C9E4F2', view: [130, 96, 940, 380], draw: () => `
          ${cloud('cl', 120, 150, 1.1)}${cloud('cl2', 960, 200, 0.8)}${ground()}
          ${[400, 800].map((x, i) => `<g transform="translate(${x} ${GY - 8})">${g('ph' + i, `<rect x="-76" y="-300" width="152" height="300" rx="24" fill="${C.navy}"/><rect x="-66" y="-288" width="132" height="276" rx="16" fill="#fff"/>
            <rect x="-66" y="-288" width="132" height="58" rx="16" fill="${i ? C.slate : C.green}"/><rect x="-66" y="-250" width="132" height="20" fill="${i ? C.slate : C.green}"/>${txt(0, -251, L.checks[i].name, { s: 24, w: 900, c: '#fff' })}
            ${g('q' + i, (i ? `<path data-k="hand" d="M-26 -160 c-4 -14 6 -26 14 -28 l10 20 l-8 9 c4 10 12 18 22 22 l9 -8 l20 10 c-2 9 -14 18 -28 14 c-20 -6 -34 -20 -39 -39 Z" fill="${C.navy}"/>` : `<circle cx="0" cy="-160" r="40" fill="#E4F5EB"/>${txt(0, -146, '47', { s: 42, w: 900, c: C.green })}`) + L.checks[i].lines.map((l, n) => txt(0, -92 + n * 21, l, { s: 15, w: n ? 900 : 400, c: n ? C.navy : C.mute })).join(''))}
            ${g('ok' + i, check(0, -140, 42) + txt(0, -66, L.checks[i].ok, { s: 18, w: 900 }))}`)}</g>`).join('')}
          ${g('waves', [0, 1, 2].map((n) => `<path data-k="wv${n}" d="M${894 + n * 18} ${230 - n * 14} a${40 + n * 20} ${40 + n * 20} 0 0 1 0 ${76 + n * 28}" stroke="${C.navy}" stroke-width="6" fill="none" stroke-linecap="round"/>`).join(''))}${hero('hero', 600)}${lock('la', 515, GY - 28, 1.05)}${lock('lb', 685, GY - 28, 1.05)}`,
      tick (t, q) {
        [0, 1].forEach((i) => { const s = i * 5.2; const k = p(t, 0.3 + s, 1.3 + s, back); const ok = p(t, 3.6 + s, 4.2 + s, back); q['ph' + i]('translate', 0, (1 - k) * 380); q['ph' + i].op(clamp(k * 4)); q['q' + i].op(1 - p(t, 3.3 + s, 3.6 + s)); q['ok' + i].op(ok > 0 ? 1 : 0); q['ok' + i]('scaleAt', 0, -140, Math.max(0.01, ok)); const u = p(t, 4 + s, 4.5 + s, back); q['l' + 'ab'[i] + 'S'].raw(`translate(13 ${-12 - 8 * u}) rotate(${u * 38}) translate(-13 12)`); });
        const r = t > 6.4 && t < 8.6; q.waves.op(r ? 1 : 0); [0, 1, 2].forEach((n) => q['wv' + n].op(r ? 0.25 + 0.75 * Math.max(0, Math.sin(t * 7 - n)) : 0)); q.hand.raw(r ? `rotate(${Math.sin(t * 34) * 6} 0 -150)` : '');
        blink(q, 'hero', t); q.cl('translate', 120 + t * 5, 150, 1.1); q.cl2('translate', 960 + t * 3, 200, 0.8);
      } },

      approval: { dur: 16, still: 13, sky: '#1B2540', dark: true, view: [120, 38, 960, 482], draw: () => `
          ${[...Array(26)].map((_, i) => `<circle cx="${(i * 197) % 1500 - 150}" cy="${20 + (i * 83) % 210}" r="${1.2 + (i % 3) * 0.7}" fill="#fff" opacity=".${3 + i % 5}"/>`).join('')}
          <g data-k="cones"><path d="M355 -1100 L250 ${GY} H510 L405 -1100 Z" fill="#FFE2B0" opacity=".17"/><path d="M795 -1100 L690 ${GY} H950 L845 -1100 Z" fill="#FFE2B0" opacity=".17"/></g>${ground('#111A2E')}
          <ellipse cx="600" cy="${GY + 14}" rx="440" ry="42" fill="#2B3957"/><ellipse cx="600" cy="${GY + 6}" rx="440" ry="40" fill="#3A4A6E"/>
          ${[[380, 'm1'], [820, 'm2']].map(([x, k], i) => `${chief(k, x, i)}<path d="M${x - 66} ${GY - 62} H${x + 66} L${x + 56} ${GY + 14} H${x - 56} Z" fill="${C.coral}"/><path d="M${x + 24} ${GY - 62} H${x + 66} L${x + 56} ${GY + 14} H${x + 24} Z" fill="${C.coralD}"/><rect x="${x - 74}" y="${GY - 70}" width="148" height="14" rx="5" fill="#fff"/>${txt(x, GY - 16, L.approval.people[i][0], { s: 26, w: 900, c: '#fff' })}${txt(x, GY + 74, L.approval.people[i][1], { s: 18, c: '#fff' })}`).join('')}
          ${[0, 1].map((i) => g('copy' + i, `<rect x="-30" y="-38" width="60" height="76" rx="7" fill="#fff"/><path d="M-18 -20 h36 M-18 -6 h36 M-18 8 h22" stroke="${C.amber}" stroke-width="5" stroke-linecap="round"/>`)).join('')}
          ${g('case', `<path d="M-124 -122 h88 l16 18 h144 v226 h-248 Z" fill="${C.amberD}"/><rect x="-124" y="-98" width="248" height="220" rx="10" fill="${C.amber}"/><rect x="-108" y="-84" width="216" height="192" rx="7" fill="#fff"/>${L.approval.file.map(([a, b], i) => txt(-94, -66 + i * 46, a, { s: 13.5, w: 400, c: C.mute, a: 'start' }) + txt(-94, -45 + i * 46, b, { s: 18, w: 900, a: 'start' })).join('')}`)}
          ${[0, 1].map((i) => g('key' + i, `<circle cx="0" cy="-16" r="16" fill="none" stroke="${C.amber}" stroke-width="8"/><path d="M0 0 V38 M0 22 h13 M0 34 h10" stroke="${C.amber}" stroke-width="8" stroke-linecap="round"/>`)).join('')}`,
      tick (t, q) {
        q.cones.op(p(t, 3.4, 4.2)); q.case('translate', mix(-200, 600, p(t, 0.4, 2.2, out)), 196 + Math.sin(t * 1.6) * 4, 1);
        [0, 1].forEach((i) => { const f = p(t, 5.4, 7.4); const x = i ? 820 : 380; q['copy' + i]('translate', mix(600, x + (i ? -96 : 96), f), mix(230, GY - 108, f) - Math.sin(f * Math.PI) * 90, 1); q['copy' + i].op(t > 5.4 ? 1 : 0); const u = p(t, 8.6 + i * 0.25, 9.6 + i * 0.25, back); q['key' + i]('translate', x + (i ? 4 : 0), GY - (story.chiefs === 'bisht' ? 262 : 246) + Math.sin(t * 2 + i) * 5, Math.max(0.001, u)); q['key' + i].op(u > 0 ? 1 : 0); });
        blink(q, 'm1', t); blink(q, 'm2', t + 1.3);
      } },

      endings: { dur: 17, still: 16, sky: '#FFDDD0', view: [100, 66, 1000, 454], draw: () => `
          ${sun(1050, 150, 64, '#FFF0E9')}${ground()}${hero('hero', 168)}
          ${[340, 600, 860].map((x, i) => `${post(x - 72, 236)}${g('c' + i, crate('cc' + i, 70, short(i ? (A.other || [])[i - 1] || A.ask : A.ask), { fs: 16 }))}${post(x + 72, 236)}${bar('b' + i, x, 144, null)}
            ${[0, 1].map((j) => `<g transform="translate(${x + (j * 2 - 1) * (i === 2 ? 76 : 44)} 150)"><circle r="33" fill="#fff"/>${txt(0, 6, L.approval.people[j][0], { s: 17, w: 900 })}${g('v' + i + j, i === 0 ? check(24, -22, 17) : i === 1 && j === 1 ? cross(24, -22, 17) : '')}</g>`).join('')}
            ${i === 2 ? `<g transform="translate(${x} 150)">${g('cal', `<rect x="-31" y="-36" width="62" height="72" rx="9" fill="#fff" stroke="${C.navy}" stroke-width="4"/><rect x="-31" y="-36" width="62" height="20" rx="8" fill="${C.coral}"/>${txt(0, -21, L.endings.day, { s: 12.5, c: '#fff' })}${txt(0, 23, '1', { s: 35, w: 900, k: 'day' })}`)}</g>` : ''}
            ${g('r' + i, txt(x, GY + 38, L.endings.list[i][0], { s: 25, w: 900, c: ['#7FE0A6', '#FF9A8A', '#FFD08A'][i] }) + txt(x, GY + 62, L.endings.list[i][1], { s: 16, w: 400, c: '#fff' }))}`).join('')}`,
      tick (t, q) {
        const S0 = [0.8, 5.2, 9.6]; const days = A.days || 7;
        [340, 600, 860].forEach((x, i) => { const s = t - S0[i]; q['b' + i]('translate', x, GY - mix(46, 104, i ? 0 : p(s, 1.7, 2.6, back))); q['c' + i]('translate', i === 0 ? mix(x - 124, x + 6, p(s, 2.7, 3.9)) : i === 1 ? x - 124 + Math.sin(clamp((s - 2) / 0.8) * Math.PI) * 6 : x - 124, GY); q['r' + i].op(p(s, i === 2 ? 3.6 : 2, i === 2 ? 4.2 : 2.6)); [0, 1].forEach((j) => q['v' + i + j]('scaleAt', 24, -22, Math.max(0.001, p(s, 0.5 + j * 0.6, 1 + j * 0.6, back)))); });
        const each = 3.4 / days; q.day.text(clamp(Math.floor((t - S0[2]) / each) + 1, 1, days)); q.hero('translate', 168, GY - (t > 3 && t < 5 ? Math.abs(Math.sin((t - 3) * 6)) * 12 : 0)); blink(q, 'hero', t); q.cal('translate', 0, t > S0[2] && t < S0[2] + 3.4 ? -Math.abs(Math.sin((((t - S0[2]) / each) % 1) * Math.PI)) * 5 : 0);
      } },

      crowd: { dur: 15, still: 13.5, sky: '#F7A48E', view: [100, 66, 1000, 454], draw () {
        this.pawns = []; [9, 13, 16, 18, 15, 14, 17, 15, 12, 13, 14, 12].forEach((n, c) => { for (let r = 0; r < n; r++) this.pawns.push([282 + c * 27, 392 - r * 14.5]); });
        return `${sun(980, 190, 110, '#FFC5B4')}${ground()}
          ${g('scr', `<rect x="246" y="82" width="370" height="336" rx="18" fill="${C.navy}"/><rect x="258" y="94" width="346" height="312" rx="9" fill="#fff"/><path d="M400 418 h62 l12 24 h-86 Z" fill="${C.deep}"/>`)}
          <g>${this.pawns.map((_, i) => g('p' + i, `<circle cx="0" cy="-9" r="4.600" fill="${C.skin}"/><path d="M-6 4 V0 a6 6 0 0 1 12 0 V4 Z" fill="${[C.coral, C.navy, C.slate, C.coralD][(i * 7) % 4]}"/>`)).join('')}</g>
          ${S.asOf ? g('asof', `<rect x="-112" y="-18" width="224" height="36" rx="18" fill="#fff"/>${txt(0, 6, S.asOf, { s: 16 })}`, 'transform="translate(431 484)"') : ''}
          ${L.crowd.map((l, i) => g('q' + i, `<rect width="310" height="76" rx="16" fill="#fff"/><path d="M0 30 l-16 8 l16 10 Z" fill="#fff"/><circle cx="40" cy="38" r="20" fill="${C.coral}"/>${txt(40, 46, rtl ? '؟' : '?', { s: 24, w: 900, c: '#fff' })}${l.map((s, n) => txt(74, 34 + n * 21, s, { s: 17.5, a: 'start' })).join('')}`)).join('')}`;
      },
      tick (t, q) {
        const P = this.pawns; P.forEach(([ex, ey], i) => { const r1 = (i * 0.6180339) % 1; const row = (i * 0.7548776) % 1; const f = p(t, 5.2 + (i / P.length) * 1.9, 6.6 + (i / P.length) * 1.9); const come = p(t, 0.1 + r1 * 1.8, 1.4 + r1 * 1.8, out); const hop = t < 5 ? Math.abs(Math.sin(t * 5 + i)) * 5 : 0; q['p' + i]('translate', mix(120 + r1 * 960 - (1 - come) * 900 * (i % 2 ? 1 : -1), ex, f), mix(GY - 14 + row * 66 - hop, ey, f) - Math.sin(f * Math.PI) * 70, mix(1.5 + row * 1.9, 1.12, f)); });
        const k = p(t, 4.7, 5.6, back); q.scr('translate', 0, (1 - k) * 420); q.scr.op(clamp(k * 5)); [0, 1, 2].forEach((i) => { const u = p(t, 8.6 + i * 1.1, 9.3 + i * 1.1, back); q['q' + i]('translate', 640 + (1 - u) * 60, 96 + i * 96); q['q' + i].op(clamp(u * 1.5)); });
      } },

      tour: { dur: 6 * S.tour.length, still: 3, sky: '#FFF1EA', stops: S.tour.length, view: [110, 50, 980, 430], keep: true, draw () {
        const M = story.map; const z = Math.min(701 / M.w, 316 / M.h); const W = M.w * z; const H = M.h * z; const X = 600 - W / 2; const Y = 72 + (316 - H) / 2; const parts = S.tour.map(() => ''); this.boxes = S.tour.map(() => null); let rest = '';
        M.tiles.forEach((o) => { const r = [X + o.x * z, Y + o.y * z, o.w * z, o.h * z]; const s = (TILE[o.k] || TILE.lines)(...r, o); if (o.s === undefined || !parts[o.s] && parts[o.s] !== '') { rest += s; return; } parts[o.s] += s; const b = this.boxes[o.s]; this.boxes[o.s] = b ? [Math.min(b[0], r[0]), Math.min(b[1], r[1]), Math.max(b[2], r[0] + r[2]), Math.max(b[3], r[1] + r[3])] : [r[0], r[1], r[0] + r[2], r[1] + r[3]]; });
        this.boxes = this.boxes.map((b) => (b ? [b[0], b[1], b[2] - b[0], b[3] - b[1]] : [X, Y, W, H]));
        return `${ground()}<path d="M520 390 h160 l26 52 h-212 Z" fill="${C.deep}"/><rect x="${X - 13}" y="${Y - 13}" width="${W + 26}" height="${H + 26}" rx="16" fill="${C.navy}"/><rect x="${X}" y="${Y}" width="${W}" height="${H}" rx="5" fill="#FBEFEA"/>
          <rect x="${X + 9}" y="${Y + 5}" width="62" height="6" rx="3" fill="${C.navy}"/>${[...Array(M.tabs || 0)].map((_, i) => `<rect x="${X + 80 + i * 34}" y="${Y + 5}" width="30" height="7" rx="3.500" fill="${i === (M.tab || 0) ? C.coral : '#fff'}"/>`).join('')}${g('rest', rest)}
          ${parts.map((s, i) => g('t' + i, s, `data-stop="${i}" style="cursor:pointer"`)).join('')}<rect data-k="ring" fill="none" stroke="${C.coral}" stroke-width="4" rx="9" pointer-events="none"/>`;
      },
      tick (t, q, st) {
        const n = this.stops; const each = this.dur / n; const i = clamp(Math.floor(t / each), 0, n - 1); const u = t - i * each; const k = p(u, 0, 0.5, back) * (1 - (i < n - 1 ? p(u, each - 0.25, each) : 0));
        if (st.stop !== i) { st.stop = i; st.caption({ title: S.tour[i][0], text: S.tour[i][1] }); const e = q.root.querySelector(`[data-stop="${i}"]`); e.parentNode.insertBefore(e, q.root.querySelector('[data-k=ring]')); }
        const zoom = (b) => 1 + (b[2] > 400 ? 0.04 : 0.13) * k; const dim = mix(1, 0.32, p(t, 0, 0.6)); q.rest.op(dim);
        this.boxes.forEach((b, j) => { q['t' + j]('scaleAt', b[0] + b[2] / 2, b[1] + b[3] / 2, j === i ? zoom(b) : 1); q['t' + j].op(j === i ? 1 : dim); });
        const b = this.boxes[i]; const z = zoom(b); const w = b[2] * z + 8; const h = b[3] * z + 8; q.ring.set('x', b[0] + b[2] / 2 - w / 2); q.ring.set('y', b[1] + b[3] / 2 - h / 2); q.ring.set('width', w); q.ring.set('height', h); q.ring.op(k);
      } },

      words: { dur: 1, still: 1, sky: '#FFD8C8', view: [100, 66, 1000, 454], html: true, draw: () => ground(), tick () {} }
    };
    // the picture as SVG text, mirrored for a right-to-left language (the small dashboard is not: the real one is not either)
    const art = (id) => { const s = scenes[id]; flip = rtl && !s.keep; const body = s.draw(); const html = flip ? `<g transform="translate(1200 0) scale(-1 1)">${body}</g>` : body; const v = s.view; const view = flip ? [1200 - v[0] - v[2], v[1], v[2], v[3]] : v; flip = false; return { html, view: view.join(' ') }; };
    return { scenes, art };
  }
  // the welcome before the first chapter. Every story has it; one with its own words for it (chapters.hello) keeps them
  const GREETING = {
    en: { short: 'Welcome', title: 'Welcome {viewer}!', text: '' },
    ar: { short: 'الترحيب', title: 'مرحبًا {viewer}!', text: '' }
  };
  function greeted (story) {
    const text = {}; Object.keys(story.text).forEach((l) => { const S = story.text[l]; text[l] = S.chapters.hello ? S : { ...S, chapters: { hello: { ...(GREETING[l] || GREETING.en) }, ...S.chapters } }; }); return { ...story, text };
  }
  // {name} in the words becomes the name of the main character, {viewer} the name of the person who watches, and {total}, {to}... the
  // numbers (see numbers.js). Without a viewer, {viewer} leaves with the space or comma before it. The two marks around the
  // name keep an English name in an Arabic line, and the other way round, in its place.
  function named (raw, names = {}, numbers = null, viewer = '') {
    const story = greeted(raw);
    const text = {}; Object.keys(story.text).forEach((l) => { const n = names[l] || (story.names || {})[l] || Object.values(story.names || {})[0] || ''; const words = { name: n, ...StoryNumbers.tokens(numbers || story.numbers, l) }; text[l] = JSON.parse(JSON.stringify(story.text[l]), (k, v) => (typeof v === 'string' ? v.replace(/[\s,،]*\{viewer\}/g, (all) => (viewer ? all.replace('{viewer}', () => `\u2068${viewer}\u2069`) : '')).replace(/\{(\w+)\}/g, (all, k) => words[k] ?? all) : v)); });
    return { ...story, text };
  }
  window.StoryScenes = { make, named, greeted, ORDER: ['hello', 'limit', 'opening', 'request', 'tiers', 'checks', 'approval', 'endings', 'crowd', 'tour', 'words'] };
})();
