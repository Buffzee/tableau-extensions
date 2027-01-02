/* Picture Chart – Tableau Viz Extension
 * One measure over a few groups, as a picture that fits it: people, coins, steps, tiles or two sides. */
/* global VizCard, VizSheet, MemberColors, NumberText */
'use strict';

(function () {
  const { F, T, nth, dec, shown, member, ordered, colors, clip, pill, pillWide } = VizCard; const { text, number, cleanName, same, esc } = VizSheet;
  const DEFAULTS = {
    view: 'people', format: 'auto', headline: '{topShare} {top}', shape: 'person', coin: 0, capText: '', line: '', partLine: '', numberWords: '', compare: true, chip: true, order: 'data', // data | value | place
    aside: '', framed: '', flags: false, // steps: a group that is only written in the corner, a small flag beside a country; rows: a group with a frame around it
    unit: 'request', insight: ''
  };
  const SETS = { people: ['#1f2a44', '#e8503a', '#2f9fd0', '#f0a43a', '#7c8db5', '#22a35a'], rows: ['#e8503a', '#1f2a44', '#c9cdd6', '#f0a43a', '#7c8db5', '#22a35a'], sides: ['#1f2a44', '#e8503a'], coins: ['#c9cdd6', '#b7c0d6', '#f0a43a', '#f0a43a', '#e8503a'], steps: ['#f6b8a9', '#f29784', '#ee7460', '#e8503a', '#c63b27'], tiles: ['#c63b27', '#e8503a', '#ee7460', '#f29784', '#f6b8a9', '#f9d3c9', '#fbe3dd'] };

  // the words for a number on hover, one line each: Measure = Name: text with {value}
  const plainName = (t) => cleanName(t).replace(/[_\s]+/g, ' ').trim();
  const wordsFor = (cfg, y) => String(cfg.numberWords || '').split('\n').map((t) => t.match(/^([^=]+)=([^:]+)(?::(.*))?$/)).find((t) => t && same(plainName(t[1]), plainName(y.name)));
  function numberLine (cfg, y) {
    const line = wordsFor(cfg, y); if (!line) return [y.label, y.t];
    const value = y.n === null ? y.t : Math.abs(y.n) >= 10 && !/%/.test(y.t) ? F.full(Math.round(y.n)) : y.t; const words = (line[3] || '').trim() || '{value}'; return [line[2].trim(), words.includes('{value}') ? words.replace('{value}', value) : `${words} ${value}`];
  }
  // the measures of some rows: counts add up, an average is only true for a single row
  const numbersOf = (at, rows, nf) => nf.map((c) => {
    const q = at.map((i) => rows[i][c]); const name = cleanName(c); const label = VizCard.label(c); const t = text(q[0]);
    if (q.length > 1) return { name, label, n: null, t: VizCard.adds(c) ? F.full(q.reduce((a, d) => a + (number(d) || 0), 0)) : q.every((d) => text(d) === t) ? NumberText.tidy(t, NumberText.places([t])) : '' };
    return { name, label, n: number(q[0]), t: number(q[0]) === null ? t : NumberText.tidy(t, NumberText.places([t])) };
  });
  function build ({ rows }, enc, cfg, kit) {
    const gf = kit.col('group'); const sf = kit.col('split'); const vf = kit.col('value'); const nf = kit.used('numbers'); if (!gf || !vf) return { need: true };
    const by = new Map(); const sides = []; let total = 0;
    rows.forEach((r, i) => { const v = number(r[vf]); if (v === null) return; const g = text(r[gf]) || 'Unknown'; const s = sf ? text(r[sf]) || 'Unknown' : ''; if (sf && !sides.includes(s)) sides.push(s); if (!by.has(g)) by.set(g, { name: g, v: 0, by: new Map(), rows: [], numbers: [] }); const x = by.get(g); x.v += v; x.by.set(s, { v: ((x.by.get(s) || {}).v || 0) + v, rows: [...((x.by.get(s) || {}).rows || []), i] }); x.rows.push(i); total += v; });
    if (!by.size) return { empty: 'Nothing to show for these filters.' };
    if (cfg.view === 'people' && cfg.partLine && !sf) return { empty: 'This setup needs one more field: drag the parts to Split.' }; // without it the words would talk about a picture that is not there
    // a small group that would only take the room of a column: counted in the total, written in the corner
    let aside = null; if (cfg.view === 'steps' && cfg.aside) { const k = [...by.keys()].find((n) => same(n, cfg.aside)); if (k && by.size > 1) { aside = by.get(k); by.delete(k); } }
    by.forEach((x) => { x.numbers = numbersOf(x.rows, rows, nf); x.by.forEach((q) => { q.numbers = sf ? numbersOf(q.rows, rows, nf) : []; }); });
    let list = ordered(cfg, [...by.keys()]).map((n) => by.get(n)); if (cfg.order === 'value' || (cfg.view === 'tiles' && cfg.order === 'data')) list = [...list].sort((a, b) => b.v - a.v);
    const rank = [...list].sort((a, b) => b.v - a.v); rank.forEach((x, i) => { x.rank = i + 1; }); return { list, rank, aside, sides: ordered(cfg, sides), total, max: rank[0].v, value: VizCard.label(vf), adds: VizCard.adds(vf), numbers: nf.map(cleanName), cases: Number.isInteger(total) && VizCard.adds(vf) ? total : null, count: Number.isInteger(total) && VizCard.adds(vf) ? total : undefined };
  }
  // shares when the value is a count that adds up, the value itself otherwise
  const kind = (m, cfg) => (cfg.format !== 'auto' ? cfg.format : ['people', 'tiles', 'sides', 'rows'].includes(cfg.view) ? 'share' : 'short');
  const say = (m, cfg, v) => { const k = kind(m, cfg); return k === 'share' ? F.percent(m.total ? v / m.total : 0) : (F[k] || F.short)(v); };
  const words = (t, x) => { let ok = true; const s = String(t || '').replace(/\{([^{}]+)\}/g, (_, k) => { const n = x.numbers.find((q) => same(q.name, cleanName(k))); if (!n || !n.t) { ok = false; return ''; } return n.t; }); return ok ? s : ''; };
  const base = (cfg, m) => { const c = SETS[cfg.view] || SETS.people; if (cfg.view !== 'steps' && cfg.view !== 'coins') return c; const n = m.list.length; return n <= 1 ? [c[c.length - 1]] : m.list.map((_, i) => { const p = i / (n - 1) * (c.length - 1); const j = Math.min(c.length - 2, Math.floor(p)); return cfg.view === 'coins' ? c[Math.round(p)] : MemberColors.mix(c[j], c[j + 1], p - j); }); };
  const palette = (m, cfg) => colors(cfg, m.list.map((x) => x.name), base(cfg, m)); const panels = (m, cfg) => ['people', 'rows'].includes(cfg.view) && m.sides.length > 0; const sideSet = (cfg) => SETS[['people', 'rows'].includes(cfg.view) ? cfg.view : 'sides']; const sideColors = (m, cfg) => colors(cfg, m.sides, sideSet(cfg));
  const wrap = (k, i, label, w, body) => `<g data-k="${k}" class="mk" tabindex="0" role="button" aria-label="${esc(label)}" style="--d:${(i * 0.06).toFixed(2)}s">${w}${body}</g>`;
  const hit = (x, y, w, h) => `<rect class="hit" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(0, w).toFixed(1)}" height="${Math.max(0, h).toFixed(1)}"/>`;

  // ---------------------------------------------------------------- 100 people: one is 1 in 100
  const SHAPES = { person: 'M12 2.2a4 4 0 1 1 0 8 4 4 0 0 1 0-8ZM5 21.6V16a4.6 4.6 0 0 1 4.6-4.6h4.8A4.6 4.6 0 0 1 19 16v5.6a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1Z', dot: 'M12 1.5a10.5 10.5 0 1 1 0 21 10.5 10.5 0 0 1 0-21Z', square: 'M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Z' };
  const hundred = (list, total) => {
    const parts = list.map((x) => ({ x, e: total ? x.v / total * 100 : 0 })); parts.forEach((p) => { p.n = Math.floor(p.e); }); let left = total ? 100 - parts.reduce((s, p) => s + p.n, 0) : 0; [...parts].sort((a, b) => (b.e - b.n) - (a.e - a.n)).forEach((p) => { if (left > 0) { p.n++; left--; } });
    // a small group is never rounded away
    parts.forEach((p) => { if (p.x.v > 0 && !p.n) { p.n = 1; parts.reduce((a, b) => (b.n > a.n ? b : a)).n--; } }); return parts;
  };
  // the line above every hundred, "{Part} of 100 ...": the part it names, and the text for its share
  function partOf (m, cfg) {
    const k = (String(cfg.partLine || '').match(/\{([^{}]+)\}/) || [])[1]; const name = k && m.sides.find((q) => same(q, k) || same(shown(cfg, q), k)); if (!name) return null;
    return { name, text: (e) => cfg.partLine.replace(`{${k}}`, e > 0 && e < 0.5 ? 'Under 1' : e === 0 ? 'None' : String(Math.round(e))) };
  }
  // with a field on Split: a hundred for every group, side by side
  function crowds (m, cfg, { W, H, fs }) {
    const c = sideColors(m, cfg); const n = m.list.length; const lead = partOf(m, cfg); const head = fs + 14 + (lead ? fs + 7 : 0); let per = n; let best = 0; for (let k = 1; k <= n; k++) { const q = Math.min((W / k - 22) / 10, (H / Math.ceil(n / k) - head - 6) / 10); if (q > best * 1.02) { best = q; per = k; } } const lines = Math.ceil(n / per); const pw = W / per; const ph = H / lines; const gx = Math.min((pw - 22) / 10, best * 1.3); const gy = Math.min((ph - head - 6) / 10, best * 1.45); const z = Math.max(2, best * 0.86); let s = '';
    m.list.forEach((x, i) => {
      const X = pw * (i % per) + (pw - gx * 10) / 2; const Y = ph * Math.floor(i / per); const y0 = Y + head; const parts = hundred(m.sides.map((q, j) => ({ j, v: (x.by.get(q) || {}).v || 0 })), x.v); let k = 0; s += T(X + gx * 5, Y + fs + 2, clip(shown(cfg, x.name), pw - 10, fs + 1, 900), { a: 'middle', c: 'h', s: fs + 1 }); if (lead) { const p = parts.find((q) => m.sides[q.x.j] === lead.name); s += T(X + gx * 5, Y + fs * 2 + 8, clip(lead.text(p && p.x.v ? p.e : 0), pw - 6, fs, 700), { a: 'middle', s: fs, w: 700, f: MemberColors.mix(c.get(lead.name), '#000000', 0.18) }); }
      parts.forEach((p) => { if (!p.n) return; const a = k; let d = ''; let h = ''; for (; k < a + p.n; k++) d += `<use href="#vcs" transform="translate(${(X + (k % 10) * gx + (gx - z) / 2).toFixed(1)} ${(y0 + Math.floor(k / 10) * gy + (gy - z) / 2).toFixed(1)}) scale(${(z / 24).toFixed(3)})"/>`; for (let r = Math.floor(a / 10); r <= Math.floor((k - 1) / 10); r++) { const s0 = Math.max(a, r * 10); const e0 = Math.min(k, (r + 1) * 10); h += hit(X + (s0 - r * 10) * gx, y0 + r * gy, (e0 - s0) * gx, gy); } const q = m.sides[p.x.j]; s += wrap(`s:${i}:${p.x.j}`, i, `${shown(cfg, x.name)}, ${shown(cfg, q)}: ${F.percent(p.x.v / x.v)}`, h, `<g fill="${c.get(q)}">${d}</g>`); });
    });
    return `<defs><path id="vcs" d="${SHAPES[cfg.shape] || SHAPES.person}"/></defs>${s}`;
  }
  function people (m, cfg, box) {
    if (panels(m, cfg)) return crowds(m, cfg, box); const { W, H, fs } = box;
    const c = palette(m, cfg); const parts = hundred(m.list, m.total);
    const f = facts(m, cfg); const top = cfg.headline ? fs + 16 : 0; let s = cfg.headline ? T(4, fs + 5, clip(cfg.headline.replace(/\{(\w+)\}/g, (a, k) => f[k] ?? a), W, fs + 6, 900), { s: fs + 6, w: 900, f: c.get(m.rank[0].name) }) : ''; let cols = 10; let best = 0; [5, 10, 20, 25].forEach((k) => { const q = Math.min(W / k, (H - top) / (100 / k)); if (q > best * 1.12) { best = q; cols = k; } }); const rows = 100 / cols; const gx = Math.min(W / cols, best * 1.5); const gy = Math.min((H - top) / rows, best * 1.35); const z = best * 0.86; let i = 0; const x0 = 0; const y0 = top + (H - top - gy * rows) / 2;
    parts.forEach((p, k) => { let d = ''; const a = i; for (; i < a + p.n; i++) d += `<use href="#vcs" transform="translate(${(x0 + (i % cols) * gx + (gx - z) / 2).toFixed(1)} ${(y0 + Math.floor(i / cols) * gy + (gy - z) / 2).toFixed(1)}) scale(${(z / 24).toFixed(3)})"/>`; let h = ''; for (let r = Math.floor(a / cols); r <= Math.floor((a + p.n - 1) / cols); r++) { const s0 = Math.max(a, r * cols); const e0 = Math.min(a + p.n, (r + 1) * cols); h += hit(x0 + (s0 - r * cols) * gx, y0 + r * gy, (e0 - s0) * gx, gy); } if (p.n) s += wrap('g:' + m.list.indexOf(p.x), k, `${shown(cfg, p.x.name)}: ${say(m, { ...cfg, format: 'share' }, p.x.v)}`, h, `<g fill="${c.get(p.x.name)}">${d}</g>`); });
    return `<defs><path id="vcs" d="${SHAPES[cfg.shape] || SHAPES.person}"/></defs>${s}`;
  }
  // ---------------------------------------------------------------- stacks of coins
  const nice = (v) => { const e = 10 ** Math.floor(Math.log10(v)); return [1, 2, 2.5, 5, 10].map((k) => k * e).find((x) => x >= v * 0.999); };
  const coinText = (m, cfg) => (F[kind(m, cfg)] || F.short)(coinOf(m, cfg));
  const coinOf = (m, cfg) => +cfg.coin || nice(m.max / 18);
  function coins (m, cfg, { W, H, fs, wide }) {
    const c = palette(m, cfg); const cw = W / m.list.length; const chips = m.list.map((x) => words(cfg.line, x)); const has = chips.some(Boolean); const foot = fs + 10 + (has ? fs + 16 : 0); const unit = coinOf(m, cfg); const top = fs + 22; const n = Math.max(1, m.max / unit); const rx = Math.min(44, cw * 0.36); const ry = rx * 0.24; const t = Math.min(12, (H - foot - top - ry * 2) / n); const y0 = H - foot - ry - 4; let s = '';
    m.list.forEach((x, i) => { const cx = cw * (i + 0.5); const col = c.get(x.name); const edge = MemberColors.mix(col, '#000000', 0.2); const k = Math.max(0, x.v / unit); const full = Math.floor(k + 1e-6); const rest = k - full; let o = ''; const coin = (y, h) => `<path d="M${(cx - rx).toFixed(1)} ${(y - h).toFixed(1)}V${y.toFixed(1)}a${rx.toFixed(1)} ${ry.toFixed(1)} 0 0 0 ${(2 * rx).toFixed(1)} 0V${(y - h).toFixed(1)}Z" fill="${edge}"/><ellipse cx="${cx.toFixed(1)}" cy="${(y - h).toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="${col}" stroke="#fff" stroke-width="1"/>`;
      for (let j = 0; j < full; j++) o += coin(y0 - j * t, t * 0.72); if (rest > 0.04) o += coin(y0 - full * t, t * 0.72 * rest); if (k > 0) { const ty = y0 - full * t - (rest > 0.04 ? t * 0.72 * rest : 0) + (rest > 0.04 ? 0 : t * 0.28); o += `<ellipse cx="${cx.toFixed(1)}" cy="${ty.toFixed(1)}" rx="${(rx * 0.68).toFixed(1)}" ry="${(ry * 0.62).toFixed(1)}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.4"/>`; }
      const high = y0 - k * t - ry - 8; o += T(cx, high, say(m, cfg, x.v), { a: 'middle', c: 'h', s: fs + 4 }) + T(cx, y0 + ry + fs + 10, clip(shown(cfg, x.name), cw - 6, fs + 0.5, 700), { a: 'middle', c: 'b', s: fs + 0.5 }); if (chips[i]) { const p = Math.min(fs - 1, 13); o += cfg.chip !== false && pillWide(chips[i], p, 7) < cw - 2 ? pill(cx, H - (fs + 8) / 2 - 1, chips[i], { s: p, pad: 7, bg: '#e9f5ee', f: '#17804a' }) : T(cx, H - 5, clip(chips[i], cw - 4, p, 400), { a: 'middle', c: 'm', s: p }); }
      s += wrap('g:' + i, i, `${shown(cfg, x.name)}: ${say(m, cfg, x.v)}`, hit(cx - cw / 2 + 2, 0, cw - 4, H), o); }); return s;
  }
  // ---------------------------------------------------------------- steps
  // a small round flag for the groups that are a country, by the name in the data or the name shown. The files are in flags/
  const FLAGS = { 'saudi arabia': 'sa', saudi: 'sa', india: 'in', bangladesh: 'bd', pakistan: 'pk', egypt: 'eg', yemen: 'ye', 'european + eu': 'eu', 'european union': 'eu', europe: 'eu', 'rest of the world': 'world', 'other countries': 'world', other: 'world' };
  const flagOf = (cfg, x) => (cfg.flags ? FLAGS[x.name.trim().toLowerCase()] || FLAGS[shown(cfg, x.name).trim().toLowerCase()] || null : null);
  const flag = (code, x, y, d) => `<image href="flags/${code}.svg" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${d}" height="${d}" preserveAspectRatio="xMidYMid slice" clip-path="url(#vcflag)"/><circle cx="${(x + d / 2).toFixed(1)}" cy="${(y + d / 2).toFixed(1)}" r="${(d / 2).toFixed(1)}" fill="none" stroke="#141b2d" stroke-opacity=".14"/>`;
  // the words under the number: {value} is the full number, {share} its share of all
  const capOf = (cfg, x, m) => String(cfg.capText || '').replace(/\{value\}/gi, F.full(x.v)).replace(/\{share\}/gi, F.percent(m.total ? x.v / m.total : 0));
  function steps (m, cfg, { W, H, fs, wide }) {
    const c = palette(m, cfg); const cw = W / m.list.length; const lines = m.list.map((x) => member(cfg, x.name).sub || words(cfg.line, x)); const has = lines.some(Boolean);
    // the flag stands before the name when every name leaves room for it, else above the names, all in one line
    const codes = m.list.map((x) => flagOf(cfg, x)); const any = codes.some(Boolean); const beside = any && m.list.every((x, i) => !codes[i] || wide(shown(cfg, x.name), fs + 0.5, 700) + fs + 11 <= cw - 6); const d = !any ? 0 : beside ? fs + 5 : Math.round(Math.max(16, Math.min(fs * 2, cw * 0.4))); const over = any && !beside ? d + 5 : 0;
    const foot = fs + 12 + (has ? fs + 6 : 0) + over + (beside ? 3 : 0); const big = Math.min(26, cw * 0.22, fs + 11); const top = big + (cfg.capText ? fs + 6 : 0) + 10; const base0 = H - foot; let s = ''; const cap = kind(m, cfg) === 'percent' && m.max <= 1 ? 1 : m.max;
    const name = (x, i, cx, w) => {
      const label = clip(shown(cfg, x.name), w, fs + 0.5, 700); const o = { a: 'middle', c: 'b', s: fs + 0.5 }; if (!codes[i]) return T(cx, base0 + over + (beside ? 3 : 0) + fs + 7, label, o);
      if (!beside) return flag(codes[i], cx - d / 2, base0 + 6, d) + T(cx, base0 + over + fs + 7, label, o);
      const left = cx - (d + 5 + wide(label, fs + 0.5, 700)) / 2; return flag(codes[i], left, base0 + 5, d) + T(left + d + 5, base0 + fs + 10, label, { c: 'b', s: fs + 0.5 });
    };
    m.list.forEach((x, i) => { const X = cw * i; const w = cw - 6; const h = Math.max(3, (base0 - top) * x.v / cap); const y = base0 - h; const cx = X + w / 2; const r = Math.min(10, h); const o = `<path d="M${X.toFixed(1)} ${base0}V${(y + r).toFixed(1)}a${r} ${r} 0 0 1 ${r} ${-r}h${(w - 2 * r).toFixed(1)}a${r} ${r} 0 0 1 ${r} ${r}V${base0}Z" fill="${c.get(x.name)}"/>${T(cx, y - (cfg.capText ? fs + 10 : 9), say(m, cfg, x.v), { a: 'middle', c: 'h', s: big })}${cfg.capText ? T(cx, y - 8, clip(capOf(cfg, x, m), w, fs - 1, 700), { a: 'middle', c: 'ax' }) : ''}${name(x, i, cx, w)}${lines[i] ? T(cx, base0 + over + (beside ? 3 : 0) + fs * 2 + 11, clip(lines[i], w, fs - 1, 400), { a: 'middle', c: 'm' }) : ''}`; s += wrap('g:' + i, i, `${shown(cfg, x.name)}: ${say(m, cfg, x.v)}`, hit(X, 0, cw, H), o); });
    const off = m.aside ? T(W - 4, fs, `${m.adds ? `${F.full(m.aside.v)} ${cfg.unit}${m.aside.v === 1 ? '' : 's'}` : say(m, cfg, m.aside.v)}: ${shown(cfg, m.aside.name)}`, { a: 'end', c: 'ax' }) : '';
    return `${any ? '<defs><clipPath id="vcflag" clipPathUnits="objectBoundingBox"><circle cx=".5" cy=".5" r=".5"/></clipPath></defs>' : ''}${s}<path d="M0 ${base0}H${W}" stroke="#c9cdd6" stroke-width="1.5"/>${off}`;
  }
  // ---------------------------------------------------------------- tiles
  function squarify (list, X, Y, W, H) {
    const out = []; let rest = list.filter((x) => x.v > 0); let [x, y, w, h] = [X, Y, W, H]; const worst = (row, side, k) => { const s = row.reduce((a, q) => a + q.v, 0) * k; return Math.max(...row.map((q) => Math.max(side * side * q.v * k / (s * s), s * s / (side * side * q.v * k)))); };
    while (rest.length) { const k = w * h / rest.reduce((a, q) => a + q.v, 0); const side = Math.min(w, h); let row = [rest[0]]; let i = 1; while (i < rest.length && worst([...row, rest[i]], side, k) <= worst(row, side, k)) row.push(rest[i++]); rest = rest.slice(i); const s = row.reduce((a, q) => a + q.v, 0) * k; if (w >= h) { const rw = s / h; let cy = y; row.forEach((q) => { const rh = q.v * k / rw; out.push([q, x, cy, rw, rh]); cy += rh; }); x += rw; w -= rw; } else { const rh = s / w; let cx = x; row.forEach((q) => { const rw = q.v * k / rh; out.push([q, cx, y, rw, rh]); cx += rw; }); y += rh; h -= rh; } }
    return out;
  }
  function tiles (m, cfg, { W, H, fs, wide }) {
    const c = palette(m, cfg); return squarify(m.list, 0, 0, W, H).map(([x, X, Y, w, h], i) => { const col = c.get(x.name); const ink = MemberColors.ink(col); const g = 2.5; const big = Math.max(12, Math.min(34, w * 0.2, h * 0.3)); const pad = Math.min(16, w * 0.09); const t = say(m, cfg, x.v); let o = `<rect x="${(X + g).toFixed(1)}" y="${(Y + g).toFixed(1)}" width="${Math.max(1, w - 2 * g).toFixed(1)}" height="${Math.max(1, h - 2 * g).toFixed(1)}" rx="${Math.min(11, w / 5, h / 5).toFixed(1)}" fill="${col}"/>`;
      if (h > big + 12 && wide(t, big, 900) < w - pad * 2) { o += T(X + g + pad, Y + g + pad * 0.6 + big, t, { s: big, w: 900, f: ink }); const y2 = Y + g + pad * 0.6 + big + fs + 6; if (y2 < Y + h - 6 && w > 50) { o += T(X + g + pad, y2, clip(shown(cfg, x.name), w - pad * 2 - 4, fs, 700), { s: fs, w: 700, f: ink }); const l = words(cfg.line, x); if (l && Y + h - pad - 2 > y2 + fs + 4) o += T(X + g + pad, Y + h - pad, clip(l, w - pad * 2 - 4, fs - 1, 700), { s: fs - 1, w: 700, f: ink }); } }
      return wrap('g:' + m.list.indexOf(x), i, `${shown(cfg, x.name)}: ${t}`, '', o); }).join('');
  }
  // ---------------------------------------------------------------- two sides
  function sides (m, cfg, { W, H, fs, wide }) {
    const [A, B] = m.sides; if (!A || !B) return `<text x="${W / 2}" y="${H / 2}" text-anchor="middle" class="m">Drag a field with two values to Split.</text>`; const c = sideColors(m, cfg); const head = fs + 16; const mid = Math.max(...m.list.map((x) => wide(shown(cfg, x.name), fs, 700))) + 26; const step = (H - head) / m.list.length; const lw = wide('88.8%', fs, 900) + 10; const half = (W - mid) / 2; const mx = Math.max(...m.list.flatMap((x) => [A, B].map((s) => (x.by.get(s) || {}).v || 0))) || 1; const h = Math.min(30, step * 0.52); const L = half; const R = half + mid;
    let s = T(L, fs + 2, `◀ ${shown(cfg, A)}`, { a: 'end', w: 900, f: c.get(A) }) + T(R, fs + 2, `${shown(cfg, B)} ▶`, { w: 900, f: c.get(B) });
    m.list.forEach((x, i) => { const y = head + step * i + step / 2; s += T(half + mid / 2, y + fs * 0.36, shown(cfg, x.name), { a: 'middle', c: 'b' }); [A, B].forEach((q, j) => { const v = (x.by.get(q) || {}).v || 0; const w = Math.max(v ? 4 : 0, (half - lw) * v / mx); const X = j ? R : L - w; s += wrap(`s:${i}:${j}`, i, `${shown(cfg, x.name)}, ${shown(cfg, q)}: ${say(m, cfg, v)}`, hit(j ? R : 0, y - step / 2, half, step), `<rect x="${X.toFixed(1)}" y="${(y - h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(8, w / 2)}" fill="${c.get(q)}"/>${T(j ? R + w + 7 : L - w - 7, y + fs * 0.36, say(m, cfg, v), { a: j ? 'start' : 'end', w: 900 })}`); }); }); return s;
  }
  // ---------------------------------------------------------------- rows
  // every group is a full bar, divided into its parts: how the parts change from group to group. One group alone is drawn large.
  function rows (m, cfg, { W, H, fs, wide }) {
    if (!m.sides.length) return `<text x="${W / 2}" y="${H / 2}" text-anchor="middle" class="m">Drag the field with the parts to Split.</text>`;
    const c = sideColors(m, cfg); const many = (v) => (m.adds ? `${F.full(v)} ${cfg.unit}${v === 1 ? '' : 's'}` : F.full(v)); const at = (x, q) => (x.by.get(q) || {}).v || 0; const key = (i, x, q, j) => [`s:${i}:${j}`, i, `${shown(cfg, x.name)}, ${shown(cfg, q)}: ${F.percent(x.v ? at(x, q) / x.v : 0)}`];
    if (m.list.length === 1) {
      const x = m.list[0]; const big = Math.min(fs * 2.6, H * 0.12, W * 0.07); const h = Math.min(130, H * 0.34); const own = m.sides.filter((q) => at(x, q) > 0); const free = Math.max(0, H - big - h - big * 2.4); const top = free * 0.22; const y0 = top + big + free * 0.24; const y1 = y0 + h + free * 0.2; const col = W / own.length; let X = 0;
      let s = T(0, top + big * 0.86, F.full(x.v), { c: 'h', s: big }) + T(wide(F.full(x.v), big, 900) + 12, top + big * 0.86, clip(shown(cfg, x.name), W - wide(F.full(x.v), big, 900) - 14, fs, 700), { c: 'ax', s: fs });
      own.forEach((q, k) => {
        const j = m.sides.indexOf(q); const v = at(x, q); const w = Math.max(6, (W - 5 * (own.length - 1)) * v / x.v); const t = F.percent(v / x.v); const z = Math.min(26, h * 0.36); const end = k === own.length - 1 && k > 0; const tx = end ? W : own.length > 2 ? col * k : X; const a = end ? 'end' : 'start'; const tone = MemberColors.mix(c.get(q), '#000000', 0.12);
        s += wrap(...key(0, x, q, j), hit(X, y0, w, H - y0), `<rect x="${X.toFixed(1)}" y="${y0.toFixed(1)}" width="${Math.min(w, W - X).toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(12, w / 3)}" fill="${c.get(q)}"/>${wide(t, z, 900) + 20 < w ? T(X + w / 2, y0 + h / 2 + z * 0.36, t, { a: 'middle', s: z, w: 900, f: MemberColors.ink(c.get(q)) }) : ''}${T(tx, y1 + fs, clip(shown(cfg, q), col, fs + 1, 700), { a, s: fs + 1, w: 700, f: tone })}${T(tx, y1 + fs + big, F.full(v), { a, c: 'h', s: big * 0.94 })}${member(cfg, q).sub ? T(tx, y1 + fs * 2 + big + 5, clip(member(cfg, q).sub, col, fs - 1, 400), { a, c: 'm' }) : ''}`); X += w + 5;
      }); return s;
    }
    const lab = Math.min(W * 0.3, Math.max(...m.list.map((x) => Math.max(wide(shown(cfg, x.name), fs + 1, 700), wide(many(x.v), fs - 1, 700)))) + 26); const step = H / m.list.length; const h = Math.max(12, Math.min(34, step * 0.46)); const room = W - lab - 10; let s = '';
    m.list.forEach((x, i) => {
      const y = step * i + step / 2; let X = lab; if (cfg.framed && same(cfg.framed, x.name)) s += `<rect x="1" y="${(y - step * 0.45).toFixed(1)}" width="${W - 2}" height="${(step * 0.9).toFixed(1)}" rx="12" fill="#fff8ec" stroke="#f0a43a" stroke-width="1.2" stroke-dasharray="5 4"/>`;
      s += T(10, y - 1, clip(shown(cfg, x.name), lab - 14, fs + 1, 700), { c: 'b', s: fs + 1 }) + T(10, y + fs + 2, clip(many(x.v), lab - 14, fs - 1, 700), { c: 'ax' }); const own = m.sides.filter((q) => at(x, q) > 0);
      own.forEach((q, k) => {
        const v = at(x, q); const w = Math.max(4, (room - 3 * (own.length - 1)) * v / x.v); const p = F.percent(v / x.v); const ink = MemberColors.ink(c.get(q)); const t = [`${F.full(v)} · ${p}`, p].find((t) => wide(t, fs, 800) + 22 < w) || ''; const end = k === own.length - 1 && k > 0;
        s += wrap(...key(i, x, q, m.sides.indexOf(q)), hit(X, y - step / 2, w, step), `<rect x="${X.toFixed(1)}" y="${(y - h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(h / 2, w / 2).toFixed(1)}" fill="${c.get(q)}"/>${t ? T(end ? X + w - 12 : X + 12, y + fs * 0.36, t, { a: end ? 'end' : 'start', w: 800, f: ink }) : ''}`); X += w + 3;
      });
    }); return s;
  }
  const draw = (m, cfg, box) => ({ people, coins, steps, tiles, sides, rows }[cfg.view] || people)(m, cfg, box);

  function tip (k, m, cfg) {
    const [t, i, j] = k.split(':'); const x = m.list[i]; const count = m.adds && m.count !== undefined; const unit = cfg.unit.charAt(0).toUpperCase() + cfg.unit.slice(1) + 's'; const c = palette(m, cfg).get(x.name);
    if (t === 's' && panels(m, cfg)) {
      const q = m.sides[j]; const v = x.by.get(q); const others = m.list.filter((y) => y !== x).map((y) => `${shown(cfg, y.name)} ${F.percent(((y.by.get(q) || {}).v || 0) / y.v)}`);
      return { title: m.list.length > 1 ? `${shown(cfg, x.name)}: ${shown(cfg, q)}` : shown(cfg, q), color: sideColors(m, cfg).get(q), lines: [[count ? unit : m.value, `${F.full(v.v)} of ${F.full(x.v)} (${F.percent(v.v / x.v)})`], ...v.numbers.filter((y) => y.t).map((y) => numberLine(cfg, y))], say: [member(cfg, q).sub, others.length && others.length < 6 ? `In the other groups: ${others.join(', ')}.` : ''], rows: v.rows };
    }
    if (t === 's') { const q = m.sides[j]; const v = (x.by.get(q) || { v: 0, rows: [], numbers: [] }); const o = m.sides[1 - j]; const all = m.list.reduce((s, y) => s + ((y.by.get(q) || {}).v || 0), 0); return { title: `${shown(cfg, x.name)}, ${shown(cfg, q)}`, color: sideColors(m, cfg).get(q), lines: [[count ? unit : m.value, F.full(v.v)], [`Of all ${shown(cfg, q)}`, F.percent(all ? v.v / all : 0)], [`${shown(cfg, x.name)} together`, F.percent(m.total ? x.v / m.total : 0)], ...v.numbers.filter((y) => y.t).map((y) => numberLine(cfg, y))], say: [x.v ? `In this group, ${F.percent(v.v / x.v)} are ${shown(cfg, q)} and ${F.percent(1 - v.v / x.v)} ${shown(cfg, o)}.` : ''], rows: v.rows }; }
    const mean = m.list.length ? m.list.reduce((s, y) => s + y.v, 0) / m.list.length : 0; const before = m.list[i - 1]; const share = kind(m, cfg) === 'share'; const f = F[kind(m, cfg)] || F.short; const lines = [share ? !(cfg.view === 'steps' && /\{value\}/i.test(cfg.capText)) && [count ? unit : m.value, F.full(x.v)] : F.full(x.v) !== f(x.v) && kind(m, cfg) !== 'percent' && ['Exactly', F.full(x.v)], count && !share && !(cfg.view === 'steps' && /\{share\}/i.test(cfg.capText)) && ['Share of all', F.percent(x.v / m.total)], (cfg.compare || !['coins', 'steps'].includes(cfg.view)) && ['Place', x.rank === 1 ? `highest of ${m.list.length}` : x.rank === m.list.length ? `lowest of ${m.list.length}` : `${nth(x.rank)} of ${m.list.length}`], ...x.numbers.filter((q) => q.t && (wordsFor(cfg, q) || !String(cfg.line).toLowerCase().includes(`{${q.name.toLowerCase()}}`))).map((q) => numberLine(cfg, q))];
    const says = []; if (cfg.view === 'people') says.push(`About ${Math.max(x.v ? 1 : 0, Math.round(x.v / m.total * 100))} in every 100 ${cfg.unit}s.`); if (cfg.view === 'coins') says.push(`One coin is ${coinText(m, cfg)}.`); if (cfg.compare && before && before.v && ['coins', 'steps'].includes(cfg.view)) { const d = x.v / before.v - 1; says.push(kind(m, cfg) === 'percent' && +dec(Math.abs(x.v - before.v) * 100) ? `${dec(Math.abs(x.v - before.v) * 100)} points ${x.v >= before.v ? 'above' : 'below'} ${shown(cfg, before.name)}.` : Math.abs(d) < 0.005 ? `The same as ${shown(cfg, before.name)}.` : `${F.percent(Math.abs(d))} ${d > 0 ? 'more' : 'less'} than ${shown(cfg, before.name)}.`); } if (cfg.view === 'tiles' && mean) says.push(x.v / mean >= 1.05 ? `${dec(x.v / mean)} times the average group.` : '');
    return { title: shown(cfg, x.name), color: c, lines, say: says, rows: x.rows };
  }
  function facts (m, cfg) { const a = m.rank[0]; const z = m.rank[m.rank.length - 1]; const o = { top: shown(cfg, a.name), topShare: F.percent(m.total ? a.v / m.total : 0), topValue: say(m, { ...cfg, format: cfg.format === 'auto' ? 'short' : cfg.format }, a.v), low: shown(cfg, z.name), lowValue: say(m, { ...cfg, format: cfg.format === 'auto' ? 'short' : cfg.format }, z.v), first: shown(cfg, m.list[0].name), firstValue: say(m, cfg, m.list[0].v), last: shown(cfg, m.list[m.list.length - 1].name), lastValue: say(m, cfg, m.list[m.list.length - 1].v), coin: coinText(m, cfg) };
    // the two largest neighbors, for ages and other ranges
    if (m.list.length > 2) { let b = 0; m.list.forEach((x, i) => { if (i && m.list[i - 1].v + x.v > m.list[b].v + m.list[b + 1].v) b = i - 1; }); o.pair = `${shown(cfg, m.list[b].name)} and ${shown(cfg, m.list[b + 1].name)}`; o.pairShare = F.percent(m.total ? (m.list[b].v + m.list[b + 1].v) / m.total : 0); }
    if (m.adds && m.total) m.list.forEach((x) => { o[`share of ${shown(cfg, x.name)}`] = F.percent(x.v / m.total); });
    // what a part makes up in the first and the last group
    m.sides.forEach((q) => { const a = m.list[0]; const z = m.list[m.list.length - 1]; const p = (x) => F.percent(x.v ? ((x.by.get(q) || {}).v || 0) / x.v : 0); o[`first ${shown(cfg, q)}`] = p(a); o[`last ${shown(cfg, q)}`] = p(z); });
    m.sides.forEach((q) => { const n = m.list.reduce((s, x) => s + ((x.by.get(q) || {}).v || 0), 0); o[`share of ${shown(cfg, q)}`] = F.percent(m.total ? n / m.total : 0); });
    m.numbers.forEach((n, i) => { const q = m.list.map((x) => ({ x, v: parseFloat((x.numbers[i].t || '').replace(/[^\d.-]/g, '')) })).filter((y) => Number.isFinite(y.v)).sort((p, r) => r.v - p.v); if (q.length) { o[`top of ${n}`] = shown(cfg, q[0].x.name); o[`top ${n}`] = q[0].x.numbers[i].t; } }); return o; }
  VizCard.start({
    defaults: DEFAULTS, shelves: ['group', 'split', 'value', 'numbers'], needs: (e) => (e.group || []).length && (e.value || []).length, hint: '<b>Drag a field to Group and a number to Value</b><br>Then choose a picture in Format Extension.', build, draw, tip, facts,
    legend: (m, cfg) => { if (cfg.view !== 'people' && (cfg.view !== 'rows' || m.list.length === 1)) return []; if (panels(m, cfg)) { const k = sideColors(m, cfg); return m.sides.map((x) => [shown(cfg, x), k.get(x)]); } const c = palette(m, cfg); return m.list.map((x) => [shown(cfg, x.name), c.get(x.name)]); },
    context: (m, cfg) => ({ members: [...(m.aside ? [{ name: m.aside.name, color: '#c9cdd6' }] : []), ...m.list.map((x, i) => ({ name: x.name, color: base(cfg, m)[i % base(cfg, m).length] })), ...m.sides.map((s, i) => ({ name: s, side: true, color: sideSet(cfg)[i % sideSet(cfg).length] }))], split: m.sides.length > 0, numbers: m.numbers })
  });
})();
