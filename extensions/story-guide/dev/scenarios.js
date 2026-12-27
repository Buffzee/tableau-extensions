/* The button on an empty dashboard. Open dev/preview.html?w=300&h=48&cfg={"look":"outline"} */
/* global MockTableau */
(function () {
  // a sheet with a row for every day and channel
  const dv = (value, formattedValue) => ({ value, nativeValue: value, formattedValue: formattedValue || String(value) });
  const rows = []; for (let i = 0; i < 60; i++) { const d = new Date(Date.UTC(2026, 3, 1 + i)).toISOString().slice(0, 10); rows.push([dv(d + ' 00:00:00'), dv('Online'), dv(300 + i), dv('Adams, Sara')], [dv(d + ' 00:00:00'), dv('Shop'), dv(700 - i), dv('Adams, Sara')]); }
  const dashboard = { sheets: ['Story Numbers', 'No date here', 'Who', 'Robot'], filters: [], data: {
    'Story Numbers': { columns: [{ fieldName: 'DAY(Order Date)', dataType: 'date' }, { fieldName: 'Channel', dataType: 'string' }, { fieldName: 'SUM(Requests)', dataType: 'int' }, { fieldName: 'Viewer Name', dataType: 'string' }], rows },
    'Who': { columns: [{ fieldName: 'Login', dataType: 'string' }], rows: [[dv('SHOP\\omar.hill')]] }, 'Robot': { columns: [{ fieldName: 'Viewer Name', dataType: 'string' }], rows: [[dv('svc_1042')]] },
    'No date here': { columns: [{ fieldName: 'SUM(Requests)', dataType: 'int' }], rows: [[dv(5)]] }
  } };
  MockTableau.scenario('sample story', () => ({ dashboard }));
  MockTableau.scenario('live numbers', () => ({ dashboard, config: { liveSheet: 'Story Numbers', livePart: 'Online' } }));
  MockTableau.scenario('starts in Arabic', () => ({ dashboard, config: { firstLang: 'ar' } }));
  MockTableau.scenario('icon only', () => ({ dashboard, config: { iconOnly: true } }));
  MockTableau.scenario('three chapters, English', () => ({ dashboard, config: { langs: 'en', chapters: ['tiers', 'tour', 'words'] } }));
})();
