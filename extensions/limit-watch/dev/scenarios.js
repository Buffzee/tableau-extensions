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
  // with reasons: what the provider itself had counted, days that can still change, customers whom a higher limit allowed it, and the guide
  document.write('<script src="./sample-guide.js"><\/script>');
  function reasons (M, view, config = {}) {
    const cols = ['Day', 'Limit Passed', 'SUM(Customers checked)', 'SUM(Payments checked)', 'SUM(Amount checked)', 'SUM(Checked after days)', 'Time', 'Customer ID', 'Payment Reference', 'Payment Type', 'SUM(Amount)', 'SUM(Total of the day)', 'SUM(Cap at that time)', 'SUM(Maximum at that time)', 'Customer since', 'Account opened', 'Cap changed', 'SUM(Payment no.)', 'Step passed', 'SUM(Own counter)', 'SUM(Own amount)', 'Reason', 'Reason text', 'Debit block', 'SUM(Limit not found)'];
    const types = cols.map((x) => (x === 'Day' ? 'date' : /^SUM/.test(x) ? 'float' : 'string')); const data = []; const r = rnd(41);
    const put = (back, k, o) => data.push(cols.map((x, i) => (i === 0 ? D(M, TODAY - back * DAY) : i === 1 ? S(M, k) : (types[i] === 'string' ? S : N)(M, o[x.replace(/^SUM\((.*)\)$/, '$1')] ?? null))));
    for (let b = 30; b >= 1; b--) { const c = Math.round(2100 + r() * 700); const p = Math.round(c * (2 + r() * 0.3)); put(b, null, { 'Customers checked': c, 'Payments checked': p, 'Amount checked': Math.round(p * (95 + r() * 60)), 'Checked after days': b, 'Limit not found': b % 9 ? 0 : 1 }); }
    // what the check left out on each day, by group
    const q = rnd(17); for (let b = 30; b >= 1; b--) [['Money coming in', 5200, 900], ['Failed or taken back', 60, 90], ['Between own wallets', 800, 140], ['Fees', 900, 2], ['Premium customers', 700, 480], ['No limit on file', 6, 1900]].forEach(([n, k, avg]) => { const p = Math.round(k * (0.8 + q() * 0.4)); put(b, 'Not checked', { Reason: n, 'Customers checked': Math.ceil(p / 2.4), 'Payments checked': p, 'Amount checked': Math.round(p * avg * (n === 'Fees' && b === 11 ? -1 : 1)) });  if (n === 'No limit on file') for (let i = 0; i < 3; i++) put(b, 'Not checked', { Reason: n, 'Customer ID': `SHOP-${String(b * 3 + i).padStart(4, '0')}`, 'Payments checked': 1 + i * 2, Amount: Math.round(p * avg * [0.6, 0.3, 0.1][i]), 'Payment Type': i ? 'Transfer' : 'Bill payment', 'Reason text': i === 2 ? '' : 'Shop, business wallet' }); });
    const who = (n) => ({ 'Customer ID': `CUSTOMER-${String(n).padStart(3, '0')}`, 'Customer since': M.iso(new Date(TODAY - (300 + n * 91) * DAY)), 'Account opened': M.iso(new Date(TODAY - (20 + n * 40) * DAY)), 'Cap changed': `${M.iso(new Date(TODAY - (35 + n) * DAY))} 11:03:52` });
    [[2, 1, 4500, 5000, 'Maximum', 'Final amount higher', 'The provider had counted 4,948.00 of 5,000.00. A card payment was 310.00 when the customer paid and 402.50 in the end.', [['09:12:40', 'Bill payment', 638, 638], ['12:30:16', 'Card payment', 402.5, 310], ['17:48:55', 'Transfer', 3400, 3400], ['21:14:08', 'Transfer', 600, 600, 'Maximum']]],
      [12, 2, 1000, 5000, 'Cap', 'Own counter above the limit too', 'The provider had counted 1,250.00 of 1,000.00, and the payment still passed.', [['08:15:10', 'Transfer', 400, 400], ['09:30:44', 'Card payment', 600, 600], ['10:02:51', 'Card payment', 250, 250, 'Cap']]]].forEach(([b, n, cap, max, k, why, text, l]) => { let sum = 0; let own = 0;
      l.forEach(([t, type, a, o, hit], i) => { sum += a; own += o; const x = { ...who(n), Time: t, 'Payment Reference': `PAY-${String(b * 10 + i).padStart(5, '0')}`, 'Payment Type': type, Amount: a, 'Total of the day': sum, 'Cap at that time': cap, 'Payment no.': i + 1, 'Own amount': o, 'Step passed': hit }; put(b, null, x); if (hit) put(b, k, { ...x, 'Maximum at that time': max, 'Own counter': own, Reason: why, 'Reason text': text, 'Debit block': k === 'Cap' ? `Already there: PAYMENTS_STOPPED since ${M.iso(new Date(TODAY - (b + 30) * DAY))}` : `After the breach: PAYMENTS_STOPPED on ${M.iso(new Date(TODAY - (b - 1) * DAY))}` }); }); });
    for (let i = 0; i < 14; i++) put(1 + i * 2, 'Allowed', { ...who(20 + i % 11), Time: `${10 + i % 9}:2${i % 10}:05`, 'Payment Type': 'Transfer', 'Total of the day': 5200 + i * 130, 'Cap at that time': 10000, 'Maximum at that time': 5000 });
    const enc = (id, a, b) => cols.slice(a, b).map((n) => ({ id, field: M.field(n) })); const base = sheet(M, {});
    return { ...base, columns: cols, types, data, encodings: [...enc('day', 0, 1), ...enc('kind', 1, 2), ...enc('checked', 2, 6), ...enc('details', 6, 25)], config: { ...base.config, view, cols: { 'Customer age': { label: 'Customer for' }, 'Account age': { label: 'Account for' }, 'Own counter': { label: 'Own counter' }, Reason: { label: 'Why' }, 'Debit block': { label: 'Block on the account' } }, finalAfter: 8, waitNote: 'Some card payments arrive a few days later.', showAllowed: true, frNote: 'customers passed an older limit, but a higher cap allowed it', frLimit: 'Older limit', counterName: 'own counter', guide: window.SAMPLE_GUIDE, ...config } };
  }
  // two groups of customers, and a parameter that switches between them
  function groups (M, view) {
    const a = reasons(M, view); const b = sheet(M, { days: 20 }); const i = (n) => b.columns.indexOf(n); const row = (r, g) => [...r, S(M, g)];
    const other = b.data.map((r) => a.columns.map((n, j) => (n === 'SUM(Checked after days)' ? N(M, i(n) < 0 && !r[1].nativeValue && r[2].nativeValue ? 20 : null) : i(n) >= 0 ? r[i(n)] : (a.types[j] === 'string' ? S : N)(M, null))));
    const gone = 'SUM(Payment no.)'; const enc = a.encodings.map((e) => (JSON.stringify(e.field).includes(gone) ? { id: 'details', field: M.field('Customer group') } : e));
    return { ...a, columns: [...a.columns, 'Customer group'], types: [...a.types, 'string'], data: [...a.data.map((r) => row(r, 'Standard')), ...other.map((r) => row(r, 'Premium'))], encodings: enc, params: [...a.params, { name: 'Customer Group', value: M.param('Customer Group', 'Standard'), list: ['Standard', 'Premium', 'All customers'] }], config: { ...a.config, groupParam: 'Customer Group' } };
  }
  const VIEWS = ['floors', 'verdict', 'calendar', 'details'];
  VIEWS.forEach((view) => { MockTableau.scenario(view, (M) => sheet(M, { config: { view } })); });
  VIEWS.forEach((view) => { MockTableau.scenario(view + ' (nothing found)', (M) => sheet(M, { days: 3, cases: [], config: { view } })); });
  VIEWS.forEach((view) => { MockTableau.scenario(view + ' (a day is missing)', (M) => sheet(M, { days: 12, cases: [], skip: [5, 6], config: { view } })); });
  VIEWS.forEach((view) => { MockTableau.scenario(view + ' (last days missing)', (M) => sheet(M, { days: 12, last: 5, cases: [], config: { view } })); });
  VIEWS.forEach((view) => { MockTableau.scenario(view + ' (no rows)', (M) => ({ ...sheet(M, { config: { view } }), data: [] })); });
  VIEWS.forEach((view) => { MockTableau.scenario(view + ' (with reasons)', (M) => reasons(M, view)); });
  MockTableau.scenario('check (with reasons)', (M) => reasons(M, 'check', { checks: window.SAMPLE_CHECKS }));
  MockTableau.scenario('check (nothing found)', (M) => sheet(M, { days: 3, cases: [], config: { view: 'check', checks: window.SAMPLE_CHECKS } }));
  VIEWS.forEach((view) => { MockTableau.scenario(view + ' (two groups)', (M) => groups(M, view)); });
  MockTableau.scenario('calendar (long)', (M) => sheet(M, { days: 120, config: { view: 'calendar', periodParam: '' } }));
  MockTableau.scenario('details (many)', (M) => sheet(M, { days: 60, cases: Array.from({ length: 900 }, (_, i) => [1 + (i % 50), i % 3 ? 'Cap' : 'Maximum', `${String(8 + (i % 12)).padStart(2, '0')}:${String((i * 7) % 60).padStart(2, '0')}:10`, i % 140, 1000 + i, 'Transfer', 200 + (i % 9) * 100, 5100 + (i % 9) * 100, 1000, 5000]), config: { view: 'details', periodParam: '' } }));
  MockTableau.scenario('no parameter', (M) => sheet(M, { params: [], config: { view: 'floors' } }));
  MockTableau.scenario('first look', (M) => ({ ...sheet(M, {}), config: undefined }));
  MockTableau.scenario('empty', () => ({ columns: [], data: [], encodings: [] }));
})();
