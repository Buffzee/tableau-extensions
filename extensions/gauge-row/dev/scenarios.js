/* Made-up shop data for previewing this extension without Tableau.
 * Open dev/preview.html?scenario=<name>&cfg={...} */
/* global MockTableau */
(function () {
  const S = (M, v) => (v === null ? M.dv('%null%', null, 'Null') : M.dv(v, v, String(v))); const V = (M, v, t) => (v === null ? M.dv('%null%', null, 'Null') : M.dv(v, v, t || v.toLocaleString('en-US')));
  const sheet = (M, columns, types, data, shelves, config) => ({ columns, types, data: data.map((r) => r.map((v, i) => (Array.isArray(v) ? V(M, v[0], v[1]) : types[i] === 'string' ? S(M, v) : V(M, v)))), encodings: Object.entries(shelves).flatMap(([id, list]) => [].concat(list).map((f) => ({ id, field: M.field(f) }))), config });
  const CFG = { okName: 'within budget', watchName: 'up to 10 times', highName: 'more than 10 times', line: '{1 in Share 20 times} ask 20×+', foot: '{sum No Budget} orders have no budget to compare with, so they are not counted.' };
  const make = (M, rows, config = CFG) => sheet(M, ['Customer Type', 'MEDIAN(Order ÷ Budget)', 'AGG(Share 20 times)', 'SUM(No Budget)', 'MEDIAN(Order Value)', 'MEDIAN(Budget)'], ['string', 'float', 'float', 'int', 'float', 'float'], rows, { group: 'Customer Type', value: 'MEDIAN(Order ÷ Budget)', numbers: ['AGG(Share 20 times)', 'SUM(No Budget)'] }, config);
  const R = [['New', 12.04, [0.25, '25%'], 340, 900, 75], ['Member', 18.2, [0.33, '33%'], 1210, 1500, 82], ['Company', 8.333333, [0.17, '17%'], 12, 9000, 1080], ['Partner', 0.8, [0.02, '2%'], 3, 4000, 5000]];
  MockTableau.scenario('budgets', (M) => make(M, R));
  MockTableau.scenario('two', (M) => make(M, [R[0], ['Member', 240, [0, '0%'], 0, 1, 1]]));
  MockTableau.scenario('one', (M) => sheet(M, ['AVG(Score)'], ['float'], [[72.4]], { value: 'AVG(Score)' }, { from: 0, to: 100, scale: 'even', cut1: 50, cut2: 75, unit: '%', okColor: '#e5484d', okName: 'low', watchName: 'fair', highColor: '#22a35a', highName: 'good', insight: '' }));
  MockTableau.scenario('empties', (M) => make(M, [R[0], ['Member', null, null, 4, null, null], R[2]].map((r) => r.map((v) => (v === null ? [null] : v)))));
  MockTableau.scenario('nothing', (M) => make(M, []));
  MockTableau.scenario('empty', () => ({ columns: [], data: [], encodings: [] }));
})();
