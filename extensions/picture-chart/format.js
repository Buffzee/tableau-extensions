/* Format Extension dialog for Picture Chart. The common parts are in shared/format-dialog.js, the list of names in shared/format-members.js */
/* global FormatDialog, FormatMembers */
'use strict';

(function () {
  const $ = (id) => document.getElementById(id);
  const fd = FormatDialog.start({
    prefix: 'PC1', name: 'Picture Chart', nums: ['titleSize', 'textSize', 'coin'], byName: ['members'],
    looks: [
      { name: 'People', text: '100 people', pv: 'linear-gradient(90deg,#1f2a44 70%,#e8503a 70%)', set: { view: 'people' } },
      { name: 'Coins', text: 'Stacks of coins', pv: 'linear-gradient(90deg,#c9cdd6,#f0a43a,#e8503a)', set: { view: 'coins' } },
      { name: 'Steps', text: 'Columns side by side', pv: 'linear-gradient(90deg,#f6b8a9,#e8503a,#c63b27)', set: { view: 'steps' } },
      { name: 'Tiles', text: 'Large and small tiles', pv: 'linear-gradient(90deg,#c63b27 45%,#ee7460 45% 75%,#f6b8a9 75%)', set: { view: 'tiles' } },
      { name: 'Two sides', text: 'Left and right', pv: 'linear-gradient(90deg,#1f2a44 50%,#e8503a 50%)', set: { view: 'sides' } },
      { name: 'Rows', text: 'Full bars, divided', pv: 'linear-gradient(90deg,#e8503a 65%,#1f2a44 65%)', set: { view: 'rows' } }
    ],
    refresh: (cfg, ctx) => { $('bgColorField').hidden = cfg.background !== 'custom'; $('rawFields').hidden = !cfg.rawBtn; $('peopleFields').hidden = cfg.view !== 'people'; $('coinFields').hidden = cfg.view !== 'coins'; $('stepFields').hidden = cfg.view !== 'steps'; $('lineFields').hidden = !['coins', 'steps', 'tiles'].includes(cfg.view); $('sidesBox').hidden = !(cfg.view === 'sides' || (['people', 'rows'].includes(cfg.view) && (ctx || {}).split)); $('rowFields').hidden = cfg.view !== 'rows'; },
    fill: (cfg, ctx) => { FormatMembers.draw(fd, $('sides'), { only: (m) => m.side, fields: ['people', 'rows'].includes(cfg.view) ? [{ id: 'sub', label: 'What it means, on hover' }] : [] }); FormatMembers.draw(fd, $('members'), { only: (m) => !m.side, fields: cfg.view === 'steps' ? [{ id: 'sub', label: 'Small line under the name' }] : [] }); }
  });
})();
