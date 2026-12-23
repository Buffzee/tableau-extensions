/* Colors for the usual words of a status, and colors that can be read as text.
 *   StatusColors.of('Rejected by carrier')  → a red; dark blue when no word is known
 *   StatusColors.readable('#f0a43a')        → the same color, as dark as text on white needs
 */
/* global MemberColors */
(function () {
  'use strict';
  const C = { green: '#1c9150', amber: '#f0a43a', red: '#e5484d', gray: '#757a85', navy: '#1f2a44' };
  function of (name) {
    const n = String(name).toLowerCase();
    if (/^(\d+\W*)?(not|no|never)\b|expired|unknown|closed|inactive/.test(n)) return C.gray;
    if (/reject|refus|fail|cancel|declin|lost|late|overdue|error/.test(n)) return C.red;
    if (/pending|waiting|review|progress|hold|open/.test(n)) return C.amber;
    if (/approv|accept|deliver|complet|done|paid|active|success/.test(n)) return C.green;
    return C.navy;
  }
  function readable (hex) {
    let c = hex;
    for (let t = 0; t < 1; t += 0.06) {
      const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(c.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
      if (1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05) >= 4.5) return c; c = MemberColors.mix(hex, '#000000', t + 0.06);
    }
    return c;
  }
  window.StatusColors = { ...C, of, readable };
})();
