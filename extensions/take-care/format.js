/* Format Extension dialog for Take Care. The common parts are in shared/format-dialog.js */
/* global FormatDialog, TakeCare, TAKE_CARE_SAMPLE */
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
  function persons () {
    const list = Array.isArray(fd.cfg.people) ? fd.cfg.people : [];
    $('people').replaceChildren(...list.map((p, i) => {
      const box = document.createElement('fieldset'); box.className = 'person';
      box.innerHTML = '<div class="fx-grid"><label class="fx-field">Button text <input type="text" data-k="button" maxlength="40" /></label><label class="fx-field">Who gets it <input type="text" data-k="name" maxlength="40" /></label></div><div class="fx-grid"><label class="fx-field">Member ID <input type="text" data-k="member" maxlength="20" placeholder="U…" /></label><label class="fx-field">Or a Slack link <input type="text" data-k="link" maxlength="300" placeholder="slack://user?team=T…&amp;id=U…" /></label></div><label class="fx-field">First line of the message <input type="text" data-k="say" maxlength="200" placeholder="Please look at this one first." /></label><label class="fx-field">Lines for each request <textarea data-k="row" rows="3" maxlength="600"></textarea></label><div class="arabic"><p class="fx-hint">In Arabic, optional: used when the window is in Arabic.</p><div class="fx-grid"><label class="fx-field">Who gets it, in Arabic <input type="text" data-k="nameAr" maxlength="40" dir="auto" /></label><label class="fx-field">Button text, in Arabic <input type="text" data-k="buttonAr" maxlength="40" dir="auto" /></label></div><label class="fx-field">First line, in Arabic <input type="text" data-k="sayAr" maxlength="200" dir="auto" /></label></div><p class="fx-hint err" hidden></p><button type="button" class="fx-btn ghost add">Remove</button>';
      const usual = TakeCare.ROW[fd.cfg.firstLang === 'ar' || fd.cfg.langs === 'ar' ? 1 : 0]; const hintFor = () => { box.querySelector('[data-k=button]').placeholder = `Message ${p.name || '…'}`; };
      const warn = box.querySelector('.err'); const check = () => {
        const text = p.member && !TakeCare.slackId(p.member, 'UW') ? 'This is not a member ID. It starts with U or W.' : p.member && !TakeCare.slackId(fd.cfg.team, 'T') ? 'Write the Slack team ID above the buttons.' : !p.member && p.link && !TakeCare.chatLink(p.link) ? 'This is not a Slack link, so it will not be opened.' : '';
        warn.textContent = text; warn.hidden = !text;
      };
      box.check = check;
      box.querySelectorAll('[data-k]').forEach((el) => { const k = el.dataset.k; el.value = p[k] || (k === 'row' ? usual : ''); el.addEventListener('input', () => { p[k] = k === 'row' && el.value.trim() === usual ? '' : el.value; check(); hintFor(); fd.schedule(); }); }); hintFor();
      box.querySelector('button').addEventListener('click', () => { fd.cfg.people.splice(i, 1); persons(); fd.schedule(); });
      box.querySelector('.arabic').hidden = fd.cfg.langs === 'en'; check(); return box;
    }));
  }
  document.querySelector('[name=team]').addEventListener('input', () => setTimeout(() => [...$('people').children].forEach((box) => box.check()))); // after the dialog has read the box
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
      $('sheets').replaceChildren(...(ctx.sheets || []).map((v) => Object.assign(document.createElement('option'), { value: v }))); signs(); persons();
      $('which').textContent = (cfg.guide.signs || []).length ? `Reads ${[cfg.guide.id, (cfg.guide.ask || {}).field, cfg.guide.ends, ...cfg.guide.signs.map((s) => s.field), ...(cfg.guide.facts || []).map((f) => f.field), (cfg.guide.request || {}).field, ...['field', 'tried', 'late'].map((k) => (k === 'field' ? (cfg.guide.past || {}).field : ((cfg.guide.past || {})[k] || {}).field))].filter(Boolean).join(', ')}.` : 'These are the buyers of a made-up shop. Paste a style code to bring in your own fields.';
    }
  });
  $('addPerson').addEventListener('click', () => { fd.cfg.people = [...(Array.isArray(fd.cfg.people) ? fd.cfg.people : []), { button: '', name: '', link: '', say: '', row: '' }]; persons(); $('people').lastElementChild.querySelector('input').focus(); fd.schedule(); });
  // the other way to bring in a code, for a window that does not let you paste
  $('openCode').addEventListener('click', () => $('codeFile').click());
  $('codeFile').addEventListener('change', async (e) => { const f = e.target.files[0]; if (!f) return; const text = await f.text(); e.target.value = ''; $('pasteCode').click(); $('presetCode').value = text; $('useCode').click(); });
  number($('need'), (g, v) => { g.need = Math.round(v); }, 1); number($('life'), (g, v) => { g.life = Math.round(v); }, 1);
})();
