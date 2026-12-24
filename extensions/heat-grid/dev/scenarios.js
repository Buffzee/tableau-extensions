/* Made-up shop data for previewing this extension without Tableau.
 * Open dev/preview.html?scenario=<name>&cfg={...} */
/* global MockTableau */
(function () {
  const S = (M, v) => (v === null ? M.dv('%null%', null, 'Null') : M.dv(v, v, String(v))); const V = (M, v, t) => (v === null ? M.dv('%null%', null, 'Null') : M.dv(v, v, t || v.toLocaleString('en-US')));
  const sheet = (M, columns, types, data, shelves, config) => ({ columns, types, data: data.map((r) => r.map((v, i) => (Array.isArray(v) ? V(M, v[0], v[1]) : types[i] === 'string' ? S(M, v) : V(M, v)))), encodings: Object.entries(shelves).flatMap(([id, list]) => [].concat(list).map((f) => ({ id, field: M.field(f) }))), config });
  const D = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']; const P = [15, 8, 5, 4, 5, 10, 20, 35, 55, 70, 75, 78, 80, 76, 74, 72, 74, 80, 90, 98, 100, 97, 70, 35]; const F = [1, 0.97, 0.95, 0.93, 0.8, 0.55, 0.75];
  const cells = (skip) => D.flatMap((d, a) => P.map((p, h) => [d, h, Math.round(p * F[a] * (a === 5 && h < 12 ? 0.5 : 1) * (1 + ((a * 7 + h * 3) % 5 - 2) / 30)) * (a < 3 ? 5 : 4), a < 3 ? 5 : 4])).filter((r) => !skip || r[1] % 5 !== 3);
  const make = (M, rows, days, config = { unit: 'order', topText: 'Orders by hour' }) => sheet(M, ['WEEKDAY(Order Date)', 'HOUR(Order Date)', 'SUM(Orders)', 'CNTD(Order Day)'], ['string', 'int', 'int', 'int'], rows, { rows: 'WEEKDAY(Order Date)', cols: 'HOUR(Order Date)', value: 'SUM(Orders)', ...(days ? { days: 'CNTD(Order Day)' } : {}) }, config);
  MockTableau.scenario('week', (M) => make(M, cells(), true));
  MockTableau.scenario('totals', (M) => make(M, cells(), false));
  MockTableau.scenario('gaps', (M) => make(M, cells(true), true));
  MockTableau.scenario('products', (M) => sheet(M, ['Region', 'Product', 'SUM(Orders)'], ['string', 'string', 'int'], ['North', 'East', 'South', 'West'].flatMap((r, a) => ['Lamps', 'Chairs', 'Tables', 'Rugs', 'Plants'].map((p, b) => [r, p, 40 + (a * 37 + b * 53) % 190])), { rows: 'Region', cols: 'Product', value: 'SUM(Orders)' }, { unit: 'order', showValues: true, topText: '', tagText: '', showTop: false, sideText: 'Share' }));
  MockTableau.scenario('nothing', (M) => make(M, [], true));
  MockTableau.scenario('empty', () => ({ columns: [], data: [], encodings: [] }));
})();
