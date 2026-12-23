/* Made-up shop data for previewing Rich Table without Tableau.
 * Open dev/preview.html?scenario=<name>&cfg={...} */
/* global MockTableau */
(function () {
  const S = (M, s) => (s === null ? M.dv('%null%', null, 'Null') : M.dv(s, s, s)); const N = (M, v, t) => (v === null ? M.dv('%null%', null, 'Null') : M.dv(v, v, t ?? v.toLocaleString('en-US')));
  const COLORS = { 'Pickup point': { color: '#c9cdd6' }, 'Service 1': { color: '#1f2a44' }, 'Service 2': { color: '#7c8db5' }, 'Service 3': { color: '#e8503a' } };
  const SERVICES = [['Pickup point', 'Up to 2 kg', 'No delivery', 24, 6120, 0.992], ['Service 1', 'Up to 10 kg', 'Van', 38, 28440, 0.948], ['Service 2', '10 to 30 kg', 'Van > Phone call', 85, 970, 0.58], ['Service 3', 'Above 30 kg', 'Van > Phone call > Time slot > *Two people*', 240, 410, 0.04]];
  MockTableau.scenario('services', (M) => ({
    columns: ['Service', 'Weight', 'What happens', 'MEDIAN(Price)', 'SUM(Orders)', 'AGG(On time)'], types: ['string', 'string', 'string', 'float', 'int', 'float'],
    data: SERVICES.map((r) => [S(M, r[0]), S(M, r[1]), S(M, r[2]), N(M, r[3], '€' + r[3]), N(M, r[4]), N(M, r[5], (r[5] * 100).toFixed(1) + '%')]),
    encodings: ['Service', 'Weight', 'What happens', 'MEDIAN(Price)', 'SUM(Orders)', 'AGG(On time)'].map((n) => ({ id: 'columns', field: M.field(n) })),
    config: { members: COLORS, cols: { Orders: { share: true }, Price: { label: 'Median price' }, 'On time': { label: 'On time', rule: { dir: 'high', bad: '50' } } } }
  }));
  MockTableau.scenario('plain', (M) => ({ ...scenario(M), config: undefined }));
  function scenario (M) { return { columns: ['Service', 'SUM(Orders)', 'AGG(On time)'], types: ['string', 'int', 'float'], data: SERVICES.map((r) => [S(M, r[0]), N(M, r[4]), N(M, r[5], (r[5] * 100).toFixed(1) + '%')]), encodings: ['Service', 'SUM(Orders)', 'AGG(On time)'].map((n) => ({ id: 'columns', field: M.field(n) })) }; }
  // a long list: 60,000 orders; the sheet answers with those that match the parameter "List Search", newest first, 500 at most (a Top N filter)
  const STATUS = ['Delivered', 'Delivered', 'Delivered', 'On the way', 'Waiting for payment', 'Cancelled by customer', 'Not sent', 'Rejected by carrier']; let all = null;
  function orders () {
    if (all) return all; let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; const hex = (n) => Array.from({ length: n }, () => Math.floor(rnd() * 16).toString(16)).join('');
    all = Array.from({ length: 60000 }, (x, i) => { const d = new Date(Date.UTC(2024, 11, 20) - Math.floor(i / 700) * 864e5); const st = STATUS[Math.floor(rnd() * STATUS.length)]; return { id: `${hex(8)}-${hex(4)}-${hex(4)}-${hex(4)}-${hex(12)}`, svc: SERVICES[Math.floor(rnd() ** 2 * 4)][0], d, amount: Math.round(rnd() ** 3 * 900000) / 100, st, wait: st === 'Waiting for payment' ? Math.floor(rnd() * 6) : null }; }); return all;
  }
  const FIELDS = ['Order ID', 'Service', 'Order Date', 'SUM(Amount)', 'Status', 'SUM(Days waiting)'];
  function long (M, limit) {
    const q = String(M.param('List Search', '')).toLowerCase(); const rows = orders().filter((r) => !q || r.id.includes(q) || r.st.toLowerCase().includes(q)).slice(0, limit); const day = (d) => `${String(d.getUTCDate()).padStart(2, '0')}-${d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' })}-${d.getUTCFullYear()}`;
    return { columns: FIELDS, types: ['string', 'string', 'date', 'float', 'string', 'int'], data: rows.map((r) => [S(M, r.id), S(M, r.svc), M.dv(r.d.toISOString().slice(0, 10), r.d, day(r.d)), N(M, r.amount, r.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })), S(M, r.st), N(M, r.wait)]), encodings: FIELDS.map((n) => ({ id: 'columns', field: M.field(n) })),
      params: [{ name: 'List Search', value: '' }, { name: 'Download Request', value: '' }],
      config: { showSearch: true, searchHint: 'Search an order or a status…', showCount: true, topN: 500, members: COLORS, rawBtn: true, cols: { Service: { kind: 'pill' }, 'Days waiting': { label: 'Waiting', suffix: 'days', rule: { dir: 'low', warn: '2', bad: '4' } } }, sort: [{ col: 'Days waiting', dir: 'desc' }] } };
  }
  MockTableau.scenario('orders', (M) => long(M, 500));
  MockTableau.scenario('orders10k', (M) => ({ ...long(M, 10000), params: [], config: { showSearch: true, showCount: true, maxRows: 10000 } }));
  MockTableau.scenario('arabic', (M) => ({ columns: ['الخدمة', 'الخطوات', 'SUM(الطلبات)'], types: ['string', 'string', 'int'], data: [['استلام من الفرع', 'بدون توصيل', 6120], ['توصيل للبيت', 'تأكيد > اتصال > *موعد*', 28440]].map((r) => [S(M, r[0]), S(M, r[1]), N(M, r[2])]), encodings: ['الخدمة', 'الخطوات', 'SUM(الطلبات)'].map((n) => ({ id: 'columns', field: M.field(n) })) }));
  MockTableau.scenario('noRows', (M) => ({ columns: ['Service'], types: ['string'], data: [], encodings: [{ id: 'columns', field: M.field('Service') }] }));
  MockTableau.scenario('empty', () => ({ columns: [], data: [], encodings: [] }));
})();
