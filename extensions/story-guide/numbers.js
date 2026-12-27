/* The live numbers of a story. When somebody opens it, one sheet of the dashboard is read once: a row for every day (and
 * kind), with a date, a number and, if wanted, a text that tells the kinds apart.
 *   StoryNumbers.table(dashboard, name, ms)   → { columns, rows } of one sheet, or an Error that says why not
 *   StoryNumbers.sum(columns, rows, live)     live = { value, part } → { total, part, from, to }, or an Error
 *   StoryNumbers.tokens(numbers, lang)        → what {total}, {part}, {in10}, {from} and {to} become
 */
(function () {
  'use strict';
  const MAX_ROWS = 10000; const same = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
  const pad = (n) => String(n).padStart(2, '0');
  function day (dv) {
    if (!dv) return null; const m = String(dv.value ?? '').match(/^(\d{4})-(\d\d)-(\d\d)/); if (m) return m[0];
    const n = dv.nativeValue; return n instanceof Date && !isNaN(n) ? `${n.getUTCFullYear()}-${pad(n.getUTCMonth() + 1)}-${pad(n.getUTCDate())}` : null;
  }
  const num = (dv) => { const v = !dv || dv.value === '' || dv.value === null || dv.value === undefined ? NaN : typeof dv.nativeValue === 'number' ? dv.nativeValue : Number(dv.value); return Number.isFinite(v) ? v : 0; };

  // takes the rows apart; kept free of Tableau
  function sum (columns, rows, live) {
    const type = (c) => String(c.dataType || '').toLowerCase(); const date = columns.find((c) => /^date/.test(type(c))); if (!date) throw new Error('the sheet has no date');
    const numbers = columns.filter((c) => /float|int|real|number/.test(type(c))); const value = live.value ? numbers.find((c) => c.fieldName.toLowerCase().includes(live.value.trim().toLowerCase())) : numbers[0]; if (!value) throw new Error(live.value ? `the sheet has no number called ${live.value}` : 'the sheet has no number');
    const texts = columns.filter((c) => /string/.test(type(c))); const out = { total: 0, part: 0, from: '', to: '' }; let kinds = false;
    rows.forEach((r) => {
      const d = day(r[date.index]); if (!d) return; const v = num(r[value.index]); out.total += v; if (!out.from || d < out.from) out.from = d; if (d > out.to) out.to = d;
      if (live.part && texts.some((c) => r[c.index] && [r[c.index].formattedValue, r[c.index].value].some((t) => same(t ?? '', live.part)))) { out.part += v; kinds = true; }
    });
    if (!out.total) throw new Error('the sheet has no rows'); if (live.part && !kinds) throw new Error(`no row says ${live.part}`);
    return out;
  }
  async function load (dashboard, name) {
    const sheet = dashboard.worksheets.find((w) => same(w.name, name)); if (!sheet) throw new Error(`the sheet ${name} is not on this dashboard`);
    const reader = await sheet.getSummaryDataReaderAsync(undefined, { ignoreSelection: true }); const rows = []; let columns = [];
    try {
      if (reader.totalRowCount > MAX_ROWS) throw new Error('the sheet has too many rows: one for every day is enough');
      for (let i = 0; i < reader.pageCount; i++) { const page = await reader.getPageAsync(i); columns = page.columns; rows.push(...page.data); }
    } finally { await reader.releaseAsync().catch(() => {}); }
    return { columns, rows };
  }
  // a slow server must not keep the story closed
  const late = () => new Error('the sheet took too long');
  const table = (dashboard, name, ms) => (ms <= 0 ? Promise.reject(late()) : Promise.race([load(dashboard, name), new Promise((resolve, reject) => { setTimeout(() => reject(late()), ms); })]));

  const MONTHS = { en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'] };
  function tokens (n, lang) {
    if (!n || !n.total) return {}; const M = MONTHS[lang] || MONTHS.en; const text = (d, year) => { const [y, m, x] = d.split('-').map(Number); return `${x} ${M[m - 1]}${year ? ' ' + y : ''}`; };
    const f = (v) => Math.round(v).toLocaleString('en-US');
    return { total: f(n.total), part: f(n.part || 0), in10: String(Math.round((n.part || 0) / n.total * 10)), from: text(n.from, n.from.slice(0, 4) !== n.to.slice(0, 4)), to: text(n.to, true) };
  }
  window.StoryNumbers = { table, sum, tokens };
})();
