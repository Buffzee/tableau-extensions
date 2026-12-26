/* The numbers of the pictures, read from the sheets of the dashboard at the moment somebody opens the guide.
 * Light by design: only small summary tables, only on a click, and never for longer than LIMIT.
 * A sheet or field that is not found, or that could be read in two ways, gives no number: an empty picture is better than a wrong one.
 *
 *   GuideLive.read(dashboard, guide) → { numbers: { card id: what to add to its picture }, why: { card id: why it has none } }
 *
 * card.live = { sheet, as, ... }. A field is a name, or a list of names to try. "groups" = [[words in its name, color]]; every group on the sheet must be in it.
 *   as: 'kpi'      date, value                 this month, and last month; change: true = up or down, by the rule of KPI Card; of: field = a rate, value ÷ of; words: [text, text] under a rate
 *   as: 'split'    value, parts: [[text, color, field]]      one number and its parts; without the parts when they do not add up
 *   as: 'months'   date, value                 this month and last month, a line each; colors: [this month, last month]
 *   as: 'series'   date, value, groups         every day, a line per group
 *   as: 'bars'     value, groups               a bar per group; as: 'donut' the same as a ring
 *   as: 'texts'    items: [[field, text, warm]]             sentences written by calculations: the first percentage of each
 *   as: 'signs'    id, ends, alone: [[field, from]], signs: [[field, from]], need, names: [2 texts, rest], colors      people who pass a rule, counted once
 */
