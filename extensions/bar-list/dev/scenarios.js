/* Made-up shop data for previewing Bar List Plus without Tableau.
 * Open dev/preview.html?scenario=<name>&cfg={...} */
/* global MockTableau */
(function () {
  const text = (M, v) => M.dv(v, v, v);
  const int = (M, v) => M.dv(v, v, M.fmtInt(v));
  // dims: field names, facts: measure names, rows: [member…, number…]
  function sheet (M, shelves, rows, config) {
    const columns = shelves.map((s) => s[1]);
    const isDim = shelves.map((s) => s[0] === 'category' || s[0] === 'breakdown');
    return { columns, data: rows.map((r) => r.map((v, i) => (isDim[i] ? text(M, v) : int(M, v)))), encodings: shelves.map((s) => ({ id: s[0], field: M.field(s[1]) })), config };
  }
  const STATUS = [['Delivered', 5840, 351200], ['On the way', 1310, 80900], ['Packing', 742, 44100], ['Returned', 388, 25700], ['Cancelled', 214, 11900]];
  const COLORS = { Delivered: '#22a35a', 'On the way': '#2a78d6', Packing: '#f0a43a', Returned: '#8b5fd3', Cancelled: '#e5484d' };
  const NOTES = { Returned: 'Sent back within 30 days, for any reason.' };
  const SHELVES = [['category', 'Order Status'], ['measures', 'SUM(Orders)'], ['measures', 'SUM(Sales)']];
  const LOOK = { colorMode: 'category', memberColors: COLORS, memberNotes: NOTES, thickness: 'custom', barSize: 16, corners: 'rounded', title: 'Orders by status', titleAlign: 'left', info: 'Orders placed this month, by where they are now. Each order is counted once.', calcs: [{ id: 'aov', label: 'Average Order', formula: '[Sales] / [Orders]', format: 'number', decimals: '1' }] };
  MockTableau.scenario('status', (M) => sheet(M, SHELVES, STATUS, LOOK));
  MockTableau.scenario('statusDonut', (M) => sheet(M, SHELVES, STATUS, { ...LOOK, chart: 'donut' }));
  MockTableau.scenario('statusPlain', (M) => sheet(M, SHELVES, STATUS)); // no settings yet
  MockTableau.scenario('orderSize', (M) => sheet(M, [['category', 'Order Size'], ['measures', 'SUM(Orders)']], [['Large', 1290], ['Medium', 3120], ['Small', 4080], ['Extra large', 204]],
    { colorMode: 'category', sort: 'manual', memberOrder: ['Small', 'Medium', 'Large', 'Extra large'], memberColors: { Small: '#b9d3f3', Medium: '#6ba1e0', Large: '#2765b5', 'Extra large': '#123a6e' }, thickness: 'thick', corners: 'slight', titleAlign: 'left' }));
  MockTableau.scenario('regionByStatus', (M) => {
    const rows = []; const share = [0.66, 0.16, 0.09, 0.06, 0.03];
    [['North', 2900], ['South', 1860], ['East', 2240], ['West', 1494]].forEach(([r, n], i) => STATUS.forEach(([s], j) => rows.push([r, s, Math.round(n * (share[j] + (j ? 0.01 : -0.04) * (i % 3)))])));
    return sheet(M, [['category', 'Region'], ['breakdown', 'Order Status'], ['measures', 'SUM(Orders)']], rows, { memberColors: COLORS, breakOrder: STATUS.map((s) => s[0]), thickness: 'thick', corners: 'slight', titleAlign: 'left' });
  });
  MockTableau.scenario('productDrill', (M) => sheet(M, [['category', 'Category'], ['category', 'Product'], ['measures', 'SUM(Orders)'], ['measures', 'SUM(Sales)']], [
    ['Coffee', 'Beans', 1840, 44200], ['Coffee', 'Capsules', 1210, 26600], ['Coffee', 'Instant', 420, 5900],
    ['Tea', 'Green', 960, 14400], ['Tea', 'Black', 880, 11400], ['Tea', 'Herbal', 350, 5600],
    ['Machines', 'Espresso', 310, 93000], ['Machines', 'Filter', 240, 21600],
    ['Accessories', 'Cups', 1130, 16900], ['Accessories', 'Grinders', 280, 19600], ['Unknown', 'Unknown', 74, 1500]], { titleAlign: 'left' }));
  MockTableau.scenario('countries', (M) => sheet(M, [['category', 'Country'], ['measures', 'SUM(Orders)']],
    ['Norway', 'Japan', 'Brazil', 'Kenya', 'Canada', 'Spain', 'Peru', 'India', 'Egypt', 'France', 'Chile', 'Ghana', 'Italy', 'Nepal', 'Qatar', 'Turkey', 'Mexico', 'Poland', 'Greece', 'Latvia', 'Cuba', 'Fiji', 'Malta', 'Oman'].map((n, i) => [n, Math.round(3200 / Math.pow(i + 1, 1.1))])));
  MockTableau.scenario('target', (M) => sheet(M, [['category', 'Region'], ['measures', 'SUM(Orders)'], ['target', 'SUM(Target)']], [['North', 2900, 2700], ['South', 1860, 2100], ['East', 2240, 2200], ['West', 1494, 1800]], { track: 'target', thickness: 'normal' }));
  MockTableau.scenario('withNegative', (M) => sheet(M, [['category', 'Region'], ['measures', 'SUM(Profit)']], [['North', 2900], ['South', -860], ['East', 2240]], { chart: 'donut' }));
  MockTableau.scenario('empty', () => ({ columns: [], data: [], encodings: [] }));
})();
