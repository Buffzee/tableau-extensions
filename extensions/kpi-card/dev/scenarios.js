/* Sample data for previewing KPI Card without Tableau (see shared/dev/mock-tableau.js).
 * The first scenario is the default. Open dev/preview.html?scenario=<name>&cfg={...}
 */
/* global MockTableau */

// made-up shop sales, 1 Jan 2025 – 21 Dec 2026, with info texts filled in (used by the guide pictures)
const SALES_CONFIG = {
  measures: {
    'SUM(Sales)': { label: 'Sales', color: '#2a78d6', info: 'Total value of all orders in the period, before returns.' },
    'SUM(Orders)': { label: 'Orders', color: '#1baf7a', info: 'Number of orders placed. One customer can place more than one order.' },
    'SUM(Profit)': { hidden: true }
  },
  calcs: [
    { id: 'aov', label: 'Avg Order Value', formula: '[Sales] / [Orders]', format: 'number', decimals: '1', color: '#6250d6', info: 'Sales ÷ Orders: how much one order is worth on average.' },
    { id: 'margin', label: 'Profit Margin', formula: '[Profit] / [Sales]', format: 'percent', color: '#eb6834', info: 'Profit ÷ Sales: the share of sales left after costs.\nHigher is better.' }
  ],
  switchPeriods: ['mtd', 'lastmonth', 'ytd']
};
function salesDays (M, regions) {
  const rows = [];
  for (let t = Date.UTC(2025, 0, 1), i = 0; t <= Date.UTC(2026, 11, 21); t += 864e5, i++) {
    const d = new Date(t); const weekend = [5, 6].includes(d.getUTCDay()) ? 1.35 : 1;
    regions.forEach(([name, share], k) => {
      const orders = Math.round((420 + i * 0.45 + Math.sin(i / 24 + 2.6 + k) * 55 + Math.sin(i * 2.1 + k) * 25) * weekend * share);
      const sales = orders * (182 + i * 0.035 + Math.sin(i / 31 + 1.2 + k) * 9);
      const profit = sales * (0.23 + Math.sin(i / 47 + 0.4 + k) * 0.02);
      const r = [M.dv(M.iso(d), d, M.fmtDay(d)), ...[sales, orders, profit].map((v) => M.dv(v, v, M.fmtInt(v)))];
      if (name) r.push(M.dv(name, name, name));
      rows.push(r);
    });
  }
  return rows;
}
const SALES_COLS = ['DAY(Order Date)', 'SUM(Sales)', 'SUM(Orders)', 'SUM(Profit)'];
const salesEnc = (M) => [{ id: 'date', field: M.field(SALES_COLS[0]) }, ...SALES_COLS.slice(1).map((c) => ({ id: 'measures', field: M.field(c) }))];
MockTableau.scenario('sales', (M) => ({ columns: SALES_COLS, data: salesDays(M, [['', 1]]), encodings: salesEnc(M), config: SALES_CONFIG }));
MockTableau.scenario('salesByRegion', (M) => ({
  columns: [...SALES_COLS, 'Region'], data: salesDays(M, [['North', 0.4], ['South', 0.25], ['East', 0.2], ['West', 0.15]]),
  encodings: [...salesEnc(M), { id: 'filters', field: M.field('Region') }], config: SALES_CONFIG
}));

