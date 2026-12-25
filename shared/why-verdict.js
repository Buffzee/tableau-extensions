/* Is a number doing something unusual, or is it normal? One rule for the Why? window and for the button on the cards, simple enough to say aloud:
 *   counts   the last 7 days against the 7 days before (whole weeks, so weekends count the same). Up to 5% is normal, and so is what chance alone gives small numbers.
 *            Fewer than 14 days: not enough data yet.
 *   rates    two periods, compared by their cases. Normal when chance alone could give the difference. Fewer than 5 yes or 5 no in a period: not enough data yet.
 *   WhyVerdict.days([numbers, one a day])   → { state: 'few', need } or { state: 'steady' | 'down' | 'up', rel, k, s, start, now, moved, sd }
 *   WhyVerdict.rate(t0, n0, t1, n1)         → { state: 'few' | 'steady' | 'down' | 'up' } */
(function () {
  'use strict';
  const LIMIT = 0.05; const DAYS = 14;
  function days (d) {
    const n = d.length; if (n < DAYS) return { state: 'few', need: DAYS };
    const sum = (a, b) => d.slice(a, b).reduce((s, v) => s + v, 0); const near = (a, b) => Math.abs(a - b) <= Math.max(LIMIT * b, 2 * Math.sqrt(a + b));
    const z = sum(n - 7); const q = sum(n - 14, n - 7); const state = near(z, q) ? 'steady' : z < q ? 'down' : 'up'; let k = 1; // k = how many weeks the level of now has lasted
    if (state === 'steady') { k = 2; while (n >= 7 * (k + 1) && near(sum(n - 7 * (k + 1), n - 7 * k), sum(n - 7 * k) / k)) k++; }
    const left = n - 7 * k; const s = left < 4 ? 0 : Math.min(14, left); const now = sum(n - 7 * k) / (7 * k); const first = s ? sum(0, s) / s : 0; const move = first ? (now - first) / first : 0; const real = Math.abs(move) >= 0.07;
    const last = d.slice(n - 7 * k); const sd = Math.sqrt(last.reduce((t, v) => t + (v - now) ** 2, 0) / (last.length - 1));
    return { state, rel: q ? (z - q) / q : 0, k, s, start: real || (state !== 'steady' && s) ? first : 0, now, moved: real ? move : 0, sd };
  }
  function rate (t0, n0, t1, n1) {
    if (Math.min(t0, n0 - t0, t1, n1 - t1) < 5) return { state: 'few' }; const p = (t0 + t1) / (n0 + n1); const z = (t1 / n1 - t0 / n0) / Math.sqrt(p * (1 - p) * (1 / n0 + 1 / n1)); return { state: Math.abs(z) < 2 ? 'steady' : z < 0 ? 'down' : 'up' };
  }
  window.WhyVerdict = { days, rate, LIMIT, DAYS };
})();
