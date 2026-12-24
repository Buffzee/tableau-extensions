/* The button on an empty dashboard. Open dev/preview.html?w=300&h=48&cfg={"look":"outline"} */
/* global MockTableau */
(function () {
  const dashboard = { sheets: [], filters: [] };
  MockTableau.scenario('sample story', () => ({ dashboard }));
  MockTableau.scenario('starts in Arabic', () => ({ dashboard, config: { firstLang: 'ar' } }));
  MockTableau.scenario('icon only', () => ({ dashboard, config: { iconOnly: true } }));
  MockTableau.scenario('three chapters, English', () => ({ dashboard, config: { langs: 'en', chapters: ['tiers', 'tour', 'words'] } }));
})();
