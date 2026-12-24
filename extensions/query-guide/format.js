/* Format Extension dialog for the Query Guide. The common parts are in shared/format-dialog.js */
/* global FormatDialog */
'use strict';

(function () {
  const tile = (bg, ring, dot) => `linear-gradient(${dot},${dot}) 7px 50%/12px 12px no-repeat ${bg};box-shadow:inset 0 0 0 1.5px ${ring};border-radius:99px`;
  FormatDialog.start({
    prefix: 'QG1', name: 'Query Guide', nums: ['textSize'],
    looks: [
      { name: 'Outline', text: 'White, with a line', pv: tile('#fff', '#1f2a44', '#e8503a'), set: { look: 'outline', color: '#1f2a44', accent: '#e8503a' } },
      { name: 'Navy', text: 'Stands out', pv: tile('#1f2a44', '#1f2a44', '#e8503a'), set: { look: 'solid', color: '#1f2a44', accent: '#e8503a' } },
      { name: 'Coral', text: 'The strongest', pv: tile('#e8503a', '#e8503a', '#1f2a44'), set: { look: 'solid', color: '#e8503a', accent: '#1f2a44' } },
      { name: 'Soft', text: 'Quiet', pv: tile('#e4e6ea', '#e4e6ea', '#e8503a'), set: { look: 'soft', color: '#1f2a44', accent: '#e8503a' } }
    ],
    fill (cfg) {
      const { cards, title } = cfg.guide; const n = (cards || []).length;
      document.getElementById('which').textContent = n ? `This dashboard has its own guide: ${title}, ${n} cards, ${cards.reduce((a, c) => a + c.queries.length, 0)} queries.` : 'This is the sample guide of a made-up shop. Paste a style code to bring in your own.';
    }
  });
})();
