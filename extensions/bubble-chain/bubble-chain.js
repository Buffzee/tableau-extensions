/* Bubble Chain – Tableau Viz Extension
 * What is left after every step, as bubbles that get smaller, with the share that went on written on the arrows. Small facts under it. */
/* global VizCard, VizSheet, MemberColors, NumberText */
'use strict';

(function () {
  const { F, T, shown, member, colors, clip, pill, pillWide } = VizCard; const { text, number, cleanName, esc } = VizSheet;
  const DEFAULTS = { numberAs: 'short', unit: 'customer', factColor: '#c63b27', insight: '{firstShare} of {first} make it to {last}' };
  const COLORS = ['#1f2a44', '#7c8db5', '#22a35a', '#f0a43a', '#e8503a', '#2f9fd0'];
  function build ({ rows }, enc, cfg, kit) {
    const sf = kit.used('steps'); const ff = kit.used('facts'); if (sf.length < 2) return { need: true }; if (!rows.length) return { empty: 'Nothing to show for these filters.' };
    const val = (c) => (rows.length === 1 || !VizCard.adds(c) ? number(rows[0][c]) : rows.reduce((s, r) => s + (number(r[c]) || 0), 0)); const steps = sf.map((c) => ({ name: cleanName(c), v: val(c) || 0 })); if (!steps[0].v) return { empty: 'Nothing to show for these filters.' };
    return { steps, facts: ff.map((c) => { const t = text(rows[0][c]); return { name: cleanName(c), t: number(rows[0][c]) === null ? t || '–' : NumberText.tidy(t, NumberText.places([t])) }; }), rows: rows.map((_, i) => i), total: steps[0].v };
  }
  const share = (m, i) => (m.steps[i - 1].v ? m.steps[i].v / m.steps[i - 1].v : 0);
  const link = (m, cfg, i) => { const t = member(cfg, m.steps[i].name).link || '{share}'; return t.replace(/\{share\}/gi, F.percent(share(m, i))); };
  const num = (cfg, v) => (cfg.numberAs === 'full' ? F.full(v) : F.short(v));
  function draw (m, cfg, { W, H, fs, wide }) {
    const n = m.steps.length; const nf = m.facts.length; const factH = nf && H > 230 ? Math.min(74, Math.max(52, H * 0.2)) : 0; const cap = fs * 2 + 16; const h = H - (factH ? factH + 14 : 0); const cw = W / n; const mx = Math.max(...m.steps.map((x) => x.v)); const need = Math.max(...m.steps.slice(1).map((_, i) => pillWide(link(m, cfg, i + 1), fs - 0.5))) + 22;
    const R = Math.max(18, Math.min((h - cap) / 2 - 4, (cw - Math.min(need, cw * 0.4)) / 1.55, 110)); const cy = R + 4 + Math.max(0, (h - cap - 2 * R - 8) / 2); const r = m.steps.map((x) => Math.max(6, R * Math.sqrt(x.v / mx))); const cx = (i) => cw * (i + 0.5); const color = colors(cfg, m.steps.map((x) => x.name), COLORS); let s = '';
    m.steps.forEach((x, i) => { if (!i) return; const a = cx(i - 1) + r[i - 1] + 8; const b = cx(i) - r[i] - 8; if (b - a > 14) s += `<path d="M${a.toFixed(1)} ${cy.toFixed(1)}H${b.toFixed(1)}" stroke="#b4bac6" stroke-width="2.5" stroke-dasharray="1.5 6" stroke-linecap="round"/><path d="M${(b - 7).toFixed(1)} ${(cy - 7).toFixed(1)}l7 7-7 7" fill="none" stroke="#8d95a5" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`; let t = link(m, cfg, i); if (pillWide(t, fs - 0.5) > b - a + 24) t = F.percent(share(m, i)); s += `<g data-k="p:${i}" class="mk" tabindex="0" role="button" aria-label="${esc(link(m, cfg, i))}">${pill((a + b) / 2 - 3, cy - fs - 8, t, { s: fs - 0.5 })}<rect class="hit" x="${a.toFixed(1)}" y="${(cy - 34).toFixed(1)}" width="${Math.max(8, b - a).toFixed(1)}" height="50"/></g>`; });
    m.steps.forEach((x, i) => { const c = color.get(x.name); const o = member(cfg, x.name); const t = num(cfg, x.v); const size = Math.min(R * 0.42, 30); const inside = wide(t, Math.max(13, Math.min(size, r[i] * 0.5)), 900) < r[i] * 1.75 && r[i] > 15; const z = inside ? Math.max(13, Math.min(size, r[i] * 0.5)) : fs + 3; const y = cy + R + fs + 9;
      s += `<g data-k="b:${i}" class="mk" tabindex="0" role="button" style="--d:${(i * 0.15).toFixed(2)}s" aria-label="${esc(`${shown(cfg, x.name)}: ${F.full(x.v)}`)}"><rect class="hit" x="${(cx(i) - r[i]).toFixed(1)}" y="${(cy - r[i]).toFixed(1)}" width="${(2 * r[i]).toFixed(1)}" height="${(R + r[i] + cap).toFixed(1)}"/><circle cx="${cx(i).toFixed(1)}" cy="${cy.toFixed(1)}" r="${r[i].toFixed(1)}" fill="${c}"/>${T(cx(i), inside ? cy + z * 0.36 : cy - r[i] - 7, t, { a: 'middle', s: z, w: 900, f: inside ? MemberColors.ink(c) : '#14171f' })}${T(cx(i), y, clip(shown(cfg, x.name), cw - 8, fs + 0.5, 700), { a: 'middle', c: 'b', s: fs + 0.5 })}${o.sub ? T(cx(i), y + fs + 4, clip(o.sub, cw - 8, fs - 1, 400), { a: 'middle', c: 'm' }) : ''}</g>`; });
    if (factH) { const g = 12; const w = (W - g * (nf - 1)) / nf; const bg = MemberColors.mix(cfg.factColor, '#ffffff', 0.93); m.facts.forEach((x, i) => { const X = i * (w + g); const Y = H - factH; const big = Math.min(21, factH * 0.33); s += `<g data-k="f:${i}" class="mk"><rect x="${X.toFixed(1)}" y="${Y.toFixed(1)}" width="${w.toFixed(1)}" height="${factH.toFixed(1)}" rx="10" fill="${bg}"/>${T(X + 16, Y + factH / 2 - 1, clip(x.t, w - 24, big, 900), { s: big, w: 900, f: cfg.factColor })}${T(X + 16, Y + factH / 2 + fs + 5, clip(shown(cfg, x.name), w - 24, fs - 0.5, 700), { c: 'b', s: fs - 0.5 })}</g>`; }); }
    return s;
  }
  function tip (k, m, cfg) {
    const i = +k.slice(2); if (k[0] === 'f') { const x = m.facts[i]; const o = member(cfg, x.name); return o.sub ? { title: shown(cfg, x.name), lines: [], say: [o.sub], rows: [], extra: false } : null; }
    const x = m.steps[i]; const c = colors(cfg, m.steps.map((q) => q.name), COLORS).get(x.name); const lost = i ? m.steps[i - 1].v - x.v : 0; const next = m.steps[i + 1];
    if (k[0] === 'p') return { title: `${shown(cfg, m.steps[i - 1].name)} → ${shown(cfg, x.name)}`, color: c, lines: [['Went on', `${F.full(x.v)} (${F.percent(share(m, i))})`], ['Did not', `${F.full(lost)} (${F.percent(1 - share(m, i))})`]], say: [], rows: m.rows, extra: false };
    return { title: shown(cfg, x.name), color: c, lines: [['Exactly', F.full(x.v)], i > 1 && ['Of the first bubble', F.percent(x.v / m.steps[0].v)], i > 0 && ['Lost just before', F.full(lost)], next && ['Go no further', `${F.full(x.v - next.v)} (${F.percent(1 - next.v / (x.v || 1))})`]], say: [], rows: m.rows };
  }
  const facts = (m, cfg) => { const l = m.steps[m.steps.length - 1]; const o = { first: shown(cfg, m.steps[0].name), last: shown(cfg, l.name), firstShare: F.percent(l.v / m.steps[0].v), firstNumber: F.full(m.steps[0].v), lastNumber: F.full(l.v) }; m.steps.forEach((x, i) => { if (i) o['share' + (i + 1)] = F.percent(share(m, i)); }); return o; };
  VizCard.start({
    defaults: DEFAULTS, shelves: ['steps', 'facts'], needs: (e) => (e.steps || []).length > 1, hint: '<b>Drag the measures to Steps, in their order</b><br>For example Visitors, Carts and Orders.', build, draw, tip, facts,
    context: (m) => ({ members: [...m.steps.map((x, i) => ({ name: x.name, color: COLORS[i % COLORS.length], kind: i ? 'step' : 'first' })), ...m.facts.map((x) => ({ name: x.name, kind: 'fact' }))] })
  });
})();
