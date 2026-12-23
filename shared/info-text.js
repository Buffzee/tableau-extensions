/* Info text: an ⓘ next to a title that explains the chart on hover, focus or tap.
 *   InfoText.icon(name, text)      → HTML of the ⓘ ('' when there is no text)
 *   InfoText.wire(el, name, text)  → makes the ⓘ inside el open its text
 *   InfoText.hide()
 *   InfoText.look(color, filled)   → the color of every ⓘ, and whether it is a full disc with a white i
 */
(function () {
  'use strict';
  if (window.InfoText) return;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clean = (t) => String(t || '').trim();
  const GRAY = '#6b6a66';
  let tip = null;
  function injectCss () {
    const s = document.createElement('style');
    s.textContent = `
.ext-info { flex: none; display: inline-grid; place-items: center; width: 1em; height: 1em; font-size: inherit; border-radius: 50%; color: var(--info-color, #6b6a66); cursor: help; position: relative; }
.ext-info::before { content: ""; position: absolute; inset: -5px; }
.ext-info svg { width: 100%; height: 100%; display: block; }
.ext-info:hover, .ext-info:focus-visible { filter: brightness(.7); }
.info-filled .ext-info circle:first-child { fill: currentColor; }
.info-filled .ext-info circle:nth-child(2) { fill: #fff; }
.info-filled .ext-info path { stroke: #fff; }
.ext-info:focus { outline: none; }
.ext-info:focus-visible { box-shadow: 0 0 0 2px rgba(42, 120, 214, .45); }
.ext-info-tip { position: fixed; z-index: 60; pointer-events: none; width: max-content; background: #fff; color: #52514e; border: 1px solid rgba(11,11,11,.10); border-radius: 8px; box-shadow: 0 6px 20px rgba(0,0,0,.12); padding: 8px 11px; font: 400 12px/1.45 var(--font, -apple-system, "Segoe UI", Roboto, Arial, sans-serif); white-space: pre-line; overflow-wrap: anywhere; }
.ext-info-tip[hidden] { display: none; }
.ext-info-tip b { display: block; color: #0b0b0b; margin-bottom: 3px; }`;
    document.head.appendChild(s);
  }
  // the standard gray is left to the page, so a dark look can keep its own light ⓘ
  function look (color, filled) {
    const r = document.documentElement; const own = /^#[0-9a-f]{6}$/i.test(color || '') && color.toLowerCase() !== GRAY;
    if (own) r.style.setProperty('--info-color', color); else r.style.removeProperty('--info-color');
    r.classList.toggle('info-filled', !!filled);
  }
  function hide () { if (tip) tip.hidden = true; }
  function icon (name, text) {
    if (!clean(text)) return '';
    return `<span class="ext-info" role="button" tabindex="0" aria-label="${esc(`About ${name}: ${clean(text)}`)}"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.6" fill="none" stroke="currentColor" stroke-width="1.3"/><circle cx="8" cy="4.9" r="0.95" fill="currentColor"/><path d="M8 7.3v4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></span>`;
  }
  // next to the ⓘ and always inside the sheet: a long text gets a wider box in a low sheet
  function show (ico, name, text) {
    if (!tip) { tip = document.createElement('div'); tip.className = 'ext-info-tip'; tip.setAttribute('role', 'tooltip'); document.body.appendChild(tip); }
    tip.innerHTML = `${name ? `<b dir="auto">${esc(name)}</b>` : ''}<span dir="auto" style="display:block">${esc(clean(text))}</span>`;
    tip.hidden = false; tip.style.left = '0px'; tip.style.top = '0px';
    const a = ico.getBoundingClientRect(); const vw = innerWidth; const vh = innerHeight; let r;
    for (const w of [320, 440, 580, vw - 8]) { tip.style.maxWidth = Math.min(w, vw - 8) + 'px'; r = tip.getBoundingClientRect(); if (r.height <= vh - 8) break; }
    let x = a.left - 10; let y = a.bottom + 6;
    if (y + r.height > vh - 4) y = a.top - r.height - 6;
    if (y < 4) { y = Math.max(4, vh - r.height - 4); x = a.right + 8 + r.width <= vw - 4 ? a.right + 8 : a.left - r.width - 8; }
    tip.style.left = Math.max(4, Math.min(x, vw - r.width - 4)) + 'px'; tip.style.top = y + 'px';
  }
  function wire (el, name, text) {
    const ico = el && el.querySelector('.ext-info'); if (!ico) return;
    const open = () => show(ico, name, text);
    ico.addEventListener('mouseenter', open); ico.addEventListener('focus', open);
    ico.addEventListener('mouseleave', hide); ico.addEventListener('blur', hide);
    ico.addEventListener('click', (e) => { e.stopPropagation(); open(); }); // touch screens; keeps a selection
    ico.addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(); });
  }
  if (document.head) injectCss(); else document.addEventListener('DOMContentLoaded', injectCss);
  window.InfoText = { icon, wire, hide, look };
})();
