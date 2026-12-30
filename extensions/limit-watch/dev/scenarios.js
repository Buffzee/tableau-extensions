/* Made-up data of a wallet app with spending limits, for previewing Limit Watch without Tableau.
 * Open dev/preview.html?scenario=<name>&cfg={...} */
/* global MockTableau */
(function () {
  const DAY = 86400000; const now = new Date(); const TODAY = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const COLS = ['Day', 'Limit Passed', 'SUM(Customers checked)', 'SUM(Payments checked)', 'SUM(Amount checked)', 'Time', 'Customer ID', 'Payment Reference', 'Payment Type', 'SUM(Amount)', 'SUM(Total of the day)', 'SUM(Cap at that time)', 'SUM(Maximum at that time)', 'SUM(Above by)', 'Passed by', 'SUM(Customer age)', 'Customer since', 'SUM(Account age)', 'Account opened', 'SUM(Payment no.)', 'SUM(Running total)', 'Step passed'];
  const TYPES = ['date', 'string', 'int', 'int', 'float', 'string', 'string', 'string', 'string', 'float', 'float', 'float', 'float', 'float', 'string', 'int', 'string', 'int', 'string', 'int', 'float', 'string'];
  const S = (M, s) => (s === null ? M.dv('%null%', null, 'Null') : M.dv(s, s, s)); const N = (M, v) => (v === null ? M.dv('%null%', null, 'Null') : M.dv(v, v, v.toLocaleString('en-US'))); const D = (M, t) => M.dv(M.iso(new Date(t)), new Date(t), M.fmtDay(new Date(t)));
  // the same numbers at every opening
  const rnd = (seed) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
  // days back, limit, time, customer, reference, type, amount, total, cap, maximum
  const CASES = [
    [1, 'Maximum', '21:14:08', 1, 127, 'Transfer', 1600, 5600, 4500, 5000], [1, 'Maximum', '21:31:45', 1, 131, 'Card payment', 150, 5750, 4500, 5000], [1, 'Cap', '10:02:51', 2, 118, 'Card payment', 250, 1250, 1000, 5000],
    [4, 'Cap', '18:40:12', 3, 104, 'Transfer', 700, 3200, 3000, 7500], [9, 'Cap', '16:07:19', 4, 91, 'Card payment', 45, 865, 500, 5000], [9, 'Cap', '13:25:30', 4, 88, 'Bill payment', 320, 820, 500, 5000], [16, 'Cap', '09:51:03', 5, 52, 'Transfer', 6400, 6400, 6000, null]];
  // the payments of the same days that passed nothing: days back, customer, and time, type, amount of each
  const BEFORE = [[1, 1, [['09:12:40', 'Card payment', 180], ['11:40:03', 'Bill payment', 420], ['17:48:55', 'Transfer', 3400]]], [1, 2, [['08:15:10', 'Transfer', 400], ['09:30:44', 'Card payment', 600]]], [4, 3, [['12:22:09', 'Transfer', 2500]]], [9, 4, [['11:02:18', 'Card payment', 500]]], [16, 5, []]];
  // days since the customer joined and since the account was opened, counted from today
  const SINCE = { 1: [812, 26], 2: [340, 340], 3: [205, 205], 4: [990, 990], 5: [61, 61] };
  const ages = (M, cu, back) => [0, 1].flatMap((i) => { const n = (SINCE[cu] || [400, 400])[i]; return [N(M, n - back), S(M, M.iso(new Date(TODAY - n * DAY)))]; });
  function sheet (M, { days = 30, last = 1, cases = CASES, skip = [], config = {}, params, filters }) {
    const r = rnd(41); const data = [];
    for (let i = days - 1; i >= 0; i--) { const back = last + i; const t = TODAY - back * DAY; const c = Math.round(2100 + r() * 700); const p = Math.round(c * (2 + r() * 0.3)); if (skip.includes(back)) continue; data.push([D(M, t), S(M, null), N(M, c), N(M, p), N(M, Math.round(p * (95 + r() * 60))), ...COLS.slice(5).map((x, j) => (TYPES[j + 5] === 'string' ? S(M, null) : N(M, null)))]); }
    cases.filter((c) => c[0] < last + days).forEach(([back, k, time, cu, ref, type, a, total, cap, max]) => data.push([D(M, TODAY - back * DAY), S(M, k), N(M, null), N(M, null), N(M, null), S(M, time), S(M, `CUSTOMER-${String(cu).padStart(3, '0')}`), S(M, `PAY-${String(ref).padStart(5, '0')}`), S(M, type), N(M, a), N(M, total), N(M, cap), N(M, max), N(M, total - (k === 'Maximum' ? max : cap)), S(M, a > (k === 'Maximum' ? max : cap) ? 'This payment alone' : 'Total of the day'), ...ages(M, cu, back), N(M, null), N(M, null), S(M, null)]));
    if (cases === CASES) BEFORE.filter((b) => b[0] < last + days).forEach(([back, cu, l]) => { const own = CASES.filter((c) => c[0] === back && c[3] === cu); let sum = 0; [...l.map((x, i) => [x[0], x[1], x[2], 70 + cu * 5 + i, null]), ...own.map((c) => [c[2], c[5], c[6], c[4], c[1]])].sort((a, b) => (a[0] < b[0] ? -1 : 1)).forEach(([time, type, a, ref, k], i) => { sum += a; data.push([D(M, TODAY - back * DAY), S(M, null), N(M, null), N(M, null), N(M, null), S(M, time), S(M, `CUSTOMER-${String(cu).padStart(3, '0')}`), S(M, `PAY-${String(ref).padStart(5, '0')}`), S(M, type), N(M, a), N(M, null), N(M, own[0][8]), N(M, null), N(M, null), S(M, null), ...ages(M, cu, back), N(M, i + 1), N(M, sum), S(M, k)]); }); });
    const enc = (id, a, b) => COLS.slice(a, b).map((n) => ({ id, field: M.field(n) }));
    return { columns: COLS, types: TYPES, data, encodings: [...enc('day', 0, 1), ...enc('kind', 1, 2), ...enc('checked', 2, 5), ...enc('details', 5, 22)], params: params || [{ name: 'Limit View', value: M.param('Limit View', 'Maximum') }, { name: 'Customer Search', value: '' }, { name: 'Period', value: 'Last 30 days', list: ['Last 7 days', 'Last 30 days', 'Last month', 'All days'] }], filters,
      config: { findParam: 'Customer Search', periodParam: 'Period', what: 'payment', cols: { 'Customer age': { label: 'Customer for' }, 'Account age': { label: 'Account for' } }, checked: { 'Payments checked': { sub: 'without the ones taken back' }, 'Amount checked': { prefix: 'USD ', sub: 'all wallets of a customer, per day' } }, maxNote: 'set by the provider', capNote: 'set lower by the customer in the app', ...config } };
  }
  const VIEWS = ['floors', 'verdict', 'calendar', 'details'];
  VIEWS.forEach((view) => { MockTableau.scenario(view, (M) => sheet(M, { config: { view } })); });
  VIEWS.forEach((view) => { MockTableau.scenario(view + ' (nothing found)', (M) => sheet(M, { days: 3, cases: [], config: { view } })); });
  VIEWS.forEach((view) => { MockTableau.scenario(view + ' (a day is missing)', (M) => sheet(M, { days: 12, cases: [], skip: [5, 6], config: { view } })); });
  VIEWS.forEach((view) => { MockTableau.scenario(view + ' (last days missing)', (M) => sheet(M, { days: 12, last: 5, cases: [], config: { view } })); });
  VIEWS.forEach((view) => { MockTableau.scenario(view + ' (no rows)', (M) => ({ ...sheet(M, { config: { view } }), data: [] })); });
  MockTableau.scenario('calendar (long)', (M) => sheet(M, { days: 120, config: { view: 'calendar', periodParam: '' } }));
  MockTableau.scenario('details (many)', (M) => sheet(M, { days: 60, cases: Array.from({ length: 900 }, (_, i) => [1 + (i % 50), i % 3 ? 'Cap' : 'Maximum', `${String(8 + (i % 12)).padStart(2, '0')}:${String((i * 7) % 60).padStart(2, '0')}:10`, i % 140, 1000 + i, 'Transfer', 200 + (i % 9) * 100, 5100 + (i % 9) * 100, 1000, 5000]), config: { view: 'details', periodParam: '' } }));
  MockTableau.scenario('no parameter', (M) => sheet(M, { params: [], config: { view: 'floors' } }));
  MockTableau.scenario('first look', (M) => ({ ...sheet(M, {}), config: undefined }));
  MockTableau.scenario('empty', () => ({ columns: [], data: [], encodings: [] }));
})();
