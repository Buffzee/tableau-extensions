/* Amount Hills – Tableau Viz Extension
 * Which amounts are asked for: hills along a line of amounts, stacked by group. A round number that many people pick stands out as a peak.
 * The hills are drawn from the exact amounts, a little smoothed; the numbers on hover are exact. */
/* global VizCard, VizSheet */
'use strict';

(function () {
  const { F, T, plural, nth, pill, pillWide, shown, ordered, colors, clip } = VizCard; const { text, number, esc } = VizSheet;
  const DEFAULTS = {
    scale: 'log', from: 0, to: 0, smooth: 5, tagText: 'most asked', refLines: '', heights: 'true', unit: 'order',
    insight: 'Half stay at {half} or less. {top3} make up {top3Share} together'
  };
  const COLORS = ['#9aa1ae', '#1f2a44', '#7c8db5', '#e8503a', '#2f9fd0', '#b0357b']; let geo = null;

  function build ({ rows }, enc, cfg, kit) {
    const af = kit.col('amount'); const gf = kit.col('group'); const vf = kit.col('count'); if (!af || !vf) return { need: true };
    const at = new Map(); const groups = new Map(); let total = 0; let none = 0;
    rows.forEach((r, i) => { const n = number(r[vf]) || 0; if (n <= 0) return; const a = number(r[af]); if (a === null || (a <= 0 && cfg.scale === 'log')) { none += n; return; } const g = gf ? text(r[gf]) || 'Unknown' : 'All'; if (!groups.has(g)) groups.set(g, 0); groups.set(g, groups.get(g) + n); if (!at.has(a)) at.set(a, { a, n: 0, by: new Map(), rows: [] }); const x = at.get(a); x.n += n; x.by.set(g, (x.by.get(g) || 0) + n); x.rows.push(i); total += n; });
    if (!total) return { empty: 'Nothing to show for these filters.' };
    const list = [...at.values()].sort((x, y) => x.a - y.a); let run = 0; let half = null; list.forEach((x) => { run += x.n; x.upTo = run; if (half === null && run >= total / 2) half = x.a; }); [...list].sort((x, y) => y.n - x.n).forEach((x, i) => { x.rank = i + 1; });
    return { list, groups: ordered(cfg, [...groups.keys()]), byGroup: groups, total, none, cases: total + none, half, top: list.find((x) => x.rank === 1) };
  }
  const niceLog = (lo, hi) => { const out = []; for (let e = Math.floor(Math.log10(lo)) - 1; e <= Math.ceil(Math.log10(hi)); e++) [1, 2, 5].forEach((k) => { const v = k * 10 ** e; if (v >= lo * 0.999 && v <= hi * 1.001) out.push(v); }); return out; };
  function draw (m, cfg, { W, H, fs, wide }) {
    const log = cfg.scale === 'log'; const f = log ? Math.log10 : (v) => v; const amounts = m.list.map((x) => x.a);
    // the rare extremes would squeeze the hills: the line covers 99% of the cases, and says what lies outside
    const cut = (p) => m.list.find((x) => x.upTo >= m.total * p).a; let lo = +cfg.from || (log ? cut(0.005) / 1.25 : Math.min(0, amounts[0])); let hi = +cfg.to || (log ? cut(0.995) * 1.25 : cut(0.995) * 1.05); if (!(hi > lo)) { lo = amounts[0] / 2; hi = amounts[amounts.length - 1] * 2; } if (log && lo <= 0) lo = amounts.find((a) => a > 0) || 1;
    const a = f(lo); const b = f(hi); const L = 8; const R = W - 8; const px = (v) => L + (R - L) * (f(v) - a) / (b - a); const refs = String(cfg.refLines || '').split(/\n|;/).map((t) => { const q = t.split('='); const v = parseFloat(q[0].replace(/[,\s]/g, '')) * (/k\s*$/i.test(q[0]) ? 1000 : /m\s*$/i.test(q[0]) ? 1e6 : 1); return { v, t: (q[1] || '').trim() }; }).filter((r) => r.v > lo && r.v < hi);
    const top = (refs.some((r) => r.t) ? fs + 12 : 4) + 24; const base = H - fs - 16; const n = Math.max(80, Math.round((R - L) / 2)); const bw = Math.max(1.2, (+cfg.smooth || 4) * (R - L) / 1000); const reach = Math.ceil(bw * 3.2 / ((R - L) / n));
    const dens = new Map(m.groups.map((g) => [g, new Float64Array(n + 1)])); let below = 0; let above = 0;
    m.list.forEach((x) => { const p = (px(x.a) - L) / (R - L) * n; if (p < -0.001) { below += x.n; return; } if (p > n + 0.001) { above += x.n; return; } for (let i = Math.max(0, Math.floor(p) - reach); i <= Math.min(n, Math.ceil(p) + reach); i++) { const z = (i - p) * ((R - L) / n) / bw; const w = Math.exp(-z * z / 2); x.by.forEach((c, g) => { dens.get(g)[i] += c * w; }); } });
    const sum = new Float64Array(n + 1); m.groups.forEach((g) => dens.get(g).forEach((v, i) => { sum[i] += v; })); const mx = Math.max(...sum) || 1; const squeeze = cfg.heights === 'root' ? (v) => Math.sqrt(v / mx) : (v) => v / mx; const hy = (v) => base - (base - top) * squeeze(v); const X = (i) => L + (R - L) * i / n;
    const color = colors(cfg, m.groups, COLORS); let s = ''; const low = new Float64Array(n + 1);
    refs.forEach((r) => { const x = px(r.v); s += `<path d="M${x.toFixed(1)} ${r.t ? fs + 8 : 4}V${base}" stroke="#cfd3dc" stroke-width="1.2" stroke-dasharray="4 4"/>`; });
    let end = -1e9; refs.filter((r) => r.t).sort((p, q) => p.v - q.v).forEach((r) => { const w = wide(r.t, fs - 1, 700); const x = Math.max(w / 2, Math.min(W - w / 2, px(r.v))); if (x - w / 2 < end + 8) return; end = x + w / 2; s += T(x, fs, r.t, { a: 'middle', c: 'ax' }); });
    m.groups.forEach((g, k) => { const d = dens.get(g); const up = []; const down = []; for (let i = 0; i <= n; i++) { const y0 = hy(low[i]); low[i] += d[i]; up.push(`${X(i).toFixed(1)} ${hy(low[i]).toFixed(1)}`); down.push(`${X(i).toFixed(1)} ${y0.toFixed(1)}`); } s += `<path class="hill" style="--d:${k * 0.08}s" d="M${up.join('L')}L${down.reverse().join('L')}Z" fill="${color.get(g)}" opacity=".9"/>`; });
    s += `<path d="M${L} ${base}H${R}" stroke="#c9cdd6" stroke-width="1.5"/>`;
    const ticks = log ? niceLog(lo, hi) : Array.from({ length: 7 }, (_, i) => lo + (hi - lo) * i / 6); let was = -1e9; const all = ticks.map((v) => ({ v, x: px(v), w: wide(F.short(v), fs - 1, 700) })); all.sort((p, q) => (/^1/.test(String(q.v)) - /^1/.test(String(p.v)))); const put = []; all.forEach((t) => { if (put.every((o) => Math.abs(o.x - t.x) > (o.w + t.w) / 2 + 12)) put.push(t); });
    put.forEach((t) => { s += `<path d="M${t.x.toFixed(1)} ${base}v5" stroke="#aeb4c0"/>` + T(Math.max(t.w / 2, Math.min(W - t.w / 2, t.x)), base + fs + 8, F.short(t.v), { a: 'middle', c: 'ax' }); });
    const best = m.list.filter((x) => px(x.a) >= L && px(x.a) <= R).reduce((p, x) => (!p || x.n > p.n ? x : p), null);
    if (best && cfg.tagText) { const t = `${F.short(best.a)} ${cfg.tagText}`; const w = pillWide(t, fs - 1); const x = px(best.a); const y = hy(sum[Math.round((x - L) / (R - L) * n)]) - 14; s += pill(Math.max(w / 2, Math.min(W - w / 2, x)), Math.max(fs * 0.9, y), t, { s: fs - 1, bg: '#14171f', f: '#fff', h: fs + 7 }); }
    s += `<g class="cursor" visibility="hidden"><path d="M0 ${top - 8}V${base}" stroke="#14171f" stroke-width="1.4"/><circle r="5" fill="#14171f" stroke="#fff" stroke-width="2"/></g>`;
    geo = { px, L, R, base, sum, n, hy, lo, hi, below, above }; return `<rect class="hit" width="${W}" height="${H}"/>${s}`;
  }
  // the most asked amount close to the mouse
  function keyAt (e, m) { if (!geo) return null; const b = document.getElementById('stage').getBoundingClientRect(); const x = e.clientX - b.left; let best = null; for (const i of m.list) { const d = Math.abs(geo.px(i.a) - x); if (d <= 12 && (!best || i.n > best.n)) best = i; } if (!best) for (const i of m.list) { const d = Math.abs(geo.px(i.a) - x); if (d < 80 && (!best || d < Math.abs(geo.px(best.a) - x))) best = i; } return best ? 'a:' + best.a : null; }
  function over (k, svg, m) { const c = svg.querySelector && svg.querySelector('.cursor'); if (!c) return; if (!k) { c.setAttribute('visibility', 'hidden'); return; } const a = +k.slice(2); const x = geo.px(a); const i = Math.max(0, Math.min(geo.n, Math.round((x - geo.L) / (geo.R - geo.L) * geo.n))); c.setAttribute('visibility', 'visible'); c.setAttribute('transform', `translate(${x.toFixed(1)} 0)`); c.lastChild.setAttribute('cy', geo.hy(geo.sum[i]).toFixed(1)); }
  function tip (k, m, cfg) {
    const a = +k.slice(2); const x = m.list.find((q) => q.a === a); if (!x) return null; const color = colors(cfg, m.groups, COLORS); const by = m.groups.filter((g) => x.by.get(g)); const main = by.reduce((p, g) => (!p || x.by.get(g) > x.by.get(p) ? g : p), null);
    return { title: F.full(a), color: color.get(main), lines: [[cfg.unit.charAt(0).toUpperCase() + cfg.unit.slice(1) + 's', `${F.full(x.n)} (${F.percent(x.n / m.total)})`], ['Place', x.rank === 1 ? 'the most asked amount' : `${nth(x.rank)} of ${F.full(m.list.length)} amounts`], ...(m.groups.length > 1 ? by.map((g) => [shown(cfg, g), F.full(x.by.get(g))]) : [])], say: [`${F.percent(x.upTo / m.total)} ask for ${F.full(a)} or less.`], rows: x.rows };
  }
  const facts = (m) => { const near = [...m.list].sort((p, q) => q.n - p.n).slice(0, 3); return { top: F.short(m.top.a), topShare: F.percent(m.top.n / m.total), half: F.short(m.half), top3Share: F.percent(near.reduce((s, x) => s + x.n, 0) / m.total), top3: near.map((x) => F.short(x.a)).join(', '), none: m.none ? F.full(m.none) : null }; };
  VizCard.start({
    defaults: DEFAULTS, shelves: ['amount', 'group', 'count'], maxRows: 60000, needs: (e) => (e.amount || []).length && (e.count || []).length, hint: '<b>Drag the amount to Amount, as a dimension, and the number to Count</b><br>Add a group for the colors.', build, draw, tip, facts, keyAt, over,
    legend: (m, cfg) => { const c = colors(cfg, m.groups, COLORS); return m.groups.length > 1 ? m.groups.map((g) => [shown(cfg, g), c.get(g)]) : []; },
    context: (m) => ({ members: m.groups.map((g, i) => ({ name: g, color: COLORS[i % COLORS.length] })) })
  });
})();
