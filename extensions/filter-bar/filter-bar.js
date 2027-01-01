/* Filter Bar – Tableau Dashboard Extension
 * A modern front for the ordinary filters that are already on the sheets of a dashboard.
 * An extension cannot draw outside its own frame. To let a filter drop down, the bar asks Tableau to make its floating
 * zone taller for as long as the filter is open (see "the zone"). Where that is not possible, it opens in the bar itself.
 *   list    → the values, with a search box when there are many
 *   dates   → ready-made periods, two date boxes and a slider
 *   numbers → two number boxes and a slider
 *
 * Light by design: opening the dashboard reads the filters of one or two sheets, never their data. The values of a list
 * are asked for when it is first opened, and a change is sent once, on Apply. The calls to Tableau are in filters.js.
 */
/* global tableau, ExtFonts, ExtMenu, InfoText, FilterKit, MemberColors */
'use strict';

(function () {
  const DEFAULTS = {
    items: [], // { field, kind: list | dates | numbers, time, leads: [sheet], sheets: [all it reaches], label, more, single }
    // or a parameter: { param: true, field: its name, kind: choice | text, home: the value it goes back to, hint: words in the empty box, label, more }
    openAs: 'drop', // drop = below its button, bar = inside the bar
    applyNow: false, // false = with the Apply button, true = at every click
    look: 'boxes', // boxes | soft | line
    accent: '#e8503a', textColor: '#1f2a44', corners: 'round', // square | soft | round
    showTitle: false, title: 'Filters', showClear: true, info: '', infoColor: '#6b6a66', infoFill: false,
    fontFamily: 'lato', textSize: 0, // 0 = follows the height of the bar
    background: 'transparent', bgColor: '#ffffff'
  };
  const { DAY } = FilterKit; const SEARCH_FROM = 13; const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const svg = (d, w = 2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICON = { down: svg('<path d="m6 9 6 6 6-6"/>', 2.4), back: svg('<path d="m15 18-6-6 6-6"/>', 2.4), x: svg('<path d="M18 6 6 18M6 6l12 12"/>', 2.4), check: svg('<path d="M20 6 9 17l-5-5"/>', 3), search: svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'), funnel: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 4.5h18l-7 8.4v6.6l-4-2.2v-4.4z"/></svg>', left: svg('<path d="m15 18-6-6 6-6"/>', 2.4), right: svg('<path d="m9 18 6-6-6-6"/>', 2.4) };

  let cfg = { ...DEFAULTS }; let dash = null;
  let states = []; // by item: what Tableau says the filter is now
  const domains = new Map(); // by item: the values to choose from, once asked
  let open = null; // { i, pick: Set | null, min, max, q, drop, more } while a filter is open; { menu, drop } = the list under More
  let page = 0; // 1 = the filters under More, inside the bar
  let under = []; // the filters that are under More now
  let scanned = null; let note = ''; let started = false;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const idOf = (it) => (it.param ? 'parameter\n' : '') + [it.field, ...it.leads].join('\n');
  // a name straight from the database (order_date, city) is written as people write it: Order Date, City. A chosen name, or one with capitals, stays
  const neat = (t) => (/^[a-z0-9]+(_+[a-z0-9]+)*$/.test(t) ? t.replace(/_+/g, ' ').replace(/(^| )([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/\bId\b/g, 'ID') : t);
  const labelOf = (it) => it.label || neat(String(it.field));

  // ================================================================ start
  async function init () {
    try { await tableau.extensions.initializeAsync({ configure: openFormatDialog }); } catch (e) { $('bar').innerHTML = `<p class="fb-msg"><b>Could not start the extension.</b> ${esc(e.message || e)}</p>`; return; }
    dash = tableau.extensions.dashboardContent.dashboard;
    loadSettings();
    try { tableau.extensions.settings.addEventListener(tableau.TableauEventType.SettingsChanged, settingsChanged); } catch (e) { /* n/a */ }
    new ResizeObserver(() => { const a = $('app'); if (started && !zoneBusy() && (a.clientWidth !== drawn.w || a.clientHeight !== drawn.h)) draw(); }).observe($('app'));
    $('app').addEventListener('click', (e) => { if (open && open.drop && !e.target.closest('.fb-panel, button')) back(); }); // a click beside the list closes it
    $('bar').addEventListener('click', onBar); $('panel').addEventListener('click', onPanel); $('panel').addEventListener('input', onPanelInput);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && (open || page)) { e.preventDefault(); back(); } else if (open && open.drop && (e.key === 'ArrowDown' || e.key === 'ArrowUp') && !e.target.matches('[data-knob], [type=date], [type=number]')) { step(e.key === 'ArrowDown' ? 1 : -1); e.preventDefault(); } else if (e.key === 'Enter' && open && e.target.matches('input')) { e.preventDefault(); e.target.dispatchEvent(new Event('change', { bubbles: true })); send(); }
    });
    ExtMenu.attach(() => [ExtMenu.authoring() && { label: 'Format Extension…', icon: 'format', action: openFormatDialog }, states.some(active) && { label: 'Clear all filters', icon: 'clear', action: clearAll }]);
    try { dash.addEventListener(tableau.TableauEventType.DashboardLayoutChanged, () => {}); } catch (e) { /* keeps the sizes in dash.objects up to date */ }
    await tidyZone(); await reload(); started = true; draw();
  }
  let lastCfg = null;
  function loadSettings () {
    lastCfg = tableau.extensions.settings.get('config') || '';
    let s = {}; try { s = JSON.parse(lastCfg || '{}') || {}; } catch (e) { s = {}; }
    cfg = { ...DEFAULTS, ...s }; cfg.items = (Array.isArray(cfg.items) ? cfg.items : []).filter((it) => it && it.field && (it.param || (it.leads && it.leads.length))); cfg.items.forEach((it) => { if (it.param) it.leads = []; });
    const accent = MemberColors.hex(cfg.accent) || DEFAULTS.accent; const st = document.documentElement.style;
    st.setProperty('--accent', accent); st.setProperty('--on-accent', MemberColors.ink(accent)); st.setProperty('--ink', MemberColors.hex(cfg.textColor) || DEFAULTS.textColor);
    st.setProperty('--bg', cfg.background === 'white' ? '#ffffff' : cfg.background === 'custom' ? MemberColors.hex(cfg.bgColor) || '#ffffff' : 'transparent');
    InfoText.look(cfg.infoColor, cfg.infoFill); ExtFonts.use(cfg.fontFamily, () => { if (started && !open) draw(); });
  }
  let sig = '';
  async function settingsChanged () {
    const now = tableau.extensions.settings.get('config') || ''; if (now === lastCfg) return; // the size of the zone is a setting too
    if (open && open.drop) await close(); loadSettings(); if (JSON.stringify(cfg.items.map(idOf)) !== sig) { open = null; page = 0; await reload(); } draw();
  }

  // ================================================================ what Tableau has now
  const heard = new Set(); let timer = 0; let mine = 0;
  async function reload () {
    sig = JSON.stringify(cfg.items.map(idOf)); note = '';
    // one lead sheet per filter is enough to hear about changes made elsewhere: a dashboard action, a click on a legend, Revert
    cfg.items.forEach((it) => { if (it.param) return; const w = FilterKit.sheet(dash, it.leads[0]); if (!w || heard.has(w.name)) return; heard.add(w.name); try { w.addEventListener(tableau.TableauEventType.FilterChanged, () => { if (!mine) later(); }); } catch (e) { /* n/a */ } });
    if (cfg.items.some((it) => it.param)) dash.getParametersAsync().then((l) => l.forEach((p) => { const id = 'parameter\n' + p.name; if (heard.has(id) || !cfg.items.some((it) => it.param && it.field === p.name)) return; heard.add(id); p.addEventListener(tableau.TableauEventType.ParameterChanged, () => { if (!mine) later(); }); })).catch((e) => console.warn(e));
    await readAll();
    // the first and last day (or number) of a slider, one small question each, after the bar is on the screen
    cfg.items.forEach((it) => { if (it.kind === 'dates' || it.kind === 'numbers') domain(it).then(() => { if (started) paint(); }).catch(() => {}); });
  }
  function later () { clearTimeout(timer); timer = setTimeout(async () => { if (mine) return; await readAll(); paint(); }, 200); }
  let reads = 0;
  async function readAll () { const n = ++reads; const s = await FilterKit.read(dash, cfg.items); if (n === reads) states = s; }
  function domain (it) {
    const id = idOf(it); if (!domains.has(id)) { const p = FilterKit.values(dash, it).then((d) => { p.now = d; return d; }); p.catch(() => domains.delete(id)); domains.set(id, p); }
    return domains.get(id);
  }
  const known = (it) => { const p = domains.get(idOf(it)); return p && p.now; };
  // the filter as a range of days or numbers; full = nothing is left out
  function range (it, s) { const d = known(it); const min = it.kind === 'dates' ? s.minDay : s.minNum; const max = it.kind === 'dates' ? s.maxDay : s.maxNum; return { min, max, full: !!d && (min === null || min <= d.min) && (max === null || max >= d.max) }; }
  function active (s, i) { const it = cfg.items[i]; if (!it || !s || s.missing) return false; if (it.param || it.kind === 'list') return !s.all; const d = known(it); return !!d && !range(it, s).full; }

  // ================================================================ words
  function day (n, short) { const d = new Date(n * DAY); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}${short ? '' : ' ' + d.getUTCFullYear()}`; }
  function days (a, b) { if (a === null || b === null) return a === null && b === null ? 'All' : a === null ? `to ${day(b)}` : `from ${day(a)}`; const y = (n) => new Date(n * DAY).getUTCFullYear(); return a === b ? day(a) : `${day(a, y(a) === y(b))} – ${day(b)}`; }
  const num = (n) => (n === null ? '' : n.toLocaleString('en-US', { maximumFractionDigits: 2 }));
  function summary (it, s) {
    if (!s || s.missing) return 'Not found';
    if (it.param) return s.texts[0];
    if (it.kind === 'list') { if (s.all) return 'All'; const t = s.texts; if (s.exclude) return t.length === 1 ? `Not ${t[0]}` : `All but ${t.length}`; return t.length === 1 ? t[0] : t.length === 2 && t.join('').length < 17 ? t.join(', ') : `${t.length} selected`; }
    const r = range(it, s); if (it.kind === 'dates') return days(r.min, r.max);
    return r.full ? 'All' : r.min === r.max ? num(r.min) : `${num(r.min)} – ${num(r.max)}`;
  }

  // ================================================================ the bar
  let drawn = { w: 0, h: 0 };
  function draw () {
    const app = $('app'); const w = app.clientWidth; const h = zoneBusy() ? zone.css : app.clientHeight; drawn = { w, h };
    const column = w < 430 && h > 150; // a narrow, tall zone: the filters stand under each other
    const px = +cfg.textSize || (column ? 13 : Math.max(11, Math.min(17, Math.round(h * 0.135))));
    app.style.setProperty('--f', px + 'px');
    app.className = `fb-root look-${cfg.look} corners-${cfg.corners}${column ? ' is-col' : ''}${!column && h < px * 4.3 ? ' is-low' : ''}${!column && h < px * 5.4 + 6 ? ' is-flat' : ''}${!column && w < 560 ? ' is-narrow' : ''}${!column && h > px * 13 ? ' is-tall' : ''}`;
    // while the zone is taller, the bar keeps its own height at the top
    app.style.setProperty('--bar-h', zoneBusy() ? h + 'px' : '100%');
    const drop = !!open && open.drop; $('bar').hidden = !!open && !drop; $('panel').hidden = !open || (drop && !zone.big); $('panel').classList.toggle('is-drop', drop);
    if (!open || drop) drawBar(column); if (open && !$('panel').hidden) drawPanel();
  }
  // the bar alone: what a filter is set to has changed, an open list stays as it is
  function paint () { if (!open) draw(); else if (open.drop) { drawBar(false); if (zone.big) anchor(); } }
  function pill (it, i) {
    const s = states[i]; const on = active(s, i); const gone = !s || s.missing; const t = summary(it, s); const all = on ? s.texts && s.texts.slice(0, 30).join(', ') : '';
    const isOpen = !!open && open.drop && open.i === i && !open.more;
    if (it.kind === 'text') { const v = drafts.has(i) ? drafts.get(i) : gone ? '' : t; return `<div class="fb-pill text${on ? ' on' : ''}${gone ? ' gone' : ''}" ${gone ? `title="The workbook has no text parameter named ${esc(it.field)}"` : ''}><label class="fb-open"><span class="l" dir="auto">${esc(labelOf(it))}</span><input type="text" class="v" data-text="${i}" value="${esc(v)}" placeholder="${esc(it.hint || 'Type, then press Enter')}" ${gone ? 'disabled' : ''} spellcheck="false" autocomplete="off" dir="auto">${ICON.search}</label>${on || v ? `<button type="button" class="fb-x" data-clear="${i}" aria-label="Clear ${esc(labelOf(it))}" title="Clear">${ICON.x}</button>` : ''}</div>`; }
    return `<div class="fb-pill${isOpen ? ' open' : ''}${on ? ' on' : ''}${gone ? ' gone' : ''}"><button type="button" class="fb-open" data-i="${i}" ${gone ? 'disabled' : ''} aria-expanded="${isOpen}" title="${esc(gone ? it.param ? `The workbook has no list parameter named ${it.field}` : `The sheet "${it.leads[0]}" has no filter on ${it.field}` : `${labelOf(it)}: ${s.exclude ? 'all but ' : ''}${all || t}`)}"><span class="l" dir="auto">${esc(labelOf(it))}</span><span class="v" dir="auto">${esc(t)}</span>${ICON.down}</button>${on ? `<button type="button" class="fb-x" data-clear="${i}" aria-label="Clear ${esc(labelOf(it))}" title="Clear">${ICON.x}</button>` : ''}</div>`;
  }
  // a box to type in lives in the bar itself: what is typed and the cursor survive a new drawing of the bar
  const drafts = new Map(); let drawing = false;
  function drawBar (column) {
    const a = document.activeElement; const at = a && a.dataset && a.dataset.text !== undefined ? { i: a.dataset.text, s: a.selectionStart, e: a.selectionEnd } : null;
    drawing = true; try { fillBar(column); } finally { drawing = false; }
    if (at) { const n = $('bar').querySelector(`[data-text="${at.i}"]`); if (n && n !== document.activeElement) { n.focus({ preventScroll: true }); n.setSelectionRange(at.s, at.e); } }
  }
  function sendText (i) { // Enter, or leaving the box
    const s = states[i]; if (!s || s.missing || !drafts.has(i)) return; const v = drafts.get(i).trim(); drafts.delete(i);
    if (v === s.keys[0]) { paint(); return; } change(i, v ? { keys: [v], texts: [v] } : null);
  }
  $('bar').addEventListener('input', (e) => { const i = e.target.dataset.text; if (i === undefined) return; drafts.set(+i, e.target.value); if (!e.target.value && states[+i] && !states[+i].all) sendText(+i); });
  $('bar').addEventListener('change', (e) => { if (!drawing && e.target.dataset.text !== undefined) setTimeout(sendText, 200, +e.target.dataset.text); }); // the click that left the box comes first: a new drawing would swallow it
  $('bar').addEventListener('keydown', (e) => { if (e.target.dataset.text === undefined) return; if (e.key === 'Enter') { e.preventDefault(); drafts.set(+e.target.dataset.text, e.target.value); sendText(+e.target.dataset.text); } else if (e.key === 'Escape') { drafts.delete(+e.target.dataset.text); drawBar($('app').classList.contains('is-col')); } });
  function fillBar (column) {
    const bar = $('bar'); const items = cfg.items;
    if (!items.length) {
      bar.innerHTML = `<p class="fb-msg">${ExtMenu.authoring() ? `<b>Choose the filters to show here.</b> They have to be on the sheets already. <button type="button" class="fb-btn main" data-act="format">Choose filters</button>${note ? `<span>${esc(note)}</span>` : ''}` : 'No filters were chosen yet.'}</p>`; return;
    }
    const rest = states.some(active);
    const head = (page ? `<button type="button" class="fb-round" data-act="back" aria-label="Back" title="Back">${ICON.back}</button>` : '') + (cfg.showTitle && !page ? `<span class="fb-title">${ICON.funnel}<b dir="auto">${esc(cfg.title)}</b></span>` : '');
    const tail = `${InfoText.icon('the filters', cfg.info)}${cfg.showClear ? `<button type="button" class="fb-clear" data-act="clear" ${rest ? '' : 'disabled'}>Clear all</button>` : ''}`;
    const front = items.map((it, i) => ({ it, i })).filter((x) => !x.it.more); const back = items.map((it, i) => ({ it, i })).filter((x) => x.it.more);
    const more = (l) => { const n = l.filter((x) => active(states[x.i], x.i)).length; return `<button type="button" class="fb-more${n ? ' on' : ''}${open && open.drop && (open.menu || open.more) ? ' open' : ''}" data-act="more">+ More (${l.length})${n ? `<i title="${n} in use">${n}</i>` : ''}</button>`; };
    const put = (shown, hidden) => { bar.innerHTML = `${head}<div class="fb-pills">${shown.map((x) => pill(x.it, x.i)).join('')}</div>${hidden.length && !page ? more(hidden) : ''}${tail}`; };
    if (column) { page = 0; put([...front, ...back], []); } else {
      // as many as fit; the others go under More
      let n = front.length; const hidden = () => [...front.slice(n), ...back]; put(front, hidden());
      const box = () => bar.querySelector('.fb-pills'); while (n > 1 && box().scrollWidth > box().clientWidth + 1) { n--; put(front.slice(0, n), hidden()); }
      under = hidden().map((x) => x.i);
      if (page) { const l = under.map((i) => ({ it: items[i], i })); if (l.length) put(l, []); else { page = 0; draw(); return; } }
    }
    InfoText.wire(bar, cfg.showTitle ? cfg.title : '', cfg.info);
  }
  function onBar (e) {
    const b = e.target.closest('button'); if (!b) return; InfoText.hide();
    if (b.dataset.i) { if (open && open.i === +b.dataset.i && !open.more) back(); else { settleNow(); openFilter(+b.dataset.i); } } else if (b.dataset.clear) { const c = +b.dataset.clear; if (open) back(); drafts.delete(c); if (active(states[c], c)) change(c, null); else draw(); } else if (b.dataset.act === 'more') openMore(); else if (b.dataset.act === 'back') back(); else if (b.dataset.act === 'clear') { if (open) back(); clearAll(); } else if (b.dataset.act === 'format') openFormatDialog();
  }
  // the focus moves along for people who use the keyboard; after a click it would only draw a ring
  let keys = false; document.addEventListener('keydown', () => { keys = true; }, true); document.addEventListener('pointerdown', () => { keys = false; }, true);
  function focus (sel) { if (!keys && !/search/.test(sel)) return; const el = $('app').querySelector(sel); if (el) el.focus({ preventScroll: true }); }

  // ================================================================ an open filter
  async function openFilter (i, more) {
    const it = cfg.items[i]; if (it.kind === 'text') { open = null; page = 1; fold(); draw(); return; } // from the list under More: the box shows in the bar
    const me = open = { i, wait: true, q: '', drop: canDrop(), more: !!more }; draw(); focus('.fb-round');
    if (me.drop) unfold(me);
    try { const d = await domain(it); if (open !== me) return; me.d = d; } catch (e) { if (open !== me) return; me.wait = false; me.error = e.message || String(e); draw(); return; }
    // a change made elsewhere since the last look
    await readAll(); if (open !== me) return; const s = states[i]; me.wait = false;
    if (!s || s.missing) { me.error = 'Tableau no longer has this filter.'; draw(); return; }
    if (it.param) { me.pick = new Set(s.keys); me.first = [...s.keys]; } else if (it.kind === 'list') { const have = new Set(s.keys); me.pick = s.all ? null : new Set(me.d.list.filter((v) => have.has(v.key) !== s.exclude).map((v) => v.key)); if (me.pick && !me.pick.size) me.pick = null; me.first = me.pick ? [...me.pick] : null; } else { const r = range(it, s); me.min = r.full || r.min === null ? me.d.min : Math.max(me.d.min, r.min); me.max = r.full || r.max === null ? me.d.max : Math.min(me.d.max, r.max); me.first = [me.min, me.max]; }
    draw(); focusPanel();
  }
  function focusPanel () { if (open && !open.wait) focus($('panel').querySelector('.fb-search') ? '.fb-search input' : '.fb-chip'); }
  // the filters that did not fit: a list below the button, or the bar shows them instead of the others
  function openMore () { if (open && (open.menu || open.more)) { back(true); return; } settleNow(); if (!canDrop()) { open = null; page = 1; draw(); focus('.fb-open'); return; } const me = open = { menu: true, drop: true }; draw(); unfold(me); }
  async function unfold (me) {
    const ok = await grow(); if (open !== me) return;
    if (ok) { draw(); focusPanel(); return; }
    if (me.menu) { open = null; page = 1; } else me.drop = false; // this Tableau keeps the size of the zone: open inside the bar
    draw(); focusPanel();
  }
  function step (by) { const l = [...$('panel').querySelectorAll('.fb-row, .fb-chip')]; if (!l.length) return; const i = l.indexOf(document.activeElement); (l[i < 0 ? (by > 0 ? 0 : l.length - 1) : Math.max(0, Math.min(l.length - 1, i + by))]).focus(); }
  function close () { open = null; const p = fold(); draw(); return p; }
  function back (all) {
    if (open && open.more && open.drop && all !== true) { open = { menu: true, drop: true }; draw(); return; } // back to the list under More
    if (open) { const i = open.i; const m = open.menu || open.more; if (open.drop) close(); else { open = null; draw(); } focus(m ? '[data-act=more]' : `[data-i="${i}"]`); } else { page = 0; draw(); focus('[data-act=more]'); }
  }
  const touched = () => { const o = open; if (!o || o.menu || o.wait || o.error) return false; if (o.pick !== undefined) return JSON.stringify(o.pick ? [...o.pick].sort() : null) !== JSON.stringify(o.first ? [...o.first].sort() : null); return o.min !== o.first[0] || o.max !== o.first[1]; };

  function drawPanel () {
    const o = open; const p = $('panel');
    if (o.menu) { p.innerHTML = `<div class="fb-rows">${under.map((i) => { const s = states[i]; const gone = !s || s.missing; return `<button type="button" class="fb-row${active(s, i) ? ' on' : ''}" data-row="${i}" ${gone ? 'disabled' : ''}><span dir="auto">${esc(labelOf(cfg.items[i]))}</span><b dir="auto">${esc(summary(cfg.items[i], s))}</b>${ICON.right}</button>`; }).join('')}</div>`; anchor(); return; }
    const it = cfg.items[o.i];
    const head = o.drop ? (o.more ? `<div class="fb-head"><button type="button" class="fb-round" data-act="back" aria-label="Back" title="Back">${ICON.back}</button><b dir="auto">${esc(labelOf(it))}</b></div>` : '') : `<button type="button" class="fb-round" data-act="back" aria-label="Back to all filters" title="Back">${ICON.back}</button><div class="fb-name"><b dir="auto">${esc(labelOf(it))}</b><span id="now" dir="auto"></span></div>`;
    if (o.wait || o.error) { p.innerHTML = `${head}<p class="fb-msg">${o.error ? esc(o.error) : '<i class="fb-spin"></i>Loading the values…'}</p>`; if (o.drop) anchor(); return; }
    const search = (it.kind === 'list' && o.d.list.length >= (o.drop ? 9 : SEARCH_FROM)) || (it.param && o.d.list.length >= SEARCH_FROM) ? `<label class="fb-search">${ICON.search}<input type="search" value="${esc(o.q)}" placeholder="Search ${o.d.list.length}" aria-label="Search ${esc(labelOf(it))}"></label>` : '';
    p.innerHTML = `${head}${search}<div class="fb-body kind-${it.param ? 'list' : it.kind}" id="body"></div>${it.param ? '' : `<div class="fb-do">${o.drop ? '<span id="now" dir="auto"></span>' : ''}${cfg.applyNow ? `<button type="button" class="fb-btn main" data-act="done">Done</button>` : '<button type="button" class="fb-btn main" data-act="apply" id="apply">Apply</button>'}</div>`}`;
    if (it.param || it.kind === 'list') drawChips(); else drawRange(it);
    say(); if (o.drop) anchor();
  }
  // the open list stands under its button, inside the frame
  function anchor () {
    const p = $('panel'); const b = $('bar').querySelector(open.menu || open.more ? '.fb-more' : `.fb-open[data-i="${open.i}"]`); if (!b) return; const a = $('app').getBoundingClientRect(); const r = b.closest('.fb-pill, .fb-more').getBoundingClientRect(); const dates = !open.menu && !cfg.items[open.i].param && cfg.items[open.i].kind !== 'list';
    p.style.setProperty('--w', Math.round(dates ? 0 : r.width) + 'px'); p.classList.toggle('is-range', dates); const top = Math.min(r.bottom - a.top + 5, zone.css); p.style.top = top + 'px'; p.style.maxHeight = $('app').clientHeight - top - 12 + 'px';
    p.style.left = Math.max(4, Math.min(r.left - a.left, a.width - p.offsetWidth - 12)) + 'px';
  }
  function say () { // the line under the name, and the Apply button
    const o = open; const it = cfg.items[o.i]; const el = $('now'); if (!el) return;
    el.textContent = it.kind === 'list' ? (o.pick ? `${o.pick.size} of ${o.d.list.length}` : `All ${o.d.list.length}`) : it.kind === 'dates' ? `${days(o.min, o.max)} · ${num(o.max - o.min + 1)} day${o.max === o.min ? '' : 's'}` : o.min === o.d.min && o.max === o.d.max ? 'All' : `${num(o.min)} – ${num(o.max)}`;
    const a = $('apply'); if (a) a.disabled = !touched();
  }

  // ---- list
  function drawChips () {
    const o = open; const it = cfg.items[o.i]; const q = o.q.trim().toLowerCase(); const list = o.d.list.filter((v) => !q || v.text.toLowerCase().includes(q)); const one = it.single || it.param; const role = one ? 'radio' : 'checkbox';
    const chip = (key, text, on, all) => `<button type="button" class="fb-chip${on ? ' on' : ''}${all ? ' all' : ''}" role="${role}" aria-checked="${on}" ${all ? 'data-all="1"' : `data-key="${esc(key)}"`} dir="auto">${on && (!all || o.drop) ? ICON.check : ''}${esc(text)}</button>`;
    // a very long list shows its first values; the search box finds the others
    const MAX = 300; $('body').innerHTML = `<button type="button" class="fb-side l" data-side="-1" aria-label="Earlier values" hidden>${ICON.left}</button><div class="fb-chips" id="chips" role="${one ? 'radiogroup' : 'group'}">${q || it.param ? '' : chip('', 'All', !o.pick, true)}${list.slice(0, MAX).map((v) => chip(v.key, v.text, !!o.pick && o.pick.has(v.key))).join('')}${list.length ? '' : '<span class="fb-none">Nothing matches this search.</span>'}${list.length > MAX ? `<span class="fb-none">and ${num(list.length - MAX)} more: search to find them</span>` : ''}</div><button type="button" class="fb-side r" data-side="1" aria-label="More values" hidden>${ICON.right}</button>`;
    const c = $('chips'); c.addEventListener('scroll', sides, { passive: true }); c.addEventListener('wheel', (e) => { if (!open.drop && c.scrollWidth > c.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { c.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false }); sides();
  }
  function sides () { const c = $('chips'); if (!c || open.drop) return; const wide = c.scrollWidth > c.clientWidth + 2; $('body').querySelector('.fb-side.l').hidden = !wide || c.scrollLeft < 4; $('body').querySelector('.fb-side.r').hidden = !wide || c.scrollLeft > c.scrollWidth - c.clientWidth - 4; }
  function toggle (key) {
    const o = open; const it = cfg.items[o.i];
    if (it.param) { o.pick = new Set([key]); send(); return; } // one value: the click is the choice
    // from All, the first click means "only this one"; without any value left it is All again
    if (key === null) o.pick = null; else if (it.single || !o.pick) o.pick = new Set([key]); else { if (o.pick.has(key)) o.pick.delete(key); else o.pick.add(key); if (!o.pick.size || o.pick.size === o.d.list.length) o.pick = null; }
    $('chips').querySelectorAll('.fb-chip').forEach((b) => { const on = b.dataset.all ? !o.pick : !!o.pick && o.pick.has(b.dataset.key); if (on === b.classList.contains('on')) return; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); if (!b.dataset.all || o.drop) { if (on) b.insertAdjacentHTML('afterbegin', ICON.check); else b.querySelector('svg').remove(); } });
    sides(); say(); soon();
  }

  // ---- dates and numbers
  function periods (d) {
    const end = new Date(d.max * DAY); const y = end.getUTCFullYear(); const m = end.getUTCMonth(); const at = (yy, mm, dd) => Date.UTC(yy, mm, dd) / DAY;
    // counted back from the last day in the data, not from today: a filter should not open on an empty dashboard
    const l = [['All dates', d.min, d.max], ['Last 7 days', d.max - 6, d.max], ['Last 30 days', d.max - 29, d.max], [`${MONTHS[m]} ${y}`, at(y, m, 1), d.max], [`${MONTHS[(m + 11) % 12]} ${m ? y : y - 1}`, at(y, m - 1, 1), at(y, m, 0)], [String(y), at(y, 0, 1), d.max]];
    return l.filter(([, a, b], i) => !i || (b >= d.min && a > d.min)).map(([t, a, b]) => ({ t, a: Math.max(a, d.min), b: Math.min(b, d.max) }));
  }
  function stepOf (d) { if (Number.isInteger(d.min) && Number.isInteger(d.max)) return 1; const p = 10 ** Math.floor(Math.log10((d.max - d.min) / 100 || 1)); return p; }
  const iso = (n) => new Date(n * DAY).toISOString().slice(0, 10);
  function drawRange (it) {
    const o = open; const d = o.d; const dates = it.kind === 'dates';
    if (d.min === null || d.max === null) { $('body').innerHTML = '<p class="fb-msg">There are no values to choose from now.</p>'; return; }
    const chips = dates ? `<div class="fb-quick">${periods(d).map((p) => `<button type="button" class="fb-chip" data-a="${p.a}" data-b="${p.b}">${p.t}</button>`).join('')}</div>` : `<div class="fb-quick"><button type="button" class="fb-chip" data-a="${d.min}" data-b="${d.max}">All</button></div>`;
    const field = (k) => (dates ? `<input type="date" data-edge="${k}" min="${iso(d.min)}" max="${iso(d.max)}" aria-label="${k === 'min' ? 'From' : 'To'}">` : `<input type="number" data-edge="${k}" step="any" aria-label="${k === 'min' ? 'From' : 'To'}">`);
    $('body').innerHTML = `<div class="fb-top">${chips}<div class="fb-edges">${field('min')}<span>to</span>${field('max')}</div></div><div class="fb-slide" id="slide"><div class="fb-track"><i id="fill"></i></div>${['min', 'max'].map((k) => `<b class="fb-knob" id="k-${k}" data-knob="${k}" role="slider" tabindex="0" aria-label="${k === 'min' ? 'From' : 'To'}"></b>`).join('')}<div class="fb-ticks" id="ticks"></div></div>`;
    $('ticks').innerHTML = ticks(d, dates); place();
    const s = $('slide'); s.addEventListener('pointerdown', dragStart); s.addEventListener('keydown', onKnobKey);
  }
  function ticks (d, dates) {
    const w = Math.max(200, $('slide').clientWidth); const out = []; const at = (v) => (d.max === d.min ? 0 : (v - d.min) / (d.max - d.min) * 100);
    if (dates) {
      const span = d.max - d.min; const all = []; const s = new Date(d.min * DAY);
      if (span > 62) for (let y = s.getUTCFullYear(), m = s.getUTCMonth() + 1; ; m++) { const t = Date.UTC(y, m, 1) / DAY; if (t > d.max) break; const x = new Date(t * DAY); all.push([t, x.getUTCMonth() ? MONTHS[x.getUTCMonth()] : String(x.getUTCFullYear())]); } else { const step = Math.max(1, Math.ceil(span / Math.floor(w / 62))); for (let t = d.min; t <= d.max; t += step) all.push([t, day(t, true)]); }
      const keep = Math.ceil(all.length / Math.floor(w / 46)) || 1; all.forEach((x, i) => { if (i % keep === 0) out.push(x); });
    } else { const n = Math.min(8, Math.floor(w / 80)); const raw = (d.max - d.min) / n || 1; const p = 10 ** Math.floor(Math.log10(raw)); const step = Math.max(stepOf(d), [1, 2, 5, 10].map((k) => k * p).find((k) => k >= raw)); for (let v = Math.ceil(d.min / step) * step; v <= d.max; v += step) out.push([v, num(+v.toFixed(6))]); }
    return out.map(([v, t]) => { const x = at(v); return `<span style="left:${x}%"${x > 97 ? ' class="e"' : x < 2 ? ' class="s"' : ''}>${t}</span>`; }).join('');
  }
  function place () {
    const o = open; const d = o.d; const at = (v) => (d.max === d.min ? 0 : (v - d.min) / (d.max - d.min) * 100); const dates = cfg.items[o.i].kind === 'dates';
    $('fill').style.left = at(o.min) + '%'; $('fill').style.right = 100 - at(o.max) + '%';
    ['min', 'max'].forEach((k) => { const el = $('k-' + k); el.style.left = at(o[k]) + '%'; el.setAttribute('aria-valuetext', dates ? day(o[k]) : num(o[k])); el.setAttribute('aria-valuenow', o[k]); const f = $('body').querySelector(`[data-edge="${k}"]`); if (document.activeElement !== f) f.value = dates ? iso(o[k]) : o[k]; });
    $('body').querySelectorAll('[data-a]').forEach((b) => b.classList.toggle('on', +b.dataset.a === o.min && +b.dataset.b === o.max));
    say();
  }
  function setEdge (k, v) {
    const o = open; const d = o.d; const st = cfg.items[o.i].kind === 'dates' ? 1 : stepOf(d); let x = v <= d.min ? d.min : v >= d.max ? d.max : +(Math.round((v - d.min) / st) * st + d.min).toFixed(6);
    x = k === 'min' ? Math.min(x, o.max) : Math.max(x, o.min); if (o[k] === x) return; o[k] = x; place();
  }
  function dragStart (e) {
    if (e.button) return; const s = $('slide'); const o = open; const r = s.querySelector('.fb-track').getBoundingClientRect(); const val = (x) => o.d.min + (Math.max(0, Math.min(1, (x - r.left) / r.width))) * (o.d.max - o.d.min);
    const v = val(e.clientX); let k = e.target.dataset.knob;
    if (!k) k = Math.abs(v - o.min) < Math.abs(v - o.max) || (o.min === o.max && v < o.min) ? 'min' : 'max'; else if (o.min === o.max) k = o.min === o.d.max ? 'min' : k; // both knobs on one spot
    e.preventDefault(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); setEdge(k, v); s.setPointerCapture(e.pointerId); $('k-' + k).classList.add('drag');
    const move = (ev) => setEdge(k, val(ev.clientX)); const up = () => { s.removeEventListener('pointermove', move); const n = $('k-' + k); if (n) n.classList.remove('drag'); soon(); };
    s.addEventListener('pointermove', move); s.addEventListener('pointerup', up, { once: true }); s.addEventListener('pointercancel', up, { once: true });
  }
  function onKnobKey (e) {
    const k = e.target.dataset.knob; const by = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -7, PageUp: 7 }[e.key]; if (!k || !by) return;
    e.preventDefault(); setEdge(k, open[k] + by * (cfg.items[open.i].kind === 'dates' ? 1 : stepOf(open.d))); soon();
  }

  function onPanel (e) {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.row) openFilter(+b.dataset.row, true); else if (b.dataset.act === 'back' || b.dataset.act === 'done') { settleNow(); back(b.dataset.act === 'done'); } else if (b.dataset.act === 'apply') send(); else if (b.dataset.side) { const c = $('chips'); c.scrollBy({ left: +b.dataset.side * c.clientWidth * 0.8, behavior: 'smooth' }); } else if (b.dataset.all) toggle(null); else if ('key' in b.dataset) toggle(b.dataset.key); else if (b.dataset.a) { open.min = +b.dataset.a; open.max = +b.dataset.b; document.activeElement.blur(); place(); soon(); }
  }
  function onPanelInput (e) {
    if (e.target.type === 'search') { open.q = e.target.value; drawChips(); }
  }
  $('panel').addEventListener('change', (e) => {
    const k = e.target.dataset.edge; if (!k || !open) return; const v = e.target.type === 'date' ? Date.parse(e.target.value + 'T00:00:00Z') / DAY : e.target.value === '' ? NaN : +e.target.value;
    // From after To: the other edge moves along instead of refusing the date
    if (Number.isFinite(v)) { if (k === 'min' && v > open.max) open.max = Math.min(open.d.max, v); if (k === 'max' && v < open.min) open.min = Math.max(open.d.min, v); setEdge(k, v); }
    e.target.value = e.target.type === 'date' ? iso(open[k]) : open[k]; place(); soon();
  });

  // ================================================================ sending a change
  let nowTimer = 0; let pending = false;
  function soon () { if (!cfg.applyNow || !touched()) return; pending = true; clearTimeout(nowTimer); nowTimer = setTimeout(flush, 500); }
  function settleNow () { if (cfg.applyNow && open) flush(); }
  function flush () { clearTimeout(nowTimer); if (!pending || !open) return; pending = false; const o = open; const v = wanted(); o.first = o.pick !== undefined ? (o.pick ? [...o.pick] : null) : [o.min, o.max]; change(o.i, v); }
  function wanted () {
    const o = open; if (o.pick !== undefined) return o.pick ? { keys: [...o.pick], texts: [...o.pick].map((k) => o.d.list.find((v) => v.key === k).text) } : null;
    return o.min === o.d.min && o.max === o.d.max ? null : { min: o.min, max: o.max };
  }
  function send () { if (!open || open.menu || open.wait || open.error) return; if (!touched()) { back(true); return; } const i = open.i; const v = wanted(); const m = open.more; if (open.drop) close(); else { open = null; draw(); } focus(m ? '[data-act=more]' : `[data-i="${i}"]`); change(i, v); }
  function guess (it, v) { if (it.param) { const k = v ? v.keys[0] : it.kind === 'text' ? '' : it.home; const d = known(it); const t = d && d.list.find((x) => x.key === k); return { kind: it.kind, all: it.kind === 'text' ? !k : k === it.home, keys: [k], texts: [t ? t.text : k] }; } if (it.kind === 'list') return v ? { kind: 'list', all: false, exclude: false, keys: v.keys, texts: v.texts } : { kind: 'list', all: true, exclude: false, keys: [], texts: [] }; const d = known(it) || {}; const r = v || d; return it.kind === 'dates' ? { minDay: r.min ?? null, maxDay: r.max ?? null } : { minNum: r.min ?? null, maxNum: r.max ?? null }; }
  async function change (i, v) {
    const it = cfg.items[i]; const id = idOf(it); mine++; busy(); reads++;
    states[i] = guess(it, v); paint(); // the bar answers at once; Tableau follows
    let now = null; if (!open && zoneBusy()) await Promise.race([settled, new Promise((r) => setTimeout(r, 900))]); // the list closes first, then the sheets refresh
    try { now = await FilterKit.apply(dash, it, v); } catch (e) { console.error(e); fail(`${labelOf(it)} was not changed: ${e.message || e}`); }
    // events of our own change arrive a little later than its answer
    setTimeout(async () => { mine--; busy(); if (mine) return; if (now && cfg.items[i] && idOf(cfg.items[i]) === id) states[i] = now; else await readAll(); paint(); }, 250);
  }
  async function clearAll () { page = 0; drafts.clear(); const on = states.map((s, i) => (active(s, i) ? i : -1)).filter((i) => i >= 0); await Promise.all(on.map((i) => change(i, null))); }
  function busy () { $('busy').hidden = !mine && !(open && open.drop && !zone.big); }
  let failTimer = 0;
  function fail (t) { let el = $('fail'); if (!el) { el = document.createElement('div'); el.id = 'fail'; el.className = 'fb-fail'; el.setAttribute('role', 'alert'); $('app').appendChild(el); } el.textContent = t; el.hidden = false; clearTimeout(failTimer); failTimer = setTimeout(() => { el.hidden = true; }, 6000); }

  // ================================================================ the zone: taller while a list is open, then back
  const zone = { big: false, css: 0, base: null, more: 0, failed: false }; let want = false; let settled = null;
  const zoneBusy = () => zone.big || want || !!settled;
  const zoneKey = () => 'filterbar.zone.' + dash.name + '.' + tableau.extensions.dashboardObjectId;
  function self () {
    try { const id = tableau.extensions.dashboardObjectId; if (id !== undefined && dash.getDashboardObjectById) { const o = dash.getDashboardObjectById(id); if (o) return o; } const l = dash.objects.filter((o) => o.type === 'extension'); return l.length === 1 ? l[0] : null; } catch (e) { return null; }
  }
  const floating = () => { const o = self(); return !!o && o.isFloating; };
  // how much taller: room for about ten values, never past the bottom of the dashboard
  function room () { const o = self(); const px = parseFloat(getComputedStyle($('app')).getPropertyValue('--f')) || 14; return Math.round(Math.min(px * 30, dash.size && dash.size.height ? dash.size.height - (o.position.y + (zone.base ? zone.base.h : o.size.height)) : px * 30)); }
  function canDrop () { if (cfg.openAs !== 'drop' || zone.failed || !dash.moveAndResizeDashboardObjectsAsync || $('app').classList.contains('is-col')) return false; return floating() && room() >= 180; }
  const near = (a, b) => Math.abs(a - b) <= 2;
  async function resize (height) { const o = self(); await dash.moveAndResizeDashboardObjectsAsync([{ dashboardObjectID: o.id, x: o.position.x, y: o.position.y, width: o.size.width, height }]); }
  function remember (rec) {
    try { if (rec) sessionStorage.setItem(zoneKey(), JSON.stringify({ ...rec, t: Date.now() })); else sessionStorage.removeItem(zoneKey()); } catch (e) { /* storage blocked */ }
    // saved or published with a list open: the next start finds the tall size in here and puts it right
    if (rec && ExtMenu.authoring()) { const s = JSON.stringify(rec); if (tableau.extensions.settings.get('zone') !== s) { tableau.extensions.settings.set('zone', s); tableau.extensions.settings.saveAsync().catch(() => {}); } }
  }
  function settle () {
    if (!settled) settled = (async () => {
      while (zone.big !== want && !(want && zone.failed)) {
        if (want) {
          const o = self(); zone.base = { w: o.size.width, h: o.size.height }; zone.more = room(); remember({ ...zone.base, o: zone.base.h + zone.more });
          try { await resize(zone.base.h + zone.more); if (!await grown(zone.css + zone.more * 0.8)) throw new Error('The zone kept its size'); zone.big = true; } catch (e) { console.warn('Filters open inside the bar:', e.message || e); zone.failed = true; await resize(zone.base.h).catch(() => {}); remember(null); }
        } else {
          // resized by the author while the list was open: take off only what was added
          const h = self().size.height; const to = near(h, zone.base.h + zone.more) || near(h, zone.base.h) ? zone.base.h : Math.max(40, h - zone.more);
          for (let i = 0; i < 3; i++) { try { await resize(to); break; } catch (e) { await new Promise((r) => setTimeout(r, 400)); } }
          await grown(0, zone.css + zone.more * 0.5); zone.big = false; zone.base = null; remember(null);
        }
      }
    })().catch((e) => { console.error(e); zone.failed = true; zone.big = false; }).then(() => { settled = null; if (!want && !zone.big) draw(); });
    return settled;
  }
  // Tableau has answered; the frame itself follows a moment later
  async function grown (min, max = 1e9) { for (let t = 0; t < 40; t++) { const h = $('app').clientHeight; if (h >= min && h <= max) return true; await new Promise((r) => setTimeout(r, 40)); } return false; }
  async function grow () { if (!zoneBusy()) zone.css = $('app').clientHeight; want = true; draw(); busy(); await settle(); if (want && !zone.big && !zone.failed) await settle(); if (zone.failed) want = false; busy(); return zone.big && want; }
  function fold () { want = false; return zone.big || settled ? settle() : Promise.resolve(); }
  async function tidyZone () {
    let rec = null; let own = null; try { own = JSON.parse(sessionStorage.getItem(zoneKey()) || 'null'); } catch (e) { /* storage blocked */ } try { rec = own || JSON.parse(tableau.extensions.settings.get('zone') || 'null'); } catch (e) { rec = null; }
    const o = self(); const off = 'filterbar.nodrop';
    try { if (own && Date.now() - own.t < 4000) sessionStorage.setItem(off, '1'); if (sessionStorage.getItem(off)) zone.failed = true; } catch (e) { /* storage blocked */ } // the resize itself started the extension again: don't try that twice
    if (rec && o && o.isFloating && near(o.size.width, rec.w) && near(o.size.height, rec.o) && !near(rec.o, rec.h)) { try { await resize(rec.h); await grown(0, $('app').clientHeight - (rec.o - rec.h) * 0.5); } catch (e) { console.warn(e); } }
    remember(null);
  }

  // ================================================================ Format Extension
  async function openFormatDialog () {
    if (open) { if (open.drop) await close(); else { open = null; draw(); } }
    busyScan(true);
    try { scanned = await FilterKit.scan(dash); } catch (e) { scanned = { groups: [], skipped: [] }; note = e.message || String(e); }
    busyScan(false);
    const url = new URL('format.html' + window.location.search, window.location.href).href; const ctx = { ...scanned, sheets: dash.worksheets.map((w) => w.name), floating: floating() };
    try { await tableau.extensions.ui.displayDialogAsync(url, JSON.stringify({ ctx, defaults: DEFAULTS }), { width: 620, height: 740 }); } catch (e) { if (!(tableau.ErrorCodes && e.errorCode === tableau.ErrorCodes.DialogClosedByUser)) console.error(e); }
    settingsChanged();
  }
  function busyScan (on) { $('busy').hidden = !on && !mine; const m = $('bar').querySelector('[data-act=format]'); if (m) { m.disabled = on; m.textContent = on ? 'Reading the filters…' : 'Choose filters'; } }

  if (window.MockTableau) window.__filterBar = { zone, get states () { return states; }, get open () { return open; } };
  init();
})();
