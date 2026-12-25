/* The button on a dashboard of a made-up shop. Open dev/preview.html?w=230&h=44&cfg={"look":"soft"} */
/* global MockTableau */
(function () {
  document.write('<script src="./sample.js"><\/script>'); // the guide of the scenario "live numbers"
  const dashboard = { sheets: ['Orders'], filters: [] };
  MockTableau.scenario('sample guide', () => ({ dashboard }));
  // the same guide, with its numbers read from the sheets: two months of orders up to 25 May
  const days = Array.from({ length: 55 }, (_, i) => { const day = new Date(Date.UTC(2026, 3, 1 + i)); const busy = [5, 6].includes(day.getUTCDay()) ? 1.3 : 1; return { day: day.toISOString().slice(0, 10), online: Math.round((330 + i * 2 + 25 * Math.sin(i)) * busy), shop: Math.round((640 + 30 * Math.cos(i * 1.7)) * busy) }; });
  const col = (fieldName, dataType) => ({ fieldName, dataType }); const n = { online: 0, shop: 0 }; days.slice(30).forEach((d) => { n.online += d.online; n.shop += d.shop; });
  const data = (M) => ({
    Cards: { columns: [col('DAY(Order Date)', 'date'), col('SUM(Orders)', 'int'), col('SUM(Customers)', 'int'), col('SUM(Returned)', 'int')], rows: days.map((d) => { const all = d.online + d.shop; return [d.day, all, Math.round(all * 0.7), Math.round(all * 0.062)].map((x) => M.dv(x, x, String(x))); }) },
    Daily: { columns: [col('DAY(Order Date)', 'date'), col('Channel', 'string'), col('SUM(Orders)', 'int')], rows: days.flatMap((d) => [[d.day, 'Online', d.online], [d.day, 'Shop', d.shop]]).map((r) => r.map((x) => M.dv(x, x, String(x)))) },
    Channel: { columns: [col('Channel', 'string'), col('SUM(Orders)', 'int')], rows: [['Online', n.online], ['Shop', n.shop]].map((r) => r.map((x) => M.dv(x, x, String(x)))) }
  });
  MockTableau.scenario('live numbers', (M) => ({ config: { guide: window.GuideSample }, dashboard: { sheets: ['Cards', 'Daily', 'Channel'], filters: [], data: data(M) } }));
  MockTableau.scenario('navy', () => ({ dashboard, config: { look: 'solid' } }));
  MockTableau.scenario('icon only', () => ({ dashboard, config: { iconOnly: true } }));
  MockTableau.scenario('smaller window', () => ({ dashboard, config: { windowSize: 'medium' } }));
})();
