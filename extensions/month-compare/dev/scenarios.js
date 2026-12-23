/* Made-up shop data for previewing Month Compare Plus without Tableau.
 * Open dev/preview.html?scenario=<name>&cfg={...} */
/* global MockTableau */
(function () {
  const DAY = 864e5;
  const END = Date.UTC(2026, 11, 20); // the latest date in every scenario
  function rng (seed) { return () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; }
  // one row per day: busy at the start of the month and on 25-28; no row on the days in `closed`
  function shop (from, closed) {
    const r = rng(11); const out = [];
    for (let t = Date.UTC(2026, 0, 1); t <= END; t += DAY) {
      const dom = new Date(t).getUTCDate();
      const peak = dom >= 25 && dom <= 28 ? 1.8 : dom <= 3 ? 1.5 : 1;
      const customers = Math.round(300 * peak * (1 + (t - Date.UTC(2026, 0, 1)) / DAY * 0.0012) * (0.85 + r() * 0.3));
      const orders = Math.round(customers * (1.25 + r() * 0.15));
      const row = { t, customers, orders, sales: Math.round(orders * (55 + r() * 15)), returns: Math.round(orders * (0.05 + r() * 0.04)) };
      if (t >= from && !(closed || []).includes(t)) out.push(row);
    }
    return out;
  }
  const SALES = ['SUM(Sales)', (x) => x.sales];
  const ORDERS = ['SUM(Orders)', (x) => x.orders];
  const CUSTOMERS = ['CNTD(Customer ID)', (x) => x.customers];
  const RETURNS = ['SUM(Returned Orders)', (x) => x.returns];
  const RETURN_PCT = ['AGG(Return Rate %)', (x) => x.returns / x.orders, true];
  function sheet (M, rows, kpi, div, config) {
    const columns = ['DAY(Order Date)', kpi[0]].concat(div ? [div[0]] : []);
    const cell = (x, f) => { const v = f[1](x); return M.dv(v, v, f[2] ? (v * 100).toFixed(1) + '%' : M.fmtInt(v)); };
    const data = rows.map((x) => { const d = new Date(x.t); return [M.dv(M.iso(d), d, M.fmtDay(d)), cell(x, kpi)].concat(div ? [cell(x, div)] : []); });
    const encodings = [{ id: 'date', field: M.field(columns[0]) }, { id: 'kpi', field: M.field(columns[1]) }];
    if (div) encodings.push({ id: 'divideBy', field: M.field(columns[2]) });
    return { columns, types: ['date', 'float'].concat(div ? ['float'] : []), data, encodings, config };
  }
  const JAN = Date.UTC(2026, 0, 1);
  const NOV22 = Date.UTC(2026, 10, 22); // the shop opened in the middle of last month
  const SEP22 = Date.UTC(2026, 8, 22); // ... or in the middle of a month of the average
  const CLOSED = [Date.UTC(2026, 10, 24), Date.UTC(2026, 11, 13)]; // closed after opening: real zeros

  MockTableau.scenario('orders', (M) => sheet(M, shop(JAN), ORDERS));
  MockTableau.scenario('newShop', (M) => sheet(M, shop(NOV22), ORDERS));
  MockTableau.scenario('newShopClosedDays', (M) => sheet(M, shop(NOV22, CLOSED), ORDERS));
  MockTableau.scenario('openedInSeptember', (M) => sheet(M, shop(SEP22), ORDERS));
  MockTableau.scenario('openedThisMonth', (M) => sheet(M, shop(Date.UTC(2026, 11, 8)), ORDERS));
  MockTableau.scenario('averageOrder', (M) => sheet(M, shop(JAN), SALES, ORDERS));
  MockTableau.scenario('returnRate', (M) => sheet(M, shop(JAN), RETURNS, ORDERS));
  MockTableau.scenario('returnPercent', (M) => sheet(M, shop(SEP22, CLOSED), RETURN_PCT));
  MockTableau.scenario('customers', (M) => sheet(M, shop(SEP22), CUSTOMERS));
  // a drop-down whose value "Online" only starts on 25 November: the data still starts on 22 November
  MockTableau.scenario('byChannel', (M) => {
    const columns = ['DAY(Order Date)', 'SUM(Orders)', 'Channel']; const data = [];
    shop(NOV22).forEach((x) => {
      const d = new Date(x.t); const online = x.t >= Date.UTC(2026, 10, 25) ? Math.round(x.orders * 0.3) : 0;
      const add = (n, c) => data.push([M.dv(M.iso(d), d, M.fmtDay(d)), M.dv(n, n, M.fmtInt(n)), M.dv(c, c, c)]);
      add(x.orders - online, 'Shop'); if (online) add(online, 'Online');
    });
    return { columns, types: ['date', 'float', 'string'], data, encodings: [{ id: 'date', field: M.field(columns[0]) }, { id: 'kpi', field: M.field(columns[1]) }, { id: 'filters', field: M.field(columns[2]) }] };
  });
  MockTableau.scenario('empty', () => ({ columns: [], data: [], encodings: [] }));
})();
