/* Made-up shop data for previewing this extension without Tableau.
 * Open dev/preview.html?scenario=<name>&cfg={...} */
/* global MockTableau */
(function () {
  const S = (M, v) => (v === null ? M.dv('%null%', null, 'Null') : M.dv(v, v, String(v))); const V = (M, v, t) => (v === null ? M.dv('%null%', null, 'Null') : M.dv(v, v, t || v.toLocaleString('en-US')));
  const sheet = (M, columns, types, data, shelves, config) => ({ columns, types, data: data.map((r) => r.map((v, i) => (Array.isArray(v) ? V(M, v[0], v[1]) : types[i] === 'string' ? S(M, v) : V(M, v)))), encodings: Object.entries(shelves).flatMap(([id, list]) => [].concat(list).map((f) => ({ id, field: M.field(f) }))), config });
  const band = (M, rows, config = { sideTitle: 'Under 1K', valueText: '$ {value}' }) => sheet(M, ['Customer Type', 'AGG(Budget 25%)', 'MEDIAN(Budget)', 'AGG(Budget 75%)', 'AGG(Share under 1K)', 'SUM(Customers)'], ['string', 'float', 'float', 'float', 'float', 'int'], rows, { group: 'Customer Type', range: ['AGG(Budget 25%)', 'MEDIAN(Budget)', 'AGG(Budget 75%)'], side: 'AGG(Share under 1K)' }, config);
  const B = [['New', 1200, 4200, 15000, [0.22, '22%'], 3400], ['Member', 2500, 9800, 40000, [0.09, '9%'], 5200], ['Company', 12000, 38500, 110000, [0.04, '4%'], 430], ['Partner', 20000, 61000, 220000, [0.02, '2%'], 90]];
  const run = (M, rows, config = { format: 'minutes', members: { Email: { sub: 'one reply' }, Visit: { sub: 'needs a date' } }, insight: '{top} takes longest' }) => sheet(M, ['Channel', 'MEDIAN(Minutes)', 'AGG(Minutes 90%)', 'AGG(Answered)', 'AGG(Up To Usual)', 'AGG(Up To Slow)'], ['string', 'float', 'float', 'int', 'int', 'int'], rows, { group: 'Channel', range: ['MEDIAN(Minutes)', 'AGG(Minutes 90%)'] }, config);
  MockTableau.scenario('budgets', (M) => band(M, B));
  MockTableau.scenario('answers', (M) => run(M, [['Chat', 0.5, 2, 5120, 2671, 4630], ['Phone', 3, 25, 1840, 934, 1657], ['Email', 300, 2880, 760, 380, 684], ['Visit', 4608, 8640, 95, 48, 86]]));
  MockTableau.scenario('close', (M) => run(M, [['Chat', 0.2, 0.3, 900, 470, 815], ['Phone', 9, 9.5, 300, [null], [null]], ['Email', 70, 71, 40, 12, 11]]));
  MockTableau.scenario('empties', (M) => band(M, [B[0], ['Member', [null], [null], [null], [null], 0], B[3]]));
  MockTableau.scenario('nothing', (M) => band(M, []));
  MockTableau.scenario('empty', () => ({ columns: [], data: [], encodings: [] }));
})();
