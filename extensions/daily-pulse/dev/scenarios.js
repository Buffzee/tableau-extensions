/* Made-up shop data for previewing Daily Pulse without Tableau.
 * Open dev/preview.html?scenario=<name>&cfg={...} */
/* global MockTableau */
(function () {
  const DAY = 864e5; const utc = (y, m, d) => Date.UTC(y, m - 1, d);
  function rng (seed) { return () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; }
  // orders per day: a rush when the shop opens, quieter on Friday and Saturday; repeat orders are most of them
  function shop (from, to, skip) {
    const r = rng(7); const out = [];
    for (let t = from; t <= to; t += DAY) {
      const i = (t - from) / DAY; const wd = new Date(t).getUTCDay(); const off = wd === 5 ? 0.62 : wd === 6 ? 0.78 : 1;
      const repeat = Math.round((620 + i * 0.5) * off * (1 + 1.5 * Math.exp(-i / 3)) * (0.93 + r() * 0.14));
      const first = Math.round((145 + i * 0.35) * (wd === 5 ? 0.7 : 1) * (1 + 0.35 * Math.sin(i / 4.2)) * (0.85 + r() * 0.3));
      if (!(skip || []).includes(t)) out.push({ t, repeat, first });
    }
    return out;
  }
  const FROM = utc(2026, 8, 23); const TO = utc(2026, 9, 20);
  const LOOK = { title: 'Orders per day', memberColors: { 'Repeat order': '#8e9ab5', 'First order': '#e8503a' }, accent: '#e8503a' };
  function sheet (M, list, { kpi = 'SUM(Orders)', split = 'Order Type', type = 'float', fmt = M.fmtInt, config } = {}) {
    const columns = ['DAY(Order Date)', kpi].concat(split ? [split] : []);
    const data = list.map(([t, v, m]) => { const d = new Date(t); return [M.dv(M.iso(d), d, M.fmtDay(d)), v === null ? M.dv('%null%', null, 'Null') : M.dv(v, v, fmt(v))].concat(split ? [m === null ? M.dv('%null%', null, 'Null') : M.dv(m, m, m)] : []); });
    const encodings = [{ id: 'date', field: M.field(columns[0]) }, { id: 'kpi', field: M.field(kpi) }].concat(split ? [{ id: 'member', field: M.field(split) }] : []);
    return { columns, types: ['date', type].concat(split ? ['string'] : []), data, encodings, config };
  }
  const two = (rows) => rows.flatMap((x) => [[x.t, x.repeat, 'Repeat order'], [x.t, x.first, 'First order']]);

  MockTableau.scenario('orders', (M) => sheet(M, two(shop(FROM, TO)), { config: { ...LOOK, info: 'Orders placed each day since the new shop opened. A repeat order comes from a customer who has ordered before.', events: [{ d: '2026-08-23', t: 'Shop opens' }] } }));
  MockTableau.scenario('plain', (M) => sheet(M, two(shop(FROM, TO))));
  MockTableau.scenario('oneLine', (M) => sheet(M, shop(FROM, TO).map((x) => [x.t, x.repeat + x.first]), { split: '' }));
  MockTableau.scenario('eightMonths', (M) => sheet(M, two(shop(utc(2026, 1, 14), TO)), { config: LOOK }));
  MockTableau.scenario('threeYears', (M) => sheet(M, two(shop(utc(2023, 9, 5), TO)), { config: LOOK }));
  MockTableau.scenario('closedDays', (M) => sheet(M, two(shop(FROM, TO, [utc(2026, 9, 3), utc(2026, 9, 4)])), { config: LOOK }));
  MockTableau.scenario('byCity', (M) => {
    const r = rng(3); const C = ['Paris', 'Lyon', 'Nice', 'Lille', 'Nantes', 'Rennes', 'Dijon', 'Tours', 'Brest', 'Metz', null];
    return sheet(M, shop(FROM, TO).flatMap((x) => C.map((c, i) => [x.t, Math.round((x.repeat + x.first) / (i + 2) * (0.8 + r() * 0.4)), c])), { split: 'City' });
  });
  MockTableau.scenario('customers', (M) => sheet(M, two(shop(FROM, TO)), { kpi: 'CNTD(Customer ID)' }));
  MockTableau.scenario('returnRate', (M) => { const r = rng(5); return sheet(M, shop(FROM, TO).flatMap((x) => [[x.t, 0.05 + r() * 0.04, 'Shop'], [x.t, 0.09 + r() * 0.05, 'Online']]), { kpi: 'AGG(Return Rate)', split: 'Channel', fmt: (v) => (v * 100).toFixed(1) + '%' }); });
  MockTableau.scenario('withNegative', (M) => sheet(M, shop(FROM, TO).flatMap((x, i) => [[x.t, x.repeat * 10.25, 'Sales'], [x.t, i % 5 ? 60.5 : -400.75, 'Adjustments']]), { kpi: 'SUM(Amount)', split: 'Kind' }));
  MockTableau.scenario('oneDay', (M) => sheet(M, two(shop(TO, TO))));
  MockTableau.scenario('empty', () => ({ columns: [], data: [], encodings: [] }));
})();
