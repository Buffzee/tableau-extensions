/* Format Extension dialog for KPI Card (live preview; Cancel restores). */
/* global tableau, KpiFormula, CardStyle */
'use strict';

(function () {
  const PALETTE = ['#2a78d6', '#eb6834', '#1baf7a', '#6250d6', '#eda100', '#e87ba4', '#008300', '#e34948'];
  let DEFAULTS = {}; let CARD = {};
  let ctx = { measures: [], order: [], grain: 'day' };
  let cfg = {};
  let original = null;
  let lastFormula = null; // formula box that had focus (field chips insert here)
  const form = document.getElementById('form');
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const opts = (list, v) => list.map(([k, t]) => `<option value="${esc(k)}" ${String(k) === String(v) ? 'selected' : ''}>${esc(t)}</option>`).join('');

  const verMeta = document.querySelector('meta[name="ext-version"]');
  if (verMeta) { const h = document.querySelector('.fx-top p'); if (h) h.textContent += ` · v${verMeta.content}`; }

  async function init () {
    const payload = await tableau.extensions.initializeDialogAsync();
    try { ({ ctx = ctx, defaults: DEFAULTS = {}, card: CARD = {} } = JSON.parse(payload || '{}')); } catch (e) { /* empty */ }
    original = tableau.extensions.settings.get('config') || null;
    let saved = {};
    try { saved = original ? JSON.parse(original) : {}; } catch (e) { saved = {}; }
    cfg = JSON.parse(JSON.stringify({ ...DEFAULTS, ...CardStyle.upgrade(saved) }));
    cfg.measures = cfg.measures || {}; cfg.calcs = cfg.calcs || [];
    cfg.order = ctx.order && ctx.order.length ? ctx.order.slice() : (cfg.order || []);

    fillSimple(); drawCards(); refresh();

    form.addEventListener('input', (e) => {
      const el = e.target;
      if (el.closest('#cards')) return;
      if (el.dataset.sp) {
        const set = new Set(cfg.switchPeriods || []);
        if (el.checked) set.add(el.dataset.sp); else set.delete(el.dataset.sp);
        cfg.switchPeriods = ['day', 'mtd', 'lastmonth', 'ytd', 'total'].filter((p) => set.has(p));
        scheduleSave(); return;
      }
      if (el.name && el.name in DEFAULTS && !['measures', 'calcs', 'order', 'switchPeriods'].includes(el.name)) {
        cfg[el.name] = el.type === 'checkbox' ? el.checked : (/Size$|^spark(Months|Days)$/.test(el.name) ? +el.value : el.value);
        if (/^spark(Months|Days)$/.test(el.name)) form.querySelectorAll(`[name="${el.name}"]`).forEach((x) => { x.value = el.value; });
        refresh(); scheduleSave();
      }
    });
    $('looks').addEventListener('click', (e) => {
      const b = e.target.closest('[data-look]'); if (!b) return;
      Object.assign(cfg, CardStyle.LOOKS.find((l) => l.id === b.dataset.look).set); fillSimple(); refresh(); scheduleSave();
    });
    $('cards').addEventListener('input', onCardInput);
    $('cards').addEventListener('focusin', (e) => { if (e.target.classList.contains('formula')) lastFormula = e.target; });
    $('cards').addEventListener('click', onCardClick);
    $('addCalc').addEventListener('click', addCalc);
    $('tabs').addEventListener('click', (e) => {
      const b = e.target.closest('[data-tab]');
      if (!b) return;
      document.querySelectorAll('#tabs button').forEach((x) => x.classList.toggle('on', x === b));
      document.querySelectorAll('.fx-tab').forEach((p) => { p.hidden = p.dataset.pane !== b.dataset.tab; });
    });
    $('ok').addEventListener('click', async () => { await save(); tableau.extensions.ui.closeDialog('ok'); });
    $('cancel').addEventListener('click', async () => {
      if (original === null) tableau.extensions.settings.erase('config'); else tableau.extensions.settings.set('config', original);
      try { await tableau.extensions.settings.saveAsync(); } catch (e) { /* ignore */ }
      tableau.extensions.ui.closeDialog('cancel');
    });
    $('copyCode').addEventListener('click', copyCode);
    $('pasteCode').addEventListener('click', () => { const b = $('codeBox'); b.hidden = false; b.value = ''; $('useCode').hidden = false; codeMsg('', true); b.focus(); });
    $('useCode').addEventListener('click', useCode);
    $('reset').addEventListener('click', () => {
      cfg = JSON.parse(JSON.stringify(DEFAULTS));
      cfg.order = ctx.measures.map((m) => 'm:' + m.key);
      fillSimple(); drawCards(); refresh(); scheduleSave();
    });
  }

  // ---------------------------------------------------------------- style code: every setting as text, for another sheet
  const codeMsg = (t, ok) => { $('codeMsg').textContent = t; $('codeMsg').className = 'fx-hint' + (ok ? '' : ' warn'); };
  async function copyCode () {
    const box = $('codeBox'); box.value = 'KC1:' + btoa(unescape(encodeURIComponent(JSON.stringify(cfg)))); box.hidden = false; $('useCode').hidden = true; box.select();
    const ok = await copyText(box.value);
    codeMsg(ok ? 'Copied. On the other sheet: Look → Paste style code.' : 'This window does not allow the button to copy. The code above is selected: press Ctrl + C (⌘ C on a Mac).', true);
  }
  function useCode () {
    try {
      const m = $('codeBox').value.replace(/\s+/g, '').match(/^KC1:([A-Za-z0-9+/=]+)$/); if (!m) throw new Error();
      const st = CardStyle.upgrade(JSON.parse(decodeURIComponent(escape(atob(m[1])))));
      if (!st || typeof st !== 'object' || Array.isArray(st)) throw new Error();
      // a measure is found by its name, whatever its aggregation is called: CNTD(Customers) or Customers
      const low = (x) => String(x || '').toLowerCase().trim(); const bare = (x) => low(x).replace(/^[a-z]+\((.*)\)$/, '$1');
      const keyOf = (k) => (ctx.measures.find((q) => low(q.key) === low(k)) || ctx.measures.find((q) => low(q.name) === bare(k)) || { key: k }).key;
      const card = (c) => ({ ...c, ...(c.targetKey ? { targetKey: keyOf(c.targetKey) } : {}), ...(Array.isArray(c.parts) ? { parts: c.parts.map((q) => ({ ...q, key: q.key ? keyOf(q.key) : '' })) } : {}) });
      Object.keys(st).forEach((k) => {
        if (!(k in DEFAULTS) || typeof st[k] !== typeof DEFAULTS[k] || Array.isArray(st[k]) !== Array.isArray(DEFAULTS[k])) return; // a code may hold only some settings
        if (k === 'measures') Object.keys(st.measures).forEach((n) => { cfg.measures[keyOf(n)] = card(st.measures[n] || {}); });
        else if (k === 'calcs') cfg.calcs = st.calcs.map(card);
        else if (k === 'order') cfg.order = st.order.map((id) => (/^m:/.test(id) ? 'm:' + keyOf(id.slice(2)) : id));
        else cfg[k] = st[k];
      });
      fillSimple(); drawCards(); refresh(); scheduleSave(); codeMsg('Applied.', true);
    } catch (e) { codeMsg('This is not a KPI Card style code. It starts with KC1:', false); }
  }

  function fillSimple () {
    for (const el of form.elements) {
      if (el.dataset && el.dataset.sp) { el.checked = (cfg.switchPeriods || DEFAULTS.switchPeriods || []).includes(el.dataset.sp); continue; }
      if (!el.name || !(el.name in cfg) || el.closest('#cards')) continue;
      if (el.type === 'checkbox') el.checked = !!cfg[el.name]; else el.value = cfg[el.name];
    }
  }
  let rawShown = ''; // the ⬇ and Why? fields of the cards that are on show
  function refresh () {
    if (rawShown !== `${!!cfg.rawBtn}${!!cfg.whyBtn}`) { rawShown = `${!!cfg.rawBtn}${!!cfg.whyBtn}`; drawCards(); }
    $('bgColorField').hidden = cfg.background !== 'custom';
    $('infoColorField').hidden = cfg.infoTint === 'card';
    const now = CardStyle.current(cfg);
    $('looks').innerHTML = CardStyle.LOOKS.map((l) => `<button type="button" class="look${l.id === now ? ' on' : ''}" data-look="${l.id}" aria-pressed="${l.id === now}"><i class="${l.id}"><b></b><u></u></i>${esc(l.name)}</button>`).join('');
    $('boxOptions').hidden = cfg.cardStyle === 'plain';
    $('cardColorField').hidden = cfg.cardFill !== 'custom'; $('glassField').hidden = cfg.cardFill !== 'glass';
    $('sparkMonthsField').hidden = !['auto', 'months'].includes(cfg.sparkline);
    $('sparkDaysField').hidden = !['auto', 'days'].includes(cfg.sparkline);
    $('sparkRange').hidden = cfg.sparkline === 'none';
    const anyFull = cfg.chartType !== 'spark' && cfg.chartType !== 'none';
    $('fullChart').hidden = !anyFull && !Object.values(cfg.measures).concat(cfg.calcs).some((c) => c && c.chartType && !['spark', 'none', 'parts'].includes(c.chartType));
    $('partialField').hidden = cfg.compare === 'none';
    $('miniChart').hidden = cfg.chartType !== 'spark';
    $('chartMonthsField').hidden = cfg.chartRange !== 'months';
    $('chartDaysField').hidden = cfg.chartRange !== 'days';
  }

  // ---------------------------------------------------------------- cards
  function allCards () {
    const list = [
      ...ctx.measures.map((m) => ({ id: 'm:' + m.key, kind: 'measure', m })),
      ...cfg.calcs.map((c) => ({ id: 'c:' + c.id, kind: 'calc', c }))
    ];
    const pos = (id) => { const i = cfg.order.indexOf(id); return i < 0 ? 1e6 : i; };
    return list.map((x, i) => ({ ...x, n: i })).sort((a, b) => pos(a.id) - pos(b.id) || a.n - b.n);
  }
  function settingsOf (card) {
    if (card.kind === 'measure') return { ...CARD, rollup: card.m.defRollup, ...(cfg.measures[card.m.key] || {}) };
    return { ...CARD, ...card.c };
  }
  function store (card) { // object where this card's settings live
    if (card.kind === 'measure') return (cfg.measures[card.m.key] = cfg.measures[card.m.key] || {});
    return card.c;
  }
  function byId (id) { return allCards().find((x) => x.id === id); }

  function findMeasure (name) {
    const n = String(name).toLowerCase().trim();
    return ctx.measures.find((m) => m.key.toLowerCase() === n) || ctx.measures.find((m) => m.name.toLowerCase() === n) ||
      ctx.measures.find((m) => ((cfg.measures[m.key] || {}).label || '').toLowerCase() === n) || null;
  }
  function formulaStatus (formula) {
    const f = KpiFormula.compile(formula);
    if (f.error) return { ok: false, text: f.error };
    const miss = f.refs.filter((r) => !findMeasure(r));
    if (miss.length) return { ok: false, text: `Unknown field ${miss.map((r) => `[${r}]`).join(', ')}. Click a field below to insert it.` };
    return { ok: true, text: '✓ Uses ' + f.refs.map((r) => findMeasure(r).name).join(', ') + ' (each rolled up for the period first)' };
  }

  function drawCards () {
    const box = $('cards');
    const cards = allCards();
    if (!cards.length) { box.innerHTML = '<p class="fx-hint">Drag a Date and one or more measures onto the Marks card first.</p>'; return; }
    const measureOpts = ctx.measures.map((m) => [m.key, m.name]);
    const chips = `<div class="chips">${ctx.measures.map((m) => `<button type="button" data-insert="${esc(m.name)}">[${esc(m.name)}]</button>`).join('')}</div>`;
    box.innerHTML = cards.map((card, i) => {
      const c = settingsOf(card);
      const isCalc = card.kind === 'calc';
      const name = c.label || (isCalc ? 'Calculated KPI' : card.m.name);
      const st = isCalc ? formulaStatus(c.formula) : null;
      const color = c.color || PALETTE[0];
      return `<div class="kcard${c.hidden ? ' off' : ''}" data-id="${esc(card.id)}">
        <div class="kcard-head">
          <button type="button" class="mv" data-move="-1" title="Move up" ${i === 0 ? 'disabled' : ''}>▲</button>
          <button type="button" class="mv" data-move="1" title="Move down" ${i === cards.length - 1 ? 'disabled' : ''}>▼</button>
          <input type="color" data-f="color" value="${esc(color)}" title="Card color">
          <span class="nm" title="${esc(isCalc ? c.formula : card.m.key)}">${esc(name)}</span>
          <span class="tag${isCalc ? ' calc' : ''}">${isCalc ? 'Calculated' : 'Measure'}</span>
          <label class="fx-check"><input type="checkbox" data-f="hidden" ${c.hidden ? 'checked' : ''}> Hide</label>
          ${isCalc ? '<button type="button" class="x" data-remove title="Remove">×</button>' : ''}
        </div>
        <div class="row">
          <label class="fx-field">Name<input type="text" data-f="label" value="${esc(c.label)}" placeholder="${esc(isCalc ? 'e.g. Avg Loan Size' : card.m.name)}"></label>
          ${isCalc ? '' : `<label class="fx-field">Combine days<select data-f="rollup">${opts([['sum', 'Sum (amounts, counts)'], ['last', 'Latest value (balances)'], ['avg', 'Average of days'], ['max', 'Highest day'], ['min', 'Lowest day']], c.rollup)}</select></label>`}
        </div>
        <div class="row"><label class="fx-field wide">Line under the number <small>(optional: {Orders} takes a measure, {[Sales] / [Orders]} works one out, {[Returns] / [Orders] %} as a percent)</small><input type="text" data-f="sub" dir="auto" value="${esc(c.sub)}" placeholder="e.g. {[Sales] / [Orders]} per order"></label></div>
        <div class="row"><label class="fx-field">Second fact beside the number <small>(optional)</small><input type="text" data-f="sideName" dir="auto" value="${esc(c.sideName)}" placeholder="Its name"></label><label class="fx-field">Its number<input type="text" data-f="sideNumber" dir="auto" value="${esc(c.sideNumber)}" placeholder="{Orders}"></label><label class="fx-field">Line under it<input type="text" data-f="sideSub" dir="auto" value="${esc(c.sideSub)}"></label></div>
        <div class="row"><label class="fx-field wide">Info text <small>(optional: shows ⓘ next to the name, this text on hover)</small><textarea data-f="info" rows="2" dir="auto" placeholder="What the number means, in a sentence or two">${esc(c.info)}</textarea></label></div>
        ${cfg.rawBtn ? `<div class="row"><label class="fx-field">Download set <small>(⬇, as in the filter calculation)</small><input type="text" data-f="rawSet" dir="auto" maxlength="60" value="${esc(c.rawSet)}" placeholder="${esc(name)}"></label><label class="fx-check"><input type="checkbox" data-f="rawOff" ${c.rawOff ? 'checked' : ''}> No ⬇ on this card</label></div>` : ''}
        ${cfg.whyBtn ? `<div class="row"><label class="fx-field">Name for Why? <small>(as in the Why? extension)</small><input type="text" data-f="whyCard" dir="auto" maxlength="60" value="${esc(c.whyCard)}" placeholder="${esc(name)}"></label><label class="fx-check"><input type="checkbox" data-f="whyOff" ${c.whyOff ? 'checked' : ''}> No Why? on this card</label></div>` : ''}
        ${isCalc ? `<div class="row"><label class="fx-field wide">Formula<input type="text" class="formula" data-f="formula" value="${esc(c.formula)}" placeholder="[Loan Amount] / [Loans]"></label></div>
          <div class="fstat ${st.ok ? 'ok' : 'err'}">${esc(st.text)}</div>${chips}` : (/^(CNTD|COUNTD)\(/i.test(card.m.key) ? '<p class="fx-hint warn">Distinct counts can\'t be added across days (the same customer counts every day). Use "Latest value", or an MTD calculation in Tableau.</p>' : '')}
        <div class="row">
          <label class="fx-field">Big number<select data-f="period">${opts([['', 'As set in Big number tab'], ['day', 'Last day'], ['mtd', 'MTD'], ['lastmonth', 'Last month'], ['ytd', 'YTD']], c.period)}</select></label>
          <label class="fx-field">Good direction<select data-f="better">${opts([['up', 'Higher is better'], ['down', 'Lower is better'], ['none', 'Neutral (no colors)']], c.better)}</select></label>
        </div>
        <details${c.format !== 'auto' || c.prefix || c.suffix || c.decimals !== 'auto' || c.targetType !== 'none' || c.chartType || c.foot || c.sparkNote || c.chartPlace || c.numberTint || c.statusRule !== 'change' || c.statusBand || c.partial ? ' open' : ''}>
          <summary>Number format, target, chart &amp; icon color</summary>
          <div class="row">
            <label class="fx-field">Format<select data-f="format">${opts([['auto', isCalc ? 'Automatic' : 'As in Tableau'], ['number', '1,234,567'], ['compact', 'Short (K / M / B)'], ['k', 'Thousands (K)'], ['m', 'Millions (M)'], ['mn', 'Millions (Mn)'], ['b', 'Billions (B)'], ['percent', 'Percent (0.25 → 25%)']], c.format)}</select></label>
            <label class="fx-field">Decimals<select data-f="decimals">${opts([['auto', 'Auto'], ['0', '0'], ['1', '1'], ['2', '2'], ['3', '3']], c.decimals)}</select></label>
            <label class="fx-field">Prefix<input type="text" data-f="prefix" value="${esc(c.prefix)}" placeholder="e.g. SAR "></label>
            <label class="fx-field">Suffix<input type="text" data-f="suffix" value="${esc(c.suffix)}" placeholder="e.g.  loans"></label>
          </div>
          <div class="row">
            <label class="fx-field">Target<select data-f="targetType">${opts([['none', 'None'], ['fixed', 'Fixed monthly number'], ['measure', 'A measure on the shelf'], ['formula', 'Formula']], c.targetType)}</select></label>
            ${c.targetType === 'fixed' ? `<label class="fx-field">Monthly target<input type="text" data-f="targetValue" value="${esc(c.targetValue)}" placeholder="e.g. 1200 Mn, 1.2B, 4500"></label>` : ''}
            ${c.targetType === 'measure' ? `<label class="fx-field">Target measure<select data-f="targetKey">${opts([['', 'Pick a measure…'], ...measureOpts], c.targetKey)}</select></label>` : ''}
            ${c.targetType === 'formula' ? `<label class="fx-field wide">Target formula<input type="text" class="formula" data-f="targetFormula" value="${esc(c.targetFormula)}" placeholder="[Target Amount] * 1.1"></label>` : ''}
          </div>
          ${c.targetType === 'fixed' ? '<p class="fx-hint">MTD shows progress toward the full month with a marker for where you should be today; Last day uses the monthly target ÷ days in the month; YTD uses monthly × 12.</p>' : ''}
          ${c.targetType === 'measure' ? '<p class="fx-hint">The target measure is rolled up over the same days (e.g. MTD target to date). Hide its own card if you don\'t want to see it.</p>' : ''}
          <div class="row">
            <label class="fx-field">Chart<select data-f="chartType">${opts([['', 'As set in Chart tab'], ['spark', 'Mini trend line'], ['combo', 'Bars + running total'], ['bars', 'Bars per date'], ['line', 'Line per date'], ['running', 'Running total'], ['parts', 'Split bar (parts of the number)'], ['none', 'None']], c.chartType)}</select></label>
            <label class="fx-color">Bars <input type="color" data-f="barColor" value="${esc(c.barColor || color)}"></label>
            <label class="fx-color">Line <input type="color" data-f="lineColor" value="${esc(c.lineColor || '#eda100')}"></label>
          </div>
          <div class="row">
            ${c.chartType === 'parts' || c.chartType === 'none' ? '' : `<label class="fx-field">Place of the chart<select data-f="chartPlace">${opts([['', 'Under the numbers'], ['side', 'Next to the number (wide cards)']], c.chartPlace)}</select></label>`}
            ${['', 'spark', undefined].includes(c.chartType) ? `<label class="fx-check"><input type="checkbox" data-f="sparkNote" ${c.sparkNote ? 'checked' : ''}> Name the highest day and the dates <small>(mini trend)</small></label>` : ''}
            ${c.sparkNote && ['', 'spark', undefined].includes(c.chartType) ? `<label class="fx-field">Words before the dates<input type="text" data-f="sparkText" dir="auto" value="${esc(c.sparkText)}" placeholder="daily"></label>` : ''}
          </div>
          <div class="row">
            <label class="fx-check"><input type="checkbox" data-f="numberTint" ${c.numberTint ? 'checked' : ''}> Big number in the card color</label>
            ${c.chartType === 'parts' ? '' : `<label class="fx-check"><input type="checkbox" data-f="foot" ${c.foot ? 'checked' : ''}> Split bar at the bottom <small>(parts of the number)</small></label>`}
          </div>
          ${c.chartType === 'parts' || c.foot ? partsEditor(c, card, measureOpts) : ''}
          <div class="row">
            <label class="fx-field">If the comparison period is incomplete<select data-f="partial">${opts([['', 'As set in Big number tab'], ['hide', 'Hide the change'], ['avg', 'Compare daily averages']], c.partial)}</select></label>
          </div>
          <div class="row">
            <label class="fx-field">Icon<select data-f="icon">${opts([['auto', 'Automatic'], ['always', 'Always'], ['hide', 'Hide']], c.icon || 'auto')}</select></label>
            <label class="fx-field">Icon color by<select data-f="statusRule">${opts([['change', 'Change vs comparison'], ['value', 'Value thresholds'], ['target', '% of target']], c.statusRule)}</select></label>
            ${c.statusRule === 'value' ? `<label class="fx-field">Green ${c.better === 'down' ? 'up to' : 'from'}<input type="text" data-f="statusGood" value="${esc(c.statusGood)}" placeholder="e.g. 1,000 · 250K · 65%"></label>
            <label class="fx-field">Yellow ${c.better === 'down' ? 'up to' : 'from'} <small>(optional)</small><input type="text" data-f="statusWarn" value="${esc(c.statusWarn)}" placeholder="empty = green / red only"></label>` : ''}
            ${c.statusRule === 'target' ? `<label class="fx-field">Green ${c.better === 'down' ? 'up to' : 'from'} (% of target)<input type="text" data-f="statusGood" value="${esc(c.statusGood)}" placeholder="100"></label>
            <label class="fx-field">Yellow ${c.better === 'down' ? 'up to' : 'from'} <small>(optional)</small><input type="text" data-f="statusWarn" value="${esc(c.statusWarn)}" placeholder="empty = green / red only"></label>` : ''}
            ${c.statusRule === 'change' ? `<label class="fx-field">Flat band ± <small>(optional)</small><input type="text" data-f="statusBand" value="${esc(c.statusBand)}" placeholder="e.g. 2 (% or pp) = yellow"></label>` : ''}
          </div>
          ${c.statusRule === 'target' && c.targetType === 'none' ? '<p class="fx-hint warn">Set a target above to use % of target.</p>' : ''}
          ${c.statusRule === 'target' && c.targetType !== 'none' ? '<p class="fx-hint">For MTD and YTD the % of target is measured against where you should be today (pace).</p>' : ''}
        </details>
      </div>`;
    }).join('');
  }

  // ---------------------------------------------------------------- split bar: one row per piece
  const PART_COLORS = ['#22a35a', '#f0a43a', '#e5484d', '#7c8db5', '#6250d6', '#2a78d6'];
  function partsEditor (c, card, measureOpts) {
    const own = card.kind === 'measure' ? card.m.key : null;
    const parts = c.parts || [];
    const shown = parts.some((q) => q.key && !(cfg.measures[q.key] || {}).hidden);
    return `<div class="parts"><p class="fx-hint">Pick a measure for each part, e.g. <b>0–1 days</b>, <b>2–3 days</b>, <b>4+ days</b>. They must be on the Measures shelf. If they don't add up to the number, the rest shows as Other.</p>
      ${parts.map((q, i) => `<div class="part" data-part="${i}">
        <select data-pf="key" aria-label="Measure">${opts([['', 'Pick a measure…'], ...measureOpts.filter(([k]) => k !== own)], q.key)}</select>
        <input type="text" data-pf="label" value="${esc(q.label)}" placeholder="Label" aria-label="Label">
        <input type="color" data-pf="color" value="${esc(q.color || PART_COLORS[i % PART_COLORS.length])}" title="Color">
        <button type="button" class="x" data-partdel title="Remove">×</button></div>`).join('')}
      <div class="row"><label class="fx-field">Text above the bar<input type="text" data-f="partsTitle" dir="auto" value="${esc(c.partsTitle)}" placeholder="(none)"></label>
      <label class="fx-field">Next to each part<select data-f="partsShow">${opts([['value', 'Its number'], ['share', 'Its share (%)']], c.partsShow || 'value')}</select></label></div>
      <label class="fx-field">Bar thickness<select data-f="partsSize">${opts([['10', 'Thin (10)'], ['16', 'Medium (16)'], ['24', 'Thick (24)'], ['36', 'Extra thick (36)'], ['50', 'Huge (50)'], ['fill', 'Fill the card']], c.partsSize || '10')}</select></label>
      ${parts.length < 6 ? '<button type="button" class="fx-btn ghost" data-partadd>+ Part</button>' : ''}
      ${shown ? '<button type="button" class="fx-btn ghost" data-parthide>Hide the parts\' own cards</button>' : ''}</div>`;
  }
  function editParts (card, fn) { const s = store(card); s.parts = JSON.parse(JSON.stringify(s.parts || [])); fn(s.parts); }

  function onCardInput (e) {
    const el = e.target; const box = el.closest('[data-id]');
    if (!box || !(el.dataset.f || el.dataset.pf)) return;
    const card = byId(box.dataset.id);
    if (!card) return;
    if (el.dataset.pf) {
      const i = +el.closest('[data-part]').dataset.part;
      editParts(card, (parts) => { parts[i][el.dataset.pf] = el.value; });
      if (el.dataset.pf === 'key') drawCards();
      scheduleSave(); return;
    }
    const f = el.dataset.f;
    store(card)[f] = el.type === 'checkbox' ? el.checked : el.value;
    if (f === 'formula') {
      const st = formulaStatus(el.value); const s = box.querySelector('.fstat');
      if (s) { s.className = 'fstat ' + (st.ok ? 'ok' : 'err'); s.textContent = st.text; }
    }
    if (f === 'label') { const nm = box.querySelector('.nm'); if (nm) nm.textContent = el.value || (card.kind === 'calc' ? 'Calculated KPI' : card.m.name); }
    if (f === 'hidden') box.classList.toggle('off', el.checked);
    if (f === 'targetType' || f === 'statusRule' || f === 'better') { drawCards(); }
    if (f === 'sparkNote') drawCards();
    if (f === 'chartType' || f === 'foot') {
      if ((el.value === 'parts' || (f === 'foot' && el.checked)) && !(store(card).parts || []).length) editParts(card, (parts) => { parts.push({ key: '', label: '' }, { key: '', label: '' }); });
      drawCards(); refresh();
    }
    scheduleSave();
  }

  function onCardClick (e) {
    const box = e.target.closest('[data-id]');
    if (!box) return;
    const id = box.dataset.id;
    const ins = e.target.closest('[data-insert]');
    if (ins) {
      const input = lastFormula && box.contains(lastFormula) ? lastFormula : box.querySelector('input.formula');
      if (!input) return;
      const s = input.selectionStart ?? input.value.length; const t = `[${ins.dataset.insert}]`;
      input.value = input.value.slice(0, s) + t + input.value.slice(input.selectionEnd ?? s);
      input.focus(); input.selectionStart = input.selectionEnd = s + t.length;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    const card = byId(id);
    if (card && e.target.closest('[data-partadd]')) { editParts(card, (parts) => { parts.push({ key: '', label: '' }); }); drawCards(); scheduleSave(); return; }
    if (card && e.target.closest('[data-partdel]')) { const i = +e.target.closest('[data-part]').dataset.part; editParts(card, (parts) => { parts.splice(i, 1); }); drawCards(); scheduleSave(); return; }
    if (card && e.target.closest('[data-parthide]')) {
      (store(card).parts || []).forEach((q) => { if (q.key) (cfg.measures[q.key] = cfg.measures[q.key] || {}).hidden = true; });
      drawCards(); scheduleSave(); return;
    }
    const mv = e.target.closest('[data-move]');
    if (mv) {
      const ids = allCards().map((x) => x.id);
      const i = ids.indexOf(id); const j = i + +mv.dataset.move;
      if (j < 0 || j >= ids.length) return;
      [ids[i], ids[j]] = [ids[j], ids[i]];
      cfg.order = ids; drawCards(); scheduleSave();
      return;
    }
    if (e.target.closest('[data-remove]')) {
      cfg.calcs = cfg.calcs.filter((c) => 'c:' + c.id !== id);
      cfg.order = cfg.order.filter((x) => x !== id);
      drawCards(); scheduleSave();
    }
  }

  function addCalc () {
    const id = 'k' + Date.now().toString(36);
    const names = ctx.measures.map((m) => m.name);
    cfg.calcs.push({ id, label: '', formula: names.length > 1 ? `[${names[0]}] / [${names[1]}]` : '', format: 'auto' });
    cfg.order = allCards().map((x) => x.id);
    drawCards(); scheduleSave();
    const last = $('cards').querySelector(`[data-id="c:${id}"] input[data-f="label"]`);
    if (last) { last.scrollIntoView({ block: 'center' }); last.focus(); }
  }

  let timer = null;
  function scheduleSave () { clearTimeout(timer); timer = setTimeout(save, 350); }
  async function save () {
    clearTimeout(timer);
    try { tableau.extensions.settings.set('config', JSON.stringify(cfg)); await tableau.extensions.settings.saveAsync(); } catch (e) { console.warn('Could not save settings', e); }
  }

  init().catch((e) => { document.body.innerHTML = '<p style="padding:20px">Could not open the format dialog: ' + esc(e.message || e) + '</p>'; });
})();
