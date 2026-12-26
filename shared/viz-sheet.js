/* What every viz extension of ours does the same way: start, read the sheet, follow filters and settings, select marks.
 * The extension only says how data becomes a model and how the model is drawn.
 *
 *   const sheet = VizSheet.start({
 *     defaults,                         settings of the extension
 *     needs: (enc) => enc.columns,      truthy when enough is on the shelves to expect rows
 *     maxRows: (cfg) => 500,            read no more rows than this (optional)
 *     trustEmpty: () => false,          true when no rows is a likely answer, e.g. after a search (optional)
 *     build: (data, enc, cfg) => model,
 *     render: (model, cfg) => {},       also called when the size changes
 *     context: (model) => ({}),         what the Format dialog gets to know
 *     dialog: { width, height }
 *   });
 *   sheet.cfg, sheet.model, sheet.worksheet, sheet.ready (a promise), sheet.openFormat(), sheet.render(), sheet.select(rowNumbers, event)
 *
 * data = { rows: [{ field name: DataValue }], columns, more }     enc = { shelf id: [{ name }] }
 * Based on the loading code by Munshi Muntasir Islam (https://github.com/munshi4533/tableau-extensions).
 */
/* global tableau */
(function () {
  'use strict';
  if (window.VizSheet) return;
  const EMPTY_WAITS = [400, 800, 1500, 3000, 4500];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const same = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
  // SUM(Orders) → Orders, AGG(Rate) → Rate, DAY(Order Date) stays readable as Order Date
  const cleanName = (n) => { let s = String(n ?? ''); let m; while ((m = s.match(/^(?:SUM|AVG|MIN|MAX|CNTD?|COUNTD?|MEDIAN|ATTR|AGG|STDEVP?|VARP?|MDY|MY|(?:YEAR|QUARTER|MONTH|WEEK|DAY|HOUR|MINUTE|SECOND)(?:-Trunc)?|TRUNC_[A-Z]+)\((.*)\)$/i))) s = m[1]; return s.replace(/^\[|\]$/g, '').trim(); };
  function resolve (name, names) { if (names.includes(name)) return name; return names.find((n) => same(n, name)) || names.find((n) => same(cleanName(n), cleanName(name))) || null; }
  // Tableau sends the decimals of some databases (Postgres numeric) as text: nativeValue is then null, and the number is only in value
  function number (dv) { if (!dv) return null; const n = typeof dv.nativeValue === 'number' ? dv.nativeValue : typeof dv.value === 'number' ? dv.value : typeof dv.value === 'string' && dv.value.trim() ? Number(dv.value) : NaN; return Number.isFinite(n) ? n : null; }
  function text (dv) { const s = dv ? String(dv.formattedValue ?? dv.value ?? '').trim() : ''; return !s || /^%?null%?$/i.test(s) ? '' : s; }

  function start (o) {
    const api = { cfg: { ...o.defaults }, model: null, worksheet: null, data: null, enc: null };
    let loading = false; let again = false; let timer = 0; let sig = ''; let emptyTries = 0; let updTimer = 0; let size = '';
    const measure = () => document.body.clientWidth + 'x' + document.body.clientHeight;
    const draw = () => { size = measure(); try { o.render(api.model, api.cfg); } catch (e) { console.error(e); } };
    const model = () => { try { return o.build(api.data, api.enc, api.cfg); } catch (e) { console.error(e); return { error: e.message || String(e) }; } };
    function settings () {
      let saved = {}; try { const raw = tableau.extensions.settings.get('config'); if (raw) saved = JSON.parse(raw) || {}; } catch (e) { /* none */ }
      const before = o.maxRows && o.maxRows(api.cfg); api.cfg = { ...o.defaults, ...saved }; return !!o.maxRows && before !== o.maxRows(api.cfg);
    }
    function changed () { if (settings() && api.data) { load(); return; } if (api.data) api.model = model(); draw(); }
    function updating (on) {
      clearTimeout(updTimer);
      if (on && !document.getElementById('updating')) { const b = document.createElement('div'); b.id = 'updating'; b.className = 'ext-updating'; b.innerHTML = '<i></i>Updating…'; document.body.appendChild(b); }
      document.body.classList.toggle('is-updating', !!on);
    }
    const refresh = () => { clearTimeout(timer); timer = setTimeout(load, 40); };
    async function rows () {
      const top = (o.maxRows && o.maxRows(api.cfg)) || 20000; const page = Math.min(10000, top);
      const reader = await api.worksheet.getSummaryDataReaderAsync(page, { ignoreSelection: true, applyWorksheetFormatting: true });
      const out = []; let columns = []; const all = reader.totalRowCount;
      try {
        for (let p = 0; p < reader.pageCount && out.length < top; p++) {
          const d = await reader.getPageAsync(p); columns = d.columns;
          for (const r of d.data) { if (out.length >= top) break; const row = {}; for (const c of columns) row[c.fieldName] = r[c.index]; out.push(row); }
        }
      } finally { await reader.releaseAsync().catch(() => {}); }
      return { rows: out, columns, more: Math.max(0, (all || 0) - out.length) };
    }
    // the names Tableau knows for the measure menu have no Percentile, so its library fails on such a pill; a calculated field works
    const plain = (e) => { const t = e.message || String(e); return /not found for: percentile/i.test(t) ? 'Tableau cannot pass on a pill with the measure Percentile (PCT). Use a calculated field instead, for example PERCENTILE([Minutes], 0.9).' : t; };
    async function encodings () {
      const spec = await api.worksheet.getVisualSpecificationAsync(); const map = {}; if (spec.activeMarksSpecificationIndex < 0) return map;
      for (const e of spec.marksSpecifications[spec.activeMarksSpecificationIndex].encodings) (map[e.id] = map[e.id] || []).push(e.field);
      return map;
    }
    const signature = (d, enc) => JSON.stringify([Object.keys(enc).map((k) => [k, enc[k].map((f) => f.name)]), d.more, d.columns.map((c) => c.fieldName), d.rows.map((r) => d.columns.map((c) => { const v = r[c.fieldName]; return v ? [String(v.value), v.formattedValue] : 0; }))]);
    async function load () {
      if (loading) { again = true; return; }
      loading = true; again = false; let isNew = false; let waiting = false;
      if (api.data) updTimer = setTimeout(() => updating(true), 450);
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const [data, enc] = await Promise.all([rows(), encodings()]);
          // Tableau can answer with no rows in the middle of a filter change: keep what is shown and ask again
          if (!data.rows.length && api.data && api.data.rows.length && o.needs(enc) && emptyTries < (o.trustEmpty && o.trustEmpty() ? 1 : EMPTY_WAITS.length)) { updating(true); setTimeout(refresh, EMPTY_WAITS[emptyTries++]); waiting = true; break; }
          // the first answer of a slow sheet can be empty too: ask a few times before saying that there is nothing
          if (!data.rows.length && !api.data && o.needs(enc) && emptyTries < 3) { setTimeout(refresh, EMPTY_WAITS[emptyTries++]); waiting = true; break; }
          emptyTries = 0; const s = signature(data, enc);
          if (s !== sig || !api.model || api.model.error) { sig = s; api.data = data; api.enc = enc; api.model = model(); isNew = true; }
          break;
        } catch (e) {
          console.error(e); if (again) break;
          if (attempt === 0) { await new Promise((r) => setTimeout(r, 300)); continue; }
          if (!api.data) { api.model = { error: plain(e) }; isNew = true; }
        }
      }
      loading = false; if (!waiting || api.data) document.body.classList.remove('is-first-load'); if (!waiting) updating(false);
      if (isNew) draw(); if (again) load();
    }
    // row numbers as they were read (from 0); nothing = clear the selection
    async function select (list, ev) {
      const anchor = ev ? { x: ev.pageX, y: ev.pageY } : { x: 0, y: 0 };
      try { await api.worksheet.selectTuplesAsync(list.map((i) => i + 1), tableau.SelectOptions.Simple, { tooltipAnchorPoint: anchor }); } catch (e) { console.warn('Could not select', e); }
    }
    async function openFormat () {
      const url = new URL('format.html' + location.search, location.href).href; const d = o.dialog || {};
      try { await tableau.extensions.ui.displayDialogAsync(url, JSON.stringify({ ctx: api.model && !api.model.error && o.context ? o.context(api.model) : {}, defaults: o.defaults }), { width: d.width || 600, height: d.height || 740 }); } catch (e) { if (!(tableau.ErrorCodes && e.errorCode === tableau.ErrorCodes.DialogClosedByUser)) console.error(e); }
      changed();
    }
    async function init () {
      await tableau.extensions.initializeAsync({ configure: openFormat });
      api.worksheet = tableau.extensions.worksheetContent.worksheet; settings(); document.body.classList.add('is-first-load');
      const on = (type, fn, who = api.worksheet) => { try { who.addEventListener(tableau.TableauEventType[type], fn); } catch (e) { /* not in this version */ } };
      on('SummaryDataChanged', refresh); on('FilterChanged', refresh); on('SettingsChanged', changed, tableau.extensions.settings);
      let sizeTimer = 0; new ResizeObserver(() => { clearTimeout(sizeTimer); sizeTimer = setTimeout(() => { if (api.model && measure() !== size) draw(); }, 60); }).observe(document.body);
      // Tableau Server draws a blue border while the extension has the keyboard focus: hand it back after a click, unless someone is typing
      document.addEventListener('pointerup', (ev) => setTimeout(() => {
        if (ev.button !== 0 || document.querySelector('.ext-menu') || (document.activeElement && /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName))) return;
        try { window.parent.focus(); } catch (e) { /* not allowed here */ }
      }, 0));
      const v = document.querySelector('meta[name="ext-version"]'); console.log('[' + document.title + '] version', v ? v.content : '?');
      load();
    }
    Object.assign(api, { openFormat, select, refresh, render: draw });
    api.ready = init().catch((e) => { api.model = { error: e.message || String(e) }; draw(); });
    return api;
  }
  window.VizSheet = { start, esc, same, cleanName, resolve, number, text };
})();
