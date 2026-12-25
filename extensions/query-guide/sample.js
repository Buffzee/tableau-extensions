/* The sample guide: a made-up shop. A real guide arrives as a style code and is saved in the workbook, never in this folder.
 *
 * id, title, intro          the name of the guide (the ticks of a reviewer are kept under the id)
 * caption, pictureNote      what the numbers in the pictures are; the ones written in a guide do not change with the data
 * liveCaption, liveNote     the same, once numbers were read from the dashboard
 * layout                    the bands of the dashboard from top to bottom, each a list of columns: { width, items }; an item is a card id or a row of ids
 * bases, baseNote           the first lines that many full queries share, and a sentence about them (`word` becomes code)
 * simpleNote, simplePeriods the sentence above a simple query, and what {PERIOD} becomes in it (without it: periods)
 * periods, period, periodName     what {PERIOD} becomes in the queries of a card with "period: true"
 * day                       { label, min, note } shows a date field; the date takes the place of CURRENT_DATE
 * fields                    { table: { field: what it holds } }
 * checks                    [{ title, text, sql }] queries for the whole screen
 * record                    { title, lines, open } what was checked and when, and what was not (optional)
 * cards                     id, group, title, sheet, what, how [], ties [], notes [], proof, rules [[name, text, rule]], rulesTitle,
 *                           select (a name for the list instead of tabs), period,
 *                           picture (see pictures.js), live (which sheet has its numbers, see live.js; they take the place of the ones in the picture), queries [{ name, base: number in bases, own, say, simple, simpleNote, reads: { table: [fields] } }]
 *                           simple (optional) = one SELECT that gives the same number without the shared lines
 */
