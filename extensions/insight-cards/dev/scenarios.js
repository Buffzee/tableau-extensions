/* Made-up shop data for previewing Insight Cards without Tableau.
 * Open dev/preview.html?scenario=<name>&cfg={...} */
/* global MockTableau */
(function () {
  const SHOP = [
    'Online is 62% of the 48.2K orders this month. The shops took 18.3K themselves.',
    '38% of the visitors left before paying (912 of 2,400 since Monday).',
    '91.5% of the parcels arrived on time. Paris made 64% of the late ones.',
    '27 returns are waiting now, 4 of them for 3+ days. A refund is due within 14 calendar days.'
  ];
  const LOOK = {
    info: 'The four things worth knowing about the shop today. The numbers follow the filters of the dashboard.',
    items: {
      'Insight 1': { title: 'Online leads', icon: 'shopping-cart', color: '#e8503a' },
      'Insight 2': { title: 'Lost at the checkout', icon: 'filter-x', color: '#7c5cd6' },
      'Insight 3': { title: 'Delivered on time', icon: 'truck', color: '#22a35a' },
      'Insight 4': { title: 'Returns waiting', icon: 'hourglass', color: '#f0a43a', note: 'A return waits until the shop has checked the parcel.', rule: { src: 't1', op: 'gt', v: '0', color: '#e5484d', text: 'Needs attention' } }
    }
  };
  // texts = one value per calculation; nums = [name, value, text]
  function sheet (M, texts, { nums = [], config, name = (i) => `AGG(Insight ${i + 1})` } = {}) {
    const t = (s) => (s === null ? M.dv('%null%', null, 'Null') : M.dv(s, s, s));
    return { columns: [...texts.map((x, i) => name(i)), ...nums.map((n) => n[0])], types: [...texts.map(() => 'string'), ...nums.map(() => 'float')], data: [[...texts.map(t), ...nums.map((n) => (n[1] === null ? M.dv('%null%', null, 'Null') : M.dv(n[1], n[1], n[2])))]],
      encodings: [...texts.map((x, i) => ({ id: 'insights', field: M.field(name(i)) })), ...nums.map((n) => ({ id: 'numbers', field: M.field(n[0]) }))], config };
  }
  const NUMS = [['SUM(Orders)', 48210, '48,210'], ['SUM(Target)', 60000, '60,000'], ['AGG(On-time Rate)', 0.915, '91.5%'], ['SUM(Waiting Returns)', 27, '27']];
  MockTableau.scenario('shop', (M) => sheet(M, SHOP, { config: LOOK }));
  MockTableau.scenario('plain', (M) => sheet(M, SHOP));
  MockTableau.scenario('withNumbers', (M) => sheet(M, SHOP, { nums: NUMS, config: { ...LOOK, items: { ...LOOK.items, 'Insight 1': { title: 'Orders against the target', icon: 'target', color: '#e8503a', viz: 'bar', from: 'Orders', of: 'Target' } } } }));
  MockTableau.scenario('written', (M) => sheet(M, [], { nums: NUMS, config: { custom: [{ id: 'w1', text: 'Orders | We have **{Orders}** orders, the target is **{Target}**.' }, { id: 'w2', text: '{On-time Rate} of the parcels arrived on time.' }] } }));
  MockTableau.scenario('one', (M) => sheet(M, SHOP.slice(0, 1)));
  MockTableau.scenario('seven', (M) => sheet(M, [...SHOP, 'Sales grew 12% to $1.2M, the best month since the opening.', 'Gift cards | 1,250 were sold, half of them in the last week.', 'Customers gave the shop 4.6 stars on average.']));
  MockTableau.scenario('oneEmpty', (M) => sheet(M, [SHOP[0], null, '', SHOP[3]]));
  MockTableau.scenario('byCity', (M) => ({ columns: ['City Note'], types: ['string'], data: ['Paris sold 12.4K, 31% of all orders.', 'Lyon sold 7.9K, 20% of all orders.', 'Nice sold 5.1K, 13% of all orders.'].map((s) => [M.dv(s, s, s)]), encodings: [{ id: 'insights', field: M.field('City Note') }] }));
  MockTableau.scenario('arabic', (M) => sheet(M, ['المتجر الإلكتروني | 62% من الطلبات هذا الشهر من الموقع (29,890 من 48,210).', 'المرتجعات | 27 طلب مرتجع في الانتظار الآن.'], { config: { title: 'أهم النقاط' } }));
  MockTableau.scenario('long', (M) => sheet(M, SHOP.map((s) => `${s} ${s} ${s}`), { config: LOOK }));
  MockTableau.scenario('empty', () => ({ columns: [], data: [], encodings: [] }));
})();
