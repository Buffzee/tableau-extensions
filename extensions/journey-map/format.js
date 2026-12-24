/* Format Extension dialog for Journey Map. The common parts are in shared/format-dialog.js, the list of names in shared/format-members.js */
/* global FormatDialog, FormatMembers */
'use strict';

(function () {
  const $ = (id) => document.getElementById(id);
  const fd = FormatDialog.start({
    prefix: 'JM1', name: 'Journey Map', nums: ['titleSize', 'textSize'], byName: ['members'],
    looks: [
      { name: 'Calm', text: 'Blue and gray', pv: 'linear-gradient(90deg,#1f2a44,#9fb3d9)', set: { stopColor: '#4b5670', waitColor: '#8a5300', insightColor: '#3c5a99', accent: '#3c5a99' } },
      { name: 'Alert', text: 'Red pills', pv: 'linear-gradient(90deg,#fdeceb,#b3261e)', set: { stopColor: '#b3261e', waitColor: '#8a5300', insightColor: '#c63b27', accent: '#e8503a' } }
    ],
    refresh: (cfg, ctx) => { $('bgColorField').hidden = cfg.background !== 'custom'; $('rawFields').hidden = !cfg.rawBtn; },
    fill: (cfg, ctx) => { $('steps').innerHTML = (ctx.steps || []).filter((x) => !cfg.stations.split('\n').some((y) => FormatDialog.same(x, y))).map((x) => `<button type="button" data-step="${FormatDialog.esc(x)}">+ ${FormatDialog.esc(x)}</button>`).join(''); FormatMembers.draw(fd, $('members'), { fields: [{ id: 'sub', label: 'Under its name', ph: 'e.g. 2 checks' }, { id: 'stops', label: 'Steps it always passes', small: '(with commas)' }] }); }
  });
  $('steps').addEventListener('click', (e) => { const b = e.target.closest('[data-step]'); if (!b) return; fd.cfg.stations = [fd.cfg.stations.trim(), b.dataset.step].filter(Boolean).join('\n'); fd.fill(); fd.schedule(); });
})();
