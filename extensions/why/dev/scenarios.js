/* A made-up shop: every day since 22 November, small groups by type, size, region and gift wrap. Returning customers order less and
 * less, new ones more. The data sheet answers the request in the parameter, like the calculations on a real one do.
 * Open dev/preview.html?w=260&h=48 */
/* global MockTableau */
(function () {
  const dv = (value) => (value === null ? { value: '%null%', nativeValue: null, formattedValue: 'Null' } : { value, nativeValue: value, formattedValue: String(value) }); const day = (i) => new Date(Date.UTC(2026, 10, 22 + i)).toISOString().slice(0, 10);
  const TYPE = [['Repeat', 820, 0.72], ['First', 180, 1.12]]; const SIZE = [['Small', 0.55], ['Medium', 0.33], ['Large', 0.12]]; const REGION = [['North', 0.42, 0.9], ['South', 0.2, 1.05], ['East', 0.15, 1], ['West', 0.13, 1.02], [null, 0.1, 1]];
  function facts (keep = () => true) {
    const out = []; for (let i = 0; i < 29; i++) { const late = i > 8 ? 1 : 0; TYPE.forEach(([t, n, f]) => SIZE.forEach(([s, q]) => REGION.forEach(([r, w, g]) => { [0.3, 0.7].forEach((h, k) => {
      if (s !== 'Large' && k) return; const x = Math.round(n * q * w * (s === 'Large' ? h : 1) * (late ? f * g : 1) * (1 + 0.08 * Math.sin(i))); const dec = i % 7 === 0 && s === 'Large' ? Math.round(x * 0.9) : 0;
      const row = { day: day(i), t, s, r, w: s === 'Large' ? (k ? 'No' : 'Yes') : null, x, dec, app: Math.round(dec * (late ? 0.3 : 0.34)) }; if (keep(row)) out.push(row); }); }))); } return out;
  }
  const col = (fieldName, dataType) => ({ fieldName, dataType });
  const sheet = (list) => (v) => {
    const key = String(v['Why Request'] || ''); const [, a, b, c, d] = key.split('|'); const sum = new Map();
    list.forEach((f) => { const p = f.day >= a && f.day <= b ? 'now' : f.day >= c && f.day <= d ? 'before' : ''; if (!p) return; const k = JSON.stringify([p, f.t, f.s, f.r, f.w]); const m = sum.get(k) || [0, 0, 0]; m[0] += f.x; m[1] += f.app; m[2] += f.dec; sum.set(k, m); });
    return { columns: [col('Why Key', 'string'), col('Why Period', 'string'), col('Order Type', 'string'), col('Order Size', 'string'), col('Region', 'string'), col('Gift Wrap', 'string'), col('SUM(Orders)', 'float'), col('AGG(Refunds Approved)', 'int'), col('SUM(Refunds Decided)', 'int')],
      rows: [...sum].map(([k, m]) => [dv(key), ...JSON.parse(k).map(dv), { value: String(m[0]), nativeValue: null, formattedValue: String(m[0]) }, dv(m[1]), dv(m[2])]) }; // a decimal that arrives as text
  };
  const daily = (list) => { const sum = new Map(); list.forEach((f) => { const k = f.day + '|' + f.t; sum.set(k, (sum.get(k) || 0) + f.x); }); return { columns: [col('DAY(Order Date)', 'date'), col('Order Type', 'string'), col('SUM(Orders)', 'int')], rows: [...sum].map(([k, x]) => { const [d, t] = k.split('|'); return [{ value: d + ' 00:00:00', nativeValue: new Date(d), formattedValue: d }, dv(t), dv(x)]; }) }; };
  const make = (list, config = {}, value = '') => () => ({ params: [{ name: 'Why Request', value }], config, dashboard: { sheets: ['Daily Orders', 'Why Data'], filters: [], data: { 'Daily Orders': daily(list), 'Why Data': sheet(list) } } });
  const all = facts(); window.__whyFacts = facts;
  MockTableau.scenario('a shop', make(all));
  MockTableau.scenario('starts in Arabic', make(all, { firstLang: 'ar' }));
  MockTableau.scenario('with a note from the team', make(all, { notes: { Orders: { en: 'The voucher for returning customers ended on 30 November.', ar: 'انتهى كوبون العملاء الحاليين يوم 30 نوفمبر.' } } }));
  MockTableau.scenario('filtered to one region', make(facts((f) => f.r === 'North')));
  MockTableau.scenario('nothing for these filters', () => { const s = make(all)(); s.dashboard.data['Why Data'] = sheet([]); return s; });
  MockTableau.scenario('no parameter', () => ({ ...make(all)(), params: [] }));
  MockTableau.scenario('no data sheet', make(all, { dataSheet: 'Something else' }));
  MockTableau.scenario('icon only', make(all, { iconOnly: true }));
})();
