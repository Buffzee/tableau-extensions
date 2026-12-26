/* Range Lanes – Tableau Viz Extension
 * A lane per group: where the middle is, and how far the rest spreads. Three measures (low, middle, high) draw a band with a dot;
 * two (middle, high) draw a runner: the pill is the usual case and the hollow dot is a slow one. */
/* global VizCard, VizSheet, MemberColors, NumberText */
'use strict';

(function () {
  const { F, T, nth, dec, shown, member, ordered, colors, clip, pillWide } = VizCard; const { text, number, cleanName, esc } = VizSheet;
  const DEFAULTS = {
    format: 'short', scale: 'log', from: 0, to: 0, sideTitle: '', midName: 'Median', rangeName: 'Half of them have', valueText: '{value}', legendDot: 'median (half are below, half above)', legendBand: 'usual range (half of them are here)', legendPill: 'usual time', legendRing: 'slow time', words: 'legend', usually: 'Usually {value}', most: 'slow ones {value}', countName: 'Answered', countUsual: 'Up To Usual', countSlow: 'Up To Slow', highShare: 90,
    showEnds: true, insight: '{top} is highest: {times} the lowest, {low}'
  };
  const COLORS = ['#9aa1ae', '#1f2a44', '#7c8db5', '#e8503a', '#2f9fd0', '#b0357b']; const MIN = [[0.5, '< 1 min'], [1, '1 min'], [10, '10 min'], [60, '1 h'], [360, '6 h'], [1440, '1 day'], [10080, '1 week'], [43200, '30 days']];
  // the pills of Range in the wrong order: one other order fits every lane, theirs does not. An average can really be outside the band, so it is left alone
  function wrongOrder (lanes, fields) {
    const three = fields.length > 2; const f = fields.slice(0, three ? 3 : 2); if (f.some((c) => /^AVG\(/i.test(c))) return null;
    const fits = (o) => lanes.every((l) => { const v = (three ? [l.low, l.mid, l.high] : [l.mid, l.high]); const q = o.map((i) => v[i]).filter((x) => x !== null); return q.every((x, i) => !i || q[i - 1] <= x); });
    const [own, ...others] = three ? [[0, 1, 2], [1, 0, 2], [0, 2, 1], [2, 1, 0], [1, 2, 0], [2, 0, 1]] : [[0, 1], [1, 0]]; const better = !fits(own) && others.find(fits); return better ? better.map((i) => f[i]) : null;
  }
  function build ({ rows }, enc, cfg, kit) {
    const gf = kit.col('group'); const rf = kit.used('range'); const sf = kit.col('side'); if (rf.length < 2) return { need: true };
    // how many are behind a lane, and how many of them up to each mark: fields on Tooltip, found by their name. A count pill does for the first one.
    const find = (name) => kit.rest.find((c) => name && VizSheet.same(cleanName(c), name)) || null; const cf = find(cfg.countName) || kit.rest.find((c) => /^(CNT|COUNT)\(/i.test(c)) || null; const marks = [find(cfg.countUsual), find(cfg.countSlow)];
    marks.forEach((c) => { if (c) kit.rest.splice(kit.rest.indexOf(c), 1); }); // the box writes them beside the marks, not a second time below
    const list = rows.map((r, i) => { const v = rf.map((c) => number(r[c])); const t = sf ? text(r[sf]) : ''; return { i, name: gf ? text(r[gf]) || 'Unknown' : 'All', low: rf.length > 2 ? v[0] : null, mid: rf.length > 2 ? v[1] : v[0], high: rf.length > 2 ? v[2] : v[1], count: cf ? number(r[cf]) : null, upTo: marks.map((c) => (c ? number(r[c]) : null)), side: NumberText.tidy(t, NumberText.places([t])), sideN: sf ? number(r[sf]) : null }; });
    const names = ordered(cfg, [...new Set(list.map((x) => x.name))]); const lanes = names.map((n) => list.find((x) => x.name === n)); const live = lanes.filter((x) => x.mid !== null); if (!live.length) return { empty: 'Nothing to show for these filters.' };
    const right = wrongOrder(live, rf); if (right) return { empty: `The fields on Range are not in the right order, ${rf.length > 2 ? 'so the dot would stand outside its band' : 'so the slow mark would come before the usual one'}.<br>Drag them into this order, smallest first: <b>${right.map((c) => VizSheet.esc(VizCard.label(c))).join(', ')}</b>.` };
    const rank = [...live].sort((a, b) => b.mid - a.mid); rank.forEach((x, i) => { x.rank = i + 1; }); return { lanes, rank, band: rf.length > 2, side: sf ? cleanName(sf) : '' };
  }
  const fmt = (cfg) => F[cfg.format] || F.short;
  const put = (words, value) => { const w = String(words || '{value}'); return w.includes('{value}') ? w.replace('{value}', value) : `${w} ${value}`; };
  function draw (m, cfg, { W, H, fs, wide }) {
    const f = fmt(cfg); const say = cfg.words === 'lane'; const color = colors(cfg, m.lanes.map((l) => l.name), COLORS); const sub = m.lanes.map((l) => member(cfg, l.name).sub || ''); const lab = Math.min(W * 0.26, Math.max(...m.lanes.map((l, i) => Math.max(wide(shown(cfg, l.name), fs + 1, 900), wide(sub[i], fs - 1, 400)))) + 18);
    const st = cfg.sideTitle || m.side; const side = m.side ? Math.min(W * 0.26, Math.max(wide(st, fs - 1, 700), 74) + 18) : 0; const vals = m.lanes.flatMap((l) => [l.low, l.mid, l.high]).filter((v) => v !== null); const log = cfg.scale === 'log'; const floor = cfg.format === 'minutes' ? 0.5 : 1; const g = log ? (v) => Math.log10(Math.max(floor, v)) : (v) => v;
    let ticks; if (cfg.format === 'minutes' && log) { const hi = Math.max(...vals); const lo = Math.max(floor, Math.min(...vals)); const a = MIN.filter((t) => t[0] <= lo).pop() || MIN[0]; const b = MIN.find((t) => t[0] >= hi) || [hi, F.minutes(hi)]; ticks = [...MIN.filter((t) => t[0] >= a[0] && t[0] < b[0]), b]; } else if (log) { const lo = Math.max(floor, +cfg.from || Math.min(...vals)); const hi = +cfg.to || Math.max(...vals); ticks = []; for (let e = Math.floor(Math.log10(lo)); e <= Math.ceil(Math.log10(hi) - 1e-9); e++) ticks.push([10 ** e, f(10 ** e)]); if (ticks.length > 1 && Math.log10(hi) < Math.log10(ticks[ticks.length - 1][0]) - 0.4) ticks[ticks.length - 1] = [hi * 1.15, '']; } else { const hi = +cfg.to || Math.max(...vals) * 1.05; ticks = Array.from({ length: 5 }, (_, i) => [hi * i / 4, f(hi * i / 4)]); }
    const a = g(+cfg.from || ticks[0][0]); const b = g(+cfg.to || ticks[ticks.length - 1][0]); const pad = m.band ? 34 : 26; const x0 = lab + pad; const x1 = W - side - pad; const px = (v) => x0 + (x1 - x0) * Math.max(0, Math.min(1, (g(v) - a) / (b - a || 1))); const head = side ? fs + 10 : 4; const foot = fs + 12; const step = (H - head - foot) / m.lanes.length; const h = Math.max(14, Math.min(30, step * 0.42)); let s = '';
    let end = -1e9; ticks.forEach(([v, t]) => { const x = px(v); s += `<path d="M${x.toFixed(1)} ${head}V${H - foot}" stroke="#eceef2" stroke-width="1.2" stroke-dasharray="3 5"/>`; const w = wide(t, fs - 1, 700); if (t && x - w / 2 > end + 8 && x + w / 2 < W) { s += T(x, H - 3, t, { a: 'middle', c: 'ax' }); end = x + w / 2; } }); if (side) s += T(W - side / 2 + 6, fs, clip(st, side, fs - 1, 700), { a: 'middle', c: 'ax' });
    m.lanes.forEach((l, i) => {
      const c = color.get(l.name); const y = head + step * i + step / 2 + (m.band ? fs * 0.45 : -2); let o = T(0, y + (sub[i] ? 0 : fs * 0.38), clip(shown(cfg, l.name), lab - 6, fs + 1, 900), { c: 'h', s: fs + 1 }) + (sub[i] ? T(0, y + fs + 3, clip(sub[i], lab - 6, fs - 1, 400), { c: 'm' }) : '');
      if (l.mid === null) o += T(x0, y + 4, 'no value', { c: 'm' }); else if (m.band) {
        const A = px(l.low ?? l.mid); const B = px(l.high ?? l.mid); const M = px(l.mid); o += `<rect class="run" x="${(A - h / 2).toFixed(1)}" y="${(y - h / 2).toFixed(1)}" width="${(B - A + h).toFixed(1)}" height="${h.toFixed(1)}" rx="${(h / 2).toFixed(1)}" fill="${c}" opacity=".2"/>`;
        if (cfg.showEnds !== false) { const ta = l.low === null ? '' : f(l.low); const tb = l.high === null ? '' : f(l.high); if (A - h / 2 - 6 - wide(ta, fs - 1, 700) > lab - 4) o += T(A - h / 2 - 6, y + 4, ta, { a: 'end', c: 'ax' }); if (B + h / 2 + 6 + wide(tb, fs - 1, 700) < W - side) o += T(B + h / 2 + 6, y + 4, tb, { c: 'ax' }); }
        o += `<circle cx="${M.toFixed(1)}" cy="${y.toFixed(1)}" r="${(h * 0.44).toFixed(1)}" fill="${c}" stroke="#fff" stroke-width="3"/>${T(M, y - h / 2 - 5, say ? put(cfg.usually, f(l.mid)) : f(l.mid), { a: 'middle', c: 'h', s: fs + 1 })}`;
      } else {
        const same = l.high !== null && f(l.high) === f(l.mid); // slow is as quick as usual: a second mark would only repeat it
        const t = say ? put(cfg.usually, f(l.mid)) : f(l.mid); const w = pillWide(t, fs, 12); const M = Math.max(x0 - pad + w / 2, Math.min(x1 + pad - w / 2, px(l.mid)));
        // two values close together: the pill makes room to the left, and at the start of the lane the ring moves to the right, so both are always seen
        const near = w / 2 + 9; const cx = l.high === null || same ? M : Math.max(x0 - pad + w / 2, Math.min(M, px(l.high) - near)); const B = l.high === null || same ? M : Math.max(px(l.high), cx + near); o += `<rect x="${(x0 - pad).toFixed(1)}" y="${(y - h / 2).toFixed(1)}" width="${(x1 - x0 + pad * 2).toFixed(1)}" height="${h.toFixed(1)}" rx="${(h / 2).toFixed(1)}" fill="#f1f2f6"/>`;
        if (l.high !== null && !same) { const e = say ? put(cfg.most, f(l.high)) : f(l.high); const bw = wide(e, fs - 1, 700); o += `<path d="M${M.toFixed(1)} ${y.toFixed(1)}H${B.toFixed(1)}" stroke="${c}" stroke-width="3" stroke-dasharray="2 5" stroke-linecap="round"/><circle class="run" cx="${B.toFixed(1)}" cy="${y.toFixed(1)}" r="6" fill="#fff" stroke="${c}" stroke-width="2.6"/>`; if (cfg.showEnds !== false) o += T(Math.max(lab + bw / 2, Math.min(W - side - bw / 2, B)), y + h / 2 + fs + 1, e, { a: 'middle', c: 'ax' }); }
        o += `<rect class="run" x="${(cx - w / 2).toFixed(1)}" y="${(y - h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${(h / 2).toFixed(1)}" fill="${c}"/>${T(cx, y + fs * 0.36, t, { a: 'middle', w: 900, f: MemberColors.ink(c) })}`;
      }
      if (side && l.side) { const w = Math.min(side - 14, 110); const x = W - side / 2 + 6; o += `<rect x="${(x - w / 2).toFixed(1)}" y="${(y - h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${(h / 2).toFixed(1)}" fill="#f1f2f6"/>${T(x, y + fs * 0.36, l.side, { a: 'middle', w: 900 })}`; }
      s += `<g data-k="l:${i}" class="mk" tabindex="0" role="button" aria-label="${esc(`${shown(cfg, l.name)}: ${l.mid === null ? 'no value' : f(l.mid)}`)}" style="--d:${(i * 0.07).toFixed(2)}s"><rect class="hit" x="0" y="${(head + step * i).toFixed(1)}" width="${W}" height="${step.toFixed(1)}"/>${o}</g>`;
    });
    return s;
  }
  const fine = (cfg) => { const f = fmt(cfg); return cfg.format !== 'minutes' ? (cfg.format === 'short' ? F.full : f) : (v) => (v < 0.995 / 60 ? '1 sec' : v < 1.99 ? `${Math.round(v * 60)} sec` : f(v)); };
  const about = (n) => { const p = n >= 1000 ? 10 ** (Math.floor(Math.log10(n)) - 2) : 1; return F.full(Math.round(n / p) * p); };
  // how many of a runner are up to the pill, from there to the hollow dot, and after it: [text, text, text].
  // Counted when Tableau sends the counts and they can be true; else what a median and a high measure say about any data (half, and highShare)
  function shares (l, cfg) {
    const top = Math.max(50, Math.min(100, +cfg.highShare || 90)); const [u, s] = l.upTo; const n = l.count;
    const counted = n > 0 && u !== null && s !== null && u >= n / 2 && s >= u && s <= n;
    if (counted) { const t = (x) => { const p = x / n * 100; return `${F.full(x)} (${x > 0 && p < 1 ? '<1' : x < n && p > 99 ? '>99' : Math.round(p)}%)`; }; return { usual: t(u), slow: t(s - u), both: t(s), rest: s < n ? t(n - s) : '' }; }
    const t = (p) => (n > 0 ? `about ${about(n * p / 100)} (${p}%)` : `${p}%`); return { usual: t(50), slow: t(top - 50), both: t(top), rest: top < 100 ? t(100 - top) : '' };
  }
  function parts (l, cfg) {
    if (l.mid === null || l.high === null) return []; const f = fine(cfg); const a = f(l.mid); const b = f(l.high); const n = shares(l, cfg);
    return [...(a === b ? [[`Up to ${a}`, n.both, 'pill']] : [[`Up to ${a}`, n.usual, 'pill'], [`${a} to ${b}`, n.slow, 'ring']]), n.rest && [`Over ${b}`, n.rest, 'none']];
  }
  function tip (k, m, cfg) {
    const l = m.lanes[+k.slice(2)]; const f = fmt(cfg); const c = colors(cfg, m.lanes.map((x) => x.name), COLORS).get(l.name); if (l.mid === null) return { title: shown(cfg, l.name), color: c, lines: [], say: ['No value here.'], rows: [l.i] }; const z = m.rank[m.rank.length - 1];
    // the lane shows short numbers: here are the exact ones, with what they mean
    const [top, low] = cfg.format === 'minutes' ? ['slowest', 'quickest'] : ['highest', 'lowest']; const e = cfg.format === 'short' ? F.full : f; const lines = m.band ? [[cfg.midName, put(cfg.valueText, e(l.mid))], l.low !== null && l.high !== null && [cfg.rangeName, put(cfg.valueText, `${e(l.low)} to ${e(l.high)}`)]] : parts(l, cfg);
    return { title: shown(cfg, l.name), color: c, lines: [...lines, m.rank.length > 1 && [cfg.format === 'minutes' ? 'Speed' : 'Place', `${l.rank === 1 ? top : l === z ? low : `${nth(l.rank)} ${top}`} of ${m.rank.length}`]], say: [m.band && l !== z && z.mid > 0 && l.mid / z.mid < 1000 ? `${cfg.midName}: ${dec(l.mid / z.mid, l.mid / z.mid < 10 ? 1 : 0)} times that of ${shown(cfg, z.name)}, the lowest.` : ''], rows: [l.i] };
  }
  const facts = (m, cfg) => { const a = m.rank[0]; const z = m.rank[m.rank.length - 1]; const f = fmt(cfg); return a === z ? { top: shown(cfg, a.name), topValue: f(a.mid) } : { top: shown(cfg, a.name), topValue: f(a.mid), low: shown(cfg, z.name), lowValue: f(z.mid), times: z.mid > 0 ? `${dec(a.mid / z.mid, a.mid / z.mid < 10 ? 1 : 0)}×` : null, topDone: a.high === null ? null : f(a.high) }; };
  VizCard.start({
    defaults: DEFAULTS, shelves: ['group', 'range', 'side'], needs: (e) => (e.range || []).length > 1, hint: '<b>Drag two or three measures to Range</b><br>Low, middle and high for a band, or middle and high for a runner.', build, draw, tip, facts,
    // the legend belongs to every lane, so its marks have a piece of each color: one color would point at one lane
    legend: (m, cfg) => {
      const say = cfg.words === 'lane'; if (say && !m.band) return []; // the lanes say it themselves
      const c = [...new Set(colors(cfg, m.lanes.map((l) => l.name), COLORS).values())].slice(0, 5); const at = (i, unit) => `${+(i * (unit === 'deg' ? 360 : 100) / c.length).toFixed(1)}${unit}`; const parts = (unit) => c.map((x, i) => `${x} ${at(i, unit)} ${at(i + 1, unit)}`).join(',');
      const line = `linear-gradient(90deg,${parts('%')})`; const round = `conic-gradient(${parts('deg')})`;
      return (m.band ? [!say && [cfg.legendDot, round, 'dot'], [cfg.legendBand, line, 'band']] : [[cfg.legendPill, line, 'pill'], [cfg.legendRing, round, 'ring all']]).filter((x) => x && x[0]);
    },
    context: (m) => ({ members: m.lanes.map((l, i) => ({ name: l.name, color: COLORS[i % COLORS.length] })), band: m.band })
  });
})();
