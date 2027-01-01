/* The data sheet → { cases, asof, missing, hasPast }. One row per request that waits for an answer, and, when the guide
 * names the field of the day a request ran out of time, one row per request of the second list (that field is filled).
 * Errors are "what|name", and the window says in words what to do about each. */
/* global TakeCare */
(function () {
  'use strict';
  const MAX = 2000; const { same } = TakeCare;
  const bare = (s) => String(s || '').trim().replace(/^[A-Za-z]+\((.*)\)$/, '$1').trim(); // SUM(Usual Spend) and Usual Spend are the same field
  const empty = (dv) => !dv || dv.value === null || dv.value === undefined || dv.value === '' || /^(%null%|null)$/i.test(String(dv.value));
  // a decimal can arrive as text: nativeValue empty, the number in value
  const num = (dv) => { if (empty(dv)) return null; const n = typeof dv.nativeValue === 'number' ? dv.nativeValue : Number(dv.value); return Number.isFinite(n) ? n : null; };
  const word = (dv) => (empty(dv) ? '' : String(dv.value));
  const yes = (dv) => !empty(dv) && /^(true|1|yes)$/i.test(String(dv.value));
  // the time on the clock, as it is written in the data
  function time (dv) { if (empty(dv)) return null; const m = String(dv.value).match(/^(\d{4})-(\d\d)-(\d\d)(?:[ T](\d\d):(\d\d))?/); if (m) return new Date(+m[1], m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)).getTime(); const d = dv.nativeValue; return d instanceof Date && !isNaN(d) ? d.getTime() : null; }

  // a fact is only shown and exported, so it is read as what the column is: a day, a number or a text
  const factOf = (c) => (dv) => { if (/^date/.test(c.dataType)) return { day: time(dv) }; if (/^(int|float|real)/.test(c.dataType)) return { n: num(dv) }; return { s: word(dv).trim() }; };

  function pack (columns, rows, guide) {
    const old = guide.past || {};
    if (!rows.length) return { cases: [], asof: null, missing: [], hasPast: !!old.field };
    const find = (n) => (n ? columns.find((c) => same(c.fieldName, n)) || columns.find((c) => same(bare(c.fieldName), n)) : undefined); const at = (n) => { const c = find(n); return (r) => (c ? r[c.index] : undefined); };
    [guide.id, guide.ends].forEach((n) => { if (!find(n)) throw new Error(`column|${n}`); }); if (!guide.signs.some((s) => find(s.field))) throw new Error(`column|${guide.signs[0].field}`);
    const extra = [(guide.ask || {}).field, (guide.more || {}).field, (guide.flag || {}).field, guide.asof]; const [ask, more, flag, asof] = extra.map(at); const facts = (guide.facts || []).map((f) => { const c = find(f.field); return c ? { c, read: factOf(c) } : null; }); const id = at(guide.id); const end = at(guide.ends); const signs = guide.signs.map((s) => at(s.field));
    const names = [old.field, (old.tried || {}).field, (old.late || {}).field]; const [past, tried, late] = names.map(at); const number = (guide.request || {}).field; const req = at(number);
    return { missing: [...guide.signs.map((s) => s.field), ...extra, ...(guide.facts || []).map((f) => f.field), ...names, number].filter((n) => n && !find(n)), asof: time(asof(rows[0])), hasPast: !!(old.field && find(old.field)),
      cases: rows.map((r) => ({ id: word(id(r)), req: word(req(r)).trim(), ask: num(ask(r)), end: time(end(r)), past: time(past(r)), tried: yes(tried(r)), late: yes(late(r)), v: signs.map((f) => num(f(r))), more: num(more(r)), facts: facts.map((f) => f && f.read(r[f.c.index])), flag: yes(flag(r)) })) };
  }
  const sheetOf = (dashboard, name) => { const s = dashboard.worksheets.find((w) => same(w.name, name)); if (!s) throw new Error(`sheet|${name}`); return s; };
  async function read (dashboard, cfg, guide) {
    const reader = await sheetOf(dashboard, cfg.dataSheet).getSummaryDataReaderAsync(undefined, { ignoreSelection: true }); const rows = []; let columns = [];
    try {
      if (reader.totalRowCount > MAX) throw new Error(`many|${cfg.dataSheet}`);
      for (let i = 0; i < reader.pageCount; i++) { const page = await reader.getPageAsync(i); columns = page.columns; rows.push(...page.data); }
    } finally { await reader.releaseAsync().catch(() => {}); }
    return pack(columns, rows, guide);
  }
  window.TakeCareReader = { read, pack, sheetOf };
})();
