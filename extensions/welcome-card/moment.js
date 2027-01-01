/* Dates as the clock on the wall shows them: no time zone is added or taken away.
 *   WelcomeMoment.read(DataValue)        → { day, mins } (day = days since 1970, mins = minutes of that day or null), or null
 *   WelcomeMoment.now(zone, date)        → the same for now, in a time zone ('' = of this computer)
 *   WelcomeMoment.dayText(day, year)     → 31 Dec 2026
 *   WelcomeMoment.age(at, now)           → Today 07:12, Yesterday 07:12, 2 days ago, 3 Dec 2026
 *   WelcomeMoment.late(at, now, due)     → true when the refresh of the day is missing. due = '08:00': until then the one of yesterday is enough
 */
(function () {
  'use strict';
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']; const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']; const DAY = 86400000;
  const pad = (n) => String(n).padStart(2, '0');
  function make (y, m, d, h, mi) { const t = Date.UTC(y, m - 1, d); const x = new Date(t); if (x.getUTCMonth() !== m - 1 || x.getUTCDate() !== d || h > 23 || mi > 59) return null; return { day: t / DAY, mins: h === undefined ? null : h * 60 + mi }; }
  function parse (text) {
    const s = String(text ?? '').trim(); let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ](\d{1,2}):(\d{2})(?::\d{2}(?:\.\d+)?)?)?/); if (m) return m[4] === undefined ? make(+m[1], +m[2], +m[3]) : make(+m[1], +m[2], +m[3], +m[4], +m[5]);
    // 1/31/2027 7:12:33 AM: the month comes first, unless it cannot be one
    m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:,? (\d{1,2}):(\d{2})(?::\d{2})?\s*([AP]M)?)?$/i); if (!m) return null; const [a, b] = +m[1] > 12 ? [+m[2], +m[1]] : [+m[1], +m[2]];
    if (m[4] === undefined) return make(+m[3], a, b); const h = m[6] ? (+m[4] % 12) + (/p/i.test(m[6]) ? 12 : 0) : +m[4]; return make(+m[3], a, b, h, +m[5]);
  }
  function read (dv) { if (!dv) return null; return parse(dv.value instanceof Date ? '' : dv.value) || parse(dv.formattedValue); }
  function now (zone, date = new Date()) {
    const f = (z) => new Intl.DateTimeFormat('en-GB', { ...(z ? { timeZone: z } : {}), year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(date); let p; try { p = f(zone); } catch (e) { p = f(''); }
    const g = (t) => +p.find((x) => x.type === t).value; return make(g('year'), g('month'), g('day'), g('hour'), g('minute'));
  }
  const clock = (a) => (a.mins === null ? '' : `${pad(Math.floor(a.mins / 60))}:${pad(a.mins % 60)}`);
  function dayText (day, week) { const d = new Date(day * DAY); return `${week ? WEEK[d.getUTCDay()] + ', ' : ''}${d.getUTCDate()} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`; }
  function age (at, n) { const d = n.day - at.day; const t = clock(at); return d <= 0 ? (d < 0 ? dayText(at.day) : `Today${t ? ' ' + t : ''}`) : d === 1 ? `Yesterday${t ? ' ' + t : ''}` : d < 7 ? `${d} days ago` : dayText(at.day); }
  function late (at, n, due) { const m = String(due || '').match(/^(\d{1,2}):(\d{2})$/); const from = m ? +m[1] * 60 + +m[2] : 0; return at.day < n.day - (n.mins < from ? 1 : 0); }
  window.WelcomeMoment = { read, parse, now, clock, dayText, age, late };
})();
