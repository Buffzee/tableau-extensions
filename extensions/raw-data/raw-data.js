/* Raw Data Export – Tableau Viz Extension
 * A small sheet that turns a click on another card into a file. How it goes:
 *   1. a ⬇ button (shared/raw-button.js) writes "set|from|to|stamp|number" into a text parameter
 *   2. the filter of this sheet reads that parameter, so Tableau itself picks the rows; without a request it lets none through
 *   3. this page waits until the sheet answers with that same request, reads its rows in pages and builds the file here
 *   4. it empties the parameter: the sheet is idle again and the button stops turning
 * The rows go from Tableau into a file on the same computer. The page sends nothing anywhere.
 */
/* global tableau, ExtFonts, ExtMenu, MemberColors, TableFile */
'use strict';

(function () {
  const DEFAULTS = {
    param: 'Download Request',
    columns: [], // [{ name, label, off }] in the order of the file; [] = every column of the table as it comes
    newColumns: true, // columns that are not in the list yet go at the end (off: they are left out)
    table: '', // the logical table to read, when the data source has more than one
    checks: '', // a line per download: Name = column, column | how the number is made
    maxRows: 1000000, // more rows than this: no file, but a request for a filter. A file never holds a part of the rows without saying so
    files: false, // more rows than that: ask again for file 1 of 4 and so on (|1|4 at the end; the filter calculation splits the rows). Off = "Filter first"
    filesShort: true, // those files hold only the columns that prove the number, when the download has such a list
    format: 'auto', // auto = Excel, and CSV above AUTO_MAX rows | xlsx | csv
    prefix: '', // in front of the file name
    about: true, // a second Excel sheet: what was asked, when, the filters
    showButton: true, ownSet: 'All Rows', buttonText: 'Export raw data',
    look: 'solid', accent: '#e8503a', corners: 'round', fontFamily: 'lato', textSize: 0 // solid | outline; 0 = follows the height
  };
  const AUTO_MAX = 300000; const XLSX_MAX = 1048575; const PAGE = 10000; const LIMIT = 1000000; /* what Tableau gives an extension */ const OLD = 5 * 60000;
  const WAITS = [0, 250, 600, 1200, 2500, 4000, 6000]; // the sheet may still answer with the previous rows for a moment; a change of its data ends a wait
  const svg = (d, w = 2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICON = { down: svg('<path d="M12 4v11"/><path d="m7 10.5 5 5 5-5"/><path d="M5 20h14"/>', 2.2), ok: svg('<path d="M20 6 9 17l-5-5"/>', 2.8), bad: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.4v.1"/>', 2.2), x: svg('<path d="M18 6 6 18M6 6l12 12"/>', 2.4) };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const same = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase(); const count = (n) => Number(n).toLocaleString('en-US'); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const $ = (id) => document.getElementById(id);
  let cfg = { ...DEFAULTS }; let sheet = null; let state = { is: 'idle' }; let job = null; let again = false; let timer = 0; let hide = 0;
  let tables = null; // [{ id, caption, columns: [{ id, name, type }] }], asked once

  // ================================================================ start
  async function init () {
    try { await tableau.extensions.initializeAsync({ configure: openFormatDialog }); } catch (e) { show({ is: 'bad', title: 'Could not start the extension', text: e.message || String(e) }); return; }
    sheet = tableau.extensions.worksheetContent.worksheet; loadSettings();
    sheet.addEventListener(tableau.TableauEventType.SummaryDataChanged, soon);
    try { tableau.extensions.settings.addEventListener(tableau.TableauEventType.SettingsChanged, () => { loadSettings(); draw(); listen(); }); } catch (e) { /* n/a */ }
    new ResizeObserver(() => draw()).observe($('app'));
    $('app').addEventListener('click', onClick);
    ExtMenu.attach(() => [ExtMenu.authoring() && { label: 'Format Extension…', icon: 'format', action: openFormatDialog }, last && { label: 'Save the last file again', icon: 'download', action: () => save(last) }]);
    draw(); await listen(); check();
  }
  function loadSettings () {
    let s = {}; try { s = JSON.parse(tableau.extensions.settings.get('config') || '{}') || {}; } catch (e) { s = {}; }
    cfg = { ...DEFAULTS, ...s }; const accent = MemberColors.hex(cfg.accent) || DEFAULTS.accent; const st = document.documentElement.style;
    st.setProperty('--accent', accent); st.setProperty('--on-accent', MemberColors.ink(accent)); st.setProperty('--r', { square: '0', soft: '6px', pill: '99px' }[cfg.corners] || '10px'); ExtFonts.use(cfg.fontFamily, draw);
  }
  async function asked () { const p = await param(); return p ? String(p.currentValue.value ?? '') : ''; }
  async function param () { const l = await sheet.getParametersAsync(); return l.find((p) => same(p.name, cfg.param)) || null; }
  const heard = new Set();
  async function listen () { try { const p = await param(); if (p && !heard.has(p.name)) { heard.add(p.name); p.addEventListener(tableau.TableauEventType.ParameterChanged, soon); } } catch (e) { console.warn(e); } }

  // ================================================================ requests
  let wake = null;
  function soon () { if (wake) wake(); clearTimeout(timer); timer = setTimeout(check, 60); }
  function parse (value) { const [set, from, to, stamp, number, k, n] = String(value || '').split('|'); return set && stamp ? { value: String(value), set, from: from || '', to: to || '', stamp, number: number ? +number : null, k: +k || 0, n: +n || 0 } : null; }
  const doneKey = () => 'rawdata.done.' + sheet.name;
  const wasDone = (r) => { try { return sessionStorage.getItem(doneKey()) === r.stamp; } catch (e) { return handled === r.stamp; } }; let handled = '';
  async function check () {
    const mine = job; if (mine) again = true;
    let r = null; try { r = parse(await asked()); } catch (e) { console.warn(e); }
    // a newer request while a file is being read: the sheet has other rows now, so the first file cannot be finished
    if (mine) { if (r && r.value !== mine.r.value) mine.stop = true; return; }
    if (job || !r || r.stamp === handled || wasDone(r)) return;
    // a request that was saved with the workbook is not a click of today
    if (Date.now() - parseInt(r.stamp, 36) > OLD) { clear(r); return; }
    handled = r.stamp; try { sessionStorage.setItem(doneKey(), r.stamp); } catch (e) { /* storage blocked */ }
    job = { r, stop: false }; again = false;
    try { await run(job); } catch (e) { if (!job.stop) { console.error(e); show({ is: 'bad', title: 'No file: ' + r.set, text: reason(e) }); } else show({ is: 'idle' }); }
    const p = clear(r, job.stop ? '' : job.next); job = null; await p; if (again) { again = false; check(); }
  }
  async function clear (r, next = '') { try { if (await asked() === r.value) await (await param()).changeValueAsync(next); } catch (e) { console.warn(e); } }
  function reason (e) { const t = e.message || String(e); return /permission|denied|not authori[sz]ed|full data/i.test(t) ? 'Needs "Download Full Data"' : t; }
  const halt = (j) => { if (j.stop) throw new Error('stopped'); };

  // the one row of the sheet: the request it was filtered for, and the counts
  async function answer (value) {
    const reader = await sheet.getSummaryDataReaderAsync(100, { ignoreSelection: true });
    try {
      if (!reader.pageCount) return null; const page = await reader.getPageAsync(0); if (!page.data.length) return null;
      const row = page.data.find((d) => d.some((v) => String(v.value) === value || String(v.formattedValue) === value)); if (!row) return { other: true };
      const counts = page.columns.map((c) => ({ name: clean(c.fieldName), v: native(row[c.index]) })).filter((c) => typeof c.v === 'number' && isFinite(c.v)); return { counts };
    } finally { await reader.releaseAsync().catch(() => {}); }
  }
  const clean = (n) => String(n || '').replace(/^(SUM|AVG|MIN|MAX|CNT|CNTD|COUNT|COUNTD|AGG|ATTR)\((.*)\)$/i, '$2');

  async function readTables () {
    if (tables) return tables; const list = await sheet.getUnderlyingTablesAsync(); const out = [];
    for (const t of list) { const d = await sheet.getUnderlyingTableDataAsync(t.id, { maxRows: 1, includeAllColumns: true, ignoreSelection: true }); out.push({ id: t.id, caption: t.caption || t.id, columns: d.columns.map((c) => ({ id: c.fieldId, name: c.fieldName, type: c.dataType })) }); }
    // a sheet without rows can answer without columns: ask again next time
    if (out.length && out.every((t) => t.columns.length)) tables = out; return out;
  }
  // the columns that prove the number of this download come first in its file, also when they are left out of the others
  function proofOf (set) {
    for (const l of String(cfg.checks || '').split('\n')) { const at = l.indexOf('='); if (at < 0 || !same(l.slice(0, at), set)) continue; const [cols, ...how] = l.slice(at + 1).split('|'); return { cols: cols.split(',').map((c) => c.trim()).filter(Boolean), how: how.join('|').trim() }; }
    return { cols: [], how: '' };
  }
  function choose (columns, first) {
    const listed = cfg.columns.map((c) => ({ set: c, col: columns.find((x) => same(x.name, c.name)) })).filter((x) => x.col); const names = new Set(listed.map((x) => x.col.name));
    const rest = cfg.newColumns || !listed.length ? columns.filter((c) => !names.has(c.name)) : [];
    const file = [...listed.filter((x) => !x.set.off).map((x) => ({ ...x.col, label: x.set.label || x.col.name })), ...rest.map((c) => ({ ...c, label: c.name }))];
    const lead = first.map((n) => file.find((c) => same(c.name, n) || same(c.label, n)) || columns.filter((c) => same(c.name, n)).map((c) => ({ ...c, label: (listed.find((x) => x.col === c) || { set: {} }).set.label || c.name }))[0]).filter(Boolean);
    return [...new Set(lead), ...file.filter((c) => !lead.includes(c))];
  }

  async function run (j) {
    const { r } = j; const t0 = Date.now(); show({ is: 'busy', title: r.set, text: 'Asking Tableau for the rows…', p: 3 });
    let a = null; for (const w of WAITS) { if (w) await Promise.race([sleep(w), new Promise((ok) => { wake = ok; })]); halt(j); a = await answer(r.value); if (a && !a.other) break; }
    if (!a || a.other) { show({ is: 'done', off: true, title: `${r.set}: no rows`, text: a ? 'The sheet did not take the request.' : 'Nothing in this period and filters' }); return; }
    const most = Math.min(LIMIT, +cfg.maxRows > 0 ? +cfg.maxRows : LIMIT); const tooMany = (n) => {
      // all of them in 2, 4, 8 or 16 files, with room for parts that are not equal
      const files = [2, 4, 8, 16].find((k) => n / k <= most * 0.8);
      if (cfg.files && !r.n && files) { series = { set: r.set, total: n, number: r.number, rows: 0, files: [], n: files }; j.next = partOf(r, 1, files); show({ is: 'busy', title: r.set, text: `${count(n)} rows, in ${files} files…`, p: 2 }); return; }
      show({ is: 'bad', title: `${count(n)} rows are too many`, text: `Filter first: ${count(most)} fit in a file` });
    };
    if (r.n && (!series || series.set !== r.set || series.n !== r.n || series.files.length !== r.k - 1)) { show({ is: 'idle' }); return; } // a file of a download that was stopped
    if (a.counts.length && a.counts[0].v > most) { tooMany(a.counts[0].v); return; } // the first count is the count of the rows
    halt(j); const all = await readTables(); const t = all.find((x) => same(x.caption, cfg.table)) || all[0]; if (!t) throw new Error('This sheet has no table behind it: put a count of the rows on Counts.');
    const proof = proofOf(r.set); let cols = choose(t.columns, proof.cols); if (r.n && cfg.filesShort && proof.cols.length) cols = cols.filter((c) => proof.cols.some((n) => same(n, c.name) || same(n, c.label))); if (!cols.length) throw new Error('No column is chosen in Format Extension.'); halt(j);
    const opt = { ignoreSelection: true, includeDataValuesOption: tableau.IncludeDataValuesOption ? tableau.IncludeDataValuesOption.OnlyNativeValues : 'only-native-values' };
    if (cols.length < t.columns.length && cols.every((c) => c.id)) opt.columnsToIncludeById = cols.map((c) => c.id); else opt.includeAllColumns = true;
    const reader = await sheet.getUnderlyingTableDataReaderAsync(t.id, PAGE, opt); let rows = 0; const total = reader.totalRowCount; if (total > most) { await reader.releaseAsync().catch(() => {}); tooMany(total); return; } let file; let kind; const meta = { sheet: 'Data' };
    try {
      kind = r.n || cfg.format === 'csv' || total > XLSX_MAX || (cfg.format !== 'xlsx' && total > AUTO_MAX) ? 'csv' : 'xlsx'; // the files of one download are all alike
      const filters = kind === 'xlsx' && cfg.about ? await filtersNow() : [];
      file = TableFile.create(kind, { columns: cols.map((c) => ({ name: c.label, type: c.type })), sheet: meta.sheet, about: cfg.about ? () => [['Rows behind', r.set], ...(proof.how ? [['How the number is made', proof.how]] : []), ...(proof.cols.length ? [['Check it with', cols.slice(0, proof.cols.length).filter((c) => proof.cols.some((n) => same(n, c.name) || same(n, c.label))).map((c) => c.label).join(', ')]] : []), ['From', r.from || 'all dates'], ['To', r.to || 'all dates'], ['Rows', rows], ...(r.number === null ? [] : [['Number on the card', r.number]]), ...a.counts.filter((c) => c.v !== rows).map((c) => [c.name, c.v]), ...filters, ['Saved', stampText(new Date())]] : null });
      let at = null;
      for (let i = 0; i < reader.pageCount; i++) {
        halt(j); const page = await reader.getPageAsync(i); halt(j);
        at = at || cols.map((c) => { const k = page.columns.findIndex((x) => (c.id && x.fieldId === c.id) || x.fieldName === c.name); return k < 0 ? -1 : page.columns[k].index ?? k; });
        await file.add(page.data.map((d) => at.map((k) => (k < 0 || !d[k] ? null : native(d[k])))));
        rows += page.data.length; show(r.n ? { is: 'busy', title: `${r.set}: file ${r.k} of ${r.n}`, text: `${count(series.rows + rows)} of ${count(series.total)} rows`, p: Math.max(3, Math.min(97, Math.round((series.rows + rows) / series.total * 97))) } : { is: 'busy', title: r.set, text: `${count(rows)} of ${count(total)} rows`, p: Math.max(3, Math.round(rows / total * 97)) }); await sleep(0);
      }
    } finally { await reader.releaseAsync().catch(() => {}); }
    // the rows belong to this request only if the parameter never changed on the way
    if (await asked() !== r.value) j.stop = true; halt(j); const blob = await file.finish(); halt(j);
    const made = { blob, name: fileName(r, kind) }; save(made); if (!r.n) last = [made];
    if (r.n) {
      series.rows += rows; series.files.push(made); if (rows !== total) throw new Error(`File ${r.k} has only ${count(rows)} of ${count(total)} rows`);
      if (r.k < r.n) { j.next = partOf(r, r.k + 1, r.n); return; }
      const q = series; const card = q.number === null || q.number === q.total; last = q.files; series = null;
      show({ is: 'done', off: q.rows !== q.total || !card, title: `${count(q.rows)} rows · ${r.n} CSV files`, text: q.rows !== q.total ? `The sheet counts ${count(q.total)}` : !card ? `The card shows ${count(q.number)}: other filters?` : r.set }); return;
    }
    // the sheet counted the rows too: say so when the file does not agree
    const c = a.counts; const fits = !c.length || c.some((x) => x.v === rows); const more = c.filter((x) => x.v !== rows).map((x) => `${count(x.v)} ${x.name}`).join(' · ');
    // the card the click came from: its number is one of these, unless its sheet has other filters than this one
    const card = r.number === null || r.number === rows || c.some((x) => x.v === r.number);
    show({ is: 'done', off: !fits || !card || rows !== total, title: `${count(rows)} rows · ${kind === 'xlsx' ? 'Excel' : 'CSV'}`, text: rows !== total ? `Only the first ${count(rows)} of ${count(total)}` : !fits ? `The sheet counts ${more}` : !card ? `The card shows ${count(r.number)}: other filters?` : more ? `${r.set} · ${more}` : r.set });
    console.log(`[Raw Data Export] ${rows} rows, ${cols.length} columns, ${kind}, ${Date.now() - t0} ms`);
  }
  // Tableau sends the decimals of some databases (Postgres numeric) as text: nativeValue is then null, and the number is only in value.
  // A number too long to be exact stays text.
  function native (dv) {
    if (dv.nativeValue !== null && dv.nativeValue !== undefined) return dv.nativeValue === '%null%' ? null : dv.nativeValue;
    const v = dv.value; if (typeof v !== 'string') return v === undefined ? null : v; const n = v.trim() ? Number(v) : NaN;
    if (Number.isFinite(n)) return Math.abs(n) > Number.MAX_SAFE_INTEGER ? v : n; return dv.nativeValue === undefined && v !== '%null%' ? v : null;
  }
  async function filtersNow () {
    try {
      const l = await sheet.getFiltersAsync(); const out = [];
      l.forEach((f) => { if (/download/i.test(f.fieldName)) return; if (f.filterType === 'categorical') { if (!f.isAllSelected && f.appliedValues && f.appliedValues.length) out.push([`Filter: ${clean(f.fieldName)}`, (f.isExcludeMode ? 'not ' : '') + f.appliedValues.slice(0, 50).map((v) => v.formattedValue ?? v.value).join(', ') + (f.appliedValues.length > 50 ? ` and ${f.appliedValues.length - 50} more` : '')]); } else if (f.filterType === 'range' && f.minValue && f.maxValue) out.push([`Filter: ${clean(f.fieldName)}`, `${f.minValue.formattedValue ?? f.minValue.value} to ${f.maxValue.formattedValue ?? f.maxValue.value}`]); });
      return out;
    } catch (e) { return []; }
  }
  const two = (n) => String(n).padStart(2, '0'); const stampText = (d) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`;
  function fileName (r, kind) { return [cfg.prefix, r.set + (r.n ? ` (file ${r.k} of ${r.n})` : ''), r.from && r.to ? (r.from === r.to ? r.from : `${r.from} to ${r.to}`) : r.from || r.to || stampText(new Date()).slice(0, 10)].filter(Boolean).join(' ').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '-').trim() + '.' + kind; }

  // ================================================================ the file
  let last = null; let series = null; // last = the files that the button can save again; series = a download in several files
  const partOf = (r, k, n) => [r.set, r.from, r.to, Date.now().toString(36), '', k, n].join('|');
  function save (f) { const url = URL.createObjectURL(f.blob); const a = document.createElement('a'); a.href = url; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); }

  // ================================================================ the button
  function show (s) { state = s; clearTimeout(hide); if (s.is === 'done' || s.is === 'bad') hide = setTimeout(() => { state = { is: 'idle' }; last = null; draw(); }, s.is === 'done' && !s.off ? 60000 : 20000); draw(); }
  function draw () {
    const app = $('app'); const h = app.clientHeight; const w = app.clientWidth; const px = +cfg.textSize || Math.max(10, Math.min(15, Math.round(Math.min(h, 52) * 0.3), Math.round(w / 15))); app.style.setProperty('--f', px + 'px');
    app.className = `rd-root look-${cfg.look}${h < px * 2.7 ? ' is-low' : ''}`; const s = state; const tip = s.title ? `${s.title}. ${s.text || ''}` : '';
    const text = `<span class="rd-text"><b dir="auto">${esc(s.title)}</b><span dir="auto">${esc(s.text)}</span></span>`;
    if (s.is === 'busy') { const was = app.querySelector('.rd-busy'); if (was) { was.style.setProperty('--p', s.p + '%'); was.querySelector('.rd-text').outerHTML = text; was.title = tip; return; } app.innerHTML = `<div class="rd-box rd-busy" title="${esc(tip)}" style="--p:${s.p}%"><i></i>${text}<button type="button" class="rd-x" data-act="stop" aria-label="Cancel" title="Cancel">${ICON.x}</button></div>`; return; }
    if (s.is === 'done') { app.innerHTML = last ? `<button type="button" class="rd-box rd-done${s.off ? ' is-off' : ''}" data-act="again" title="${esc(tip)} Click to save ${last.length > 1 ? 'the files' : 'the file'} again.">${s.off ? ICON.bad : ICON.ok}${text}</button>` : `<div class="rd-box rd-done is-off" title="${esc(tip)}">${ICON.bad}${text}</div>`; return; }
    if (s.is === 'bad') { app.innerHTML = `<div class="rd-box rd-bad" title="${esc(tip)}">${ICON.bad}${text}</div>`; return; }
    app.innerHTML = cfg.showButton ? `<button type="button" class="rd-box rd-go" data-act="own" title="${esc(`Download: ${cfg.ownSet}`)}">${ICON.down}<span dir="auto">${esc(cfg.buttonText)}</span></button>` : ExtMenu.authoring() ? '<div class="rd-box rd-hint">Downloads show their progress here</div>' : '';
  }
  async function onClick (e) {
    const b = e.target.closest('[data-act]'); if (!b) return; const act = b.dataset.act;
    if (act === 'stop') { if (job) job.stop = true; show({ is: 'idle' }); } else if (act === 'again') { (last || []).forEach(save); } else if (act === 'own') {
      try { const p = await param(); if (!p) { show({ is: 'bad', title: 'No parameter', text: `The workbook has none named "${cfg.param}".` }); return; } show({ is: 'busy', title: cfg.ownSet, text: 'Asking Tableau for the rows…', p: 2 }); listen(); await p.changeValueAsync([cfg.ownSet.replace(/\|/g, ' ').trim(), '', '', Date.now().toString(36)].join('|')); soon(); } catch (er) { show({ is: 'bad', title: 'No file', text: er.message || String(er) }); }
    }
  }

  // ================================================================ Format Extension
  async function openFormatDialog () {
    let list = []; let params = []; try { params = (await sheet.getParametersAsync()).filter((p) => p.dataType === 'string').map((p) => p.name); } catch (e) { /* none */ }
    try { list = await Promise.race([readTables(), sleep(8000).then(() => [])]); } catch (e) { console.warn(e); }
    const url = new URL('format.html' + window.location.search, window.location.href).href;
    try { await tableau.extensions.ui.displayDialogAsync(url, JSON.stringify({ ctx: { params, tables: list.map((t) => ({ caption: t.caption, columns: t.columns.map((c) => ({ name: c.name, type: c.type })) })) }, defaults: DEFAULTS }), { width: 560, height: 720 }); } catch (e) { if (!(tableau.ErrorCodes && e.errorCode === tableau.ErrorCodes.DialogClosedByUser)) console.error(e); }
    loadSettings(); draw(); listen();
  }

  { const v = document.querySelector('meta[name="ext-version"]'); console.log('[' + document.title + '] version', v ? v.content : '?'); }
  init();
})();
