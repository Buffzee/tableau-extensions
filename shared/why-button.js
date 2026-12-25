/* "Why?" beside a change: says whether the number still moves, and asks for the groups that made it go up or down.
 * The answer comes from the Why? extension on the same dashboard. An extension cannot open the data of another sheet, so the two
 * talk through a text parameter of the workbook: card | from | to | from before | to before | d (per day) or t (totals) | the number on show | a stamp | its days.
 * The Why? extension empties the parameter when it has the answer, which is how the button knows that it can stop turning.
 *
 *   WhyButton.setup(worksheet, () => cfg)          cfg: whyBtn (on / off), whyParam (name of the parameter)
 *   WhyButton.html(card, state)                    → HTML of the button ('' when it is switched off); state from WhyVerdict, or none: the button only says Why?
 *   WhyButton.wire(el, card, () => ({ now: [from, to], before: [from, to], daily, number, series }))      UTC milliseconds; series = [first day, numbers]
 */
/* global tableau */
(function () {
  'use strict';
  if (window.WhyButton) return;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); const clean = (s) => String(s || '').replace(/[|\s]+/g, ' ').trim(); const iso = (t) => new Date(t).toISOString().slice(0, 10);
  let sheet = null; let cfgOf = () => ({}); let busy = ''; let value = ''; let guard = 0; const heard = new Set(); let tip = null; let tipTimer = 0; const SAYS = { steady: 'Steady now', same: 'No real change', down: 'Falling. Why?', up: 'Rising. Why?', slowdown: 'Slowly falling. Why?', slowup: 'Slowly rising. Why?', few: 'Too early to say' }; const nameOf = () => String(cfgOf().whyParam || 'Why Request').trim();
  function css () {
    const s = document.createElement('style'); s.textContent = `
.ext-why { flex: none; display: inline-flex; align-items: center; gap: 5px; margin: 0; padding: .16em .7em; border: 0; border-radius: 99px; background: color-mix(in srgb, currentColor 13%, transparent); color: inherit; font: inherit; font-weight: 700; line-height: 1.35; white-space: nowrap; cursor: pointer; }
.ext-why:hover { background: color-mix(in srgb, currentColor 24%, transparent); }
button.ext-why.ext-why.v { background: #e9ecf2; color: #46526b; } button.ext-why.ext-why.v:hover { background: #dde1ea; } button.ext-why.ext-why.v-down, button.ext-why.ext-why.v-up, button.ext-why.ext-why.v-slowdown, button.ext-why.ext-why.v-slowup { background: #ffd98a; color: #5a3700; } button.ext-why.ext-why.v-down:hover, button.ext-why.ext-why.v-up:hover, button.ext-why.ext-why.v-slowdown:hover, button.ext-why.ext-why.v-slowup:hover { background: #ffcd66; } button.ext-why.ext-why.v-few { background: #fff; box-shadow: inset 0 0 0 1.5px #c5ccd8; }
.ext-why:focus { outline: none; } .ext-why:focus-visible { box-shadow: 0 0 0 2px rgba(42, 120, 214, .6); }
.ext-why.is-busy { cursor: progress; } .ext-why.is-busy::after { content: ""; width: .75em; height: .75em; border-radius: 50%; border: 2px solid color-mix(in srgb, currentColor 30%, transparent); border-top-color: currentColor; animation: ext-why-turn .8s linear infinite; }
@keyframes ext-why-turn { to { transform: rotate(360deg); } }
.ext-why-tip { position: fixed; z-index: 70; max-width: 260px; padding: 7px 10px; border-radius: 8px; background: #14171f; color: #fff; font: 12px/1.4 var(--font, Arial, sans-serif); pointer-events: none; } .ext-why-tip[hidden] { display: none; }`;
    document.head.appendChild(s);
  }
  const param = async () => (await sheet.getParametersAsync()).find((p) => p.name.trim().toLowerCase() === nameOf().toLowerCase()) || null;
  function listen (p) {
    if (heard.has(p.name)) return; heard.add(p.name);
    try { p.addEventListener(tableau.TableauEventType.ParameterChanged, async () => { if (!busy) return; try { const q = await param(); if (!q || String(q.currentValue.value ?? '') !== value) rest(); } catch (e) { rest(); } }); } catch (e) { /* the guard below ends it */ }
  }
  function mark () { document.querySelectorAll('.ext-why').forEach((b) => { const on = !!busy && b.dataset.card === busy; b.classList.toggle('is-busy', on); b.setAttribute('aria-busy', on); }); }
  function rest () { clearTimeout(guard); busy = ''; mark(); }
  function say (card, text) {
    const el = [...document.querySelectorAll('.ext-why')].find((b) => b.dataset.card === card); if (!el) return; if (!tip) { tip = document.createElement('div'); tip.className = 'ext-why-tip'; tip.setAttribute('role', 'status'); document.body.appendChild(tip); }
    tip.textContent = text; tip.hidden = false; const a = el.getBoundingClientRect(); const r = tip.getBoundingClientRect();
    tip.style.left = Math.max(4, Math.min(a.left, innerWidth - r.width - 4)) + 'px'; tip.style.top = (a.bottom + 6 + r.height > innerHeight ? Math.max(4, a.top - r.height - 6) : a.bottom + 6) + 'px'; clearTimeout(tipTimer); tipTimer = setTimeout(() => { tip.hidden = true; }, 6000);
  }
  async function ask (card, o) {
    if (busy || !o) return; busy = card; mark(); guard = setTimeout(() => { rest(); say(card, 'No answer. Is the Why? extension on this dashboard?'); }, 45000);
    value = [card, ...o.now.map(iso), ...o.before.map(iso), o.daily ? 'd' : 't', Number.isFinite(o.number) ? +o.number.toFixed(6) : '', Date.now().toString(36), ...(o.series ? [`${iso(o.series[0])}:${o.series[1].map((v) => +v.toFixed(2)).join()}`] : [])].join('|');
    try { const p = await param(); if (!p) { rest(); say(card, `The workbook has no parameter named "${nameOf()}".`); return; } listen(p); await p.changeValueAsync(value); } catch (e) { rest(); say(card, 'Tableau did not take the request: ' + (e.message || e)); }
  }
  function html (card, state) { const c = clean(card); if (!cfgOf().whyBtn || !c) return ''; const on = busy === c; const says = SAYS[state] || 'Why?'; return `<button type="button" class="ext-why${SAYS[state] ? ` v v-${state}` : ''}${on ? ' is-busy' : ''}" data-card="${esc(c)}" title="${esc(`Why did ${c} change?`)}" aria-label="${esc(`${says}${SAYS[state] ? '. ' : ' '}Why did ${c} change?`)}" aria-busy="${on}">${says}</button>`; }
  function wire (el, card, get) { const b = el && el.querySelector('.ext-why'); if (!b) return; b.addEventListener('click', (e) => { e.stopPropagation(); ask(clean(card), get()); }); b.addEventListener('pointerdown', (e) => e.stopPropagation()); }
  if (document.head) css(); else document.addEventListener('DOMContentLoaded', css);
  window.WhyButton = { setup: (w, c) => { sheet = w; cfgOf = c; }, html, wire };
})();
