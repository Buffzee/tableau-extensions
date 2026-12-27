/* Rich Table – Tableau Viz Extension
 * Every field on Columns is a column. What a column looks like (badge, label, steps, ring, bar, number, text) is guessed
 * from its values and can be changed in Format Extension. See cells.js.
 *
 * Large data: only the rows in sight are in the page, and no more rows are read than the limit in the settings. The search
 * writes into a text parameter when the workbook has one, so Tableau itself looks through all the rows and sends back a few.
 */
/* global tableau, ExtFonts, ExtMenu, InfoText, MemberColors, RawButton, RichCells, VizSheet */
'use strict';

(function () {
  const DEFAULTS = {
    title: 'Table', showTitle: false, titleSize: 16, info: '', infoColor: '#6b6a66', infoFill: false,
    cols: {}, // by column name: { label, kind, align, hide, width, format, suffix, bold, share, top, rule: { dir, warn, bad } }
    order: [], // column names; the others follow in the order of the shelf
    members: {}, // by member name: { color, mark, name }
    sort: [], // [{ col, dir }] when the sheet opens
    canSort: true, showHead: true, lines: true, stripes: false, headColor: '#f2f3f8', rowHeight: 0, // 0 = fills the sheet when there are few rows
    fontFamily: 'lato', textSize: 14, accent: '#e8503a', background: 'transparent', bgColor: '#ffffff', animate: true,
    showSearch: false, searchHint: 'Search…', searchParam: 'List Search', showCount: false, countText: '', emptyText: '', maxRows: 500, topN: 0, note: '',
    canPick: true, copyCode: true, // copyCode = a copy button on the codes (kind id) of the row under the mouse
    rawBtn: false, rawParam: 'Download Request', rawSet: 'Table', rawText: 'Download list'
  };
  const mini = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`; const COPY = mini('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>'); const DONE = mini('<path d="M20 6 9 17l-5-5"/>');
  const HEAD = 38; const LOW = 34; const TALL = 104;
  const { esc, same, cleanName, resolve } = VizSheet; const $ = (id) => document.getElementById(id);
  let view = { sort: null, find: '', picked: new Set(), last: -1 }; // what the viewer did in this session
  let list = []; let layout = null; let first = true; let drawnFor = null;

  // ================================================================ model
  const keyOf = (obj, name) => Object.keys(obj || {}).find((k) => same(k, name));
  const setOf = (cfg, name) => (cfg.cols || {})[keyOf(cfg.cols, name)] || {};
  function build ({ rows, columns, more }, enc, cfg) {
    const names = columns.map((c) => c.fieldName); const shelf = enc.columns || []; if (!shelf.length) return { empty: true }; if (!rows.length) return { cols: [], all: [], rows: [], more: 0 }; // Tableau sends no columns either
    const cols = []; const used = new Set();
    shelf.forEach((f) => {
      const field = resolve(f.name, names); if (!field || used.has(field)) return; used.add(field);
      const name = cleanName(f.name); const twin = cols.some((c) => same(c.name, name)); const key = twin ? f.name : name; const set = setOf(cfg, key);
      const cells = rows.map((r) => RichCells.cell(r[field])); const n = NumberText.places(cells.filter((c) => c.v !== null).map((c) => c.t)); if (n !== null) cells.forEach((c) => { if (c.v !== null) c.t = NumberText.tidy(c.t, n); }); const auto = RichCells.guess(name, cells, !cols.length, rows.length); const kind = RichCells.KINDS.some(([k]) => k === set.kind) ? set.kind : auto;
      const pct = cells.some((c) => /%\s*$/.test(c.t)) || set.format === 'pct'; const isNum = kind === 'number' || kind === 'bar';
      cols.push({ name: key, field, auto, kind, set, cells, pct, isNum, label: set.label || key, align: set.align || (kind === 'number' ? 'right' : kind === 'pill' ? 'center' : 'left'), bold: set.bold === undefined ? kind === 'number' && rows.length <= 15 : set.bold, i: cols.length });
    });
    if (!cols.length) return { empty: true };
    const place = (c) => { const i = (cfg.order || []).findIndex((o) => same(o, c.name)); return i < 0 ? 1e3 : i; };
    cols.sort((a, b) => place(a) - place(b) || a.i - b.i);
    cols.forEach((c) => {
      if (RichCells.COLORED.has(c.kind)) {
        const all = [...new Set(c.cells.map((x) => x.t).filter(Boolean))]; const own = (n) => (cfg.members || {})[keyOf(cfg.members, n)] || {};
        const chosen = {}; all.forEach((n) => { const h = MemberColors.hex(own(n).color); if (h) chosen[n] = h; }); const auto = MemberColors.assign(all, chosen);
        c.members = new Map(all.map((n) => { const o = own(n); return [n, { key: n, name: o.name || n, color: MemberColors.hex(o.color) || (c.kind === 'status' ? RichCells.statusColor(n) : auto.get(n)), mark: RichCells.mark(n, o.mark) }]; }));
      }
      if (c.kind === 'bar') { const own = parseFloat(String(c.set.top || '').replace(/[,%]/g, '')); c.top = own > 0 ? (c.pct ? own / 100 : own) : c.pct ? 1 : Math.max(0, ...c.cells.map((x) => x.v || 0)); }
    });
    const lead = cols.find((c) => c.kind === 'badge') || cols.find((c) => c.kind === 'pill'); const accent = MemberColors.hex(cfg.accent) || '#e8503a';
    const data = rows.map((r, i) => ({ i, color: (lead && lead.members.get(lead.cells[i].t) || { color: accent }).color })).filter((r) => cols.some((c) => c.cells[r.i].t !== ''));
    // a column of its own for the share of the total
    const seen = [];
    cols.forEach((c) => {
      if (c.set.hide) return; seen.push(c);
      if (!c.isNum || !c.set.share) return; const total = c.cells.reduce((s, x) => s + Math.max(0, x.v || 0), 0);
      seen.push({ name: c.name + ' share', kind: 'share', label: c.set.shareLabel || 'Share', align: 'left', set: {}, of: c, cells: c.cells.map((x) => ({ t: x.t, v: total > 0 && x.v !== null ? Math.max(0, x.v) / total : null })) });
    });
    return { cols: seen, all: cols, rows: data, more };
  }

  // ================================================================ order and search
  const natural = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' }).compare;
  function compare (c, a, b) { const x = c.cells[a.i]; const y = c.cells[b.i]; if (x.t === '' || y.t === '') return x.t === y.t ? 0 : x.t === '' ? 2 : -2; if (x.v !== null && y.v !== null) return x.v - y.v; return natural(x.t, y.t); }
  const sorts = () => view.sort || (sheet.cfg.sort || []).filter((s) => s && s.col);
  function arrange (m) {
    let out = m.rows; const q = view.find.trim().toLowerCase();
    if (q && !param) out = out.filter((r) => m.all.some((c) => c.cells[r.i].t.toLowerCase().includes(q) || RichCells.shown(c.cells[r.i], c.set).toLowerCase().includes(q)));
    const by = sorts().map((s) => ({ c: m.all.find((c) => same(c.name, s.col)), d: s.dir === 'desc' ? -1 : 1 })).filter((s) => s.c);
    if (by.length) out = [...out].sort((a, b) => { for (const s of by) { const v = compare(s.c, a, b); if (v) return Math.abs(v) === 2 && (s.c.cells[a.i].t === '' || s.c.cells[b.i].t === '') ? v : v * s.d; } return a.i - b.i; }); // empty cells last, both ways
    return out;
  }
  function sortBy (name) {
    const now = sorts()[0]; const c = sheet.model.all.find((x) => x.name === name); const start = c.isNum || c.cells.some((x) => /\d{4}/.test(x.t) && x.v === null) ? 'desc' : 'asc';
    if (!now || !same(now.col, name)) view.sort = [{ col: name, dir: start }]; else if (now.dir === start) view.sort = [{ col: name, dir: start === 'asc' ? 'desc' : 'asc' }]; else view.sort = view.sort && !(sheet.cfg.sort || []).length ? [] : null;
    $('scroll').scrollTop = 0; draw();
  }

  // the search: through the parameter when there is one, else in the rows that are here
  let param = null; let asked = null; let findTimer = 0;
  async function findParam () {
    const want = String(sheet.cfg.searchParam || '').trim(); let p = null;
    if (want && sheet.cfg.showSearch) { try { p = (await sheet.worksheet.getParametersAsync()).find((x) => same(x.name, want)) || null; } catch (e) { /* no parameters here */ } }
    const isNew = p && (!param || param.name !== p.name); param = p; if (!p) return;
    const now = String(p.currentValue.value ?? ''); if (document.activeElement !== $('find') && asked === null) { view.find = now; $('find').value = now; }
    if (isNew) { try { p.addEventListener(tableau.TableauEventType.ParameterChanged, findParam); } catch (e) { /* n/a */ } }
  }
  function onFind (now) {
    view.find = $('find').value; clearTimeout(findTimer); if (!param) { $('scroll').scrollTop = 0; draw(); return; }
    findTimer = setTimeout(async () => {
      const v = view.find.trim(); if (v === asked || (asked === null && v === String(param.currentValue.value ?? ''))) return; asked = v; $('findBox').classList.add('is-busy');
      try { await param.changeValueAsync(v); } catch (e) { console.warn('Could not search', e); }
      if (asked === v) { asked = null; $('findBox').classList.remove('is-busy'); findParam(); }
    }, now ? 0 : 700); // one question to Tableau after a pause in the typing, not one per letter
  }

  // ================================================================ draw
  const ctx = document.createElement('canvas').getContext('2d');
  function widths (m, cfg, W) {
    const fs = +cfg.textSize || 14; const font = ExtFonts.css(); const w = (t, size = fs, weight = 400) => { ctx.font = `${weight} ${size}px ${font}`; return ctx.measureText(t).width; };
    const some = m.rows.length > 200 ? m.rows.filter((r, i) => i % Math.ceil(m.rows.length / 200) === 0) : m.rows; const PAD = 28;
    const need = m.cols.map((c) => {
      const texts = some.map((r) => { const x = c.cells[r.i]; if (c.kind === 'share') return 0; const mem = c.members && c.members.get(x.t); const s = mem ? mem.name : RichCells.shown(x, c.set);
        if (c.kind === 'badge') return fs * 2.35 + 9 + w(s, fs, 700); if (c.kind === 'pill') return w(s, fs * 0.86, 700) + fs * 1.4; if (c.kind === 'id') return s.length * fs * 0.92 * 0.605;
        if (c.kind === 'steps') return RichCells.steps(x.t).reduce((t, p, i) => t + w(p.t, fs * 0.9, 700) + fs * 1.36 + (i ? 12 + fs * 1.15 : 0), 0); return w(s, fs, c.kind === 'status' || c.bold || c.kind === 'bar' ? 900 : 400); });
      const head = w(c.label, fs * 0.9, 700) + (cfg.canSort ? 14 : 0); const num = Math.max(0, ...texts); if (c.kind === 'bar') c.numW = num;
      const val = c.kind === 'share' ? fs * 2.6 + 7 + w('88.8%', fs * 0.92, 700) - 10 : c.kind === 'bar' ? num + 9 + 110 : Math.min(num, 460);
      return Math.ceil(Math.max(head, val) + PAD + 2);
    });
    const fixed = m.cols.map((c) => Math.max(0, +c.set.width || 0)); const out = need.map((n, i) => fixed[i] || n); const GROW = { steps: 3, text: 2, status: 2, bar: 1.6, badge: 1.4, id: 1.2, pill: 0.8, number: 1, share: 0.25 };
    let spare = W - out.reduce((s, x) => s + x, 0);
    if (spare > 0) { const g = m.cols.map((c, i) => (fixed[i] ? 0 : GROW[c.kind])); const sum = g.reduce((s, x) => s + x, 0); if (sum) g.forEach((x, i) => { out[i] += spare * x / sum; }); } else if (spare < 0) {
      // too narrow: columns of words give way first (… on hover in full), then the table scrolls sideways
      const least = m.cols.map((c, i) => (fixed[i] ? out[i] : ['text', 'status', 'steps', 'id'].includes(c.kind) ? Math.min(out[i], fs * (c.kind === 'steps' ? 13 : 8)) : c.kind === 'bar' ? out[i] - 60 : out[i])); const give = out.map((x, i) => x - least[i]); const sum = give.reduce((s, x) => s + x, 0); const f = sum ? Math.min(1, -spare / sum) : 0; give.forEach((x, i) => { out[i] -= x * f; });
    }
    return out;
  }
  function style (cfg) {
    const r = document.documentElement.style; InfoText.look(cfg.infoColor, cfg.infoFill); ExtFonts.use(cfg.fontFamily, () => { if (sheet.model) draw(); });
    r.setProperty('--surface', cfg.background === 'white' ? '#ffffff' : cfg.background === 'custom' ? MemberColors.hex(cfg.bgColor) || '#ffffff' : 'transparent');
    r.setProperty('--accent', MemberColors.hex(cfg.accent) || '#e8503a'); r.setProperty('--title-size', (+cfg.titleSize || 16) + 'px'); r.setProperty('--fs', (+cfg.textSize || 14) + 'px'); r.setProperty('--head-bg', MemberColors.hex(cfg.headColor) || '#f2f3f8');
  }
  function say (html) { $('empty').innerHTML = `<div>${html}</div>`; $('empty').hidden = false; ['bar', 'scroll', 'note'].forEach((id) => { $(id).hidden = true; }); }
  function render (m, cfg) {
    style(cfg); hideTip(); InfoText.hide(); $('empty').hidden = true; $('scroll').hidden = false; drawTop(cfg); if (!m) return;
    if (m.error) { say('<b>Could not read the data.</b><br>' + esc(m.error)); return; }
    if (m.empty) { say('<b>Drag your fields onto Columns</b><br>From left to right, dimensions and measures.'); return; }
    if (drawnFor !== m) { drawnFor = m; view.picked = new Set(); view.last = -1; }
    draw(); findParam().then(count);
  }
  function drawTop (cfg) {
    const t = $('title'); const raw = RawButton.icon(cfg.rawSet, cfg.rawSet, cfg.rawText); const words = String(cfg.countText || '').trim(); const alone = !cfg.showTitle && !cfg.showSearch && (!cfg.showCount || !!words); t.hidden = alone || (!cfg.showTitle && !cfg.info); // only the icons: one row, on the right
    if (!t.hidden) { t.innerHTML = `${cfg.showTitle ? `<span dir="auto">${esc(cfg.title || DEFAULTS.title)}</span>` : '<span></span>'}${InfoText.icon(cfg.title, cfg.info)}`; InfoText.wire(t, cfg.title, cfg.info); }
    const bar = $('bar'); bar.hidden = !(cfg.showSearch || cfg.showCount || raw || (alone && cfg.info)); bar.classList.toggle('is-alone', alone); $('count').classList.toggle('is-left', !!words && !cfg.showSearch); $('findBox').hidden = !cfg.showSearch; const f = $('find'); f.placeholder = cfg.searchHint || 'Search…'; f.setAttribute('aria-label', f.placeholder);
    $('count').hidden = !cfg.showCount; $('download').innerHTML = (alone ? InfoText.icon(cfg.title, cfg.info) : '') + raw; RawButton.wire($('download'), cfg.rawSet, () => ({})); if (alone) InfoText.wire($('download'), cfg.title, cfg.info);
    const n = $('note'); n.hidden = !cfg.note; n.textContent = cfg.note || '';
  }
  // honest about what is here: a list that was cut says so
  function count () {
    const cfg = sheet.cfg; const m = sheet.model; if (!cfg.showCount || !m || !m.rows) return; const n = new Intl.NumberFormat('en-US'); const words = String(cfg.countText || '').trim();
    // words of its own: {shown} = the rows here, {Measure} = a measure of the table (also a hidden column), such as how many rows there are in all
    if (words) {
      const of = (t) => { if (same(t, 'shown')) return n.format(list.length); const c = m.all.find((x) => same(x.name, t)); const x = c && m.rows.length ? c.cells[m.rows[0].i] : null; return x && x.t !== '' ? (x.v === null ? x.t : n.format(x.v)) : null; };
      let lost = !m.rows.length; const html = words.split(/(\{[^{}]+\})/).map((s) => { if (!/^\{.+\}$/.test(s)) return esc(s); const v = of(s.slice(1, -1).trim()); if (v === null) { lost = true; return ''; } return `<b>${esc(v)}</b>`; }).join(''); $('count').innerHTML = lost ? '' : html; return;
    }
    const cut = m.more > 0 || (+cfg.topN > 0 && m.rows.length >= +cfg.topN);
    $('count').innerHTML = !cut ? `<b>${n.format(list.length)}</b> row${list.length === 1 ? '' : 's'}` : `First <b>${n.format(list.length)}</b> rows${param ? '. Search looks through all of them.' : ''}`;
  }
  function draw () {
    const m = sheet.model; const cfg = sheet.cfg; if (!m || !m.rows) return; const box = $('scroll'); list = arrange(m); count();
    if (!m.rows.length || !list.length) { $('empty').innerHTML = `<div>${view.find.trim() ? `Nothing found for "${esc(view.find.trim())}".` : esc(String(cfg.emptyText || '').trim() || 'No rows for this selection.').replace(/\n/g, '<br>')}</div>`; $('empty').hidden = false; } else $('empty').hidden = true;
    const head = cfg.showHead !== false ? HEAD : 0; const area = box.clientHeight - head; if (!box.clientWidth || area < 10) return;
    const few = list.length && area / list.length >= LOW; const h = +cfg.rowHeight || (few ? Math.min(TALL, Math.floor(area / list.length)) : 40);
    const W = box.clientWidth; const cols = widths(m, cfg, W); const full = cols.reduce((s, x) => s + x, 0); layout = { h, head, low: h < 40 };
    box.style.setProperty('--cols', cols.map((x) => x.toFixed(1) + 'px').join(' ')); box.style.setProperty('--full', Math.max(W, Math.floor(full)) + 'px'); box.style.setProperty('--row-h', h + 'px'); box.style.setProperty('--head-h', HEAD + 'px');
    box.className = `rt-scroll${cfg.lines ? ' lines' : ''}${cfg.stripes ? ' stripes' : ''}${cfg.canPick ? ' can-pick' : ''}${first && cfg.animate !== false && list.length < 30 ? ' is-in' : ''}`; if (list.length) first = false;
    const s = sorts()[0]; const hd = $('head'); hd.classList.toggle('off', !head);
    hd.innerHTML = m.cols.map((c) => { const can = cfg.canSort && c.kind !== 'share' && c.kind !== 'steps'; const on = can && s && same(s.col, c.name) ? (s.dir === 'desc' ? 'down' : 'up') : ''; const tag = can ? 'button type="button"' : 'div';
      return `<${tag} class="rt-h a-${c.align}${on ? ' ' + on : ''}${c.kind === 'share' ? ' k-share' : ''}" role="columnheader" data-c="${esc(c.name)}" title="${esc(c.label)}"${can ? ` aria-sort="${on === 'up' ? 'ascending' : on === 'down' ? 'descending' : 'none'}"` : ''}><span dir="auto">${esc(c.label)}</span>${can ? '<i></i>' : ''}</${can ? 'button' : 'div'}>`; }).join('');
    $('body').style.height = list.length * h + 'px'; box.setAttribute('aria-rowcount', list.length + 1); $('body').innerHTML = ''; range = null; paint();
  }
  // only the rows in sight, and some around them
  let range = null;
  function paint () {
    const m = sheet.model; const cfg = sheet.cfg; if (!layout || !m || !m.rows) return; const box = $('scroll'); const { h, head, low } = layout; const a = Math.max(0, Math.floor(box.scrollTop / h) - 8); const b = Math.min(list.length, Math.ceil((box.scrollTop + box.clientHeight - head) / h) + 8);
    if (range && range[0] === a && range[1] === b) return; range = [a, b];
    let out = ''; for (let i = a; i < b; i++) { const r = list[i]; out += `<div class="rt-row${i % 2 ? ' odd' : ''}${i === list.length - 1 ? ' last' : ''}${low ? ' low' : ''}${view.picked.has(r.i) ? ' on' : ''}" role="row" aria-rowindex="${i + 2}" data-n="${i}" style="top:${i * h}px">${m.cols.map((c, j) => `<div class="rt-c k-${c.kind} a-${c.align}" role="cell" data-j="${j}"${c.kind === 'bar' ? ` style="--num:${Math.ceil(c.numW)}px"` : ''}>${RichCells.html(c, c.cells[r.i], r)}${c.kind === 'id' && cfg.copyCode && c.cells[r.i].t !== '' ? `<button type="button" class="rt-cp" tabindex="-1" title="Copy only this ${esc(c.label)}" aria-label="Copy ${esc(c.label)}">${COPY}</button>` : ''}</div>`).join('')}</div>`; }
    $('body').innerHTML = out;
  }

  // ================================================================ mouse, selection, tooltip
  function pick (e) {
    const cp = e.target.closest('.rt-cp'); if (cp) { copyCell(cp.parentElement, cp); return; } // the row stays as it is
    const el = e.target.closest('.rt-row'); if (!el || !sheet.cfg.canPick) return; if (String(getSelection()).trim()) return; // somebody is copying a text
    const n = +el.dataset.n; const id = list[n].i; const p = view.picked;
    if (e.shiftKey && view.last >= 0) { const [a, b] = [Math.min(n, view.last), Math.max(n, view.last)]; for (let i = a; i <= b; i++) p.add(list[i].i); } else if (e.ctrlKey || e.metaKey) { if (p.has(id)) p.delete(id); else p.add(id); view.last = n; } else { const alone = p.size === 1 && p.has(id); p.clear(); if (!alone) p.add(id); view.last = n; }
    mark(); sheet.select([...p], e);
  }
  function mark () { document.querySelectorAll('.rt-row').forEach((r) => r.classList.toggle('on', view.picked.has(list[+r.dataset.n].i))); }
  // only for a text that is cut
  function onHover (e) {
    const el = e.target.closest('.rt-c'); const t = $('tip'); if (!el || e.target.closest('.rt-cp')) { hideTip(); return; } const inner = el.querySelector('.t, .steps, .pill') || el;
    if (inner.scrollWidth <= inner.clientWidth + 1 && inner.scrollHeight <= inner.clientHeight + 2) { hideTip(); return; }
    const c = sheet.model.cols[+el.dataset.j]; const r = list[+el.parentElement.dataset.n]; const x = c.cells[r.i]; t.innerHTML = `<b dir="auto">${esc(c.label)}</b><span dir="auto">${c.kind === 'steps' ? RichCells.html(c, x, r) : esc(c.members ? c.members.get(x.t).name : RichCells.shown(x, c.set))}</span>`; t.hidden = false;
    const X = e.clientX + 14 + t.offsetWidth > innerWidth - 4 ? e.clientX - t.offsetWidth - 14 : e.clientX + 14; const Y = e.clientY + 14 + t.offsetHeight > innerHeight - 4 ? e.clientY - t.offsetHeight - 14 : e.clientY + 14; t.style.left = Math.max(4, X) + 'px'; t.style.top = Math.max(4, Y) + 'px';
  }
  function hideTip () { $('tip').hidden = true; }
  const cellText = (c, r) => { const x = c.cells[r.i]; const mem = c.members && c.members.get(x.t); return x.t === '' ? '' : (mem ? mem.name : c.kind === 'steps' ? RichCells.steps(x.t).map((s) => s.t).join(' > ') : RichCells.shown(x, c.set)).replace(/[\t\r\n]+/g, ' '); };
  const cellOf = (el) => ({ c: sheet.model.cols[+el.dataset.j], r: list[+el.parentElement.dataset.n] });
  let copied = 0;
  // one cell: from the button on a code, or from the right-click menu
  async function copyCell (el, button) {
    const { c, r } = cellOf(el); const text = c.kind === 'id' ? c.cells[r.i].t : cellText(c, r); const at = (button || el).getBoundingClientRect();
    if (!await copyText(text)) { byHand(text, at); return; }
    if (button) { button.innerHTML = DONE; button.classList.add('ok'); setTimeout(() => { button.innerHTML = COPY; button.classList.remove('ok'); }, 1400); }
    let t = $('copied'); if (!t) { t = document.createElement('div'); t.id = 'copied'; t.className = 'rt-copied'; t.setAttribute('role', 'status'); document.body.append(t); }
    t.textContent = 'Copied'; t.hidden = false; const x = button ? at.right + 6 : at.left + 14; t.style.left = Math.min(x, innerWidth - t.offsetWidth - 4) + 'px'; t.style.top = at.top + at.height / 2 - t.offsetHeight / 2 + 'px'; clearTimeout(copied); copied = setTimeout(() => { t.hidden = true; }, 1400);
  }
  // this window does not let a page copy: the text stands ready, selected
  function byHand (text, at) {
    const old = $('byhand'); if (old) old.querySelector('input').blur(); const b = document.createElement('div'); b.id = 'byhand'; b.className = 'vs-tip rt-hand'; b.innerHTML = `<b>Press Ctrl + C (⌘ C on a Mac)</b><input type="text" readonly value="${esc(text)}" aria-label="Text to copy">`; document.body.append(b);
    b.style.left = Math.max(4, Math.min(at.left, innerWidth - b.offsetWidth - 4)) + 'px'; b.style.top = Math.max(4, Math.min(at.bottom + 4, innerHeight - b.offsetHeight - 4)) + 'px';
    const i = b.querySelector('input'); let gone = false; const close = () => { if (!gone) { gone = true; b.remove(); } }; i.focus(); i.select(); i.addEventListener('copy', () => setTimeout(close, 300)); i.addEventListener('blur', close); i.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
  }
  async function copyRows () {
    const m = sheet.model; const only = view.picked.size ? list.filter((r) => view.picked.has(r.i)) : list; const cols = m.cols.filter((c) => c.kind !== 'share');
    const text = [cols.map((c) => c.label), ...only.map((r) => cols.map((c) => cellText(c, r)))].map((r) => r.join('\t')).join('\n');
    await copyText(text);
  }

  const sheet = VizSheet.start({
    defaults: DEFAULTS, needs: (enc) => (enc.columns || []).length, maxRows: (cfg) => +cfg.maxRows || 500, trustEmpty: () => !!param && !!view.find.trim(), build, render, dialog: { width: 620, height: 760 },
    context: (m) => ({ kinds: RichCells.KINDS, columns: (m.all || []).map((c) => ({ name: c.name, auto: c.auto, isNum: c.cells.some((x) => x.v !== null), pct: c.pct, sample: (c.cells.find((x) => x.t) || { t: '' }).t })),
      members: (m.all || []).filter((c) => c.members).map((c) => ({ col: c.name, kind: c.kind, list: [...c.members.values()].slice(0, 60).map((x) => ({ key: x.key, color: x.color, mark: x.mark })) })) })
  });
  sheet.ready.then(() => RawButton.setup(sheet.worksheet, () => sheet.cfg));
  $('scroll').addEventListener('scroll', () => { hideTip(); requestAnimationFrame(paint); }, { passive: true });
  $('head').addEventListener('click', (e) => { const b = e.target.closest('button.rt-h'); if (b) sortBy(b.dataset.c); });
  $('body').addEventListener('click', pick); $('body').addEventListener('mousemove', onHover); $('body').addEventListener('mouseleave', hideTip);
  $('find').addEventListener('input', () => onFind()); $('find').addEventListener('keydown', (e) => { if (e.key === 'Enter') onFind(true); if (e.key === 'Escape' && $('find').value) { $('find').value = ''; onFind(true); } });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && view.picked.size) { view.picked.clear(); mark(); sheet.select([]); } });
  ExtMenu.attach((e) => { hideTip(); const n = view.picked.size; const el = e.target.closest('.rt-c'); const cell = el && el.closest('.rt-row') && cellOf(el); const one = cell && cell.c.kind !== 'share' && cell.c.cells[cell.r.i].t !== '';
    return [ExtMenu.authoring() && { label: 'Format Extension…', icon: 'format', action: sheet.openFormat }, one && { label: `Copy only this ${cell.c.label}`, icon: 'copy', action: () => copyCell(el) }, list.length && { label: n ? `Copy ${n} selected row${n > 1 ? 's' : ''}` : 'Copy these rows', icon: 'copy', action: copyRows }, n && { label: 'Clear selection', icon: 'clear', action: () => { view.picked.clear(); mark(); sheet.select([]); } }]; });
})();
