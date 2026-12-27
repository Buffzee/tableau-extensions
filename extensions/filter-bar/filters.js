/* The Tableau side of the Filter Bar: finds the filters on the sheets of a dashboard, reads them and changes them.
 *
 * It never creates a filter and never widens one. Which sheets a filter reaches is what the author ticked in Tableau
 * under Apply to Worksheets: Tableau keeps those sheets in step, so one call on one of them (the "lead") changes them all.
 *   FilterKit.scan(dashboard)            → every filter with the sheets it reaches (used by Format Extension only)
 *   FilterKit.read(dashboard, items)     → the current value of each item
 *   FilterKit.values(dashboard, item)    → the values to choose from (asked when a filter is opened, not before)
 *   FilterKit.apply(dashboard, item, v)  → v = null (all) | { keys: [...] } | { min, max }; returns the value Tableau now has
 * An item with param: true is a parameter of the workbook: kind 'choice' (one value of its list; "all" is its first value, item.home)
 * or 'text' (typed; "all" is empty). It has no sheets: what it changes is decided by the calculations that use it.
 */
/* global tableau */
(function () {
  'use strict';
  const DAY = 864e5;
  const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();
  const sheet = (dash, name) => dash.worksheets.find((w) => w.name === name);

  // ---------------------------------------------------------------- values
  // a day as a whole number (days since 1970), read from the text of the date, so the time zone of the computer plays no part
  function dayOf (dv) {
    if (!dv) return null;
    const v = dv.value instanceof Date ? dv.value.toISOString() : String(dv.value ?? '');
    const m = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); if (m) return Date.UTC(+m[1], m[2] - 1, +m[3]) / DAY;
    return dv.nativeValue instanceof Date && !isNaN(dv.nativeValue) ? Math.floor(dv.nativeValue.getTime() / DAY) : null;
  }
  function numOf (dv) { if (!dv || dv.value === null || dv.value === undefined || dv.value === '') return null; const n = typeof dv.nativeValue === 'number' ? dv.nativeValue : Number(dv.value); return Number.isFinite(n) ? n : null; }
  const keyOf = (dv) => (dv.value instanceof Date ? dv.value.toISOString() : String(dv.value));
  const textOf = (dv) => { const t = dv.formattedValue ?? dv.value; return t === '' ? '(blank)' : /^%null%$/i.test(String(t)) ? 'Null' : String(t); };

  function kindOf (f, type) {
    if (f.filterType === 'categorical') return 'list';
    if (f.filterType !== 'range') return null;
    return /date/i.test(type || '') || (!type && dayOf(f.minValue) !== null) ? 'dates' : 'numbers';
  }

  // ---------------------------------------------------------------- scan: one entry per filter and set of linked sheets
  async function scan (dash) {
    const here = new Set(dash.worksheets.map((w) => w.name)); const groups = []; const skipped = [];
    const lists = await Promise.all(dash.worksheets.map((w) => w.getFiltersAsync().then((l) => ({ w, l })).catch(() => ({ w, l: [] }))));
    const known = new Set(); // sheet + field that already belong to a group
    for (const { w, l } of lists) {
      for (const f of l) {
        // filters made by dashboard actions belong to their action
        if (/^action \(/i.test(f.fieldName) || /^:?measure names$/i.test(f.fieldName) || known.has(w.name + '\n' + f.fieldName)) continue;
        const type = f.filterType === 'range' ? await f.getFieldAsync().then((x) => x.dataType).catch(() => '') : '';
        const kind = kindOf(f, type);
        if (!kind) { if (!skipped.some((s) => s.field === f.fieldName)) skipped.push({ field: f.fieldName, type: f.filterType }); continue; }
        let sheets = [w.name];
        try { const on = await f.getAppliedWorksheetsAsync(); if (on && on.length) sheets = [w.name, ...on.filter((n) => n !== w.name && here.has(n))]; } catch (e) { /* an older Tableau: every sheet stands alone */ }
        // a sheet counts only if it really has the filter
        sheets = sheets.filter((n) => (lists.find((x) => x.w.name === n) || { l: [] }).l.some((x) => x.fieldName === f.fieldName));
        sheets.forEach((n) => known.add(n + '\n' + f.fieldName));
        groups.push({ field: f.fieldName, kind, time: /date-?time/i.test(type), sheets });
      }
    }
    return { groups: groups.sort((a, b) => b.sheets.length - a.sheets.length || a.field.localeCompare(b.field)), skipped, params: await scanParams(dash) };
  }

  // ---------------------------------------------------------------- parameters
  const listOf = (p) => (p.allowableValues && p.allowableValues.type === 'list' ? p.allowableValues.allowableValues || [] : null);
  const paramKind = (p) => (listOf(p) ? 'choice' : p.dataType === 'string' && (!p.allowableValues || p.allowableValues.type === 'all') ? 'text' : null);
  async function scanParams (dash) {
    const l = await dash.getParametersAsync().catch(() => []);
    return l.map((p) => ({ field: p.name, kind: paramKind(p), now: keyOf(p.currentValue), values: (listOf(p) || []).map((v) => ({ key: keyOf(v), text: textOf(v) })) })).filter((p) => p.kind);
  }
  function paramState (p, item) {
    if (!p || paramKind(p) !== item.kind) return { missing: true };
    const key = keyOf(p.currentValue); if (item.kind === 'text') return { kind: 'text', all: key === '', keys: [key], texts: [key] };
    const v = listOf(p).find((x) => keyOf(x) === key); return { kind: 'choice', all: item.home === undefined || key === item.home, keys: [key], texts: [textOf(v || p.currentValue)] };
  }
  const paramOf = async (dash, name) => (await dash.getParametersAsync()).find((p) => p.name === name);
  async function setParam (dash, item, v) {
    const p = await paramOf(dash, item.field); if (!p) throw new Error('The workbook has no parameter with this name');
    const key = v ? v.keys[0] : item.kind === 'text' ? '' : item.home; const of = item.kind === 'choice' ? listOf(p).find((x) => keyOf(x) === key) : null;
    if (item.kind === 'choice' && !of) throw new Error(`"${key}" is not in the list of the parameter`);
    await p.changeValueAsync(of ? of.nativeValue ?? of.value : key); return paramState(await paramOf(dash, item.field), item);
  }

  // ---------------------------------------------------------------- read
  function stateOf (f) {
    if (!f) return { missing: true };
    if (f.filterType === 'categorical') {
      const vals = f.appliedValues || [];
      const all = f.isAllSelected === true || (!vals.length && f.isAllSelected === undefined) || (f.isExcludeMode && !vals.length);
      return { kind: 'list', all, exclude: !all && !!f.isExcludeMode, keys: all ? [] : vals.map(keyOf), texts: all ? [] : vals.map(textOf) };
    }
    if (f.filterType === 'range') return { kind: 'range', minDay: dayOf(f.minValue), maxDay: dayOf(f.maxValue), minNum: numOf(f.minValue), maxNum: numOf(f.maxValue), nulls: f.includeNullValues };
    return { missing: true };
  }
  async function find (dash, name, field) { const w = sheet(dash, name); if (!w) return null; return (await w.getFiltersAsync()).find((f) => f.fieldName === field) || null; }
  const last = new Map(); // the filters of the last reading, to ask their values without reading the sheet again
  // asks each lead sheet once, however many of the filters it carries
  async function read (dash, items) {
    const asked = new Map();
    const ask = (n) => { if (!asked.has(n)) { const w = sheet(dash, n); asked.set(n, w ? w.getFiltersAsync().catch(() => []) : Promise.resolve([])); } return asked.get(n); };
    let params = null; if (items.some((it) => it.param)) params = await dash.getParametersAsync().catch(() => []);
    return Promise.all(items.map(async (it) => { if (it.param) return paramState(params.find((p) => p.name === it.field), it); const f = (await ask(it.leads[0])).find((x) => x.fieldName === it.field); if (f) last.set(it.leads[0] + '\n' + it.field, f); return stateOf(f); }));
  }

  async function values (dash, item) {
    if (item.param) { const p = await paramOf(dash, item.field); if (!p) throw new Error('The workbook no longer has the parameter ' + item.field); return { list: (listOf(p) || []).map((v) => ({ key: keyOf(v), text: textOf(v) })) }; }
    const f = last.get(item.leads[0] + '\n' + item.field) || await find(dash, item.leads[0], item.field); if (!f) throw new Error('This filter is no longer on the sheet ' + item.leads[0]);
    const d = await f.getDomainAsync(tableau.FilterDomainType ? tableau.FilterDomainType.Database : 'database');
    if (item.kind === 'list') { const seen = new Set(); return { list: d.values.map((v) => ({ key: keyOf(v), text: textOf(v) })).filter((v) => !seen.has(v.key) && seen.add(v.key)) }; }
    const of = item.kind === 'dates' ? dayOf : numOf; return { min: of(d.min), max: of(d.max) };
  }

  // ---------------------------------------------------------------- change
  let line = Promise.resolve(); // one change at a time, in the order they were made
  function apply (dash, item, v) { const p = line.then(() => change(dash, item, v)); line = p.catch(() => {}); return p; }
  const checked = new Set(); const alone = new Set(); // items whose sheets were found to be in step / not in step
  async function change (dash, item, v) {
    if (item.param) return setParam(dash, item, v);
    const id = item.field + '\n' + item.leads.join('\n');
    for (const lead of item.leads) await put(dash, lead, item, v);
    let now = stateOf(await find(dash, item.leads[0], item.field));
    if (item.kind === 'list' && v && !holds(now, v)) { // some values are known to Tableau by the text it shows
      const texts = v.keys.map((k, i) => (v.texts && v.texts[i]) || k);
      if (texts.some((t, i) => t !== v.keys[i])) { for (const lead of item.leads) await put(dash, lead, item, { keys: texts }); now = stateOf(await find(dash, item.leads[0], item.field)); }
    }
    // the first change of a filter: did another linked sheet follow? If not, each sheet gets its own call from now on
    const others = (item.sheets || []).filter((n) => !item.leads.includes(n) && sheet(dash, n));
    if (others.length && !checked.has(id)) {
      checked.add(id); const o = stateOf(await find(dash, others[0], item.field).catch(() => null));
      if (!o.missing && JSON.stringify(o) !== JSON.stringify(now)) alone.add(id);
    }
    if (alone.has(id)) for (const n of others) await put(dash, n, item, v).catch((e) => console.warn(n, e));
    return now;
  }
  function put (dash, name, item, v) {
    const w = sheet(dash, name); if (!w) return Promise.reject(new Error(`The sheet ${name} is not on this dashboard`));
    if (!v) return w.clearFilterAsync(item.field);
    if (item.kind === 'list') return w.applyFilterAsync(item.field, v.keys, tableau.FilterUpdateType ? tableau.FilterUpdateType.Replace : 'replace', { isExcludeMode: false });
    const dates = item.kind === 'dates';
    const o = { nullOption: tableau.FilterNullOption ? tableau.FilterNullOption.NonNullValues : 'non-null-values' };
    if (v.min !== null) o.min = dates ? new Date(v.min * DAY) : v.min;
    if (v.max !== null) o.max = dates ? new Date(v.max * DAY + (item.time ? DAY - 1000 : 0)) : v.max; // a field with a time: up to the end of the last day
    return w.applyRangeFilterAsync(item.field, o);
  }
  function holds (now, v) { if (now.missing || now.exclude) return false; if (now.all) return false; const s = new Set(now.keys); return s.size === v.keys.length && v.keys.every((k) => s.has(k)); }

  window.FilterKit = { scan, read, values, apply, sheet, same, DAY };
})();
