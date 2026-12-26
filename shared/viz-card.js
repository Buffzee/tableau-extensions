/* The frame around one chart: title line with ⓘ and ⬇, legend, the picture, a sentence that says what stands out,
 * the box on hover, and selecting. An extension only says how its data becomes a model and how that is drawn.
 *
 *   const card = VizCard.start({
 *     defaults,                          settings of its own (VizCard.COMMON is added)
 *     needs: (enc) => …, hint: 'html',   what to say until the shelves are filled
 *     maxRows,                           read no more rows than this
 *     build: (data, enc, cfg, kit) => model            { empty: 'html' } when there is nothing to draw, total (or cases) = number for the download
 *     draw: (model, cfg, { W, H, fs, wide }) => svg    marks are <g data-k="key" class="mk">
 *     tip: (key, model, cfg) => ({ title, color, lines: [[name, value]], say: ['sentence'], rows: [row numbers] })
 *     keyAt: (event, model) => key,      when the marks are not elements (optional)
 *     facts: (model, cfg) => ({ token: 'text' }),      for the sentence: {token} or {Measure}
 *     legend: (model, cfg) => [[name, color]],
 *     context: (model) => ({}), dialog: { width, height }
 *   });
 *
 * kit: used(shelf) field names on a shelf, col(shelf) the first one, extras(rows) [[name, text]] of the fields on Detail and Tooltip,
 *      constant(name) the text of a measure that is the same in every row
 */
