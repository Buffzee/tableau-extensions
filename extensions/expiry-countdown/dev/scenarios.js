/* Made-up shop data for previewing Expiry Countdown without Tableau.
 * Open dev/preview.html?scenario=<name>&cfg={...} */
/* global MockTableau */
(function () {
  const N = (M, v) => (v === null ? M.dv('%null%', null, 'Null') : M.dv(v, v, String(v)));
  const CFG = { caseName: 'return', lineTitle: 'How long the returns have been waiting' };
  const days = (M, list, config = CFG) => ({ columns: ['Days waited', 'CNTD(Return ID)'], types: ['int', 'int'], data: list.map(([d, n]) => [N(M, d), N(M, n)]), encodings: [{ id: 'days', field: M.field('Days waited') }, { id: 'cases', field: M.field('CNTD(Return ID)') }], config });
  MockTableau.scenario('returns', (M) => days(M, [[0, 9], [1, 14], [2, 21], [3, 17], [4, 3]]));
  MockTableau.scenario('cases', (M) => { const list = []; [[0, 6], [1, 9], [2, 12], [3, 8], [4, 2]].forEach(([d, n]) => { for (let i = 0; i < n; i++) list.push([N(M, d), N(M, 1), M.dv(`R-${1000 + list.length}`, `R-${1000 + list.length}`, `R-${1000 + list.length}`), M.dv(20 + i * 7, 20 + i * 7, `€${20 + i * 7}`)]); });
    return { columns: ['Days waited', 'CNTD(Return ID)', 'Return ID', 'SUM(Value)'], types: ['int', 'int', 'string', 'float'], data: list, encodings: [{ id: 'days', field: M.field('Days waited') }, { id: 'cases', field: M.field('CNTD(Return ID)') }, { id: 'detail', field: M.field('Return ID') }], config: CFG }; });
  MockTableau.scenario('late', (M) => days(M, [[0, 4], [2, 11], [4, 6], [5, 2], [7, 3], [null, 50]]));
  MockTableau.scenario('many', (M) => days(M, [[0, 812], [1, 1540], [2, 960], [3, 2230], [4, 340], [5, 61]]));
  MockTableau.scenario('fourteen', (M) => days(M, Array.from({ length: 12 }, (_, i) => [i, 30 - i * 2]), { ...CFG, expiry: 14, watchFrom: 7, nearFrom: 12 }));
  MockTableau.scenario('one', (M) => days(M, [[1, 1]]));
  MockTableau.scenario('nothing', (M) => days(M, []));
  MockTableau.scenario('empty', () => ({ columns: [], data: [], encodings: [] }));
})();
