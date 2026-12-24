/* Format Extension dialog for Bubble Chain. The common parts are in shared/format-dialog.js, the list of names in shared/format-members.js */
/* global FormatDialog, FormatMembers */
'use strict';

(function () {
  const $ = (id) => document.getElementById(id);
  const fd = FormatDialog.start({
    prefix: 'BC1', name: 'Bubble Chain', nums: ['titleSize', 'textSize'], byName: ['members'],
    looks: [
      { name: 'Coral facts', text: 'Light coral tiles', pv: '#fbefed', set: { factColor: '#c63b27', insightColor: '#c63b27' } },
      { name: 'Blue facts', text: 'Light blue tiles', pv: '#edf3fb', set: { factColor: '#1f4e96', insightColor: '#1f4e96' } }
    ],
    refresh: (cfg, ctx) => { $('bgColorField').hidden = cfg.background !== 'custom'; $('rawFields').hidden = !cfg.rawBtn; },
    fill: (cfg, ctx) => { FormatMembers.draw(fd, $('facts'), { color: false, order: false, only: (m) => m.kind === 'fact', fields: [{ id: 'sub', label: 'Explanation on hover', small: '(optional)' }] }); FormatMembers.draw(fd, $('members'), { order: false, only: (m) => m.kind !== 'fact', fields: [{ id: 'sub', label: 'Under its name' }, { id: 'link', label: 'On the arrow in front of it', ph: '{share}', only: (m) => m.kind === 'step' }] }); }
  });
})();
