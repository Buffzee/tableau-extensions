/* Finds the numbers that matter in a sentence (used by the cards and by the Format dialog).
 *   InsightText.read('**Title** | sentence') → { title, text, parts, keys }
 * parts = [{ t: 'text', key: n | undefined, strong }], keys = [{ text, value, pct }] in reading order.
 * A key number is a percentage, an amount (K, M, B, a currency, a comma), 100 or more, one that opens the
 * sentence, or one in "18 of 24" / "2 of them". Names and durations are not: "Level 3", "4+ days", "2026".
 */
(function () {
  'use strict';
  const NUM = /(?<![\p{L}\p{N}.,_-])([−-]?)((?:[$€£]|(?:SAR|AED|USD|EUR|GBP)\s?)?)(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)(\s?(?:%|(?:bn|mn|pp|[KkMB])(?![\p{L}\p{N}])))?(?![\p{N}])/gu;
  const SCALE = { k: 1e3, m: 1e6, mn: 1e6, b: 1e9, bn: 1e9 };
  const NAMED = /\b(tier|level|step|phase|stage|top|group|grade|type|class|zone|q|week|day|month|year|version|v|no|number|jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec|january|february|march|april|august|september|october|november|december|in|since)\.?\s*$/i;
  const LASTS = /^\s*\+?\s*(?:(?:calendar|business|working|full|last|more)\s+)*(?:second|minute|hour|day|week|month|quarter|year|min|hr|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/i;
  // "grew 12%" is a change, not a share of something
  const CHANGE = /\b(grew|grown|growth|rose|risen|rise|up|down|fell|fallen|drop|dropped|increased?|decreased?|declined?|gained|lost|higher|lower)\b(?:\s+(?:by|of|to|from|about|around|only|another|a|an))*\s*$/i;
  const CHANGED = /^\s*(more|less|higher|lower|growth|increase|decrease|up|down|above|below|vs|versus)\b/i;
  function numbers (text) {
    const out = []; let m; NUM.lastIndex = 0;
    while ((m = NUM.exec(text))) {
      const [all, sign, cur, digits, suffix = ''] = m; const before = text.slice(0, m.index); const after = text.slice(m.index + all.length); const s = suffix.trim().toLowerCase();
      const value = (sign ? -1 : 1) * parseFloat(digits.replace(/,/g, '')) * (SCALE[s] || 1); const pct = s === '%'; const big = pct || !!cur || !!s || digits.includes(',');
      const year = /^(19|20)\d\d$/.test(digits) && !big;
      const named = !big && (NAMED.test(before) || LASTS.test(after) || /^\+/.test(after) || /^[-/:]\d/.test(after) || /\d[-/:]$/.test(before));
      const paired = /^\s+(of|out of|\/)\s/i.test(after) || /\b(of|out of)\s+$/i.test(before);
      const opens = /^[\s"'(*]*$/.test(before);
      out.push({ i: m.index, n: all.length, text: all.trim(), value, pct, change: /^[−-]/.test(all) || /\+\s*$/.test(before) || CHANGE.test(before) || CHANGED.test(after), key: big || (!named && (paired || opens || (Math.abs(value) >= 100 && !year))), named, year });
    }
    if (out.length && !out.some((x) => x.key)) { const x = out.find((y) => !y.named && !y.year); if (x) x.key = true; }
    // "18 of 24" and "18 / 24"
    out.forEach((x, k) => { const y = out[k + 1]; if (y && x.key && y.key && !x.pct && !y.pct && /^\s*(of|out of|\/)\s*(the\s+|all\s+)?$/i.test(text.slice(x.i + x.n, y.i)) && y.value > 0 && x.value >= 0 && x.value <= y.value) x.of = y.value; });
    return out;
  }
  function read (raw) {
    let src = String(raw ?? '').replace(/\s+/g, ' ').trim(); let title = '';
    const cut = src.match(/^(.{1,60}?)\s+\|\s+(.+)$/); if (cut) { title = cut[1].replace(/\*\*/g, ''); src = cut[2]; }
    // **bold** by hand: then only those parts are strong
    const marks = []; let text = '';
    src.split(/(\*\*[^*]+\*\*)/).forEach((p) => { const b = /^\*\*[^*]+\*\*$/.test(p); const t = b ? p.slice(2, -2) : p; if (b) marks.push([text.length, text.length + t.length]); text += t; });
    const byHand = (x) => marks.some(([a, b]) => x.i >= a && x.i < b);
    const keys = numbers(text).filter((x) => x.key || byHand(x)); if (marks.length) keys.sort((x, y) => byHand(y) - byHand(x) || x.i - y.i); // the marked numbers lead
    const spans = marks.length ? marks.map(([a, b]) => ({ a, b, key: keys.findIndex((x) => x.i >= a && x.i < b) })) : keys.map((x, k) => ({ a: x.i, b: x.i + x.n, key: k }));
    const parts = []; let at = 0;
    spans.forEach((s) => { if (s.a > at) parts.push({ t: text.slice(at, s.a) }); parts.push({ t: text.slice(s.a, s.b), strong: true, key: s.key }); at = s.b; });
    if (at < text.length) parts.push({ t: text.slice(at) });
    return { title, text, parts, keys: keys.map((x) => ({ text: x.text, value: x.value, pct: x.pct, of: x.of, change: x.change })) };
  }
  // "SUM(Orders)" → "Orders"; "AGG(Insight 1)" → "Insight 1"
  const cleanName = (n) => String(n || '').replace(/^(SUM|AVG|MIN|MAX|CNT|CNTD|COUNT|COUNTD|MEDIAN|ATTR|AGG)\((.*)\)$/i, '$2').trim();
  // does a rule hold? src: t0, t1, … = a key number of the sentence, or m:Name = a measure
  const OPS = { gt: (a, b) => a > b, ge: (a, b) => a >= b, lt: (a, b) => a < b, le: (a, b) => a <= b };
  function ruleHolds (rule, keys, measure) {
    if (!rule || !rule.src || !OPS[rule.op]) return false;
    const limit = parseFloat(String(rule.v).replace(/[,%\s]/g, '')); if (!Number.isFinite(limit)) return false;
    let v = null;
    if (/^t\d+$/.test(rule.src)) { const k = keys[+rule.src.slice(1)]; v = k ? k.value : null; } else { const m = measure(rule.src.slice(2)); if (m) v = m.pct ? m.value * 100 : m.value; }
    return v !== null && Number.isFinite(v) && OPS[rule.op](v, limit);
  }
  window.InsightText = { read, cleanName, ruleHolds };
})();
