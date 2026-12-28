/* Made-up data of a wallet app with spending limits, for previewing Limit Watch without Tableau.
 * Open dev/preview.html?scenario=<name>&cfg={...} */
/* global MockTableau */
(function () {
  const DAY = 86400000; const now = new Date(); const TODAY = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const COLS = ['Day', 'Limit Passed', 'SUM(Customers checked)', 'SUM(Payments checked)', 'SUM(Amount checked)', 'Time', 'Customer ID', 'Payment Reference', 'Payment Type', 'SUM(Amount)', 'SUM(Total of the day)', 'SUM(Cap at that time)', 'SUM(Maximum at that time)', 'SUM(Above by)', 'Passed by'];
  const TYPES = ['date', 'string', 'int', 'int', 'float', 'string', 'string', 'string', 'string', 'float', 'float', 'float', 'float', 'float', 'string'];
  const S = (M, s) => (s === null ? M.dv('%null%', null, 'Null') : M.dv(s, s, s)); const N = (M, v) => (v === null ? M.dv('%null%', null, 'Null') : M.dv(v, v, v.toLocaleString('en-US'))); const D = (M, t) => M.dv(M.iso(new Date(t)), new Date(t), M.fmtDay(new Date(t)));
  // the same numbers at every opening
  const rnd = (seed) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
  // days back, limit, time, customer, reference, type, amount, total, cap, maximum
  const CASES = [
    [1, 'Maximum', '21:14:08', 1, 127, 'Transfer', 1600, 5600, 1000, 5000], [1, 'Maximum', '21:31:45', 1, 131, 'Card payment', 150, 5750, 1000, 5000], [1, 'Cap', '10:02:51', 2, 118, 'Card payment', 250, 1250, 1000, 5000],
    [4, 'Cap', '18:40:12', 3, 104, 'Transfer', 700, 3200, 3000, 7500], [9, 'Cap', '16:07:19', 4, 91, 'Card payment', 45, 865, 500, 5000], [9, 'Cap', '13:25:30', 4, 88, 'Bill payment', 320, 820, 500, 5000], [16, 'Cap', '09:51:03', 5, 52, 'Transfer', 6400, 6400, 6000, null]];
  function sheet (M, { days = 30, last = 1, cases = CASES, skip = [], config = {}, params, filters }) {
    const r = rnd(41); const data = [];
    for (let i = days - 1; i >= 0; i--) { const back = last + i; const t = TODAY - back * DAY; const c = Math.round(2100 + r() * 700); const p = Math.round(c * (2 + r() * 0.3)); if (skip.includes(back)) continue; data.push([D(M, t), S(M, null), N(M, c), N(M, p), N(M, Math.round(p * (95 + r() * 60))), ...COLS.slice(5).map((x, j) => (TYPES[j + 5] === 'string' ? S(M, null) : N(M, null)))]); }
    cases.filter((c) => c[0] < last + days).forEach(([back, k, time, cu, ref, type, a, total, cap, max]) => data.push([D(M, TODAY - back * DAY), S(M, k), N(M, null), N(M, null), N(M, null), S(M, time), S(M, `CUSTOMER-${String(cu).padStart(3, '0')}`), S(M, `PAY-${String(ref).padStart(5, '0')}`), S(M, type), N(M, a), N(M, total), N(M, cap), N(M, max), N(M, total - (k === 'Maximum' ? max : cap)), S(M, a > (k === 'Maximum' ? max : cap) ? 'This payment alone' : 'Total of the day')]));
    const enc = (id, a, b) => COLS.slice(a, b).map((n) => ({ id, field: M.field(n) }));
    return { columns: COLS, types: TYPES, data, encodings: [...enc('day', 0, 1), ...enc('kind', 1, 2), ...enc('checked', 2, 5), ...enc('details', 5, 15)], params: params || [{ name: 'Limit View', value: M.param('Limit View', 'Maximum') }, { name: 'Customer Search', value: '' }, { name: 'Period', value: 'Last 30 days', list: ['Last 7 days', 'Last 30 days', 'Last month', 'All days'] }], filters,
      config: { findParam: 'Customer Search', periodParam: 'Period', what: 'payment', checked: { 'Payments checked': { sub: 'without the ones taken back' }, 'Amount checked': { prefix: 'USD ', sub: 'all wallets of a customer, per day' } }, maxNote: 'set by the provider', capNote: 'set lower by the customer in the app', ...config } };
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