(function () {
  'use strict';
  const LIMIT = 8000; const MAX = 5000; const DAY = 864e5; const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const key = (s) => String(s ?? '').trim().toLowerCase().replace(/[\s_]+/g, ' '); const bare = (s) => String(s || '').trim().replace(/^[A-Za-z]+\((.*)\)$/, '$1'); // SUM(Orders) and Orders are the same field
  const empty = (c) => !c || c.value === null || c.value === undefined || /^(%null%|null|)$/i.test(String(c.value));
  const num = (c) => { if (empty(c)) return 0; const n = typeof c.nativeValue === 'number' ? c.nativeValue : Number(c.value); if (!Number.isFinite(n)) throw new Error('not a number'); return n; };
  // the time on the clock as it is written, in UTC, so that no time zone moves a day
  const time = (c) => { const m = !empty(c) && String(c.value).match(/^(\d{4})-(\d\d)-(\d\d)(?:[ T](\d\d):(\d\d))?/); if (!m && !empty(c) && c.nativeValue instanceof Date && !isNaN(c.nativeValue)) return c.nativeValue.getTime(); if (!m) throw new Error('not a date'); return Date.UTC(+m[1], m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)); };
  const say = (n, d = 0) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }); const sum = (l) => l.reduce((a, b) => a + b, 0);
  const isNumber = (c) => /^(int|float|real)/.test(c.dataType);

  // ---- a table of a sheet
  const at = (t, names) => { for (const n of [].concat(names || [])) { const c = t.columns.find((x) => key(x.fieldName) === key(n)) || t.columns.find((x) => key(bare(x.fieldName)) === key(n)); if (c) return c.index; } return -1; };
  const need = (t, names) => { const i = at(t, names); if (i < 0) throw new Error('no field ' + [].concat(names)[0]); return i; };
  function valueAt (t, names) { const i = at(t, names); if (i >= 0) return i; const l = t.columns.filter(isNumber); if (l.length !== 1) throw new Error('which number?'); return l[0].index; } // the only number on the sheet needs no name
  const groupOf = (v, groups) => { const l = groups.map(([words], k) => (key(v).includes(key(words)) ? k : -1)).filter((k) => k >= 0); return l.length === 1 ? l[0] : -1; }; // a name that fits two groups fits none
  // the column whose every value is one of the groups; two such columns must say the same
  function groupAt (t, groups) {
    const l = t.columns.filter((c) => c.dataType === 'string' && t.rows.length && t.rows.every((r) => !empty(r[c.index]) && groupOf(r[c.index].value, groups) >= 0)); const same = l.every((c) => t.rows.every((r) => groupOf(r[c.index].value, groups) === groupOf(r[l[0].index].value, groups)));
    if (!l.length || !same) throw new Error('which groups?'); return l[0].index;
  }
  // → [{ name, color, value, k }] in the order of the groups, each group once
  function byGroup (t, s) {
    const g = groupAt(t, s.groups); const v = valueAt(t, s.value); const out = new Map();
    t.rows.forEach((r) => { const k = groupOf(r[g].value, s.groups); const o = out.get(k) || { name: String(r[g].formattedValue ?? r[g].value), color: s.groups[k][1], value: 0, k }; o.value += num(r[v]); out.set(k, o); });
    return [...out.values()].sort((a, b) => a.k - b.k);
  }
  function byDay (t, date, v, keep) { const d = need(t, date); const out = new Map(); t.rows.forEach((r) => { if (keep && !keep(r)) return; const k = Math.floor(time(r[d]) / DAY) * DAY; out.set(k, (out.get(k) || 0) + num(r[v])); }); if (!out.size) throw new Error('no days'); return out; }
  // the month of the last day, and the month before it
  function months (days) {
    const last = Math.max(...days.keys()); const l = new Date(last); const from = Date.UTC(l.getUTCFullYear(), l.getUTCMonth(), 1); const before = Date.UTC(l.getUTCFullYear(), l.getUTCMonth() - 1, 1); const pick = (a, b) => [...days].filter(([t]) => t >= a && t < b).sort((x, y) => x[0] - y[0]);
    return { last, from, before, now: pick(from, last + 1), was: pick(before, from), mon: MON[l.getUTCMonth()] };
  }
  const monthName = (t) => `${MON[new Date(t).getUTCMonth()]}-${String(new Date(t).getUTCFullYear()).slice(2)}`;
  function scale (top) { const raw = (top || 1) / 4; const p = 10 ** Math.floor(Math.log10(raw)); const step = Math.max(1, [1, 2, 2.5, 5, 10].map((m) => m * p).find((x) => x >= raw)); return { step, max: Math.ceil((top || 1) / step) * step }; }

  // ---- a picture for each kind
  const AS = {
    kpi (T, s) {
      const t = T(s.sheet); const days = byDay(t, s.date, need(t, s.value)); const m = months(days); const base = s.of ? byDay(t, s.date, need(t, s.of)) : null; const D = new Date(m.last).getUTCDate(); const total = (o, a, b) => sum([...o].filter(([x]) => x >= a && x <= b).map((x) => x[1]));
      const get = (a, b) => (base ? (total(base, a, b) ? total(days, a, b) / total(base, a, b) * 100 : null) : total(days, a, b)); const now = get(m.from, m.last); const end = m.from - DAY; const was = m.was.length ? get(m.before, end) : null; if (now === null) throw new Error('nothing to divide by');
      const out = { sub: `MTD · 1–${D} ${m.mon}`, value: base ? say(now, 1) + '%' : say(now) }; if (was !== null) out.last = ['Last month', base ? say(was, 1) + '%' : say(was)];
      if (base) { const w = s.words || []; out.foot = [`${say(total(days, m.from, m.last))} ${w[0] || ''}`, `of ${say(total(base, m.from, m.last))} ${w[1] || ''}`]; } else if (m.now.length > 1) out.series = m.now.map((x) => x[1]);
      // the change, as KPI Card does it: the same days of last month; when the data starts in the middle of that month, its average day
      const first = Math.min(...days.keys()); const part = first > m.before; const from = part ? first : m.before; const to = part ? end : Math.min(m.before + (D - 1) * DAY, end); const n = (to - from) / DAY + 1; const old = m.was.length ? get(from, to) : null;
      if (s.change && old && !(part && n < 7)) { const c = base ? now - old : part ? ((now / D) / (old / n) - 1) * 100 : (now / old - 1) * 100; if (Math.abs(c) >= 0.05) out[c < 0 ? 'down' : 'up'] = say(Math.abs(c), 1) + (base ? ' pp' : part ? '% daily avg' : '%'); } return out;
    },
    split (T, s) {
      const t = T(s.sheet); if (!t.rows.length) throw new Error('no rows'); const all = (names) => { const i = need(t, names); return sum(t.rows.map((r) => num(r[i]))); }; const total = all(s.value); const out = { value: say(total) };
      try { const parts = s.parts.map(([text, color, f]) => [text, all(f), color]); if (sum(parts.map((p) => p[1])) === total) out.parts = parts; } catch (e) { /* only the number */ } return out;
    },
    months (T, s) {
      const t = T(s.sheet); const m = months(byDay(t, s.date, valueAt(t, s.value))); const [a, b] = s.colors; const line = (l, from, end) => { const o = new Map(l); const out = []; for (let d = l[0][0]; d <= end; d += DAY) out.push(o.get(d) || 0); return { from: (l[0][0] - from) / DAY, values: out }; };
      const lines = [{ color: a, fill: true, ...line(m.now, m.from, m.last), last: say(m.now[m.now.length - 1][1]) }]; if (m.was.length) lines.unshift({ color: b, ...line(m.was, m.before, m.from - DAY) });
      return { legend: [[monthName(m.from), a], ...(m.was.length ? [[monthName(m.before), b]] : [])], ...scale(Math.max(...lines.flatMap((l) => l.values))), points: 31, ticks: [[0, '1'], [7, '8'], [14, '15'], [21, '22'], [30, '31']], lines };
    },
    series (T, s) {
      const t = T(s.sheet); const g = groupAt(t, s.groups); const v = valueAt(t, s.value); const d = need(t, s.date); const all = t.rows.map((r) => Math.floor(time(r[d]) / DAY) * DAY); const from = Math.min(...all); const n = (Math.max(...all) - from) / DAY + 1; if (n < 2) throw new Error('one day');
      const lines = s.groups.map(([start, color], k) => { const rows = t.rows.filter((r) => groupOf(r[g].value, s.groups) === k); if (!rows.length) return null; const o = byDay({ columns: t.columns, rows }, s.date, v); return { name: String(rows[0][g].formattedValue ?? rows[0][g].value), color, fill: true, values: Array.from({ length: n }, (_, i) => o.get(from + i * DAY) || 0) }; }).filter(Boolean);
      const dayName = (i) => { const x = new Date(from + i * DAY); return `${x.getUTCDate()} ${MON[x.getUTCMonth()]}`; };
      return { legend: lines.map((l) => [`${l.name} ${say(sum(l.values))}`, l.color]), ...scale(Math.max(...lines.flatMap((l) => l.values))), points: n, ticks: [...new Set([0, Math.round((n - 1) / 3), Math.round((n - 1) * 2 / 3), n - 1])].map((i) => [i === n - 1 ? i - n * 0.03 : i, dayName(i)]), lines };
    },
    bars (T, s) { const g = byGroup(T(s.sheet), s); const all = sum(g.map((x) => x.value)); const top = Math.max(...g.map((x) => x.value)); if (!all) throw new Error('nothing'); return { rows: g.map((x) => [x.name, x.value / top, x.color, `${say(x.value)} | ${say(x.value / all * 100, 1)}%`]) }; },
    donut (T, s) { const g = byGroup(T(s.sheet), s); if (!sum(g.map((x) => x.value))) throw new Error('nothing'); return { parts: g.map((x) => [x.name, x.value, x.color]) }; },
    texts (T, s) {
      const t = T(s.sheet); if (t.rows.length !== 1) throw new Error('one row expected');
      return { items: s.items.map(([f, text, warm]) => { const i = at(t, f); const c = i < 0 ? null : t.rows[0][i]; const m = empty(c) ? null : String(c.value).match(/\d[\d.,]*\s?%/); return [m ? m[0] : '', text, warm]; }) };
    },
    signs (T, s) {
      const t = T(s.sheet); const id = need(t, s.id); const ends = need(t, s.ends); const n = new Date(); const now = Date.UTC(n.getFullYear(), n.getMonth(), n.getDate(), n.getHours(), n.getMinutes()); const passes = (l) => { const c = l.map(([f, from]) => [need(t, f), from]); return (r) => c.filter(([i, from]) => !empty(r[i]) && num(r[i]) >= from).length; };
      const alone = passes(s.alone); const signs = passes(s.signs); const rows = t.rows.filter((r) => empty(r[ends]) || time(r[ends]) > now); const people = (f) => new Set(rows.filter(f).map((r) => String(r[id].value))); const a = people((r) => alone(r) > 0); const both = people((r) => alone(r) > 0 || signs(r) >= s.need); const all = people(() => true);
      return { value: say(both.size), parts: [a.size, both.size - a.size, all.size - both.size].map((x, i) => [s.names[i], x, s.colors[i]]) };
    }
  };

  // the sheet by its name, or the only one that starts with it: "Cards" finds "Cards final"
  function sheetOf (dashboard, name) { const all = dashboard.worksheets; const near = all.filter((x) => key(x.name).startsWith(key(name) + ' ')); const w = all.find((x) => key(x.name) === key(name)) || (near.length === 1 ? near[0] : null); if (!w) throw new Error(`not on this dashboard, which has: ${all.map((x) => x.name).join(', ')}`); return w; }
  async function table (dashboard, name) {
    const w = sheetOf(dashboard, name); const r = await w.getSummaryDataReaderAsync(undefined, { ignoreSelection: true }); const rows = []; let columns = [];
    try { if (r.totalRowCount > MAX) throw new Error(`${r.totalRowCount} rows are too many`); for (let i = 0; i < r.pageCount; i++) { const p = await r.getPageAsync(i); columns = p.columns; rows.push(...p.data); } } finally { await r.releaseAsync().catch(() => {}); } return { columns, rows };
  }
  // One sheet after the other, never two at a time: Tableau keeps a single summary table for the whole extension, so a page always belongs to the sheet that was asked for last.
  let queue = Promise.resolve(); const print = (t) => JSON.stringify([t.columns.map((c) => c.fieldName), t.rows.map((r) => r.map((c) => c && c.value))]);
  async function read (dashboard, guide) {
    const cards = (guide.cards || []).filter((c) => c.live && AS[c.live.as]); const names = [...new Set(cards.map((c) => c.live.sheet))]; const got = {}; const numbers = {}; const why = {}; if (!names.length) return { numbers, why };
    let over = false; queue = queue.then(async () => { for (const n of names) { if (over) return; try { got[n] = await table(dashboard, n); } catch (e) { got[n] = String((e && e.message) || e); } } });
    await Promise.race([queue, new Promise((r) => { setTimeout(r, LIMIT); })]); over = true; const have = { ...got };
    // two sheets with exactly the same table: one of them is not what it says, and nobody can tell which
    const seen = new Map(); names.filter((n) => have[n] && have[n].rows && have[n].rows.length).forEach((n) => { const k = print(have[n]); seen.set(k, [...(seen.get(k) || []), n]); }); seen.forEach((l) => { if (l.length > 1) l.forEach((n) => { have[n] = `same data as another sheet (${l.filter((x) => x !== n).join(', ')})`; }); });
    const T = (n) => { const t = have[n]; if (!t) throw new Error('not read in time'); if (typeof t === 'string') throw new Error(t); if (!t.rows.length) throw new Error('empty'); return t; };
    cards.forEach((c) => {
      const t = have[c.live.sheet]; const fields = t && t.columns ? ` · fields: ${t.columns.map((x) => x.fieldName).join(', ') || 'none'} · rows: ${t.rows.length}` : '';
      try { const p = AS[c.live.as](T, c.live); if (p.items && !p.items.some((x) => x[0])) throw new Error('no percentage in the texts'); numbers[c.id] = p; } catch (e) { why[c.id] = `${c.live.sheet}: ${(e && e.message) || e}${fields}`; }
    });
    return { numbers, why };
  }
  window.GuideLive = { read, AS };
})();
