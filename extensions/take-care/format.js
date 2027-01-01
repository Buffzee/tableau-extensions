/* Format Extension dialog for Take Care. The common parts are in shared/format-dialog.js */
/* global FormatDialog, TAKE_CARE_SAMPLE */
'use strict';

(function () {
  const $ = (id) => document.getElementById(id); const pv = (bg, ring) => `${bg};box-shadow:inset 0 0 0 1.5px ${ring};border-radius:8px`; const first = (p) => (Array.isArray(p) ? p[0] : p || '');
  // the rule is part of the guide; the first change takes a copy of the sample
  const own = () => { if (!(fd.cfg.guide.signs || []).length) fd.cfg.guide = JSON.parse(JSON.stringify(TAKE_CARE_SAMPLE)); return fd.cfg.guide; }; const guide = () => ((fd.cfg.guide.signs || []).length ? fd.cfg.guide : TAKE_CARE_SAMPLE);
  const number = (el, put, min) => el.addEventListener('input', () => { const v = parseFloat(el.value); if (!Number.isFinite(v) || v < min) return; put(own(), v); fd.schedule(); });
  function signs () {
    $('signs').replaceChildren(...guide().signs.map((s, i) => {
      const box = document.createElement('div'); box.className = 'fx-grid'; box.innerHTML = '<label class="fx-field"><span></span> <input type="number" step="any" /></label><label class="fx-check"><input type="checkbox" /> Enough on its own</label>'; const [n, c] = box.querySelectorAll('input');
      box.querySelector('span').textContent = `${first(s.name)}, from`; n.value = s.from; c.checked = !!s.alone; number(n, (g, v) => { g.signs[i].from = v; }, -Infinity); c.addEventListener('change', () => { own().signs[i].alone = c.checked; fd.schedule(); }); return box;
    })); $('need').value = guide().need || 1; $('life').value = guide().life || 7;
  }
  const fd = FormatDialog.start({
    prefix: 'TC1', name: 'Take Care', nums: ['textSize'],
    looks: [
      { name: 'Red', text: 'Stands out', pv: pv('#c93a26', '#c93a26'), set: { look: 'solid', accent: '#c93a26' } },
      { name: 'Navy', text: 'Strong, calm', pv: pv('#1f2a44', '#1f2a44'), set: { look: 'solid', accent: '#1f2a44' } },
      { name: 'Soft', text: 'A light tint', pv: pv('#faebe9', '#faebe9'), set: { look: 'soft', accent: '#c93a26' } },
      { name: 'Outline', text: 'White, with a line', pv: pv('#fff', '#c93a26'), set: { look: 'outline', accent: '#c93a26' } }
    ],
    refresh (cfg) { $('firstField').hidden = cfg.langs !== 'both'; },
    fill (cfg, ctx) {
      $('sheets').replaceChildren(...(ctx.sheets || []).map((v) => Object.assign(document.createElement('option'), { value: v }))); signs();
      $('which').textContent = (cfg.guide.signs || []).length ? `Reads ${[cfg.guide.id, (cfg.guide.ask || {}).field, cfg.guide.ends, ...cfg.guide.signs.map((s) => s.field), ...(cfg.guide.facts || []).map((f) => f.field), ...['field', 'tried', 'late'].map((k) => (k === 'field' ? (cfg.guide.past || {}).field : ((cfg.guide.past || {})[k] || {}).field))].filter(Boolean).join(', ')}.` : 'These are the buyers of a made-up shop. Paste a style code to bring in your own fields.';
    }
  });
  // the other way to bring in a code, for a window that does not let you paste
  $('openCode').addEventListener('click', () => $('codeFile').click());
  $('codeFile').addEventListener('change', async (e) => { const f = e.target.files[0]; if (!f) return; const text = await f.text(); e.target.value = ''; $('pasteCode').click(); $('presetCode').value = text; $('useCode').click(); });
  number($('need'), (g, v) => { g.need = Math.round(v); }, 1); number($('life'), (g, v) => { g.life = Math.round(v); }, 1);
})();
