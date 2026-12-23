/* Format Extension dialog for Insight Cards (live preview; Cancel restores). */
/* global tableau, InsightIcons, InsightText, MemberColors */
'use strict';

(function () {
  let DEFAULTS = {}; let ctx = {}; let cfg = {}; let original = null; let timer = 0;
  let open = null; let picking = null; // the insight whose details / icon list is open ('title' = the icon of the title)
  const form = document.getElementById('form');
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clone = (o) => JSON.parse(JSON.stringify(o)); const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();
  const NUM = new Set(['columns', 'titleSize', 'textSize', 'maxText']);
  const LOOK = [
    { id: 'soft', name: 'Soft', text: 'Light tint of each color', pv: 'linear-gradient(120deg,#fbdcd6,#fff4f1)' },
    { id: 'clean', name: 'Clean', text: 'White with a color edge', pv: '#fff;box-shadow:inset 4px 0 0 #e8503a,inset 0 0 0 1px #e3e5ec' },
    { id: 'vivid', name: 'Vivid', text: 'Full color', pv: 'linear-gradient(125deg,#ea6350,#a93a2c)' },
    { id: 'night', name: 'Night', text: 'Dark navy', pv: 'linear-gradient(120deg,#43303f,#1b2440)' }
  ];
  const LOOKS = [
    { name: 'Soft cards', text: 'Calm, on a light dashboard', pv: LOOK[0].pv, set: { layout: 'cards', columns: 0, look: 'soft', iconStyle: 'badge', showVisuals: true, corners: 'round' } },
    { name: 'Vivid cards', text: 'The strongest colors', pv: LOOK[2].pv, set: { layout: 'cards', columns: 0, look: 'vivid', iconStyle: 'badge', showVisuals: true, corners: 'round' } },
    { name: 'Reading list', text: 'One line each, for low sheets', pv: 'linear-gradient(90deg,#fbdcd6,#fff)', set: { layout: 'list', columns: 0, look: 'soft', iconStyle: 'badge', showVisuals: true, corners: 'soft' } },
    { name: 'Spotlight', text: 'One large, the others beside it', pv: 'linear-gradient(90deg,#d9493a 42%,#fff 42% 46%,#fbe9e5 46%)', set: { layout: 'spot', columns: 0, look: 'soft', iconStyle: 'badge', showVisuals: true, corners: 'round' } },
    { name: 'Night cards', text: 'For dark dashboards and screens', pv: LOOK[3].pv, set: { layout: 'cards', columns: 0, look: 'night', iconStyle: 'badge', showVisuals: true, corners: 'round' } },
    { name: 'Text only', text: 'Icons and words, no rings', pv: LOOK[1].pv, set: { layout: 'cards', columns: 0, look: 'clean', iconStyle: 'tint', showVisuals: false, corners: 'soft' } }
  ];
  const SVG = {
    eye: InsightIcons.svg('eye'), down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
    off: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18"/><path d="M10.6 5.1A10.4 10.4 0 0 1 22 12a11 11 0 0 1-2.3 3.4M6.5 6.6A11.3 11.3 0 0 0 2 12c1.7 4 5.5 7 10 7 1.7 0 3.3-.4 4.7-1.2"/><path d="M9.9 10a3 3 0 0 0 4.2 4.2"/></svg>'
  };
  const verMeta = document.querySelector('meta[name="ext-version"]');
  if (verMeta) document.querySelector('.fx-top p').textContent += ` · v${verMeta.content}`;

  async function init () {
    const payload = await tableau.extensions.initializeDialogAsync();
    try { ({ ctx = {}, defaults: DEFAULTS = {} } = JSON.parse(payload || '{}')); } catch (e) { /* empty */ }
    ctx.insights = ctx.insights || []; ctx.measures = ctx.measures || [];
    original = tableau.extensions.settings.get('config') || null;
    let saved = {}; try { saved = original ? JSON.parse(original) : {}; } catch (e) { saved = {}; }
    cfg = clone({ ...DEFAULTS, ...saved });
    $('looks').innerHTML = LOOKS.map((l, i) => `<button type="button" data-preset="${i}"><i class="pv" style="background:${l.pv}"></i><b>${l.name}</b><span>${l.text}</span></button>`).join('');
    fill();
    form.addEventListener('submit', (e) => e.preventDefault());
    form.addEventListener('input', onInput);
    form.addEventListener('change', onChange);
    form.addEventListener('click', onClick);
    $('ok').addEventListener('click', async () => { await save(); tableau.extensions.ui.closeDialog('ok'); });
    $('cancel').addEventListener('click', async () => {
      clearTimeout(timer);
      if (original === null) tableau.extensions.settings.erase('config'); else tableau.extensions.settings.set('config', original);
      try { await tableau.extensions.settings.saveAsync(); } catch (e) { /* ignore */ }
      tableau.extensions.ui.closeDialog('cancel');
    });
    $('reset').addEventListener('click', () => { cfg = clone(DEFAULTS); open = null; picking = null; fill(); schedule(); });
  }
  function fill () {
    for (const el of form.elements) { if (!el.name || !(el.name in cfg)) continue; if (el.type === 'checkbox') el.checked = !!cfg[el.name]; else el.value = cfg[el.name]; }
    refresh(); drawItems();
  }
  function refresh () {
    $('bgColorField').hidden = cfg.background !== 'custom'; $('columnsField').hidden = cfg.layout !== 'cards'; $('spotHint').hidden = cfg.layout !== 'spot'; $('maxField').hidden = !!+cfg.textSize;
    $('lookPick').innerHTML = LOOK.map((l) => `<button type="button" data-look="${l.id}" class="${cfg.look === l.id ? 'on' : ''}"><i class="pv" style="background:${l.pv}"></i><b>${l.name}</b><span>${l.text}</span></button>`).join('');
    const t = $('titleIcon'); t.style.setProperty('--c', cfg.accent); t.classList.toggle('dark', MemberColors.ink(cfg.accent) !== '#ffffff'); t.innerHTML = InsightIcons.svg(cfg.titleIcon);
    $('titlePick').innerHTML = picking === 'title' ? picker(cfg.titleIcon) : '';
  }

  // ---------------------------------------------------------------- insights: the calculations on the sheet, then the sentences written here
  function entries () {
    const all = [...ctx.insights.map((x) => ({ key: x.key, raw: x.raw })), ...(cfg.custom || []).map((c) => ({ key: c.id, raw: String(c.text || '').replace(/\{([^{}]+)\}/g, (m, n) => { const v = ctx.measures.find((y) => same(y.name, n.trim())); return v ? v.text : '–'; }), own: c }))];
    const place = (k) => { const i = (cfg.order || []).findIndex((o) => same(o, k)); return i < 0 ? 1e3 : i; };
    return all.map((x, i) => { const r = InsightText.read(x.raw); const name = x.own || / #\d+$/.test(x.key) || /^(key\s*)?(insight|text|sentence|calc(ulation)?|calculation)\s*\d*$/i.test(x.key) ? '' : x.key; const title = r.title || name; return { ...x, i, r, auto: { title, icon: InsightIcons.guess(`${title} ${r.text}`), color: ctx.palette[i % ctx.palette.length] } }; }).sort((a, b) => place(a.key) - place(b.key) || a.i - b.i);
  }
  const keyOf = (key) => Object.keys(cfg.items).find((n) => same(n, key));
  const get = (key) => cfg.items[keyOf(key)] || {};
  function set (key, change) { const k = keyOf(key) || key; const v = { ...(cfg.items[k] || {}), ...change }; Object.keys(v).forEach((x) => { if (v[x] === '' || v[x] === undefined || v[x] === null || v[x] === false) delete v[x]; }); cfg.items = { ...cfg.items }; if (Object.keys(v).length) cfg.items[k] = v; else delete cfg.items[k]; }
  function picker (now, auto) {
    return `<div class="pick"><input type="search" data-find placeholder="Search ${InsightIcons.ids.length} icons, e.g. money, time, user" aria-label="Search icons"><div class="icons">${iconList('', now, auto)}</div></div>`;
  }
  function iconList (q, now, auto) {
    const ids = InsightIcons.search(q);
    return (auto && !q ? `<button type="button" class="auto${now ? '' : ' on'}" data-icon="" title="Picks the icon from the words of the sentence">Automatic</button>` : '') + (ids.map((id) => `<button type="button" data-icon="${id}" class="${id === now ? 'on' : ''}" title="${id.replace(/-/g, ' ')}" aria-label="${id.replace(/-/g, ' ')}">${InsightIcons.svg(id)}</button>`).join('') || '<p class="fx-hint" style="grid-column:1/-1">No icon for this word. Try another one, in English.</p>');
  }
  function drawItems () {
    const list = entries();
    $('items').innerHTML = list.map((x, n) => {
      const s = get(x.key); const c = MemberColors.hex(s.color) || x.auto.color; const icon = InsightIcons.has(s.icon) ? s.icon : x.auto.icon; const isOpen = open === x.key; const pick = picking === x.key;
      return `<div class="it${isOpen || pick ? ' open' : ''}${s.hide ? ' off' : ''}" data-k="${esc(x.key)}">
        <div class="it-head"><span class="mvs"><button type="button" class="mv" data-mv="-1" ${n ? '' : 'disabled'} aria-label="Move up">▲</button><button type="button" class="mv" data-mv="1" ${n < list.length - 1 ? '' : 'disabled'} aria-label="Move down">▼</button></span>
          <button type="button" class="ico${MemberColors.ink(c) !== '#ffffff' ? ' dark' : ''}" data-act="pick" style="--c:${c}" title="Change the icon" aria-label="Change the icon">${InsightIcons.svg(icon)}</button>
          <div class="it-main"><input type="text" data-f="title" dir="auto" maxlength="60" value="${esc(s.title || '')}" placeholder="${esc(x.auto.title || 'Title (optional)')}" aria-label="Title"><div class="s" dir="auto" title="${esc(x.r.text)}">${x.own ? 'Written here' : esc(x.key)}: ${esc(x.r.text) || '(empty)'}</div></div>
          <input type="color" data-f="color" value="${c}" title="Color" aria-label="Color">
          <button type="button" class="sq eye" data-act="hide" title="${s.hide ? 'Show' : 'Hide'}" aria-label="${s.hide ? 'Show' : 'Hide'} this insight">${s.hide ? SVG.off : SVG.eye}</button>
          <button type="button" class="sq more" data-act="open" title="Visual, note and alert" aria-expanded="${isOpen}" aria-label="More settings">${SVG.down}</button></div>
        ${pick ? picker(InsightIcons.has(s.icon) ? s.icon : '', true) : ''}${isOpen ? details(x, s) : ''}</div>`;
    }).join('') || '<p class="fx-hint">No text on the sheet yet. Drag a text calculation onto <b>Insights</b>, or write a sentence below.</p>';
  }
  function details (x, s) {
    const M = ctx.measures; const rule = s.rule || {}; const nth = ['1st', '2nd', '3rd'];
    const srcs = [...x.r.keys.map((k, i) => ({ v: 't' + i, t: `The ${nth[i] || i + 1 + 'th'} number in the text (now ${k.text})` })), ...M.map((m) => ({ v: 'm:' + m.name, t: `${m.name} (now ${m.text})` }))];
    if (rule.src && !srcs.some((o) => o.v === rule.src)) srcs.push({ v: rule.src, t: rule.src.startsWith('m:') ? rule.src.slice(2) + ' (not on the sheet)' : 'A number that is not in the text now' });
    const opt = (v, t, now) => `<option value="${esc(v)}" ${v === now ? 'selected' : ''}>${esc(t)}</option>`; const viz = s.viz || 'auto';
    const on = InsightText.ruleHolds(rule, x.r.keys, (n) => M.find((m) => same(m.name, n)));
    return `<div class="it-body">
      ${x.own ? `<label class="fx-field">Sentence <textarea data-own rows="2" dir="auto" placeholder="e.g. Orders | We have {Orders} orders this month.">${esc(x.own.text)}</textarea></label><div class="chips">${M.map((m) => `<button type="button" data-chip="${esc(m.name)}" title="Now ${esc(m.text)}">+ {${esc(m.name)}}</button>`).join('')}<button type="button" data-act="del">Remove this sentence</button></div>` : ''}
      <div class="fx-grid">
        <label class="fx-field">Beside the text <select data-f="viz">${[['auto', 'Automatic'], ['ring', 'Ring'], ['bar', 'Bar and number'], ['number', 'Big number'], ['none', 'Nothing']].map(([v, t]) => opt(v, t, viz)).join('')}</select></label>
        ${viz === 'none' ? '' : `<label class="fx-field">Its value <select data-f="from">${opt('', 'From the text', s.from || '')}${M.map((m) => opt(m.name, `${m.name} (${m.text})`, s.from || '')).join('')}</select></label>`}
        ${viz !== 'none' && s.from ? `<label class="fx-field">Out of <small>(a number or a measure)</small><input type="text" data-f="of" list="mlist" value="${esc(s.of || '')}" placeholder="e.g. 100"><datalist id="mlist">${M.map((m) => `<option value="${esc(m.name)}">`).join('')}</datalist></label>` : ''}
      </div>
      <label class="fx-field">Note <small>(optional: an ⓘ beside the title, this text on hover)</small><textarea data-f="note" rows="2" dir="auto">${esc(s.note || '')}</textarea></label>
      <p class="lab">Alert when <small>(the card takes the alert color)</small> ${rule.src && rule.v !== undefined && rule.v !== '' ? `<span class="state ${on ? 'on' : 'no'}">${on ? 'now on' : 'now off'}</span>` : ''}</p>
      <div class="rule"><select data-r="src" aria-label="Number to check">${opt('', 'No alert', rule.src || '')}${srcs.map((o) => opt(o.v, o.t, rule.src || '')).join('')}</select><select data-r="op" aria-label="Comparison" ${rule.src ? '' : 'disabled'}>${[['gt', 'is above'], ['ge', 'is at least'], ['lt', 'is below'], ['le', 'is at most']].map(([v, t]) => opt(v, t, rule.op || 'gt')).join('')}</select><input type="text" inputmode="decimal" data-r="v" value="${esc(rule.v ?? '')}" placeholder="Limit" aria-label="Limit" ${rule.src ? '' : 'disabled'}></div>
      ${rule.src ? `<div class="rule2"><input type="text" data-r="text" dir="auto" maxlength="30" value="${esc(rule.text || '')}" placeholder="Label, e.g. Needs attention (optional)" aria-label="Label of the alert"><input type="color" data-r="color" value="${MemberColors.hex(rule.color) || '#e5484d'}" title="Alert color" aria-label="Alert color"></div>` : ''}
    </div>`;
  }

  function onInput (e) {
    const el = e.target;
    if (el.name && el.name in DEFAULTS) { cfg[el.name] = el.type === 'checkbox' ? el.checked : NUM.has(el.name) ? +el.value : el.value; refresh(); schedule(); return; }
    if ('find' in el.dataset) { const k = picking; const now = k === 'title' ? cfg.titleIcon : get(k).icon; el.nextElementSibling.innerHTML = iconList(el.value, now, k !== 'title'); return; }
    const box = el.closest('.it'); if (!box) return; const key = box.dataset.k;
    if ('own' in el.dataset) { cfg.custom.find((c) => c.id === key).text = el.value; schedule(); return; }
    if (el.dataset.f) { if (el.dataset.f === 'viz') set(key, { viz: el.value === 'auto' ? '' : el.value }); else set(key, { [el.dataset.f]: el.value }); if (el.dataset.f === 'color') { const b = box.querySelector('.ico'); b.style.setProperty('--c', el.value); b.classList.toggle('dark', MemberColors.ink(el.value) !== '#ffffff'); } schedule(); return; }
    if (el.dataset.r) { const r = { op: 'gt', v: '', color: '#e5484d', ...(get(key).rule || {}), [el.dataset.r]: el.value }; set(key, { rule: r.src ? r : null }); schedule(); }
  }
  // lists and numbers that change what the dialog itself shows: draw again once the field is done, with the focus kept
  function onChange (e) {
    const el = e.target; const box = el.closest('.it'); if (!box) return; const f = el.dataset.f; const r = el.dataset.r;
    if (!(['viz', 'from'].includes(f) || ['src', 'op', 'v'].includes(r) || 'own' in el.dataset)) return;
    const key = box.dataset.k; const next = document.activeElement; drawItems();
    if (next !== el && next && next.isConnected) return;
    const again = [...document.querySelectorAll('.it')].find((b) => b.dataset.k === key); const same2 = again && again.querySelector(f ? `[data-f="${f}"]` : r ? `[data-r="${r}"]` : '[data-own]'); if (same2 && next === document.body) same2.focus();
  }
  function onClick (e) {
    const b = e.target.closest('button'); if (!b) return; const box = b.closest('.it'); const key = box && box.dataset.k;
    if (b.dataset.tab) {
      document.querySelectorAll('#tabs button').forEach((x) => x.classList.toggle('on', x === b));
      document.querySelectorAll('.fx-tab').forEach((p) => { p.hidden = p.dataset.pane !== b.dataset.tab; });
    } else if (b.dataset.look) { cfg.look = b.dataset.look; refresh(); schedule(); } else if (b.dataset.preset) { Object.assign(cfg, clone(LOOKS[+b.dataset.preset].set)); fill(); schedule(); } else if (b.id === 'titleIcon') { picking = picking === 'title' ? null : 'title'; refresh(); drawItems(); focusFind(); } else if ('icon' in b.dataset) {
      if (picking === 'title') { cfg.titleIcon = b.dataset.icon; picking = null; refresh(); $('titleIcon').focus(); } else { set(key, { icon: b.dataset.icon }); picking = null; drawItems(); again(key, '[data-act=pick]'); } schedule();
    } else if (b.dataset.act === 'pick') { picking = picking === key ? null : key; open = null; refresh(); drawItems(); focusFind(); } else if (b.dataset.act === 'open') { open = open === key ? null : key; picking = null; refresh(); drawItems(); again(key, '[data-act=open]'); } else if (b.dataset.act === 'hide') { set(key, { hide: !get(key).hide }); drawItems(); again(key, '[data-act=hide]'); schedule(); } else if (b.dataset.act === 'del') { cfg.custom = cfg.custom.filter((c) => c.id !== key); const k = keyOf(key); if (k) { cfg.items = { ...cfg.items }; delete cfg.items[k]; } cfg.order = cfg.order.filter((o) => o !== key); open = null; drawItems(); schedule(); } else if (b.dataset.chip) {
      const t = box.querySelector('[data-own]'); const at = t.selectionStart ?? t.value.length; t.value = `${t.value.slice(0, at)}{${b.dataset.chip}}${t.value.slice(t.selectionEnd ?? at)}`; cfg.custom.find((c) => c.id === key).text = t.value; t.focus(); schedule();
    } else if (b.dataset.mv) move(b, key); else if (b.id === 'addText') { let n = 1; while (cfg.custom.some((c) => c.id === 'w' + n)) n++; cfg.custom = [...cfg.custom, { id: 'w' + n, text: '' }]; open = 'w' + n; picking = null; drawItems(); again('w' + n, '[data-own]'); } else if (b.id === 'copyCode') copyCode();
    else if (b.id === 'pasteCode') { const t = $('presetCode'); t.hidden = false; t.value = ''; t.focus(); $('codeRow').hidden = false; msg('', true); } else if (b.id === 'useCode') useCode();
  }
  function again (key, sel) { const it = [...document.querySelectorAll('.it')].find((x) => x.dataset.k === key); const el = it && it.querySelector(sel); if (el) el.focus(); }
  function focusFind () { const f = form.querySelector('[data-find]'); if (f) f.focus(); }
  function move (b, key) {
    const list = entries().map((x) => x.key); const i = list.indexOf(key); const j = i + +b.dataset.mv; if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]]; cfg.order = [...list, ...(cfg.order || []).filter((o) => !list.some((k) => same(k, o)))]; drawItems(); schedule();
    const it = [...document.querySelectorAll('.it')].find((x) => x.dataset.k === key); const s = it.querySelector(`[data-mv="${b.dataset.mv}"]`); (s.disabled ? it.querySelector('.mv:not(:disabled)') : s).focus();
  }

  // ---------------------------------------------------------------- style code
  function msg (t, ok) { const m = $('presetMsg'); m.textContent = t; m.className = 'fx-hint ' + (ok ? 'ok' : 'err'); }
  async function copyCode () {
    const code = 'IC1:' + btoa(unescape(encodeURIComponent(JSON.stringify(tidy())))); const t = $('presetCode');
    t.hidden = false; t.value = code; t.select(); $('codeRow').hidden = true; let ok = false;
    try { await navigator.clipboard.writeText(code); ok = true; } catch (e) { try { ok = document.execCommand('copy'); } catch (e2) { /* no clipboard */ } }
    msg(ok ? 'Copied. On the other sheet: Presets → Paste style code.' : 'Select the code above and copy it (Ctrl or Cmd + C).', true);
  }
  // a code may hold only some settings: the others stay as they are
  function useCode () {
    try {
      const m = $('presetCode').value.replace(/\s+/g, '').match(/^IC1:([A-Za-z0-9+/=]+)$/); if (!m) throw new Error();
      const st = JSON.parse(decodeURIComponent(escape(atob(m[1])))); const isObj = (o) => o && typeof o === 'object' && !Array.isArray(o); if (!isObj(st)) throw new Error();
      Object.keys(st).forEach((k) => { if (!(k in DEFAULTS) || typeof st[k] !== typeof DEFAULTS[k] || Array.isArray(st[k]) !== Array.isArray(DEFAULTS[k]) || k === 'items') return; cfg[k] = st[k]; });
      cfg.custom = (cfg.custom || []).filter((c) => isObj(c) && c.id); if (isObj(st.items)) Object.keys(st.items).forEach((k) => { if (!isObj(st.items[k])) return; const old = keyOf(k); if (old) delete cfg.items[old]; cfg.items[k] = st.items[k]; });
      open = null; picking = null; fill(); schedule(); msg('Applied.', true);
    } catch (e) { msg('This is not an Insight Cards style code. It starts with IC1:', false); }
  }

  function tidy () { const out = clone(cfg); out.custom = (out.custom || []).filter((c) => String(c.text || '').trim()); return out; }
  function schedule () { clearTimeout(timer); timer = setTimeout(save, 250); }
  async function save () {
    clearTimeout(timer);
    try { tableau.extensions.settings.set('config', JSON.stringify(tidy())); await tableau.extensions.settings.saveAsync(); } catch (e) { console.warn('Could not save settings', e); }
  }
  init().catch((e) => { document.body.innerHTML = '<p style="padding:20px">Could not open the format dialog: ' + esc(e.message || e) + '</p>'; });
})();
