/* Format Extension dialog for Amount Hills. The common parts are in shared/format-dialog.js, the list of names in shared/format-members.js */
/* global FormatDialog, FormatMembers */
'use strict';

(function () {
  const $ = (id) => document.getElementById(id);
  const fd = FormatDialog.start({
    prefix: 'AH1', name: 'Amount Hills', nums: ['titleSize', 'textSize', 'from', 'to', 'smooth'], byName: ['members'],
    looks: [
      { name: 'Dashboard', text: 'Gray, navy, blue, coral', pv: 'linear-gradient(90deg,#9aa1ae,#1f2a44,#7c8db5,#e8503a)', set: { insightColor: '#c63b27' } }
    ],
    refresh: (cfg, ctx) => { $('bgColorField').hidden = cfg.background !== 'custom'; $('rawFields').hidden = !cfg.rawBtn; },
    fill: () => { FormatMembers.draw(fd, $('members'), {}); }
  });
})();
