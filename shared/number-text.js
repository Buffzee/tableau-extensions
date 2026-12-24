/* Numbers without a tail of decimals. Tableau writes a number that has no format of its own with every decimal the
 * database sends: 1.50000. Such a text gets one decimal (two for amounts). A text with up to two decimals was formatted
 * by someone, or is short already, and stays as it is.
 *
 *   const n = NumberText.places(texts)      how many decimals fit these numbers; null = leave them as they are
 *   const n = NumberText.places(texts, 1)   the same, with one decimal at least for small numbers: 2.00000 → 2.0
 *   NumberText.tidy('1.50000 h', n)         '1.5 h'
 */
(function () {
  'use strict';
  if (window.NumberText) return;
  const PARTS = /^(\D*)(\d[\d,]*)\.(\d+)(\D*)$/;
  const read = (t) => { const m = String(t ?? '').trim().match(PARTS); return m && { before: m[1], n: parseFloat(m[2].replace(/,/g, '') + '.' + m[3]), long: m[3].length, after: m[4] }; };
  function places (texts, least = 0) {
    const all = texts.map(read).filter(Boolean); if (!all.some((x) => x.long > 2)) return null;
    const top = all.reduce((a, x) => Math.max(a, x.n), 0); const whole = all.every((x) => Math.abs(x.n - Math.round(x.n)) < 1e-9);
    if (whole) return top < 100 ? least : 0;
    return top >= 1000 ? 2 : top < 0.1 ? 3 : 1;
  }
  function tidy (t, n) {
    const x = n === null || n === undefined ? null : read(t); if (!x) return t;
    return x.before + x.n.toLocaleString('en-US', { minimumFractionDigits: n, maximumFractionDigits: n }) + x.after;
  }
  window.NumberText = { places, tidy };
})();
