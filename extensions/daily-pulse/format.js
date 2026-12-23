/* Format Extension dialog for Daily Pulse (live preview; Cancel restores). */
/* global tableau, MemberColors */
'use strict';

(function () {
  let DEFAULTS = {}; let ctx = {}; let cfg = {}; let original = null; let timer = 0;
  const form = document.getElementById('form');
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const NUM = new Set(['range', 'weekStart', 'titleSize', 'axisSize', 'legendSize']);
  const OWN = ['title', 'kpiName', 'info', 'filters']; // belong to one sheet: never in a style code
  const LOOKS = [
    { name: 'Clean lines', text: 'Two lines, nothing else', set: { chart: 'lines', peak: false, avg7: false, values: false, weekend: 'none', area: true } },
    { name: 'Rich lines', text: 'Weekends, highest day, 7-day average', set: { chart: 'lines', peak: true, avg7: true, values: false, weekend: 'frisat', area: true } },
    { name: 'Columns', text: 'Stacked, with the highest day', set: { chart: 'stack', peak: true, avg7: false, values: false, weekend: 'frisat', corners: 'soft' } },
    { name: 'Separate lanes', text: 'Best when one group is much smaller', set: { chart: 'lanes', peak: true, avg7: false, values: false, weekend: 'frisat', area: true } }
  ];
  const verMeta = document.querySelector('meta[name="ext-version"]');
  if (verMeta) document.querySelector('.fx-top p').textContent += ` · v${verMeta.content}`;

  async function init () {
    const payload = await tableau.extensions.initializeDialogAsync();
    try { ({ ctx = {}, defaults: DEFAULTS = {} } = JSON.parse(payload || '{}')); } catch (e) { /* empty */ }
    original = tableau.extensions.settings.get('config') || null;
    let saved = {}; try { saved = original ? JSON.parse(original) : {}; } catch (e) { saved = {}; }
    cfg = clone({ ...DEFAULTS, ...saved });
    $('kpiName').placeholder = ctx.kpiRaw || 'The KPI on the sheet';
    $('daysHint').textContent = ctx.lo ? `The data runs from ${ctx.lo} to ${ctx.hi}. An incomplete day is drawn lighter and left out of averages.` : 'An incomplete day is drawn lighter and left out of averages.';
    if (ctx.kpiRaw && cfg.addsUp === 'auto') $('addsUp').options[0].textContent = `Automatic (now: ${ctx.adds ? 'yes' : 'no'})`;
    $('looks').innerHTML = LOOKS.map((l, i) => `<button type="button" data-look="${i}"><b>${l.name}</b><span>${l.text}</span></button>`).join('');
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
    $('reset').addEventListener('click', () => { cfg = clone(DEFAULTS); fill(); schedule(); });
  }
  function fill () {
    if (cfg.fontFamily === 'system') cfg.fontFamily = 'lato'; // the name used in 1.0.0
    for (const el of form.elements) { if (!el.name || !(el.name in cfg)) continue; if (el.type === 'checkbox') el.checked = !!cfg[el.name]; else el.value = cfg[el.name]; }
    refresh(); drawMembers(); drawEvents();
  }
  function refresh () { $('bgColorField').hidden = cfg.background !== 'custom'; }
  function onInput (e) {
    const el = e.target;
    if (el.name && el.name in DEFAULTS) { cfg[el.name] = el.type === 'checkbox' ? el.checked : NUM.has(el.name) ? +el.value : el.value; refresh(); schedule(); return; }
    const mb = el.closest('.mb'); const ev = el.closest('.ev');
    if (ev) { const x = cfg.events[+ev.dataset.i]; x[el.dataset.e] = el.value; schedule(); return; }
    if (!mb) return;
    const c = MemberColors.hex(el.value); el.classList.toggle('bad', !c); if (!c) return;
    if ('h' in el.dataset && el.value.replace('#', '').length < 6) return; // still typing; a short code counts on Enter / leaving
    setColor(mb.dataset.n, c, el);
  }
  function onChange (e) {
    const el = e.target;
    if ('ramp' in el.dataset && el.value) {
      const list = fromTop().filter((n) => !MemberColors.isNull(n)); const c = MemberColors.ramp(el.value, list.length); pin();
      list.forEach((n, i) => { cfg.memberColors[n] = c[i]; }); drawMembers(); schedule();
    } else if ('h' in el.dataset) { const c = MemberColors.hex(el.value); if (c) setColor(el.closest('.mb').dataset.n, c); else drawMembers(); }
  }
  function onClick (e) {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tab) {
      document.querySelectorAll('#tabs button').forEach((x) => x.classList.toggle('on', x === b));
      document.querySelectorAll('.fx-tab').forEach((p) => { p.hidden = p.dataset.pane !== b.dataset.tab; });
    } else if (b.dataset.look) { Object.assign(cfg, clone(LOOKS[+b.dataset.look].set)); fill(); schedule(); } else if (b.dataset.mv) move(b);
    else if (b.id === 'addEvent') { cfg.events = [...(cfg.events || []), { d: ctx.lo || '', t: '' }]; drawEvents(); $('events').querySelector('.ev:last-child [data-e=t]').focus(); } else if (b.dataset.del) { cfg.events.splice(+b.dataset.del, 1); drawEvents(); schedule(); } else if (b.id === 'copyCode') copyCode();
    else if (b.id === 'pasteCode') { const t = $('presetCode'); t.hidden = false; t.value = ''; t.focus(); $('codeRow').hidden = false; msg('', true); } else if (b.id === 'useCode') useCode();
  }

  // ---------------------------------------------------------------- members, listed from the top of the column down
  const names = () => ctx.members || [];
  // order = from the floor up: my order first, then as on the chart
  function fromFloor () {
    const mine = (cfg.memberOrder || []).filter((n) => names().includes(n)); const rest = [...(ctx.order || []), ...names()].filter((n, i, a) => a.indexOf(n) === i && !mine.includes(n));
    return [...mine, ...rest];
  }
  const fromTop = () => fromFloor().reverse();
  const colors = () => { const m = new Map(names().map((n) => [n, MemberColors.hex(cfg.memberColors[n]) || (ctx.auto || {})[n]])); return m; };
  function drawMembers () {
    const box = $('members');
    if (!ctx.kpiRaw) { box.innerHTML = '<p class="fx-hint">Drag a Date and a KPI onto the Marks card first.</p>'; return; }
    if (!ctx.split) { box.innerHTML = `<section><h2>Color</h2><label class="fx-color">${esc(ctx.kpiRaw)} <input type="color" name="barColor" value="${esc(cfg.barColor)}" /></label><p class="fx-hint">Put a dimension on <b>Split by</b> to get a color for each of its members.</p></section>`; return; }
    const c = colors(); const list = fromTop();
    box.innerHTML = `<section><h2>${esc(ctx.splitName)}</h2>
      <div class="mb-tools"><label>Fill colors <select data-ramp><option value="">Choose…</option><option value="standard">Standard</option><option value="soft">Soft</option><option value="ordered">Light → dark (steps)</option><option value="traffic">Green → red</option></select></label></div>
      ${list.map((n, i) => `<div class="mb" data-n="${esc(n)}"><button type="button" class="mv" data-mv="-1" title="Move up" aria-label="Move ${esc(n)} up" ${i ? '' : 'disabled'}>▲</button><button type="button" class="mv" data-mv="1" title="Move down" aria-label="Move ${esc(n)} down" ${i < list.length - 1 ? '' : 'disabled'}>▼</button>
        <input type="color" data-c value="${c.get(n)}" aria-label="Color of ${esc(n)}"><input type="text" class="hx" data-h value="${c.get(n)}" maxlength="7" spellcheck="false" aria-label="Color code of ${esc(n)}"><span class="nm" dir="auto" title="${esc(n)}">${esc(n)}</span></div>`).join('')}
      ${list.length > 8 ? '<p class="fx-hint">The chart shows the biggest 7 members and adds the rest up as Others.</p>' : ''}</section>`;
  }
  // from now on every listed member keeps the color it has: a new member can't change the others
  function pin () { if (!ctx.split) return; colors().forEach((c, n) => { if (!MemberColors.hex(cfg.memberColors[n])) cfg.memberColors[n] = c; }); }
  function setColor (n, c, except) {
    pin(); cfg.memberColors[n] = c;
    document.querySelectorAll('.mb').forEach((r) => { if (r.dataset.n !== n) return; r.querySelector('[data-c]').value = c; const h = r.querySelector('[data-h]'); if (h !== except) h.value = c; h.classList.remove('bad'); });
    schedule();
  }
  function move (b) {
    const n = b.closest('.mb').dataset.n; const list = fromTop(); const i = list.indexOf(n); const j = i + +b.dataset.mv; if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]]; cfg.memberOrder = list.reverse(); drawMembers(); schedule();
    const row = [...document.querySelectorAll('.mb')].find((r) => r.dataset.n === n); const same = row.querySelector(`[data-mv="${b.dataset.mv}"]`); (same.disabled ? row.querySelector('.mv:not(:disabled)') : same).focus();
  }

  // ---------------------------------------------------------------- events
  function drawEvents () {
    $('events').innerHTML = (cfg.events || []).map((x, i) => `<div class="ev" data-i="${i}"><input type="date" data-e="d" value="${esc(x.d)}" aria-label="Date"><input type="text" data-e="t" dir="auto" value="${esc(x.t)}" maxlength="60" placeholder="e.g. New website" aria-label="Text"><button type="button" class="x" data-del="${i}" title="Remove" aria-label="Remove">×</button></div>`).join('');
  }

  // ---------------------------------------------------------------- style code
  function msg (t, ok) { const m = $('presetMsg'); m.textContent = t; m.className = 'fx-hint ' + (ok ? 'ok' : 'err'); }
  async function copyCode () {
    pin(); const style = clone(cfg); OWN.forEach((k) => delete style[k]);
    const code = 'DP1:' + btoa(unescape(encodeURIComponent(JSON.stringify(style)))); const t = $('presetCode');
    t.hidden = false; t.value = code; t.select(); $('codeRow').hidden = true; let ok = false;
    try { await navigator.clipboard.writeText(code); ok = true; } catch (e) { try { ok = document.execCommand('copy'); } catch (e2) { /* no clipboard */ } }
    msg(ok ? 'Copied. On the other sheet: Presets → Paste style code.' : 'Select the code above and copy it (Ctrl or Cmd + C).', true);
  }
  function useCode () {
    try {
      const m = $('presetCode').value.trim().match(/^DP1:([A-Za-z0-9+/=]+)$/); if (!m) throw new Error();
      const style = JSON.parse(decodeURIComponent(escape(atob(m[1])))); const before = cfg.memberColors;
      Object.keys(style).forEach((k) => { if (k in DEFAULTS && !OWN.includes(k) && typeof style[k] === typeof DEFAULTS[k]) cfg[k] = style[k]; });
      cfg.memberColors = { ...before, ...cfg.memberColors }; fill(); schedule(); msg('Applied.', true);
    } catch (e) { msg('This is not a Daily Pulse style code. It starts with DP1:', false); }
  }

  function schedule () { clearTimeout(timer); timer = setTimeout(save, 250); }
  async function save () {
    clearTimeout(timer); if (Object.keys(cfg.memberColors).length) pin();
    const out = clone(cfg); out.events = (out.events || []).filter((x) => x.d || x.t);
    try { tableau.extensions.settings.set('config', JSON.stringify(out)); await tableau.extensions.settings.saveAsync(); } catch (e) { console.warn('Could not save settings', e); }
  }
  init().catch((e) => { document.body.innerHTML = '<p style="padding:20px">Could not open the format dialog: ' + esc(e.message || e) + '</p>'; });
})();
