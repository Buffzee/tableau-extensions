/* The button on an empty dashboard. Open dev/preview.html?w=230&h=44&cfg={"look":"soft"} */
/* global MockTableau */
(function () {
  const dashboard = { sheets: ['Orders'], filters: [] };
  MockTableau.scenario('sample guide', () => ({ dashboard }));
  MockTableau.scenario('navy', () => ({ dashboard, config: { look: 'solid' } }));
  MockTableau.scenario('icon only', () => ({ dashboard, config: { iconOnly: true } }));
  MockTableau.scenario('smaller window', () => ({ dashboard, config: { windowSize: 'medium' } }));
})();
