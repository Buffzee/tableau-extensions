/* Heat Grid – Tableau Viz Extension
 * Two dimensions as a grid of cells, such as weekday by hour. The curve on top adds up the columns, the bars beside it the rows. */
/* global VizCard, VizSheet, MemberColors */
'use strict';

(function () {
  const { F, T, nth, plural, pill, pillWide, shown, ordered } = VizCard; const { text, number, esc } = VizSheet;
  const DEFAULTS = {
    weekStart: 0, loColor: '#fff3ef', hiColor: '#c63b27', showTop: true, topText: 'By hour', tagText: 'busiest', showSide: true, sideText: 'Share of week', showValues: false, everyCol: 0, round: 6,
    unit: 'request', perText: 'on an average day', insight: 'Busiest: {row} at {col}. Calmest: {quietRow} at {quietCol}'
  };
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']; const dayOf = (t) => (t.length > 2 ? DAYS.findIndex((d) => d.toLowerCase().startsWith(t.toLowerCase())) : -1);
  const two = (n) => String(n).padStart(2, '0');

  // hours 0–23 and weekdays are known: the empty ones are drawn too, and the days start where the week starts
  function axis (values, field, cfg) {
    const names = [...new Set(values.map((v) => v.t))]; const nums = new Map(values.map((v) => [v.t, v.n]));
    if (names.length && names.every((n) => dayOf(n) >= 0)) return { kind: 'day', items: Array.from({ length: 7 }, (_, i) => (i + (+cfg.weekStart || 0)) % 7).map((d) => ({ key: names.find((n) => dayOf(n) === d) || DAYS[d], label: DAYS[d].slice(0, 3), long: DAYS[d] })) };
    if (/hour/i.test(field) && names.every((n) => Number.isInteger(nums.get(n)) && nums.get(n) >= 0 && nums.get(n) < 24)) return { kind: 'hour', items: Array.from({ length: 24 }, (_, h) => ({ key: names.find((n) => nums.get(n) === h) || ' ' + h, label: two(h), long: `${two(h)}:00–${two((h + 1) % 24)}:00`, at: `${two(h)}:00` })) };
    const list = names.every((n) => nums.get(n) !== null) ? names.sort((a, b) => nums.get(a) - nums.get(b)) : ordered(cfg, names); return { kind: 'list', items: list.map((n) => ({ key: n, label: shown(cfg, n), long: shown(cfg, n) })) };
  }
  function build ({ rows }, enc, cfg, kit) {
    const rf = kit.col('rows'); const cf = kit.col('cols'); const vf = kit.col('value'); const df = kit.col('days'); if (!rf || !cf || !vf) return { need: true };
    const read = (f) => rows.map((r) => ({ t: text(r[f]) || 'Unknown', n: number(r[f]) })); const rv = read(rf); const cv = read(cf); const R = axis(rv, rf, cfg); const C = axis(cv, cf, cfg);
    const ri = new Map(R.items.map((x, i) => [x.key, i])); const ci = new Map(C.items.map((x, i) => [x.key, i])); const cell = R.items.map(() => C.items.map(() => ({ sum: 0, v: 0, rows: [] }))); const days = R.items.map(() => 0); let total = 0;
    rows.forEach((r, i) => { const v = number(r[vf]); if (v === null) return; const a = ri.get(rv[i].t); const b = ci.get(cv[i].t); const x = cell[a][b]; x.sum += v; x.rows.push(i); total += v; if (df) days[a] = Math.max(days[a], number(r[df]) || 0); });
    if (!total) return { empty: 'Nothing to show for these filters.' };
    // with a number of days the cells are averages per day: five Sundays and four Mondays stay comparable
    const per = !!df; cell.forEach((l, a) => l.forEach((x) => { x.v = per ? (days[a] ? x.sum / days[a] : 0) : x.sum; }));
    const rowSum = cell.map((l) => l.reduce((s, x) => s + x.v, 0)); const all = rowSum.reduce((s, x) => s + x, 0); const colSum = C.items.map((_, b) => cell.reduce((s, l) => s + l[b].v, 0));
    const flat = cell.flatMap((l, a) => l.map((x, b) => ({ a, b, v: x.v }))).sort((x, y) => y.v - x.v); flat.forEach((x, i) => { cell[x.a][x.b].rank = i + 1; });
    return { R, C, cell, days, per, rowSum, colSum, all, total, max: flat[0].v, top: flat[0], low: flat[flat.length - 1], n: flat.length };
  }
  let geo = null;
  function draw (m, cfg, { W, H, fs, wide }) {
    const f = fs - 1; const lab = Math.max(...m.R.items.map((x) => wide(x.label, fs, 700))) + 14; const side = cfg.showSide !== false && W > 380 ? Math.max(wide(cfg.sideText || '', f, 700), 64 + wide('88.8%', fs, 900)) + 20 : 0;
    const top = cfg.showTop !== false && H > 190 ? Math.max(46, Math.min(74, H * 0.19)) : 0; const nr = m.R.items.length; const nc = m.C.items.length; const g = Math.min(4, (W - lab - side) / nc * 0.12); const cw = (W - lab - side - g * (nc - 1)) / nc; const head = f + 9; const gy = top + head; const ch = (H - gy - g * (nr - 1)) / nr; const x = (b) => lab + b * (cw + g); const y = (a) => gy + a * (ch + g); let s = '';
    const lw = Math.max(...m.C.items.map((c) => wide(c.label, f, 700))) + 8; const every = +cfg.everyCol || [1, 2, 3, 4, 6, 12].find((e) => lw <= e * (cw + g)) || nc;
    if (top) {
      const mx = Math.max(...m.colSum); const base = top - 4; const py = (v) => base - (base - 22) * v / mx; const p = m.colSum.map((v, b) => [x(b) + cw / 2, py(v)]); let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`; for (let i = 1; i < p.length; i++) { const c = (p[i][0] - p[i - 1][0]) / 2; d += `C${(p[i - 1][0] + c).toFixed(1)} ${p[i - 1][1].toFixed(1)} ${(p[i][0] - c).toFixed(1)} ${p[i][1].toFixed(1)} ${p[i][0].toFixed(1)} ${p[i][1].toFixed(1)}`; }
      const k = m.colSum.indexOf(mx); s += `<path d="${d}L${p[nc - 1][0].toFixed(1)} ${base}L${p[0][0].toFixed(1)} ${base}Z" fill="${cfg.hiColor}" opacity=".13"/><path d="${d}" fill="none" stroke="${cfg.hiColor}" stroke-width="2.4"/><circle cx="${p[k][0].toFixed(1)}" cy="${p[k][1].toFixed(1)}" r="4.5" fill="${cfg.hiColor}" stroke="#fff" stroke-width="2"/>`;
      if (cfg.tagText) { const w = pillWide(cfg.tagText, f); const tx = Math.max(lab + w / 2, Math.min(W - side - w / 2, p[k][0])); s += pill(tx, 9, cfg.tagText, { s: f, bg: cfg.hiColor, f: MemberColors.ink(cfg.hiColor), h: f + 7 }); if (cfg.topText && tx - w / 2 > lab + wide(cfg.topText, f, 700) + 10) s += T(lab, 13, cfg.topText, { c: 'ax' }); } else if (cfg.topText) s += T(lab, 13, cfg.topText, { c: 'ax' });
      p.forEach((q, b) => { s += `<g data-k="c:${b}" class="mk"><rect class="hit" x="${(x(b) - g / 2).toFixed(1)}" y="0" width="${(cw + g).toFixed(1)}" height="${gy}"/></g>`; });
    }
    m.C.items.forEach((c, b) => { if (b % every === 0) s += T(x(b) + cw / 2, gy - 6, c.label, { a: 'middle', c: 'ax' }); });
    m.R.items.forEach((r, a) => {
      s += T(lab - 12, y(a) + ch / 2 + fs * 0.36, r.label, { a: 'end', c: 'b' });
      m.C.items.forEach((c, b) => { const q = m.cell[a][b]; const t = m.max ? q.v / m.max : 0; const col = q.v ? MemberColors.mix(cfg.loColor, cfg.hiColor, 0.06 + 0.94 * t) : '#f6f7f9'; const val = cfg.showValues ? F.short(q.v) : '';
        s += `<g data-k="x:${a}:${b}" class="mk" style="--d:${((a + b) * 0.012).toFixed(3)}s"><rect class="cell" x="${x(b).toFixed(1)}" y="${y(a).toFixed(1)}" width="${cw.toFixed(1)}" height="${ch.toFixed(1)}" rx="${Math.min(+cfg.round || 0, cw / 2, ch / 2)}" fill="${col}"/>${val && wide(val, f, 700) < cw - 2 ? T(x(b) + cw / 2, y(a) + ch / 2 + f * 0.36, val, { a: 'middle', s: f, w: 700, f: MemberColors.ink(col) }) : ''}</g>`; });
    });
    if (side) {
      const sx = W - side + 16; const mx = Math.max(...m.rowSum); const mn = Math.min(...m.rowSum); const bw = side - 16 - wide('88.8%', fs, 900) - 8; if (cfg.sideText) s += T(sx, gy - 6, cfg.sideText, { c: 'ax' });
      m.rowSum.forEach((v, a) => { const h = Math.min(14, ch * 0.5); const w = Math.max(h, bw * v / mx); const col = v === mx ? cfg.hiColor : v === mn ? '#c9cdd6' : MemberColors.mix(cfg.hiColor, '#ffffff', 0.5); s += `<g data-k="r:${a}" class="mk"><rect class="hit" x="${sx - 8}" y="${y(a).toFixed(1)}" width="${side - 8}" height="${ch.toFixed(1)}"/><rect x="${sx}" y="${(y(a) + ch / 2 - h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${h / 2}" fill="${col}"/>${T(sx + w + 7, y(a) + ch / 2 + fs * 0.36, (v / m.all * 100).toFixed(1) + '%', { c: 'b' })}</g>`; });
    }
    geo = { lab, side, W, gy, x, y, cw, ch }; return s;
  }
  const amount = (m, cfg, v) => `${F.full(v)}`;
  function tip (key, m, cfg) {
    const [kind, a, b] = key.split(':'); const unit = cfg.unit.charAt(0).toUpperCase() + cfg.unit.slice(1) + 's'; const per = m.per ? ` (${cfg.perText})` : '';
    if (kind === 'x') {
      const r = m.R.items[a]; const c = m.C.items[b]; const x = m.cell[a][b]; const avg = m.all / m.n; const diff = x.v / avg - 1; const mean = m.rowSum[a] / m.C.items.length;
      return { title: `${r.long}, ${c.long}`, color: MemberColors.mix(cfg.loColor, cfg.hiColor, x.v / m.max), lines: [[unit + per, amount(m, cfg, x.v)], m.per && [`All ${plural(m.days[a], r.long)}`, F.full(x.sum)], [`Share of ${r.long}`, F.percent(m.rowSum[a] ? x.v / m.rowSum[a] : 0)], ['Place', x.rank === 1 ? `busiest of ${m.n}` : x.rank === m.n ? `calmest of ${m.n}` : `${nth(x.rank)} of ${m.n}`]], say: [x.v ? `${dec(diff)} the average ${m.C.kind === 'hour' ? 'hour of the week' : 'cell'}${mean && Math.abs(x.v / mean - 1) > 0.05 ? `, ${dec(x.v / mean - 1)} the usual ${r.long}` : ''}.` : `No ${cfg.unit}s here.`], rows: x.rows };
    }
    if (kind === 'r') { const r = m.R.items[a]; const row = m.cell[a]; const k = row.reduce((t, x, i) => (x.v > row[t].v ? i : t), 0); const q = row.reduce((t, x, i) => (x.v < row[t].v ? i : t), 0); const rank = 1 + m.rowSum.filter((v) => v > m.rowSum[a]).length; return { title: r.long, lines: [[unit + per, amount(m, cfg, m.rowSum[a])], ['Place', rank === 1 ? `busiest of ${m.rowSum.length}` : `${nth(rank)} of ${m.rowSum.length}`], ['Busiest', m.C.items[k].long], ['Calmest', m.C.items[q].long]], say: [`${dec(m.rowSum[a] / (m.all / m.rowSum.length) - 1)} the average ${m.R.kind === 'day' ? 'day' : 'row'}.`], rows: row.flatMap((x) => x.rows) }; }
    const c = m.C.items[a]; const col = m.cell.map((l) => l[a]); const k = col.reduce((t, x, i) => (x.v > col[t].v ? i : t), 0); const rank = 1 + m.colSum.filter((v) => v > m.colSum[a]).length; let run = 0; const upTo = m.colSum.slice(0, +a + 1).reduce((s, v) => s + v, run);
    return { title: c.long, lines: [['Share of all', F.percent(m.colSum[a] / m.all)], ['Place', rank === 1 ? `busiest of ${m.colSum.length}` : `${nth(rank)} of ${m.colSum.length}`], [m.R.kind === 'day' ? 'Strongest day' : 'Strongest row', m.R.items[k].long]], say: [m.C.kind === 'hour' ? `${F.percent(upTo / m.all)} of the day's ${cfg.unit}s have come in by the end of this hour.` : ''], rows: col.flatMap((x) => x.rows) };
  }
  const dec = (p) => (Math.abs(p) < 0.01 ? 'About' : p >= 1 ? `${VizCard.dec(p + 1)}×` : `${F.percent(Math.abs(p))} ${p > 0 ? 'above' : 'below'}`);
  const facts = (m) => { const quiet = m.low; const c = (b) => m.C.items[b].at || m.C.items[b].long; const mx = Math.max(...m.colSum); return { row: m.R.items[m.top.a].long, col: c(m.top.b), quietRow: m.R.items[quiet.a].long, quietCol: c(quiet.b), topShare: F.percent(m.top.v / m.all), peakCol: c(m.colSum.indexOf(mx)), peakShare: F.percent(mx / m.all), topRow: m.R.items[m.rowSum.indexOf(Math.max(...m.rowSum))].long }; };
  VizCard.start({
    defaults: DEFAULTS, shelves: ['rows', 'cols', 'value', 'days'], needs: (e) => (e.rows || []).length && (e.cols || []).length && (e.value || []).length, hint: '<b>Drag a field to Rows, one to Columns and a number to Value</b><br>For example the weekday, the hour and the number of orders.', build, draw, tip, facts,
    context: (m) => ({ members: m.R.kind === 'list' ? m.R.items.map((x) => ({ name: x.key })) : [] })
  });
})();