// a shop that opened on 22 Nov: December has no full month to compare with; and open orders split by age
MockTableau.scenario('newShop', (M) => {
  const columns = ['DAY(Order Date)', 'SUM(Orders)', 'SUM(Sales)', 'SUM(Returned)', 'SUM(Open Orders)', 'SUM(Open 0-1 days)', 'SUM(Open 2-3 days)', 'SUM(Open 4+ days)'];
  const data = [];
  for (let t = Date.UTC(2026, 10, 22), i = 0; t <= Date.UTC(2026, 11, 21); t += 864e5, i++) {
    const d = new Date(t); const left = 29 - i;
    const orders = Math.round(760 + i * 9 + Math.sin(i * 1.3) * 60); const sales = orders * (190 + Math.sin(i / 5) * 6); const back = Math.round(orders * (0.052 - i * 0.0004));
    const a = left <= 1 ? 17 : 0; const b = left === 2 || left === 3 ? [14, 13][left - 2] : 0; const c = left >= 4 && left <= 6 ? [6, 3, 2][left - 4] : 0;
    data.push([M.dv(M.iso(d), d, M.fmtDay(d)), ...[orders, sales, back, a + b + c, a, b, c].map((v) => M.dv(v, v, M.fmtInt(v)))]);
  }
  const hide = { hidden: true };
  return {
    columns, data, encodings: [{ id: 'date', field: M.field(columns[0]) }, ...columns.slice(1).map((c) => ({ id: 'measures', field: M.field(c) }))],
    config: {
      partial: 'avg', switchPeriods: ['mtd', 'lastmonth'],
      measures: {
        'SUM(Orders)': { color: '#1baf7a' }, 'SUM(Returned)': hide, 'SUM(Open 0-1 days)': hide, 'SUM(Open 2-3 days)': hide, 'SUM(Open 4+ days)': hide,
        'SUM(Open Orders)': { period: 'total', color: '#f0a43a', chartType: 'parts', info: 'Orders not shipped yet, whatever their order date, split by how long they have waited.', parts: [{ key: 'SUM(Open 0-1 days)', label: '0–1 days', color: '#22a35a' }, { key: 'SUM(Open 2-3 days)', label: '2–3 days', color: '#f0a43a' }, { key: 'SUM(Open 4+ days)', label: '4+ days', color: '#e5484d' }] }
      },
      calcs: [{ id: 'ret', label: 'Return Rate', formula: '[Returned] / [Orders]', format: 'percent', better: 'down', color: '#6250d6' }],
      order: ['m:SUM(Orders)', 'm:SUM(Sales)', 'c:ret', 'm:SUM(Open Orders)']
    }
  };
});

// daily lending data, 1 Nov 2025 – 8 Nov 2026, with Tableau-style formats ("28 Mn", "62.4%")
function loanDays (M, from, to) {
  const mn = (x) => Math.round(x / 1e6).toLocaleString('en-US') + ' Mn';
  const rows = []; let bal = 1800e6;
  for (let t = from, i = 0; t <= to; t += 864e5, i++) {
    const d = new Date(t); const fri = d.getUTCDay() === 5;
    const loans = Math.round((fri ? 45 : 110) + i * 0.12 + Math.sin(i / 5) * 14);
    const size = 255000 + i * 90 + Math.cos(i / 9) * 22000; // average loan size drifts up
    const amt = loans * size;
    bal = bal + amt * 0.35 - 6e6;
    const target = (fri ? 14e6 : 33e6) + i * 25000;
    const appr = 0.6 + Math.sin(i / 17) * 0.04;
    rows.push([M.dv(M.iso(d), d, M.fmtDay(d)), M.dv(amt, amt, mn(amt)), M.dv(loans, loans, M.fmtInt(loans)), M.dv(bal, bal, mn(bal)), M.dv(target, target, mn(target)), M.dv(appr, appr, (appr * 100).toFixed(1) + '%')]);
  }
  return rows;
}
const LOAN_COLS = ['DAY(Disbursement Date)', 'SUM(Loan Amount)', 'CNT(Loans)', 'SUM(Outstanding Balance)', 'SUM(Target Amount)', 'AGG(Approval Rate)'];

MockTableau.scenario('loans', (M) => {
  const data = loanDays(M, Date.UTC(2025, 10, 1), Date.UTC(2026, 10, 8));
  return { columns: LOAN_COLS, data, encodings: [{ id: 'date', field: M.field(LOAN_COLS[0]) }, ...LOAN_COLS.slice(1).map((c) => ({ id: 'measures', field: M.field(c) }))] };
});

MockTableau.scenario('twoMonths', (M) => {
  // short history: sparklines fall back to days
  const data = loanDays(M, Date.UTC(2026, 8, 20), Date.UTC(2026, 10, 8));
  return { columns: LOAN_COLS.slice(0, 3), data: data.map((r) => r.slice(0, 3)), encodings: [{ id: 'date', field: M.field(LOAN_COLS[0]) }, { id: 'measures', field: M.field(LOAN_COLS[1]) }, { id: 'measures', field: M.field(LOAN_COLS[2]) }] };
});

MockTableau.scenario('monthly', (M) => {
  // date at MONTH level: periods become This month / Last month
  const columns = ['MONTH(Disbursement Date)', 'SUM(Loan Amount)', 'CNT(Loans)'];
  const data = M.months(14, Date.UTC(2025, 8, 1)).map((d, i) => {
    const n = 2900 + i * 40; const a = n * (262000 + i * 1500);
    return [M.dv(M.iso(d), d, M.fmtMonth(d)), M.dv(a, a, M.fmtMoney(a)), M.dv(n, n, M.fmtInt(n))];
  });
  return { columns, data, encodings: [{ id: 'date', field: M.field(columns[0]) }, { id: 'measures', field: M.field(columns[1]) }, { id: 'measures', field: M.field(columns[2]) }] };
});

