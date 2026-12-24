// Puts text on the clipboard: copyText(text) → true when it is there.
// Inside Tableau the browser's clipboard can be refused, or never answer at all. So: 1. the copy command, at once, while the
// click still counts   2. the clipboard, for a second at most. If both fail the caller shows the text, selected.
(function () {
  'use strict';
  function command (text) {
    const el = document.activeElement; const own = !(el && el.tagName === 'TEXTAREA' && el.selectionEnd > el.selectionStart); let a = null; // the command needs a selection
    if (own) { a = document.createElement('textarea'); a.value = text; a.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; document.body.appendChild(a); a.focus({ preventScroll: true }); a.select(); }
    let took = false; const put = (e) => { e.clipboardData.setData('text/plain', text); e.preventDefault(); e.stopImmediatePropagation(); took = true; };
    document.addEventListener('copy', put, true); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* refused */ } document.removeEventListener('copy', put, true);
    if (own) { a.remove(); if (el && el.focus) el.focus({ preventScroll: true }); }
    return ok && took;
  }
  async function clipboard (text) {
    try { return await Promise.race([navigator.clipboard.writeText(text).then(() => true), new Promise((r) => { setTimeout(r, 1000, false); })]); } catch (e) { return false; }
  }
  window.copyText = async (text) => command(text) || clipboard(text);
})();
