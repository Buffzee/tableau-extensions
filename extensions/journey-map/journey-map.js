/* Journey Map – Tableau Viz Extension
 * A line per group, like a metro map: every station is a step, and the pill under it says how many went no further.
 * The line gets thinner as people leave, and its end says how many arrived. */
/* global VizCard, VizSheet, MemberColors */
'use strict';

(function () {
  const { F, T, plural, pill, pillWide, shown, member, ordered, colors, clip } = VizCard; const { same, text, number } = VizSheet;
  const DEFAULTS = {
    firstName: 'Started', stations: '', // the steps in order, one per line; empty = in the order of the data. The last one is the end.
    stopWord: 'stop here', stopText: 'stopped here', waitMatch: 'wait|pending|open|progress', waitWord: 'still waiting', endWord: 'arrive', thin: true, unit: 'request',
    stopColor: '#b3261e', waitColor: '#8a5300', insight: '{line} loses most at {step}'
  };
  const COLORS = ['#9aa1ae', '#1f2a44', '#7c8db5', '#e8503a', '#2f9fd0', '#b0357b'];
  const list = (t) => String(t || '').split(/\n|,|→/).map((s) => s.trim()).filter(Boolean);

  function build ({ rows }, enc, cfg, kit) {
    const lf = kit.col('line'); const sf = kit.col('step'); const of = kit.col('outcome'); const vf = kit.col('count'); if (!sf || !vf) return { need: true };
    const waits = (() => { try { return new RegExp(cfg.waitMatch || '$^', 'i'); } catch (e) { return /$^/; } })();
    const data = rows.map((r, i) => ({ i, line: lf ? text(r[lf]) || 'Unknown' : 'All', step: text(r[sf]) || 'Unknown', wait: of ? waits.test(text(r[of])) : false, outcome: of ? text(r[of]) : '', n: number(r[vf]) || 0 })).filter((d) => d.n > 0);
    if (!data.length) return { empty: 'Nothing to show for these filters.' };
    const steps = list(cfg.stations); const known = (s) => steps.find((x) => same(x, s)); const extra = [];
    data.forEach((d) => { if (same(d.step, cfg.firstName)) { d.step = ''; return; } const k = known(d.step) || extra.find((x) => same(x, d.step)); if (!k) extra.push(d.step); d.step = k || d.step; });
    if (!steps.length && extra.length > 1) return { empty: `<b>Put the steps in their order</b><br>Format Extension → Steps. On the sheet now: ${extra.map(VizSheet.esc).join(', ')}.`, all: ['', ...extra], lines: [] };
    // a step nobody listed goes in front of the end, so it is always on show
    const all = [cfg.firstName || 'Started', ...(steps.length ? [...steps.slice(0, -1), ...extra, steps[steps.length - 1]] : extra)]; const last = all.length - 1; data.forEach((d) => { d.at = d.step === '' ? 0 : all.findIndex((x, i) => i && same(x, d.step)); });
    const lines = ordered(cfg, [...new Set(data.map((d) => d.line))]).map((name) => {
      const own = data.filter((d) => d.line === name); const total = own.reduce((s, d) => s + d.n, 0); const listed = list(member(cfg, name).stops); let left = total;
      const stops = all.map((s, i) => { const here = own.filter((d) => d.at === i); const stop = here.filter((d) => !d.wait || i === last).reduce((a, d) => a + d.n, 0); const wait = i === last ? 0 : here.filter((d) => d.wait).reduce((a, d) => a + d.n, 0); const arrived = left; left -= stop + wait; return { i, name: s, stop, wait, arrived, on: left, rows: here.map((d) => d.i), here, used: i === 0 || i === last || here.length > 0 || listed.some((x) => same(x, s)) }; });
      return { name, total, stops, end: stops[last], used: stops.filter((s) => s.used) };
    });
    const shares = lines.flatMap((l) => l.stops.slice(0, -1).map((s) => ({ l, s, p: s.stop / l.total }))).filter((x) => x.s.stop).sort((a, b) => b.p - a.p);
    return { all, last, lines, total: data.reduce((s, d) => s + d.n, 0), worst: shares[0] || null };
  }

  function draw (m, cfg, { W, H, fs, wide }) {
    const color = colors(cfg, m.lines.map((l) => l.name), COLORS); const subs = m.lines.map((l) => member(cfg, l.name).sub || ''); let s = '';
    const lab = m.lines.length === 1 && m.lines[0].name === 'All' ? 0 : Math.min(W * 0.24, Math.max(...m.lines.map((l, i) => Math.max(wide(shown(cfg, l.name), fs + 2, 900), wide(subs[i], fs - 1, 400)))) + 22);
    const ends = m.lines.map((l) => F.percent(l.end.stop / l.total)); const endW = Math.max(...ends.map((e) => wide(e, fs + 4, 900)), wide(cfg.endWord || '', fs - 1, 400)) + 34;
    const x0 = lab + Math.max(26, wide(m.all[0], fs, 700) / 2 + 2); const x1 = W - Math.max(endW, wide(m.all[m.last], fs, 700) / 2 + 4); const sx = (i) => x0 + (x1 - x0) * i / m.last; const gap = (x1 - x0) / m.last;
    const two = m.all.some((n, i) => wide(n, fs, 700) > gap - 8 && i); const head = fs + 22 + (two ? fs + 4 : 0); const step = (H - head) / m.lines.length; const R = Math.max(7, Math.min(13, step * 0.16)); const TH = Math.max(4, Math.min(11, step * 0.13)); const low = step < fs * 4.6; const P = fs - 0.5;
    m.all.forEach((n, i) => { const max = two ? gap * 2 - 12 : gap + (i === 0 || i === m.last ? 0 : -8); s += T(sx(i), fs + 2 + (two && i % 2 ? fs + 4 : 0), clip(n, max, fs, 700), { a: 'middle', c: 'b' }) + `<path d="M${sx(i).toFixed(1)} ${head - 8}V${H - 4}" stroke="#e6e8ee" stroke-width="1.5" stroke-dasharray="4 5"/>`; });
    m.lines.forEach((l, k) => {
      const c = color.get(l.name); const y = head + step * k + (low ? step * 0.3 : step * 0.36); const d = `--d:${(k * 0.08).toFixed(2)}s`;
      if (lab) s += T(0, y + (subs[k] && !low ? 0 : fs * 0.38), clip(shown(cfg, l.name), lab - 8, fs + 2, 900), { c: 'h', s: fs + 2 }) + (subs[k] && !low ? T(0, y + fs + 5, clip(subs[k], lab - 8, fs - 1, 400), { c: 'm' }) : '');
      l.used.slice(0, -1).forEach((a, i) => { const b = l.used[i + 1]; const w = cfg.thin ? Math.max(2, TH * Math.sqrt(a.on / l.total)) : TH; s += `<path d="M${sx(a.i).toFixed(1)} ${y.toFixed(1)}H${sx(b.i).toFixed(1)}" stroke="${c}" stroke-width="${w.toFixed(1)}" stroke-linecap="round"/>`; });
      l.used.slice(0, -1).forEach((a) => {
        const x = sx(a.i); let g = `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${R}" fill="#fff" stroke="${c}" stroke-width="${(R * 0.42).toFixed(1)}"/>`; const room = gap - 6; const ph = low ? P + 7 : P + 10; const py = Math.min(y + R + P * 0.8 + 8, head + step * (k + 1) - ph / 2 - 1);
        const pills = [[a.stop, cfg.stopWord, '▼', cfg.stopColor], [a.wait, cfg.waitWord, '●', cfg.waitColor]].filter((q) => q[0]).map(([n, word, mark, col]) => ({ full: `${mark} ${F.percent(n / l.total)} ${word}`, short: `${mark} ${F.percent(n / l.total)}`, bare: F.percent(n / l.total), o: { bg: MemberColors.mix(col, '#ffffff', 0.88), f: col } }));
        // two pills stand under each other when the row is high enough, otherwise side by side
        const under = pills.length < 2 || py + ph * 1.5 + 4 < head + step * (k + 1); const z = P; const fits = (q, w, s0) => [q.full, q.short, q.bare].find((t) => pillWide(t, s0, w < 60 ? 4 : 9) <= w) || q.bare;
        pills.forEach((q, j) => { if (j && !under && room < 60) return; const w = under || room < 60 ? room : room / 2 - 2; const s0 = w < 44 ? Math.max(8.5, z - 2.5) : z; g += pill(under || room < 60 ? x : x + (j ? 1 : -1) * (w / 2 + 2), under ? py + j * (ph + 4) : py, fits(q, w, s0), { ...q.o, s: s0, h: ph, pad: w < 60 ? 4 : 9 }); });
        s += `<g data-k="s:${k}:${a.i}" class="mk" tabindex="0" role="button" style="${d}" aria-label="${VizSheet.esc(`${shown(cfg, l.name)}, ${a.name}: ${plural(a.stop + a.wait, cfg.unit)} go no further`)}"><rect class="hit" x="${(x - gap * 0.45).toFixed(1)}" y="${(y - step * 0.3).toFixed(1)}" width="${(gap * 0.9).toFixed(1)}" height="${(step * 0.88).toFixed(1)}"/>${g}</g>`;
      });
      const x = x1; const r = R * 1.35; const q = r * 0.42;
      s += `<g data-k="s:${k}:${m.last}" class="mk" tabindex="0" role="button" style="${d}" aria-label="${VizSheet.esc(`${shown(cfg, l.name)}: ${ends[k]} ${cfg.endWord}`)}"><rect class="hit" x="${(x - r - 6).toFixed(1)}" y="${(y - step * 0.3).toFixed(1)}" width="${(W - x + r + 6).toFixed(1)}" height="${(step * 0.88).toFixed(1)}"/><circle cx="${x}" cy="${y.toFixed(1)}" r="${r}" fill="${c}" stroke="#fff" stroke-width="2.5"/><path d="M${(x - q).toFixed(1)} ${y.toFixed(1)}l${(q * 0.7).toFixed(1)} ${(q * 0.7).toFixed(1)} ${(q * 1.25).toFixed(1)} ${(-q * 1.4).toFixed(1)}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${T(x + r + 8, y + (cfg.endWord && !low ? 1 : fs * 0.4), ends[k], { c: 'h', s: fs + 4 })}${cfg.endWord && !low ? T(x + r + 8, y + fs + 5, cfg.endWord, { c: 'm' }) : ''}</g>`;
    });
    return s;
  }

  function tip (key, m, cfg) {
    const [, k, i] = key.split(':').map(Number); const l = m.lines[k]; const s = l.stops[i]; const color = colors(cfg, m.lines.map((x) => x.name), COLORS).get(l.name); const name = shown(cfg, l.name); const say = []; const of = (n, d) => `${F.full(n)} (${F.percent(n / d)})`;
    if (i === m.last) { const open = l.stops.reduce((a, x) => a + x.wait, 0); return { title: `${name} · ${s.name}`, color, lines: [[cfg.firstName, F.full(l.total)], ['Reached the end', F.full(s.stop)], ['Left on the way', F.full(l.total - s.stop - open)], open && ['Still on the way', F.full(open)]], say: [open ? `Without those still on the way: ${F.percent(s.stop / Math.max(1, l.total - open))} reach the end.` : ''], rows: s.rows }; }
    const top = Math.max(...l.stops.slice(0, -1).map((x) => x.stop)); if (s.stop && s.stop === top) say.push('The step where this line loses most.');
    const others = m.lines.filter((x) => x !== l && x.stops[i].used && x.stops[i].arrived).map((x) => ({ n: shown(cfg, x.name), p: x.stops[i].stop / x.stops[i].arrived })); if (i && others.length && s.arrived) say.push(`Of those who get here, ${F.percent(s.stop / s.arrived)} stop. ${others.map((x) => `${x.n}: ${F.percent(x.p)}`).join(', ')}.`);
    return { title: `${name} · ${s.name}`, color, lines: [['Got here', of(s.arrived, l.total)], s.stop && ['Went no further', of(s.stop, s.arrived)], s.wait && ['Still waiting here', of(s.wait, s.arrived)], ['Went on', of(s.on, s.arrived)]], say, rows: s.rows };
  }
  const facts = (m, cfg) => (m.worst ? { line: m.worst.l.name === 'All' ? 'This journey' : shown(cfg, m.worst.l.name), step: m.worst.s.name, share: F.percent(m.worst.p), count: F.full(m.worst.s.stop) } : {});
  VizCard.start({
    defaults: DEFAULTS, shelves: ['line', 'step', 'outcome', 'count'], needs: (e) => (e.step || []).length && (e.count || []).length, hint: '<b>Drag the last step to Last step and the number to Count</b><br>Add the groups to Line, one line each.', build, draw, tip, facts,
    legend: (m, cfg) => { const any = (k) => m.lines.some((l) => l.stops.slice(0, -1).some((s) => s[k])); return any('stop') && any('wait') ? [[cfg.stopText, cfg.stopColor], [cfg.waitWord, cfg.waitColor, 'dot']] : []; },
    context: (m) => ({ members: m.lines.map((l, i) => ({ name: l.name, color: COLORS[i % COLORS.length] })), steps: m.all.slice(1) })
  });
})();
