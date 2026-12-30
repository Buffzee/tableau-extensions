/* Limit Watch: from the rows of the sheet to days and cases. No drawing here.
 * A row whose Limit Passed is empty (or says Day, None, No breach) stands for a checked day. A row with Maximum or Cap is one case.
 * A row whose Limit Passed is empty but that names a customer is a step: one transaction of a day with a case, for the list that opens under it.
 */
/* global VizSheet */
(function () {
  'use strict';
  const { cleanName, resolve, number, text } = VizSheet; const DAY = 86400000;
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']; const WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const d = (t) => new Date(t); const short = (t) => `${d(t).getUTCDate()} ${MON[d(t).getUTCMonth()]}`; const long = (t) => `${short(t)} ${d(t).getUTCFullYear()}`; const weekday = (t) => WD[d(t).getUTCDay()]; const iso = (t) => d(t).toISOString().slice(0, 10);
  const span = (a, b) => (a === b ? long(a) : d(a).getUTCFullYear() !== d(b).getUTCFullYear() ? `${long(a)} to ${long(b)}` : d(a).getUTCMonth() === d(b).getUTCMonth() ? `${d(a).getUTCDate()} to ${long(b)}` : `${short(a)} to ${long(b)}`);
  const parseIso = (s) => { const m = String(s ?? '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : null; };
  function dayOf (dv) {
    if (!dv) return null; for (const v of [dv.nativeValue, dv.value]) { if (v instanceof Date && !isNaN(v)) return Date.UTC(v.getUTCFullYear(), v.getUTCMonth(), v.getUTCDate()); const t = parseIso(v); if (t !== null) return t; }
    return parseIso(dv.formattedValue);
  }
  const today = () => { const n = new Date(); return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()); };
  // Maximum, Above maximum, max → max;  Cap, Above the cap → cap;  anything else is a day without a case
  const kindOf = (s) => (/\bmax/i.test(s) ? 'max' : /\bcap\b/i.test(s) ? 'cap' : '');

  // what a column of the list is, from its name and its type. A choice in the settings wins
  function guess (name, type) {
    const n = name.toLowerCase(); const num = /float|int|real|number/i.test(type || '');
    if (/date-?time/i.test(type || '')) return 'time'; if (/^date$/i.test(type || '')) return 'date';
    if (!num) return /\btime\b/.test(n) && !/at that time|then/.test(n) ? 'time' : /\b(id|ref|reference|code|number|no)\b/.test(n) ? 'code' : 'text';
    return /exceed|above|over\b|too much/.test(n) ? 'above' : 'amount';
  }
  const ROLES = { who: /customer|external|client|account|user|member|shop/i, run: /running|so far|cumulative/i, total: /^(?!.*(running|so far|cumulative)).*total/i, cap: /\bcap\b/i, max: /\bmax/i };
  // columns that only the steps need: the running total, the place in the day and the limit that a step passed
  const STEP = { no: /^((transaction|payment|order|step) )?no\.?$/i, hit: /^(limit|step) passed$/i };
  // how long the customer and the account exist, in days on the day of the case, and since when
  const AGE = /\bage\b/i; const SINCE = /\b(opened|opening|open date|since|joined|joining)\b/i; const PERSON = /customer|client|user|member|person|joined|joining/i;
  function agesOf (cols) {
    const plain = (c) => c.name.replace(/_/g, ' '); const kind = (c) => (PERSON.test(plain(c)) ? 'customer' : 'account'); const dates = cols.filter((c) => SINCE.test(plain(c)) && c.type !== 'amount');
    return cols.filter((c) => AGE.test(plain(c)) && c.type === 'amount').map((c) => ({ col: c, kind: kind(c), since: dates.find((d) => kind(d) === kind(c)) || null }));
  }

  // Last 30 days, Last 3 months, This month, Last month, This year; anything else (All days, empty) = every day. Counted back from yesterday, the last day that can be complete
  function period (value) {
    const s = String(value ?? '').toLowerCase(); const now = today(); const n = d(now); const y = n.getUTCFullYear(); const mo = n.getUTCMonth(); const m = s.match(/(\d+)\s*(day|week|month|year)/);
    if (m) { const k = +m[1]; return { from: m[2] === 'month' ? Date.UTC(y, mo - k, n.getUTCDate()) : m[2] === 'year' ? Date.UTC(y - k, mo, n.getUTCDate()) : now - k * (m[2] === 'week' ? 7 : 1) * DAY, to: null }; }
    if (/this month/.test(s)) return { from: Date.UTC(y, mo, 1), to: null }; if (/last month/.test(s)) return { from: Date.UTC(y, mo - 1, 1), to: Date.UTC(y, mo, 0) }; if (/this year/.test(s)) return { from: Date.UTC(y, 0, 1), to: null }; if (/yesterday/.test(s)) return { from: now - DAY, to: null }; return { from: null, to: null };
  }

  function build ({ rows, columns, more }, enc, cfg, range = { from: null, to: null }) {
    const names = columns.map((c) => c.fieldName); const f = (enc.day || [])[0]; if (!f) return { empty: true };
    const at = (q) => (q ? resolve(q.name, names) : null); const df = at(f); const kf = at((enc.kind || [])[0]); const typeOf = (n) => (columns.find((c) => c.fieldName === n) || {}).dataType;
    const checked = (enc.checked || []).map((q) => ({ name: cleanName(q.name), f: at(q) })).filter((x) => x.f);
    const cols = (enc.details || []).map((q) => { const c = at(q); const n = cleanName(q.name); return c && { name: n, f: c, type: guess(n.replace(/_/g, ' '), typeOf(c)) }; }).filter(Boolean);
    const role = {}; Object.keys(ROLES).forEach((r) => { const own = cfg[r + 'Col'] && cols.find((c) => VizSheet.same(c.name, cfg[r + 'Col'])); role[r] = own || cols.find((c) => ROLES[r].test(c.name.replace(/_/g, ' ')) && (r === 'who' ? !/amount|above/i.test(c.name) && !AGE.test(c.name.replace(/_/g, ' ')) && !SINCE.test(c.name.replace(/_/g, ' ')) : c.type === 'amount')) || null; });
    Object.keys(STEP).forEach((r) => { role[r] = cols.find((c) => STEP[r].test(c.name.replace(/_/g, ' ').trim())) || null; }); const cellsOf = (r) => { const o = {}; cols.forEach((q) => { const dv = r[q.f]; o[q.name] = { v: number(dv), t: text(dv), raw: dv }; }); return o; };
    const days = new Map(); const cases = []; const steps = new Map(); let bad = 0;
    rows.forEach((r, i) => {
      const t = dayOf(r[df]); if (t === null) { bad++; return; } const k = kf ? kindOf(text(r[kf])) : ''; const who = role.who ? text(r[role.who.f]) : '';
      if (!k && who) { const key = `${t}|${who}`; if (!steps.has(key)) steps.set(key, []); const cells = cellsOf(r); steps.get(key).push({ t, who, i, cells, k: role.hit ? kindOf(cells[role.hit.name].t) : '', no: role.no ? cells[role.no.name].v : null }); return; }
      if (!k) { const x = days.get(t) || { t, checked: checked.map(() => 0), rows: [], max: 0, cap: 0 }; checked.forEach((c, j) => { x.checked[j] += number(r[c.f]) || 0; }); x.rows.push(i); days.set(t, x); return; }
      cases.push({ t, k, i, who, cells: cellsOf(r) });
    });
    // a case proves that its day was read, even when the row of the day is missing
    cases.forEach((c) => { const x = days.get(c.t) || { t: c.t, checked: checked.map(() => null), rows: [], max: 0, cap: 0 }; x[c.k]++; days.set(c.t, x); });
    const timeCol = cols.find((c) => c.type === 'time'); const clock = (c) => (timeCol ? timeText(c.cells[timeCol.name]) : '');
    cases.forEach((c) => { c.clock = clock(c); }); steps.forEach((l) => { l.forEach((c) => { c.clock = clock(c); }); l.sort((a, b) => (a.no !== null && b.no !== null ? a.no - b.no : a.clock < b.clock ? -1 : a.clock > b.clock ? 1 : 0)); });
    // without a column for the running total or the limit passed, both follow from the amounts and the cases
    const sumCol = cols.find((c) => c.type === 'amount' && /^amount/i.test(c.name)); steps.forEach((l, key) => {
      let sum = 0; const own = cases.filter((c) => `${c.t}|${c.who}` === key);
      l.forEach((c) => { sum += (sumCol && c.cells[sumCol.name].v) || 0; c.run = role.run ? c.cells[role.run.name].v : sumCol ? Math.round(sum * 100) / 100 : null; if (role.hit) return; const x = own.find((o) => o.clock === c.clock && role.total && o.cells[role.total.name].v === c.run); if (x) c.k = x.k; });
    }); cases.sort((a, b) => b.t - a.t || (a.clock < b.clock ? 1 : a.clock > b.clock ? -1 : 0));
    const every = [...days.values()].sort((a, b) => a.t - b.t); const missing = []; if (every.length) for (let t = every[0].t; t < every[every.length - 1].t; t += DAY) if (!days.has(t)) missing.push(t);
    // the period: a missing day at its edge still counts as missing
    const inside = (t) => (range.from === null || t >= range.from) && (range.to === null || t <= range.to); const list = every.filter((x) => inside(x.t)); const gaps = missing.filter(inside); const all = [...list.map((x) => x.t), ...gaps];
    return { days: list, byDay: new Map(list.map((x) => [x.t, x])), missing: list.length ? gaps : [], first: list.length ? Math.min(...all) : null, last: list.length ? Math.max(...all) : null, cases: cases.filter((c) => inside(c.t)), checked, cols, role, ages: agesOf(cols), steps, timeCol, bad, more, cut: range.to !== null, lastEver: every.length ? every[every.length - 1].t : null };
  }
  const people = (l) => new Set(l.map((c) => c.who).filter(Boolean)).size;
  // 2026-12-24 21:14:08 → 21:14:08
  function timeText (cell) { const r = cell && cell.raw; const v = r && (r.value instanceof Date ? r.value.toISOString() : r.value); const m = String(v ?? '').match(/(?:^|[T ])(\d{1,2}:\d{2}(?::\d{2})?)/) || String(cell ? cell.t : '').match(/(\d{1,2}:\d{2}(?::\d{2})?(?: ?[AP]M)?)/i); return m ? m[1] : cell ? cell.t : ''; }

  // what the viewer chose lives in a text parameter, so the floors, the calendar and the list agree:  Maximum   Cap   No breach   Cap | 2027-01-16
  const WORD = { max: 'Maximum', cap: 'Cap', ok: 'No breach' };
  function read (value) { const [a, b] = String(value ?? '').split('|'); return { floor: kindOf(a) || (/no|ok|none|clean/i.test(a) ? 'ok' : 'max'), day: parseIso((b || '').trim()) }; }
  const write = (s) => WORD[s.floor] + (s.day === null || s.day === undefined ? '' : ` | ${iso(s.day)}`);
  window.LimitModel = { build, parseIso, period, people, timeText, today, read, write, short, long, weekday, span, iso, DAY, MON };
})();
