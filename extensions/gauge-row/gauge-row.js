/* Gauge Row – Tableau Viz Extension
 * A gauge per group with the same three zones, for a number that has a good and a bad side. */
/* global VizCard, VizSheet, MemberColors, NumberText */
'use strict';

(function () {
  const { F, T, nth, dec, shown, member, ordered, colors, clip } = VizCard; const { text, number, cleanName, same, esc } = VizSheet;
  const DEFAULTS = {
    from: 0.5, to: 100, scale: 'log', cut1: 1, cut2: 10, unit: '×', decimals: 1,
    okName: 'good', okColor: '#22a35a', watchName: 'watch', watchColor: '#f0a43a', highName: 'high', highColor: '#e5484d',
    line: '', foot: '', showCuts: true, insight: '{top} is highest, {low} is lowest'
  };
  const COLORS = ['#757a85', '#1f2a44', '#6577a6', '#d8432d', '#2f7fb0', '#96306a'];
  function build ({ rows, columns }, enc, cfg, kit) {
    const gf = kit.col('group'); const vf = kit.col('value'); if (!vf) return { need: true }; const more = kit.used('numbers');
    const all = rows.map((r, i) => ({ i, name: gf ? text(r[gf]) || 'Unknown' : 'All', v: number(r[vf]), numbers: more.map((c) => ({ name: cleanName(c), v: number(r[c]), t: NumberText.tidy(text(r[c]), NumberText.places([text(r[c])])), add: VizCard.adds(c) })) })); const names = ordered(cfg, [...new Set(all.map((x) => x.name))]);
    const list = names.map((n) => all.find((x) => x.name === n)); if (!list.some((x) => x.v !== null)) return { empty: 'Nothing to show for these filters.' };
    const rank = list.filter((x) => x.v !== null).sort((a, b) => b.v - a.v); rank.forEach((x, i) => { x.rank = i + 1; }); return { list, rank, numbers: more.map(cleanName), total: undefined };
  }
  const say = (v, cfg) => dec(v, Math.abs(v) >= 100 ? 0 : +cfg.decimals) + (cfg.unit || '');
  const zone = (v, cfg) => (v <= +cfg.cut1 ? 'ok' : v <= +cfg.cut2 ? 'watch' : 'high');
  // {Measure} = its text; {1 in Measure} = a share as "1 in 4"; {sum Measure} = added up over the gauges
  function words (t, x, m) {
    let ok = true; const s = String(t || '').replace(/\{(1 in |sum )?([^{}]+)\}/gi, (_, how, k) => { const list = x ? [x] : m.list; const q = list.map((g) => g.numbers.find((n) => same(n.name, cleanName(k)))).filter((n) => n && n.v !== null); if (!q.length) { ok = false; return ''; } if (/^1 in/i.test(how || '')) { if (!(q[0].v > 0)) return '0 in 100'; const n = 1 / q[0].v; return n < 1.5 ? `${Math.round(q[0].v * 10)} in 10` : `1 in ${Math.round(n)}`; } if (how || !x) return F.full(q.reduce((a, n) => a + n.v, 0)); return q[0].t; }); return ok ? s : '';
  }
  const mentions = (t, name) => new RegExp(`\\{(1 in )?${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\}`, 'i').test(t || '');
  function draw (m, cfg, { W, H, fs, wide }) {
    const n = m.list.length; const lines = cfg.line ? 1 : 0; const foot = words(cfg.foot, null, m); const fh = foot ? fs + 14 : 0; const h0 = H - fh; let rows = 1; let best = 0; const under = 34 + fs * 1.6 + lines * (fs + 5);
    for (let r = 1; r <= n; r++) { const c = Math.ceil(n / r); const R = Math.min(W / c * 0.5 - fs * 0.75 - wide(`${dec(+cfg.cut1)}${cfg.unit}`, fs - 1, 700) - 8, h0 / r - under - 30); if (R > best) { best = R; rows = r; } }
    const cols = Math.ceil(n / rows); const cw = W / cols; const rh = h0 / rows; const R = Math.max(24, Math.min(best, 150)); const sw = R * 0.2; const log = cfg.scale === 'log'; const g = log ? (v) => Math.log10(Math.max(1e-9, v)) : (v) => v; const a = g(+cfg.from || (log ? 0.5 : 0)); const b = g(+cfg.to || 100); const t = (v) => Math.max(0, Math.min(1, (g(v) - a) / (b - a))); const color = colors(cfg, m.list.map((x) => x.name), COLORS); let s = '';
    const big = Math.max(18, Math.min(34, R * 0.32)); const block = R + big + 14 + fs * 1.6 + lines * (fs + 5) + fs + 8;
    m.list.forEach((x, i) => {
      const row = Math.floor(i / cols); const inRow = row === rows - 1 ? n - cols * (rows - 1) : cols; const cx = (W - inRow * cw) / 2 + cw * (i % cols + 0.5); const cy = rh * row + (rh - block) / 2 + R + fs + 8; const pt = (r, q) => [cx + r * Math.cos(Math.PI * (1 + q)), cy + r * Math.sin(Math.PI * (1 + q))]; let o = '';
      [['ok', 0, t(+cfg.cut1)], ['watch', t(+cfg.cut1), t(+cfg.cut2)], ['high', t(+cfg.cut2), 1]].forEach(([z, p, q]) => { if (q - p < 0.005) return; const A = pt(R, p + (p ? 0.005 : 0)); const B = pt(R, q - (q < 1 ? 0.005 : 0)); const on = x.v !== null && zone(x.v, cfg) === z; o += `<path d="M${A.map((k) => k.toFixed(1)).join(' ')}A${R} ${R} 0 0 1 ${B.map((k) => k.toFixed(1)).join(' ')}" fill="none" stroke="${cfg[z + 'Color']}" stroke-width="${(on ? sw * 1.15 : sw).toFixed(1)}" opacity="${on ? 1 : 0.55}"/>`; });
      if (cfg.showCuts !== false) [+cfg.cut1, +cfg.cut2].forEach((v) => { const q = pt(R + sw / 2 + fs * 0.75, t(v)); o += T(q[0], q[1] + 3, `${dec(v)}${cfg.unit}`, { a: q[0] < cx - R * 0.3 ? 'end' : q[0] > cx + R * 0.3 ? 'start' : 'middle', c: 'ax' }); });
      if (x.v !== null) { const e = pt(R - sw * 1.1, t(x.v)); o += `<g class="needle" style="transform-origin:${cx.toFixed(1)}px ${cy.toFixed(1)}px"><path d="M${cx.toFixed(1)} ${cy.toFixed(1)}L${e.map((k) => k.toFixed(1)).join(' ')}" stroke="#14171f" stroke-width="${Math.max(3, R * 0.045).toFixed(1)}" stroke-linecap="round"/></g><circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(R * 0.095).toFixed(1)}" fill="#14171f" stroke="#fff" stroke-width="2.5"/>`; }
      let y = cy + big + 12; o += T(cx, y, x.v === null ? '–' : say(x.v, cfg), { a: 'middle', c: 'h', s: big }); y += fs + 9; if (x.name !== 'All' || n > 1) o += T(cx, y, clip(shown(cfg, x.name), cw - 10, fs + 1, 700), { a: 'middle', s: fs + 1, w: 700, f: color.get(x.name) }); y += fs + 6; const line = words(cfg.line, x, m); if (line) o += T(cx, y, clip(line, cw - 8, fs, 400), { a: 'middle', c: 'm', s: fs });
      s += `<g data-k="g:${i}" class="mk" tabindex="0" role="button" aria-label="${esc(`${shown(cfg, x.name)}: ${x.v === null ? 'no value' : say(x.v, cfg)}`)}" style="--d:${(i * 0.08).toFixed(2)}s"><rect class="hit" x="${(cx - cw / 2 + 4).toFixed(1)}" y="${(rh * row).toFixed(1)}" width="${(cw - 8).toFixed(1)}" height="${rh.toFixed(1)}"/>${o}</g>`;
    });
    if (foot) s += T(4, H - 5, clip(foot, W - 8, fs - 1, 400), { c: 'm' }); return s;
  }
  function tip (k, m, cfg) {
    const x = m.list[+k.slice(2)]; const c = x.v === null ? '#757a85' : cfg[zone(x.v, cfg) + 'Color']; const o = x.v === null ? [] : m.list.filter((q) => q !== x && q.v > 0).map((q) => ({ n: shown(cfg, q.name), r: x.v / q.v }));
    return { title: shown(cfg, x.name), color: c, lines: [x.v !== null && ['Zone', cfg[zone(x.v, cfg) + 'Name']], x.v !== null && m.rank.length > 1 && ['Place', x.rank === 1 ? `highest of ${m.rank.length}` : x.rank === m.rank.length ? `lowest of ${m.rank.length}` : `${nth(x.rank)} highest of ${m.rank.length}`], ...x.numbers.filter((q) => q.t && !mentions(cfg.line, q.name)).map((q) => [q.name, q.v !== null && q.add ? F.full(q.v) : q.t])], say: [x.v > +cfg.to ? 'Beyond the end of the gauge.' : '', o.length ? `Beside the others: ${o.map((q) => (q.r < 0.95 ? `${F.percent(q.r)} of ${q.n}` : `${dec(q.r)} times ${q.n}`)).join(', ')}.` : ''], rows: [x.i] };
  }
  const facts = (m, cfg) => { const a = m.rank[0]; const z = m.rank[m.rank.length - 1]; return a === z ? { top: shown(cfg, a.name), topValue: say(a.v, cfg) } : { top: shown(cfg, a.name), topValue: say(a.v, cfg), low: shown(cfg, z.name), lowValue: say(z.v, cfg) }; };
  VizCard.start({
    defaults: DEFAULTS, shelves: ['group', 'value', 'numbers'], needs: (e) => (e.value || []).length, hint: '<b>Drag the number to Value</b><br>Add a field to Group for a gauge each.', build, draw, tip, facts,
    legend: (m, cfg) => ['ok', 'watch', 'high'].filter((z) => cfg[z + 'Name']).map((z) => [cfg[z + 'Name'], cfg[z + 'Color']]),
    context: (m) => ({ members: m.list.map((x, i) => ({ name: x.name, color: COLORS[i % COLORS.length] })), numbers: m.numbers })
  });
})();
