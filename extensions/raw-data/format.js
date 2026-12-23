/* Format Extension dialog for Raw Data Export (changes save as you go; Cancel restores). */
/* global tableau */
'use strict';

(function () {
  let DEFAULTS = {}; let ctx = { params: [], tables: [] }; let cfg = {}; let original = null; let timer = 0; let moved = false;
  let list = []; // the columns on show: [{ name, label, off, gone }]
  const form = document.getElementById('form'); const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); const same = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const verMeta = document.querySelector('meta[name="ext-version"]'); if (verMeta) document.querySelector('.fx-top p').textContent += ` · v${verMeta.content}`;

  async function init () {
    const payload = await tableau.extensions.initializeDialogAsync();
    try { const p = JSON.parse(payload || '{}'); ctx = { ...ctx, ...p.ctx }; DEFAULTS = p.defaults || {}; } catch (e) { /* empty */ }
    original = tableau.extensions.settings.get('config') || null; let saved = {}; try { saved = original ? JSON.parse(original) : {}; } catch (e) { saved = {}; }
    cfg = clone({ ...DEFAULTS, ...saved }); if (!Array.isArray(cfg.columns)) cfg.columns = []; moved = cfg.columns.length > 0; fill();
    form.addEventListener('submit', (e) => e.preventDefault()); form.addEventListener('input', onInput); form.addEventListener('click', onClick); $('find').addEventListener('input', search);
    $('ok').addEventListener('click', async () => { await save(); tableau.extensions.ui.closeDialog('ok'); });
    $('cancel').addEventListener('click', async () => {
      clearTimeout(timer); if (original === null) tableau.extensions.settings.erase('config'); else tableau.extensions.settings.set('config', original);
      try { await tableau.extensions.settings.saveAsync(); } catch (e) { /* ignore */ } tableau.extensions.ui.closeDialog('cancel');
    });
    // the columns stay: they took the longest to choose
    $('reset').addEventListener('click', () => { cfg = { ...clone(DEFAULTS), columns: cfg.columns, table: cfg.table, param: cfg.param }; fill(); schedule(); });
  }
  function fill () {
    const names = ctx.params.some((p) => same(p, cfg.param)) ? ctx.params : [cfg.param, ...ctx.params];
    form.elements.param.innerHTML = names.map((p) => `<option value="${esc(p)}">${esc(p)}${ctx.params.includes(p) ? '' : ' (not in the workbook yet)'}</option>`).join('');
    form.elements.table.innerHTML = ctx.tables.map((t) => `<option>${esc(t.caption)}</option>`).join(''); $('tableField').hidden = ctx.tables.length < 2;
    for (const el of form.elements) { if (!el.name || !(el.name in cfg)) continue; if (el.type === 'checkbox') el.checked = !!cfg[el.name]; else el.value = cfg[el.name]; }
    form.elements.param.value = names.find((p) => same(p, cfg.param)); if (form.elements.table.selectedIndex < 0) form.elements.table.selectedIndex = 0;
    gather(); refresh();
  }
  function refresh () { $('own').hidden = !cfg.showButton; $('nameHint').textContent = `Example: ${[cfg.prefix, 'Orders 2025-12-01 to 2025-12-21.xlsx'].filter(Boolean).join(' ')}`; }

  // ---------------------------------------------------------------- columns
  function gather () {
    const t = ctx.tables.find((x) => same(x.caption, cfg.table)) || ctx.tables[0]; const real = t ? t.columns.map((c) => c.name) : [];
    list = cfg.columns.map((c) => ({ ...c, gone: !!t && !real.some((n) => same(n, c.name)) }));
    real.forEach((n) => { if (!list.some((c) => same(c.name, n))) list.push({ name: n, off: !!cfg.columns.length && !cfg.newColumns }); }); drawCols();
  }
  function drawCols () {
    $('cols').innerHTML = list.map((c, i) => `<div class="col${c.off ? ' off' : ''}${c.gone ? ' gone' : ''}" data-i="${i}"><span class="mvs"><button type="button" class="mv" data-mv="-1" ${i ? '' : 'disabled'} aria-label="Move ${esc(c.name)} up">▲</button><button type="button" class="mv" data-mv="1" ${i < list.length - 1 ? '' : 'disabled'} aria-label="Move ${esc(c.name)} down">▼</button></span><input type="checkbox" data-on="1" ${c.off ? '' : 'checked'} aria-label="${esc(c.name)} in the file"><b data-flip="1" dir="auto" title="${esc(c.name)}${c.gone ? ': not in the data now' : ''}">${esc(c.name)}</b><input type="text" data-name="1" dir="auto" maxlength="60" value="${esc(c.label || '')}" placeholder="${esc(c.name)}" aria-label="Name of ${esc(c.name)} in the file"></div>`).join('') || '<p class="fx-hint warn">Tableau did not name the columns, probably because the sheet has no rows now. Give the parameter the value All Rows for a moment, or download once, then open this window again. Until then the file has every column.</p>';
    $('find').hidden = list.length < 12; search();
  }
  function search () { const q = $('find').value.trim().toLowerCase(); document.querySelectorAll('.col').forEach((el) => { const c = list[+el.dataset.i]; el.hidden = !!q && !`${c.name} ${c.label || ''}`.toLowerCase().includes(q); }); }
  // kept only when it differs from "every column as it comes"
  function keep () { const plain = list.every((c) => !c.off && !c.label) && !moved && cfg.newColumns; cfg.columns = plain ? [] : list.map((c) => ({ name: c.name, label: c.label || undefined, off: c.off || undefined })); schedule(); }

  function onInput (e) {
    const el = e.target;
    if (el.name && el.name in DEFAULTS) { cfg[el.name] = el.type === 'checkbox' ? el.checked : el.name === 'textSize' ? +el.value : el.value; if (el.name === 'table') { cfg.columns = []; moved = false; gather(); } if (el.name === 'newColumns') keep(); refresh(); schedule(); return; }
    const box = el.closest('.col'); if (!box) return; const c = list[+box.dataset.i];
    if (el.dataset.on) { c.off = !el.checked; box.classList.toggle('off', c.off); } else if (el.dataset.name) { const t = el.value.trim(); c.label = t && t !== c.name ? t : undefined; } else return;
    keep();
  }
  function onClick (e) {
    const flip = e.target.closest('[data-flip]'); if (flip) { flip.previousElementSibling.click(); return; }
    const b = e.target.closest('button'); if (!b) return; const box = b.closest('.col'); const i = box ? +box.dataset.i : -1;
    if (b.dataset.tab) { document.querySelectorAll('#tabs button').forEach((x) => x.classList.toggle('on', x === b)); document.querySelectorAll('.fx-tab').forEach((p) => { p.hidden = p.dataset.pane !== b.dataset.tab; }); }
    else if (b.dataset.all) { list.forEach((c) => { c.off = b.dataset.all === '0'; }); drawCols(); keep(); }
    else if (b.dataset.mv) { const j = i + +b.dataset.mv; [list[i], list[j]] = [list[j], list[i]]; moved = true; drawCols(); keep(); const n = document.querySelector(`.col[data-i="${j}"] [data-mv="${b.dataset.mv}"]`); if (n) (n.disabled ? n.parentElement.querySelector(':not(:disabled)') : n).focus(); }
  }

  function schedule () { clearTimeout(timer); timer = setTimeout(save, 250); }
  async function save () { clearTimeout(timer); try { tableau.extensions.settings.set('config', JSON.stringify(cfg)); await tableau.extensions.settings.saveAsync(); } catch (e) { console.warn('Could not save settings', e); } }
  init().catch((e) => { document.body.innerHTML = '<p style="padding:20px">Could not open the format dialog: ' + esc(e.message || e) + '</p>'; });
})();
