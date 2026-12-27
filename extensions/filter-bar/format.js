/* Format Extension dialog for the Filter Bar (live preview; Cancel restores). */
/* global tableau */
'use strict';

(function () {
  let DEFAULTS = {}; let ctx = { groups: [], skipped: [], params: [] }; let cfg = {}; let original = null; let timer = 0; let open = null;
  const form = document.getElementById('form'); const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clone = (o) => JSON.parse(JSON.stringify(o)); const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
  const KIND = { list: 'List', dates: 'Dates', numbers: 'Numbers', choice: 'Parameter', text: 'Text box' }; const plural = (n) => `${n} sheet${n === 1 ? '' : 's'}`;
  const LOOK = [{ id: 'boxes', name: 'Boxes', text: 'White, with a thin border' }, { id: 'soft', name: 'Soft', text: 'Filled, no border' }, { id: 'line', name: 'Line', text: 'Only a line under each' }];
  const DOWN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>'; const X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>';
  const verMeta = document.querySelector('meta[name="ext-version"]'); if (verMeta) document.querySelector('.fx-top p').textContent += ` · v${verMeta.content}`;

  async function init () {
    const payload = await tableau.extensions.initializeDialogAsync();
    try { const p = JSON.parse(payload || '{}'); ctx = { ...ctx, ...p.ctx }; DEFAULTS = p.defaults || {}; } catch (e) { /* empty */ }
    original = tableau.extensions.settings.get('config') || null; let saved = {}; try { saved = original ? JSON.parse(original) : {}; } catch (e) { saved = {}; }
    cfg = clone({ ...DEFAULTS, ...saved }); cfg.items = (cfg.items || []).filter((it) => isObj(it) && it.field && (it.param || Array.isArray(it.leads))); follow(); fill();
    form.addEventListener('submit', (e) => e.preventDefault()); form.addEventListener('input', onInput); form.addEventListener('click', onClick);
    $('ok').addEventListener('click', async () => { await save(); tableau.extensions.ui.closeDialog('ok'); });
    $('cancel').addEventListener('click', async () => {
      clearTimeout(timer); if (original === null) tableau.extensions.settings.erase('config'); else tableau.extensions.settings.set('config', original);
      try { await tableau.extensions.settings.saveAsync(); } catch (e) { /* ignore */ } tableau.extensions.ui.closeDialog('cancel');
    });
    // the filters stay: they took the longest to choose
    $('reset').addEventListener('click', () => { cfg = { ...clone(DEFAULTS), items: cfg.items.map(({ label, more, single, hint, ...it }) => it) }; open = null; fill(); schedule(); });
  }
  function fill () {
    for (const el of form.elements) { if (!el.name || !(el.name in cfg)) continue; if (el.type === 'checkbox') el.checked = !!cfg[el.name]; else if (el.name === 'applyNow') el.value = cfg.applyNow ? '1' : ''; else el.value = cfg[el.name]; }
    refresh(); drawItems();
  }
  function refresh () {
    $('bgColorField').hidden = cfg.background !== 'custom'; $('titleField').hidden = !cfg.showTitle;
    const h = $('dropHint'); const no = cfg.openAs === 'drop' && ctx.floating === false; h.className = 'fx-hint' + (no ? ' warn' : ''); h.textContent = no ? 'The bar is not floating here, so filters open inside it. On the dashboard: the ▾ menu of the bar → Floating.' : cfg.openAs === 'drop' ? 'The bar grows over the sheets below while a filter is open, then goes back to its size.' : 'The size of the bar never changes.';
    $('lookPick').innerHTML = LOOK.map((l) => `<button type="button" data-look="${l.id}" class="${cfg.look === l.id ? 'on' : ''}"><i class="pv ${l.id}" style="--c:${esc(cfg.accent)}"><i></i><i></i></i><b>${l.name}</b><span>${l.text}</span></button>`).join('');
  }

  // ---------------------------------------------------------------- filters
  // the groups (one filter with the sheets it is linked to) that an item steers
  const groupsOf = (it) => (it.param ? [] : ctx.groups.filter((g) => g.field === it.field && g.sheets.some((s) => it.leads.includes(s))));
  const paramOf = (it) => (it.param && (ctx.params || []).find((p) => p.field === it.field && p.kind === it.kind)) || null; // the parameter an item steers
  // the sheets may have changed in Tableau since the last time: take over what is there now
  function follow () { cfg.items.forEach((it) => { const g = groupsOf(it); if (g.length) join(it, g); }); }
  function join (it, g) { it.kind = g[0].kind; it.time = g.some((x) => x.time) || undefined; it.sheets = [...new Set(g.flatMap((x) => x.sheets))]; it.leads = g.map((x) => x.sheets.find((s) => it.leads && it.leads.includes(s)) || x.sheets[0]); }
  // as few lead sheets as possible for all filters together: the bar asks each of them once when the dashboard opens
  function lead () {
    const used = cfg.items.flatMap((it) => groupsOf(it)); const n = {}; used.forEach((g) => g.sheets.forEach((s) => { n[s] = (n[s] || 0) + 1; }));
    cfg.items.forEach((it) => { const g = groupsOf(it); if (g.length) it.leads = g.map((x) => x.sheets.reduce((a, b) => (n[b] > n[a] ? b : a))); });
  }
  const taken = (g) => cfg.items.some((it) => groupsOf(it).includes(g));
  function add (g) { const it = { field: g.field }; join(it, [g]); cfg.items.push(it); }

  const free = (p) => !cfg.items.some((it) => it.param && it.field === p.field);
  // it goes back to the value it has now, when the bar is cleared
  const paramItem = (p) => ({ field: p.field, param: true, kind: p.kind, home: p.kind === 'choice' ? p.now : undefined, leads: [], sheets: [] });

  function drawItems () {
    $('items').innerHTML = cfg.items.map((it, i) => {
      const g = groupsOf(it); const pm = paramOf(it); const lost = it.param ? !pm : !g.length; const more = open === i;
      return `<div class="it${more ? ' open' : ''}${lost ? ' bad' : ''}" data-i="${i}"><div class="it-head"><span class="mvs"><button type="button" class="mv" data-mv="-1" ${i ? '' : 'disabled'} aria-label="Move up">▲</button><button type="button" class="mv" data-mv="1" ${i < cfg.items.length - 1 ? '' : 'disabled'} aria-label="Move down">▼</button></span>
        <div class="it-main"><input type="text" data-f="label" dir="auto" maxlength="40" value="${esc(it.label || '')}" placeholder="${esc(it.field)}" aria-label="Name in the bar"><div class="s">${lost ? it.param ? `The workbook has no ${it.kind === 'text' ? 'text' : 'list'} parameter with the name ${esc(it.field)}. Create it, or remove it here.` : `The sheet "${esc(it.leads[0])}" no longer has this filter. Remove it here, or add it again below.` : `${it.param ? 'Changes a parameter' : `Changes ${plural(it.sheets.length)}`}${it.more ? ' · under More' : ''}${it.label ? (it.param ? ': ' : ' · field ') + esc(it.field) : ''}`}</div></div>
        <span class="tag">${KIND[it.kind] || ''}</span><button type="button" class="sq more" data-act="open" title="Sheets and options" aria-expanded="${more}" aria-label="Sheets and options">${DOWN}</button><button type="button" class="sq" data-act="del" title="Remove from the bar" aria-label="Remove from the bar">${X}</button></div>${more && !lost ? it.param ? paramDetails(it, pm) : details(it, g) : ''}</div>`;
    }).join('') || '<p class="fx-hint">Nothing yet. Add the filters you want from the list below.</p>';
    const left = ctx.groups.filter((g) => !taken(g)); $('addAll').hidden = left.length < 2;
    const why = { 'relative-date': 'A relative date filter cannot be shown. In Tableau, edit it and choose <b>Range of dates</b>.', hierarchical: 'A filter on a hierarchy cannot be shown.' };
    $('groups').innerHTML = left.map((g) => `<div class="grp"><div><b dir="auto">${esc(g.field)}</b><div class="s" title="${esc(g.sheets.join(', '))}">${plural(g.sheets.length)}: ${esc(g.sheets.join(', '))}</div></div><span class="tag">${KIND[g.kind]}</span><button type="button" class="add" data-add="${ctx.groups.indexOf(g)}">Add</button></div>`).join('') + ctx.skipped.map((s) => `<div class="grp off"><div><b dir="auto">${esc(s.field)}</b><div class="s">${why[s.type] || 'This kind of filter cannot be shown.'}</div></div></div>`).join('') || (cfg.items.length ? '<p class="fx-hint">Every filter is in the bar.</p>' : '<p class="fx-hint">The sheets have no filters yet. Put a field on <b>Filters</b> in a worksheet first, then open this window again.</p>');
    const ps = ctx.params || []; $('paramBox').hidden = !ps.length;
    $('params').innerHTML = ps.filter(free).map((p) => `<div class="grp"><div><b dir="auto">${esc(p.field)}</b><div class="s" title="${esc(p.values.map((v) => v.text).join(', '))}">${p.kind === 'text' ? 'A box to type in' : `${p.values.length} values: ${esc(p.values.map((v) => v.text).join(', '))}`}</div></div><span class="tag">${KIND[p.kind]}</span><button type="button" class="add" data-addparam="${ps.indexOf(p)}">Add</button></div>`).join('') || '<p class="fx-hint">Every parameter is in the bar.</p>';
  }
  function paramDetails (it, p) {
    return `<div class="it-body">${it.kind === 'choice' ? `<label class="fx-field">Goes back to, when it is cleared <select data-f="home">${p.values.map((v) => `<option value="${esc(v.key)}" ${v.key === it.home ? 'selected' : ''}>${esc(v.text)}</option>`).join('')}</select></label>` : `<label class="fx-field">Text in the empty box <input type="text" data-f="hint" dir="auto" maxlength="60" value="${esc(it.hint || '')}" placeholder="Type, then press Enter"></label>`}
      <label class="fx-check"><input type="checkbox" data-f="more" ${it.more ? 'checked' : ''}> Keep it under "+ More"</label></div>`;
  }
  function details (it, g) {
    const others = ctx.groups.filter((x) => x.field === it.field && !g.includes(x) && x.kind === it.kind && !taken(x)); const not = (ctx.sheets || []).filter((s) => !it.sheets.includes(s));
    return `<div class="it-body"><p class="lab">Changes these sheets</p><div class="sheets">${it.sheets.map((s) => `<span>${esc(s)}</span>`).join('')}</div>
      ${not.length ? `<p class="lab">Does not touch</p><div class="sheets">${not.map((s) => `<span class="not">${esc(s)}</span>`).join('')}</div>` : ''}
      ${[...g.slice(1), ...others].map((x) => `<label class="fx-check"><input type="checkbox" data-join="${ctx.groups.indexOf(x)}" ${g.includes(x) ? 'checked' : ''}> Also change ${esc(x.sheets.join(', '))} <small>(a separate filter on the same field)</small></label>`).join('')}
      ${it.kind === 'list' ? `<label class="fx-check"><input type="checkbox" data-f="single" ${it.single ? 'checked' : ''}> One value at a time</label>` : ''}
      <label class="fx-check"><input type="checkbox" data-f="more" ${it.more ? 'checked' : ''}> Keep it under "+ More"</label></div>`;
  }

  function onInput (e) {
    const el = e.target;
    if (el.name && el.name in DEFAULTS) { cfg[el.name] = el.type === 'checkbox' ? el.checked : el.name === 'applyNow' ? !!el.value : el.name === 'textSize' ? +el.value : el.value; refresh(); schedule(); return; }
    const box = el.closest('.it'); if (!box) return; const it = cfg.items[+box.dataset.i];
    if (el.dataset.f === 'label') { it.label = el.value.trim() || undefined; schedule(); return; }
    if (el.dataset.f === 'hint') { it.hint = el.value.trim() || undefined; schedule(); return; } if (el.dataset.f === 'home') { it.home = el.value; schedule(); return; }
    if (el.dataset.f) it[el.dataset.f] = el.checked || undefined; else if (el.dataset.join) { const x = ctx.groups[+el.dataset.join]; const g = groupsOf(it).filter((y) => y !== x); join(it, el.checked ? [...g, x] : g); } else return;
    const sel = el.dataset.f ? `[data-f="${el.dataset.f}"]` : `[data-join="${el.dataset.join}"]`; drawItems(); const n = document.querySelector(`.it.open ${sel}`); if (n) n.focus(); schedule();
  }
  function onClick (e) {
    const b = e.target.closest('button'); if (!b) return; const box = b.closest('.it'); const i = box ? +box.dataset.i : -1;
    if (b.dataset.tab) { document.querySelectorAll('#tabs button').forEach((x) => x.classList.toggle('on', x === b)); document.querySelectorAll('.fx-tab').forEach((p) => { p.hidden = p.dataset.pane !== b.dataset.tab; }); } else if (b.dataset.look) { cfg.look = b.dataset.look; refresh(); schedule(); } else if (b.dataset.add) { add(ctx.groups[+b.dataset.add]); drawItems(); schedule(); } else if (b.dataset.addparam) { cfg.items.push(paramItem(ctx.params[+b.dataset.addparam])); drawItems(); schedule(); } else if (b.id === 'addAll') { ctx.groups.filter((g) => !taken(g)).forEach(add); drawItems(); schedule(); } else if (b.dataset.act === 'open') { open = open === i ? null : i; drawItems(); again(i, '.more'); } else if (b.dataset.act === 'del') { cfg.items.splice(i, 1); open = null; drawItems(); schedule(); } else if (b.dataset.mv) {
      const j = i + +b.dataset.mv; [cfg.items[i], cfg.items[j]] = [cfg.items[j], cfg.items[i]]; if (open === i) open = j; else if (open === j) open = i; drawItems(); schedule(); const it = document.querySelector(`.it[data-i="${j}"]`); const s = it.querySelector(`[data-mv="${b.dataset.mv}"]`); (s.disabled ? it.querySelector('.mv:not(:disabled)') : s).focus();
    } else if (b.id === 'copyCode') copyCode(); else if (b.id === 'pasteCode') { const t = $('presetCode'); t.hidden = false; t.value = ''; t.focus(); $('codeRow').hidden = false; msg('', true); } else if (b.id === 'useCode') useCode();
  }
  function again (i, sel) { const el = document.querySelector(`.it[data-i="${i}"] ${sel}`); if (el) el.focus(); }

  // ---------------------------------------------------------------- style code
  function msg (t, ok) { const m = $('presetMsg'); m.textContent = t; m.className = 'fx-hint ' + (ok ? 'ok' : 'err'); }
  async function copyCode () {
    const code = 'FB1:' + btoa(unescape(encodeURIComponent(JSON.stringify(tidy())))); const t = $('presetCode'); t.hidden = false; t.value = code; t.select(); $('codeRow').hidden = true; const ok = await copyText(code);
    msg(ok ? 'Copied. On the other dashboard: Presets → Paste style code.' : 'This window does not allow the button to copy. The code above is selected: press Ctrl + C (⌘ C on a Mac).', true);
  }
  function useCode () {
    let st; try { const m = $('presetCode').value.replace(/\s+/g, '').match(/^FB1:([A-Za-z0-9+/=]+)$/); st = JSON.parse(decodeURIComponent(escape(atob(m[1])))); if (!isObj(st)) throw new Error(); } catch (e) { msg('This is not a Filter Bar style code. It starts with FB1:', false); return; }
    Object.keys(st).forEach((k) => { if (k !== 'items' && k in DEFAULTS && typeof st[k] === typeof DEFAULTS[k]) cfg[k] = st[k]; });
    const lost = []; const lostParams = [];
    if (Array.isArray(st.items)) {
      const list = []; cfg.items = [];
      st.items.filter((it) => isObj(it) && it.field).forEach((it) => {
        if (it.param) { // by its name and kind; without the value it goes back to, the one it has now
          const p = (ctx.params || []).find((x) => x.field === it.field && x.kind === it.kind); if (!p || !free(p)) { lostParams.push(it.field); return; } const n = paramItem(p); list.push(n); cfg.items = list;
          if (p.values.some((v) => v.key === it.home)) n.home = it.home; ['label', 'hint'].forEach((k) => { if (typeof it[k] === 'string') n[k] = it[k]; }); if (it.more === true) n.more = true; return;
        }
        // the same sheets, else the largest filter on this field that is still free
        const sheets = Array.isArray(it.leads) ? it.leads : []; let g = ctx.groups.filter((x) => x.field === it.field && !taken(x)); const exact = g.filter((x) => x.sheets.some((s) => sheets.includes(s))); g = exact.length ? exact : g.slice(0, 1); if (!g.length) { lost.push(it.label || it.field); return; }
        const n = { field: it.field, label: typeof it.label === 'string' ? it.label : undefined, more: it.more === true || undefined, single: it.single === true || undefined }; join(n, g); list.push(n); cfg.items = list;
      });
    }
    open = null; fill(); schedule(); msg(['Applied.', lost.length ? `No sheet here has a filter on ${lost.join(', ')}.` : '', lostParams.length ? `Missing, or of another kind: parameter ${lostParams.join(', ')}.` : ''].filter(Boolean).join(' '), !lost.length && !lostParams.length);
  }

  function tidy () { lead(); return clone(cfg); }
  function schedule () { clearTimeout(timer); timer = setTimeout(save, 250); }
  async function save () { clearTimeout(timer); try { tableau.extensions.settings.set('config', JSON.stringify(tidy())); await tableau.extensions.settings.saveAsync(); } catch (e) { console.warn('Could not save settings', e); } }
  init().catch((e) => { document.body.innerHTML = '<p style="padding:20px">Could not open the format dialog: ' + esc(e.message || e) + '</p>'; });
})();
