/* Insight Cards – Tableau Viz Extension
 * Every text calculation on Insights becomes a card: an icon, a color, the sentence with its key numbers
 * highlighted, and a ring, bar or big number drawn from the sentence itself or from a measure on Numbers.
 *   Cards     = a grid that picks its own columns
 *   List      = one line per insight
 *   Spotlight = one large insight beside the others; a click on another one swaps them
 * A rule turns a card into an alert when one of its numbers passes a limit.
 * The text size is chosen so that every sentence fits; what still doesn't fit is shortened, with the full text on hover.
 *
 * One small table of text and a few SVG shapes: no charts, no timers. Loading follows the other extensions in this
 * repo, based on the work of Munshi Muntasir Islam (https://github.com/munshi4533/tableau-extensions).
 */
/* global tableau, ExtFonts, ExtMenu, InfoText, InsightIcons, InsightText, MemberColors */
'use strict';

(function () {
  const DEFAULTS = {
    title: 'Key Insights', showTitle: true, titleIcon: 'lightbulb', showTitleIcon: true, subtitle: '', info: '', infoColor: '#6b6a66', infoFill: false,
    layout: 'cards', // cards | list | spot
    columns: 0, // 0 = automatic
    look: 'soft', // soft | clean | vivid | night
    iconStyle: 'badge', // badge | tint | plain
    showIcons: true, showVisuals: true, watermark: true, animate: true,
    corners: 'round', // square | soft | round
    accent: '#e8503a',
    items: {}, // by insight name: { title, icon, color, note, viz, from, of, hide, rule: { src, op, v, color, text } }
    order: [], // insight names, my order first
    custom: [], // sentences written in the dialog: [{ id: 'w1', text }]
    highlight: true, // key numbers stand out in the sentence
    fontFamily: 'lato', titleSize: 16, textSize: 0, // 0 = as large as fits
    maxText: 17, background: 'transparent', bgColor: '#ffffff'
  };
  const PALETTE = ['#e8503a', '#2a78d6', '#16a085', '#6250d6', '#f0a43a', '#d6457f', '#1f7a8c', '#7c8db5'];
  const MAX_CARDS = 12; const MIN_TEXT = 10;

  let cfg = { ...DEFAULTS };
  let worksheet = null; let model = null; let lastData = null; let lastEnc = null;
  let view = {}; // this session: the insight in the spotlight
  const $ = (id) => document.getElementById(id);

  // ================================================================ init + data (same loading as the other extensions)
  async function init () {
    try { await tableau.extensions.initializeAsync({ configure: openFormatDialog }); } catch (e) { showEmpty('<b>Could not start the extension.</b><br>' + esc(e.message || e)); return; }
    worksheet = tableau.extensions.worksheetContent.worksheet;
    loadSettings(); ExtFonts.use(cfg.fontFamily);
    try { view = JSON.parse(sessionStorage.getItem(viewKey()) || '{}') || {}; } catch (e) { view = {}; }
    document.body.classList.add('is-first-load');
    worksheet.addEventListener(tableau.TableauEventType.SummaryDataChanged, refresh);
    try { worksheet.addEventListener(tableau.TableauEventType.FilterChanged, refresh); } catch (e) { /* n/a */ }
    try { tableau.extensions.settings.addEventListener(tableau.TableauEventType.SettingsChanged, settingsChanged); } catch (e) { /* n/a */ }
    const ro = new ResizeObserver(debounce(() => { if (model && (document.body.clientWidth !== drawn.w || document.body.clientHeight !== drawn.h)) render(); }, 60));
    ro.observe(document.body);
    const box = $('cards');
    box.addEventListener('click', (e) => { const c = e.target.closest('.ic-card'); if (c && c.dataset.swap) spotlight(c.dataset.k); });
    box.addEventListener('keydown', (e) => { const c = e.target.closest('.ic-card'); if (c && c.dataset.swap && (e.key === 'Enter' || e.key === ' ') && e.target === c) { e.preventDefault(); spotlight(c.dataset.k); $('cards').querySelector('.is-spot').focus(); } });
    box.addEventListener('mousemove', onHover); box.addEventListener('mouseleave', hideTooltip);
    // Tableau Server draws a blue focus border while the extension has the keyboard focus: hand it back after a click
    document.addEventListener('pointerup', (ev) => setTimeout(() => {
      if (ev.button !== 0 || document.querySelector('.ext-menu')) return;
      try { window.parent.focus(); } catch (e) { /* not allowed here */ }
    }, 0));
    ExtMenu.attach(() => { hideTooltip(); return [ExtMenu.authoring() && { label: 'Format Extension…', icon: 'format', action: openFormatDialog }, model && model.list && model.list.length && { label: 'Copy insights as text', icon: 'copy', action: copyText }]; });
    load();
  }
  function settingsChanged () { loadSettings(); if (lastData) model = buildSafe(lastData, lastEnc); render(); }
  const viewKey = () => 'insightcards.view.' + (worksheet && worksheet.name) + '.' + location.pathname;
  function spotlight (key) { view.spot = key; try { sessionStorage.setItem(viewKey(), JSON.stringify(view)); } catch (er) { /* storage blocked */ } hideTooltip(); render(); }

  let loading = false; let loadAgain = false; let eventTimer = 0; let lastSig = ''; let emptyTries = 0; let updTimer = 0;
  const EMPTY_WAITS = [400, 800, 1500, 3000, 4500];
  function refresh () { clearTimeout(eventTimer); eventTimer = setTimeout(load, 40); }
  function setUpdating (on) {
    clearTimeout(updTimer);
    if (on && !$('updating')) { const b = document.createElement('div'); b.id = 'updating'; b.className = 'ext-updating'; b.innerHTML = '<i></i>Updating…'; document.body.appendChild(b); }
    document.body.classList.toggle('is-updating', !!on);
  }
  async function load () {
    if (loading) { loadAgain = true; return; }
    loading = true; loadAgain = false; let changed = false; let waiting = false;
    if (lastData) updTimer = setTimeout(() => setUpdating(true), 450);
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const [data, enc] = await Promise.all([getRows(), getEncodings()]);
        // Tableau can answer with no rows in the middle of a filter change: keep what is shown and ask again
        if (!data.rows.length && lastData && lastData.rows.length && (enc.insights || enc.numbers) && emptyTries < EMPTY_WAITS.length) { setUpdating(true); setTimeout(refresh, EMPTY_WAITS[emptyTries++]); waiting = true; break; }
        emptyTries = 0;
        const sig = signature(data, enc);
        if (sig !== lastSig || !model || model.error) { lastSig = sig; lastData = data; lastEnc = enc; model = buildSafe(data, enc); changed = true; }
        break;
      } catch (e) {
        console.error(e);
        if (loadAgain) break;
        if (attempt === 0) { await new Promise((r) => setTimeout(r, 300)); continue; }
        if (!lastData) { model = { error: e.message || String(e) }; changed = true; }
      }
    }
    loading = false; document.body.classList.remove('is-first-load');
    if (!waiting) setUpdating(false);
    try { if (changed) render(); } catch (e) { console.error(e); }
    if (loadAgain) load();
  }
  const signature = ({ rows, columns }, enc) => JSON.stringify([Object.keys(enc).map((k) => [k, enc[k].map((f) => f.name)]), columns.map((c) => c.fieldName), rows.map((r) => columns.map((c) => { const d = r[c.fieldName]; return d ? [String(d.value), d.formattedValue] : 0; }))]);
  async function getRows () {
    const reader = await worksheet.getSummaryDataReaderAsync(undefined, { ignoreSelection: true, applyWorksheetFormatting: true });
    const rows = []; let columns = [];
    try {
      // insights are a handful of rows; a field with thousands of values does not belong here
      for (let p = 0; p < reader.pageCount && rows.length < 2000; p++) {
        const page = await reader.getPageAsync(p); columns = page.columns;
        page.data.forEach((d) => { const row = {}; for (const c of columns) row[c.fieldName] = d[c.index]; rows.push(row); });
      }
    } finally { await reader.releaseAsync().catch(() => {}); }
    return { rows, columns };
  }
  async function getEncodings () {
    const spec = await worksheet.getVisualSpecificationAsync(); const map = {};
    if (spec.activeMarksSpecificationIndex < 0) return map;
    for (const enc of spec.marksSpecifications[spec.activeMarksSpecificationIndex].encodings) (map[enc.id] = map[enc.id] || []).push(enc.field);
    return map;
  }

  // ================================================================ model
  const cleanName = InsightText.cleanName;
  function buildSafe (data, enc) { try { return buildModel(data, enc); } catch (er) { console.error(er); return { error: er.message || String(er) }; } }
  function buildModel ({ rows, columns }, enc) {
    const names = columns.map((c) => c.fieldName); const written = (cfg.custom || []).filter((c) => String(c.text || '').trim());
    if (!(enc.insights || []).length && !written.length) return { empty: true, measures: readMeasures(rows, names, enc) };
    const measures = readMeasures(rows, names, enc); const all = [];
    (enc.insights || []).forEach((f) => {
      const col = resolve(f.name, names); if (!col) return;
      const seen = new Set(); rows.forEach((r) => { const t = textOf(r[col]); if (t && seen.size < MAX_CARDS) seen.add(t); });
      const name = cleanName(f.name); let i = 0;
      seen.forEach((t) => { i++; all.push({ key: seen.size > 1 ? `${name} #${i}` : name, name, raw: t }); });
    });
    written.forEach((c) => {
      let missing = null;
      const raw = String(c.text).replace(/\{([^{}]+)\}/g, (m, n) => { const x = measureOf(measures, n); if (!x) { missing = n; return '–'; } return x.text; });
      all.push({ key: c.id, name: '', written: true, raw, missing });
    });
    const used = new Set(); const uniq = all.filter((x) => !used.has(x.key) && used.add(x.key)).slice(0, MAX_CARDS);
    const place = (k) => { const i = (cfg.order || []).findIndex((o) => same(o, k)); return i < 0 ? 1e3 : i; };
    const list = uniq.map((x, i) => {
      const s = item(x.key); const r = InsightText.read(x.raw); const generic = !x.name || /^(key\s*)?(insight|text|sentence|calc(ulation)?|calculation)\s*\d*$/i.test(x.name) || / #\d+$/.test(x.key);
      const auto = { title: r.title || (generic ? '' : x.name), icon: InsightIcons.guess(`${r.title || (generic ? '' : x.name)} ${r.text}`), color: PALETTE[i % PALETTE.length] };
      const on = InsightText.ruleHolds(s.rule, r.keys, (n) => measureOf(measures, n));
      return { ...x, ...r, i, auto, set: s, alert: on, title: s.title || auto.title, icon: InsightIcons.has(s.icon) ? s.icon : auto.icon,
        color: (on && MemberColors.hex(s.rule.color || '#e5484d')) || MemberColors.hex(s.color) || auto.color, viz: visual(s, r, measures) };
    }).sort((a, b) => place(a.key) - place(b.key) || a.i - b.i);
    return { list: list.filter((x) => !x.set.hide), all: list, measures, noRows: !rows.length };
  }
  const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();
  function item (key) { const it = cfg.items || {}; const k = Object.keys(it).find((n) => same(n, key)); return (k && it[k]) || {}; }
  function textOf (dv) { const s = dv ? String(dv.formattedValue ?? dv.value ?? '').trim() : ''; return !s || /^%?null%?$/i.test(s) ? '' : s; }
  function readMeasures (rows, names, enc) {
    return (enc.numbers || []).map((f) => {
      const col = resolve(f.name, names); const name = cleanName(f.name); if (!col) return { name, value: null, text: '–', pct: false };
      const vals = rows.map((r) => r[col]).filter((d) => d && toNumber(d) !== null); const one = vals.length ? new Set(vals.map((d) => String(d.value))).size === 1 : false;
      const long = vals.length ? String(vals[0].formattedValue ?? '') : ''; const sample = NumberText.tidy(long, NumberText.places([long], 1)); const pct = /%\s*$/.test(sample);
      // several rows (a dimension is on the sheet too): a sum adds up, anything else shows its first row
      const adds = /^(SUM|CNT|COUNT)\(/i.test(f.name); const v = !vals.length ? null : one || !adds ? toNumber(vals[0]) : vals.reduce((s, d) => s + toNumber(d), 0);
      return { name, value: v, pct, text: v === null ? '–' : one || !adds ? sample || plain(v) : plain(v) };
    });
  }
  const measureOf = (measures, n) => measures.find((m) => same(m.name, String(n).trim()) || same(m.name, cleanName(n))) || null;
  // what stands beside the sentence: { kind: ring | bar | number | none, text, ratio }
  function visual (s, r, measures) {
    const want = s.viz || 'auto'; if (want === 'none') return { kind: 'none' };
    let text = ''; let ratio = null; const m = s.from ? measureOf(measures, s.from) : null;
    if (m && m.value !== null) {
      text = m.text; const of = String(s.of || '').trim(); const om = of ? measureOf(measures, of) : null; const top = om ? om.value : of ? parseFloat(of.replace(/[,%]/g, '')) : null;
      if (top > 0) { ratio = m.value / (m.pct && !om && top > 1 ? top / 100 : top); if (!m.pct) text = share(ratio); } else if (m.pct) ratio = m.value;
    } else {
      const k = r.keys.find((x) => x.pct && x.value >= 0 && x.value <= 100 && (!x.change || want !== 'auto')) || r.keys.find((x) => x.of !== undefined);
      const lead = r.keys[0];
      if (k && (want !== 'number') && (want !== 'auto' || k.pct || k === lead) && !(want === 'auto' && lead.change)) { ratio = k.pct ? k.value / 100 : k.value / k.of; text = k.pct ? k.text : share(ratio); } else if (lead) text = lead.text;
    }
    if (ratio !== null) ratio = Math.max(0, Math.min(1, ratio));
    const kind = want === 'auto' ? (ratio !== null ? 'ring' : text ? 'number' : 'none') : (want === 'ring' || want === 'bar') && ratio === null ? (text ? 'number' : 'none') : text ? want : 'none';
    return { kind, text, ratio };
  }
  const share = (x) => { const p = x * 100; return (p > 0 && p < 1 ? '<1' : p > 99 && p < 100 ? '>99' : Math.round(p)) + '%'; };
  const plain = (v) => new Intl.NumberFormat('en-US', { maximumFractionDigits: Math.abs(v) < 100 ? 2 : 0 }).format(v);

  // ================================================================ render
  let drawn = { w: 0, h: 0 }; let moved = false; // the rings fill once, when the sheet opens
  function render () { try { renderInner(); } catch (e) { console.error(e); showEmpty(esc(e.message || e)); } }
  function renderInner () {
    hideTooltip(); InfoText.hide(); applyStyle(); drawn = { w: document.body.clientWidth, h: document.body.clientHeight };
    const box = $('cards'); $('empty').hidden = true; box.innerHTML = ''; $('top').hidden = true; if (!model) return;
    if (model.error) { showEmpty('<b>Could not read the data.</b><br>' + esc(model.error)); return; }
    if (model.empty) { showEmpty(`${InsightIcons.svg('lightbulb')}<b>Drag your text calculations onto Insights</b><br>One sentence each, for example: "Online is 62% of the orders".${ExtMenu.authoring() ? '<br>Or write them in Format Extension.' : ''}`); return; }
    if (!drawn.w || !drawn.h) return; // hidden container: the ResizeObserver calls again
    drawTop();
    if (!model.list.length) { showEmpty(model.all.length ? 'Every insight is hidden in Format Extension.' : 'No insights for this selection.'); return; }
    const spotKey = cfg.layout === 'spot' ? spotNow() : null; const app = $('app');
    app.classList.toggle('is-in', cfg.animate !== false && !moved); moved = true;
    box.className = `ic-cards lay-${cfg.layout}`;
    if (spotKey) box.innerHTML = card(model.list.find((x) => x.key === spotKey), true) + (model.list.length > 1 ? `<div class="ic-side">${model.list.filter((x) => x.key !== spotKey).map((x) => card(x, false, true)).join('')}</div>` : '');
    else box.innerHTML = model.list.map((x) => card(x)).join('');
    box.querySelectorAll('.ic-card').forEach((el) => { const x = model.list.find((y) => y.key === el.dataset.k); InfoText.wire(el, x.title || 'Insight', x.set.note); });
    fit();
  }
  // the one in the spotlight: the viewer's choice, else an alert, else the first
  function spotNow () { const has = (k) => model.list.some((x) => x.key === k); return has(view.spot) ? view.spot : (model.list.find((x) => x.alert) || model.list[0]).key; }
  function drawTop () {
    const t = $('top'); const icon = cfg.showTitleIcon !== false && InsightIcons.has(cfg.titleIcon) ? `<span class="ic-topicon">${InsightIcons.svg(cfg.titleIcon)}</span>` : '';
    t.hidden = !cfg.showTitle; if (t.hidden) return; t.dir = dirOf(cfg.title);
    t.innerHTML = `${icon}<div class="ic-heading"><div class="ic-title"><span dir="auto">${esc(cfg.title || DEFAULTS.title)}</span>${InfoText.icon(cfg.title || DEFAULTS.title, cfg.info)}</div>${cfg.subtitle ? `<div class="ic-subtitle" dir="auto">${esc(cfg.subtitle)}</div>` : ''}</div>`;
    InfoText.wire(t, cfg.title || DEFAULTS.title, cfg.info);
  }
  // white or dark on a color, and a version of the color that can be read as text on the card
  const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
  const contrast = (a, b) => { const x = lum(a); const y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  function readable (c, bg, min = 4.5) { const to = lum(bg) > 0.4 ? '#000000' : '#ffffff'; let out = c; for (let t = 0; t <= 1 && contrast(out, bg) < min; t += 0.06) out = MemberColors.mix(c, to, t); return out; }
  function colorsOf (x, spot) {
    const night = cfg.look === 'night'; const c = night ? readable(x.color, '#1b2440', 3) : x.color; const full = cfg.look === 'vivid' || (spot && !night && cfg.look !== 'clean');
    if (full) { const dark = MemberColors.ink(c) !== '#ffffff' && contrast(c, '#ffffff') < 2.1; const ink = dark ? '#1a1d26' : '#ffffff'; const from = dark ? c : readableBack(c); return { full: true, vars: `--c:${c};--c2:${MemberColors.mix(c, dark ? '#ffffff' : '#000000', 0.18)};--bg1:${MemberColors.mix(from, '#ffffff', 0.04)};--bg2:${MemberColors.mix(from, dark ? '#ffffff' : '#120a2a', 0.26)};--on:${ink};--key:${ink};--on-c:${dark ? '#1a1d26' : from}` }; }
    const bg = night ? '#1b2440' : '#ffffff'; const on = contrast(c, '#ffffff') < 2.1 ? '#1a1d26' : '#ffffff';
    return { full: false, vars: `--c:${c};--c2:${MemberColors.mix(c, night ? '#ffffff' : '#1a1030', 0.22)};--c3:${MemberColors.mix(c, '#ffffff', 0.28)};--tint1:${MemberColors.mix(night ? '#1b2440' : '#ffffff', c, night ? 0.2 : 0.13)};--tint2:${MemberColors.mix(night ? '#1b2440' : '#ffffff', c, night ? 0.05 : 0.03)};--edge:${MemberColors.mix(bg, c, night ? 0.35 : 0.2)};--key:${readable(c, MemberColors.mix(bg, c, night ? 0.2 : 0.13))};--on-c:${on}` };
  }
  // white text needs a color that is dark enough behind it
  function readableBack (c) { let out = c; for (let t = 0; t <= 0.6 && contrast(out, '#ffffff') < 3.9; t += 0.05) out = MemberColors.mix(c, '#000000', t); return out; }
  function card (x, spot, swap) {
    const v = cfg.showVisuals === false ? { kind: 'none' } : x.viz; const col = colorsOf(x, spot); const rule = x.set.rule || {};
    const badge = x.alert && rule.text ? `<span class="ic-badge" dir="auto">${esc(rule.text)}</span>` : '';
    const info = InfoText.icon(x.title || 'this insight', x.set.note);
    const words = (t) => esc(t).replace(/(?<![\w;&-])[\w]{1,8}(?:-[\w]{1,8})+(?![\w-])/g, '<span class="nb">$&</span>'); // "go-to" stays on one line
    const text = x.parts.map((p) => (p.strong && cfg.highlight !== false ? `<b class="${p.key === 0 ? 'k1' : 'k'}">${esc(p.t)}</b>` : words(p.t))).join('');
    return `<article class="ic-card v-${v.kind}${spot ? ' is-spot' : ''}${col.full ? ' is-full' : ''}${x.alert ? ' is-alert' : ''}${swap ? ' can-swap' : ''}" data-k="${esc(x.key)}" ${swap ? `data-swap="1" role="button" tabindex="0"` : spot ? 'tabindex="-1"' : ''} dir="${dirOf(x.title || x.text)}" style="${col.vars}">
      ${cfg.watermark !== false ? `<span class="ic-mark">${InsightIcons.svg(x.icon)}</span>` : ''}
      ${cfg.showIcons !== false ? `<span class="ic-icon">${InsightIcons.svg(x.icon)}${x.alert ? '<i class="ic-dot"></i>' : ''}</span>` : ''}
      <div class="ic-body">${x.title || badge || info ? `<div class="ic-name">${x.title ? `<span class="nm" dir="auto">${esc(x.title)}</span>` : ''}${info}${badge}</div>` : ''}<p class="ic-text" dir="auto">${text}</p>${v.kind === 'bar' ? `<div class="ic-bar"><i style="width:${(v.ratio * 100).toFixed(1)}%"></i></div>` : ''}</div>
      ${v.kind === 'ring' ? ring(v) : v.kind === 'number' || v.kind === 'bar' ? `<div class="ic-viz ic-num" style="--n:${Math.max(3, v.text.length)}">${esc(v.text)}</div>` : ''}
    </article>`;
  }
  // Arabic and Hebrew read from the right: the whole card turns around
  const dirOf = (t) => { const m = String(t).match(/\p{L}/u); return m && /[\u0590-\u08ff\ufb1d-\ufefc]/.test(m[0]) ? 'rtl' : 'ltr'; };
  function ring (v) {
    const L = 2 * Math.PI * 19; const on = v.ratio * L; const small = v.text.length > 4; // the text is part of the drawing, so it grows with it
    return `<div class="ic-viz ic-ring"><svg viewBox="0 0 46 46" aria-hidden="true"><circle class="bg" cx="23" cy="23" r="19"/>${v.ratio > 0 ? `<circle class="fg" cx="23" cy="23" r="19" stroke-dasharray="${on.toFixed(2)} ${(L + 1).toFixed(2)}" style="--L:${on.toFixed(2)}" transform="rotate(-90 23 23)"/>` : ''}<text x="23" y="23" dy=".36em" text-anchor="middle" font-size="${small ? 9.6 : 11.8}">${esc(v.text)}</text></svg></div>`;
  }

  // ---------------------------------------------------------------- columns and text size: the largest text with which everything fits
  function fit () {
    const box = $('cards'); const W = box.clientWidth; const H = box.clientHeight; const n = model.list.length; const cards = [...box.querySelectorAll('.ic-card')];
    const max = +cfg.textSize || +cfg.maxText || 17; const lay = cfg.layout; if (W < 20 || H < 20) return;
    let tries;
    if (lay === 'cards') {
      const auto = [1, 2, 3, 4, 5, 6].filter((c) => c <= n && (c === 1 || W / c >= 190)); const fixed = +cfg.columns;
      tries = (fixed ? [Math.min(fixed, n)] : auto).map((c) => ({ c, r: Math.ceil(n / c) }));
    } else tries = [{ c: 1, r: lay === 'spot' ? n - 1 : n }];
    const setup = ({ c, r }) => { box.style.setProperty('--cols', c); box.style.setProperty('--rows', r); const cw = W / c; const ch = H / r; box.classList.toggle('is-tall', lay === 'cards' && cw / ch < 1.35); box.classList.toggle('is-stacked', lay === 'spot' && W < 560); box.classList.toggle('is-low', lay === 'spot' && (W < 560 ? H * 0.4 : H) < 185); box.classList.remove('is-tiny'); box.classList.toggle('is-tiny', cards.some((el) => room(el) < 40)); cards.forEach((el) => { const h = room(el); el.style.setProperty('--room', h + 'px'); el.classList.toggle('tiny', h < 40); }); };
    const size = (px) => box.style.setProperty('--fs', px + 'px'); const room = (el) => Math.max(10, el.clientHeight - 6);
    const fits = () => cards.every((el) => { const b = el.querySelector('.ic-body'); const s = getInner(el); return b.offsetHeight <= s + 0.5 && b.scrollWidth <= b.clientWidth + 1; });
    const best = (t) => {
      setup(t); if (+cfg.textSize) { size(+cfg.textSize); return { px: +cfg.textSize, ok: fits() }; }
      size(max); if (fits()) return { px: max, ok: true };
      let lo = MIN_TEXT * 2; let hi = max * 2; size(MIN_TEXT); if (!fits()) return { px: MIN_TEXT, ok: false };
      while (hi - lo > 1) { const m = (lo + hi) >> 1; size(m / 2); if (fits()) lo = m; else hi = m; }
      return { px: lo / 2, ok: true };
    };
    box.classList.remove('is-cut'); cards.forEach((el) => el.style.removeProperty('--lines'));
    const all = tries.map((t) => ({ t, ...best(t) }));
    // the largest text wins; when equal: no empty places, then the shape closest to a card
    const score = (x) => (x.ok ? 1000 : 0) + x.px * 10 - (x.t.c * x.t.r - n) * 6 - Math.abs(Math.log((W / x.t.c) / (H / x.t.r) / 3.4)) * 5;
    const win = all.reduce((a, b) => (score(b) > score(a) + 1e-9 ? b : a)); setup(win.t); size(win.px);
    if (win.ok) return;
    // still too long: shorten to whole lines, the full text is in the tooltip
    box.classList.add('is-cut');
    cards.forEach((el) => {
      const b = el.querySelector('.ic-body'); const p = el.querySelector('.ic-text'); const line = parseFloat(getComputedStyle(p).lineHeight); const rest = b.offsetHeight - p.offsetHeight;
      el.style.setProperty('--lines', Math.max(1, Math.floor((getInner(el) - rest + 0.5) / line)));
    });
  }
  // the height a card leaves for its text (in tall cards the icon and the visual stand above it)
  const stacked = (el) => getComputedStyle(el).display === 'grid';
  function getInner (el) {
    const cs = getComputedStyle(el); let h = el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    if (stacked(el)) { const top = [...el.querySelectorAll('.ic-icon, .ic-viz')].reduce((m, x) => Math.max(m, x.offsetHeight), 0); h -= top + (parseFloat(cs.rowGap) || 0); }
    return h;
  }

  // ---------------------------------------------------------------- tooltip: only for a sentence that is cut
  function onHover (e) {
    const el = e.target.closest('.ic-card'); if (!el || e.target.closest('.ext-info')) { hideTooltip(); return; }
    const p = el.querySelector('.ic-text'); if (p.scrollHeight <= p.clientHeight + 2) { hideTooltip(); return; }
    const x = model.list.find((y) => y.key === el.dataset.k); const t = $('tooltip');
    if (t.dataset.k !== x.key || t.hidden) { t.innerHTML = `${x.title ? `<b dir="auto">${esc(x.title)}</b>` : ''}<span dir="auto">${esc(x.text)}</span>`; t.dataset.k = x.key; t.hidden = false; }
    const w = t.offsetWidth; const h = t.offsetHeight; let X = e.clientX + 14; let Y = e.clientY + 14;
    if (X + w > innerWidth - 4) X = e.clientX - w - 14; if (Y + h > innerHeight - 4) Y = e.clientY - h - 14;
    t.style.left = Math.max(4, Math.min(X, innerWidth - w - 4)) + 'px'; t.style.top = Math.max(4, Math.min(Y, innerHeight - h - 4)) + 'px';
  }
  function hideTooltip () { const t = $('tooltip'); if (t) t.hidden = true; }

  async function copyText () {
    const text = [cfg.showTitle ? cfg.title || DEFAULTS.title : '', ...model.list.map((x) => `• ${x.title ? x.title + ': ' : ''}${x.text}`)].filter(Boolean).join('\n');
    try { await navigator.clipboard.writeText(text); } catch (e) {
      const a = document.createElement('textarea'); a.value = text; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select();
      try { document.execCommand('copy'); } catch (e2) { /* no clipboard here */ } a.remove();
    }
  }

  // ================================================================ settings
  function applyStyle () {
    const r = document.documentElement.style; const acc = MemberColors.hex(cfg.accent) || '#e8503a'; InfoText.look(cfg.infoColor, cfg.infoFill); ExtFonts.use(cfg.fontFamily, render);
    r.setProperty('--surface', cfg.background === 'white' ? '#ffffff' : cfg.background === 'custom' ? (cfg.bgColor || '#ffffff') : 'transparent');
    r.setProperty('--title-size', (+cfg.titleSize || 16) + 'px'); r.setProperty('--accent', acc); r.setProperty('--accent2', MemberColors.mix(acc, '#1a1030', 0.22));
    r.setProperty('--on-accent', contrast(acc, '#ffffff') < 2.1 ? '#1a1d26' : '#ffffff'); r.setProperty('--radius', { square: '0px', soft: '7px' }[cfg.corners] || '14px');
    const custom = cfg.background === 'custom' && MemberColors.hex(cfg.bgColor); $('app').className = `ic-root look-${cfg.look} icons-${cfg.iconStyle}${custom && lum(custom) < 0.2 ? ' on-dark' : ''}`;
  }
  function showEmpty (html) { const e = $('empty'); e.innerHTML = `<div>${html}</div>`; e.hidden = false; }
  function loadSettings () {
    let saved = {};
    try { const raw = tableau.extensions.settings.get('config'); if (raw) saved = JSON.parse(raw) || {}; } catch (e) { /* none */ }
    cfg = { ...DEFAULTS, ...saved };
  }
  async function openFormatDialog () {
    const url = new URL('format.html' + window.location.search, window.location.href).href; const m = model || {};
    const ctx = { insights: (m.all || []).filter((x) => !x.written).map((x) => ({ key: x.key, raw: x.raw })), palette: PALETTE, measures: (m.measures || []).map((x) => ({ name: x.name, text: x.text, value: x.value, pct: x.pct })) };
    try { await tableau.extensions.ui.displayDialogAsync(url, JSON.stringify({ ctx, defaults: DEFAULTS }), { width: 600, height: 740 }); } catch (e) { if (!(tableau.ErrorCodes && e.errorCode === tableau.ErrorCodes.DialogClosedByUser)) console.error(e); }
    settingsChanged();
  }

  // ================================================================ helpers
  function toNumber (dv) { if (!dv) return null; const v = typeof dv.nativeValue === 'number' ? dv.nativeValue : typeof dv.value === 'number' || (typeof dv.value === 'string' && dv.value.trim()) ? Number(dv.value) : NaN; return Number.isFinite(v) ? v : null; } // decimals can arrive as text, with nativeValue null
  function resolve (name, names) {
    if (names.includes(name)) return name; const cn = cleanName(name).toLowerCase();
    return names.find((n) => n.toLowerCase() === String(name).toLowerCase()) || names.find((n) => cleanName(n).toLowerCase() === cn) || null;
  }
  function esc (s) { return String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch])); }
  function debounce (fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }

  { const v = document.querySelector('meta[name="ext-version"]'); console.log('[' + document.title + '] version', v ? v.content : '?'); }
  init();
})();
