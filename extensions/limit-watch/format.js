/* Format Extension dialog for Limit Watch. The common parts are in shared/format-dialog.js */
/* global FormatDialog */
'use strict';

(function () {
  const { get, put, esc, same, SVG } = FormatDialog; const $ = (id) => document.getElementById(id); const form = $('form'); let open = null;
  const TYPES = [['text', 'Text'], ['code', 'ID, with a copy button'], ['time', 'Time'], ['date', 'Date'], ['amount', 'Number'], ['above', 'Number in color']]; const ROLES = [['whoCol', 'who', 'Who'], ['totalCol', 'total', 'Total of the day'], ['capCol', 'cap', 'Lower limit'], ['maxCol', 'max', 'Upper limit']];
  const opt = (v, t, now) => `<option value="${esc(v)}" ${String(v) === String(now ?? '') ? 'selected' : ''}>${esc(t)}</option>`; const pretty = (n) => { const s = String(n).replace(/_/g, ' ').trim(); return s.charAt(0).toUpperCase() + s.slice(1); };
  const fd = FormatDialog.start({
    prefix: 'LW1', name: 'Limit Watch', nums: ['titleSize', 'headRoom', 'textSize', 'factsAt', 'weekStart', 'weeks', 'newDays', 'finalAfter'], byName: ['checked', 'cols'],
    looks: [
      { name: 'Traffic light', text: 'Red, amber and green', pv: 'linear-gradient(#e5484d 33%,#f0a43a 33% 66%,#22a35a 66%)', set: { maxColor: '#e5484d', capColor: '#f0a43a', okColor: '#22a35a', navy: '#1f2a44', accent: '#e8503a', corners: 'round' } },
      { name: 'Easy to tell apart', text: 'For viewers who mix up red and green', pv: 'linear-gradient(#c2410c 33%,#e0a100 33% 66%,#1d6fb8 66%)', set: { maxColor: '#c2410c', capColor: '#e0a100', okColor: '#1d6fb8', navy: '#1f2a44', accent: '#1d6fb8', corners: 'round' } },
      { name: 'Calm', text: 'Soft colors', pv: 'linear-gradient(#b4545c 33%,#c99a55 33% 66%,#5b8f7b 66%)', set: { maxColor: '#b4545c', capColor: '#c99a55', okColor: '#5b8f7b', navy: '#3b4664', accent: '#3b4664', corners: 'soft' } },
      { name: 'Sharp', text: 'Square corners', pv: 'linear-gradient(#e5484d 33%,#f0a43a 33% 66%,#22a35a 66%);border-radius:0', set: { corners: 'square' } }
    ],
    refresh: (cfg) => { document.querySelectorAll('[data-for]').forEach((x) => { x.hidden = !x.dataset.for.split(' ').includes(cfg.view); }); $('bgColorField').hidden = cfg.background !== 'custom'; $('factsAtField').hidden = !cfg.showFacts; $('newFromField').hidden = !(+cfg.newDays > 0); const g = cfg.guide || {}; $('guideTextField').hidden = !cfg.showGuide; const has = (g.pages || (g.en || g.ar || {}).pages || []).some((p) => (p.blocks || []).some((b) => b.type === 'split')); $('showSplitField').hidden = !has; $('splitTextField').hidden = !has || !cfg.showSplit; $('checkHint').textContent = cfg.checks && (cfg.checks.steps || []).length ? `The button opens a window with ${cfg.checks.steps.length} queries. They are in the settings of this sheet. To show the button to some people only, use Control visibility on the dashboard. That hides it, it does not lock it.` : 'No queries yet: they come with a style code (Presets).'; $('guideHint').textContent = g.pages || g.en || g.ar ? 'The texts of the guide are in the settings of this sheet. They came with a style code.' : 'No guide yet: its texts come with a style code (Presets). Until then no button is shown.'; },
    fill: () => draw()
  });
  // every column of the list in its order, with the day and the bar that the extension adds itself
  function columns () {
    const l = [{ name: 'Day', fixed: true, title: fd.cfg.dayLabel || 'Date' }, ...(fd.ctx.cols || [])]; const total = (fd.ctx.roles || {}).total; if (total) l.splice(l.findIndex((x) => same(x.name, total)) + 1, 0, { name: '{bar}', fixed: true, title: fd.cfg.barLabel || 'Bar' });
    const o = fd.cfg.colOrder || []; const pos = (x) => { const i = o.findIndex((n) => same(n, x.name)); return i < 0 ? 1e3 + l.indexOf(x) : i; }; return o.length ? l.slice().sort((a, b) => pos(a) - pos(b)) : l;
  }
  function draw () {
    const cfg = fd.cfg;
    $('checked').innerHTML = (fd.ctx.checked || []).map((n) => { const c = get(cfg.checked, n); const k = 'm:' + n; return `<div class="it${open === k ? ' open' : ''}" data-m="${esc(n)}"><div class="it-head"><input class="grow" type="text" data-f="label" dir="auto" maxlength="50" value="${esc(c.label || '')}" placeholder="${esc(pretty(n))}" aria-label="Name of ${esc(n)}"><button type="button" class="sq more" data-open="${esc(k)}" aria-label="Settings" aria-expanded="${open === k}">${SVG.down}</button></div>
      ${open === k ? `<div class="it-body"><div class="fx-grid"><label class="fx-field">In front of the number <input type="text" data-f="prefix" maxlength="8" value="${esc(c.prefix || '')}" placeholder="e.g. USD"></label><label class="fx-field">Under it <input type="text" data-f="sub" dir="auto" maxlength="60" value="${esc(c.sub || '')}"></label></div><div class="fx-grid"><label class="fx-field">Beside the verdict <select data-f="verdict">${opt('', 'Automatic', c.verdict)}${opt('yes', 'Show', c.verdict)}${opt('no', 'Hide', c.verdict)}</select></label><label class="fx-field">In the list of days <select data-f="table">${opt('', 'Show', c.table)}${opt('no', 'Hide', c.table)}</select></label></div></div>` : ''}</div>`; }).join('') || '<p class="fx-hint">No measure on Checked yet.</p>';
    const l = columns(); $('cols').innerHTML = l.map((x, i) => { const c = get(cfg.cols, x.name); return `<div class="it${c.hide ? ' off' : ''}" data-c="${esc(x.name)}"><div class="it-head"><span class="mvs"><button type="button" class="mv" data-mv="-1" ${i ? '' : 'disabled'} aria-label="Move left">▲</button><button type="button" class="mv" data-mv="1" ${i < l.length - 1 ? '' : 'disabled'} aria-label="Move right">▼</button></span>
      ${x.fixed ? `<span class="grow it-name">${esc(x.title)}</span>` : `<input class="grow" type="text" data-f="label" dir="auto" maxlength="50" value="${esc(c.label || '')}" placeholder="${esc(pretty(x.name))}" aria-label="Name of ${esc(x.name)}"><span style="width:150px"><select data-f="type" aria-label="Kind of ${esc(x.name)}">${opt('', `Automatic (${(TYPES.find((t) => t[0] === x.type) || TYPES[0])[1]})`, c.type)}${TYPES.map(([v, t]) => opt(v, t, c.type)).join('')}</select></span><button type="button" class="sq eye" data-hide title="Show or hide" aria-label="Show or hide ${esc(x.name)}" aria-pressed="${!c.hide}">${c.hide ? SVG.off : SVG.eye}</button>`}</div><input type="text" class="what" data-f="tip" dir="auto" maxlength="260" value="${esc(c.tip || '')}" placeholder="What it means: a ? beside the title shows it" aria-label="What ${esc(x.title || x.name)} means"></div>`; }).join('');
    $('roles').innerHTML = ROLES.map(([k, r, t]) => `<label class="fx-field">${t} <select data-role="${k}">${opt('', `Automatic (${(fd.ctx.roles || {})[r] || 'none found'})`, cfg[k])}${(fd.ctx.cols || []).map((c) => opt(c.name, pretty(c.name), cfg[k])).join('')}</select></label>`).join('');
  }
  form.addEventListener('input', (e) => {
    const el = e.target; const m = el.closest('[data-m]'); const c = el.closest('[data-c]'); if (el.dataset.role) fd.cfg[el.dataset.role] = el.value; else if (m && el.dataset.f) put(fd.cfg.checked, m.dataset.m, { [el.dataset.f]: el.value }); else if (c && el.dataset.f) put(fd.cfg.cols, c.dataset.c, { [el.dataset.f]: el.value }); else return; fd.schedule();
  });
  form.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const row = b.closest('[data-c]'); const pane = document.querySelector('.fx-body'); const at = pane.scrollTop;
    if (b.dataset.open) { open = open === b.dataset.open ? null : b.dataset.open; draw(); } else if (row && b.dataset.mv) { const l = columns().map((x) => x.name); const i = l.indexOf(row.dataset.c); const j = i + +b.dataset.mv; [l[i], l[j]] = [l[j], l[i]]; fd.cfg.colOrder = l; draw(); fd.schedule(); } else if (row && 'hide' in b.dataset) { put(fd.cfg.cols, row.dataset.c, { hide: get(fd.cfg.cols, row.dataset.c).hide ? '' : true }); draw(); fd.schedule(); } else return;
    pane.scrollTop = at;
  });
})();
