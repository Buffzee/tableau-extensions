/* Limit Watch: from the rows of the sheet to days and cases. No drawing here.
 * A row whose Limit Passed is empty (or says Day, None, No breach) stands for a checked day. A row with Maximum or Cap is one case.
 * A row whose Limit Passed is empty but that names a customer is a step: one transaction of a day with a case, for the list that opens under it.
 * A row with To be checked is above a limit only by the count of the check and may be no case: never counted, a list of its own. Its limit comes from Limit passed.
 * A row with Allowed (or Last FR) is a customer whose day was above an older limit while a higher one allowed it: not a case, a list of its own.
 * A row that says Not checked is a part of the day that the check left out, with its name in the column Reason: it never counts as checked.
 * When such a row also names a customer, it is one customer of that part: who it is, for a list in the guide. It adds nothing to the part.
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
  const kindOf = (s) => (/\bto be checked\b/i.test(s) ? 'check' : /\bmax/i.test(s) ? 'max' : /\bcap\b/i.test(s) ? 'cap' : /\ballowed\b|\blast fr\b/i.test(s) ? 'fr' : '');

  const OUT = /^not checked\b/i;
  // a customer with more than one limit: Limit Passed on Details says which one,  Maximum: Transfers  where it was passed and  Transfers  on the other steps
  // words in brackets are a note about the limit, shown under its amount:  Maximum (Level 3, since 2027-01-10 06:05)
  const noteOf = (s) => (s.match(/\(([^)]*)\)/) || [])[1] || ''; const limitOf = (q) => { const s = q.replace(/\s*\([^)]*\)/, ''); return /:/.test(s) ? s.split(':').slice(1).join(':').trim() : kindOf(s) ? '' : s.trim(); };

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
  // what the company itself had counted, and why a case is a case.  counter: its total after this transaction,  part: its amount for this transaction,  why: a few words,  story: one sentence
  const WHY = { counter: /\b(bank|own|company|provider)\b.*\b(counter|total)\b/i, part: /\b(bank|own|company|provider)\b.*\bamount\b/i, story: /\breason text\b|\bexplanation\b|\bstory\b/i, why: /^(reason|why)$/i, block: /\bblock(ed)?\b|\brestrictions?\b/i };
  const CHANGED = /\bchanged\b/i; const AFTER = /checked after|days? after/i; const LEFT = /\bnot (checked|found|covered)\b/i; // on the rows of the days: how many days later a day was checked, and who was left out
  const GROUP = /\bgroup\b|\bsegment\b/i; // a column that splits the customers, for a switch between the groups
  // how long the customer and the account exist, in days on the day of the case, and since when
  const AGE = /\bage\b/i; const SINCE = /\b(opened|opening|open date|since|joined|joining)\b/i; const PERSON = /customer|client|user|member|person|joined|joining/i;
  // a short name for a long one, from the lines of a setting: *_ATM_* = ATM gives the name (the first line that fits), + *VISA* = Visa adds a word to it.  No line fits = nothing, never a guess
  const fits = (p, t) => new RegExp('^' + p.split('*').map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$', 'i').test(t);
  function shortName (rules, t) {
    const l = String(rules || '').split('\n').map((s) => s.match(/^\s*(\+?)\s*(.+?)\s*=\s*(.+?)\s*$/)).filter(Boolean); const hit = t && l.find((q) => !q[1] && fits(q[2], t)); return hit ? [hit[3], ...l.filter((q) => q[1] && fits(q[2], t)).map((q) => q[3])].join(' · ') : '';
  }
  function agesOf (cols) {
    const plain = (c) => c.name.replace(/_/g, ' '); const kind = (c) => (PERSON.test(plain(c)) ? 'customer' : 'account'); const dates = cols.filter((c) => SINCE.test(plain(c)) && c.type !== 'amount');
    return cols.filter((c) => AGE.test(plain(c).replace(/ for$/, ' age')) && c.type === 'amount').map((c) => ({ col: c, kind: kind(c), since: dates.find((d) => kind(d) === kind(c)) || null }));
  }

  // Last 30 days, Last 3 months, This month, Last month, This year; anything else (All days, empty) = every day. Counted back from yesterday, the last day that can be complete
  function period (value) {
    const s = String(value ?? '').toLowerCase(); const now = today(); const n = d(now); const y = n.getUTCFullYear(); const mo = n.getUTCMonth(); const m = s.match(/(\d+)\s*(day|week|month|year)/);
    if (m) { const k = +m[1]; return { from: m[2] === 'month' ? Date.UTC(y, mo - k, n.getUTCDate()) : m[2] === 'year' ? Date.UTC(y - k, mo, n.getUTCDate()) : now - k * (m[2] === 'week' ? 7 : 1) * DAY, to: null }; }
    if (/this month/.test(s)) return { from: Date.UTC(y, mo, 1), to: null }; if (/last month/.test(s)) return { from: Date.UTC(y, mo - 1, 1), to: Date.UTC(y, mo, 0) }; if (/this year/.test(s)) return { from: Date.UTC(y, 0, 1), to: null }; if (/yesterday/.test(s)) return { from: now - DAY, to: null }; return { from: null, to: null };
  }

  function build ({ rows, columns, more }, enc, cfg, range = { from: null, to: null }, group = '') {
    const names = columns.map((c) => c.fieldName); const f = (enc.day || [])[0]; if (!f) return { empty: true };
    const at = (q) => (q ? resolve(q.name, names) : null); const df = at(f); const kf = at((enc.kind || [])[0]); const typeOf = (n) => (columns.find((c) => c.fieldName === n) || {}).dataType;
    const measures = (enc.checked || []).map((q) => ({ name: cleanName(q.name), f: at(q) })).filter((x) => x.f); const isAfter = (x) => AFTER.test(x.name.replace(/_/g, ' ')); const after = measures.find(isAfter); const checked = measures.filter((x) => !isAfter(x));
    const cols = (enc.details || []).map((q) => { const c = at(q); const n = cleanName(q.name); return c && { name: n, f: c, type: guess(n.replace(/_/g, ' '), typeOf(c)) }; }).filter(Boolean);
    const plain = (c) => c.name.replace(/_/g, ' ').trim(); const left = cols.filter((c) => c.type === 'amount' && LEFT.test(plain(c))); left.forEach((c) => cols.splice(cols.indexOf(c), 1)); const gi = cols.findIndex((c) => c.type !== 'amount' && GROUP.test(plain(c))); const groupCol = gi < 0 ? null : cols.splice(gi, 1)[0]; const groups = groupCol ? [...new Set(rows.map((r) => text(r[groupCol.f])).filter(Boolean))].sort() : []; const only = groupCol && group && !/^all\b/i.test(group) ? group.toLowerCase() : ''; const why = {}; Object.keys(WHY).forEach((r) => { why[r] = cols.find((c) => WHY[r].test(plain(c)) && (r === 'counter' || r === 'part' ? c.type === 'amount' : c.type !== 'amount') && !Object.values(why).includes(c)) || null; });
    const role = {}; Object.keys(ROLES).forEach((r) => { const own = cfg[r + 'Col'] && cols.find((c) => VizSheet.same(c.name, cfg[r + 'Col'])); role[r] = own || cols.find((c) => !Object.values(why).includes(c) && ROLES[r].test(c.name.replace(/_/g, ' ')) && (r === 'who' ? !/amount|above/i.test(c.name) && !AGE.test(c.name.replace(/_/g, ' ')) && !SINCE.test(c.name.replace(/_/g, ' ')) : c.type === 'amount')) || null; });
    Object.keys(STEP).forEach((r) => { role[r] = cols.find((c) => STEP[r].test(plain(c))) || null; });
    why.changed = role.cap ? cols.find((c) => c.type !== 'amount' && CHANGED.test(plain(c))) || null : null; // since when the lower limit stands: said under that limit
    // columns that follow from the others, so the sheet does not have to bring them: both ages from the dates, and how far above the limit
    const made = []; cols.filter((c) => SINCE.test(plain(c)) && c.type !== 'amount').forEach((c) => { const kind = PERSON.test(plain(c)) ? 'customer' : 'account'; if (!cols.some((x) => AGE.test(plain(x)) && x.type === 'amount' && (PERSON.test(plain(x)) ? 'customer' : 'account') === kind)) made.push({ name: kind === 'customer' ? 'Customer age' : 'Account age', type: 'amount', of: (o, t) => { const d = parseIso(o[c.name].t); return d === null ? null : Math.round((t - d) / DAY); } }); });
    if (role.total && (role.max || role.cap) && !cols.some((c) => c.type === 'above')) made.push({ name: 'Above by', type: 'above', of: (o, t, k) => { const lim = role[k === 'cap' ? 'cap' : 'max']; const a = o[role.total.name].v; const b = lim && o[lim.name].v; return !k || a === null || b === null || !lim ? null : Math.round((a - b) * 100) / 100; } });
    const longCol = cols.find((c) => c.type === 'text' && /type|kind/i.test(plain(c))); const shortCol = cfg.types && longCol && !cols.some((c) => /^type$/i.test(c.name)) ? { name: 'Type', type: 'short', before: longCol.name, of: (o) => shortName(cfg.types, o[longCol.name].t) || null } : null; if (shortCol) made.push(shortCol);
    const cellsOf = (r, t, k) => { const o = {}; cols.forEach((q) => { const dv = r[q.f]; o[q.name] = { v: number(dv), t: text(dv), raw: dv }; }); made.forEach((q) => { const v = q.of(o, t, k); o[q.name] = { v, t: v === null ? '' : String(v), raw: null }; }); return o; };
    // one customer of a part that was not checked: the amount, how many, the kind that weighs most, the account and what is known
    const first = (type, re) => cols.find((c) => c.type === type && re.test(plain(c))); const its = { v: cols.find((c) => c.type === 'amount' && /^amount/i.test(plain(c))), kind: first('text', /type|kind/i), iban: cols.find((c) => /\biban\b/i.test(plain(c))), note: why.story }; const count = checked.find((c) => !/customer|client|people|user|account|amount|value|\bsum\b/i.test(c.name.replace(/_/g, ' ')));
    const oneOf = (r, group, id) => ({ group, id, n: count ? number(r[count.f]) : null, v: its.v ? number(r[its.v.f]) : null, kind: its.kind ? text(r[its.kind.f]) : '', iban: its.iban ? text(r[its.iban.f]) : '', note: its.note ? text(r[its.note.f]) : '' });
    const days = new Map(); const cases = []; const allowed = []; const review = []; const steps = new Map(); const split = new Map(); let bad = 0; const whole = (t) => { if (!split.has(t)) split.set(t, { t, checked: checked.map(() => 0), by: {}, out: {}, who: [] }); return split.get(t); }; const nums = (r, l) => checked.forEach((c, j) => { l[j] += number(r[c.f]) || 0; });
    // a reason in the settings can say that a case is still to be checked, as long as the data has no such rows of its own: then the data decides alone, and a case can't leave the count because of a text; which limit it is about comes from the row itself or from Limit passed
    const own = kf && rows.some((r) => kindOf(text(r[kf])) === 'check'); const doubt = own ? [] : String(cfg.checkWhy || '').split('\n').map((s) => s.trim().toLowerCase()).filter(Boolean); const under = (said1, passed) => (said1 === 'cap' || (said1 === 'check' && kindOf(passed) === 'cap') ? 'cap' : 'max');
    rows.forEach((r, i) => {
      const t = dayOf(r[df]); if (t === null) { bad++; return; } const said = kf ? text(r[kf]) : ''; if (OUT.test(said)) { const n = (why.why && text(r[why.why.f])) || said; const o = whole(t).out; const who = role.who && text(r[role.who.f]); if (who) { whole(t).who.push(oneOf(r, n, who)); return; } nums(r, o[n] = o[n] || checked.map(() => 0)); return; }
      const grp = groupCol ? text(r[groupCol.f]) : ''; if (!kindOf(said) && !(role.who && text(r[role.who.f]))) { const o = whole(t); nums(r, o.checked); if (grp) nums(r, o.by[grp] = o.by[grp] || checked.map(() => 0)); } if (only && grp.toLowerCase() !== only) return; const why1 = why.why ? text(r[why.why.f]).toLowerCase() : ''; const said1 = kindOf(said); const k = (said1 === 'max' || said1 === 'cap') && doubt.includes(why1) ? 'check' : said1; const who = role.who ? text(r[role.who.f]) : '';
      const passed = role.hit ? text(r[role.hit.f]) : ''; const limit = limitOf(passed); if (!k && who) { const key = `${t}|${who}|${limit}`; if (!steps.has(key)) steps.set(key, []); const cells = cellsOf(r, t, ''); steps.get(key).push({ t, who, i, cells, k: role.hit ? kindOf(cells[role.hit.name].t) : '', no: role.no ? cells[role.no.name].v : null }); return; }
      if (!k) { const x = days.get(t) || { t, checked: checked.map(() => 0), rows: [], max: 0, cap: 0, after: null, left: left.map(() => null) }; checked.forEach((c, j) => { x.checked[j] += number(r[c.f]) || 0; }); if (after) { const v = number(r[after.f]); if (v !== null) x.after = x.after === null ? v : Math.min(x.after, v); } left.forEach((c, j) => { const v = number(r[c.f]); if (v !== null) x.left[j] = (x.left[j] || 0) + v; }); x.rows.push(i); days.set(t, x); return; }
      (k === 'check' ? review : k === 'fr' ? allowed : cases).push({ t, k: k === 'check' ? under(said1, passed) : k, open: k === 'check', i, who, limit, about: noteOf(passed), group: grp, cells: cellsOf(r, t, k === 'check' ? under(said1, passed) : k) });
    });
    // a case proves that its day was read, even when the row of the day is missing
    cases.forEach((c) => { const x = days.get(c.t) || { t: c.t, checked: checked.map(() => null), rows: [], max: 0, cap: 0, after: null, left: [] }; x[c.k + 'N'] = (x[c.k + 'N'] || 0) + 1; days.set(c.t, x); });
    const timeCol = cols.find((c) => c.type === 'time'); const clock = (c) => (timeCol ? timeText(c.cells[timeCol.name]) : '');
    [...cases, ...review, ...allowed].forEach((c) => { c.clock = clock(c); }); steps.forEach((l) => { l.forEach((c) => { c.clock = clock(c); }); l.sort((a, b) => (a.no !== null && b.no !== null ? a.no - b.no : a.clock < b.clock ? -1 : a.clock > b.clock ? 1 : role.total ? (a.cells[role.total.name].v || 0) - (b.cells[role.total.name].v || 0) : 0)); });
    // without a column for the running total or the limit passed, both follow from the amounts and the cases
    const sumCol = cols.find((c) => c.type === 'amount' && /^amount/i.test(c.name)); steps.forEach((l, key) => {
      let sum = 0; const own = [...cases, ...review].filter((c) => `${c.t}|${c.who}|${c.limit}` === key);
      l.forEach((c) => { sum += (sumCol && c.cells[sumCol.name].v) || 0; c.run = role.run ? c.cells[role.run.name].v : role.total && c.cells[role.total.name].v !== null ? c.cells[role.total.name].v : sumCol ? Math.round(sum * 100) / 100 : null; const x = own.find((o) => o.clock === c.clock && role.total && o.cells[role.total.name].v === c.run && (!role.hit || o.k === c.k)); if (x) c.open = x.open; if (x && !role.hit) c.k = x.k; });
    }); [cases, review, allowed].forEach((l) => l.sort((a, b) => b.t - a.t || (a.clock < b.clock ? 1 : a.clock > b.clock ? -1 : 0))); made.forEach((q) => { const at = q.before ? cols.findIndex((x) => x.name === q.before) : cols.length; cols.splice(at, 0, { name: q.name, type: q.type, before: q.before, made: true }); });
    // one customer above one limit on one day is one case, however many transactions came while above: the moment is the one of the first, the total and the counter are the ones of the last
    const hits = cases; const joinOf = (hits) => { const joined = new Map(); hits.slice().reverse().forEach((c) => { const key = cfg.oneRow !== false && c.who ? `${c.t}|${c.who}|${c.limit}|${c.k}` : `#${c.i}`; joined.set(key, [...(joined.get(key) || []), c]); });
    const rowsOf = [...joined.values()].map((l) => { l.sort((a, b) => (a.clock < b.clock ? -1 : a.clock > b.clock ? 1 : total(a) - total(b))); const a = l[0]; const z = l[l.length - 1]; return { ...z, i: a.i, clock: a.clock, till: z.clock, hits: l, cells: Object.fromEntries(Object.keys(z.cells).map((n) => [n, (ofFirst.has(n) ? a : z).cells[n]])) }; });
    return rowsOf.sort((a, b) => b.t - a.t || (a.clock < b.clock ? 1 : a.clock > b.clock ? -1 : 0)); };
    const ofFirst = new Set(cols.filter((c) => c === timeCol || (sumCol && c.name === sumCol.name) || c === why.part || c === role.no || (c.type !== 'amount' && c.type !== 'above' && !Object.values(why).includes(c) && !Object.values(role).includes(c))).map((c) => c.name));
    const total = (c) => (role.total && c.cells[role.total.name].v) || 0; const rowsOf = joinOf(cases); const open = joinOf(review); rowsOf.forEach((c) => { days.get(c.t)[c.k]++; });
    const every = [...days.values()].sort((a, b) => a.t - b.t); const missing = []; if (every.length) for (let t = every[0].t; t < every[every.length - 1].t; t += DAY) if (!days.has(t)) missing.push(t);
    // the period: a missing day at its edge still counts as missing
    const inside = (t) => (range.from === null || t >= range.from) && (range.to === null || t <= range.to); const list = every.filter((x) => inside(x.t)); const gaps = missing.filter(inside); const all = [...list.map((x) => x.t), ...gaps];
    return { days: list, byDay: new Map(list.map((x) => [x.t, x])), missing: list.length ? gaps : [], first: list.length ? Math.min(...all) : null, last: list.length ? Math.max(...all) : null, cases: rowsOf.filter((c) => inside(c.t)), hits: hits.filter((c) => inside(c.t)), joins: cfg.oneRow !== false && !!role.who, allowed: allowed.filter((c) => inside(c.t)), review: open.filter((c) => inside(c.t)), split: ((l) => (l.some((x) => Object.keys(x.out).length) ? l : []))([...split.values()].filter((x) => inside(x.t)).sort((a, b) => a.t - b.t)), why, groups, only, left: left.map((c) => c.name), hasAfter: !!after, checked, cols, role, ages: agesOf(cols), steps, timeCol, bad, more, cut: range.to !== null, lastEver: every.length ? every[every.length - 1].t : null };
  }
  const people = (l) => new Set(l.map((c) => c.who).filter(Boolean)).size;
  // 2026-12-24 21:14:08 → 21:14:08
  function timeText (cell) { const r = cell && cell.raw; const v = r && (r.value instanceof Date ? r.value.toISOString() : r.value); const m = String(v ?? '').match(/(?:^|[T ])(\d{1,2}:\d{2}(?::\d{2})?)/) || String(cell ? cell.t : '').match(/(\d{1,2}:\d{2}(?::\d{2})?(?: ?[AP]M)?)/i); return m ? m[1] : cell ? cell.t : ''; }

  // what the viewer chose lives in a text parameter, so the floors, the calendar and the list agree:  Maximum   Cap   No breach   Cap | 2027-01-16
  const WORD = { max: 'Maximum', cap: 'Cap', ok: 'No breach', fr: 'Allowed', check: 'To be checked' };
  function read (value) { const [a, b] = String(value ?? '').split('|'); return { floor: kindOf(a) || (/no|ok|none|clean/i.test(a) ? 'ok' : 'max'), day: parseIso((b || '').trim()) }; }
  const write = (s) => WORD[s.floor] + (s.day === null || s.day === undefined ? '' : ` | ${iso(s.day)}`);
  window.LimitModel = { build, parseIso, period, people, timeText, today, read, write, short, long, weekday, span, iso, DAY, MON };
})();
