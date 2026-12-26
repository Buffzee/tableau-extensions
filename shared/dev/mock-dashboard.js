/* Adds a fake dashboard to mock-tableau.js, for previewing dashboard extensions in a normal browser.
 * A scenario returns { dashboard: { sheets: [names], filters: [{ field, sheets: [names], type, domain, applied }] } }:
 *   type 'categorical': domain = [values], applied = [values] (none = all), exclude = true for an exclude filter
 *   type 'range':       domain = [min, max], applied = [min, max]; dates are written '2026-11-22'
 *   type 'relative-date'
 * The sheets of one entry share the filter, like Apply to Worksheets → Selected Worksheets in Tableau.
 *
 * A sheet of data can be a function of the parameters: 'Sheet name': (values) => ({ columns, rows }), with params: [{ name, value }] in the scenario
 *
 * URL options:  &w=1200&h=90 = size of the extension on the page   &latency=300 = a slow Tableau Server
 *               &zone=fixed | stuck | refuse = the extension is not floating, Tableau ignores a resize, or refuses it (tests)
 *               &unlinked=1  = Tableau does not keep linked sheets in step (tests)   &bare=1 = no list of sheets under it
 */
(function () {
  const params = new URLSearchParams(location.search); const wait = (ms) => new Promise((r) => setTimeout(r, ms ?? (+params.get('latency') || 30)));
  Object.assign(window.tableau, {
    FilterType: { Categorical: 'categorical', Range: 'range', RelativeDate: 'relative-date', Hierarchical: 'hierarchical' },
    FilterUpdateType: { Add: 'add', All: 'all', Replace: 'replace', Remove: 'remove' },
    FilterDomainType: { Relevant: 'relevant', Database: 'database' },
    FilterNullOption: { NullValues: 'null-values', NonNullValues: 'non-null-values', AllValues: 'all-values' }
  });
  const params0 = () => window.tableau.extensions.worksheetContent.worksheet.getParametersAsync();
  const calls = window.__mockCalls = []; const log = (...a) => { calls.push(a); draw(); };
  const isDate = (v) => /^\d{4}-\d\d-\d\d/.test(String(v));
  const dv = (v) => { if (v === null) return { value: '%null%', nativeValue: null, formattedValue: 'Null' }; if (isDate(v)) return { value: v.length > 10 ? v : v + ' 00:00:00', nativeValue: new Date(v.slice(0, 10) + 'T00:00:00Z'), formattedValue: v }; if (v && typeof v === 'object') return { value: v.value, nativeValue: v.value, formattedValue: v.text }; return { value: v, nativeValue: v, formattedValue: String(v) }; };
  let store = null; let dash = null; let slot = null;

  function build () {
    const spec = window.MockTableau.data().dashboard || { sheets: [], filters: [] };
    // one record per filter and sheet; "group" is what Tableau keeps in step
    store = []; spec.filters.forEach((f, g) => f.sheets.forEach((s) => store.push({ g, sheet: s, field: f.field, type: f.type || 'categorical', domain: f.domain, dt: f.dataType, applied: f.applied || null, exclude: !!f.exclude, on: f.sheets })));
    const listeners = {};
    const shape = (r) => {
      const base = { worksheetName: r.sheet, fieldName: r.field, fieldId: '[' + r.field + ']', filterType: r.type,
        getFieldAsync: async () => ({ name: r.field, dataType: r.dt || (r.type === 'range' ? (isDate(r.domain[0]) ? 'date' : 'int') : 'string') }), getAppliedWorksheetsAsync: async () => { await wait(); return [...r.on]; } };
      if (r.type === 'categorical') return { ...base, isAllSelected: !r.applied, isExcludeMode: r.exclude, appliedValues: (r.applied || []).map(dv), getDomainAsync: async (t) => { await wait(); log('domain', r.sheet, r.field, t); return { type: t, values: r.domain.map(dv) }; } };
      if (r.type === 'range') { const [a, b] = r.applied || r.domain; return { ...base, minValue: dv(a), maxValue: dv(b), includeNullValues: !r.applied, getDomainAsync: async (t) => { await wait(); log('domain', r.sheet, r.field, t); return { type: t, min: dv(r.domain[0]), max: dv(r.domain[1]) }; } }; }
      return base;
    };
    const change = async (name, field, fn) => {
      await wait(); const r = store.find((x) => x.sheet === name && x.field === field); if (!r) throw new Error(`[mock] ${name} has no filter on ${field}`);
      store.filter((x) => (params.get('unlinked') ? x === r : x.g === r.g)).forEach((x) => { fn(x); (listeners[x.sheet] || []).forEach((l) => setTimeout(() => l({ fieldName: field, worksheet: { name: x.sheet } }), 5)); }); draw(); return field;
    };
    // the zone of the extension: floating, 1:1 with the page, with 40 px of dashboard above it
    const z = params.get('zone'); const app = document.getElementById('app'); const size = { width: app.clientWidth, height: +params.get('h') || 104 }; const pos = { x: 20, y: 40 };
    const saved = JSON.parse(sessionStorage.getItem('mock.zone') || 'null'); if (saved) { Object.assign(size, saved); app.style.height = size.height + 'px'; }
    const me = { id: 7, name: 'Filter Bar', type: 'extension', isFloating: z !== 'fixed', isVisible: true, get position () { return { ...pos }; }, get size () { return { ...size }; } };
    Object.defineProperty(window.tableau.extensions, 'dashboardObjectId', { get: () => 7, configurable: true });
    dash = { name: 'Mock dashboard', size: { width: 3200, height: +params.get('dh') || 1440 }, objects: [me], getParametersAsync: async () => { await wait(); return params0(); }, getDashboardObjectById: (id) => (id === 7 ? me : undefined),
      moveAndResizeDashboardObjectsAsync: async (l) => {
        log('zone', { ...l[0] }); await wait(); if (z === 'refuse') throw new Error('[mock] refused'); if (z === 'stuck') return;
        Object.assign(size, { width: l[0].width, height: l[0].height }); Object.assign(pos, { x: l[0].x, y: l[0].y }); app.style.height = size.height + 'px'; sessionStorage.setItem('mock.zone', JSON.stringify(size));
      },
      worksheets: spec.sheets.map((name) => ({
      name,
      // { dashboard: { data: { 'Sheet name': { columns: [{ fieldName, dataType }], rows: [[M.dv(...), ...]] } } } }
      getSummaryDataReaderAsync: async () => {
        log('data', name); await wait(); const src = (spec.data || {})[name] || { columns: [], rows: [] }; const d = typeof src === 'function' ? src(Object.fromEntries((await params0()).map((p) => [p.name, p.currentValue.value]))) : src; const columns = d.columns.map((c, index) => ({ ...c, index }));
        slot = { columns, data: d.rows }; // like Tableau: one table for the whole extension, so a page belongs to the reader that was opened last
        return { pageCount: d.rows.length ? 1 : 0, totalRowCount: d.rows.length, getPageAsync: async () => { await wait(); if (!slot) throw new Error('[mock] the table was released'); return slot; }, releaseAsync: async () => { slot = null; } };
      },
      getFiltersAsync: async () => { await wait(); log('filters', name); return store.filter((x) => x.sheet === name).map(shape); },
      applyFilterAsync: (field, values, how, o) => { log('apply', name, field, values, how, o); return change(name, field, (x) => { const ok = x.domain.filter((d) => values.includes(d === null ? '%null%' : typeof d === 'object' ? d.text : String(d))); x.applied = ok.map((d) => d); x.exclude = !!(o && o.isExcludeMode); }); },
      applyRangeFilterAsync: (field, o) => { log('range', name, field, { min: o.min instanceof Date ? o.min.toISOString() : o.min, max: o.max instanceof Date ? o.max.toISOString() : o.max, nullOption: o.nullOption }); const t = (v, d) => (v === undefined ? d : v instanceof Date ? v.toISOString().slice(0, 10) : v); return change(name, field, (x) => { x.applied = [t(o.min, x.domain[0]), t(o.max, x.domain[1])]; }); },
      clearFilterAsync: (field) => { log('clear', name, field); return change(name, field, (x) => { x.applied = null; x.exclude = false; }); },
      addEventListener: (type, fn) => { if (type === 'summary-data-changed' && typeof (spec.data || {})[name] === 'function') { let on = true; params0().then((l) => l.forEach((p) => p.addEventListener('parameter-changed', () => setTimeout(() => on && fn({}), 400)))); return () => { on = false; }; } if (type === 'filter-changed') (listeners[name] = listeners[name] || []).push(fn); return () => {}; }
    })) };
    // for tests: what a sheet has now, and a change made elsewhere in Tableau
    window.__mockFilter = (name, field) => store.find((x) => x.sheet === name && x.field === field);
    window.__mockOutside = (name, field, applied) => change(name, field, (x) => { x.applied = applied; });
    return dash;
  }
  Object.defineProperty(window.tableau.extensions, 'dashboardContent', { get: () => ({ dashboard: dash || build() }) });

  // the extension gets a zone of its own on the page, and the sheets are listed under it
  document.addEventListener('DOMContentLoaded', () => {
    const app = document.getElementById('app'); const w = params.get('w'); const h = params.get('h');
    const st = document.createElement('style'); st.textContent = `body{overflow:auto}#mock-zone{position:relative;z-index:5;width:${w ? w + 'px' : '100%'};height:${h || 104}px}#app{inset:0 0 auto 0;height:${h || 104}px}`; document.head.appendChild(st);
    const holder = document.createElement('div'); holder.id = 'mock-zone'; app.before(holder); holder.appendChild(app); // the sheets stay where they are when the zone grows over them
    if (params.get('bare') || window.parent !== window) return;
    const box = document.createElement('div'); box.id = 'mock-sheets'; holder.after(box);
    box.style.cssText = 'margin:22px 12px;font:12px/1.5 -apple-system,Segoe UI,Arial,sans-serif;color:#52514e'; draw();
  });
  function draw () {
    const box = document.getElementById('mock-sheets'); if (!box || !dash) return; const esc = (s) => String(s).replace(/[&<]/g, (c) => ({ '&': '&amp;', '<': '&lt;' }[c]));
    box.innerHTML = '<p style="margin:0 0 8px">Preview with made-up data. The sheets of the dashboard, and what each of them is filtered to now:</p><div style="display:flex;flex-wrap:wrap;gap:8px">' + dash.worksheets.map((s) => `<div style="border:1px solid #dcdbd5;border-radius:8px;padding:8px 11px;background:#fff;min-width:190px"><b style="color:#0b0b0b">${esc(s.name)}</b>${store.filter((x) => x.sheet === s.name).map((x) => `<br>${esc(x.field)}: ${!x.applied ? 'all' : esc(x.applied.map((v) => (v === null ? 'Null' : typeof v === 'object' ? v.text : v)).join(x.type === 'range' ? ' to ' : ', '))}`).join('') || '<br>no filter'}</div>`).join('') + '</div>';
  }
})();
