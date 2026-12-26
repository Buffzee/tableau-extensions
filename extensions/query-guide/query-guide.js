/* Query Guide – Tableau Dashboard Extension
 * A small button for reviewers. A click opens a window that shows how every number on the dashboard is calculated.
 * Light by design: the button reads no data. The guide is loaded, and the numbers of its pictures are read (live.js), only when somebody opens it.
 */
/* global tableau, GuideSettings, GuideLive, ExtFonts, ExtMenu */
'use strict';

(function () {
  const $ = (id) => document.getElementById(id); let cfg = null; let busy = false;
  const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m8 7-5 5 5 5M16 7l5 5-5 5"/></svg>';

  async function init () {
    try { await tableau.extensions.initializeAsync({ configure: openFormat }); } catch (e) { say('Could not start the extension. ' + (e.message || e)); return; }
    try { tableau.extensions.settings.addEventListener(tableau.TableauEventType.SettingsChanged, draw); } catch (e) { /* n/a */ }
    $('open').querySelector('i').innerHTML = ICON; $('open').addEventListener('click', openGuide);
    ExtMenu.attach(() => [ExtMenu.authoring() && { label: 'Format Extension…', icon: 'format', action: openFormat }]);
    new ResizeObserver(fit).observe($('app')); draw();
  }
  function draw () {
    cfg = GuideSettings.read(tableau); const b = $('open'); const text = cfg.label || GuideSettings.DEFAULTS.label;
    b.hidden = false; b.className = `${cfg.look}${cfg.iconOnly ? ' only' : ''}`; b.style.setProperty('--color', cfg.color); b.style.setProperty('--accent', cfg.accent);
    b.querySelector('span').textContent = text; b.setAttribute('aria-label', text); b.title = cfg.hint || (cfg.iconOnly ? text : '');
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

  async function openGuide () {
    if (busy) return; busy = true; $('open').classList.add('busy'); let live = {}; let why = {}; try { ({ numbers: live, why } = await GuideLive.read(tableau.extensions.dashboardContent.dashboard, cfg.guide)); } catch (e) { console.error(e); } $('open').classList.remove('busy'); const o = { ...GuideSettings.SIZES[cfg.windowSize] || GuideSettings.SIZES.large };
    if (tableau.DialogStyle) o.dialogStyle = tableau.DialogStyle.Modal; // on the page itself, so no pop-up window has to be allowed
    try { await tableau.extensions.ui.displayDialogAsync(page('viewer.html'), JSON.stringify({ live, why }), o); } catch (e) { if (!closed(e)) say('The guide could not open. ' + (e.message || e)); }
    busy = false;
  }
  async function openFormat () {
    try { await tableau.extensions.ui.displayDialogAsync(page('format.html'), JSON.stringify({ defaults: GuideSettings.DEFAULTS }), { width: 620, height: 680 }); } catch (e) { if (!closed(e)) console.error(e); }
    draw();
  }
  init();
})();
