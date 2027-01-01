/* Buyers of a made-up shop who asked for credit. The last hours move with the clock, so the preview always has days left.
 * Open dev/preview.html?w=447&h=150 */
/* global MockTableau */
(function () {
  const NULL = { value: '%null%', nativeValue: null, formattedValue: 'Null' }; const p2 = (n) => String(n).padStart(2, '0'); const dv = (v) => (v === null ? NULL : { value: v, nativeValue: v, formattedValue: String(v) }); const dec = (v) => (v === null ? NULL : { value: String(v), nativeValue: null, formattedValue: String(v) }); // a decimal that arrives as text
  const at = (h) => { const d = new Date(Date.now() + h * 36e5); return { value: `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}:00`, nativeValue: d, formattedValue: 'x' }; };
  // buyer, asked, hours left, usual spend, orders a month, years, paid on time, last month, sudden
  const ROWS = [
    ['Oak & Sons', 60000, 20, 32000, 22, 6, 99, 31800, false], ['Blue Harbor', 45000, 71, 24500, 4, 1, 80, 46000, false], ['Corner Bakery', 9000, 120, 1900, 26, 8, 98, 2100, false], ['Hill Street Cafe', 5000, 52, 800, 12, 4, 90, 700, false],
    ['Tiny Kiosk', 30000, 15, 40, 1, 0, 40, 10, false], ['Red Door', 20000, 90, 900, 3, 1, 70, 1000, false], ['Paper Plane', 15000, 140, 0, 0, 1, 0, 0, false], ['New Leaf', 25000, 160, null, null, 0, null, 18000, true], ['Lamp Works', 12000, 60, 2100, 5, 2, 88, 1900, false], ['Fern & Co', 40000, 33, 300, 2, 0, 65, 300, false], ['Two Rivers', 18000, 100, 6000, 9, 1, 91, 6200, false], ['Old Mill', 8000, 130, 700, 2, 5, 60, 700, false]];
  const FACTS = { 'Oak & Sons': ['Portland', '2020-03-14', 3], 'Blue Harbor': ['Seattle', '2025-06-02', 1], 'Hill Street Cafe': ['Boise', '2022-01-20', 1], 'Corner Bakery': ['Portland', '2018-09-05', 2] }; const factsOf = (r) => { const f = FACTS[r[0]] || [null, null, null]; return [dv(f[0]), dv(f[1]), dv(f[2])]; };
  const col = (fieldName, dataType) => ({ fieldName, dataType }); const COLS = [col('Buyer', 'string'), col('SUM(Credit Asked)', 'int'), col('Answer By', 'date-time'), col('SUM(Usual Spend)', 'float'), col('SUM(Orders A Month)', 'int'), col('AVG(Years With Us)', 'int'), col('paid_on_time', 'float'), col('SUM(Spend Last Month)', 'float'), col('Sudden Spend', 'bool'), col('Refreshed', 'date-time'), col('City', 'string'), col('First Order', 'date'), col('SUM(Shops)', 'int'), col('Lapsed On', 'date-time'), col('Asked Again', 'bool'), col('Agreed Late', 'bool'), col('Request No', 'int')];
  // buyers whose request ran out of time: the same columns, then hours since, asked again, agreed late
  const OLD = [['Maple Goods', 80000, -240, 41000, 9, 4, 97, 39000, false, 72, false, false], ['North Pier', 30000, -400, 22000, 5, 2, 91, 21000, false, 216, true, false], ['Green Gate', 22000, -560, 3000, 14, 7, 99, 2800, false, 384, false, true], ['Small Stall', 6000, -300, 200, 1, 0, 50, 90, false, 120, false, false]];
  const line = (r) => [dv(r[0]), dv(r[1]), at(r[2]), dec(r[3]), dv(r[4]), dv(r[5]), dec(r[6]), dec(r[7]), dv(r[8]), at(-3), ...factsOf(r), ...(r.length > 9 ? [at(-r[9]), dv(r[10]), dv(r[11])] : [NULL, dv(false), dv(false)]), dv(1000 + [...ROWS, ...OLD].findIndex((x) => x[0] === r[0]))];
  const make = (rows, config = {}, cols = COLS, old = OLD) => () => ({ config, dashboard: { sheets: ['Open Requests', 'Take Care Data'], filters: [], data: { 'Take Care Data': { columns: cols, rows: [...rows, ...old].map((r) => line(r).slice(0, cols.length)) } } } });
  MockTableau.scenario('a shop', make(ROWS));
  const PEOPLE = [{ name: 'Sam', link: 'https://example.slack.com/team/U0000001', say: 'Can you follow this one up with the credit team?' }, { name: 'Noor', link: 'https://example.slack.com/team/U0000002' }];
  MockTableau.scenario('with message buttons', make(ROWS, { people: PEOPLE, shareLink: 'https://example.com/dashboard' }));
  MockTableau.scenario('starts in Arabic', make(ROWS, { firstLang: 'ar' }));
  MockTableau.scenario('nobody valuable', make(ROWS.slice(4, 10)));
  MockTableau.scenario('nothing waiting', make([], {}, COLS, []));
  MockTableau.scenario('one list only', make(ROWS, {}, COLS.slice(0, 13), []));
  MockTableau.scenario('no expired request', make(ROWS, {}, COLS, []));
  MockTableau.scenario('some ended since the refresh', make(ROWS.map((r, i) => (i < 2 ? [r[0], r[1], -2, ...r.slice(3)] : r))));
  MockTableau.scenario('one customer, two requests', make([ROWS[0], [...ROWS[0].slice(0, 2), 50, ...ROWS[0].slice(3)], ROWS[4]]));
  MockTableau.scenario('no data sheet', make(ROWS, { dataSheet: 'Something else' }));
  MockTableau.scenario('a field is missing', make(ROWS, {}, COLS.map((c, i) => (i === 2 ? col('Other', 'date') : c))));
  MockTableau.scenario('soft', make(ROWS, { look: 'soft' }));
  MockTableau.scenario('outline', make(ROWS, { look: 'outline' }));
})();
