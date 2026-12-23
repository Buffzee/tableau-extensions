/* Format Extension dialog for Expiry Countdown: plain fields only, see shared/format-dialog.js */
/* global FormatDialog */
'use strict';

(function () {
  const $ = (id) => document.getElementById(id);
  const zones = (a, b, c, d) => ({ okColor: a, watchColor: b, nearColor: c, lateColor: d }); const bar = (a, b, c) => `linear-gradient(90deg,${a} 33%,${b} 33% 66%,${c} 66%)`;
  FormatDialog.start({
    prefix: 'EC1', name: 'Expiry Countdown', nums: ['titleSize', 'textSize', 'expiry', 'watchFrom', 'nearFrom', 'dotSize'],
    looks: [
      { name: 'Traffic light', text: 'Green, amber, red', pv: bar('#22a35a', '#f0a43a', '#e5484d'), set: zones('#22a35a', '#f0a43a', '#e5484d', '#a32a35') },
      { name: 'Calm', text: 'Blue until it matters', pv: bar('#9fb3d9', '#5b7bbd', '#e8503a'), set: zones('#9fb3d9', '#5b7bbd', '#e8503a', '#8f2a1c') },
      { name: 'One color', text: 'Light to dark', pv: bar('#f7b9ad', '#ee7f6b', '#c93a25'), set: zones('#f7b9ad', '#ee7f6b', '#c93a25', '#7d1f12') }
    ],
    refresh: (cfg) => { $('bgColorField').hidden = cfg.background !== 'custom'; $('rawFields').hidden = !cfg.rawBtn; $('lineFields').hidden = cfg.show === 'lanes'; }
  });
})();
