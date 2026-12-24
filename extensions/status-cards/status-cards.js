/* Status Cards – Tableau Viz Extension
 * One dimension with statuses and a count become cards. Four kinds, in any order:
 *   number  a status (or some together): the number, the votes behind it, its share of a base
 *   panel   a number that needs attention, with boxes for its parts; a part without data says "–", never a guess
 *   ring    part ÷ base as a ring, with up to three other numbers beside it
 *   list    the other statuses with a line of explanation each, and a check that no status was forgotten
 * Without settings, every status is a card. Texts may use {Name} of a measure on Numbers, {part} and {base}.
 */
/* global ExtFonts, ExtMenu, InfoText, MemberColors, RawButton, StatusColors, VizSheet */
'use strict';

(function () {
  const DEFAULTS = {
    title: 'Status', showTitle: false, titleSize: 16, info: '', infoColor: '#6b6a66', infoFill: false, note: '',
    cards: [], // [{ id, type, title, color, width, members: [], ...see the dialog }]
    base: [], // the statuses that count as 100% for the shares; none = all
    known: [], // statuses that have a place on another sheet, for the check of the list
    names: {}, // another name for a status: { status: { name, color } }
    edge: true, mark: false, inkNumbers: false, corners: 'round', animate: true, canPick: true,
    fontFamily: 'lato', textSize: 16, accent: '#e8503a', background: 'transparent', bgColor: '#ffffff',
    rawBtn: false, rawParam: 'Download Request'
  };
  const { esc, same, cleanName, resolve, number, text } = VizSheet; const $ = (id) => document.getElementById(id); const N = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });
  const I = { yes: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', no: '<path d="m6.5 6.5 11 11m0-11-11 11"/>', un: '<path d="M9 9.2a3.1 3.1 0 1 1 4.4 2.8c-1 .5-1.4 1-1.4 2.1"/><path d="M12 18v.01"/>' };
  const icon = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k]}</svg>`;
  let first = true; let picked = ''; let pickedFor = null;

  // ================================================================ model
  function build ({ rows, columns }, enc, cfg) {
    const names = columns.map((c) => c.fieldName); const f = (enc.status || [])[0]; if (!f) return { empty: true };
    const sf = resolve(f.name, names); const cf = enc.cases && enc.cases[0] ? resolve(enc.cases[0].name, names) : null; const list = new Map();
    rows.forEach((r, i) => { const n = text(r[sf]) || 'Null'; const x = list.get(n) || { name: n, n: 0, rows: [] }; x.n += cf ? number(r[cf]) || 0 : 1; x.rows.push(i); list.set(n, x); });
    // a number for all statuses together stands in every row, so its first filled row is enough; a card also asks for its own rows
    const numbers = (enc.numbers || []).map((q) => { const c = resolve(q.name, names); const all = rows.map((r) => (c && number(r[c]) !== null ? { v: number(r[c]), t: text(r[c]) } : null)); const n = NumberText.places(all.filter(Boolean).map((x) => x.t), 1); all.forEach((x) => { if (x) x.t = NumberText.tidy(x.t, n); }); const d = all.find(Boolean); return { name: cleanName(q.name), all, v: d ? d.v : null, t: d ? d.t : '–' }; });
    return { list: [...list.values()].sort((a, b) => MemberColors.natural(a.name, b.name)), numbers, cfgCards: cfg.cards };
  }
  const find = (m, name) => m.list.find((x) => same(x.name, name));
  const sum = (m, names) => names.reduce((s, n) => s + ((find(m, n) || {}).n || 0), 0);
  const rowsOf = (m, names) => [].concat(...names.map((n) => (find(m, n) || { rows: [] }).rows));
  const own = (cfg, n) => { const k = Object.keys(cfg.names || {}).find((x) => same(x, n)); return (k && cfg.names[k]) || {}; };
  // "2. Approved" reads better as "Approved"; a chosen name wins
  const nameOf = (cfg, n) => own(cfg, n).name || String(n).replace(/^\d+\s*[.)·:-]\s*/, '');
  const colorOf = (cfg, n) => MemberColors.hex(own(cfg, n).color) || StatusColors.of(n);
  const cardsOf = (m, cfg) => (cfg.cards && cfg.cards.length ? cfg.cards : m.list.map((x) => ({ id: 'auto:' + x.name, type: 'number', members: [x.name], share: true })));
  const pct = (x) => { const p = x * 100; return (p > 0 && p < 0.1 ? '<0.1' : p > 99.9 && p < 100 ? '>99.9' : p >= 99.95 || p === 0 ? p.toFixed(0) : p.toFixed(1)) + '%'; };
  const lines = (t) => String(t || '').split('\n').map((x) => x.trim()).filter(Boolean);
  const pair = (l) => { const i = l.indexOf('='); return i < 0 ? [l, ''] : [l.slice(0, i).trim(), l.slice(i + 1).trim()]; };
  // a measure for some statuses: one value for all of them stays as it is, different values are added up
  function valueOf (m, name, members) {
    const x = m.numbers.find((q) => same(q.name, name)); if (!x) return { v: null, t: '–' }; if (!members || !members.length) return x;
    const l = rowsOf(m, members).map((i) => x.all[i]).filter(Boolean); if (!l.length) return { v: 0, t: '0' }; if (l.every((q) => q.v === l[0].v)) return l[0]; const v = l.reduce((s, q) => s + q.v, 0); return { v, t: N.format(v) };
  }
  function fill (t, m, more = {}, members = null, wrap = (s) => s) { return String(t || '').replace(/\{([^{}]+)\}/g, (all, n) => { const k = n.trim(); return wrap(k.toLowerCase() in more ? more[k.toLowerCase()] : valueOf(m, k, members).t); }); }
  const under = (t, m, members) => lines(t).map((l) => `<div class="sub" dir="auto">${esc(fill(l, m, {}, members, (s) => `\u0001${s}\u0002`)).replace(/\u0001/g, '<b>').replace(/\u0002/g, '</b>')}</div>`).join('');

  // ================================================================ the four kinds
  function votes (t) { const l = lines(t); return l.length ? `<div class="votes">${l.map((x) => { const k = /^[+✓]/.test(x) ? 'yes' : /^[-x✕×]\s/i.test(x) ? 'no' : 'un'; return `<span class="vote ${k}">${icon(k)}<span dir="auto">${esc(x.replace(/^([+✓✕×?-]|x\s)\s*/i, ''))}</span></span>`; }).join('')}</div>` : ''; }
  function drawNumber (c, m, cfg, base) {
    const mine = c.members || []; const n = sum(m, mine); const none = !!c.none; const all = c.shareOf ? valueOf(m, c.shareOf, null).v : base; const inBase = c.shareOf || !(cfg.base || []).length || mine.every((x) => cfg.base.some((y) => same(x, y))); const s = all > 0 && inBase && c.share && !none ? n / all : null; const ring = s !== null && c.shareAs === 'ring';
    return `${ring ? smallRing(s, c.shareText) : ''}${none ? `<div class="big none">${esc(c.noneText || 'n/a')}</div>` : `<div class="big">${N.format(n)}</div>`}${under(c.sub, m, mine)}${votes(c.votes)}<span class="sp"></span>${none ? '' : split(c, m, mine)}
      ${s !== null && !ring ? `<div class="share"><span dir="auto">${esc(c.shareText || 'share of all')}</span><b>${pct(s)}</b></div><div class="bar"><i style="width:${(s * 100).toFixed(1)}%;min-width:${n ? 5 : 0}px"></i></div>` : ''}${c.note ? `<div class="nt" dir="auto">${esc(fill(c.note, m))}</div>` : ''}`;
  }
  function smallRing (s, label) {
    const L = 2 * Math.PI * 17; const on = Math.min(1, s) * L; const t = s > 0 && s < 0.1 ? pct(s) : Math.round(s * 100) + '%';
    return `<div class="mini"><svg viewBox="0 0 42 42" aria-hidden="true"><circle class="bg" cx="21" cy="21" r="17"/>${s > 0 ? `<circle class="fg" cx="21" cy="21" r="17" stroke-dasharray="${Math.max(0.4, on).toFixed(2)} ${(L + 1).toFixed(2)}" transform="rotate(-90 21 21)"/>` : ''}<text x="21" y="24" text-anchor="middle">${t}</text></svg>${label ? `<span dir="auto">${esc(label)}</span>` : ''}</div>`;
  }
  // the number in parts, each part a measure
  function split (c, m, mine) {
    const l = (c.split || []).filter((x) => x.measure).map((x, i) => ({ t: x.label || x.measure, v: Math.max(0, valueOf(m, x.measure, mine).v || 0), c: MemberColors.hex(x.color) || ['#1f2a44', '#f4a492', '#7c8db5', '#f0a43a'][i % 4] })); const all = l.reduce((s, x) => s + x.v, 0); if (!l.length) return '';
    const share = (x) => { const p = all ? x.v / all * 100 : 0; return (p > 0 && p < 1 ? '<1' : p > 99 && p < 100 ? '>99' : Math.round(p)) + '%'; };
    return `<div class="split">${c.splitTitle ? `<strong dir="auto">${esc(c.splitTitle)}</strong>` : ''}<div class="pieces">${l.map((x) => (x.v ? `<i style="flex:${x.v} 1 0;background:${x.c}" title="${esc(`${x.t}: ${N.format(x.v)}`)}"></i>` : '')).join('') || '<i style="flex:1;background:var(--track)"></i>'}</div><div class="names">${l.map((x) => `<span title="${esc(N.format(x.v))}"><i style="background:${x.c}"></i><em dir="auto">${esc(x.t)}</em> ${share(x)}</span>`).join('')}</div></div>`;
  }
  function drawPanel (c, m) {
    const n = sum(m, c.members || []); const boxes = lines(c.boxes).map(pair);
    return `<div class="hero"><div><b dir="auto">${esc(c.label || 'In total')}</b>${c.sub ? `<span class="sub" dir="auto">${esc(fill(c.sub, m))}</span>` : ''}</div><span class="big">${N.format(n)}</span></div>
      ${boxes.length ? `${c.boxesTitle ? `<div class="bt" dir="auto">${esc(c.boxesTitle)}</div>` : ''}<div class="boxes">${boxes.map(([t, from]) => { const x = from ? find(m, from) : null; return `<div class="box${from ? '' : ' none'}"><span dir="auto">${esc(t)}</span><b>${from ? N.format(x ? x.n : 0) : '–'}</b></div>`; }).join('')}</div>` : ''}<span class="sp"></span>${c.note ? `<div class="nt" dir="auto">${esc(fill(c.note, m))}</div>` : ''}`;
  }
  function drawRing (c, m, cfg, base) {
    const part = sum(m, c.members || []); const r = base > 0 ? part / base : 0; const L = 2 * Math.PI * 41; const on = Math.min(1, r) * L; const more = { part: N.format(part), base: N.format(base) };
    const stats = (c.stats || []).map((s) => {
      let v = '–'; let unit = ''; if (s.kind === 'measure') { const x = valueOf(m, s.measure || '', null); if (x.v !== null) { v = x.t; unit = s.unit || ''; } } else { const den = sum(m, s.of || []); v = den > 0 ? pct(sum(m, s.members || []) / den) : '–'; }
      const color = MemberColors.hex(s.color); return `<div class="st"${color ? ` style="--sc:${StatusColors.readable(color)}"` : ''}><b>${esc(v)}${unit ? ` <small dir="auto">${esc(unit)}</small>` : ''}</b><strong dir="auto">${esc(s.label || '')}</strong>${s.sub ? `<div class="sub" dir="auto">${esc(fill(s.sub, m, more))}</div>` : ''}</div>`;
    }).join('');
    const p = r * 100; const shown = p > 0 && p < 1 ? '<1%' : p > 99 && p < 100 ? '>99%' : Math.round(p) + '%';
    return `<div class="glance"><div class="ringbox"><svg viewBox="0 0 92 92" role="img" aria-label="${esc(`${shown} ${c.ringText || ''}`)}"><circle class="bg" cx="46" cy="46" r="41"/>${on > 0.3 ? `<circle class="fg" cx="46" cy="46" r="41" stroke-dasharray="${on.toFixed(1)} ${(L + 1).toFixed(1)}" transform="rotate(-90 46 46)"/>` : ''}<text x="46" y="${c.ringText ? 48 : 53}" text-anchor="middle">${shown}</text>${c.ringText ? `<text class="w" x="46" y="61" text-anchor="middle">${esc(c.ringText)}</text>` : ''}</svg>${c.caption ? `<div class="cap" dir="auto">${esc(fill(c.caption, m, more))}</div>` : ''}</div>${stats ? `<div class="stats">${stats}</div>` : ''}</div>${c.note ? `<div class="nt" dir="auto">${esc(fill(c.note, m, more))}</div>` : ''}`;
  }
  function drawList (c, m, cfg) {
    const about = lines(c.rows).map(pair); const items = about.length ? about : m.list.map((x) => [x.name, '']);
    const html = items.map(([n, t]) => { const x = find(m, n); const key = `${c.id}|${n}`; const can = cfg.canPick && x && x.n; return `<div class="rw${can ? ' can' : ''}${picked === key ? ' on' : ''}" style="--rc:${colorOf(cfg, n)}"${can ? ` data-pick="${esc(key)}" tabindex="0" role="button"` : ''}><i></i><div><strong dir="auto">${esc(nameOf(cfg, n))}</strong>${t ? `<span class="sub" dir="auto">${esc(fill(t, m))}</span>` : ''}</div><b>${N.format(x ? x.n : 0)}</b></div>`; }).join('');
    let check = '';
    if (c.check) { // a status without a place anywhere is a case nobody sees
      const known = [...(cfg.known || []), ...(cfg.base || []), ...items.map((x) => x[0]), ...[].concat(...(cfg.cards || []).map((k) => k.members || []))]; const lost = m.list.filter((x) => x.n && !known.some((k) => same(k, x.name))); const n = lost.reduce((s, x) => s + x.n, 0);
      check = n ? `<span class="check bad" title="${esc(lost.map((x) => x.name).join(', '))}">${icon('no')}<span>${N.format(n)} without a place: ${esc(lost.map((x) => nameOf(cfg, x.name)).slice(0, 2).join(', '))}${lost.length > 2 ? '…' : ''}</span></span>` : `<span class="check">${icon('yes')}<span dir="auto">${esc(c.checkText || 'every case has a status')}</span></span>`;
    }
    return `<div class="rows">${html}</div>${check}`;
  }
  const DRAW = { number: drawNumber, panel: drawPanel, ring: drawRing, list: drawList };

  // ================================================================ draw
  function style (cfg) {
    const r = document.documentElement.style; InfoText.look(cfg.infoColor, cfg.infoFill); ExtFonts.use(cfg.fontFamily);
    r.setProperty('--surface', cfg.background === 'white' ? '#ffffff' : cfg.background === 'custom' ? MemberColors.hex(cfg.bgColor) || '#ffffff' : 'transparent');
    r.setProperty('--accent', MemberColors.hex(cfg.accent) || '#e8503a'); r.setProperty('--title-size', (+cfg.titleSize || 16) + 'px'); r.setProperty('--max', (+cfg.textSize || 16) + 'px'); r.setProperty('--radius', { square: '0px', soft: '7px' }[cfg.corners] || '13px');
  }
  function say (html) { $('empty').innerHTML = `<div>${html}</div>`; $('empty').hidden = false; $('cards').innerHTML = ''; }
  function render (m, cfg) {
    style(cfg); InfoText.hide(); $('empty').hidden = true; if (!m) return; if (pickedFor !== m) { pickedFor = m; picked = ''; }
    const t = $('title'); t.hidden = !(cfg.showTitle || cfg.info); if (!t.hidden) { t.innerHTML = `${cfg.showTitle ? `<span dir="auto">${esc(cfg.title || DEFAULTS.title)}</span>` : ''}${InfoText.icon(cfg.title, cfg.info)}`; InfoText.wire(t, cfg.title, cfg.info); }
    $('note').hidden = !cfg.note; $('note').textContent = cfg.note || '';
    if (m.error) { say('<b>Could not read the data.</b><br>' + esc(m.error)); return; }
    if (m.empty) { say('<b>Drag the field with the statuses onto Status</b><br>And the number of cases onto Cases.'); return; }
    const cards = cardsOf(m, cfg); if (!cards.length) { say('No cases for this selection.'); return; }
    const base = cfg.base && cfg.base.length ? sum(m, cfg.base) : m.list.reduce((s, x) => s + x.n, 0); const box = $('cards'); const W = box.clientWidth;
    // as few rows as possible, with no card narrower than it can be read
    const w = (c) => Math.max(0.5, +c.width || { panel: 1.9, ring: 2.5, list: 2 }[c.type] || 1); const total = cards.reduce((s, c) => s + w(c), 0); let rows = 1; while (rows < cards.length && (W * rows) / total < 142) rows++;
    const out = []; let row = []; let used = 0; cards.forEach((c) => { if (row.length && out.length < rows - 1 && used + w(c) / 2 > total / rows) { out.push(row); row = []; used = 0; } row.push(c); used += w(c); }); out.push(row);
    box.className = `sc-rows${cfg.edge ? ' edge' : ''}${cfg.mark ? ' mark' : ''}${cfg.inkNumbers ? ' ink' : ''}${first && cfg.animate !== false ? ' is-in' : ''}`; first = false;
    box.innerHTML = out.map((r) => `<div class="sc-row">${r.map((c) => { const type = DRAW[c.type] ? c.type : 'number'; const names = c.members || []; const none = type === 'number' && c.none; const color = none ? '#9ba1ae' : MemberColors.hex(c.color) || (type === 'ring' ? '#1f2a44' : names.length ? colorOf(cfg, names[0]) : '#757a85'); const can = cfg.canPick && !none && (type === 'number' || type === 'panel') && rowsOf(m, names).length; const title = c.title || (names.length ? names.map((n) => nameOf(cfg, n)).join(' + ') : ''); const raw = type === 'list' || none ? '' : RawButton.icon(c.rawSet || title, title);
      return `<section class="sc t-${type}${type === 'number' || type === 'panel' ? ' has-color' : ''}${none ? ' is-none' : ''}${can ? ' can' : ''}${picked === c.id ? ' on' : ''}" style="--w:${w(c)};--c:${color};--ct:${StatusColors.readable(color)}" data-id="${esc(c.id)}"${can ? ` data-pick="${esc(c.id)}" tabindex="0" role="button" aria-label="${esc(title)}"` : ''}><div class="in">${title || c.info || raw ? `<div class="hd"><span dir="auto">${esc(title)}</span>${InfoText.icon(title, c.info)}${raw}</div>` : ''}${DRAW[type](c, m, cfg, base)}</div></section>`; }).join('')}</div>`).join('');
    cards.forEach((c) => { const el = [...box.querySelectorAll('.sc')].find((x) => x.dataset.id === String(c.id)); if (!el) return; const title = c.title || (c.members || []).map((n) => nameOf(cfg, n)).join(' + '); InfoText.wire(el, title, c.info); RawButton.wire(el, c.rawSet || title, () => ({ number: sum(m, c.members || []) })); });
  }
  function pick (key, ev) {
    const m = sheet.model; const cfg = sheet.cfg; if (!cfg.canPick || !m || !m.list) return; picked = picked === key ? '' : key; document.querySelectorAll('[data-pick]').forEach((x) => x.classList.toggle('on', x.dataset.pick === picked));
    let names = []; if (picked) { const [id, row] = picked.split('|'); const c = cardsOf(m, cfg).find((x) => String(x.id) === picked) || cardsOf(m, cfg).find((x) => String(x.id) === id); names = c && String(c.id) === picked ? c.members || [] : row ? [row] : []; } sheet.select(rowsOf(m, names), ev);
  }
  const sheet = VizSheet.start({ defaults: DEFAULTS, needs: (enc) => (enc.status || []).length, build, render, dialog: { width: 640, height: 780 },
    context: (m) => ({ statuses: (m.list || []).map((x) => ({ name: x.name, n: x.n, color: StatusColors.of(x.name) })), numbers: (m.numbers || []).map((x) => ({ name: x.name, t: x.t })) }) });
  sheet.ready.then(() => RawButton.setup(sheet.worksheet, () => sheet.cfg));
  $('cards').addEventListener('click', (e) => { const p = e.target.closest('[data-pick]'); if (p && !e.target.closest('.ext-info, .ext-raw')) pick(p.dataset.pick, e); });
  $('cards').addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset.pick) { e.preventDefault(); pick(e.target.dataset.pick); } });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && picked) pick(picked); });
  ExtMenu.attach(() => [ExtMenu.authoring() && { label: 'Format Extension…', icon: 'format', action: sheet.openFormat }, picked && { label: 'Clear selection', icon: 'clear', action: () => pick(picked) }]);
})();