/* global ExtFonts, ExtMenu, InfoText, MemberColors, NumberText, RawButton, VizSheet */
(function () {
  'use strict';
  const COMMON = {
    title: '', showTitle: false, titleSize: 16, sub: '', info: '', infoColor: '#6b6a66', infoFill: false, topLine: 'auto', // auto | line = ⓘ and ⬇ on a line of their own
    showInsight: true, insight: '', insightColor: '#c63b27', showLegend: true, note: '',
    fontFamily: 'lato', textSize: 13, accent: '#e8503a', background: 'transparent', bgColor: '#ffffff', canPick: true, animate: true, members: {},
    rawBtn: false, rawParam: 'Download Request', rawSet: ''
  };
  const { esc, same, cleanName, resolve, number, text } = VizSheet; const $ = (id) => document.getElementById(id);
  const N = new Intl.NumberFormat('en-US');
  const BULB = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6M10 21h4"/><path d="M12 3a6.5 6.5 0 0 0-4 11.6c.7.6 1 1.2 1 2V17h6v-.4c0-.8.3-1.4 1-2A6.5 6.5 0 0 0 12 3Z"/></svg>';

  // ---------------------------------------------------------------- numbers as text
  const dec = (v, n = 1) => (Math.round(v * 10 ** n) / 10 ** n).toLocaleString('en-US', { maximumFractionDigits: n });
  const F = {
    full: (v) => (Math.abs(v) >= 100 || Number.isInteger(v) ? N.format(Math.round(v)) : dec(v)),
    short: (v) => { const a = Math.abs(v); const [d, s] = a >= 999.5e6 ? [1e9, 'B'] : a >= 999.5e3 ? [1e6, 'M'] : a >= 1000 ? [1e3, 'K'] : [1, '']; const x = v / d; return dec(x, Math.abs(x) >= 100 ? 0 : 1) + s; },
    percent: (v) => { const p = v * 100; const a = Math.abs(p); return (a > 0 && a < 0.1 ? '<0.1' : a > 99.9 && a < 100 ? '>99.9' : dec(p, a < 10 || (a > 99 && a < 100) ? 1 : 0)) + '%'; },
    times: (v) => dec(v, Math.abs(v) < 10 ? 1 : 0) + '×',
    minutes: (v) => (v < 1 ? '< 1 min' : v < 59.5 ? `${Math.round(v)} min` : v < 1410 ? `${dec(v / 60, v < 570 ? 1 : 0)} h` : ((d) => `${dec(d, d < 9.5 ? 1 : 0)} day${d === '1' || Math.abs(v / 1440 - 1) < 0.05 ? '' : 's'}`)(v / 1440))
  };
  const plural = (n, one, many) => `${N.format(n)} ${n === 1 ? one : many || one + 's'}`;
  const nth = (n) => { const t = n % 100; return n + (t > 10 && t < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'); };
  const place = (n, word) => (n === 1 ? word : `${nth(n)} ${word}`); // 1 → highest, 3 → 3rd highest
  // SUM and count fields can be added up over marks; an average or a median cannot
  const adds = (field) => /^(SUM|CNT|COUNT)\(/i.test(field);
  // the name of a field for a reader: requested_limit → Requested limit, MEDIAN(price) → Median price.
  // A count of an id counts the things behind it: CNTD(customer_external_id) → Customers
  const big = (t) => t.charAt(0).toUpperCase() + t.slice(1); const many = (t) => (/(x|z|ch|sh|ss)$/.test(t) ? t + 'es' : /s$/.test(t) ? t : /[^aeiou]y$/.test(t) ? t.slice(0, -1) + 'ies' : t + 's');
  function label (field) {
    const own = cleanName(field); const name = own.includes('_') ? big(own.replace(/_+/g, ' ').trim()) : own; const kind = (/^(CNTD?|COUNTD?|MEDIAN|AVG)\(/i.exec(field) || [])[1]; if (!kind) return name;
    if (/^(MEDIAN|AVG)$/i.test(kind)) { const word = /^M/i.test(kind) ? 'Median' : 'Average'; return /median|average|avg/i.test(name) ? name : `${word} ${/^.[A-Z]/.test(name) ? name : name.charAt(0).toLowerCase() + name.slice(1)}`; }
    const all = own.replace(/([a-z])([A-Z])/g, '$1 $2').split(/[\s_.-]+/).filter(Boolean); const w = all.filter((x) => !/^(ids?|uuid|guid|key|external|ext|internal|unique|distinct)$/i.test(x));
    return !w.length || w.length === all.length ? name : big(many(w.join(' ').toLowerCase()));
  }

  const ctx = document.createElement('canvas').getContext('2d');
  const wide = (t, size, weight = 700) => { ctx.font = `${weight} ${size}px ${ExtFonts.css()}`; return ctx.measureText(t).width; };
  function clip (t, max, size, weight) { let s = String(t); if (wide(s, size, weight) <= max) return s; while (s.length > 1 && wide(s + '…', size, weight) > max) s = s.slice(0, -1); return s.trim() + '…'; }
  const svg = (W, H, body, cls = '') => `<svg class="vc ${cls}" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${body}</svg>`;
  const T = (x, y, t, o = {}) => `<text x="${(+x).toFixed(1)}" y="${(+y).toFixed(1)}"${o.a ? ` text-anchor="${o.a}"` : ''}${o.c ? ` class="${o.c}"` : ''} style="${o.s ? `font-size:${o.s}px;` : ''}${o.w ? `font-weight:${o.w};` : ''}${o.f ? `fill:${o.f}` : ''}">${esc(t)}</text>`;
  const pill = (cx, cy, t, o = {}) => { const s = o.s || 12; const h = o.h || s + 11; const w = wide(t, s, 700) + (o.pad || 9) * 2; return `<rect x="${(cx - w / 2).toFixed(1)}" y="${(cy - h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="${h / 2}" fill="${o.bg || '#eef0f4'}"/>${T(cx, cy + s * 0.36, t, { a: 'middle', s, w: 700, f: o.f || '#3a3f4b' })}`; };
  const pillWide = (t, s = 12, pad = 9) => wide(t, s, 700) + pad * 2;

  // settings of a member by its name: { color, name, sub, off }
  const member = (cfg, name) => { const m = cfg.members || {}; const k = Object.keys(m).find((x) => same(x, name)); return (k && m[k]) || {}; };
  const shown = (cfg, name) => member(cfg, name).name || name || 'Unknown';
  // the order: as typed in the dialog (place), then as Tableau sends the rows
  function ordered (cfg, names) { const at = (n) => { const p = +member(cfg, n).place; return p > 0 ? p : 1e6; }; return names.map((n, i) => [n, i]).sort((a, b) => at(a[0]) - at(b[0]) || a[1] - b[1]).map((x) => x[0]); }
  function colors (cfg, names, base) { const own = {}; names.forEach((n, i) => { const c = MemberColors.hex(member(cfg, n).color) || (base && base[i % base.length]); if (c) own[n] = c; }); return MemberColors.assign(names, own); }

  function start (o) {
    const defaults = { ...COMMON, ...o.defaults }; let first = true; let picked = null; let pickedFor = null; let over = null; let kit = {};
    document.body.insertAdjacentHTML('afterbegin', '<div class="vs-root vc-root" id="app"><div class="vs-title vc-title" id="title" hidden></div><div class="vc-head" id="head" hidden></div><div class="vc-stage" id="stage"></div><div class="vc-insight" id="insight" dir="auto" hidden></div><div class="vs-note" id="note" dir="auto" hidden></div><div class="vs-empty" id="empty" hidden></div></div><div class="vs-tip vc-tip" id="tip" hidden></div>');

    function makeKit (data, enc) {
      const names = data.columns.map((c) => c.fieldName); const used = (id) => (enc[id] || []).map((f) => resolve(f.name, names)).filter(Boolean);
      const taken = new Set((o.shelves || []).flatMap(used)); const rest = names.filter((n) => !taken.has(n)); const tidy = (t) => NumberText.tidy(t, NumberText.places([t]));
      const extras = (list) => {
        const rows = list.map((i) => data.rows[i]).filter(Boolean); if (!rows.length) return [];
        return rest.map((c) => {
          if (rows.length === 1) { const t = text(rows[0][c]); return t ? [label(c), number(rows[0][c]) === null ? t : tidy(t)] : null; }
          const all = rows.map((r) => text(r[c])); if (all.every((t) => t === all[0])) return all[0] && number(rows[0][c]) === null ? [label(c), all[0]] : null;
          if (!adds(c)) return null; return [label(c), F.full(rows.reduce((s, r) => s + (number(r[c]) || 0), 0))];
        }).filter(Boolean);
      };
      const constant = (name) => { const c = resolve(name, names); if (!c || !data.rows.length) return null; const t = text(data.rows[0][c]); return data.rows.every((r) => text(r[c]) === t) ? tidy(t) || null : null; };
      return { names, used, col: (id) => used(id)[0] || null, rest, extras, constant };
    }
    function build (data, enc, cfg) { kit = makeKit(data, enc); if (!data.rows.length && o.needs(enc)) return { empty: 'Nothing to show for these filters.' }; return o.build(data, enc, cfg, kit); }
    // for the author: why the chart is empty, in the words of Tableau
    function why () {
      const { data, enc } = sheet; if (!data || !ExtMenu.authoring()) return ''; if (!data.rows.length) return 'Tableau sent no rows.';
      const list = (o.shelves || []).flatMap((id) => enc[id] || []).map((f) => f.name); const lost = list.filter((n) => !resolve(n, kit.names)); const part = lost.length ? `no column for ${lost.join(', ')}` : '';
      const blank = list.map((n) => resolve(n, kit.names)).filter((c) => c && data.rows.every((r) => number(r[c]) === null) && /^[A-Z0-9]+\(/.test(c)).map((c) => `${c} is ${text(data.rows[0][c]) || 'empty'}`).join(', ');
      return `Tableau sent ${plural(data.rows.length, 'row')}${part || blank ? ': ' + [part, blank].filter(Boolean).join('; ') : ''}.`;
    }

    function style (cfg) {
      const r = document.documentElement.style; InfoText.look(cfg.infoColor, cfg.infoFill); ExtFonts.use(cfg.fontFamily, () => sheet.model && sheet.render());
      r.setProperty('--surface', cfg.background === 'white' ? '#ffffff' : cfg.background === 'custom' ? MemberColors.hex(cfg.bgColor) || '#ffffff' : 'transparent');
      const ic = MemberColors.hex(cfg.insightColor) || COMMON.insightColor; r.setProperty('--accent', MemberColors.hex(cfg.accent) || COMMON.accent); r.setProperty('--title-size', (+cfg.titleSize || 16) + 'px'); r.setProperty('--fs', (+cfg.textSize || 13) + 'px'); r.setProperty('--insight', ic); r.setProperty('--insight-bg', MemberColors.mix(ic, '#ffffff', 0.91));
    }
    // {token}: a fact of the chart, or a measure of the sheet. A sentence with a hole in it is not shown.
    function fillIn (t, facts) { let ok = true; const s = String(t || '').replace(/\{([^{}]+)\}/g, (_, k) => { const key = Object.keys(facts).find((x) => same(x, k)); const v = key ? facts[key] : kit.constant ? kit.constant(k) : null; if (v === null || v === undefined || v === '') { ok = false; return ''; } return v; }); return ok ? s.trim() : ''; }

    function render (m, cfg) {
      style(cfg); hideTip(); InfoText.hide(); if (!m) return; if (pickedFor !== m) { pickedFor = m; picked = null; }
      const say = m.error ? `<b>Could not read the data.</b><br>${esc(m.error)}` : m.need ? o.hint : m.empty || ''; const live = !say;
      const set = cfg.rawSet || cfg.title; const raw = RawButton.icon(set, cfg.title || set); const info = InfoText.icon(cfg.title || 'this chart', cfg.info); const legend = live && cfg.showLegend && o.legend ? o.legend(m, cfg) || [] : [];
      const sub = live ? fillIn(cfg.sub, o.facts ? o.facts(m, cfg) || {} : {}) : ''; const ownLine = cfg.showTitle || (cfg.topLine === 'line' && (info || raw)); const t = $('title'); const h = $('head'); const icons = `<span class="vc-icons">${info}${raw}</span>`;
      t.hidden = !ownLine; t.innerHTML = ownLine ? `${cfg.showTitle ? `<span dir="auto">${esc(cfg.title)}</span>` : ''}${cfg.showTitle ? info : ''}<span class="grow"></span>${cfg.showTitle ? raw : icons}` : '';
      const loose = !ownLine && (info || raw); h.hidden = !(sub || legend.length || loose); h.innerHTML = h.hidden ? '' : `${sub ? `<span class="vc-sub" dir="auto">${esc(sub)}</span>` : ''}${legend.length ? `<span class="vc-legend">${legend.map(([n, c, kind]) => `<span${kind ? ` class="${kind}"` : ''}><i style="--c:${c}"></i>${esc(n)}</span>`).join('')}</span>` : ''}<span class="grow"></span>${loose ? icons : ''}`;
      const host = ownLine ? t : h; InfoText.wire(host, cfg.title, cfg.info); RawButton.wire(host, set, () => ({ number: m.cases === undefined ? m.total : m.cases }));
      const words = live && cfg.showInsight ? fillIn(cfg.insight, o.facts ? o.facts(m, cfg) || {} : {}) : ''; $('insight').hidden = !words; $('insight').innerHTML = words ? `${BULB}<span>${esc(words)}</span>` : '';
      $('note').hidden = !cfg.note; $('note').textContent = cfg.note || ''; $('empty').hidden = live; if (!live) { const reason = m.empty ? why() : ''; $('empty').innerHTML = `<div>${say}${reason ? `<small>${esc(reason)}</small>` : ''}</div>`; $('stage').innerHTML = ''; return; }
      paint();
    }
    function paint () {
      const stage = $('stage'); const W = stage.clientWidth; const H = stage.clientHeight; if (W < 60 || H < 40) { stage.innerHTML = ''; return; } const cfg = sheet.cfg;
      stage.innerHTML = svg(W, H, o.draw(sheet.model, cfg, { W, H, fs: +cfg.textSize || 13, wide }), `${first && cfg.animate !== false ? 'is-in' : ''}${cfg.canPick ? '' : ' no-pick'}`); first = false; mark();
      if (o.after) o.after(stage.firstChild, sheet.model, cfg);
    }
    function mark () { const s = $('stage').firstChild; if (!s) return; s.classList.toggle('picked', !!picked); s.querySelectorAll('[data-k]').forEach((g) => g.classList.toggle('on', !!picked && g.dataset.k === picked)); if (o.marked) o.marked(s, picked, sheet.model); }

    // ---------------------------------------------------------------- hover
    const keyOf = (e) => { const g = e.target.closest && e.target.closest('[data-k]'); return g ? g.dataset.k : o.keyAt && sheet.model && !sheet.model.empty && !sheet.model.need && !sheet.model.error ? o.keyAt(e, sheet.model) : null; };
    function tipHtml (k) {
      const x = o.tip(k, sheet.model, sheet.cfg); if (!x) return ''; const lines = [...(x.lines || []).filter(Boolean), ...(x.extra === false ? [] : kit.extras(x.rows || []))].slice(0, 14);
      return `<b class="tt" dir="auto">${x.color ? `<i style="background:${x.color}"></i>` : ''}${esc(x.title)}</b>${lines.length ? `<table>${lines.map(([a, b, kind]) => `<tr><td dir="auto">${kind ? `<i class="${kind}" style="--c:${x.color}"></i>` : ''}${esc(a)}</td><td dir="auto"><b>${esc(b)}</b></td></tr>`).join('')}</table>` : ''}${(x.say || []).filter(Boolean).map((s) => `<p dir="auto">${esc(s)}</p>`).join('')}`;
    }
    function showTip (k, cx, cy) {
      const t = $('tip'); if (k !== over || t.hidden) { over = k; const html = tipHtml(k); if (!html) { hideTip(); return; } t.innerHTML = html; t.hidden = false; if (o.over) o.over(k, $('stage').firstChild, sheet.model); }
      const X = cx + 16 + t.offsetWidth > innerWidth - 4 ? cx - t.offsetWidth - 16 : cx + 16; const Y = cy + 16 + t.offsetHeight > innerHeight - 4 ? cy - t.offsetHeight - 12 : cy + 16;
      t.style.left = Math.max(4, Math.min(X, innerWidth - t.offsetWidth - 4)) + 'px'; t.style.top = Math.max(4, Math.min(Y, innerHeight - t.offsetHeight - 4)) + 'px';
    }
    function hideTip () { if (over !== null && o.over && $('stage').firstChild) o.over(null, $('stage').firstChild, sheet.model); over = null; $('tip').hidden = true; }
    function pick (k, ev) { if (!sheet.cfg.canPick) return; const x = k === null ? null : o.tip(k, sheet.model, sheet.cfg); picked = k === null || picked === k || !x || !(x.rows || []).length ? null : k; mark(); sheet.select(picked === null ? [] : x.rows, ev); }

    const sheet = VizSheet.start({ defaults, needs: o.needs, maxRows: o.maxRows && (() => o.maxRows), build, render, dialog: o.dialog || { width: 620, height: 760 }, context: (m) => { try { return o.context && !m.need ? o.context(m, sheet.cfg) : {}; } catch (e) { return {}; } } });
    sheet.ready.then(() => RawButton.setup(sheet.worksheet, () => sheet.cfg)).then(() => sheet.model && sheet.render());
    const stage = $('stage');
    stage.addEventListener('mousemove', (e) => { const k = keyOf(e); if (k === null || k === undefined) hideTip(); else showTip(k, e.clientX, e.clientY); });
    stage.addEventListener('mouseleave', hideTip);
    stage.addEventListener('click', (e) => { const k = keyOf(e); if (k !== null && k !== undefined) pick(k, e); else if (picked) pick(null, e); });
    stage.addEventListener('focusin', (e) => { const g = e.target.closest('[data-k]'); if (g && g.matches(':focus-visible')) { const r = g.getBoundingClientRect(); showTip(g.dataset.k, r.left + r.width / 2, r.top + r.height / 2); } });
    stage.addEventListener('focusout', hideTip);
    stage.addEventListener('keydown', (e) => { const g = e.target.closest('[data-k]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(g.dataset.k); } });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && picked) pick(null); });
    ExtMenu.attach(() => { hideTip(); return [ExtMenu.authoring() && { label: 'Format Extension…', icon: 'format', action: sheet.openFormat }, picked && { label: 'Clear selection', icon: 'clear', action: () => pick(null) }]; });
    return sheet;
  }
  window.VizCard = { start, COMMON, F, dec, plural, nth, place, wide, clip, T, pill, pillWide, member, shown, ordered, colors, adds, label };
})();
