/* Why? – Tableau Dashboard Extension
 * Explains why a number changed. It waits for a request, reads one small sheet and opens a window with the answer.
 *   - a KPI Card with its Why? button switched on writes the request into a text parameter; the window opens for that card
 *   - this button asks by itself: this month against last month, and the reader picks the number in the window
 * Light by design: nothing is read until somebody asks, and the sheet it reads is empty until then.
 */
/* global tableau, WhySettings, WhyReader, ExtFonts, ExtMenu */
'use strict';

(function () {
  const $ = (id) => document.getElementById(id); let cfg = null; let busy = false; let ready = null; let done = ''; let open = false; const FRESH = 5 * 60000;
  const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 8.6a4 4 0 1 1 6.2 3.3c-1.4.9-2.2 1.6-2.2 3.1"/><path d="M12 19.2v.1"/></svg>';
  const dash = () => tableau.extensions.dashboardContent.dashboard;

  async function init () {
    try { await tableau.extensions.initializeAsync({ configure: openFormat }); } catch (e) { say('Could not start the extension. ' + (e.message || e)); return; }
    try { tableau.extensions.settings.addEventListener(tableau.TableauEventType.SettingsChanged, () => { draw(); listen(); }); } catch (e) { /* n/a */ }
    $('open').querySelector('i').innerHTML = ICON; $('open').addEventListener('click', click);
    ExtMenu.attach(() => [ExtMenu.authoring() && { label: 'Format Extension…', icon: 'format', action: openFormat }]);
    new ResizeObserver(fit).observe($('app')); draw(); listen();
  }
  function draw () {
    cfg = WhySettings.read(tableau); const b = $('open'); const text = ready ? 'Your answer is ready' : busy ? 'Looking for the reason…' : cfg.label || WhySettings.DEFAULTS.label;
    b.hidden = false; b.className = `${cfg.look}${cfg.iconOnly ? ' only' : ''}${busy ? ' busy' : ''}${ready ? ' ready' : cfg.hideButton ? ` away${ExtMenu.authoring() ? ' mine' : ''}` : ''}`; b.style.setProperty('--color', cfg.color); b.style.setProperty('--accent', cfg.accent);
    b.querySelector('span').textContent = text; b.setAttribute('aria-label', text); b.setAttribute('aria-busy', busy); b.title = cfg.hint || (cfg.iconOnly ? text : '');
    ExtFonts.use(cfg.fontFamily, fit); fit();
  }
  // the button fills its frame; the text gets smaller until it fits, and gives way to the icon when there is no room
  function fit () {
    if (!cfg) return; const b = $('open'); const h = Math.max(16, Math.min(64, $('app').clientHeight - 8)); const s = b.querySelector('span'); b.style.setProperty('--h', h + 'px'); s.hidden = cfg.iconOnly; if (cfg.iconOnly) return;
    const room = $('app').clientWidth - 8; let f = +cfg.textSize || Math.max(11, Math.min(20, h * 0.4)); b.style.fontSize = f + 'px';
    while (b.scrollWidth > room && f > 10) { f -= 0.5; b.style.fontSize = f + 'px'; } if (b.scrollWidth > room) s.hidden = true;
  }
  let timer = 0; function say (t) { const m = $('msg'); m.textContent = t; m.hidden = false; $('open').hidden = true; clearTimeout(timer); if (cfg) timer = setTimeout(() => { m.hidden = true; $('open').hidden = false; }, 8000); }
  const code = (e) => (tableau.ErrorCodes && e && e.errorCode) || ''; const closed = (e) => !!code(e) && code(e) === tableau.ErrorCodes.DialogClosedByUser; const already = (e) => !!code(e) && code(e) === tableau.ErrorCodes.DialogAlreadyOpen;
  const page = (name) => new URL(name + window.location.search, window.location.href).href;

  // ---- the parameter: where the cards leave their request
  const param = async () => (await dash().getParametersAsync()).find((p) => WhySettings.same(p.name, cfg.param)) || null;
  let heard = null; let unlisten = null;
  async function listen () {
    try {
      const p = await param(); if (!p || heard === p.name) return; if (unlisten) unlisten(); heard = p.name;
      unlisten = p.addEventListener(tableau.TableauEventType.ParameterChanged, async () => { try { const q = await param(); heardOf(String((q && q.currentValue.value) ?? '')); } catch (e) { /* the next click tries again */ } });
    } catch (e) { /* no parameters here */ }
  }
  function heardOf (text) {
    const r = WhyReader.request(text); if (!r || text === done || !r.at || Math.abs(Date.now() - r.at) > FRESH) return; // empty, handled, or left in the workbook
    done = text; answer(text);
  }
  // empty again: the data sheet lets its rows go, and the button on the card stops turning
  async function rest () { try { const p = await param(); if (p && String(p.currentValue.value ?? '') !== '') await p.changeValueAsync(''); } catch (e) { /* it only stays filled */ } }

  async function answer (text) {
    if (busy) return; busy = true; ready = null; draw(); let load;
    try { const g = WhySettings.guideOf(cfg); load = await WhyReader.read(dash(), cfg, g, text); const n = await daySheet(); if (n) load.days = await WhyReader.days(dash(), n, g, load); } catch (e) { load = { problem: String((e && e.message) || e) }; }
    busy = false; draw(); rest(); show(load);
  }
  async function show (load) {
    if (open) return; const o = { ...WhySettings.SIZES[cfg.windowSize] || WhySettings.SIZES.large }; if (tableau.DialogStyle) o.dialogStyle = tableau.DialogStyle.Modal; // on the page itself, so no pop-up window has to be allowed
    open = true; try { await tableau.extensions.ui.displayDialogAsync(page('window.html'), JSON.stringify(load), o); } catch (e) { if (!closed(e) && !already(e)) { ready = load; draw(); } } // the place does not let it open by itself: one click on this button does
    open = false;
  }
  async function click () {
    if (busy) return; if (ready) { const l = ready; ready = null; draw(); open = false; show(l); return; } open = false;
    busy = true; draw(); let text = ''; let problem = '';
    try {
      const p = await param(); if (!p) throw new Error(`param|${cfg.param}`); await listen();
      const m = WhyReader.month(await firstDates()); if (!m) throw new Error('short|');
      text = WhyReader.text({ card: '', ...m }, Date.now().toString(36)); done = text; await p.changeValueAsync(text);
    } catch (e) { problem = String((e && e.message) || e); }
    busy = false; if (problem) { draw(); show({ problem }); } else answer(text);
  }
  let found = ''; const daySheet = async () => { if (!cfg.datesSheet && !found) { try { await firstDates(); } catch (e) { /* no days, no line */ } } return cfg.datesSheet || found; };
  // the days that are in the data: from the sheet that was chosen, or the first one on the dashboard with a date
  async function firstDates () {
    if (cfg.datesSheet) return WhyReader.dates(dash(), cfg.datesSheet);
    for (const w of dash().worksheets) { if (WhySettings.same(w.name, cfg.dataSheet)) continue; try { const d = await WhyReader.dates(dash(), w.name); found = w.name; return d; } catch (e) { /* the next one */ } }
    throw new Error('nodate|');
  }
  async function openFormat () {
    let sheets = []; let params = []; try { sheets = dash().worksheets.map((w) => w.name); params = (await dash().getParametersAsync()).map((p) => p.name); } catch (e) { /* typed by hand */ }
    try { await tableau.extensions.ui.displayDialogAsync(page('format.html'), JSON.stringify({ defaults: WhySettings.DEFAULTS, ctx: { sheets, params } }), { width: 620, height: 680 }); } catch (e) { if (!closed(e)) console.error(e); }
    draw(); listen();
  }
  init();
})();
