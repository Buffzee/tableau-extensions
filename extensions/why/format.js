/* Format Extension dialog for the Why? button. The common parts are in shared/format-dialog.js */
/* global FormatDialog */
'use strict';

(function () {
  const tile = (bg, ring, dot) => `linear-gradient(${dot},${dot}) 7px 50%/12px 12px no-repeat ${bg};box-shadow:inset 0 0 0 1.5px ${ring};border-radius:99px`;
  const $ = (id) => document.getElementById(id); const FIELDS = { headEn: 'head.en', headAr: 'head.ar', startEn: 'start.en', startAr: 'start.ar', noteEn: 'en', noteAr: 'ar', noteUntil: 'until' }; // in the note of a number
  const fd = FormatDialog.start({
    prefix: 'WH1', name: 'Why?', nums: ['textSize'], byName: ['notes'],
    looks: [
      { name: 'Outline', text: 'White, with a line', pv: tile('#fff', '#1f2a44', '#e8503a'), set: { look: 'outline', color: '#1f2a44', accent: '#e8503a' } },
      { name: 'Navy', text: 'Stands out', pv: tile('#1f2a44', '#1f2a44', '#e8503a'), set: { look: 'solid', color: '#1f2a44', accent: '#e8503a' } },
      { name: 'Coral', text: 'The strongest', pv: tile('#e8503a', '#e8503a', '#1f2a44'), set: { look: 'solid', color: '#e8503a', accent: '#1f2a44' } },
      { name: 'Soft', text: 'Quiet', pv: tile('#e4e6ea', '#e4e6ea', '#e8503a'), set: { look: 'soft', color: '#1f2a44', accent: '#e8503a' } }
    ],
    refresh (cfg) { document.getElementById('firstField').hidden = cfg.langs !== 'both'; },
    fill (cfg, ctx) {
      const pick = $('noteCard'); const old = pick.value; const list = ((cfg.guide.cards || []).length ? cfg.guide : window.WHY_SAMPLE).cards; pick.replaceChildren(...list.map((c) => Object.assign(document.createElement('option'), { value: c.name, textContent: c.name }))); if (list.some((c) => c.name === old)) pick.value = old; showNote(cfg);
      const { cards, splits } = cfg.guide; const options = (id, list) => document.getElementById(id).replaceChildren(...(list || []).map((v) => Object.assign(document.createElement('option'), { value: v }))); options('sheets', ctx.sheets); options('params', ctx.params);
      document.getElementById('which').textContent = (cards || []).length ? `Explains ${cards.map((c) => c.name).join(', ')}. Splits them by ${(splits || []).map((s) => s.field).join(', ')}.` : 'These are the numbers of a made-up shop. Paste a style code to bring in your own.';
    }
  });
  function showNote (cfg) { const n = FormatDialog.get(cfg.notes, $('noteCard').value); Object.entries(FIELDS).forEach(([id, k]) => { const [a, b] = k.split('.'); $(id).value = (b ? (n[a] || {})[b] : n[a]) || ''; }); }
  $('noteCard').addEventListener('change', (e) => { e.stopPropagation(); showNote(fd.cfg); });
  const pair = (o) => (Object.values(o).some(Boolean) ? o : ''); // nothing in either language: gone
  Object.entries(FIELDS).forEach(([id, k]) => $(id).addEventListener('input', () => { const [a, b] = k.split('.'); const v = $(id).value.trim(); const old = FormatDialog.get(fd.cfg.notes, $('noteCard').value)[a]; FormatDialog.put(fd.cfg.notes, $('noteCard').value, { [a]: b ? pair({ ...old, [b]: v }) : v }); fd.schedule(); }));
})();
