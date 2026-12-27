/* A made-up shop dashboard for previewing the Filter Bar without Tableau.
 * Open dev/preview.html?scenario=<name>&w=1700&h=104&cfg={...} */
/* global MockTableau */
(function () {
  const SHEETS = ['Order cards', 'Open orders', 'Orders by day', 'Orders by city', 'Channels', 'Delivery', 'Top products'];
  const ALL = SHEETS; const NO_OPEN = SHEETS.filter((s) => s !== 'Open orders');
  const CITIES = ['Amsterdam', 'Athens', 'Barcelona', 'Berlin', 'Brussels', 'Budapest', 'Cairo', 'Copenhagen', 'Dublin', 'Hamburg', 'Helsinki', 'Istanbul', 'Krakow', 'Lisbon', 'London', 'Lyon', 'Madrid', 'Marseille', 'Milan', 'Munich', 'Naples', 'Oslo', 'Paris', 'Porto', 'Prague', 'Riga', 'Rome', 'Rotterdam', 'Seville', 'Sofia', 'Stockholm', 'Turin', 'Valencia', 'Vienna', 'Vilnius', 'Warsaw', 'Zagreb', 'Zurich', null];
  const SHOP = [
    { field: 'Order Date', type: 'range', domain: ['2026-03-04', '2026-06-21'], sheets: NO_OPEN },
    { field: 'Channel', domain: ['Online', 'Shop', 'Phone', 'Partner'], sheets: ALL },
    { field: 'City', domain: CITIES, sheets: ALL },
    { field: 'Order Status', domain: ['New', 'Paid', 'Packed', 'Sent', 'Delivered', 'Returned', 'Cancelled'], sheets: ALL },
    { field: 'Payment', domain: ['Card', 'Cash', 'Bank transfer', 'Voucher'], sheets: ALL },
    { field: 'Order Value', type: 'range', domain: [5, 940], sheets: ALL },
    { field: 'Age Group', domain: ['Under 18', '18-24', '25-34', '35-44', '45-54', '55+'], sheets: ALL },
    { field: 'Customer Type', domain: ['New customer', 'Returning', 'Member'], sheets: ALL },
    { field: 'Days Waiting', type: 'range', domain: [0, 9], sheets: ALL },
    { field: 'Season', domain: ['Winter', 'Spring', 'Summer', 'Autumn'], sheets: ALL },
    { field: 'Gift', domain: [{ value: true, text: 'Yes' }, { value: false, text: 'No' }], sheets: ALL }
  ];
  const kind = (f) => (f.type !== 'range' ? 'list' : typeof f.domain[0] === 'string' ? 'dates' : 'numbers');
  const item = (f, more = {}) => ({ field: f.field, kind: kind(f), leads: [f.sheets[0]], sheets: f.sheets, ...more });
  const cfg = (list, more = {}) => ({ items: list.map((f) => item(f)), ...more });

  MockTableau.scenario('shop', () => ({ dashboard: { sheets: SHEETS, filters: SHOP }, config: cfg(SHOP) }));
  MockTableau.scenario('few filters', () => ({ dashboard: { sheets: SHEETS, filters: SHOP }, config: cfg(SHOP.slice(0, 4)) }));
  MockTableau.scenario('already filtered', () => {
    const fs = SHOP.map((f) => ({ ...f })); fs[0].applied = ['2026-06-01', '2026-06-21']; fs[1].applied = ['Online']; fs[2].applied = ['Cairo', 'Paris', 'Rome']; fs[3].applied = ['Cancelled', 'Returned']; fs[3].exclude = true;
    return { dashboard: { sheets: SHEETS, filters: fs }, config: cfg(fs) };
  });
  MockTableau.scenario('not set up yet', () => ({ dashboard: { sheets: SHEETS, filters: [...SHOP, { field: 'Ship Date', type: 'relative-date', sheets: ['Delivery'] }] } }));
  MockTableau.scenario('no filters', () => ({ dashboard: { sheets: ['Order cards'], filters: [] } }));
  // a list parameter as a drop-down and a text parameter as a box to type in
  const PARAMS = [{ name: 'Show Orders', value: 'Above 100', list: ['Above 100', 'All orders', 'Up to 50', '51 to 100'] }, { name: 'Order ID', value: '' }];
  MockTableau.scenario('with parameters', () => ({ dashboard: { sheets: SHEETS, filters: SHOP }, params: PARAMS, config: { items: [item(SHOP[1]), item(SHOP[2]), { field: 'Show Orders', param: true, kind: 'choice', home: 'Above 100', label: 'Order value' }, { field: 'Order ID', param: true, kind: 'text', hint: 'Paste an order ID, then Enter' }] } }));
  // the date filter is linked on some sheets, and one sheet has its own
  MockTableau.scenario('own date on one sheet', () => {
    const fs = [{ ...SHOP[0], sheets: ['Order cards', 'Orders by day', 'Channels'] }, { ...SHOP[0], sheets: ['Orders by city'] }, SHOP[1]];
    return { dashboard: { sheets: SHEETS, filters: fs }, config: cfg([fs[0], fs[2]]) };
  });
  MockTableau.scenario('a sheet was renamed', () => ({ dashboard: { sheets: SHEETS, filters: SHOP }, config: { items: [item(SHOP[1]), { ...item(SHOP[2]), leads: ['Old name'], sheets: ['Old name'] }] } }));
})();
