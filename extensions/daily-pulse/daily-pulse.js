/* Daily Pulse – Tableau Viz Extension
 * One KPI per day, from the first day on, split by the members of a dimension (e.g. order type):
 *   Lines     = a line per member on one scale
 *   Stacked   = a slim column per day, the smallest member on the floor so its movement stays readable
 *   Separate  = a lane per member, each with its own scale
 *   % share   = every day as 100%
 * Day / Week / Month: picked by itself so the columns never get too thin, or by the viewer.
 * Click a name to see that member alone; drag over the chart to zoom into those days.
 * Optional: weekends, dated events, highest day, 7-day average, values on the columns.
 * Days without rows are 0 for a sum or a count, and a gap for a % or a unique count.
 *
 * Drawn with one SVG path per member, so many months stay as light as a few days.
 * Loading, selection and number formats follow Month Compare by Munshi Muntasir Islam
 * (https://github.com/munshi4533/tableau-extensions).
 */
/* global tableau, ExtMenu, InfoText, RawButton, MemberColors, StdKit */
'use strict';

(function () {
  const DAY = 864e5;
  const MON = StdKit.MON; const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const DEFAULTS = {
    title: '', showTitle: true, showSubtitle: true, titleIcon: true, info: '', infoColor: '#6b6a66', infoFill: false, kpiName: '',
    rawBtn: false, rawSet: '', rawParam: 'Download Request', // ⬇ next to the title: asks the Raw Data Export sheet for the rows
    chart: 'lines', // lines | stack | lanes | share
    btnChart: true, // the view buttons on the chart
    grain: 'auto', // auto | day | week | month
    btnGrain: true, // Day / Week / Month on the chart
    range: 0, // the last N days (0 = all)
    weekStart: 0, // 0 = Sunday, 1 = Monday, 6 = Saturday
    addsUp: 'auto', // auto | yes | no: may days and members be added up?
    lastDay: 'auto', // the last day is not complete: auto (when it is today) | partial | full
    memberColors: {}, memberOrder: [], barColor: '#2a78d6',
    weekend: 'frisat', // none | frisat | satsun
    events: [], // [{ d: 'yyyy-mm-dd', t: 'text' }]
    peak: true, avg7: false, values: false, // highest day, 7-day average, values on the columns
    showLegend: true, // the names above the chart
    showTotals: true, // the totals next to the names
    showYAxis: true, gridlines: true, corners: 'soft', // square | soft | round
    lineSmooth: true, area: true, animate: true,
    changeColor: 'up', // a rise is: up (green) | down (red) | none (grey)
    accent: '#2a78d6', avgColor: '#101114',
    fontFamily: 'lato', titleSize: 15, axisSize: 11, legendSize: 12,
    tipStyle: 'light', background: 'transparent', bgColor: '#ffffff'
  };
  const MAX_MEMBERS = 8; const OTHERS = '\u0001others';

  let cfg = { ...DEFAULTS };
  let worksheet = null; let model = null; let lastData = null;
  let view = {}; // this session: chart, grain, focus, from, to
  const $ = (id) => document.getElementById(id);

  // ================================================================ init + data (same loading as the other extensions)
  async function init () {
    try { await tableau.extensions.initializeAsync({ configure: openFormatDialog }); } catch (e) { showEmpty('<b>Could not start the extension.</b><br>' + esc(e.message || e)); return; }
    worksheet = tableau.extensions.worksheetContent.worksheet; RawButton.setup(worksheet, () => cfg);
    loadSettings(); ExtFonts.use(cfg.fontFamily);
    try { view = JSON.parse(sessionStorage.getItem(viewKey()) || '{}') || {}; } catch (e) { view = {}; }
    document.body.classList.add('is-first-load');
    worksheet.addEventListener(tableau.TableauEventType.SummaryDataChanged, refresh);
    try { worksheet.addEventListener(tableau.TableauEventType.FilterChanged, refresh); } catch (e) { /* n/a */ }
    try { tableau.extensions.settings.addEventListener(tableau.TableauEventType.SettingsChanged, settingsChanged); } catch (e) { /* n/a */ }
    const ro = new ResizeObserver(debounce(() => { if (model && (document.body.clientWidth !== drawn.w || document.body.clientHeight !== drawn.h)) render(); }, 60));
    ro.observe(document.body);
    $('controls').addEventListener('click', onControl);
    $('legend').addEventListener('click', onLegend);
    document.addEventListener('click', (e) => { if (selected && !e.target.closest('.dp-hit, .dp-controls, .dp-legend, .sk-bar, .sk-pop, .ext-menu')) clearSelection(); });
    // Tableau Server draws a blue focus border while the extension has the keyboard focus: hand it back after a click
    document.addEventListener('pointerup', (ev) => setTimeout(() => {
      if (ev.button !== 0 || document.querySelector('.ext-menu')) return;
      const a = document.activeElement; if (a && a.matches && a.matches('input, select, textarea')) return;
      try { window.parent.focus(); } catch (e) { /* not allowed here */ }
    }, 0));
    ExtMenu.attach(() => { hideTooltip(); return [ExtMenu.authoring() && { label: 'Format Extension…', icon: 'format', action: openFormatDialog }, zoomed() && { label: 'Show all days', icon: 'clear', action: () => zoom(null) }]; });
    load();
  }
  function settingsChanged () {
    const before = cfg; loadSettings();
    for (const k of ['chart', 'grain']) if (before[k] !== cfg[k]) delete view[k];
    if (before.range !== cfg.range) { delete view.from; delete view.to; }
    saveView();
    // these settings change how the rows are read, not only how they are drawn
    if (lastData && (before.addsUp !== cfg.addsUp || JSON.stringify(before.memberOrder) !== JSON.stringify(cfg.memberOrder))) model = buildSafe(lastData, SK_ENC);
    render();
  }
  const viewKey = () => 'dailypulse.view.' + (worksheet && worksheet.name) + '.' + location.pathname;
  function saveView () { try { sessionStorage.setItem(viewKey(), JSON.stringify(view)); } catch (er) { /* storage blocked */ } }
  let loading = false; let loadAgain = false; let eventTimer = 0;
  function refresh () { clearTimeout(eventTimer); eventTimer = setTimeout(load, 40); }
  let lastSig = ''; let emptyTries = 0; let updTimer = 0; let selfSelectAt = 0;
  const EMPTY_WAITS = [400, 800, 1500, 3000, 4500];
  function setUpdating (on) {
    clearTimeout(updTimer);
    let badge = $('updating');
    if (on && !badge) { badge = document.createElement('div'); badge.id = 'updating'; badge.className = 'ext-updating'; badge.innerHTML = '<i></i>Updating…'; document.body.appendChild(badge); }
    document.body.classList.toggle('is-updating', !!on);
  }
  async function load () {
    if (loading) { loadAgain = true; return; }
    loading = true; loadAgain = false;
    let changed = false; let waiting = false;
    await selecting;
    if (lastData) updTimer = setTimeout(() => { if (Date.now() - selfSelectAt > 4000) setUpdating(true); }, 450);
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const [data, enc] = await Promise.all([getRows(), getEncodings()]);
        if (!data.rows.length && lastData && lastData.rows.length && emptyTries < EMPTY_WAITS.length) {
          if (Date.now() - selfSelectAt > 4000) setUpdating(true);
          setTimeout(refresh, EMPTY_WAITS[emptyTries++]); waiting = true; break;
        }
        emptyTries = 0;
        const sig = signature(data, enc);
        if (sig !== lastSig || !model || model.error) {
          lastSig = sig;
          const m2 = buildModel(data, enc);
          if (isSelfFilter(m2)) liveModel = m2; else { liveModel = null; lastData = data; model = m2; changed = true; }
        }
        break;
      } catch (e) {
        console.error(e);
        if (loadAgain) break;
        if (attempt === 0) { await new Promise((r) => setTimeout(r, 300)); continue; }
        if (!lastData) { model = { error: e.message || String(e) }; changed = true; }
      }
    }
    loading = false;
    document.body.classList.remove('is-first-load');
    if (!waiting) setUpdating(false);
    try { if (changed) render(); } catch (e) { console.error(e); }
    if (loadAgain) { load(); return; }
    if (awaitingFull && (!liveModel || Date.now() - awaitingFull > 15000)) awaitingFull = 0;
    if (selPending && !awaitingFull) { const ev = selPending; selPending = null; sendSelection(ev); }
  }
  function signature ({ rows, columns }, enc) {
    let h = 2166136261;
    const add = (str) => { for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } };
    add(JSON.stringify(Object.keys(enc).map((k) => [k, (enc[k] || []).map((f) => f.name)])));
    add(columns.map((c) => c.fieldName).join('|'));
    for (const r of rows) for (const c of columns) { const dv = r[c.fieldName]; add(dv ? String(dv.value) + '\u0001' + (dv.formattedValue ?? '') : ''); }
    return rows.length + ':' + (h >>> 0);
  }
  async function getRows () {
    const reader = await worksheet.getSummaryDataReaderAsync(undefined, { ignoreSelection: true, applyWorksheetFormatting: true });
    const rows = []; let columns = []; let offset = 0;
    try {
      for (let p = 0; p < reader.pageCount; p++) {
        const page = await reader.getPageAsync(p);
        columns = page.columns;
        page.data.forEach((d, i) => { const row = { __tupleId: offset + i + 1 }; for (const c of columns) row[c.fieldName] = d[c.index]; rows.push(row); });
        offset += page.data.length;
      }
    } finally { await reader.releaseAsync().catch(() => {}); }
    return { rows, columns };
  }
  async function getEncodings () {
    const spec = await worksheet.getVisualSpecificationAsync();
    const map = {};
    if (spec.activeMarksSpecificationIndex < 0) return map;
    for (const enc of spec.marksSpecifications[spec.activeMarksSpecificationIndex].encodings) (map[enc.id] = map[enc.id] || []).push(enc.field);
    return map;
  }

  // ================================================================ model: one value per day and member
  let SK_ENC = null;
  const SF = StdKit.filters({
    anchor: () => $('chart'), cfg: () => cfg, view: () => view, saveView,
    authoring: () => authoring(),
    saveCfg: (next) => { cfg = next; persist(); },
    onChange: () => { if (lastData) model = buildSafe(lastData, SK_ENC); render(); }
  });
  function buildSafe (data, enc) { try { return buildModel(data, enc); } catch (er) { console.error(er); return { error: er.message || String(er) }; } }
  function buildModel (data, enc) { SK_ENC = enc; return buildModelCore(SF.prepare(data, enc), enc); }
  // may the values of several days (and members) be added up?
  function additive (name, unit) {
    if (cfg.addsUp !== 'auto') return cfg.addsUp === 'yes';
    if (unit.pct || /^(CNTD|COUNTD|AVG|MEDIAN|MIN|MAX|PERCENTILE|STDEV|STDEVP|VAR|VARP)\(/i.test(name)) return false;
    return !(/^AGG\(/i.test(name) && /%|\brate\b|ratio|\bavg\b|average|\bper\b|\bmean\b|\bshare\b|margin|\bunique\b|\bdistinct\b/i.test(name));
  }
  function buildModelCore ({ rows, columns }, enc) {
    const dF = enc.date && enc.date[0]; const kF = enc.kpi && enc.kpi[0]; const mF = enc.member && enc.member[0];
    if (!dF || !kF) return { empty: true, need: [!dF && 'a date onto <b>Date</b>', !kF && 'a measure onto <b>KPI</b> (e.g. SUM(Orders))'].filter(Boolean) };
    if (!rows.length) return { empty: true, noData: true };
    const names = columns.map((c) => c.fieldName); const taken = new Set();
    const key = (f) => { if (!f) return null; const k = resolve(f.name, names.filter((n) => !taken.has(n))) || resolve(f.name, names); if (k) taken.add(k); return k; };
    const dK = key(dF); const kK = key(kF); const mK = key(mF);
    const cells = new Map(); // member → Map(day → { v, tuples, keys })
    let lo = Infinity; let hi = -Infinity; let sample = null; let whole = true; let neg = false; const days = new Set();
    for (const r of rows) {
      const t = parseDate(r[dK]); if (t === null) continue;
      const m = mK ? nameOf(r[mK]) : ''; const v = toNumber(r[kK]);
      if (!cells.has(m)) cells.set(m, new Map());
      const byDay = cells.get(m); let c = byDay.get(t); if (!c) byDay.set(t, (c = { v: null, tuples: [], keys: [] }));
      if (v !== null) {
        c.v = (c.v || 0) + v; if (v < 0) neg = true; if (v % 1) whole = false;
        if (r[kK].formattedValue && (!sample || Math.abs(v) > Math.abs(sample.y))) sample = { text: r[kK].formattedValue, y: v };
      }
      (r.__tupleIds || [r.__tupleId]).forEach((id) => { c.tuples.push(id); c.keys.push(t + '|' + m); });
      days.add(t); if (t < lo) lo = t; if (t > hi) hi = t;
    }
    if (!days.size) return { empty: true, notDate: true };
    if (days.size > 1 && [...days].every((t) => new Date(t).getUTCDate() === 1)) return { empty: true, notDay: true };
    const unit = detectUnit(sample && sample.text); const adds = additive(kK, unit);
    const n = Math.round((hi - lo) / DAY) + 1;
    const total = (m) => { let s = 0; cells.get(m).forEach((c) => { s += c.v || 0; }); return s; };
    const all = [...cells.keys()]; const totals = new Map(all.map((m) => [m, total(m)]));
    // the biggest members; the rest become Others when they can be added up
    let shown = [...all].sort((a, b) => totals.get(b) - totals.get(a) || MemberColors.natural(a, b)); let hidden = 0;
    if (shown.length > MAX_MEMBERS) {
      const rest = shown.slice(adds ? MAX_MEMBERS - 1 : MAX_MEMBERS); shown = shown.slice(0, adds ? MAX_MEMBERS - 1 : MAX_MEMBERS); hidden = rest.length;
      if (adds) {
        const o = new Map();
        rest.forEach((m) => cells.get(m).forEach((c, t) => { let x = o.get(t); if (!x) o.set(t, (x = { v: null, tuples: [], keys: [] })); if (c.v !== null) x.v = (x.v || 0) + c.v; x.tuples.push(...c.tuples); x.keys.push(...c.keys); }));
        cells.set(OTHERS, o); shown.push(OTHERS); totals.set(OTHERS, total(OTHERS));
      }
    }
    // the order from the floor up: my order, then the smallest first
    const mine = (cfg.memberOrder || []).filter((m) => shown.includes(m));
    const order = [...mine, ...shown.filter((m) => !mine.includes(m)).sort((a, b) => (a === OTHERS ? -1 : b === OTHERS ? 1 : totals.get(a) - totals.get(b) || MemberColors.natural(a, b)))];
    const members = order.map((id) => {
      const vals = new Float64Array(n); const run = new Float64Array(n + 1); const byDay = cells.get(id);
      for (let i = 0; i < n; i++) { const c = byDay.get(lo + i * DAY); vals[i] = c && c.v !== null ? c.v : adds ? 0 : NaN; run[i + 1] = run[i] + (vals[i] || 0); }
      return { id, name: id === OTHERS ? 'Others' : id, vals, run, byDay };
    });
    return { members, all, n, lo, hi, adds, neg, unit, whole, split: !!mK, splitName: mF ? cleanName(mF.name) : '', hidden, kpiRaw: cleanName(kK).trim(), distinct: /^(CNTD|COUNTD)\(/i.test(kK) };
  }
  const nameOf = (dv) => { const s = dv ? String(dv.formattedValue ?? dv.value ?? '').trim() : ''; return !s || /^%?null%?$/i.test(s) ? 'Null' : s; };
  const tOf = (i) => model.lo + i * DAY;
  const iOf = (t) => Math.round((t - model.lo) / DAY);
  const dayName = (t) => StdKit.dayText(t, 'dmy2');
  const shortDay = (t) => `${new Date(t).getUTCDate()} ${MON[new Date(t).getUTCMonth()]}`;
  const kpiName = () => cfg.kpiName || (model && model.kpiRaw) || '';
  function todayUTC () { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); }
  // the last day that counts as complete (its index)
  const lastFull = () => (cfg.lastDay === 'partial' || (cfg.lastDay === 'auto' && model.hi >= todayUTC()) ? model.n - 2 : model.n - 1);

  // ---------------------------------------------------------------- the range, the grain and the periods
  const zoomed = () => !!(model && model.members && view.from !== undefined && view.from !== null);
  function range () {
    let a = 0; let b = model.n - 1;
    if (+cfg.range > 0) a = Math.max(0, model.n - +cfg.range);
    if (zoomed()) { const x = Math.max(0, iOf(view.from)); const y = Math.min(b, iOf(view.to)); if (x <= y) { a = x; b = y; } }
    return { a, b };
  }
  function periodStart (t, grain) {
    const d = new Date(t);
    if (grain === 'month') return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1);
    if (grain === 'week') return t - ((d.getUTCDay() - (+cfg.weekStart || 0) + 7) % 7) * DAY;
    return t;
  }
  const periodEnd = (s, grain) => (grain === 'month' ? Date.UTC(new Date(s).getUTCFullYear(), new Date(s).getUTCMonth() + 1, 0) : grain === 'week' ? s + 6 * DAY : s);
  function grainNow (R, width) {
    if (!model.adds) return 'day';
    const g = view.grain || cfg.grain; if (g !== 'auto') return g;
    const n = R.b - R.a + 1;
    return n <= Math.max(31, width / 7) ? 'day' : n / 7 <= Math.max(13, width / 9) ? 'week' : 'month';
  }
  // each period: the days a..b it covers, and whether they are all there
  function periods (R, grain) {
    const out = []; const full = lastFull();
    for (let i = R.a; i <= R.b;) {
      const s = periodStart(tOf(i), grain); const e = periodEnd(s, grain); const b = Math.min(R.b, iOf(e));
      out.push({ s, a: i, b, full: iOf(s) === i && iOf(e) === b && b <= full, open: b > full });
      i = b + 1;
    }
    return out;
  }
  const sum = (m, a, b) => (model.adds ? m.run[b + 1] - m.run[a] : m.vals[a]);
  // the same period earlier: the same weekday(s) a week before, or the month before. null = not there or not complete
  function before (p, grain) {
    if (p.open) return null;
    if (grain === 'month') {
      if (!p.full) return null;
      const e = p.a - 1; const a = e < 0 ? -1 : iOf(periodStart(tOf(e), 'month')); return a < 0 ? null : { a, b: e };
    }
    return p.a - 7 < 0 ? null : { a: p.a - 7, b: p.b - 7 };
  }

  // ---------------------------------------------------------------- what is drawn
  const viewNow = () => {
    let v = view.chart || cfg.chart; const one = model.members.length < 2;
    if (one && (v === 'lanes' || v === 'share')) v = v === 'lanes' ? 'lines' : 'stack';
    if (!model.adds && v !== 'lanes') v = 'lines';
    if (model.neg && (v === 'stack' || v === 'share')) v = 'lines';
    return v;
  };
  const focusNow = () => (model.members.length > 1 && view.focus && model.members.some((m) => m.id === view.focus) ? view.focus : null);
  const seenColors = new Map();
  function colorMap () {
    if (!model.split) return new Map([['', MemberColors.hex(cfg.barColor) || '#2a78d6']]);
    const map = MemberColors.assign(model.all, cfg.memberColors, seenColors); map.set(OTHERS, '#b9bcc4'); return map;
  }
  function frame (width) {
    const R = range(); const grain = grainNow(R, width); const P = periods(R, grain); const focus = focusNow(); const chart = viewNow();
    const colors = colorMap(); const shareOf = chart === 'share';
    const totals = P.map((p) => model.members.reduce((s, m) => s + (sum(m, p.a, p.b) || 0), 0));
    const S = model.members.filter((m) => !focus || m.id === focus).map((m) => ({ m, id: m.id, name: m.name || kpiName(), color: colors.get(m.id), v: P.map((p, k) => { const x = sum(m, p.a, p.b); return shareOf ? (totals[k] ? x / totals[k] : NaN) : x; }) }));
    // one member's share is a line; everybody's share fills the column
    const kind = chart === 'lanes' ? 'lanes' : chart === 'lines' || (shareOf && focus) ? 'lines' : 'bars';
    return { R, grain, P, focus, chart, kind, share: shareOf, S, totals, colors };
  }

  // ================================================================ render
  let drawn = { w: 0, h: 0 }; let F = null;
  function render () {
    renderCore();
    try { SF.draw(); } catch (er) { console.warn(er); }
    if ($('chart').clientHeight !== drawn.ch) renderCore(); // the drop-downs took some of the chart's height
  }
  function renderCore () {
    hideTooltip(); applyStyle(); stopMotion();
    $('chart').innerHTML = ''; $('note').textContent = ''; $('empty').hidden = true;
    if (!model) return;
    try { renderInner(); } catch (e) { console.error(e); $('chart').innerHTML = ''; showEmpty('<b>Could not draw the chart.</b><br>' + esc(e.message || String(e))); }
    drawn = { w: document.body.clientWidth, h: document.body.clientHeight, ch: $('chart').clientHeight };
  }
  function renderInner () {
    if (model.error || model.empty) {
      F = null; header(); $('controls').innerHTML = ''; $('legend').innerHTML = '';
      return showEmpty(model.error ? '<b>Something went wrong.</b><br>' + esc(model.error) : model.noData ? '<b>No data</b> for the current filters.' : model.notDate ? 'The <b>Date</b> must be a real date (exact date or DAY(date)).' : model.notDay ? 'Put the <b>Date</b> at <b>DAY</b> level (exact date or DAY(date)).' : `Drag ${model.need.join(' and ')} on the Marks card.`);
    }
    F = frame($('chart').clientWidth - 40);
    header(); controls(); legend();
    const notes = [];
    if (F.kind === 'lanes') notes.push('Each lane has its own scale.');
    if (F.focus && F.share) notes.push(`The share of ${nameOfId(F.focus)} in the total.`);
    if (!model.adds) notes.push(model.distinct ? 'Unique counts don\'t add up, so they are shown per day without a total.' : 'These values don\'t add up, so they are shown per day without a total.');
    if (model.hidden) notes.push(model.adds ? `Others = ${model.hidden} smaller members.` : `${model.hidden} smaller members are not shown.`);
    if (F.P.some((p) => !p.full)) notes.push(F.P[F.P.length - 1].open && F.grain === 'day' ? `${F.kind === 'bars' ? 'Lighter' : 'Dotted'} = not complete yet.` : `${F.kind === 'bars' ? 'Lighter' : F.grain === 'day' ? 'Dotted' : 'Faint dot'} = only part of the ${F.grain}.`);
    $('note').textContent = notes.join(' ');
    const box = $('chart'); makeRoom(box); const W = box.clientWidth; const H = box.clientHeight;
    if (W < 80 || H < 50) return;
    draw(box, W, H);
  }
  // a small sheet: the chart comes first, so the numbers in the names go, then the names, the small texts and the buttons
  function makeRoom (box) {
    const c = $('app').classList; const steps = ['no-nums', 'no-names', 'no-texts', 'no-buttons']; c.remove(...steps);
    for (const s of steps) { if (box.clientHeight >= 110) return; c.add(s); }
  }
  const nameOfId = (id) => { const m = model.members.find((x) => x.id === id); return m ? m.name : ''; };
  // ⬇ stands next to the title, and after the buttons when the title is off
  const rawSet = () => cfg.rawSet || cfg.title || kpiName();
  const shownDays = () => ({ from: tOf(F.R.a), to: tOf(F.R.b), number: model.adds ? model.members.reduce((s, m) => s + sum(m, F.R.a, F.R.b), 0) : null });
  function header () {
    const name = cfg.title || kpiName(); const T = $('title'); InfoText.hide();
    const icon = cfg.titleIcon ? '<i class="dp-icon"><svg viewBox="0 0 16 16"><path d="M1.5 9h2.6l1.7-5 2.9 8.5 2-5.2.9 1.7h2.9" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></i>' : '';
    T.innerHTML = cfg.showTitle && name ? `${icon}<span dir="auto">${esc(name)}</span>${InfoText.icon(name, cfg.info)}` : '';
    InfoText.wire(T, name, cfg.info);
    if (F && cfg.showTitle) T.insertAdjacentHTML('beforeend', RawButton.icon(rawSet(), name)); RawButton.wire(T, rawSet(), shownDays);
    let sub = '';
    if (cfg.showSubtitle && F) {
      const a = tOf(F.R.a); const b = tOf(F.R.b); const n = F.R.b - F.R.a + 1;
      sub = `${dayName(a)}${n > 1 ? ` – ${dayName(b)}` : ''} · ${n} day${n === 1 ? '' : 's'}`;
    }
    $('subtitle').textContent = sub;
  }
  const seg = (ctl, list, on) => `<span class="dp-seg" role="group" data-ctl="${ctl}">${list.map(([v, t, tip]) => `<button type="button" data-v="${v}" class="${v === on ? 'on' : ''}" aria-pressed="${v === on}"${tip ? ` title="${esc(tip)}"` : ''}>${t}</button>`).join('')}</span>`;
  function controls () {
    let html = '';
    if (zoomed()) html += `<button type="button" class="dp-zoom" data-zoom="off" title="Show all days">${esc(shortDay(tOf(F.R.a)))} – ${esc(shortDay(tOf(F.R.b)))}<svg viewBox="0 0 10 10"><path d="M2.5 2.5l5 5m0-5l-5 5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></button>`;
    if (cfg.btnGrain && model.adds) html += seg('grain', [['day', 'Day'], ['week', 'Week'], ['month', 'Month']], F.grain);
    if (cfg.btnChart) {
      const many = model.members.length > 1; const list = [];
      list.push(['lines', many ? 'Lines' : 'Line']);
      if (model.adds && !model.neg) list.push(['stack', many ? 'Stacked' : 'Columns']);
      if (many) list.push(['lanes', 'Separate', 'A lane per member, each with its own scale']);
      if (many && model.adds && !model.neg) list.push(['share', '% share']);
      if (list.length > 1) html += seg('chart', list, F.chart);
    }
    const raw = cfg.showTitle ? '' : RawButton.icon(rawSet(), rawSet());
    $('controls').innerHTML = html + raw; $('controls').parentElement.classList.toggle('raw-alone', !!raw && !html && !cfg.showSubtitle); RawButton.wire($('controls'), rawSet(), shownDays);
  }
  // the names: color, total of the days shown and share. A click shows one member alone
  function legend () {
    const { R } = F; const u = model.unit; const items = [];
    const big = [...model.members].reverse(); // from the top of the column down
    const val = (m) => { if (model.adds) return sum(m, R.a, R.b); let s = 0; let n = 0; for (let i = R.a; i <= R.b; i++) if (Number.isFinite(m.vals[i])) { s += m.vals[i]; n++; } return n ? s / n : null; };
    const tot = model.adds ? model.members.reduce((s, m) => s + val(m), 0) : null; const L = F.S.map((x) => x.m);
    if (cfg.showTotals && model.adds) {
      const d = Math.min(R.b, lastFull()) - R.a + 1; const full = d > 0 ? L.reduce((s, m) => s + sum(m, R.a, R.a + d - 1), 0) : null; const all = L.reduce((s, m) => s + val(m), 0);
      items.push(`<span class="dp-tot"><b>${esc(fullNum(all, u))}</b> total${full !== null && d > 1 ? `<i></i><b>${esc(fullNum(full / d, u, true))}</b> a day` : ''}</span>`);
    }
    if (model.split && cfg.showLegend) {
      big.forEach((m) => {
        const on = F.focus === m.id; const v = val(m);
        const nums = cfg.showTotals ? `<b>${esc(fullNum(v, u, !model.adds))}</b>${model.adds ? (tot && !model.neg ? `<em>${pctText(v / tot)}</em>` : '') : '<em>avg a day</em>'}` : '';
        items.push(`<button type="button" class="dp-key${F.focus && !on ? ' off' : ''}${on ? ' on' : ''}" data-m="${esc(m.id)}" aria-pressed="${on}" ${model.members.length > 1 ? `title="${on ? 'Show all' : 'Show only this one'}"` : 'disabled'}><i style="background:${esc(F.colors.get(m.id))}"></i><span dir="auto">${esc(m.name)}</span>${nums}</button>`);
      });
    }
    $('legend').innerHTML = items.join('');
  }
  function onLegend (e) {
    const b = e.target.closest('[data-m]'); if (!b || model.members.length < 2) return;
    view.focus = view.focus === b.dataset.m ? undefined : b.dataset.m; saveView(); render();
  }
  function onControl (e) {
    if (e.target.closest('[data-zoom]')) { zoom(null); return; }
    const b = e.target.closest('[data-v]'); if (!b) return;
    view[b.closest('[data-ctl]').dataset.ctl] = b.dataset.v; saveView(); render();
  }
  function zoom (r) {
    if (r) { view.from = tOf(r.a); view.to = tOf(r.b); } else { delete view.from; delete view.to; }
    if (view.grain) delete view.grain; // back to the grain that fits the days shown
    saveView(); render();
  }

  // ================================================================ the chart
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, a, p, t) => { const e = document.createElementNS(NS, tag); for (const k in a) if (a[k] !== undefined && a[k] !== null) e.setAttribute(k, a[k]); if (t !== undefined) e.textContent = t; if (p) p.appendChild(e); return e; };
  const cv = document.createElement('canvas').getContext('2d');
  const font = () => ExtFonts.css();
  const tw = (t, size, weight) => { cv.font = `${weight || 400} ${size}px ${font()}`; return cv.measureText(t).width; };
  const cut = (t, size, weight, max) => { if (tw(t, size, weight) <= max) return t; let s = t; while (s.length > 1 && tw(s + '…', size, weight) > max) s = s.slice(0, -1); return s.trim() + '…'; };
  const r1 = (v) => Math.round(v * 10) / 10;
  function niceTicks (lo, hi, count) {
    if (hi <= lo) hi = lo + 1;
    const step0 = (hi - lo) / Math.max(1, count); const mag = Math.pow(10, Math.floor(Math.log10(step0))); const err = step0 / mag;
    let step = (err >= 7.5 ? 10 : err >= 3.5 ? 5 : err >= 1.5 ? 2 : 1) * mag; if (model.whole && !F.share && step < 1) step = 1;
    const out = []; for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + step * 1e-9; v += step) out.push(+v.toFixed(10)); return { ticks: out, step };
  }
  const finite = (list) => list.filter((v) => Number.isFinite(v));
  let G = null; // the geometry of the chart on screen: what the hover, the clicks and the motion use

  function draw (box, W, H) {
    const { P, S, kind } = F; const n = P.length; const ax = +cfg.axisSize || 11; const u = F.share ? { pct: true } : model.unit;
    // ---- scales: one for the chart, or one per lane
    const tops = kind === 'bars' ? P.map((p, k) => S.reduce((s, x) => s + (x.v[k] || 0), 0)) : null;
    const evs = eventsShown(P);
    const T0 = evs.length ? 20 : 6; const B = ax * 2 + 16; const ih = H - T0 - B;
    const lanes = (kind === 'lanes' ? [...S].reverse() : [null]).map((s, i, all) => {
      const h = ih / all.length; const cap = kind === 'lanes' ? ax + 13 : 0;
      return { s, top: T0 + i * h + cap, bot: T0 + (i + 1) * h - (kind === 'lanes' && i < all.length - 1 ? 8 : 0) };
    });
    lanes.forEach((L) => {
      const vals = finite(L.s ? L.s.v : tops || S.flatMap((s) => s.v)); let hi = Math.max(...vals, 0); let lo = Math.min(...vals, 0);
      if (!vals.length) { hi = 1; lo = 0; }
      if (kind === 'bars' && F.share) hi = 1;
      else {
        if (kind !== 'bars' && !model.adds && !F.share && vals.length) { lo = Math.min(...vals); hi = Math.max(...vals); const pad = (hi - lo) * 0.12 || Math.abs(hi) * 0.1 || 1; if (lo > 0 || !vals.some((v) => v >= 0)) lo -= pad; if (Math.min(...vals) >= 0) lo = Math.max(0, lo); }
        const low = L.s && L.bot - L.top < 70; L.low = low; // a low lane has no room for its highest value
        const head = (cfg.peak || cfg.values) && !F.share && !low ? Math.min(0.35, 19 / Math.max(40, L.bot - L.top - 19)) : 0.06;
        hi += (hi - lo) * head || 1;
      }
      L.lo = lo; L.hi = hi; Object.assign(L, niceTicks(lo, hi, Math.max(L.bot - L.top < 44 ? 1 : 2, Math.min(5, Math.floor((L.bot - L.top) / 42)))));
      L.y = (v) => L.bot - ((v - L.lo) / (L.hi - L.lo)) * (L.bot - L.top);
    });
    const Lm = cfg.showYAxis ? Math.max(...lanes.flatMap((L) => L.ticks.map((t) => tw(axisNum(t, L.step, u), ax)))) + 10 : 4;
    const endLabels = kind !== 'bars'; const Rm = endLabels ? Math.min(W * 0.2, Math.max(0, ...S.flatMap((s) => s.v.slice(-2).map((v) => tw(compactNum(v, u), ax + 1, 700)))) + 14) : 4;
    const iw = W - Lm - Rm; const sw = iw / n; const x = (k) => Lm + sw * (k + 0.5);
    const bw = Math.max(1, Math.min(38, sw >= 5 ? sw * 0.7 : sw - (sw > 2.4 ? 1 : 0)));

    const svg = el('svg', { width: W, height: H, class: 'dp-svg', role: 'img', 'aria-label': summary() }, box);
    const back = el('g', { 'pointer-events': 'none' }, svg);
    if (F.grain === 'day' && cfg.weekend !== 'none' && sw >= 3) weekends(back, P, Lm, sw, T0, H - B);
    const hoverCol = el('rect', { x: 0, y: T0, width: Math.max(sw, 2), height: H - B - T0, rx: Math.min(4, sw / 3), class: 'dp-col', visibility: 'hidden' }, back);
    lanes.forEach((L) => L.ticks.forEach((t) => {
      if (cfg.gridlines || t === 0) el('line', { x1: Lm, x2: W - Rm, y1: r1(L.y(t)), y2: r1(L.y(t)), class: t === 0 ? 'dp-base' : 'dp-grid' }, back);
      if (cfg.showYAxis) el('text', { x: Lm - 7, y: L.y(t) + ax / 3, 'text-anchor': 'end', 'font-size': ax, class: 'dp-axis' }, back, axisNum(t, L.step, u));
    }));
    xAxis(back, P, x, sw, Lm, W - Rm, H - B, ax);
    const defs = el('defs', {}, svg);

    // ---- the members: a path for complete periods and a lighter one for the others
    const layer = el('g', { 'pointer-events': 'none', class: 'dp-layer' }, svg);
    const marks = S.map((s) => {
      const L = lanes.find((l) => l.s === s) || lanes[0]; const base = L.y(Math.max(L.lo, Math.min(0, L.hi)));
      const g = el('g', {}, layer); const m = { s, L, base, y0: new Float64Array(n), y1: new Float64Array(n) };
      if (kind === 'bars') { m.full = el('path', { fill: s.color }, g); m.part = el('path', { fill: s.color, 'fill-opacity': 0.42 }, g); } else {
        const wide = +(S.length > 4 ? 1.8 : 2.4);
        if (cfg.area && (S.length <= 3 || kind === 'lanes')) {
          const id = 'dpg' + Math.random().toString(36).slice(2, 8); const lg = el('linearGradient', { id, gradientUnits: 'userSpaceOnUse', x1: 0, x2: 0, y1: L.top, y2: base }, defs);
          el('stop', { offset: 0, 'stop-color': s.color, 'stop-opacity': 0.22 }, lg); el('stop', { offset: 1, 'stop-color': s.color, 'stop-opacity': 0 }, lg);
          m.area = el('path', { fill: `url(#${id})` }, g);
        }
        const soft = cfg.avg7 && F.grain === 'day'; // the average takes over, the days stay as a faint line
        m.full = el('path', { fill: 'none', stroke: s.color, 'stroke-width': soft ? 1.2 : wide, 'stroke-opacity': soft ? 0.4 : 1, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, g);
        m.part = el('path', { fill: 'none', stroke: s.color, 'stroke-width': F.grain !== 'day' ? 7 : soft ? 1.2 : wide, 'stroke-opacity': 0.4, 'stroke-dasharray': F.grain === 'day' ? '2 4' : null, 'stroke-linecap': 'round' }, g);
        if (soft) m.avg = el('path', { fill: 'none', stroke: s.color, 'stroke-width': wide, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, g);
      }
      return m;
    });
    // where everything ends up
    const acc = new Float64Array(n);
    marks.forEach((m) => { for (let k = 0; k < n; k++) { const v = m.s.v[k]; if (kind === 'bars') { const a = acc[k]; acc[k] += v || 0; m.y0[k] = m.L.y(a); m.y1[k] = m.L.y(acc[k]); } else { m.y0[k] = m.base; m.y1[k] = Number.isFinite(v) ? m.L.y(v) : NaN; } } });
    const over = el('g', { 'pointer-events': 'none' }, svg); // labels, average, highest day, events
    const shape = { kind, n, sw, bw, x, marks };
    if (kind !== 'bars') endDots(over, shape, u, ax, W, T0 + 4, H - B);
    if (cfg.avg7 && F.grain === 'day' && kind === 'bars' && !F.share) average(over, S, P, lanes[0], x);
    if (kind === 'lanes') lanes.forEach((L) => laneName(over, L, Lm, ax, W - Rm));
    if (cfg.values && kind === 'bars' && !F.share) values(over, P, tops, lanes[0], x, sw, ax, u);
    const topAt = (k) => (kind === 'bars' ? lanes[0].y(tops[k]) - (cfg.values || (cfg.peak && peakIndex(tops) === k) ? ax + 10 : 3) : H - B);
    events(over, evs, x, topAt, Lm, W - Rm, ax);
    if (cfg.peak && !F.share) peaks(over, shape, tops, lanes, ax, u, Lm, W - Rm);
    // ---- hover, click and drag
    const cross = el('g', { 'pointer-events': 'none' }, svg);
    const hit = el('rect', { x: Lm, y: 0, width: iw, height: H, fill: 'transparent', class: 'dp-hit' }, svg);
    G = { ...shape, layer, over, hoverCol, cross, Lm, iw, svg, hit, T0, B, H, hot: -1, drag: null };
    wire(hit);
    motion(marks, kind);
    paintSelection();
  }

  // a column segment: the top one has round corners, a hair of space separates the others
  function bar (x0, w, y0, y1, r) {
    const h = y0 - y1; if (!(h > 0.05)) return '';
    r = Math.min(r, w / 2, h);
    return r > 0.4 ? `M${r1(x0)},${r1(y0)}V${r1(y1 + r)}q0,${-r1(r)} ${r1(r)},${-r1(r)}H${r1(x0 + w - r)}q${r1(r)},0 ${r1(r)},${r1(r)}V${r1(y0)}Z` : `M${r1(x0)},${r1(y0)}V${r1(y1)}H${r1(x0 + w)}V${r1(y0)}Z`;
  }
  const radius = (bw) => (cfg.corners === 'square' ? 0 : cfg.corners === 'round' ? bw / 2 : Math.min(3.5, bw / 3));
  // the path(s) of every member at a moment of the motion: q = 0 (start) … 1 (in place)
  function paint (sh, from, q) {
    const { marks, n, kind, bw, x } = sh; const last = marks.length - 1;
    const at = (a, b) => (q >= 1 || !Number.isFinite(a) ? b : a + (b - a) * q);
    marks.forEach((m, j) => {
      const f = from && from[j];
      if (kind === 'bars') {
        let full = ''; let part = '';
        for (let k = 0; k < n; k++) {
          const y0 = at(f && f.y0[k], m.y0[k]); const y1 = at(f && f.y1[k], m.y1[k]); if (!(y0 - y1 > 0.05)) continue;
          let top = true; for (let i = j + 1; i <= last && top; i++) if (marks[i].y0[k] - marks[i].y1[k] > 0.05) top = false;
          const gap = !top && y0 - y1 > 3 ? 1.2 : 0; const d = bar(x(k) - bw / 2, bw, y0, y1 + gap, top ? radius(bw) : 0);
          if (F.P[k].full) full += d; else part += d;
        }
        m.full.setAttribute('d', full); m.part.setAttribute('d', part); return;
      }
      const pts = []; for (let k = 0; k < n; k++) pts.push([x(k), at(f && f.y1[k], m.y1[k])]);
      const { solid, light, area } = linePaths(pts, m.base);
      m.full.setAttribute('d', solid); m.part.setAttribute('d', light); if (m.area) m.area.setAttribute('d', area);
      if (m.avg) m.avg.setAttribute('d', q >= 1 ? runs(rolling(m.s.m).map((v, k) => [x(k), Number.isFinite(v) ? m.L.y(F.share ? NaN : v) : NaN])).map(curve).join('') : '');
    });
  }
  // a line in pieces: solid between complete periods, lighter where one of the two is not complete
  function linePaths (pts, base) {
    const solid = []; const light = []; let cur = []; const join = F.grain === 'day'; // part of a week or month would look like a fall: a faint dot, not joined
    const end = () => { if (cur.length) solid.push(cur); cur = []; };
    pts.forEach((p, k) => {
      const ok = Number.isFinite(p[1]); const full = F.P[k].full; const prev = k && Number.isFinite(pts[k - 1][1]) ? pts[k - 1] : null;
      if (!ok) { end(); return; }
      if (full) { if (join && prev && !F.P[k - 1].full) light.push([prev, p]); cur.push(p); } else { end(); if (!join) light.push([p]); else if (prev) light.push([prev, p]); }
    });
    end();
    const area = solid.filter((r) => r.length > 1).map((r) => `${curve(r)}L${r1(r[r.length - 1][0])},${r1(base)}L${r1(r[0][0])},${r1(base)}Z`).join('');
    return { solid: solid.map(curve).join(''), light: light.map((r) => join ? `M${r1(r[0][0])},${r1(r[0][1])}L${r1(r[1][0])},${r1(r[1][1])}` : `M${r1(r[0][0])},${r1(r[0][1])}h0.01`).join(''), area };
  }
  const runs = (pts) => { const out = []; let c = []; pts.forEach((p) => { if (Number.isFinite(p[1])) c.push(p); else { if (c.length) out.push(c); c = []; } }); if (c.length) out.push(c); return out; };
  function curve (pts) {
    const n = pts.length; const at = (p) => `${r1(p[0])},${r1(p[1])}`;
    if (n === 1) return `M${at(pts[0])}h0.01`;
    if (!cfg.lineSmooth || n < 3 || n > 1500) return 'M' + pts.map(at).join('L');
    // smooth but never past the points (monotone cubic)
    const dx = []; const sl = [];
    for (let i = 0; i < n - 1; i++) { dx.push(pts[i + 1][0] - pts[i][0]); sl.push((pts[i + 1][1] - pts[i][1]) / (dx[i] || 1)); }
    const mm = [sl[0]];
    for (let i = 1; i < n - 1; i++) mm.push(sl[i - 1] * sl[i] <= 0 ? 0 : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / sl[i - 1] + (dx[i] + 2 * dx[i - 1]) / sl[i]));
    mm.push(sl[n - 2]);
    let d = `M${at(pts[0])}`;
    for (let i = 0; i < n - 1; i++) { const h = dx[i] / 3; d += `C${r1(pts[i][0] + h)},${r1(pts[i][1] + mm[i] * h)} ${r1(pts[i + 1][0] - h)},${r1(pts[i + 1][1] - mm[i + 1] * h)} ${at(pts[i + 1])}`; }
    return d;
  }
  // the average of the 7 days up to each day (only when all 7 are there and complete)
  function rolling (m) {
    const full = lastFull();
    return F.P.map((p) => { const i = p.a; if (i < 6 || i > full) return NaN; let s = 0; for (let j = i - 6; j <= i; j++) s += m.vals[j]; return s / 7; });
  }

  // ---------------------------------------------------------------- motion: short, once per change, nothing runs afterwards
  let raf = 0; let shown = null; // the shape on screen before this one
  function stopMotion () { if (raf) cancelAnimationFrame(raf); raf = 0; }
  function motion (marks, kind) {
    const sh = G; const before = shown; const key = kind + '|' + F.grain + '|' + F.R.a + '|' + F.R.b;
    shown = { key, n: G.n, marks: marks.map((m) => ({ id: m.s.id, y0: m.y0, y1: m.y1 })) };
    const calm = !cfg.animate || G.n > 400 || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || document.hidden;
    let from = null; let ms = 420;
    if (!calm && before && before.key === key && before.n === G.n) {
      // same days: every member moves from where it was
      from = marks.map((m) => before.marks.find((b) => b.id === m.s.id) || { y0: m.y0.map(() => m.base), y1: m.y1.map(() => m.base) }); ms = 300;
      if (from.every((f, j) => f.y1.length === marks[j].y1.length && f.y1.every((v, k) => Math.abs(v - marks[j].y1[k]) < 0.5 || (v !== v && marks[j].y1[k] !== marks[j].y1[k])))) from = null; // eslint-disable-line no-self-compare
    } else if (!calm) from = marks.map((m) => ({ y0: m.y0.map(() => m.base), y1: m.y1.map(() => m.base) }));
    if (!from) { paint(sh, null, 1); return; }
    G.over.classList.add('dp-late'); // labels fade in once the shapes are in place
    const t0 = performance.now();
    const step = (t) => { const p = Math.min(1, Math.max(0, (t - t0) / ms)); paint(sh, from, p >= 1 ? 1 : 1 - Math.pow(1 - p, 3)); raf = p < 1 ? requestAnimationFrame(step) : 0; };
    paint(sh, from, 0); raf = requestAnimationFrame(step);
  }

  // ---------------------------------------------------------------- the pieces around the members
  function weekends (g, P, Lm, sw, top, bot) {
    const isOff = (t) => { const d = new Date(t).getUTCDay(); return cfg.weekend === 'satsun' ? d === 0 || d === 6 : d === 5 || d === 6; };
    let d = '';
    for (let k = 0; k < P.length; k++) { if (!isOff(P[k].s)) continue; let e = k; while (e + 1 < P.length && isOff(P[e + 1].s)) e++; d += `M${r1(Lm + sw * k)},${top}H${r1(Lm + sw * (e + 1))}V${bot}H${r1(Lm + sw * k)}Z`; k = e; }
    if (d) el('path', { d, class: 'dp-weekend' }, g);
  }
  // two rows: the day (or month), and under it the month (or year) with a thin line where it changes
  function xAxis (g, P, x, sw, left, right, y, ax) {
    const byMonth = F.grain === 'month'; const lab = (p) => { const d = new Date(p.s); return byMonth ? MON[d.getUTCMonth()] : String(new Date(Math.max(p.s, tOf(p.a))).getUTCDate()); };
    const need = Math.max(...P.slice(0, 40).map((p) => tw(lab(p), ax))) + 8; const every = Math.max(1, Math.ceil(need / sw)); const put = new Map(); // period → where its label is
    const groups = []; const gid = (p) => { const d = new Date(byMonth ? p.s : tOf(p.a)); return byMonth ? d.getUTCFullYear() : d.getUTCFullYear() * 12 + d.getUTCMonth(); };
    P.forEach((p, k) => { const id = gid(p); const l = groups[groups.length - 1]; if (l && l.id === id) l.e = k; else groups.push({ id, k, e: k }); });
    const free = (cx) => [...put.values()].every((o) => Math.abs(o - cx) >= need);
    groups.forEach((q, i) => { const cx = Math.max(x(q.k), i ? left + sw * q.k + tw(lab(P[q.k]), ax) / 2 + 3 : 0); if (free(cx)) put.set(q.k, cx); });
    groups.forEach((q) => { for (let k = q.k + every; k <= q.e; k += every) if (free(x(k))) put.set(k, x(k)); });
    put.forEach((cx, k) => el('text', { x: r1(cx), y: y + ax + 5, 'text-anchor': 'middle', 'font-size': ax, class: 'dp-axis' }, g, lab(P[k])));
    groups.forEach((q, i) => {
      const a = left + sw * q.k; const b = left + sw * (q.e + 1); const yy = byMonth ? q.id : Math.floor(q.id / 12);
      if (i) el('line', { x1: r1(a), x2: r1(a), y1: y, y2: y + ax * 2 + 12, class: 'dp-month' }, g);
      const long = byMonth ? String(yy) : `${MON[q.id % 12]} ${yy}`; const short = byMonth ? String(yy) : MON[q.id % 12]; const room = b - a - 8;
      const t = tw(long, ax, 600) <= room ? long : tw(short, ax, 600) <= room ? short : '';
      if (t) el('text', { x: r1(a + (i ? 6 : 0)), y: y + ax * 2 + 10, 'font-size': ax, 'font-weight': 600, class: 'dp-tier' }, g, t);
    });
  }
  function laneName (g, L, left, ax, right) {
    el('circle', { cx: left + 4, cy: L.top - ax / 2 - 4, r: 3.5, fill: L.s.color }, g);
    el('text', { x: left + 12, y: L.top - 6, 'font-size': ax + 0.5, 'font-weight': 600, class: 'dp-ink' }, g, cut(L.s.name, ax + 0.5, 600, right - left - 20));
  }
  // the last value of every line; close ones are spread out, and the smallest left out when there is no room
  function endDots (g, sh, u, ax, W, top, bot) {
    const list = [];
    sh.marks.forEach((m) => {
      const good = (i) => Number.isFinite(m.y1[i]) && (F.grain === 'day' || F.P[i].full); let k = sh.n - 1; while (k >= 0 && !good(k)) k--; if (k < 0) return;
      m.endAt = k; list.push({ m, k, cx: sh.x(k), y: m.y1[k] });
      el('circle', { cx: r1(sh.x(k)), cy: r1(m.y1[k]), r: 4, fill: '#fff', stroke: m.s.color, 'stroke-width': 2.2 }, g);
    });
    const gap = ax + 3; const room = Math.max(1, Math.floor((bot - top) / gap) + 1);
    const put = list.sort((p, q) => p.y - q.y).slice(0, room); let last = -1e9;
    put.forEach((p) => { p.ty = Math.max(p.y, last + gap); last = p.ty; });
    for (let i = put.length - 1, lim = bot; i >= 0; i--) { put[i].ty = Math.min(put[i].ty, lim); lim = put[i].ty - gap; }
    put.forEach((p) => el('text', { x: r1(Math.min(p.cx + 9, W - 2)), y: r1(p.ty + ax / 3), 'font-size': ax + 1, 'font-weight': 700, fill: textOn(p.m.s.color) }, g, compactNum(p.m.s.v[p.k], u)));
  }
  // very light member colors are darkened for text
  const textOn = (c) => { const h = MemberColors.hex(c) || '#565a63'; return MemberColors.ink(h) === '#ffffff' ? h : MemberColors.mix(h, '#000000', 0.45); };
  function average (g, S, P, L, x) {
    const all = S.map((s) => rolling(s.m)); const pts = P.map((p, k) => { const v = all.reduce((s, a) => s + a[k], 0); return [x(k), Number.isFinite(v) ? L.y(v) : NaN]; });
    const d = runs(pts).map(curve).join(''); if (!d) return;
    el('path', { d, class: 'dp-halo' }, g); el('path', { d, fill: 'none', stroke: cfg.avgColor, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
    const e = pts.filter((p) => Number.isFinite(p[1])); const q = e[e.length - 1];
    el('circle', { cx: r1(q[0]), cy: r1(q[1]), r: 3, fill: cfg.avgColor }, g);
  }
  function values (g, P, tops, L, x, sw, ax, u) {
    const size = Math.max(8.5, ax - 1); const t = tops.map((v) => compactNum(v, u)); if (Math.max(...t.map((s) => tw(s, size, 600))) > sw - 2) return; // no room: the tooltip has them
    const top = cfg.peak ? peakIndex(tops) : -1;
    t.forEach((s, k) => { if (tops[k] && k !== top) el('text', { x: r1(x(k)), y: r1(L.y(tops[k]) - 5), 'text-anchor': 'middle', 'font-size': size, class: 'dp-val' }, g, s); });
  }
  function peakIndex (v) { let b = -1; v.forEach((q, k) => { if (Number.isFinite(q) && F.P[k].full && q > 0 && (b < 0 || q > v[b])) b = k; }); return F.P.length > 2 ? b : -1; }
  function peaks (g, sh, tops, lanes, ax, u, left, right) {
    const mark = (k, y, v, color) => {
      const t = `${compactNum(v, u)}`; const w = tw(t, ax, 700); const cx = Math.max(left + w / 2 + 10, Math.min(right - w / 2, sh.x(k)));
      el('path', { d: `M${r1(cx - w / 2 - 9)},${r1(y - 7)}l3.2,-5.4l3.2,5.4z`, fill: color }, g);
      el('text', { x: r1(cx + 2), y: r1(y - 7), 'text-anchor': 'middle', 'font-size': ax, 'font-weight': 700, class: 'dp-peak' }, g, t);
    };
    if (tops) { const k = peakIndex(tops); if (k >= 0) mark(k, lanes[0].y(tops[k]), tops[k], cfg.accent); return; }
    if (sh.kind === 'lines' && sh.marks.length > 3) return; // too many labels to read: the tooltip has the values
    sh.marks.forEach((m) => { const k = peakIndex(m.s.v); if (k >= 0 && k !== m.endAt && !m.L.low) mark(k, m.y1[k], m.s.v[k], m.s.color); });
  }

  // ---------------------------------------------------------------- dated events, e.g. "New website"
  function eventsShown (P) {
    const out = [];
    (cfg.events || []).forEach((e) => { const t = parseIso(e.d); const text = String(e.t || '').trim(); if (t === null || !text) return; const i = iOf(t); const k = P.findIndex((p) => i >= p.a && i <= p.b); if (k < 0) return; const same = out.find((o) => o.k === k); if (same) same.t += ' · ' + text; else out.push({ k, t: text }); });
    return out.sort((a, b) => a.k - b.k);
  }
  const eventAt = (k) => { const e = F && eventsShown(F.P).find((o) => o.k === k); return e ? e.t : ''; };
  function events (g, evs, x, bottom, left, right, ax) {
    evs.forEach((e, i) => {
      const cx = x(e.k); const next = i + 1 < evs.length ? x(evs[i + 1].k) - 6 : right; const max = Math.min(180, next - cx); const bot = bottom(e.k);
      if (bot > 18) el('line', { x1: r1(cx), x2: r1(cx), y1: 16, y2: r1(bot), class: 'dp-ev' }, g);
      const full = tw(e.t, ax, 600) + 14; let w = Math.min(full, max); let px = cx;
      if (w < full && cx - (i ? x(evs[i - 1].k) + 190 : left) >= full && i === evs.length - 1) { w = Math.min(full, 180); px = cx - w; } // the last one may open to the left
      if (w < 34) { el('circle', { cx: r1(cx), cy: 9, r: 4, class: 'dp-ev-dot' }, g); return; }
      el('rect', { x: r1(px), y: 0, width: r1(w), height: 17, rx: 4, class: 'dp-ev-pill' }, g);
      el('text', { x: r1(px + 7), y: 12.5, 'font-size': ax, 'font-weight': 600, class: 'dp-ev-text' }, g, cut(e.t, ax, 600, w - 13));
    });
  }

  // ================================================================ hover, click (filter) and drag (zoom)
  function wire (hit) {
    const g = G; const at = (e) => { const r = g.svg.getBoundingClientRect(); return Math.max(0, Math.min(g.n - 1, Math.floor((e.clientX - r.left - g.Lm) / g.sw))); };
    hit.addEventListener('pointermove', (e) => {
      const k = at(e);
      if (g.drag && Math.abs(e.clientX - g.drag.px) > 5) g.drag.on = true;
      if (g.drag && g.drag.on) { dragBand(g, g.drag.k, k, e); return; }
      if (e.pointerType === 'touch') return;
      hover(k); showTip(e, k);
    });
    hit.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; g.drag = { k: at(e), px: e.clientX, on: false }; try { hit.setPointerCapture(e.pointerId); } catch (er) { /* n/a */ } });
    hit.addEventListener('pointerup', (e) => {
      const d = g.drag; g.drag = null; if (!d) return; const k = at(e);
      if (d.on && k !== d.k) { const [p, q] = d.k < k ? [d.k, k] : [k, d.k]; zoom({ a: F.P[p].a, b: F.P[q].b }); return; }
      if (d.on) { g.cross.innerHTML = ''; return; }
      if (e.pointerType === 'touch') { hover(k); showTip(e, k); }
      pick(k, e);
    });
    hit.addEventListener('pointercancel', () => { g.drag = null; hover(-1); hideTooltip(); });
    hit.addEventListener('pointerleave', () => { if (!g.drag) { hover(-1); hideTooltip(); } });
  }
  function hover (k) {
    if (!G || G.hot === k) return; G.hot = k; G.cross.innerHTML = '';
    if (k < 0) { G.hoverCol.setAttribute('visibility', 'hidden'); return; }
    if (G.kind === 'bars') { G.hoverCol.setAttribute('x', r1(G.Lm + G.sw * (k + 0.5) - Math.max(G.sw, 2) / 2)); G.hoverCol.setAttribute('visibility', 'visible'); return; }
    el('line', { x1: r1(G.x(k)), x2: r1(G.x(k)), y1: G.T0, y2: G.H - G.B, class: 'dp-cross' }, G.cross);
    G.marks.forEach((m) => { if (Number.isFinite(m.y1[k])) el('circle', { cx: r1(G.x(k)), cy: r1(m.y1[k]), r: 4.2, fill: m.s.color, stroke: '#fff', 'stroke-width': 1.6 }, G.cross); });
  }
  function dragBand (g, a, b, e) {
    const [p, q] = a < b ? [a, b] : [b, a]; g.hot = -2; g.hoverCol.setAttribute('visibility', 'hidden'); g.cross.innerHTML = '';
    el('rect', { x: r1(g.Lm + g.sw * p), y: g.T0, width: r1(g.sw * (q - p + 1)), height: g.H - g.B - g.T0, rx: 4, class: 'dp-drag' }, g.cross);
    const A = F.P[p].a; const B = F.P[q].b; const n = B - A + 1;
    let html = `<div class="dp-tt-head">${esc(shortDay(tOf(A)))} – ${esc(dayName(tOf(B)))}</div>`;
    if (model.adds) {
      const ms = F.S.map((s) => s.m); const v = ms.reduce((s, m) => s + sum(m, A, B), 0);
      html += `<div class="dp-tt-line"><span>${n} day${n === 1 ? '' : 's'}</span><b>${esc(fullNum(v, model.unit))}</b></div><div class="dp-tt-line"><span>A day</span><b>${esc(fullNum(v / n, model.unit, true))}</b></div>`;
    }
    tipAt(e, html + '<div class="dp-tt-foot">Release to zoom in</div>');
  }
  function periodTitle (p) {
    const a = tOf(p.a); const b = tOf(p.b); const d = new Date(a);
    if (F.grain === 'day') return `${WD[d.getUTCDay()]}, ${dayName(a)}`;
    if (F.grain === 'month' && p.full) return `${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
    return p.a === p.b ? dayName(a) : `${shortDay(a)} – ${dayName(b)}`;
  }
  function change (now, then) { return Number.isFinite(now) && Number.isFinite(then) && then > 0 ? now / then - 1 : null; }
  function chg (g) {
    if (g === null) return '<td class="dp-c"></td>';
    const up = g >= 0; const tone = cfg.changeColor === 'none' || Math.abs(g) < 0.0005 ? '' : up === (cfg.changeColor === 'up') ? ' good' : ' bad';
    const p = Math.abs(g * 100); return `<td class="dp-c${tone}">${up ? '▲' : '▼'} ${p >= 999.5 ? '>999' : p >= 99.5 ? p.toFixed(0) : p.toFixed(1)}%</td>`;
  }
  function tipHtml (k) {
    const p = F.P[k]; const u = model.unit; const ref = before(p, F.grain); const ev = eventAt(k); const adds = model.adds;
    const now = (m) => sum(m, p.a, p.b); const then = (m) => (ref ? sum(m, ref.a, ref.b) : NaN);
    const tot = adds ? model.members.reduce((s, m) => s + now(m), 0) : null;
    const tops = G.kind === 'bars' && !F.share ? F.P.map((q, i) => F.S.reduce((s, x) => s + (x.v[i] || 0), 0)) : null;
    let html = `<div class="dp-tt-head">${esc(periodTitle(p))}${cfg.peak && tops && peakIndex(tops) === k ? '<em>Highest</em>' : ''}</div>`;
    if (ev) html += `<div class="dp-tt-ev" dir="auto">${esc(ev)}</div>`;
    const showShare = adds && !model.neg && model.members.length > 1;
    const list = [...model.members].reverse(); let any = false;
    const row = (m, cls) => {
      const v = now(m); const g = change(v, then(m)); if (g !== null) any = true;
      return `<tr class="${cls}"><td><i style="background:${esc(F.colors.get(m.id))}"></i><span dir="auto">${esc(m.name || kpiName())}</span></td><td class="dp-n">${esc(fullNum(v, u, !adds))}</td>${showShare ? `<td class="dp-s">${tot ? pctText(v / tot) : ''}</td>` : ''}${chg(g)}</tr>`;
    };
    html += `<table>${list.map((m) => row(m, F.focus && F.focus !== m.id ? 'dim' : '')).join('')}`;
    if (showShare) { const g = change(tot, ref ? model.members.reduce((s, m) => s + then(m), 0) : NaN); html += `<tr class="tot"><td>Total</td><td class="dp-n">${esc(fullNum(tot, u))}</td><td></td>${chg(g)}</tr>`; }
    html += '</table>';
    if (cfg.avg7 && F.grain === 'day' && !F.share) { const v = F.S.map((s) => rolling(s.m)[k]); const line = (t, x) => { if (Number.isFinite(x)) html += `<div class="dp-tt-line"><span dir="auto">${t}</span><b>${esc(fullNum(x, u, true))}</b></div>`; }; if (G.kind === 'bars') line('7-day average', v.reduce((a, b) => a + b, 0)); else if (v.length <= 3) F.S.map((x, i) => [x, v[i]]).reverse().forEach(([x, q]) => line(`7-day average${v.length > 1 ? ' · ' + esc(x.name) : ''}`, q)); }
    const foot = [];
    if (p.open) foot.push('Not complete yet'); else if (!p.full) foot.push(`Only ${p.b - p.a + 1} day${p.b === p.a ? '' : 's'} of the ${F.grain}`);
    if (any) foot.push(`▲▼ vs ${F.grain === 'day' ? `${WD[new Date(tOf(ref.a)).getUTCDay()]}, ${dayName(tOf(ref.a))}` : F.grain === 'month' ? `${MON[new Date(tOf(ref.a)).getUTCMonth()]} ${new Date(tOf(ref.a)).getUTCFullYear()}` : p.full ? 'the week before' : 'the same days a week before'}`);
    if (foot.length) html += `<div class="dp-tt-foot">${esc(foot.join(' · '))}</div>`;
    return html;
  }
  let tipFor = '';
  function showTip (e, k) { const id = k + '|' + drawn.w; if (tipFor !== id || $('tooltip').hidden) { tipAt(e, tipHtml(k)); tipFor = id; } else place(e); }
  function tipAt (e, html) { const t = $('tooltip'); t.innerHTML = html; t.hidden = false; tipFor = ''; place(e); }
  function place (e) {
    const t = $('tooltip'); const w = t.offsetWidth; const h = t.offsetHeight; let x = e.clientX + 16; let y = e.clientY + 14;
    if (x + w > innerWidth - 4) x = e.clientX - w - 16; if (y + h > innerHeight - 4) y = e.clientY - h - 14;
    t.style.left = Math.max(4, Math.min(x, innerWidth - w - 4)) + 'px'; t.style.top = Math.max(4, Math.min(y, innerHeight - h - 4)) + 'px';
  }
  function hideTooltip () { const t = $('tooltip'); if (t) t.hidden = true; tipFor = ''; }
  function summary () {
    const a = F.R.a; const b = F.R.b; return `${kpiName()}, ${dayName(tOf(a))} to ${dayName(tOf(b))}` + (model.adds ? ': ' + model.members.map((m) => `${m.name || 'total'} ${fullNum(sum(m, a, b), model.unit)}`).join(', ') : '');
  }

  // ---------------------------------------------------------------- a click selects the marks of that period, so dashboard actions can use them
  let selected = null; let selRange = null; let liveModel = null; let sentKeys = new Set(); let selecting = Promise.resolve(); let selPending = null; let awaitingFull = 0;
  function eachCell (mm, fn) { const seen = new Set(); mm.members.forEach((m) => m.byDay.forEach((c, t) => { if (!seen.has(c)) { seen.add(c); fn(c, t, m); } })); }
  const allKeys = (mm) => { const s = new Set(); eachCell(mm, (c) => c.keys.forEach((k) => s.add(k))); return s; };
  function pick (k, e) {
    const p = F.P[k]; const a = tOf(p.a); const b = tOf(p.b); const focus = F.focus;
    if (selRange && selRange.a === a && selRange.b === b && selRange.focus === focus) { clearSelection(); return; }
    const ks = new Set(); eachCell(model, (c, t, m) => { if (t >= a && t <= b && (!focus || m.id === focus)) c.keys.forEach((q) => ks.add(q)); });
    if (!ks.size) return;
    selected = ks; selRange = { a, b, focus }; paintSelection(); sendSelection({ pageX: e.pageX, pageY: e.pageY });
  }
  function clearSelection () { selected = null; selRange = null; paintSelection(); sendSelection(); }
  // the chosen period stays strong, the rest steps back
  function paintSelection () {
    if (!G) return; const old = G.svg.querySelector('.dp-sel'); if (old) old.remove();
    const ks = selRange ? F.P.map((p, k) => k).filter((k) => tOf(F.P[k].b) >= selRange.a && tOf(F.P[k].a) <= selRange.b) : [];
    G.layer.classList.toggle('is-back', ks.length > 0 && G.kind === 'bars'); if (!ks.length) return;
    const g = el('g', { class: 'dp-sel', 'pointer-events': 'none' }); G.svg.insertBefore(g, G.over); const last = G.marks.length - 1;
    if (G.kind !== 'bars') { el('rect', { x: r1(G.Lm + G.sw * ks[0]), y: G.T0, width: r1(G.sw * ks.length), height: G.H - G.B - G.T0, rx: 3, class: 'dp-drag' }, g); return; }
    G.marks.forEach((m, j) => el('path', { fill: m.s.color, d: ks.map((k) => { let top = true; for (let i = j + 1; i <= last && top; i++) if (G.marks[i].y0[k] - G.marks[i].y1[k] > 0.05) top = false; return bar(G.x(k) - G.bw / 2, G.bw, m.y0[k], m.y1[k] + (!top && m.y0[k] - m.y1[k] > 3 ? 1.2 : 0), top ? radius(G.bw) : 0); }).join('') }, g));
  }
  // the dashboard action may also filter this sheet: then keep showing everything, with the choice marked
  function isSelfFilter (m2) {
    if (!selected || !model || !model.members || !m2 || !m2.members) return false;
    const now = allKeys(m2); if (!now.size || now.size >= allKeys(model).size) return false;
    return [...now].every((k) => selected.has(k) || sentKeys.has(k));
  }
  function doSelect (ids, ev) {
    if (ids.length && selected) sentKeys = liveModel ? new Set([...sentKeys, ...selected]) : new Set(selected);
    const p = worksheet.selectTuplesAsync(ids, tableau.SelectOptions.Simple, { tooltipAnchorPoint: { x: ev ? ev.pageX : 0, y: ev ? ev.pageY : 0 } }).catch((er) => console.warn('Could not select', er));
    selecting = Promise.race([p, new Promise((res) => setTimeout(res, 8000))]);
  }
  function sendSelection (ev) {
    selfSelectAt = Date.now();
    if (loading) { selPending = ev || {}; return; }
    if (!selected) { doSelect([], ev); return; }
    const byKey = new Map(); eachCell(liveModel || model, (c) => c.keys.forEach((k, i) => { (byKey.get(k) || byKey.set(k, []).get(k)).push(c.tuples[i]); }));
    if (liveModel && ![...selected].every((k) => byKey.has(k))) { selPending = ev || {}; awaitingFull = Date.now(); doSelect([], null); setTimeout(refresh, 3000); setTimeout(refresh, 8000); return; }
    doSelect([].concat(...[...selected].map((k) => byKey.get(k) || [])), ev);
  }

  // ================================================================ numbers
  const NF = [0, 1, 2].map((d) => new Intl.NumberFormat('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }));
  const pctText = (v) => { const p = v * 100; return (p > 0 && p < 0.1 ? '<0.1' : p < 10 && p > 0 ? p.toFixed(1) : p.toFixed(p > 99 && p < 100 ? 1 : 0)) + '%'; };
  function compactNum (v, u) {
    if (v === null || v === undefined || !Number.isFinite(v)) return '–';
    if (u.pct) return (v * 100).toFixed(1) + '%';
    const n = Math.abs(v); const s = (v < 0 ? '−' : '') + (u.prefix || '');
    return s + (n >= 999.5e6 ? NF[n >= 1e10 ? 1 : 2].format(n / 1e9) + 'B' : n >= 999.5e3 ? NF[n >= 1e8 ? 0 : n >= 1e7 ? 1 : 2].format(n / 1e6) + 'M' : n >= 1e4 ? NF[n >= 1e5 ? 0 : 1].format(n / 1e3) + 'K' : NF[n % 1 && n < 100 ? 1 : 0].format(n));
  }
  // the whole number; avg = an average, which may need a decimal
  function fullNum (v, u, avg) {
    if (v === null || v === undefined || !Number.isFinite(v)) return '–';
    if (u.pct) return (v * 100).toFixed(1) + '%';
    const n = Math.abs(v); const d = avg ? (n < 100 ? 1 : 0) : model.whole || n >= 1000 ? 0 : 2;
    return (v < 0 ? '−' : '') + (u.prefix || '') + NF[d].format(n);
  }
  function axisNum (v, step, u) {
    if (u.pct) return (v * 100).toFixed(step * 100 >= 0.999 ? 0 : 1) + '%';
    const n = Math.abs(v); const s = v < 0 ? '−' : ''; if (!n) return '0';
    const p = (div, suf) => { const st = step / div; return s + NF[st >= 1 && st % 1 === 0 ? 0 : st >= 0.1 ? 1 : 2].format(n / div) + suf; };
    if (step >= 1e9 || n >= 1e10) return p(1e9, 'B'); if (step >= 1e6 || n >= 1e7) return p(1e6, 'M'); if (step >= 1e3) return p(1e3, 'K');
    return s + NF[step >= 1 ? 0 : step >= 0.1 ? 1 : 2].format(n);
  }

  // ================================================================ settings
  const authoring = () => { try { return tableau.extensions.environment.mode === 'authoring'; } catch (e) { return false; } };
  function persist () { try { tableau.extensions.settings.set('config', JSON.stringify(cfg)); tableau.extensions.settings.saveAsync().catch(() => {}); } catch (e) { /* n/a */ } }
  function applyStyle () {
    const r = document.documentElement.style;
    r.setProperty('--surface', cfg.background === 'white' ? '#ffffff' : cfg.background === 'custom' ? (cfg.bgColor || '#ffffff') : 'transparent');
    InfoText.look(cfg.infoColor, cfg.infoFill); ExtFonts.use(cfg.fontFamily, render); r.setProperty('--title-size', (+cfg.titleSize || 15) + 'px'); r.setProperty('--legend-size', (+cfg.legendSize || 12) + 'px');
    r.setProperty('--accent', MemberColors.hex(cfg.accent) || '#2a78d6'); $('tooltip').classList.toggle('dark', cfg.tipStyle === 'dark');
  }
  function showEmpty (html) { const e = $('empty'); e.innerHTML = `<div>${html}</div>`; e.hidden = false; }
  function loadSettings () {
    let saved = {};
    try { const raw = tableau.extensions.settings.get('config'); if (raw) saved = JSON.parse(raw) || {}; } catch (e) { /* none */ }
    cfg = { ...DEFAULTS, ...saved };
  }
  async function openFormatDialog () {
    const url = new URL('format.html' + window.location.search, window.location.href).href;
    const ok = model && model.members;
    const ctx = ok ? { kpiRaw: model.kpiRaw, adds: model.adds, split: model.split, splitName: model.splitName, lo: isoDay(model.lo), hi: isoDay(model.hi), members: model.all, order: model.members.filter((m) => m.id !== OTHERS).map((m) => m.id), auto: Object.fromEntries([...colorMap()].filter(([k]) => k !== OTHERS)) } : {};
    try { await tableau.extensions.ui.displayDialogAsync(url, JSON.stringify({ ctx, defaults: DEFAULTS }), { width: 560, height: 700 }); } catch (e) { if (!(tableau.ErrorCodes && e.errorCode === tableau.ErrorCodes.DialogClosedByUser)) console.error(e); }
    settingsChanged();
  }

  // ================================================================ helpers
  function parseDate (dv) {
    if (dv === null || dv === undefined) return null;
    if (dv instanceof Date && !isNaN(dv)) return Date.UTC(dv.getUTCFullYear(), dv.getUTCMonth(), dv.getUTCDate());
    if (typeof dv === 'object' && 'value' in dv) {
      const nv = dv.nativeValue;
      if (nv === null || nv === undefined || nv === '%null%') return null;
      if (nv instanceof Date && !isNaN(nv)) return Date.UTC(nv.getUTCFullYear(), nv.getUTCMonth(), nv.getUTCDate());
      return parseIso(String(dv.value || '').slice(0, 10));
    }
    return parseIso(String(dv).slice(0, 10));
  }
  const parseIso = (s) => { const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : null; };
  const isoDay = (t) => new Date(t).toISOString().slice(0, 10);
  function toNumber (dv) { if (!dv) return null; const v = typeof dv.nativeValue === 'number' ? dv.nativeValue : typeof dv.value === 'number' || (typeof dv.value === 'string' && dv.value.trim()) ? Number(dv.value) : NaN; return Number.isFinite(v) ? v : null; } // decimals can arrive as text, with nativeValue null
  function resolve (name, names) {
    if (names.includes(name)) return name;
    const lc = String(name).toLowerCase(); const cn = cleanName(name).toLowerCase();
    return names.find((n) => n.toLowerCase() === lc) || names.find((n) => cleanName(n).toLowerCase() === cn) || names.find((n) => n.toLowerCase().includes(cn)) || null;
  }
  const cleanName = (n) => String(n || '').replace(/^(SUM|AVG|MIN|MAX|CNT|CNTD|COUNT|COUNTD|MEDIAN|ATTR|AGG|YEAR|QUARTER|MONTH|WEEK|DAY|MDY)\((.*)\)$/i, '$2');
  function detectUnit (sample) {
    if (!sample) return { prefix: '', pct: false };
    const s = String(sample).trim();
    return { prefix: (s.match(/^[^\d\-−(.]*/) || [''])[0], pct: /%\s*$/.test(s) };
  }
  function esc (s) { return String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch])); }
  function debounce (fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }

  { const v = document.querySelector('meta[name="ext-version"]'); console.log('[' + document.title + '] version', v ? v.content : '?'); }
  init();
})();
