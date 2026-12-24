/* Format Extension dialog for Gauge Row. The common parts are in shared/format-dialog.js, the list of names in shared/format-members.js */
/* global FormatDialog, FormatMembers */
'use strict';

(function () {
  const $ = (id) => document.getElementById(id);
  const fd = FormatDialog.start({
    prefix: 'GR1', name: 'Gauge Row', nums: ['titleSize', 'textSize', 'from', 'to', 'cut1', 'cut2', 'decimals'], byName: ['members'],
    looks: [
      { name: 'High is bad', text: 'Green, amber, red', pv: 'linear-gradient(90deg,#22a35a 33%,#f0a43a 33% 66%,#e5484d 66%)', set: { okColor: '#22a35a', watchColor: '#f0a43a', highColor: '#e5484d' } },
      { name: 'High is good', text: 'Red, amber, green', pv: 'linear-gradient(90deg,#e5484d 33%,#f0a43a 33% 66%,#22a35a 66%)', set: { okColor: '#e5484d', watchColor: '#f0a43a', highColor: '#22a35a' } },
      { name: 'One color', text: 'Light to dark', pv: 'linear-gradient(90deg,#f7b9ad 33%,#ee7f6b 33% 66%,#c93a25 66%)', set: { okColor: '#f7b9ad', watchColor: '#ee7f6b', highColor: '#c93a25' } }
    ],
    refresh: (cfg, ctx) => { $('bgColorField').hidden = cfg.background !== 'custom'; $('rawFields').hidden = !cfg.rawBtn; },
    fill: () => { FormatMembers.draw(fd, $('members'), {}); }
  });
})();