(function () {
  'use strict';
  const T = 'shop.orders'; const DAYS = 'Today is left out, because the day is not complete.';
  const MONTH = `order_date >= date_trunc('month', CURRENT_DATE - 1)
  AND order_date < CURRENT_DATE`;
  const byMonth = (what) => `SELECT date_trunc('month', order_date)::date AS month,
       ${what}
FROM latest
WHERE order_date < CURRENT_DATE
GROUP BY 1 ORDER BY 1 DESC LIMIT 2;`;
  // without the shared lines: one SELECT, and its last condition keeps the newest version of each order
  const easy = (select, where, tail = '') => `SELECT ${select}
FROM ${T} o
WHERE ${where}
  -- the newest version of each order
  AND NOT EXISTS (SELECT 1 FROM ${T} n
                  WHERE n.order_id = o.order_id AND n.version > o.version)${tail && '\n' + tail};`;
  const NOW = `ordered_at::date
      BETWEEN date_trunc('month', CURRENT_DATE - 1) AND CURRENT_DATE - 1   -- this month, up to yesterday`; const YEAR = `ordered_at >= '2026-01-01' AND ordered_at::date < CURRENT_DATE`;
  const q = (name, fields, own, simple) => ({ name, base: 0, own, simple, reads: { [T]: ['order_id', 'version', 'ordered_at', ...fields] } });
  const online = [310, 342, 335, 360, 402, 455, 431, 352, 348, 371, 390, 420, 470, 462]; const shop = [610, 590, 640, 655, 700, 820, 790, 602, 615, 631, 660, 688, 835, 801]; const both = online.map((x, i) => x + shop[i]);
  window.GuideSample = {
    id: 'sample', title: 'Orders query guide', intro: 'Click a card to see how its number is calculated and the query behind it.',
    caption: 'A made-up shop. The numbers in the picture do not change.', pictureNote: 'Made-up numbers',
    liveCaption: 'Read from the dashboard when you opened this guide, with the filters chosen at that moment. Orders Table is an example.', liveNote: 'Read from the dashboard when you opened this guide.',
    layout: [[{ width: 4, items: [['total', 'customers', 'returns']] }, { width: 3, items: ['channel'] }], [{ width: 1, items: ['weekly'] }, { width: 1, items: ['daily'] }]],
    bases: [`WITH latest AS (
  SELECT DISTINCT ON (order_id)
         order_id, customer_id, channel, amount, is_returned,
         ordered_at::date AS order_date
  FROM ${T}
  WHERE ordered_at >= '2026-01-01'
  ORDER BY order_id, version DESC           -- keep the newest version only
)`],
    simpleNote: 'One SELECT, straight from the table.', simplePeriods: { Daily: 'ordered_at::date', Weekly: "date_trunc('week', ordered_at)::date", Monthly: "date_trunc('month', ordered_at)::date" },
    baseNote: '`latest` is every order of this year, once, from `shop.orders`',
    periods: { Daily: 'order_date', Weekly: "date_trunc('week', order_date)::date", Monthly: "date_trunc('month', order_date)::date" }, period: 'Weekly', periodName: 'Period',
    day: { label: 'Data as of (empty = today)', min: '2026-01-02', note: 'This moves the days back. An order that was returned later still counts as returned.' },
    fields: { [T]: { order_id: 'Number of the order', version: 'Every change adds a version. The highest is the current state', ordered_at: 'When the order was placed', customer_id: 'The customer', channel: 'Online or Shop', amount: 'Value of the order', is_returned: 'True once the order came back' } },
    checks: [{ title: 'One query that returns every number of the screen', text: 'Run it on the day of the last refresh, with all filters on All, and compare it with the dashboard.', sql: `SELECT COUNT(DISTINCT order_id) AS orders,
       COUNT(DISTINCT customer_id) AS customers
FROM ${T}
WHERE ordered_at >= date_trunc('month', CURRENT_DATE - 1)
  AND ordered_at < CURRENT_DATE;` }],
    cards: [
      { id: 'total', group: 'Cards', title: 'Total Orders', sheet: 'Cards', live: { sheet: 'Cards', as: 'kpi', date: 'Order Date', value: 'Orders', change: true }, what: 'How many orders came in this month, up to yesterday.', picture: { kind: 'kpi', title: 'Total Orders', sub: 'This month', value: '15,125', up: '4.1%', last: ['Last month', '14,530'], series: both, color: '#e8503a' },
        how: ['Take every order once, in its newest version.', 'Keep the days before today.', 'Count the orders of each month.'], ties: ['Online + Shop in Orders by Channel'], notes: [DAYS], queries: [q('The number', [], byMonth('COUNT(*) AS orders'), easy('COUNT(*) AS orders', NOW))] },
      { id: 'customers', group: 'Cards', title: 'Customers', sheet: 'Cards', live: { sheet: 'Cards', as: 'kpi', date: 'Order Date', value: 'Customers' }, what: 'How many different customers ordered this month.', picture: { kind: 'kpi', title: 'Customers', sub: 'This month', value: '9,804', up: '2.6%', last: ['Last month', '9,556'], series: both.map((x, i) => x * 0.7 + i * 6), color: '#3a9cc4' },
        how: ['Take every order once, in its newest version.', 'Count each customer_id once per month.'], ties: ['Never higher than Total Orders'], notes: [DAYS, 'Do not add the months: a customer who ordered in both is in both.'], queries: [q('The number', ['customer_id'], byMonth('COUNT(DISTINCT customer_id) AS customers'), easy('COUNT(DISTINCT customer_id) AS customers', NOW))] },
      { id: 'returns', group: 'Cards', title: 'Return Rate', sheet: 'Cards', live: { sheet: 'Cards', as: 'kpi', date: 'Order Date', value: 'Returned', of: 'Orders', words: ['returned', 'orders'], change: true }, what: 'The share of this month’s orders that came back.', picture: { kind: 'kpi', title: 'Return Rate', sub: 'This month', value: '6.2%', down: '0.4 pp', last: ['Last month', '6.6%'], foot: ['938 returned', 'of 15,125 orders'] },
        how: ['Take the orders of this month.', 'Divide the returned ones by all of them.'], ties: ['returned ÷ orders, by hand'], notes: ['It still moves: a recent order can come back later.'], queries: [q('The number', ['is_returned'], byMonth(`COUNT(*) FILTER (WHERE is_returned) AS returned,
       ROUND(100.0 * COUNT(*) FILTER (WHERE is_returned) / COUNT(*), 1) AS return_rate`), easy(`COUNT(*) FILTER (WHERE is_returned) AS returned,
       ROUND(100.0 * COUNT(*) FILTER (WHERE is_returned) / COUNT(*), 1) AS return_rate`, NOW))] },
      { id: 'weekly', group: 'Charts', title: 'Orders Table', sheet: 'Table', period: true, select: 'Row', what: 'The same measures side by side, one column per day, week or month.', picture: { kind: 'table', title: 'Orders Table', head: ['Weekly', '4 May', '11 May', '18 May', '25 May'], rows: [['Orders', 7125, 6980, 7544, 2210], ['Customers', 4810, 4702, 5033, 1604], ['Return rate', 6.8, 6.4, 6.1, null]], unit: { 2: '%' } },
        how: ['Put each order in its period.', 'Each row of the table is one line of the SELECT.'], ties: ['The columns of Orders add up to the total of Daily Orders'], notes: ['The query puts the periods in rows. The dashboard turns them around.'],
        queries: [['Orders', [], 'COUNT(*) AS orders'], ['Customers', ['customer_id'], 'COUNT(DISTINCT customer_id) AS customers']].map((x) => q(x[0], x[1], `SELECT {PERIOD} AS period,
       ${x[2]}
FROM latest
WHERE order_date < CURRENT_DATE
GROUP BY 1 ORDER BY 1;`, easy(`{PERIOD} AS period,
       ${x[2]}`, YEAR, 'GROUP BY 1 ORDER BY 1'))) },
      { id: 'daily', group: 'Charts', title: 'Daily Orders', sheet: 'Daily', live: { sheet: 'Daily', as: 'series', date: 'Order Date', value: 'Orders', groups: [['Shop', '#8e9ab5'], ['Online', '#e8503a']] }, what: 'Orders per day, online and in the shop.', picture: { kind: 'lines', title: 'Daily Orders', legend: [['Online', '#e8503a'], ['Shop', '#8e9ab5']], max: 900, step: 300, points: 14, ticks: [[0, '11 May'], [6, '17 May'], [12.4, '24 May']], lines: [{ color: '#8e9ab5', values: shop, fill: true }, { color: '#e8503a', values: online, fill: true, last: '462' }] },
        how: ['Take every order once.', 'Split by channel, and count per day.'], ties: ['The days of this month add up to Total Orders'], notes: [DAYS], queries: [q('The lines', ['channel'], `SELECT order_date,
       COUNT(*) FILTER (WHERE channel = 'Online') AS online,
       COUNT(*) FILTER (WHERE channel = 'Shop') AS shop
FROM latest
WHERE order_date < CURRENT_DATE
GROUP BY 1 ORDER BY 1;`, easy(`ordered_at::date AS order_date,
       COUNT(*) FILTER (WHERE channel = 'Online') AS online,
       COUNT(*) FILTER (WHERE channel = 'Shop') AS shop`, YEAR, 'GROUP BY 1 ORDER BY 1'))] },
      { id: 'channel', group: 'Charts', title: 'Orders by Channel', sheet: 'Channel', live: { sheet: 'Channel', as: 'bars', value: 'Orders', groups: [['Shop', '#8e9ab5'], ['Online', '#e8503a']] }, what: 'This month’s orders: online, or in the shop.', picture: { kind: 'bars', title: 'Orders by Channel', rows: [['Shop', 1, '#8e9ab5', '9,637 | 63.7%'], ['Online', 0.57, '#e8503a', '5,488 | 36.3%']] },
        how: ['Take the orders of this month.', 'Count each channel, and divide by the total for the percentage.'], ties: ['The bars add up to Total Orders'], notes: [DAYS], rules: [['Online', 'Placed on the website or in the app.', "channel = 'Online'"], ['Shop', 'Placed at a till.', "channel = 'Shop'"]], queries: [q('The bars', ['channel'], `SELECT channel, COUNT(*) AS orders,
       ROUND(100.0 * COUNT(*) / SUM(COUNT(*)) OVER (), 1) AS pct
FROM latest
WHERE ${MONTH}
GROUP BY 1 ORDER BY 2 DESC;`, easy(`channel, COUNT(*) AS orders,
       ROUND(100.0 * COUNT(*) / SUM(COUNT(*)) OVER (), 1) AS pct`, NOW, 'GROUP BY 1 ORDER BY 2 DESC'))] }
    ]
  };
})();
