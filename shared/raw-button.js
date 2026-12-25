/* ⬇ on a card or a chart: asks for the rows behind its number.
 * The rows come from a sheet with the Raw Data Export extension on the same dashboard. An extension cannot read another
 * sheet, so the two talk through a text parameter of the workbook: set | from | to | a stamp that makes every click new | the number on show.
 * That sheet empties the parameter when the file is ready, which is how the button knows that it can stop turning.
 *
 *   RawButton.setup(worksheet, () => cfg)              cfg: rawBtn (on / off), rawParam (name of the parameter)
 *   RawButton.icon(set, label, text)                   → HTML of the button ('' when it is switched off); with text = a wider button with words
 *   RawButton.wire(el, set, () => ({ from, to, number }))      from, to = first and last day as UTC milliseconds, or nothing for all dates; number = what the card shows, to compare the file with; { not: 'why' } = no request, a message
 *   RawButton.isRequest(name)                          is this the parameter of the downloads, or of Why?
 */
/* global tableau */
(function () {
  'use strict';
  if (window.RawButton) return;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clean = (s) => String(s || '').replace(/[|\s]+/g, ' ').trim(); const iso = (t) => (t === undefined || t === null ? '' : new Date(t).toISOString().slice(0, 10));
  const DOWN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11"/><path d="m7 10.5 5 5 5-5"/><path d="M5 20h14"/></svg>';
  let sheet = null; let cfgOf = () => ({}); let busy = null; let guard = 0; const heard = new Set(); let tip = null; let tipTimer = 0;
  function css () {
    const s = document.createElement('style'); s.textContent = `
.ext-raw { flex: none; display: inline-grid; place-items: center; width: 24px; height: 24px; margin: -4px 0; padding: 0; border: 0; border-radius: 7px; background: none; color: var(--info-color, #6b6a66); font: inherit; cursor: pointer; }
.ext-raw svg { width: 15px; height: 15px; display: block; }
.info-tinted .ext-raw { color: var(--accent, #6b6a66); }
.ext-raw:hover { background: rgba(20, 27, 45, .08); color: #14171f; }
.ext-raw:focus { outline: none; } .ext-raw:focus-visible { box-shadow: 0 0 0 2px rgba(42, 120, 214, .5); }
.ext-raw.has-text { display: inline-flex; align-items: center; gap: 7px; width: auto; height: 34px; margin: 0; padding: 0 14px; border-radius: 9px; background: var(--accent, #14171f); color: #fff; font-weight: 700; white-space: nowrap; } .ext-raw.has-text:hover { background: var(--accent, #14171f); color: #fff; filter: brightness(.93); }
.ext-raw.is-busy { cursor: progress; } .ext-raw.is-busy svg { display: none; }
.ext-raw.is-busy::after { content: ""; width: 12px; height: 12px; border-radius: 50%; border: 2px solid rgba(20, 27, 45, .18); border-top-color: currentColor; animation: ext-raw-turn .8s linear infinite; }
@keyframes ext-raw-turn { to { transform: rotate(360deg); } }
.ext-raw-tip { position: fixed; z-index: 70; max-width: 260px; padding: 7px 10px; border-radius: 8px; background: #14171f; color: #fff; font: 12px/1.4 var(--font, Arial, sans-serif); pointer-events: none; } .ext-raw-tip[hidden] { display: none; }`;
    document.head.appendChild(s);
  }
  async function param () { const name = String(cfgOf().rawParam || 'Download Request').trim().toLowerCase(); const l = await sheet.getParametersAsync(); return l.find((p) => p.name.toLowerCase() === name) || null; }
  function listen (p) {
    if (heard.has(p.name)) return; heard.add(p.name);
    try { p.addEventListener(tableau.TableauEventType.ParameterChanged, async () => { if (!busy) return; try { const q = await param(); if (!q || String(q.currentValue.value ?? '') !== busy.value) rest(); } catch (e) { rest(); } }); } catch (e) { /* the guard below ends it */ }
  }
  function mark () { document.querySelectorAll('.ext-raw').forEach((b) => { const on = !!busy && b.dataset.set === busy.set; b.classList.toggle('is-busy', on); b.setAttribute('aria-busy', on); }); }
  function rest () { clearTimeout(guard); busy = null; mark(); }
  function say (el, text) {
    if (!tip) { tip = document.createElement('div'); tip.className = 'ext-raw-tip'; tip.setAttribute('role', 'status'); document.body.appendChild(tip); }
    tip.textContent = text; tip.hidden = false; const a = el.getBoundingClientRect(); const r = tip.getBoundingClientRect();
    tip.style.left = Math.max(4, Math.min(a.right - r.width, innerWidth - r.width - 4)) + 'px'; tip.style.top = (a.bottom + 6 + r.height > innerHeight ? Math.max(4, a.top - r.height - 6) : a.bottom + 6) + 'px';
    clearTimeout(tipTimer); tipTimer = setTimeout(() => { tip.hidden = true; }, 5000);
  }
  async function ask (el, set, range) {
    if (busy) return; const r = range || {}; if (r.not) { say(el, r.not); return; } const value = [set, iso(r.from), iso(r.to), Date.now().toString(36), Number.isInteger(r.number) ? r.number : ''].join('|');
    busy = { set, value }; mark(); guard = setTimeout(rest, 10 * 60000);
    try {
      const p = await param(); if (!p) { rest(); say(el, `The workbook has no parameter named "${cfgOf().rawParam || 'Download Request'}".`); return; }
      // one file at a time: a second request would take the rows away from the first
      const [, , , stamp] = String(p.currentValue.value ?? '').split('|'); if (stamp && Date.now() - parseInt(stamp, 36) < 3 * 60000) { rest(); say(el, 'Another download is still running. Please try again when it is ready.'); return; }
      listen(p); await p.changeValueAsync(value);
    } catch (e) { rest(); say(el, 'Tableau did not take the request: ' + (e.message || e)); }
  }
  function icon (set, label, text) {
    const s = clean(set); if (!cfgOf().rawBtn || !s) return ''; const on = !!busy && busy.set === s;
    return `<button type="button" class="ext-raw${text ? ' has-text' : ''}${on ? ' is-busy' : ''}" data-set="${esc(s)}" title="${esc(`Download the rows behind ${label || s}`)}" aria-label="${esc(`Download the rows behind ${label || s}`)}">${DOWN}${text ? `<span>${esc(text)}</span>` : ''}</button>`;
  }
  function wire (el, set, range) {
    const b = el && el.querySelector('.ext-raw'); if (!b) return;
    b.addEventListener('click', (e) => { e.stopPropagation(); ask(el.querySelector('.ext-raw') || b, clean(set), range && range()); });
    b.addEventListener('pointerdown', (e) => e.stopPropagation());
  }
  if (document.head) css(); else document.addEventListener('DOMContentLoaded', css);
  // the parameters of the downloads and of Why? (shared/why-button.js) change nothing on the other sheets: they need not read their data again
  const isRequest = (name) => [cfgOf().rawParam || 'Download Request', cfgOf().whyParam || 'Why Request'].some((n) => String(name).trim().toLowerCase() === String(n).trim().toLowerCase());
  window.RawButton = { setup: (w, c) => { sheet = w; cfgOf = c; }, icon, wire, isRequest };
})();
