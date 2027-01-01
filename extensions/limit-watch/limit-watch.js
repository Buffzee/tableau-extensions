/* Limit Watch – Tableau Viz Extension
 * A daily check of limits, in four views of the same sheet: verdict, floors, calendar, details.
 * Put it on four sheets with the same fields and choose another view on each. A click on a floor or a day is written into a text
 * parameter (Maximum, Cap, No breach, with the day behind it), and every sheet follows that parameter. Tableau does not have to read data again.
 */
/* global ExtFonts, ExtMenu, InfoText, LimitModel, LimitViews, MemberColors, VizSheet, copyText, tableau */
'use strict';

(function () {
  const DEFAULTS = {
    view: 'floors', param: 'Limit View', findParam: '', periodParam: '', groupParam: '', scope: '',
    title: 'Limit Watch', showTitle: false, titleSize: 16, headRoom: 0, info: '', infoColor: '#6b6a66', infoFill: false, note: '',
    maxTitle: 'Above the maximum', capTitle: 'Above the cap only', okTitle: 'No breach', checkTitle: 'To be checked', checkWhy: '', showCheck: false, checkNote: 'to be checked, not counted as a case', checkTip: 'The final amount can hold a payment of another day.', frTitle: 'Allowed by a higher limit', frNote: 'customers passed an older limit, but a higher one allowed it', frList: 'Not a breach', frLimit: '', frTip: '', frLimitTip: '', frOver: '', frOverTip: '', maxName: 'Maximum limit', capName: 'Cap', ownCap: '', maxNote: '', capNote: '', story: null, types: '', showWays: true, wayUs: 'Our count', wayUsNote: 'The final amounts of the whole day.', wayOwn: 'Own counter', wayOwnNote: 'What was counted when the customer paid.', wayTotal: 'Total, own counter', wayFix: '',
    maxExample: 'Example: maximum 5,000, spent 5,600 in one day', capExample: 'Example: cap 1,000, maximum 5,000, spent 1,250', okExample: 'Example: cap 1,000, maximum 5,000, spent 800',
    who: 'customer', what: 'transaction', daysLabel: 'Days checked', dayLabel: 'Date', barLabel: 'Total against the two limits',
    showFacts: true, factsAt: 56, showLines: true, showExamples: true, showPills: true, showLegend: true, showBar: true, showSave: true, canPick: true, oneRow: true, showPeople: true, openDay: true, newDays: 0, newFrom: 'account', showWhy: true, counterName: 'own counter', partName: 'counted', showAllowed: false, finalAfter: 0, waitNote: '', showGuide: true, guide: null, guideText: 'Guide', showSplit: true, splitText: 'What is not checked, and why?', checks: null, checkText: 'Check it yourself',
    weekStart: 0, weeks: 6, dayBar: '', whoCol: '', totalCol: '', capCol: '', maxCol: '',
    checked: {}, cols: {}, colOrder: [], // { name: { label, sub, prefix, verdict, table } }   { name: { label, type, hide } }
    maxColor: '#e5484d', capColor: '#f0a43a', okColor: '#22a35a', navy: '#1f2a44', accent: '#e8503a', corners: 'round', animate: true,
    fontFamily: 'lato', textSize: 100, background: 'transparent', bgColor: '#ffffff'
  };
  const $ = (id) => document.getElementById(id); const { esc } = VizSheet; const box = $('view');
  let state = { floor: 'max', day: null }; let find = ''; let period = ''; let group = ''; let page = 0; let shown = 200; let open = null; let way = ''; let first = true; let drawn = ''; let noParam = false; const heard = new Set();

  // ================================================================ the choice, shared by a parameter
  const nameIs = (p, n) => !!n && p.name.trim().toLowerCase() === String(n).trim().toLowerCase();
  async function params (listen) {
    let l = []; try { l = await sheet.worksheet.getParametersAsync(); } catch (e) { /* none */ }
    const c = sheet.cfg; const p = l.find((x) => nameIs(x, c.param)); const q = l.find((x) => nameIs(x, c.findParam)); const r = l.find((x) => nameIs(x, c.periodParam)); const g = l.find((x) => nameIs(x, c.groupParam)); noParam = !p;
    if (p) state = LimitModel.read(p.currentValue.value); find = q ? String(q.currentValue.value ?? '').trim() : ''; if (/^(all|\(all\)|null|%null%)$/i.test(find)) find = '';
    const was = period + '|' + group; period = r ? String(r.currentValue.value ?? '') : ''; group = g ? String(g.currentValue.value ?? '').trim() : ''; if (was !== period + '|' + group) { page = 0; if (sheet.data) sheet.model = build(sheet.data, sheet.enc, c); } // the days are here already: a period needs no new query
    if (listen !== false) [p, q, r, g].forEach((x) => { if (!x || heard.has(x.name)) return; heard.add(x.name); try { x.addEventListener(tableau.TableauEventType.ParameterChanged, async () => { await params(false); sheet.render(); }); } catch (e) { /* not in this version */ } });
  }
  async function choose (next) {
    state = { ...state, ...next }; shown = 200; open = null; sheet.render(); // at once here; the other sheets follow through the parameter
    try { const l = await sheet.worksheet.getParametersAsync(); const p = l.find((x) => nameIs(x, sheet.cfg.param)); if (p) await p.changeValueAsync(LimitModel.write(state)); } catch (e) { console.warn('Could not set the parameter', e); }
  }

  // ================================================================ data
  function build (data, enc, cfg) {
    const m = LimitModel.build(data, enc, cfg, LimitModel.period(period), group); m.missing = m.missing || []; m.open = !m.cut; m.late = 0; if (m.days && m.days.length) checkEnd(m); return m;
  }
  // is the last day on the sheet the last one that was checked, or did a filter cut the period? Without an answer nothing is reported as late
  async function checkEnd (m) {
    if (m.cut) return; let open = false;
    try {
      const l = await sheet.worksheet.getFiltersAsync(); const f = l.filter((x) => VizSheet.same(VizSheet.cleanName(x.fieldName), VizSheet.cleanName((sheet.enc.day[0] || {}).name))); const end = LimitModel.today() - LimitModel.DAY;
      open = f.every((x) => { if (/relative/i.test(x.filterType)) return /curr|lastn|todate/i.test(String(x.rangeType).replace(/[^a-z]/gi, '')); if (/range/i.test(x.filterType)) { const v = x.maxValue && (x.maxValue.value ?? x.maxValue.nativeValue); const t = v instanceof Date ? v.getTime() : Date.parse(v); return !(t < Math.min(end, m.last + LimitModel.DAY)); } return !!x.isAllSelected; });
    } catch (e) { open = false; }
    const late = open && LimitModel.today() - m.last > 2 * LimitModel.DAY ? 1 : 0; if (m.open === open && m.late === late) return; m.open = open; m.late = late; if (sheet.model === m) sheet.render();
  }

  // ================================================================ draw
  const mix = (c, p, w = '#fff') => `color-mix(in srgb, ${c} ${p}%, ${w})`;
  const light = (h) => { const n = parseInt(h.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255 > 0.62; };
  function style (cfg) {
    const r = document.documentElement.style; const set = (k, v) => r.setProperty(k, v); InfoText.look(cfg.infoColor, cfg.infoFill); ExtFonts.use(cfg.fontFamily);
    set('--surface', cfg.background === 'white' ? '#ffffff' : cfg.background === 'custom' ? MemberColors.hex(cfg.bgColor) || '#ffffff' : 'transparent'); set('--title-size', (+cfg.titleSize || 16) + 'px'); set('--radius', { square: '0px', soft: '7px' }[cfg.corners] || '14px'); set('--facts-at', Math.max(30, Math.min(80, +cfg.factsAt || 56)) + '%');
    [['max', 'maxColor'], ['cap', 'capColor'], ['ok', 'okColor']].forEach(([k, n]) => { const c = MemberColors.hex(cfg[n]) || DEFAULTS[n]; set('--' + k, c); set(`--${k}-bg`, mix(c, 11)); set(`--${k}-ink`, mix(c, light(c) ? 62 : 74, '#1a0d00')); set(`--on-${k}`, light(c) ? '#14171f' : '#fff'); });
    set('--navy', MemberColors.hex(cfg.navy) || DEFAULTS.navy); set('--accent', MemberColors.hex(cfg.accent) || DEFAULTS.accent);
  }
  // the size at which each view was drawn, for the text size
  const ROOM = { verdict: [1520, 104, 8, 26], floors: [1080, 500, 7, 24], calendar: [1050, 500, 8, 24], details: [1500, 200, 12, 15], check: [230, 44, 9, 22] };
  function fit (cfg, view) { const [w, h, lo, hi] = ROOM[view]; const k = Math.min(box.clientWidth / w, box.clientHeight / h) * 16; box.style.fontSize = (Math.max(lo, Math.min(hi, k)) * (+cfg.textSize || 100) / 100).toFixed(2) + 'px'; }
  function say (html) { $('empty').innerHTML = `<div>${html}</div>`; $('empty').hidden = false; box.innerHTML = ''; drawn = ''; }
  function render (m, cfg) {
    style(cfg); InfoText.hide(); tip(); $('empty').hidden = true; if (!m) return; const view = ROOM[cfg.view] ? cfg.view : 'floors';
    // with a strip on top the sheet can lie over a title of the dashboard: the buttons then stand beside that title
    const t = $('title'); const strip = +cfg.headRoom || 0; const saves = view === 'details' && strip > 0 && cfg.showSave && m.days && LimitViews.listed(m, state, find) > 0; t.hidden = !(cfg.showTitle || cfg.info || strip); t.classList.toggle('strip', strip > 0); t.style.height = strip ? strip + 'px' : '';
    if (!t.hidden) { t.innerHTML = `${cfg.showTitle ? `<span dir="auto">${esc(cfg.title || DEFAULTS.title)}</span>` : ''}${strip ? '<span class="sp"></span>' : ''}${saves ? LimitViews.saveButton() : ''}${InfoText.icon(cfg.title, cfg.info)}`; InfoText.wire(t, cfg.title, cfg.info); }
    const warn = noParam && ExtMenu.authoring() && view !== 'verdict' && view !== 'check' ? `The workbook has no text parameter named "${cfg.param}": a click works on this sheet only.` : ''; $('note').hidden = !(cfg.note || warn); $('note').textContent = warn || cfg.note;
    if (m.error) { say('<b>Could not read the data.</b><br>' + esc(m.error)); return; }
    if (m.empty) { say('<b>Drag the day of the check onto Day</b><br>Then Limit Passed, Checked and Details.'); return; }
    if (m.bad && !m.days.length) { say('<b>The field on Day is not an exact date.</b><br>Right-click the pill and choose Exact Date.'); return; }
    // the line is switched off: a list that was open behind it would stay without a way out, so the parameter goes back to the first list
    if (view === 'floors' && !cfg.showCheck && state.floor === 'check') { choose({ floor: 'max', day: null }); return; }
    fit(cfg, view); const html = view === 'check' ? LimitViews.check(cfg) : view === 'verdict' ? LimitViews.verdict(m, cfg) : view === 'calendar' ? LimitViews.calendar(m, cfg, state, page) : view === 'details' ? LimitViews.details(m, { ...cfg, showSave: cfg.showSave && !strip }, state, find, shown, open, way) : LimitViews.floors(m, cfg, state);
    if (html === drawn) { see(); return; } const focus = document.activeElement && document.activeElement.dataset && (document.activeElement.dataset.floor ? `[data-floor="${document.activeElement.dataset.floor}"]` : document.activeElement.dataset.day ? `[data-day="${document.activeElement.dataset.day}"]` : document.activeElement.dataset.open ? `.tw[data-open="${document.activeElement.dataset.open}"]` : '');
    box.className = `lw v-${view}${!cfg.showFacts ? ' no-facts' : ''}${first && cfg.animate ? ' in' : ''}${cfg.animate && view === 'details' ? ' new' : ''}`; const on = (c) => (light(c) ? '#14171f' : '#fff');
    box.innerHTML = html; drawn = html; box.querySelectorAll('.fl').forEach((x) => { const c = x.classList.contains('calm') ? cfg.navy : cfg[{ max: 'maxColor', cap: 'capColor', ok: 'okColor', fr: 'navy', check: 'navy' }[x.dataset.floor]]; x.style.setProperty('--on', on(MemberColors.hex(c) || '#1f2a44')); });
    see(); if (focus) { const x = box.querySelector(focus); if (x) x.focus({ preventScroll: true }); } if (first) setTimeout(() => { first = false; box.classList.remove('in'); }, 1900);
  }
  const see = () => { const x = box.querySelector('.sc'); if (x) x.style.setProperty('--see', x.clientWidth + 'px'); }; // the story of an opened row is as wide as what can be seen
  const word = (x) => ('ways' in x.dataset) ? x.nextElementSibling.innerHTML : `<b>${esc(x.dataset.name || x.closest('th').firstChild.textContent)}</b>${esc(x.dataset.tip)}`;
  function tip (html, ev) {
    const t = $('tip'); if (!html) { t.hidden = true; return; } t.innerHTML = html; t.hidden = false; const r = t.getBoundingClientRect(); const x = ev.clientX + 14; const y = ev.clientY + 16; t.style.left = Math.max(4, x + r.width > innerWidth - 4 ? ev.clientX - r.width - 10 : x) + 'px'; t.style.top = Math.max(4, y + r.height > innerHeight - 4 ? ev.clientY - r.height - 10 : y) + 'px';
  }
  function save () {
    const c = sheet.cfg; const s = state; const name = `${LimitViews.title(c, s.floor)} ${s.day !== null ? LimitModel.iso(s.day) : `${LimitModel.iso(sheet.model.first)} to ${LimitModel.iso(sheet.model.last)}`}.csv`.replace(/[\\/:*?"<>|]/g, ' ');
    const url = URL.createObjectURL(new Blob([LimitViews.csv(sheet.model, c, s, find)], { type: 'text/csv;charset=utf-8' })); const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  // the check by hand: the queries come from the settings, the values from the rows that are here already
  const colors = (c) => { const hex = (n) => MemberColors.hex(c[n]) || DEFAULTS[n]; return { max: hex('maxColor'), cap: hex('capColor'), ok: hex('okColor'), navy: hex('navy'), accent: hex('accent') }; };
  async function byHand () {
    if (reading) return; reading = true; const c = sheet.cfg; const o = { width: 1180, height: 780 }; if (tableau.DialogStyle) o.dialogStyle = tableau.DialogStyle.Modal; const m = sheet.model;
    try { await tableau.extensions.ui.displayDialogAsync(new URL('check-window.html' + location.search, location.href).href, JSON.stringify({ checks: c.checks, labels: m && m.cols ? LimitViews.checkLabels(m, c) : {}, rows: LimitViews.checks(m, c, state, find), waitNote: c.waitNote, font: c.fontFamily, colors: colors(c) }), o); } catch (e) { if (!(tableau.ErrorCodes && e.errorCode === tableau.ErrorCodes.DialogClosedByUser)) console.error(e); }
    reading = false;
  }
  // the guide opens in a window of its own; its numbers are here already, so nothing is read again
  let reading = false; async function guide (page) {
    if (reading) return; reading = true; const c = sheet.cfg; const o = { width: 1180, height: 780 }; if (tableau.DialogStyle) o.dialogStyle = tableau.DialogStyle.Modal;
    try { await tableau.extensions.ui.displayDialogAsync(new URL('guide-window.html' + location.search, location.href).href, JSON.stringify({ guide: c.guide, live: sheet.model && sheet.model.days ? LimitViews.live(sheet.model, c) : {}, split: sheet.model && sheet.model.days ? LimitViews.split(sheet.model, c) : null, day: state.day === null ? '' : LimitModel.iso(state.day), page, font: c.fontFamily, colors: colors(c) }), o); } catch (e) { if (!(tableau.ErrorCodes && e.errorCode === tableau.ErrorCodes.DialogClosedByUser)) console.error(e); }
    reading = false;
  }

  // ================================================================ start
  const sheet = VizSheet.start({ defaults: DEFAULTS, needs: (enc) => (enc.day || []).length, build, render, dialog: { width: 640, height: 780 },
    context: (m) => ({ checked: (m.checked || []).map((x) => x.name), cols: (m.cols || []).map((x) => ({ name: x.name, type: x.type })), roles: Object.fromEntries(Object.entries(m.role || {}).map(([k, v]) => [k, v ? v.name : ''])) }) });
  // the settings can name another parameter
  let named = ''; const again = async () => { const n = [sheet.cfg.param, sheet.cfg.findParam, sheet.cfg.periodParam, sheet.cfg.groupParam].join('|'); if (n === named) return; named = n; await params(); drawn = ''; sheet.render(); };
  sheet.ready.then(() => { again(); try { tableau.extensions.settings.addEventListener(tableau.TableauEventType.SettingsChanged, again); } catch (e) { /* none */ } });
  box.addEventListener('click', async (e) => { if (e.target.closest('.also .qm')) return;
    const row = e.target.closest('[data-open]'); const other = e.target.closest('button:not([data-open])'); if (row && !other && !String(getSelection())) { const s = box.querySelector('.sc').scrollTop; open = open === +row.dataset.open ? null : +row.dataset.open; sheet.render(); box.classList.remove('new'); box.querySelector('.sc').scrollTop = s; return; }
    const b = e.target.closest('.also') || e.target.closest('button'); if (!b) return; const d = b.dataset; if ('way' in d) { way = d.way; sheet.render(); box.classList.remove('new'); box.querySelector(`[data-way="${way}"]`).focus(); return; } if ('check' in d) { byHand(); return; } if ('guide' in d) { guide(+d.guide || 0); return; }
    if (d.floor) { if (d.floor !== state.floor || state.day !== null) choose({ floor: d.floor, day: null }); } else if (d.go) choose({ floor: d.go }); else if (d.clear) choose({ day: null }); else if (d.day) { const t = +d.day; const x = sheet.model.byDay.get(t); choose(state.day === t ? { day: null } : { day: t, floor: x.max ? 'max' : x.cap ? 'cap' : 'ok' }); } else if (d.page) { page = Math.max(0, page + +d.page); sheet.render(); } else if ('more' in d) { shown += 200; const s = box.querySelector('.sc').scrollTop; sheet.render(); box.classList.remove('new'); box.querySelector('.sc').scrollTop = s; } else if ('save' in d) save(); else if (d.copy) { if (await copyText(d.copy)) { b.classList.add('ok'); setTimeout(() => b.classList.remove('ok'), 1200); } }
  });
  $('title').addEventListener('click', (e) => { if (e.target.closest('[data-save]')) save(); });
  box.addEventListener('focusin', (e) => { const w = e.target.closest('[data-tip]'); if (w) { const r = w.getBoundingClientRect(); tip(word(w), { clientX: r.left, clientY: r.bottom - 8 }); } }); box.addEventListener('focusout', () => tip());
  box.addEventListener('pointermove', (e) => { const w = e.target.closest('[data-tip]'); if (w) { $('tip').style.fontSize = Math.max(12, parseFloat(box.style.fontSize) * .95) + 'px'; tip(word(w), e); return; } $('tip').style.fontSize = ''; const x = e.target.closest('[data-day], [data-gap]'); if (x && sheet.model && sheet.model.byDay) tip(LimitViews.dayTip(sheet.model, sheet.cfg, +(x.dataset.day || x.dataset.gap)), e); else tip(); }); box.addEventListener('pointerleave', () => tip());
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && state.day !== null) choose({ day: null }); });
  ExtMenu.attach(() => [ExtMenu.authoring() && { label: 'Format Extension…', icon: 'format', action: sheet.openFormat }, state.day !== null && { label: 'Show all days', icon: 'clear', action: () => choose({ day: null }) }, sheet.cfg.view === 'details' && sheet.model && sheet.model.days && LimitViews.listed(sheet.model, state, find) > 0 && { label: 'Download this list', icon: 'download', action: save }]);
})();
