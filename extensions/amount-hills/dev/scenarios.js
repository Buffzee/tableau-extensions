/* Made-up shop data for previewing this extension without Tableau.
 * Open dev/preview.html?scenario=<name>&cfg={...} */
/* global MockTableau */
(function () {
  const S = (M, v) => (v === null ? M.dv('%null%', null, 'Null') : M.dv(v, v, String(v))); const V = (M, v, t) => (v === null ? M.dv('%null%', null, 'Null') : M.dv(v, v, t || v.toLocaleString('en-US')));
  const sheet = (M, columns, types, data, shelves, config) => ({ columns, types, data: data.map((r) => r.map((v, i) => (Array.isArray(v) ? V(M, v[0], v[1]) : types[i] === 'string' ? S(M, v) : V(M, v)))), encodings: Object.entries(shelves).flatMap(([id, list]) => [].concat(list).map((f) => ({ id, field: M.field(f) }))), config });
  const L = []; const add = (a, g, n) => L.push([a, g, n]); for (let a = 5; a <= 1500; a += a < 100 ? 3 : a < 400 ? 11 : 47) { const z = Math.log10(a / 80) / 0.33; add(a, 'New', Math.round(26 * Math.exp(-z * z) + 1)); const y = Math.log10(a / 190) / 0.3; add(a, 'Member', Math.round(22 * Math.exp(-y * y))); }
  [[25, 'New', 260], [50, 'New', 620], [50, 'Member', 80], [75, 'New', 240], [100, 'New', 700], [100, 'Member', 640], [150, 'Member', 420], [200, 'Member', 540], [250, 'Member', 260], [300, 'Company', 180], [500, 'Company', 330], [1000, 'Company', 210]].forEach((r) => add(...r));
  const make = (M, rows, config = { unit: 'order', refLines: '50 = Free delivery\n200 = Gift' }) => sheet(M, ['Order Value', 'Customer Type', 'SUM(Orders)'], ['int', 'string', 'int'], rows, { amount: 'Order Value', group: 'Customer Type', count: 'SUM(Orders)' }, config);
  MockTableau.scenario('orders', (M) => make(M, L.filter((r) => r[2] > 0)));
  MockTableau.scenario('one', (M) => make(M, [[100, 'New', 5]]));
  MockTableau.scenario('few', (M) => make(M, [[100, 'New', 5], [120, 'Member', 8], [0, 'New', 4], [null, 'New', 3], [90000, 'Company', 1]]));
  MockTableau.scenario('nothing', (M) => make(M, []));
  MockTableau.scenario('empty', () => ({ columns: [], data: [], encodings: [] }));
})();
