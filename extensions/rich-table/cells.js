/* How a value becomes a cell: which kind a column is, the texts, colors and widths. No page and no Tableau in here.
 *
 *   text    plain text                                id      fixed-width letters, for long codes
 *   badge   a round colored mark and the name         pill    the name in a colored capsule
 *   status  the name in its color                     steps   "A > B > *C*" (or with |) as chips joined by arrows, *C* stands out
 *   number  right-aligned                             bar     a bar with the number beside it
 */
/* global VizSheet, MemberColors, StatusColors */
(function () {
  'use strict';
  const { esc, number, text } = VizSheet;
  const KINDS = [['text', 'Text'], ['id', 'Code (fixed-width letters)'], ['badge', 'Badge and name'], ['pill', 'Colored label'], ['status', 'Colored text'], ['steps', 'Steps with arrows'], ['number', 'Number'], ['bar', 'Bar and number']];
  const COLORED = new Set(['badge', 'pill', 'status']); // kinds with a color per member
  const { green: GREEN, amber: AMBER, red: RED, navy: NAVY, of: statusColor, readable } = StatusColors;
  const STEP = /\s*(?:>|→|➜|\|)\s*/;
  // the kind of a column nobody has set: from its values, its name and how many rows there are
  function guess (name, cells, first, rowCount) {
    const filled = cells.filter((c) => c.t !== ''); if (!filled.length) return 'text';
    const numeric = filled.every((c) => c.v !== null) && filled.some((c) => c.numeric);
    if (numeric) return filled.every((c) => /%\s*$/.test(c.t)) && rowCount <= 15 ? 'bar' : 'number';
    if (filled.some((c) => STEP.test(c.t))) return 'steps';
    if (filled.filter((c) => /^[0-9a-f-]{16,}$/i.test(c.t)).length > filled.length / 2) return 'id';
    const kinds = new Set(filled.map((c) => c.t)).size;
    if (/status|state|outcome|decision/i.test(name) && kinds <= 20) return 'status';
    if (first && kinds === rowCount && rowCount <= 15) return 'badge';
    if (/tier|threshold|level|type|segment|priority/i.test(name) && kinds <= 12) return 'pill';
    return 'text';
  }
  const cell = (dv) => ({ t: text(dv), v: number(dv), numeric: !!dv && (typeof dv.nativeValue === 'number' || (dv.nativeValue === null && number(dv) !== null)) });
  // the mark inside a badge: a number in the name (Level 2 → 2), else its first letter
  function mark (name, own) { if (own) return own; const m = String(name).match(/\d+/); if (m && m[0].length < 3) return m[0]; return /^(no|none|not|without)\b/i.test(name) ? '–' : (String(name).match(/\p{L}/u) || ['•'])[0].toUpperCase(); }

  const fixed = (n) => new Intl.NumberFormat('en-US', { minimumFractionDigits: n, maximumFractionDigits: n });
  function shown (c, set) {
    if (c.t === '') return '–'; let s = c.t;
    if (c.v !== null && set.format) s = set.format === 'int' ? fixed(0).format(c.v) : set.format === 'dec1' ? fixed(1).format(c.v) : set.format === 'dec2' ? fixed(2).format(c.v) : set.format === 'pct' ? fixed(1).format(c.v * 100) + '%' : new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(c.v);
    return s + (set.suffix ? ' ' + String(set.suffix).trim() : '');
  }
  // the color a value gets from its limits: { dir: high | low = what is good, warn, bad }; percentages are written as 50, not 0.5
  function ruleColor (c, rule, isPct) {
    if (!rule || !rule.dir || c.v === null) return null; const v = isPct ? c.v * 100 : c.v; const lim = (x) => { const n = parseFloat(String(x ?? '').replace(/[,%\s]/g, '')); return Number.isFinite(n) ? n : null; };
    const bad = lim(rule.bad); const warn = lim(rule.warn); const past = (l) => l !== null && (rule.dir === 'high' ? v < l : v >= l);
    if (past(bad)) return RED; if (past(warn)) return AMBER; return rule.dir === 'high' ? GREEN : null;
  }
  const steps = (t) => String(t).split(STEP).filter(Boolean).map((s) => { const m = s.match(/^\*+(.+?)\*+$/); return { t: m ? m[1] : s, strong: !!m }; });

  const ARROW = '<svg class="ar" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15"/><path d="m13 6 6 6-6 6"/></svg>';
  function ring (ratio, color) {
    const L = 2 * Math.PI * 15; const on = ratio > 0 ? Math.max(0.5, Math.min(1, ratio) * L) : 0;
    return `<svg class="ring" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15" class="bg"/>${on ? `<circle cx="18" cy="18" r="15" class="fg" style="stroke:${color}" stroke-dasharray="${on.toFixed(2)} ${(L + 1).toFixed(2)}" transform="rotate(-90 18 18)"/>` : ''}</svg>`;
  }
  const pct = (x) => { const p = x * 100; return (p > 0 && p < 0.1 ? '<0.1' : p >= 99.95 && p < 100 ? '99.9' : p.toFixed(1)) + '%'; };

  function html (col, c, row) {
    if (col.kind === 'share') return c.v === null ? '–' : `${ring(c.v, row.color)}<span class="n">${pct(c.v)}</span>`;
    const s = shown(c, col.set); if (c.t === '') return '<span class="none">–</span>';
    const m = COLORED.has(col.kind) ? col.members.get(c.t) : null; const name = m ? m.name : s;
    switch (col.kind) {
      case 'badge': return `<i class="badge" style="background:${m.color};color:${MemberColors.ink(m.color)}">${esc(m.mark)}</i><span class="t" dir="auto">${esc(name)}</span>`;
      case 'pill': return `<span class="pill" style="background:${m.color};color:${MemberColors.ink(m.color)}" dir="auto">${esc(name)}</span>`;
      case 'status': return `<b class="t" style="color:${readable(m.color)}" dir="auto">${esc(name)}</b>`;
      case 'steps': return `<span class="steps">${steps(c.t).map((x, i) => `${i ? ARROW : ''}<span class="chip${x.strong ? ' strong' : ''}" dir="auto">${esc(x.t)}</span>`).join('')}</span>`;
      case 'bar': { const color = ruleColor(c, col.set.rule, col.pct) || (col.set.rule && col.set.rule.dir ? NAVY : row.color); const w = Math.max(0, Math.min(1, col.top > 0 ? c.v / col.top : 0)) * 100; return `<span class="track"><i style="width:${w.toFixed(1)}%;min-width:${c.v > 0 ? 5 : 0}px;background:${color}"></i></span><b class="n" style="color:${readable(color)}">${esc(s)}</b>`; }
      case 'number': { const color = ruleColor(c, col.set.rule, col.pct); return color ? `<b style="color:${readable(color)}">${esc(s)}</b>` : col.bold ? `<b>${esc(s)}</b>` : esc(s); }
      case 'id': return `<span class="t code">${esc(s)}</span>`;
      default: return `<span class="t" dir="auto">${esc(s)}</span>`;
    }
  }
  window.RichCells = { KINDS, COLORED, guess, cell, mark, shown, steps, statusColor, html, pct };
})();