MockTableau.scenario('empty', () => ({ columns: [], data: [], encodings: [] }));

MockTableau.scenario('twoYears', (M) => {
  // two years of history, so YTD can be compared with LYTD
  const data = loanDays(M, Date.UTC(2024, 10, 1), Date.UTC(2026, 10, 8));
  return { columns: LOAN_COLS, data, encodings: [{ id: 'date', field: M.field(LOAN_COLS[0]) }, ...LOAN_COLS.slice(1).map((c) => ({ id: 'measures', field: M.field(c) }))] };
});

MockTableau.scenario('funnel', (M) => {
  // lending funnel per day (like Initiated / Submitted / Approved / Disbursed cards)
  const columns = ['DAY(Created Date)', 'CNT(Initiated)', 'CNT(Submitted)', 'CNT(Approved)', 'CNT(Disbursed)'];
  const data = [];
  for (let t = Date.UTC(2026, 0, 6), i = 0; t <= Date.UTC(2026, 10, 8); t += 864e5, i++) {
    const d = new Date(t);
    const spike = i >= 218 && i <= 222 ? 6 - Math.abs(220 - i) * 2 : 1;
    const base = (300 + i * 7 + Math.abs(Math.sin(i * 1.7)) * 900) * spike;
    const ini = Math.round(base); const sub = Math.round(ini * 0.19); const app = Math.round(sub * (0.8 + 0.1 * Math.sin(i / 40))); const dis = Math.round(app * (0.18 + i * 0.0012));
    data.push([M.dv(M.iso(d), d, M.fmtDay(d)), ...[ini, sub, app, dis].map((v) => M.dv(v, v, M.fmtInt(v)))]);
  }
  return { columns, data, encodings: [{ id: 'date', field: M.field(columns[0]) }, ...columns.slice(1).map((c) => ({ id: 'measures', field: M.field(c) }))] };
});

MockTableau.scenario('dateLevel', (M) => {
  // like a Tableau calc: DATETRUNC([Date Level] parameter, [Disbursement Date]) on the Date shelf
  const level = String(M.param('Date Level', 'Day')).toLowerCase();
  const trunc = (d) => {
    const y = d.getUTCFullYear(); const m = d.getUTCMonth();
    if (level === 'month') return new Date(Date.UTC(y, m, 1));
    if (level === 'quarter') return new Date(Date.UTC(y, m - (m % 3), 1));
    if (level === 'year') return new Date(Date.UTC(y, 0, 1));
    return d;
  };
  const byKey = new Map();
  loanDays(M, Date.UTC(2025, 0, 1), Date.UTC(2026, 10, 8)).forEach((r) => {
    const d = trunc(r[0].nativeValue); const k = +d;
    const o = byKey.get(k) || { d, a: 0, n: 0 };
    o.a += r[1].value; o.n += r[2].value; byKey.set(k, o);
  });
  const mn = (x) => Math.round(x / 1e6).toLocaleString('en-US') + ' Mn';
  const columns = ['Date by Level', 'SUM(Loan Amount)', 'CNT(Loans)'];
  const data = [...byKey.values()].map((o) => [M.dv(M.iso(o.d), o.d, M.fmtDay(o.d)), M.dv(o.a, o.a, mn(o.a)), M.dv(o.n, o.n, M.fmtInt(o.n))]);
  return { columns, data, params: [{ name: 'Date Level', value: 'Day' }], encodings: [{ id: 'date', field: M.field(columns[0]) }, { id: 'measures', field: M.field(columns[1]) }, { id: 'measures', field: M.field(columns[2]) }] };
});

