/* Format Extension dialog for Rich Table. The common parts are in shared/format-dialog.js */
/* global FormatDialog, MemberColors */
'use strict';

(function () {
  const { get, put, esc, same, SVG } = FormatDialog; const $ = (id) => document.getElementById(id);
  let open = null; const NUMBERS = new Set(['number', 'bar']);
  const opt = (v, t, now) => `<option value="${esc(v)}" ${String(v) === String(now ?? '') ? 'selected' : ''}>${esc(t)}</option>`;
  const fd = FormatDialog.start({
    prefix: 'RT1', name: 'Rich Table', nums: ['titleSize', 'textSize', 'rowHeight', 'maxRows', 'topN'], byName: ['cols', 'members'],
    looks: [
      { name: 'Airy', text: 'Few rows with room to breathe', pv: 'linear-gradient(#f2f3f8 30%,#fff 30% 62%,#e8eaf0 62% 65%,#fff 65%)', set: { lines: true, stripes: false, showHead: true, rowHeight: 0, textSize: 14 } },
      { name: 'List', text: 'Many rows, shaded in turn', pv: 'repeating-linear-gradient(#fff 0 7px,#e9ecf4 7px 14px)', set: { lines: false, stripes: true, showHead: true, rowHeight: 36, textSize: 13 } },
      { name: 'Compact', text: 'As many rows as possible', pv: 'repeating-linear-gradient(#fff 0 4px,#dfe3ec 4px 5px)', set: { lines: true, stripes: false, showHead: true, rowHeight: 28, textSize: 12 } },
      { name: 'Bare', text: 'No column names, no lines', pv: '#fff;box-shadow:inset 0 0 0 1px #e3e5ec', set: { lines: false, stripes: false, showHead: false, rowHeight: 0, textSize: 14 } }
    ],
    refresh: (cfg) => { $('bgColorField').hidden = cfg.background !== 'custom'; $('searchFields').hidden = !cfg.showSearch; $('rawFields').hidden = !cfg.rawBtn; },
    fill: () => { drawCols(); drawSorts(); drawMembers(); }
  });
  function columns () { const l = (fd.ctx.columns || []).map((c, i) => ({ ...c, i })); const place = (n) => { const i = (fd.cfg.order || []).findIndex((o) => same(o, n)); return i < 0 ? 1e3 : i; }; return l.sort((a, b) => place(a.name) - place(b.name) || a.i - b.i); }
  function drawCols () {
    const list = columns();
    $('cols').innerHTML = list.map((c, n) => {
      const s = get(fd.cfg.cols, c.name); const kind = s.kind || c.auto; const kinds = (fd.ctx.kinds || []).filter(([k]) => c.isNum || !NUMBERS.has(k)); const isOpen = open === c.name;
      return `<div class="it${isOpen ? ' open' : ''}${s.hide ? ' off' : ''}" data-k="${esc(c.name)}"><div class="it-head">
        <span class="mvs"><button type="button" class="mv" data-mv="-1" ${n ? '' : 'disabled'} aria-label="Move left">▲</button><button type="button" class="mv" data-mv="1" ${n < list.length - 1 ? '' : 'disabled'} aria-label="Move right">▼</button></span>
        <input class="grow" type="text" data-f="label" dir="auto" maxlength="60" value="${esc(s.label || '')}" placeholder="${esc(c.name)}" aria-label="Column name">
        <span class="grow"><select data-f="kind" aria-label="Shown as">${opt('', 'Automatic: ' + ((fd.ctx.kinds || []).find(([k]) => k === c.auto) || ['', ''])[1], s.kind || '')}${kinds.map(([k, t]) => opt(k, t, s.kind || '')).join('')}</select></span>
        <button type="button" class="sq eye" data-act="hide" title="${s.hide ? 'Show' : 'Hide'}" aria-label="${s.hide ? 'Show' : 'Hide'} this column">${s.hide ? SVG.off : SVG.eye}</button>
        <button type="button" class="sq more" data-act="open" title="More" aria-expanded="${isOpen}" aria-label="More settings">${SVG.down}</button></div>${isOpen ? more(c, s, kind) : ''}</div>`;
    }).join('') || '<p class="fx-hint">No fields on the sheet yet. Drag some onto <b>Columns</b>.</p>';
  }
  function more (c, s, kind) {
    const num = NUMBERS.has(kind); const r = s.rule || {}; const u = c.pct ? '%' : '';
    return `<div class="it-body"><p class="fx-hint">${esc(c.name)}, e.g. ${esc(c.sample || '(empty)')}</p><div class="fx-grid">
      <label class="fx-field">Align <select data-f="align">${opt('', 'Automatic', s.align)}${opt('left', 'Left', s.align)}${opt('center', 'Center', s.align)}${opt('right', 'Right', s.align)}</select></label>
      <label class="fx-field">Width <small>(px, empty = automatic)</small><input type="number" min="40" max="1200" data-f="width" value="${esc(s.width || '')}"></label>
      ${c.isNum ? `<label class="fx-field">Number format <select data-f="format">${[['', 'As in Tableau'], ['int', '1,234'], ['dec1', '1,234.5'], ['dec2', '1,234.56'], ['short', '1.2K'], ['pct', '12.3%']].map(([v, t]) => opt(v, t, s.format)).join('')}</select></label><label class="fx-field">Unit after it <input type="text" data-f="suffix" maxlength="12" value="${esc(s.suffix || '')}" placeholder="e.g. days"></label>` : ''}</div>
      ${num ? `<label class="fx-check"><input type="checkbox" data-f="bold" ${s.bold === undefined ? 'data-auto' : ''} ${s.bold ? 'checked' : ''}> Bold numbers</label>
      <label class="fx-check"><input type="checkbox" data-f="share" ${s.share ? 'checked' : ''}> A column after it with the share of the total, as a ring <small>(for counts and sums)</small></label>
      ${s.share ? `<label class="fx-field">Name of that column <input type="text" data-f="shareLabel" dir="auto" value="${esc(s.shareLabel || '')}" placeholder="Share"></label>` : ''}
      ${kind === 'bar' ? `<label class="fx-field">Full bar at <small>(empty = ${c.pct ? '100%' : 'the largest value'})</small><input type="text" inputmode="decimal" data-f="top" value="${esc(s.top || '')}"></label>` : ''}
      <p class="lab">Color by value</p><div class="fx-grid"><label class="fx-field">Good is <select data-r="dir">${opt('', 'No colors', r.dir)}${opt('high', 'a high value', r.dir)}${opt('low', 'a low value', r.dir)}</select></label>
      ${r.dir ? `<label class="fx-field">Red ${r.dir === 'high' ? 'below' : 'from'} ${u} <input type="text" inputmode="decimal" data-r="bad" value="${esc(r.bad ?? '')}"></label><label class="fx-field">Amber ${r.dir === 'high' ? 'below' : 'from'} ${u} <input type="text" inputmode="decimal" data-r="warn" value="${esc(r.warn ?? '')}"></label>` : ''}</div>` : ''}
      ${kind === 'steps' ? '<p class="fx-hint">Write the steps in one text, with <code>&gt;</code> or <code>|</code> between them. Stars make a step stand out: <code>Van | *Two people*</code></p>' : ''}</div>`;
  }
  function drawSorts () {
    const s = fd.cfg.sort || []; const cols = columns();
    $('sorts').innerHTML = [0, 1].map((i) => { const v = s[i] ? `${s[i].col}\n${s[i].dir}` : ''; return `<label class="fx-field">${i ? 'Then by' : 'Opens sorted by'} <select data-sort="${i}">${opt('', i ? '(nothing)' : 'As in Tableau', v)}${cols.map((c) => `${opt(c.name + '\nasc', c.name + (c.isNum ? ': low → high' : ': A → Z'), v)}${opt(c.name + '\ndesc', c.name + (c.isNum ? ': high → low' : ': Z → A'), v)}`).join('')}</select></label>`; }).join('');
  }
  function drawMembers () {
    $('members').innerHTML = (fd.ctx.members || []).map((g) => `<section><h2>${esc(g.col)}</h2>${g.list.map((m) => { const s = get(fd.cfg.members, m.key); return `<div class="it" data-m="${esc(m.key)}"><div class="it-head"><input type="color" data-f="color" value="${MemberColors.hex(s.color) || m.color}" aria-label="Color of ${esc(m.key)}">${g.kind === 'badge' ? `<input type="text" style="width:44px;flex:none;text-align:center" data-f="mark" maxlength="3" value="${esc(s.mark || '')}" placeholder="${esc(m.mark)}" title="Inside the badge" aria-label="Inside the badge">` : ''}<span class="grow it-name" title="${esc(m.key)}">${esc(m.key)}</span><input class="grow" type="text" data-f="name" dir="auto" maxlength="60" value="${esc(s.name || '')}" placeholder="Another name (optional)" aria-label="Another name"></div></div>`; }).join('')}</section>`).join('') || '<p class="fx-hint">No column is shown as a badge, a colored label or colored text.</p>';
  }
  const form = $('form');
  form.addEventListener('input', (e) => {
    const el = e.target; const box = el.closest('.it');
    if (el.dataset.sort !== undefined) { const v = [0, 1].map((i) => form.querySelector(`[data-sort="${i}"]`).value).filter(Boolean).map((x) => { const [col, dir] = x.split('\n'); return { col, dir }; }); fd.cfg.sort = v; fd.schedule(); return; }
    if (!box) return;
    if (box.dataset.m !== undefined) { put(fd.cfg.members, box.dataset.m, { [el.dataset.f]: el.value.trim() }); fd.schedule(); return; }
    const k = box.dataset.k; if (el.dataset.r) { const rule = { ...(get(fd.cfg.cols, k).rule || {}), [el.dataset.r]: el.value }; put(fd.cfg.cols, k, { rule: rule.dir ? rule : null }); } else if (el.dataset.f) { const f = el.dataset.f; put(fd.cfg.cols, k, { [f]: el.type === 'checkbox' ? (f === 'bold' ? el.checked : el.checked || null) : f === 'width' ? +el.value || null : el.value.trim() }); }
    if (el.tagName === 'SELECT' || el.type === 'checkbox') { drawCols(); const again = [...document.querySelectorAll('#cols .it')].find((x) => x.dataset.k === k); const same2 = again && again.querySelector(el.dataset.f ? `[data-f="${el.dataset.f}"]` : `[data-r="${el.dataset.r}"]`); if (same2) same2.focus(); }
    fd.schedule();
  });
  form.addEventListener('click', (e) => {
    const b = e.target.closest('button'); const box = b && b.closest('#cols .it'); if (!box) return; const k = box.dataset.k;
    if (b.dataset.act === 'open') open = open === k ? null : k; else if (b.dataset.act === 'hide') { put(fd.cfg.cols, k, { hide: get(fd.cfg.cols, k).hide ? null : true }); fd.schedule(); } else if (b.dataset.mv) { const l = columns().map((c) => c.name); const i = l.indexOf(k); const j = i + +b.dataset.mv; [l[i], l[j]] = [l[j], l[i]]; fd.cfg.order = l; fd.schedule(); } else return;
    drawCols(); const again = [...document.querySelectorAll('#cols .it')].find((x) => x.dataset.k === k); const t = again && again.querySelector(b.dataset.mv ? `[data-mv="${b.dataset.mv}"]:not(:disabled), .mv:not(:disabled)` : `[data-act="${b.dataset.act}"]`); if (t) t.focus();
  });
})();
