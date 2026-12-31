/* Check it yourself: a window for reviewers. One case of the list, and a query for each number of its row, with the values of the case in it.
 * checks = { title, values: [{ key, col, label }], steps: [{ name, p, must, col, rule: [line], sql, from: [[table, fields]], only }] }
 * {{key}} in a query = the value with that key; day, time and limit come from the case itself. only = the group of customers that a query is for. col = the column on the screen that the query must match.
 * The queries come from the settings (a style code). Nothing is run here: a query is copied and run in the reader's own database tool.
 */
/* global copyText, tableau, ExtFonts */
'use strict';

(function () {
  const $ = (id) => document.getElementById(id); const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const COPY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>';
  let load = {}; let C = { steps: [] }; let rows = []; let at = 0; let step = 0; let filled = true; const row = () => rows[at]; const steps = () => C.steps.filter((s) => !s.only || !row() || !row().group || s.only.toLowerCase() === row().group.toLowerCase());
  const EMPTY = { day: 'YYYY-MM-DD', time: 'HH:MM:SS' }; const gap = (k) => EMPTY[k] || `PASTE_${k.toUpperCase()}_HERE`; const own = (k) => (filled && row() ? row().values[k] : '') || '';
  // a value stands inside quotes: a quote in it is doubled
  const text = (s) => s.replace(/\{\{(\w+)\}\}/g, (m, k) => (own(k) ? own(k).replace(/'/g, "''") : gap(k)));
  const KW = /(--[^\n]*)|('(?:[^']|'')*')|\b(WITH|AS|SELECT|DISTINCT|ON|FROM|WHERE|AND|OR|IS|NOT|EXISTS|NULL|TRUE|FALSE|IN|LEFT|INNER|CROSS|JOIN|LATERAL|GROUP|ORDER|BY|DESC|LIMIT|COUNT|SUM|MIN|MAX|LAG|FILTER|OVER|PARTITION|CASE|WHEN|THEN|ELSE|END|BETWEEN|LIKE|INTERVAL|DATE|TIMESTAMP|COALESCE|UPPER|AT|TIME|ZONE|UNION|ALL)\b/g;
  const marks = (s) => esc(s).replace(/\{\{(\w+)\}\}/g, (m, k) => (own(k) ? `<mark>${esc(own(k).replace(/'/g, "''"))}</mark>` : `<mark class="e">${esc(gap(k))}</mark>`));
  function paint (s) { let o = ''; let i = 0; for (const m of s.matchAll(KW)) { o += marks(s.slice(i, m.index)) + (m[1] ? `<i>${marks(m[0])}</i>` : m[2] ? marks(m[0]) : `<b>${esc(m[0])}</b>`); i = m.index + m[0].length; } return o + marks(s.slice(i)); }
  const label = (n) => (load.labels || {})[n] || n; const must = (s) => (row() && s.col ? row().must[s.col] : '');

  function head () {
    $('name').textContent = C.title || 'Check it yourself'; const r = row(); $('kind').hidden = !r; if (r) { $('kind').textContent = r.title; $('kind').className = r.k; } $('pick').hidden = !rows.length; $('prev').disabled = at === 0; $('next').disabled = at >= rows.length - 1; $('rows').value = String(at);
    $('vals').innerHTML = r ? (C.values || []).filter((v) => r.values[v.key]).map((v) => `<button type="button" data-copy="${esc(r.values[v.key])}" title="Copy"><small>${esc(v.label || label(v.col))}</small><code>${esc(r.values[v.key])}</code><i>${COPY}</i></button>`).join('') : '';
  }
  function draw () {
    const l = steps(); step = Math.min(step, l.length - 1); const s = l[step]; if (!s) { $('step').textContent = 'There are no queries yet.'; return; } const r = row(); const v = must(s);
    $('nav').innerHTML = l.map((q, i) => `<button type="button" data-step="${i}"${i === step ? ' aria-current="step"' : ''}><i>${i + 1}</i><span><b>${esc(q.name)}</b>${!r && q.only ? `<small>${esc(q.only)}</small>` : q.col ? `<small>${esc(label(q.col))}${r ? `: ${esc(must(q) || 'empty')}` : ''}</small>` : ''}</span></button>`).join('');
    $('step').innerHTML = `<h2>${esc(s.name)}</h2>${s.p ? `<p>${esc(s.p)}</p>` : ''}${s.must ? `<div class="must"><span>${esc(s.must)}</span>${filled && r && s.col ? `<b>${esc(v || 'empty')}</b>` : s.col ? `<span>the ${esc(label(s.col))} on the screen</span>` : ''}</div>` : ''}${(s.rule || []).length ? `<ul class="rule">${s.rule.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${filled && r && r.soon ? `<p class="soon">This day can still change, so the numbers can differ a little. ${esc(load.waitNote || '')}</p>` : ''}
      <div class="bar">${r ? `<div class="seg" role="group" aria-label="Values in the query"><button type="button" data-fill="1" aria-pressed="${filled}">With the values of this row</button><button type="button" data-fill="" aria-pressed="${!filled}">Empty, for any other</button></div>` : ''}<button type="button" id="copy">${COPY}<span>Copy the query</span></button></div><pre id="sql">${paint(s.sql)}</pre>
      ${(s.from || []).length ? `<div class="src"><h3>Where it comes from</h3><ul>${s.from.map(([t, f]) => `<li><code>${esc(t)}</code>${f ? ` <span>${esc(f)}</span>` : ''}</li>`).join('')}</ul></div>` : ''}`; $('step').scrollTop = 0;
  }
  const go = (i) => { at = Math.max(0, Math.min(rows.length - 1, i)); head(); draw(); };
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (b.id === 'x') { try { tableau.extensions.ui.closeDialog(''); } catch (x) { /* the preview */ } } else if (b.id === 'prev') go(at - 1); else if (b.id === 'next') go(at + 1); else if (d.step) { step = +d.step; draw(); $('nav').children[step].focus(); } else if (d.fill !== undefined) { filled = !!d.fill; draw(); $('step').querySelector(`[data-fill="${d.fill}"]`).focus(); } else if (d.copy) { if (await copyText(d.copy)) { b.classList.add('ok'); setTimeout(() => b.classList.remove('ok'), 1200); } } else if (b.id === 'copy') {
      const ok = await copyText(text(steps()[step].sql)); const n = getSelection(); if (!ok) { const g = document.createRange(); g.selectNodeContents($('sql')); n.removeAllRanges(); n.addRange(g); } const l = b.querySelector('span'); l.textContent = ok ? 'Copied' : 'Selected: press Ctrl + C'; setTimeout(() => { l.textContent = 'Copy the query'; }, 2200);
    }
  });
  tableau.extensions.initializeDialogAsync().then((s) => {
    load = JSON.parse(s || '{}'); C = load.checks || C; rows = load.rows || []; filled = rows.length > 0; const r = document.documentElement.style; Object.entries(load.colors || {}).forEach(([k, v]) => r.setProperty('--' + k, v)); if (load.font) ExtFonts.use(load.font);
    $('rows').innerHTML = rows.map((x, i) => `<option value="${i}">${esc(`${i + 1} of ${rows.length}:  ${x.day} ${x.time.replace(/:\d\d$/, '')}  ·  …${String(x.who).slice(-6)}`)}</option>`).join(''); $('rows').addEventListener('change', () => go(+$('rows').value)); head(); draw();
  });
})();
