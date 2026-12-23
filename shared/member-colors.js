/* Colors tied to a member's name (used by the chart and by its Format dialog).
 *   MemberColors.assign(names, chosen, seen)  → Map name → color
 * chosen = { name: '#rrggbb' } from the settings. A member without a chosen color takes the first palette
 * color nobody uses, in name order, so the colors never depend on the sort or on the values.
 * seen (optional Map) keeps the automatic colors given earlier, for members that come and go with a filter.
 */
(function () {
  'use strict';
  const PALETTE = ['#2a78d6', '#eb6834', '#1baf7a', '#6250d6', '#eda100', '#e87ba4', '#008300', '#e34948'];
  const NULL_COLOR = '#c9c8c2';
  const NULL_NAMES = ['', 'null', '%null%', 'not available', 'n/a', 'na', 'unknown', '(blank)', 'none'];
  const isNull = (n) => NULL_NAMES.includes(String(n).trim().toLowerCase());
  const natural = (a, b) => String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
  // '#abc', 'abc' or '#aabbcc' → '#aabbcc'; anything else → null
  function hex (v) {
    const m = String(v || '').trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i); if (!m) return null;
    const h = m[1].toLowerCase(); return '#' + (h.length === 3 ? h.replace(/./g, '$&$&') : h);
  }
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const x = rgb(a); const y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  // white or dark text on a color
  const ink = (h) => { const [r, g, b] = rgb(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62 ? '#0b0b0b' : '#ffffff'; };
  // the n-th automatic color: the palette, then lighter and darker rounds of it
  function nth (n) {
    const c = PALETTE[n % PALETTE.length]; const round = Math.floor(n / PALETTE.length);
    return round === 0 ? c : mix(c, round % 2 ? '#ffffff' : '#000000', Math.min(0.7, 0.3 + 0.1 * Math.floor((round - 1) / 2)));
  }
  function assign (names, chosen, seen) {
    const out = new Map(); const own = (n) => (chosen && Object.prototype.hasOwnProperty.call(chosen, n) ? hex(chosen[n]) : null);
    const used = new Set(Object.keys(chosen || {}).map(own).filter(Boolean));
    if (seen) seen.forEach((c) => used.add(c));
    let i = 0; const next = () => { let c = nth(i++); while (used.has(c) && i < 200) c = nth(i++); used.add(c); return c; };
    [...new Set(names)].sort(natural).forEach((n) => {
      let c = own(n) || (isNull(n) ? NULL_COLOR : (seen && seen.get(n)));
      if (!c) { c = next(); if (seen) seen.set(n, c); }
      out.set(n, c);
    });
    return out;
  }
  // ready-made sets for the dialog: n colors in list order
  const RAMPS = {
    standard: null,
    ordered: ['#b9d3f3', '#2a78d6', '#123a6e'], // light → dark, for steps such as Small, Medium, Large
    traffic: ['#22a35a', '#f0a43a', '#e5484d'], // good → bad
    soft: ['#8fb8e8', '#f4b59a', '#8dd7bd', '#b1a8ea', '#f6d080', '#f3bdd2', '#80c180', '#f1a4a4']
  };
  function ramp (kind, n) {
    const r = RAMPS[kind];
    if (!r) return Array.from({ length: n }, (_, i) => nth(i));
    if (kind === 'soft') return Array.from({ length: n }, (_, i) => r[i % r.length]);
    return Array.from({ length: n }, (_, i) => { const p = n === 1 ? 0.5 : i / (n - 1); const s = p * (r.length - 1); const j = Math.min(r.length - 2, Math.floor(s)); return mix(r[j], r[j + 1], s - j); });
  }
  window.MemberColors = { assign, hex, mix, ink, isNull, natural, ramp, NULL_COLOR };
})();
