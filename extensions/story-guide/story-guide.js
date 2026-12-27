/* Story Guide – Tableau Dashboard Extension
 * A button on the dashboard. A click opens a window that tells a newcomer, with moving pictures, what the dashboard is about.
 * Light by design: the story is loaded only when somebody opens it. Only then, and only if a sheet is chosen for the
 * numbers of the story, that one sheet is read once. The name for the greeting comes from the same sheet, or from another one.
 */
/* global tableau, StorySettings, StoryNumbers, StoryViewer, ExtFonts, ExtMenu */
'use strict';

(function () {
  const $ = (id) => document.getElementById(id); const { memory } = StorySettings; let cfg = null; let busy = false;
  const PLAY = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M3.800 1.700 12 7 3.800 12.300Z" fill="currentColor"/></svg>';
  const langNow = () => { const l = StorySettings.langsOf(cfg); const m = memory.get('lang'); return l.includes(m) ? m : l[0]; };

  async function init () {
    try { await tableau.extensions.initializeAsync({ configure: openFormat }); } catch (e) { say('Could not start the extension. ' + (e.message || e)); return; }
    try { tableau.extensions.settings.addEventListener(tableau.TableauEventType.SettingsChanged, draw); } catch (e) { /* n/a */ }
    $('open').querySelector('i').innerHTML = PLAY; $('open').addEventListener('click', openStory);
    ExtMenu.attach(() => [ExtMenu.authoring() && { label: 'Format Extension…', icon: 'format', action: openFormat }]);
    new ResizeObserver(fit).observe($('app')); draw();
  }
  function draw () {
    cfg = StorySettings.read(tableau); const b = $('open'); const l = langNow(); const text = (l === 'ar' ? cfg.labelAr : cfg.label) || StorySettings.DEFAULTS[l === 'ar' ? 'labelAr' : 'label'];
    b.hidden = false; b.dir = l === 'ar' ? 'rtl' : 'ltr'; b.lang = l; b.className = `${cfg.look}${cfg.iconOnly ? ' only' : ''}${cfg.pulse && !memory.get('seen:' + StorySettings.idOf(cfg)) ? ' pulse' : ''}`;
    b.style.setProperty('--color', cfg.color); b.style.setProperty('--accent', cfg.accent); b.querySelector('span').textContent = text; b.setAttribute('aria-label', text); b.title = cfg.iconOnly ? text : '';
    ExtFonts.use(cfg.fontFamily, fit); fit();
  }
  // the button fills its frame; the text gets smaller until it fits, and gives way to the icon when there is no room
  function fit () {
    if (!cfg) return; const b = $('open'); const h = Math.max(16, Math.min(64, $('app').clientHeight - 8)); const s = b.querySelector('span'); b.style.setProperty('--h', h + 'px'); s.hidden = cfg.iconOnly; if (cfg.iconOnly) return;
    const room = $('app').clientWidth - 8; let f = +cfg.textSize || Math.max(11, Math.min(20, h * 0.4)); b.style.fontSize = f + 'px';
    while (b.scrollWidth > room && f > 10) { f -= 0.5; b.style.fontSize = f + 'px'; } if (b.scrollWidth > room) s.hidden = true;
  }
  let timer = 0; function say (t) { const m = $('msg'); m.textContent = t; m.hidden = false; $('open').hidden = true; clearTimeout(timer); if (cfg) timer = setTimeout(() => { m.hidden = true; $('open').hidden = false; }, 6000); }
  const closed = (e) => tableau.ErrorCodes && e && e.errorCode === tableau.ErrorCodes.DialogClosedByUser;
  const page = (name) => new URL(name + window.location.search, window.location.href).href;

  // { numbers, viewer }, and { problem, noName } when one is missing: a story with old numbers and a plain greeting is better than no story.
  // Tableau keeps one table for an extension, so the sheets are read one after the other, in 4 seconds at most.
  async function readSheets () {
    const dashboard = tableau.extensions.dashboardContent.dashboard; const end = Date.now() + 4000; const out = {}; const had = new Map(); const why = (e) => String(e.message || e);
    const table = (name) => { if (!had.has(name)) had.set(name, StoryNumbers.table(dashboard, name, end - Date.now())); return had.get(name); };
    if (cfg.liveSheet) try { const t = await table(cfg.liveSheet); out.numbers = StoryNumbers.sum(t.columns, t.rows, { part: cfg.livePart, value: cfg.liveValue }); } catch (e) { out.problem = why(e); console.warn('Story Guide uses the numbers written in the story:', out.problem); }
    const from = cfg.viewerFrom === 'none' || (cfg.chapters.length && !cfg.chapters.includes('hello')) ? '' : cfg.viewerFrom === 'sheet' ? cfg.viewerSheet : cfg.liveSheet;
    if (from) try { const said = StoryViewer.find(await table(from), cfg.viewerField); out.viewer = StoryViewer.name(said, cfg.viewerShow); if (!out.viewer) out.noName = 'the field holds no name of a person'; } catch (e) { out.noName = why(e); }
    return out;
  }
  async function openStory () {
    if (busy) return; busy = true; const o = { ...StorySettings.SIZES[cfg.windowSize] || StorySettings.SIZES.large };
    if (tableau.DialogStyle) o.dialogStyle = tableau.DialogStyle.Modal; // on the page itself, so no pop-up window has to be allowed
    try {
      memory.set('seen:' + StorySettings.idOf(cfg), '1'); $('open').classList.remove('pulse');
      $('open').classList.add('busy'); const live = await readSheets(); $('open').classList.remove('busy');
      await tableau.extensions.ui.displayDialogAsync(page('story.html'), JSON.stringify({ numbers: live.numbers, viewer: live.viewer }), o);
    } catch (e) { if (!closed(e)) say('The story could not open. ' + (e.message || e)); }
    busy = false; draw(); // the viewer may have changed the language
  }
  async function openFormat () {
    const ctx = { sheets: tableau.extensions.dashboardContent.dashboard.worksheets.map((w) => w.name), ...await readSheets() };
    try { await tableau.extensions.ui.displayDialogAsync(page('format.html'), JSON.stringify({ ctx, defaults: StorySettings.DEFAULTS }), { width: 620, height: 740 }); } catch (e) { if (!closed(e)) console.error(e); }
    draw();
  }
  init();
})();
