/* From a request to the numbers of the window.
 *   WhyReader.request(text)                        "card|from|to|from before|to before|mode|number on the card|stamp|days" → object, or null (days = first day:number,number…)
 *   WhyReader.dates(dashboard, sheet)              → { min, max }: the first and last day on a sheet that has a date
 *   WhyReader.month({ min, max })                  → this month until the last day, against last month (the rules of the KPI Card)
 *   WhyReader.read(dashboard, cfg, guide, text)    → what the window gets: small groups, before and now
 * The data sheet is empty until a request arrives, so it costs the dashboard nothing. Its rows carry the request they answer.
 */
/* global tableau, WhySettings */
(function () {
  'use strict';
  const DAY = 864e5; const MAX_ROWS = 20000; const MIN_DAYS = 7; const BACK = 56; const WAITS = [150, 250, 400, 700, 1000, 1500, 2500, 4000, 6000]; const SETTLED = 4; // empty answers after Tableau said that the sheet is ready
  const { same } = WhySettings; const nap = (ms) => new Promise((r) => { setTimeout(r, ms); }); const iso = (t) => new Date(t).toISOString().slice(0, 10); const utc = (s) => Date.parse(s + 'T00:00:00Z');
  // SUM(Orders), AGG(Orders) and Orders are the same field
  const bare = (s) => String(s || '').trim().replace(/^[A-Z]+\((.*)\)$/, '$1').trim();
  const isDate = (s) => /^\d{4}-\d\d-\d\d$/.test(s || '') && !isNaN(utc(s));
  const daysOf = (a, b) => Math.round((utc(b) - utc(a)) / DAY) + 1;

  function series (t) { const [from, list] = String(t || '').split(':'); if (!isDate(from) || !list) return null; const vals = list.split(',').map(Number); return vals.length <= 100 && vals.every(Number.isFinite) ? { from, vals } : null; }
  function request (text) {
    const [card, from, to, from0, to0, mode, shown, stamp, line] = String(text || '').split('|'); if (![from, to, from0, to0].every(isDate)) return null;
    return { text, card, now: [from, to], before: [from0, to0], daily: mode === 'd', shown: shown === '' || shown === undefined || isNaN(shown) ? null : +shown, at: stamp ? parseInt(stamp, 36) : 0, series: series(line) };
  }
  const text = (o, stamp) => [String(o.card || '').replace(/[|\s]+/g, ' ').trim(), ...o.now, ...o.before, o.daily ? 'd' : 't', o.shown ?? '', stamp].join('|');

  // decimals can arrive as text (nativeValue empty, the number in value)
  const num = (dv) => { const v = !dv || dv.value === '' || dv.value === null || dv.value === undefined ? NaN : typeof dv.nativeValue === 'number' ? dv.nativeValue : Number(dv.value); return Number.isFinite(v) ? v : 0; };
  const word = (dv) => { if (!dv) return ''; const t = dv.nativeValue === null || dv.value === '%null%' ? '' : String(dv.value ?? dv.formattedValue ?? ''); return t === 'Null' ? '' : t; };
  function day (dv) { const m = String((dv && dv.value) ?? '').match(/^(\d{4}-\d\d-\d\d)/); if (m) return m[1]; const n = dv && dv.nativeValue; return n instanceof Date && !isNaN(n) ? iso(n) : null; }

  async function rowsOf (dashboard, name) {
    const sheet = dashboard.worksheets.find((w) => same(w.name, name)); if (!sheet) throw new Error(`sheet|${name}`);
    const reader = await sheet.getSummaryDataReaderAsync(undefined, { ignoreSelection: true }); const rows = []; let columns = [];
    try {
      if (reader.totalRowCount > MAX_ROWS) throw new Error(`many|${name}`);
      for (let i = 0; i < reader.pageCount; i++) { const page = await reader.getPageAsync(i); columns = page.columns; rows.push(...page.data); }
    } finally { await reader.releaseAsync().catch(() => {}); }
    return { columns, rows };
  }
  async function dates (dashboard, name) {
    const { columns, rows } = await rowsOf(dashboard, name); const c = columns.find((x) => /^date/.test(String(x.dataType || '').toLowerCase())); if (!c) throw new Error(`nodate|${name}`);
    const d = rows.map((r) => day(r[c.index])).filter(Boolean).sort(); if (!d.length) throw new Error(`nodate|${name}`); return { min: d[0], max: d[d.length - 1] };
  }
  function month ({ min, max }) {
    const [y, m, d] = max.split('-').map(Number); const first = iso(Date.UTC(y, m - 1, 1)); const first0 = iso(Date.UTC(y, m - 2, 1)); const last0 = iso(Date.UTC(y, m - 1, 0));
    if (min <= first0) return { now: [first, max], before: [first0, iso(Date.UTC(y, m - 2, Math.min(d, +last0.slice(8))))], daily: false };
    if (min > last0 || daysOf(min, last0) < MIN_DAYS) return null; // last month is not in the data, or too little of it
    return { now: [first, max], before: [min, last0], daily: true };
  }

  // takes the rows apart; kept free of Tableau
  function pack (columns, rows, guide, req) {
    const find = (n) => columns.find((c) => same(c.fieldName, n)) || columns.find((c) => same(bare(c.fieldName), n)); const period = find('Why Period'); if (!period) throw new Error('column|Why Period');
    const names = [...new Set(guide.cards.flatMap((c) => (c.value ? [c.value] : [c.top, c.of])))]; const meas = names.filter(find); const splits = guide.splits.filter((s) => find(s.field)); const missing = [...names.filter((n) => !find(n)), ...guide.splits.filter((s) => !find(s.field)).map((s) => s.field)];
    if (!meas.length) throw new Error(`column|${names[0]}`);
    const sc = splits.map((s) => find(s.field).index); const mc = meas.map((n) => find(n).index); const vals = splits.map(() => []); const at = splits.map(() => new Map()); const sum = new Map();
    rows.forEach((r) => {
      const p = word(r[period.index]).toLowerCase(); if (p !== 'now' && p !== 'before') return;
      const g = sc.map((c, i) => { const v = word(r[c]); if (!at[i].has(v)) { at[i].set(v, vals[i].length); vals[i].push(v); } return at[i].get(v); }); const key = [p === 'now' ? 1 : 0, ...g].join();
      const m = sum.get(key) || mc.map(() => 0); mc.forEach((c, i) => { m[i] += num(r[c]); }); sum.set(key, m);
    });
    return { card: req.card, shown: req.shown, series: req.series, daily: req.daily, periods: [req.before, req.now].map(([a, b]) => ({ from: a, to: b, days: daysOf(a, b) })), splits: splits.map((s, i) => ({ field: s.field, vals: vals[i] })), meas, missing, rows: [...sum].map(([k, m]) => [...k.split(',').map(Number), ...m]) };
  }
  async function read (dashboard, cfg, guide, t) {
    const req = request(t); if (!req) throw new Error('request|'); let last = null; let old = false; let changed = false; let empty = 0; let off = null;
    try { const w = dashboard.worksheets.find((x) => same(x.name, cfg.dataSheet)); off = w && w.addEventListener(tableau.TableauEventType.SummaryDataChanged, () => { changed = true; }); } catch (e) { /* older Tableau: the waits below are enough */ }
    try {
      for (const ms of [0, ...WAITS]) {
        await nap(ms); let got; try { got = await rowsOf(dashboard, cfg.dataSheet); } catch (e) { if (/^(sheet|many)\|/.test(e.message)) throw e; last = e; continue; } // still busy with the change
        const key = got.columns.find((c) => same(bare(c.fieldName), 'Why Key')); if (got.rows.length && !key) throw new Error('column|Why Key');
        if (!got.rows.length) { if (changed && ++empty >= SETTLED) break; continue; } if (word(got.rows[0][key.index]) !== t) { old = true; continue; }
        return pack(got.columns, got.rows, guide, req);
      }
    } finally { if (off) off(); }
    throw last || new Error(old ? 'late|' : 'empty|');
  }
  // the same numbers day by day, from the sheet with the days: whatever it has of the fields and numbers of the guide. The window checks them against the answer.
  async function days (dashboard, name, guide, load) {
    try {
      const { columns, rows } = await rowsOf(dashboard, name); const find = (n) => columns.find((c) => same(bare(c.fieldName), n)); const c = columns.find((x) => /^date/.test(String(x.dataType || '').toLowerCase())); if (!c) return null;
      const meas = load.meas.filter(find); const splits = guide.splits.map((s) => s.field).filter(find); if (!meas.length) return null; const to = load.periods[1].to; const from = [load.periods[0].from, iso(utc(to) - (BACK - 1) * DAY)].sort()[0]; const sum = new Map();
      rows.forEach((r) => { const d = day(r[c.index]); if (!d || d < from || d > to) return; const k = JSON.stringify([d, ...splits.map((f) => word(r[find(f).index]))]); const m = sum.get(k) || meas.map(() => 0); meas.forEach((n, i) => { m[i] += num(r[find(n).index]); }); sum.set(k, m); });
      return { splits, meas, rows: [...sum].map(([k, m]) => [...JSON.parse(k), ...m]).sort((a, b) => (a[0] < b[0] ? -1 : 1)) };
    } catch (e) { return null; } // the answer does not need it
  }
  window.WhyReader = { request, text, dates, month, read, pack, days };
})();
