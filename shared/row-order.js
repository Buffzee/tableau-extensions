/* RowOrder: put a row of a Format dialog straight in its place, by dragging its handle or by typing its position.
 * It works on every list that has rows (.col, .it, .mb, .kcard) with two arrow buttons (.mv, data-mv or data-move = -1 and 1):
 * the arrows give way to a handle and a number, and a move presses the arrow as often as needed. So the lists keep their own code.
 * Pointer events, no native drag and drop: that does not work in every Tableau window.
 */
(function () {
  'use strict';
  const ROW = '.col, .it, .mb, .kcard'; const UP = '.mv[data-mv="-1"], .mv[data-move="-1"]'; const DOWN = '.mv[data-mv="1"], .mv[data-move="1"]';
  const css = document.createElement('style');
  css.textContent = `.ro { display: inline-flex; align-items: center; gap: 3px; flex: none; } .ro ~ .mv { display: none; } .mb > .ro { grid-column: span 2; }
.ro-grip { width: 14px; height: 22px; flex: none; cursor: grab; touch-action: none; border-radius: 4px; color: #9aa1ae; background: radial-gradient(circle, currentColor 1.2px, transparent 1.5px) 1px 2px / 6px 6px; } .ro-grip:hover { color: #3a3f4b; }
.ro input.ro-n { box-sizing: border-box; width: 28px; height: 22px; padding: 0; font: inherit; font-size: 12px; text-align: center; border: 1px solid #d5d8df; border-radius: 5px; background: #fff; color: inherit; }
.ro input.ro-n:focus { outline: 2px solid #9db8ef; border-color: transparent; }
.ro-drag { opacity: .45; } .ro-above { box-shadow: 0 -2px 0 0 #2a78d6 !important; } .ro-below { box-shadow: 0 2px 0 0 #2a78d6 !important; } .ro-done { animation: ro-done 1.2s; } @keyframes ro-done { from { background-color: #dbe8fb; } }
@media (prefers-reduced-motion: reduce) { .ro-done { animation: none; background-color: #eef4fd; } }`;
  document.head.append(css);

  // the lists of the window: every parent of rows with arrows. A list is known by its place among them, because a move draws it again
  const rowOf = (el) => el.closest(ROW);
  function lists () { const by = new Map(); document.querySelectorAll(UP).forEach((b) => { const r = rowOf(b); if (!r) return; if (!by.has(r.parentElement)) by.set(r.parentElement, []); by.get(r.parentElement).push(r); }); return [...by.values()]; }
  const find = (row) => { const all = lists(); const l = all.findIndex((x) => x.includes(row)); return { l, i: l < 0 ? -1 : all[l].indexOf(row), rows: all[l] || [] }; };

  let busy = false;
  function move (row, to) {
    if (busy) return; const { l, i, rows } = find(row); if (i < 0) return; const goal = Math.max(0, Math.min(rows.length - 1, to)); let at = i;
    if (document.activeElement && document.activeElement.matches('.ro-n')) document.activeElement.blur(); busy = true;
    while (at !== goal) { const b = lists()[l][at].querySelector(at > goal ? UP : DOWN); if (!b || b.disabled) break; b.click(); at += at > goal ? -1 : 1; }
    busy = false; dress(); const now = lists()[l][at]; const n = now.querySelector('.ro-n'); n.focus({ preventScroll: true }); n.select(); now.scrollIntoView({ block: 'nearest' }); if (at !== i) { now.classList.add('ro-done'); setTimeout(() => now.classList.remove('ro-done'), 1300); }
  }

  function dress () {
    lists().forEach((rows) => rows.forEach((row, i) => {
      const up = row.querySelector(UP); let ro = up.parentElement.querySelector(':scope > .ro');
      if (!ro) {
        ro = document.createElement('span'); ro.className = 'ro'; ro.innerHTML = '<span class="ro-grip" title="Drag to its place"></span><input class="ro-n" type="text" inputmode="numeric" maxlength="3" title="Position: type a number and press Enter" aria-label="Position">'; up.before(ro);
        const n = ro.lastChild; const go = () => { const v = parseInt(n.value, 10); n.value = n.dataset.at; if (v > 0) move(row, v - 1); }; // back to its own number first: a redraw takes the box away, and that would count as a second change
        ['input', 'change', 'click'].forEach((t) => n.addEventListener(t, (e) => { e.stopPropagation(); if (t === 'change') go(); })); n.addEventListener('focus', () => n.select());
        n.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); go(); } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); move(row, +n.dataset.at - 1 + (e.key === 'ArrowUp' ? -1 : 1)); } });
        ro.firstChild.addEventListener('pointerdown', (e) => drag(e, row));
      }
      const t = String(i + 1); const n = ro.lastChild; if (n.dataset.at !== t) { n.dataset.at = t; n.value = t; }
    }));
  }

  function drag (e, row) {
    if (e.button > 0) return; e.preventDefault(); const grip = e.currentTarget; const { i, rows } = find(row); const seen = rows.filter((r) => r.offsetHeight); let y = e.clientY; let to = i; let frame = 0; let on = false;
    let box = row.parentElement; while (box && box !== document.body && !(box.scrollHeight > box.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentElement; box = box || document.scrollingElement;
    const clear = () => rows.forEach((r) => r.classList.remove('ro-above', 'ro-below'));
    const look = () => {
      clear(); let k = seen.findIndex((r) => { const b = r.getBoundingClientRect(); return y < b.top + b.height / 2; }); if (k < 0) k = seen.length; // the row goes before the k-th one on show
      const next = seen[k]; const j = next ? rows.indexOf(next) : rows.indexOf(seen[seen.length - 1]) + 1; to = j > i ? j - 1 : j; if (to !== i) (next ? next : seen[seen.length - 1]).classList.add(next ? 'ro-above' : 'ro-below');
    };
    const roll = () => { const b = box === document.body || box === document.scrollingElement ? { top: 0, bottom: innerHeight } : box.getBoundingClientRect(); const d = y < b.top + 36 ? -9 : y > b.bottom - 36 ? 9 : 0; if (d) { (box === document.body ? document.scrollingElement : box).scrollTop += d; look(); } frame = requestAnimationFrame(roll); };
    const go = (ev) => { y = ev.clientY; if (!on && Math.abs(y - e.clientY) < 4) return; if (!on) { on = true; row.classList.add('ro-drag'); document.body.style.cursor = 'grabbing'; roll(); } look(); };
    const end = (ev) => { removeEventListener('pointermove', go); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); removeEventListener('keydown', esc, true); cancelAnimationFrame(frame); clear(); row.classList.remove('ro-drag'); document.body.style.cursor = ''; if (on && ev && ev.type === 'pointerup' && to !== i) move(row, to); };
    const esc = (ev) => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); end(null); } };
    try { grip.setPointerCapture(e.pointerId); } catch (er) { /* the window listeners do */ } addEventListener('pointermove', go); addEventListener('pointerup', end); addEventListener('pointercancel', end); addEventListener('keydown', esc, true);
  }

  new MutationObserver(dress).observe(document.body, { childList: true, subtree: true }); dress();
})();