// two wide cards for a summary page: the trend beside the number, the parts at the bottom
MockTableau.scenario('summary', (M) => {
  const columns = ['DAY(Order Date)', 'SUM(Customers)', 'SUM(Orders)', 'SUM(Ordered once)', 'SUM(Ordered again)', 'SUM(Web shop)', 'SUM(Store)'];
  const data = [];
  for (let t = Date.UTC(2026, 10, 22), i = 0; t <= Date.UTC(2026, 11, 21); t += 864e5, i++) {
    const d = new Date(t); const orders = Math.round(420 + 660 * Math.exp(-Math.pow((i - 4) / 3.4, 2)) + 260 * Math.exp(-i / 11) + Math.sin(i * 1.7) * 24);
    const people = Math.round(orders * (0.9 - i * 0.0025)); const once = Math.round(people * 0.86); const web = Math.round(orders * (0.82 - i * 0.002));
    data.push([M.dv(M.iso(d), d, M.fmtDay(d)), ...[people, orders, once, people - once, web, orders - web].map((v) => M.dv(v, v, M.fmtInt(v)))]);
  }
  const hide = { hidden: true };
  const wide = { chartPlace: 'side', sparkNote: true, foot: true, partsShow: 'share' };
  return {
    columns, data, encodings: [{ id: 'date', field: M.field(columns[0]) }, ...columns.slice(1).map((c) => ({ id: 'measures', field: M.field(c) }))],
    config: {
      period: 'total', switcher: false, secondary: false, showRange: false, statusIcon: false, sparkline: 'days', cardAccent: 'mark', valueWeight: '800', labelSize: 14, detailSize: 12,
      measures: {
        'SUM(Customers)': { ...wide, label: 'Customers who ordered', color: '#e8503a', numberTint: true, sub: 'each customer counted once', sparkText: 'daily since the opening', partsTitle: 'Came back?', parts: [{ key: 'SUM(Ordered once)', label: 'Ordered once', color: '#e8503a' }, { key: 'SUM(Ordered again)', label: 'Ordered again', color: '#f4a492' }] },
        'SUM(Orders)': { ...wide, label: 'Orders', color: '#1f2a44', sub: '{[Orders] / [Customers]} orders per customer', sparkText: 'daily since the opening', partsTitle: 'Where', parts: [{ key: 'SUM(Web shop)', label: 'Web shop', color: '#8e9ab5' }, { key: 'SUM(Store)', label: 'Store', color: '#e8503a' }] },
        'SUM(Ordered once)': hide, 'SUM(Ordered again)': hide, 'SUM(Web shop)': hide, 'SUM(Store)': hide
      }
    }
  };
});

// Why? beside every change: December so far against the nine days of November (the same made-up shop as the Why? extension)
MockTableau.scenario('why', (M) => {
  const S = {"o":[1002,1068,1074,1011,940,922,978,1052,1077,793,734,710,734,794,829,806,751,710,721,781,825,824,770,715,712,762,817,825,788],"r":[820,875,880,829,771,756,800,862,883,591,548,530,548,592,617,601,560,530,538,582,614,613,572,533,531,566,607,614,586],"l":[120,128,128,121,114,112,117,126,128,97,88,86,88,97,99,98,88,86,88,96,99,99,93,86,86,93,99,99,97],"a":[37,0,0,0,0,0,0,39,0,0,0,0,0,0,29,0,0,0,0,0,0,29,0,0,0,0,0,0,29],"d":[110,0,0,0,0,0,0,116,0,0,0,0,0,0,92,0,0,0,0,0,0,92,0,0,0,0,0,0,90]};
  const columns = ['DAY(Order Date)', 'SUM(Orders)', 'SUM(Repeat Orders)', 'SUM(Large Orders)', 'SUM(Refunds Approved)', 'SUM(Refunds Decided)'];
  const data = S.o.map((v, i) => { const d = new Date(Date.UTC(2026, 10, 22 + i)); return [M.dv(M.iso(d), d, M.fmtDay(d)), ...[v, S.r[i], S.l[i], S.a[i], S.d[i]].map((x) => M.dv(x, x, M.fmtInt(x)))]; });
  return {
    columns, data, params: [{ name: 'Why Request', value: '' }], encodings: [{ id: 'date', field: M.field(columns[0]) }, ...columns.slice(1).map((c) => ({ id: 'measures', field: M.field(c) }))],
    config: {
      period: 'mtd', partial: 'avg', switcher: false, secondary: false, sparkline: 'days', whyBtn: true,
      measures: { 'SUM(Orders)': { color: '#1f2a44' }, 'SUM(Repeat Orders)': { color: '#8e9ab5' }, 'SUM(Large Orders)': { color: '#2f9fd0' }, 'SUM(Refunds Approved)': { hidden: true }, 'SUM(Refunds Decided)': { hidden: true } },
      calcs: [{ id: 'c1', label: 'Refund Approval Rate', formula: '[Refunds Approved] / [Refunds Decided]', format: 'percent', decimals: 1, color: '#e8503a' }]
    }
  };
});
