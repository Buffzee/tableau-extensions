/* Made-up shop data for previewing this extension without Tableau.
 * Open dev/preview.html?scenario=<name>&cfg={...} */
/* global MockTableau */
(function () {
  const S = (M, v) => (v === null ? M.dv('%null%', null, 'Null') : M.dv(v, v, String(v))); const V = (M, v, t) => (v === null ? M.dv('%null%', null, 'Null') : M.dv(v, v, t || v.toLocaleString('en-US')));
  const sheet = (M, columns, types, data, shelves, config) => ({ columns, types, data: data.map((r) => r.map((v, i) => (Array.isArray(v) ? V(M, v[0], v[1]) : types[i] === 'string' ? S(M, v) : V(M, v)))), encodings: Object.entries(shelves).flatMap(([id, list]) => [].concat(list).map((f) => ({ id, field: M.field(f) }))), config });
  const CFG = { unit: 'visitor', members: { Visitors: { sub: 'opened the shop' }, Carts: { sub: 'put something in', link: '{share} fill a cart' }, Orders: { sub: 'paid', link: '{share} pay' }, 'Typical Days': { name: 'until they order' }, Coupon: { name: 'use a coupon' }, 'Top Product': { name: 'most ordered' } } };
  const make = (M, v, config = CFG) => sheet(M, ['SUM(Visitors)', 'SUM(Carts)', 'SUM(Orders)', 'AGG(Typical Days)', 'AGG(Coupon)', 'ATTR(Top Product)'], ['int', 'int', 'int', 'float', 'float', 'string'], v ? [v] : [], { steps: ['SUM(Visitors)', 'SUM(Carts)', 'SUM(Orders)'], facts: ['AGG(Typical Days)', 'AGG(Coupon)', 'ATTR(Top Product)'] }, config);
  MockTableau.scenario('shop', (M) => make(M, [31400, 11200, 8100, [1.5, '1.50000'], [0.64, '64%'], 'Lamps']));
  MockTableau.scenario('tiny', (M) => make(M, [31400, 420, 12, [1, '1'], [0.64, '64%'], 'Lamps']));
  MockTableau.scenario('five', (M) => sheet(M, ['SUM(Seen)', 'SUM(Clicked)', 'SUM(Added)', 'SUM(Paid)', 'SUM(Kept)'], ['int', 'int', 'int', 'int', 'int'], [[90000, 41000, 22000, 9000, 8500]], { steps: ['SUM(Seen)', 'SUM(Clicked)', 'SUM(Added)', 'SUM(Paid)', 'SUM(Kept)'] }, {}));
  MockTableau.scenario('nothing', (M) => make(M, null));
  MockTableau.scenario('empty', () => ({ columns: [], data: [], encodings: [] }));
})();
