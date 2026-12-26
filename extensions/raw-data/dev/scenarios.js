/* Made-up orders for previewing Raw Data Export without Tableau. The parameter works as in a workbook: its value
 * picks the rows, and without a request the sheet has none.
 * Open dev/preview.html?scenario=<name>&cfg={...} */
/* global MockTableau */
(function () {
  const COLS = [['Order ID', 'string'], ['Customer', 'string'], ['City', 'string'], ['Order Date', 'date'], ['Shipped At', 'date-time'], ['Quantity', 'int'], ['Amount', 'float'], ['Express', 'bool'], ['Status', 'string']];
  const CITY = ['Paris', 'Lyon', 'Nice', 'Lille']; const STATUS = ['New', 'Packed', 'Shipped', 'Returned']; const DAY = 86400000; const FIRST = Date.UTC(2025, 10, 1);
  const cache = {};
  function orders (n) {
    if (cache[n]) return cache[n]; let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; const out = [];
    for (let i = 0; i < n; i++) { const day = FIRST + Math.floor(i / n * 51) * DAY; const st = STATUS[Math.floor(rnd() * 4)]; out.push({ id: `A-${100000 + i}`, cust: `C-${1000 + Math.floor(rnd() * n * 0.8)}`, city: CITY[Math.floor(rnd() * 4)], day, ship: st === 'New' ? null : day + Math.floor(rnd() * 172800) * 1000, qty: 1 + Math.floor(rnd() * 5), amount: Math.round(rnd() * 40000) / 100, exp: rnd() < 0.25, st }); }
    return (cache[n] = out);
  }
  // sets, like the CASE of the filter calculation in a workbook
  const SETS = { 'All Rows': () => true, Orders: () => true, Customers: () => true, Express: (o) => o.exp, Returned: (o) => o.st === 'Returned' };
  function sheet (M, n, extra = {}) {
    const value = String(M.param('Download Request', '')); const [set, from, to, , , k, files] = value.split('|'); const ok = SETS[set];
    const rows = ok ? orders(n).filter((o) => ok(o) && (!from || o.day >= Date.parse(from)) && (!to || o.day <= Date.parse(to)) && (!files || (+o.id.slice(-1) * 7 + +o.id.slice(-2, -1)) % +files === k - 1)) : [];
    const d = (v) => M.dv(v === null ? '%null%' : v, v, String(v)); const date = (t) => (t === null ? d(null) : M.dv(M.iso(new Date(t)), new Date(t), M.iso(new Date(t))));
    const people = new Set(rows.map((o) => o.cust)).size;
    return { params: [{ name: 'Download Request', value: '' }, { name: 'Region', value: 'All' }],
      columns: ['Download Key', 'CNT(Orders)', 'CNTD(Customer)'], types: ['string', 'int', 'int'], encodings: [{ id: 'request', field: M.field('Download Key') }, { id: 'counts', field: M.field('CNT(Orders)') }, { id: 'counts', field: M.field('CNTD(Customer)') }],
      data: rows.length ? [[M.dv(value, value, value), M.dv(rows.length, rows.length, M.fmtInt(rows.length)), M.dv(people, people, M.fmtInt(people))]] : [],
      underlying: [{ id: 't1', caption: 'Orders', columns: COLS.map((c) => c[0]), types: COLS.map((c) => c[1]), data: rows.map((o) => [d(o.id), d(o.cust), d(o.city), date(o.day), date(o.ship), d(o.qty), d(o.amount), d(o.exp), d(o.st)]) }],
      filters: [{ fieldName: 'City', filterType: 'categorical', isAllSelected: false, appliedValues: [{ value: 'Paris', formattedValue: 'Paris' }, { value: 'Lyon', formattedValue: 'Lyon' }] }, { fieldName: 'Download Rows', filterType: 'categorical', isAllSelected: false, appliedValues: [{ value: true, formattedValue: 'True' }] }], ...extra };
  }
  MockTableau.scenario('shop', (M) => sheet(M, 4000));
  MockTableau.scenario('large', (M) => sheet(M, 160000));
  MockTableau.scenario('huge', (M) => sheet(M, 420000));
  MockTableau.scenario('noParameter', (M) => sheet(M, 4000, { params: [] }));
  MockTableau.scenario('noPermission', (M) => sheet(M, 4000, { underlyingError: 'The user does not have permission to view full data.' }));
  MockTableau.scenario('otherCount', (M) => { const s = sheet(M, 4000); s.data = s.data.map((r) => [r[0], M.dv(r[1].nativeValue + 5, r[1].nativeValue + 5, ''), r[2]]); return s; });
})();
