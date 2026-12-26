/* Is a number still moving, or steady now? One rule for the Why? window and for the button on the cards, simple enough to say aloud.
 *   counts   1. The last 7 days against the 7 days before (whole weeks, so weekends count the same). More than 5% = falling or rising.
 *            2. A slow slide hides inside 5% a week. So the weeks without a sudden jump (more than 10%), up to 8 of them, are also compared from the first
 *               to the last: 8% or more = slowly falling or slowly rising. After a jump the count starts again,
 *               and at least 40% of the change has to be in the later half of those weeks: a drop that is over, such as the end of a busy launch, is not a slide.
 *            Differences that chance alone gives small numbers do not count. Fewer than 14 days: too early to say.
 *   rates    two periods, compared by their cases. Steady when chance alone could give the difference. Fewer than 5 yes or 5 no in a period: too early to say.
 *   WhyVerdict.days([numbers, one a day])   → { state: 'few', need } or
 *        { state: 'steady' | 'down' | 'up' | 'slowdown' | 'slowup', rel, k, weeks, drift, i0, s, start, now, moved, sd, again }
 *        rel = the first comparison; k = weeks at the level of now; weeks, drift = the second one; i0, s, start = where the level it is compared with begins, its days and its height
 *        again = the week before already moved the same way by more than 5% (or there are fewer than 21 days to tell): "still" falling, not falling "now"
 *   WhyVerdict.rate(t0, n0, t1, n1)         → { state: 'few' | 'steady' | 'down' | 'up' } */
(function () {
  'use strict';
  const LIMIT = 0.05; const DAYS = 14; const JUMP = 0.1; const SLOW = 0.08; const MOVING = 0.015; const LATER = 0.4; const WEEKS = 8;
  function days (d) {
    const n = d.length; if (n < DAYS) return { state: 'few', need: DAYS };
    const sum = (a, b) => d.slice(a, b).reduce((s, v) => s + v, 0); const luck = (a, b) => 2 * Math.sqrt(a + b); const near = (a, b) => Math.abs(a - b) <= Math.max(LIMIT * b, luck(a, b)); const ch = (a, b) => (b ? (a - b) / b : 0);
    const week = (i) => sum(n - 7 * (i + 1), n - 7 * i); const full = Math.floor(n / 7); const z = week(0); const q = week(1); let state = near(z, q) ? 'steady' : z < q ? 'down' : 'up'; const rel = ch(z, q);
    let weeks = 1; while (weeks < Math.min(full, WEEKS) && Math.abs(week(weeks - 1) - week(weeks)) <= Math.max(JUMP * week(weeks), luck(week(weeks - 1), week(weeks)))) weeks++;
    const first = week(weeks - 1); const drift = ch(z, first); const two = weeks > 3 ? ch(z + q, week(2) + week(3)) : ch(z, q);
    if (state === 'steady' && weeks > 2 && Math.abs(drift) >= SLOW && Math.abs(z - first) > luck(z, first) && Math.abs(two) > MOVING && two * drift > 0 && ch(z, week(Math.floor(weeks / 2))) / drift >= LATER) state = drift < 0 ? 'slowdown' : 'slowup';
    if (/^slow/.test(state)) return { state, rel, k: 1, weeks, drift, i0: n - 7 * weeks, s: 7, start: first / 7, now: z / 7, moved: drift, sd: 0 };
    let k = 1; if (state === 'steady') { k = 2; while (n >= 7 * (k + 1) && near(week(k), sum(n - 7 * k) / k)) k++; }
    const left = n - 7 * k; const s = left < 4 ? 0 : Math.min(14, left); const now = sum(n - 7 * k) / (7 * k); const begin = s ? sum(0, s) / s : 0; const move = ch(now, begin); const real = Math.abs(move) >= 0.07;
    const last = d.slice(n - 7 * k); const sd = Math.sqrt(last.reduce((t, v) => t + (v - now) ** 2, 0) / (last.length - 1));
    return { state, rel, k, weeks, drift, i0: 0, s, again: n < 21 || Math.abs(ch(q, week(2))) > LIMIT && ch(q, week(2)) * rel > 0, start: real || (state !== 'steady' && s) ? begin : 0, now, moved: real ? move : 0, sd };
  }
  function rate (t0, n0, t1, n1) {
    if (Math.min(t0, n0 - t0, t1, n1 - t1) < 5) return { state: 'few' }; const p = (t0 + t1) / (n0 + n1); const z = (t1 / n1 - t0 / n0) / Math.sqrt(p * (1 - p) * (1 / n0 + 1 / n1)); return { state: Math.abs(z) < 2 ? 'steady' : z < 0 ? 'down' : 'up' };
  }
  window.WhyVerdict = { days, rate, LIMIT, DAYS, BACK: 7 * WEEKS };
})();
