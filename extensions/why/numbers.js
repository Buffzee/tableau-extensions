/* The arithmetic of the window, without any drawing.
 *   const N = WhyNumbers(payload, guide)
 *   N.cards                       the numbers that this data can explain (c.key = place in the guide)
 *   N.total(card)                 { a, b, d }: before, now and the difference (per day when the periods are not equally long)
 *   N.parts(card, split, path)    the same for every group: { a, b, d, even }; even = its change if every group had changed at the same rate
 *   N.free(card, path)            splits that are still possible inside a path of [split, value]
 *   N.best(card, path)            the split that says most
 *   N.uneven(card, split, path)   how far the groups are from "everybody changed at the same rate", as a part of the change
 *   N.rate(card), N.rates(card, split)     for a rate: { t0, n0, t1, n1 }
 */
/* global WhySettings */
window.WhyNumbers = function (P, guide) {
  'use strict';
  const { same } = WhySettings; const S = P.splits; const width = S.length; const defs = S.map((s) => guide.splits.find((g) => same(g.field, s.field))); const splitAt = (f) => S.findIndex((s) => same(s.field, f)); const measAt = (n) => P.meas.findIndex((m) => same(m, n));
  const fits = (v, want) => (/\*$/.test(want) ? String(v).toLowerCase().startsWith(want.slice(0, -1).toLowerCase()) : same(v, want));
  // { field: value } → [[split, [values]]], or null when the data does not have it
  const where = (o) => { const out = []; for (const f of Object.keys(o || {})) { const i = splitAt(f); if (i < 0) return null; out.push([i, S[i].vals.map((v, n) => (fits(v, String(o[f])) ? n : -1)).filter((n) => n >= 0)]); } return out; };
  const cards = guide.cards.map((c, key) => ({ ...c, key, rate: !c.value, fix: where(c.only), m: measAt(c.value || c.top), n: c.value ? -1 : measAt(c.of) })).filter((c) => c.fix && c.m >= 0 && (!c.rate || c.n >= 0));

  function sum (k, m, fix, path, split) {
    let out = split === undefined ? 0 : S[split].vals.map(() => 0);
    for (const r of P.rows) {
      if (r[0] !== k || !fix.every(([i, v]) => v.includes(r[1 + i])) || !path.every(([i, v]) => r[1 + i] === v)) continue;
      if (split === undefined) out += r[1 + width + m]; else out[r[1 + split]] += r[1 + width + m];
    }
    return out;
  }
  const per = (k) => (P.daily ? P.periods[k].days : 1);
  const total = (c, path = []) => { const a = sum(0, c.m, c.fix, path) / per(0); const b = sum(1, c.m, c.fix, path) / per(1); return { a, b, d: b - a }; };
  function parts (c, split, path = []) {
    const T = total(c, path); const A = sum(0, c.m, c.fix, path, split); const B = sum(1, c.m, c.fix, path, split); const down = T.d < 0;
    const rows = S[split].vals.map((v, i) => { const a = A[i] / per(0); const b = B[i] / per(1); return { i, a, b, d: b - a, even: T.a ? a / T.a * T.d : 0 }; }).filter((r) => r.a || r.b).sort((p, q) => (down ? p.d - q.d : q.d - p.d));
    return { ...T, rows };
  }
  const allowed = (c, path) => S.map((s, i) => i).filter((i) => {
    if (path.some(([p]) => p === i) || c.fix.some(([p, v]) => p === i && v.length < 2)) return false; if (c.splits && !c.splits.some((f) => same(f, S[i].field))) return false;
    return Object.entries(defs[i].needs || {}).every(([f, want]) => { const n = splitAt(f); const ok = (l) => l.some(([p, v]) => p === n && [].concat(v).every((x) => fits(S[n].vals[x], String(want)))); return n >= 0 && (ok(path) || ok(c.fix)); });
  });
  const order = (c) => (i, j) => { const at = (x) => (c.splits ? c.splits.findIndex((f) => same(f, S[x].field)) : guide.splits.indexOf(defs[x])); return at(i) - at(j); };
  const free = (c, path = []) => allowed(c, path).filter((i) => (c.rate ? rates(c, i) : parts(c, i, path).rows).length > 1).sort(order(c));
  // where one group holds nearly everything, the split explains nothing
  const telling = (c, path = []) => free(c, path).filter((i) => { const p = parts(c, i, path); return Math.max(...p.rows.map((r) => r.a)) < 0.95 * p.a && Math.max(...p.rows.map((r) => r.b)) < 0.95 * p.b; });
  // how much of the change is not explained by the size of the groups: 0 = everybody changed at the same rate
  const uneven = (c, i, path = []) => { const p = parts(c, i, path); return p.d ? p.rows.reduce((s, r) => s + Math.abs(r.d - r.even), 0) / 2 / Math.abs(p.d) : 0; };
  // the splits stand in the order that is easiest to understand: a later one has to say clearly more than the first
  function best (c, path = []) {
    const l = telling(c, path).length ? telling(c, path) : free(c, path); const u = (i) => uneven(c, i, path); const top = [...l].sort((x, y) => u(y) - u(x))[0]; return l.length && (u(top) < 0.1 || u(top) < 1.25 * u(l[0])) ? l[0] : top;
  }
  const rate = (c) => ({ t0: sum(0, c.m, c.fix, []), n0: sum(0, c.n, c.fix, []), t1: sum(1, c.m, c.fix, []), n1: sum(1, c.n, c.fix, []) });
  function rates (c, split) {
    const [t0, n0, t1, n1] = [[0, c.m], [0, c.n], [1, c.m], [1, c.n]].map(([k, m]) => sum(k, m, c.fix, [], split));
    return S[split].vals.map((v, i) => ({ i, t0: t0[i], n0: n0[i], t1: t1[i], n1: n1[i] })).filter((r) => r.n0 || r.n1).sort((p, q) => q.n1 - p.n1);
  }
  // could a difference of this size come from chance alone? (two shares, 95%)
  const chance = ({ t0, n0, t1, n1 }) => { const p = (t0 + t1) / (n0 + n1); const e = Math.sqrt(p * (1 - p) * (1 / n0 + 1 / n1)); return !e || Math.abs(t1 / n1 - t0 / n0) < 1.96 * e; };
  return { cards, defs, splits: S, total, parts, uneven, free, telling, best, rate, rates, chance, raw: (c, k) => sum(k, c.m, c.fix, []) };
};
