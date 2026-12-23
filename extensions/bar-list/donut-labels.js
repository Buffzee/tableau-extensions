/* Where the labels of a donut go when they stand next to their slices, and the lines that join them.
 * Only geometry: the middle of the donut is (0, 0), y goes down, angles start at 12 o'clock and go clockwise.
 *
 *   DonutLabels.place({ W, H, corner, items: [{ a, v, forms: [{ w, h, cost }] }] })
 *     → { R, labels: [{ n, form, side, x, y, path, tip }] }
 *
 * a = middle angle of the slice, v = its value, forms = the ways to write the label (one line, two lines …) with their size;
 * corner = a square at the top right that has to stay free. x = the edge of the text on the side of the donut, y = its middle.
 * A label may move into the corners, where the donut leaves more room; this keeps the donut large. When there is no room
 * for all, the smallest slices go without (they still answer to the pointer).
 */
(function () {
  'use strict';
  const RING = 8; // free space around the donut, for the lines
  const PAD = 7; // from there to the text
  const GAP = 3; // between two labels

  // the labels of one side from top to bottom: each as close to its slice as possible, without touching the donut or each other
  const LINE = 4; const ARROW = 11; // how far a line goes straight out of its slice; an arrow needs room for its head
  function column (list, side, R, form, W, H, corner, lead) {
    const Rc = R + RING + lead - LINE; const n = list.length; if (!n) return { labels: [], off: 0 };
    const L = [];
    for (const it of list) {
      const f = it.forms[Math.min(form, it.forms.length - 1)]; const free = W / 2 - PAD - f.w; if (free < 0) return null;
      // beside the donut only if there is room at its widest place, otherwise only above or below this height
      const a = free >= Rc ? 0 : Math.sqrt(Rc * Rc - free * free) + f.h / 2; const lim = H / 2 - f.h / 2; if (a > lim) return null;
      const top = side > 0 && corner && PAD + f.w > W / 2 - corner ? Math.min(lim, corner - H / 2 + f.h / 2) : -lim;
      L.push({ it, f, a, lim, top, want: -Math.cos(it.a) * (R + 10) });
    }
    let best = null;
    for (let m = 0; m <= n; m++) { // the first m stand above, the others below
      const lo = L.map((l, i) => Math.max(l.top, i >= m && l.a ? l.a : -Infinity)); const hi = L.map((l, i) => Math.min(l.lim, i < m && l.a ? -l.a : Infinity));
      const y = L.map((l, i) => Math.min(hi[i], Math.max(lo[i], l.want))); const step = (i) => (L[i - 1].f.h + L[i].f.h) / 2 + GAP;
      for (let i = 1; i < n; i++) y[i] = Math.max(y[i], y[i - 1] + step(i));
      for (let i = n - 1; i >= 0; i--) y[i] = Math.min(y[i], hi[i], i < n - 1 ? y[i + 1] - step(i + 1) : Infinity);
      if (y.some((v, i) => v < lo[i] - 0.01)) continue;
      const labels = L.map((l, i) => {
        const near = Math.max(0, Math.abs(y[i]) - l.f.h / 2); const half = near < Rc ? Math.sqrt(Rc * Rc - near * near) : 0;
        return { n: l.it.n, it: l.it, form: Math.min(form, l.it.forms.length - 1), f: l.f, side, x: side * (half + PAD), y: y[i] };
      });
      // the corner at the top right stays free
      if (side > 0 && corner && labels.some((l) => l.y - l.f.h / 2 < corner - H / 2 - 0.01 && l.x + l.f.w > W / 2 - corner)) continue;
      const off = L.reduce((s, l, i) => s + Math.abs(y[i] - l.want), 0); if (!best || off < best.off) best = { labels, off };
    }
    return best;
  }

  // does the way from a to b cross the box?
  function crosses (a, b, box) {
    let t0 = 0; let t1 = 1; const d = [b[0] - a[0], b[1] - a[1]];
    for (const [p, q] of [[-d[0], a[0] - box.l], [d[0], box.r - a[0]], [-d[1], a[1] - box.t], [d[1], box.b - a[1]]]) {
      if (!p) { if (q < 0) return false; continue; } const t = q / p; if (p < 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t); if (t0 > t1) return false;
    }
    return true;
  }
  const boxOf = (l) => ({ l: l.side > 0 ? l.x : l.x - l.f.w, r: l.side > 0 ? l.x + l.f.w : l.x, t: l.y - l.f.h / 2, b: l.y + l.f.h / 2 });

  // from the slice to the nearest side of the text; around the donut when it is in the way
  function line (l, R, rank, lead) {
    const a = l.it.a; const out = R + lead + (rank % 3) * 1.6; const at = (t, r) => [r * Math.sin(t), -r * Math.cos(t)]; const f = (q) => q.map((v) => v.toFixed(1)).join(' ');
    const p0 = at(a, R + 1.5); const p1 = at(a, out); const box = boxOf(l); const ends = [[l.x - l.side * 3, l.y]]; const inward = l.x + l.side * Math.min(l.f.w / 2, 16);
    if (box.b < p1[1] - 6) ends.push([inward, box.b + 2]); if (box.t > p1[1] + 6) ends.push([inward, box.t - 2]);
    let best = null;
    for (const e of ends) {
      const D = Math.hypot(e[0], e[1]); if (D <= out) continue; const te = Math.atan2(e[0], -e[1]); const turn = (t) => Math.atan2(Math.sin(t), Math.cos(t)); const free = Math.acos(out / D); const gap = turn(te - a);
      // the end is in sight from the slice up to this angle; further away: along the donut to the point where it comes in sight
      const arc = Math.max(0, Math.abs(gap) - free); const q = arc ? at(a + Math.sign(gap) * arc, out) : p1; const len = arc * out + Math.hypot(e[0] - q[0], e[1] - q[1]);
      if (!best || len < best.len) best = { len, arc, q, e, path: `M${f(p0)} L${f(p1)}${arc ? ` A${out.toFixed(1)} ${out.toFixed(1)} 0 0 ${gap > 0 ? 1 : 0} ${f(q)}` : ''} L${f(e)}` };
    }
    return best ? { ...best, tip: { x: p0[0], y: p0[1], deg: a * 180 / Math.PI } } : null;
  }

  function attempt (items, R, form, W, H, corner, lead) {
    let right = items.filter((it) => Math.sin(it.a) >= 0).sort((p, q) => p.a - q.a); let left = items.filter((it) => Math.sin(it.a) < 0).sort((p, q) => q.a - p.a);
    for (let turn = 0; turn < 4; turn++) {
      const r = column(right, 1, R, form, W, H, corner, lead); const l = column(left, -1, R, form, W, H, 0, lead);
      if (r && l) {
        const rank = { 1: 0, '-1': 0 }; const labels = [...r.labels, ...l.labels]; labels.forEach((x) => { x.line = line(x, R, rank[x.side]++, lead); }); if (labels.some((x) => !x.line)) return null;
        const boxes = labels.map(boxOf); let hits = 0; labels.forEach((x, i) => boxes.forEach((q, j) => { if (i !== j && crosses(x.line.q, x.line.e, q)) hits++; }));
        return { R, form, labels, turn, hits, long: labels.reduce((t, x) => t + x.line.len, 0) / labels.length };
      }
      if (!r && !l) return null;
      // a full side gives the label nearest to 12 or 6 o'clock to the other one
      const from = r ? left : right; const to = r ? right : left; if (from.length < 2) return null;
      const first = Math.abs(Math.cos(from[0].a)) >= Math.abs(Math.cos(from[from.length - 1].a)); const one = first ? from[0] : from[from.length - 1];
      if (Math.abs(Math.cos(one.a)) < 0.8) return null;
      const rest = from.filter((x) => x !== one); const more = first ? [one, ...to] : [...to, one]; if (r) { left = rest; right = more; } else { right = rest; left = more; }
    }
    return null;
  }

  function place ({ W, H, corner, items, arrow }) {
    const max = Math.min(W, H) / 2 - 3; const calm = max * 0.8; const min = Math.max(18, max * 0.36); const forms = Math.max(0, ...items.map((it) => it.forms.length));
    let use = items.map((it, n) => ({ ...it, n }));
    while (use.length) {
      let best = null;
      for (let R = max; R >= min; R -= 2) for (let f = 0; f < forms; f++) {
        const t = attempt(use, R, f, W, H, corner || 0, arrow ? ARROW : LINE); if (!t) continue;
        const cost = Math.max(...use.map((it) => (it.forms[Math.min(f, it.forms.length - 1)].cost || 0)));
        // a large donut is good up to a point; then short lines and whole texts are better
        t.score = (Math.min(R, calm) + Math.max(0, R - calm) * 0.3) * (1 - cost - 0.2 * t.turn - 0.25 * t.hits) - 0.3 * t.long; if (!best || t.score > best.score) best = t;
      }
      if (best) { return { R: best.R, labels: best.labels.map((l) => ({ n: l.n, form: l.form, side: l.side, x: l.x, y: l.y, w: l.f.w, h: l.f.h, path: l.line.path, tip: l.line.tip })) }; }
      const small = use.reduce((p, q) => (q.v < p.v ? q : p)); use = use.filter((it) => it !== small);
    }
    return { R: max, labels: [] };
  }
  window.DonutLabels = { place };
})();
