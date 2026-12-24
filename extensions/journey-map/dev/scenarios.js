/* Made-up shop data for previewing this extension without Tableau.
 * Open dev/preview.html?scenario=<name>&cfg={...} */
/* global MockTableau */
(function () {
  const S = (M, v) => (v === null ? M.dv('%null%', null, 'Null') : M.dv(v, v, String(v))); const V = (M, v, t) => (v === null ? M.dv('%null%', null, 'Null') : M.dv(v, v, t || v.toLocaleString('en-US')));
  const sheet = (M, columns, types, data, shelves, config) => ({ columns, types, data: data.map((r) => r.map((v, i) => (Array.isArray(v) ? V(M, v[0], v[1]) : types[i] === 'string' ? S(M, v) : V(M, v)))), encodings: Object.entries(shelves).flatMap(([id, list]) => [].concat(list).map((f) => ({ id, field: M.field(f) }))), config });
  const CFG = { firstName: 'Ordered', stations: 'Paid\nPacked\nShipped\nCustoms\nDelivered', endWord: 'delivered', unit: 'order', members: { 'Pick-up': { sub: 'no shipping' }, Local: { sub: '1 van' }, National: { sub: 'hub and van' }, Abroad: { sub: 'hub, plane, customs' } } };
  const ROWS = [['Pick-up', 'Paid', 'Stopped', 12, 9], ['Pick-up', 'Delivered', 'Done', 2888, 2510], ['Local', 'Paid', 'Stopped', 95, 90], ['Local', 'Delivered', 'Done', 4105, 3720], ['National', 'Paid', 'Stopped', 210, 201], ['National', 'Packed', 'Stopped', 330, 322], ['National', 'Shipped', 'Waiting', 150, 149], ['National', 'Delivered', 'Done', 2010, 1902], ['Abroad', 'Paid', 'Stopped', 198, 190], ['Abroad', 'Packed', 'Stopped', 63, 60], ['Abroad', 'Shipped', 'Stopped', 41, 40], ['Abroad', 'Customs', 'Stopped', 166, 160], ['Abroad', 'Customs', 'Waiting', 54, 54], ['Abroad', 'Delivered', 'Done', 378, 361]];
  const make = (M, rows, config = CFG) => sheet(M, ['Delivery', 'Last Step', 'Outcome', 'SUM(Orders)', 'SUM(Items)'], ['string', 'string', 'string', 'int', 'int'], rows, { line: 'Delivery', step: 'Last Step', outcome: 'Outcome', count: 'SUM(Orders)' }, config);
  MockTableau.scenario('orders', (M) => make(M, ROWS));
  MockTableau.scenario('noSetup', (M) => make(M, ROWS, {}));
  MockTableau.scenario('newStep', (M) => make(M, [...ROWS, ['Abroad', 'Lost', 'Stopped', 20, 20]]));
  MockTableau.scenario('one', (M) => sheet(M, ['Last Step', 'CNT(Orders)'], ['string', 'int'], [['Paid', 40], ['Shipped', 25], ['Delivered', 300]], { step: 'Last Step', count: 'CNT(Orders)' }, { ...CFG, stations: 'Paid\nShipped\nDelivered' }));
  MockTableau.scenario('nothing', (M) => make(M, []));
  MockTableau.scenario('empty', () => ({ columns: [], data: [], encodings: [] }));
})();
