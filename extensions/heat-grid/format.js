/* Format Extension dialog for Heat Grid. The common parts are in shared/format-dialog.js, the list of names in shared/format-members.js */
/* global FormatDialog, FormatMembers */
'use strict';

(function () {
  const $ = (id) => document.getElementById(id);
  const fd = FormatDialog.start({
    prefix: 'HG1', name: 'Heat Grid', nums: ['titleSize', 'textSize', 'round', 'weekStart', 'everyCol'], byName: ['members'],
    looks: [
      { name: 'Coral', text: 'Light to coral', pv: 'linear-gradient(90deg,#fff3ef,#c63b27)', set: { loColor: '#fff3ef', hiColor: '#c63b27', insightColor: '#c63b27' } },
      { name: 'Blue', text: 'Light to dark blue', pv: 'linear-gradient(90deg,#eef3fb,#1f4e96)', set: { loColor: '#eef3fb', hiColor: '#1f4e96', insightColor: '#1f4e96' } },
      { name: 'Green', text: 'Light to green', pv: 'linear-gradient(90deg,#edf8f1,#17804a)', set: { loColor: '#edf8f1', hiColor: '#17804a', insightColor: '#17804a' } }
    ],
    refresh: (cfg, ctx) => { $('bgColorField').hidden = cfg.background !== 'custom'; $('rawFields').hidden = !cfg.rawBtn; },
    fill: () => { FormatMembers.draw(fd, $('members'), { color: false }); }
  });
})();
