/* Made-up shop data for previewing Status Cards without Tableau.
 * Open dev/preview.html?scenario=<name>&cfg={...} */
/* global MockTableau */
(function () {
  const S = (M, s) => (s === null ? M.dv('%null%', null, 'Null') : M.dv(s, s, s)); const N = (M, v, t) => (v === null ? M.dv('%null%', null, 'Null') : M.dv(v, v, t ?? v.toLocaleString('en-US')));
  const LIST = [['0. Not sent back', 412], ['1. Waiting for a decision', 64], ['2. Accepted', 188], ['3. Refused by the shop', 97], ['4. Refused by the brand', 41], ['5. Expired', 6], ['6. To be checked', 2]];
  const BASE = LIST.slice(1).map((x) => x[0]);
  const sheet = (M, list, config, nums = [['MIN(Average days)', 1.9, '1.9'], ['MIN(Shop days)', 1.4, '1.4'], ['MIN(Brand days)', 2.6, '2.6']]) => ({
    columns: ['Return Status', 'CNTD(Return ID)', ...nums.map((n) => n[0])], types: ['string', 'int', ...nums.map(() => 'float')], data: list.map(([s, n]) => [S(M, s), N(M, n), ...nums.map((x) => N(M, x[1], x[2]))]),
    encodings: [{ id: 'status', field: M.field('Return Status') }, { id: 'cases', field: M.field('CNTD(Return ID)') }, ...nums.map((n) => ({ id: 'numbers', field: M.field(n[0]) }))], params: [{ name: 'Download Request', value: '' }], config });
  const STORY = { base: BASE, cards: [
    { id: 'a', type: 'panel', title: 'Waiting', members: [BASE[0]], label: 'Waiting in total', sub: 'for a decision', boxesTitle: 'Who still has to answer', boxes: 'Both\nThe shop only\nThe brand only', note: 'split not available yet', color: '#f0a43a' },
    { id: 'b', type: 'number', title: 'Accepted', members: [BASE[1]], votes: '+ Shop accepted\n+ Brand accepted', share: true, shareText: 'share of all returns' },
    { id: 'c', type: 'number', title: 'Refused by the shop', members: [BASE[2]], votes: 'x Shop refused\n? Brand not asked', share: true, shareText: 'share of all returns' },
    { id: 'd', type: 'number', title: 'Refused by the brand', members: [BASE[3]], votes: 'x Brand refused\n? Shop not known', share: true, shareText: 'share of all returns', color: '#a32a35' },
    { id: 'e', type: 'number', title: 'Refused by both', none: true, votes: '? Shop not known\n? Brand not known' },
    { id: 'f', type: 'ring', title: 'At a glance', members: BASE.slice(1, 4), ringText: 'decided', caption: '{part} of {base} returns', stats: [{ label: 'accepted', sub: 'of those decided', members: [BASE[1]], of: BASE.slice(1, 4), color: '#1c9150' }, { kind: 'measure', measure: 'Average days', unit: 'days', label: 'until a decision', sub: 'Shop {Shop days}, brand {Brand days}' }] }] };
  const REST = { base: BASE, cards: [{ id: 'l', type: 'list', title: 'Everything else', rows: '0. Not sent back = asked for a return, kept the item\n5. Expired = no decision in time\n6. To be checked = accepted after the expiry', check: true, checkText: 'every return has a status' }] };
  MockTableau.scenario('returns', (M) => sheet(M, LIST, STORY));
  MockTableau.scenario('plain', (M) => sheet(M, LIST, undefined));
  MockTableau.scenario('rest', (M) => sheet(M, LIST, REST));
  MockTableau.scenario('restLost', (M) => sheet(M, [...LIST, ['Something new', 5], [null, 2]], REST));
  // a card per service: the people, their orders, the share of everybody and how they paid
  const SVC = [['Service 1', 18730, 20504, 15583, 4921], ['Service 2', 905, 972, 690, 282], ['Service 3', 1102, 1284, 822, 462], ['Pickup point', 4218, 4686, 2858, 1828]];
  const NUM = ['SUM(Orders)', 'SUM(Paid by card)', 'SUM(Paid in cash)', 'MIN(All customers)'];
  MockTableau.scenario('services', (M) => ({ columns: ['Service', 'CNTD(Customer)', ...NUM], types: ['string', 'int', 'int', 'int', 'int', 'int'], data: SVC.map((r) => [S(M, r[0]), ...r.slice(1).map((v) => N(M, v)), N(M, 21864)]),
    encodings: [{ id: 'status', field: M.field('Service') }, { id: 'cases', field: M.field('CNTD(Customer)') }, ...NUM.map((n) => ({ id: 'numbers', field: M.field(n) }))],
    config: { edge: false, mark: true, inkNumbers: true, names: { 'Service 1': { color: '#1f2a44' }, 'Service 2': { color: '#7c8db5' }, 'Service 3': { color: '#e8503a' }, 'Pickup point': { color: '#9aa2b3' } },
      cards: SVC.map((r, i) => ({ id: 's' + i, type: 'number', members: [r[0]], sub: 'customers\n{Orders} orders', share: true, shareAs: 'ring', shareOf: 'All customers', shareText: 'of customers', split: [{ measure: 'Paid by card', label: 'Card' }, { measure: 'Paid in cash', label: 'Cash' }] })) } }));
  MockTableau.scenario('few', (M) => sheet(M, [LIST[2]], STORY));
  MockTableau.scenario('noRows', (M) => ({ ...sheet(M, [], STORY) }));
  MockTableau.scenario('empty', () => ({ columns: [], data: [], encodings: [] }));
})();
