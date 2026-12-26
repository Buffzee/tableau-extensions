/* The window of the Query Guide: a picture of the dashboard, and a page for every card with its query.
 * What a guide is made of is described in sample.js. Every text of a guide is shown as text, never as HTML.
 */
/* global tableau, GuideSettings, GuideSample, GuidePictures, ExtFonts */
(async function () {
  'use strict';
  let live = {}; let why = {}; try { const sent = await tableau.extensions.initializeDialogAsync(); try { const o = JSON.parse(sent); live = o.live || {}; why = o.why || {}; } catch (e) { /* no numbers */ } } catch (e) { document.body.textContent = 'Could not open the guide: ' + (e.message || e); return; }
  const { esc, draw: picture, kind } = GuidePictures; const { memory } = GuideSettings; const $ = (id) => document.getElementById(id); const all = (q) => [...document.querySelectorAll(q)];
  const cfg = GuideSettings.read(tableau); ExtFonts.use(cfg.fontFamily); const G = (cfg.guide.cards || []).length ? cfg.guide : GuideSample; /* no written number stays beside a live one */ const look = ({ kind, title, sub, color }) => ({ kind, title, sub, color }); const CARDS = G.cards.map((c) => (live[c.id] ? { ...c, picture: { ...look(c.picture), ...live[c.id] } } : c)); const isLive = (c) => !!live[c.id]; const PERIODS = G.periods || {};
  const KEY = 'checked:' + (G.id || G.title); const done = new Set(memory.get(KEY) || []); let cur = -1; let v = 0; let easy = true; let day = ''; let word = ''; let period = G.period || Object.keys(PERIODS)[0];

  // ---- the query
  const KW = /(--[^\n]*)|('[^']*'|"[^"]*")|\b(WITH|AS|SELECT|DISTINCT|ON|FROM|WHERE|AND|OR|IS|NOT|EXISTS|NULL|TRUE|FALSE|IN|LEFT|INNER|JOIN|LATERAL|GROUP|ORDER|HAVING|BY|DESC|LIMIT|COUNT|SUM|AVG|MIN|MAX|ROUND|FILTER|OVER|PARTITION|CASE|WHEN|THEN|ELSE|END|BETWEEN|ILIKE|LIKE|INTERVAL|DATE|CURRENT_DATE|EXTRACT|DOW|EPOCH|COALESCE|NULLIF|AT|TIME|ZONE|UNION|ALL|VALUES|MATERIALIZED)\b|\b(\d[\d.]*)\b/g;
  function paint (s) { let o = ''; let i = 0; for (const m of s.matchAll(KW)) { o += esc(s.slice(i, m.index)) + `<span class="${m[1] ? 'cm' : m[2] ? 'st' : m[3] ? 'kw' : 'nu'}">${esc(m[0])}</span>`; i = m.index + m[0].length; } return o + esc(s.slice(i)); }
  const fill = (s, periods) => { const t = (s || '').replaceAll('{PERIOD}', periods[period] || ''); return day ? t.replaceAll('CURRENT_DATE', `DATE '${day}'`) : t; };
  const query = () => CARDS[cur].queries[v]; const base = (q) => (typeof q.base === 'number' ? G.bases[q.base] : q.base || '');
  // two ways to the same number: a simple SELECT, or the full query with the steps of the dashboard. Both run by themselves
  const simple = () => easy && !!query().simple; const head = () => (simple() ? '' : fill(base(query()), PERIODS)); const tail = () => (simple() ? fill(query().simple, G.simplePeriods || PERIODS) : fill(query().own, PERIODS));
  const text = () => (head() ? head() + '\n' : '') + tail();
  const words = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>');
  // Copying must not depend on one way: inside Tableau the clipboard of the browser can be refused, or never answer at all.
  // 1. the copy command, at once, while the click still counts   2. the clipboard, for a second at most
  // The query stays selected on the screen either way, so Ctrl + C works too, and it can be saved as a file.
  const wait = (ms) => new Promise((r) => { setTimeout(r, ms, false); });
  function mark ([from, to]) { const r = document.createRange(); r.setStartBefore(from); r.setEndAfter(to); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
  function command (t) {
    let took = false; const put = (e) => { e.clipboardData.setData('text/plain', t); e.preventDefault(); took = true; };
    document.addEventListener('copy', put, true); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* refused */ } document.removeEventListener('copy', put, true); return ok && took;
  }
  async function clipboard (t) { try { return await Promise.race([navigator.clipboard.writeText(t).then(() => true), wait(1000)]); } catch (e) { return false; } }
  async function copy (b, t, parts) {
    const said = b.parentElement.querySelector('.said'); mark(parts); const ok = command(t) || await clipboard(t); if (!b.isConnected) return;
    said.hidden = false; said.className = `said ${ok ? 'ok' : 'no'}`; said.innerHTML = ok ? '<b>Copied.</b> If nothing is pasted, the query is still selected below: press <b>Ctrl + C</b> (<b>⌘ C</b> on a Mac).' : '<b>This window does not allow the button to copy.</b> The query is selected below: press <b>Ctrl + C</b> (<b>⌘ C</b> on a Mac), or use <b>Save as file</b>.';
    b.textContent = ok ? 'Copied ✓' : 'Copy query'; clearTimeout(b.timer); b.timer = setTimeout(() => { b.textContent = 'Copy query'; }, 2500);
  }
  function save (name, t) { const url = URL.createObjectURL(new Blob([t + '\n'], { type: 'text/plain' })); const a = document.createElement('a'); a.href = url; a.download = name + '.sql'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000); }
  const BUTTONS = (d) => `<button type="button" class="btn file" ${d}="file">Save as file</button><button type="button" class="btn main" ${d}="copy">Copy query</button><p class="said" role="status" hidden></p>`;

  // ---- first page: the picture of the dashboard
  const li = (a) => (a || []).map((x) => `<li>${esc(x)}</li>`).join('');
  const tile = (id) => { const c = CARDS.find((x) => x.id === id); return c ? `<button type="button" class="c k-${kind(c)}${done.has(id) ? ' done' : ''}" data-id="${esc(id)}" aria-label="${esc(c.title)}">${picture(c)}</button>` : ''; };
  const row = (x) => (Array.isArray(x) ? `<div class="row n${x.length}">${x.map(tile).join('')}</div>` : tile(x));
  // for the author: what to fix when a number could not be read
  const lost = () => { const l = CARDS.filter((c) => why[c.id]); return l.length ? `<details class="lost"><summary>${l.length} ${l.length === 1 ? 'card has' : 'cards have'} no number here. Why?</summary><ul>${l.map((c) => `<li><b>${esc(c.title)}</b> ${esc(why[c.id])}</li>`).join('')}</ul></details>` : ''; };
  function home () {
    cur = -1; document.body.className = 'home';
    $('page').innerHTML = `<div class="map">${G.layout.map((band) => `<div class="band" style="grid-template-columns:${band.map((l) => `minmax(0,${+l.width || 1}fr)`).join(' ')}">${band.map((l) => `<div class="col">${l.items.map(row).join('')}</div>`).join('')}</div>`).join('')}</div><p class="cap">${esc((CARDS.some(isLive) ? G.liveCaption : '') || G.caption || '')}</p>${lost()}
      ${G.record ? `<section class="proof"><h2>${esc(G.record.title)}</h2><ul>${li(G.record.lines)}</ul>${(G.record.open || []).length ? `<ul class="todo">${li(G.record.open)}</ul>` : ''}</section>` : ''}
      ${(G.checks || []).length ? `<section><h2>Check the whole screen</h2>${G.checks.map((x, i) => `<details><summary>${esc(x.title)}</summary><div class="in"><p>${esc(x.text)}</p>${BUTTONS(`data-n="${i}" data-check`)}</div><pre>${paint(x.sql)}</pre></details>`).join('')}</section>` : ''}`;
    bar(); search(); scrollTo(0, 0);
  }

  // ---- the bar on top, on every page
  function bar () {
    const n = CARDS.filter((c) => done.has(c.id)).length;
    $('bar').innerHTML = `${cur < 0 ? `<div class="name"><h1>${esc(G.title)}</h1><p>${esc(G.intro || '')}</p></div>` : '<button type="button" class="btn" data-go="home">← All cards</button><div class="name"></div>'}
      <span class="count" title="Your own ticks, kept in this browser only"><i style="--p:${n / CARDS.length * 100}%"></i>${n} of ${CARDS.length} checked${n && cur < 0 ? ' <button type="button" class="link" data-go="clear">Clear</button>' : ''}</span>
      ${cur < 0 ? `<div class="find"><input id="find" type="search" placeholder="Find a card, table or field" aria-label="Find a card, table or field" autocomplete="off" value="${esc(word)}"><span id="hits" role="status"></span></div>` : '<button type="button" class="btn" data-go="prev" aria-label="Previous card">←</button><button type="button" class="btn" data-go="next" aria-label="Next card">→</button>'}
      <button type="button" class="btn x" data-go="close" aria-label="Close">✕</button>`;
  }
  const hay = CARDS.map((c) => [c.title, c.what, c.sheet, ...(c.how || []), ...(c.notes || []), ...c.queries.flatMap((q) => [q.name, q.own, q.simple || '', ...Object.keys(q.reads), ...Object.values(q.reads).flat()])].join(' ').toLowerCase());
  function search () {
    const s = word.trim().toLowerCase(); let k = 0; CARDS.forEach((c, i) => { const hit = !s || hay[i].includes(s); k += hit; all('.map [data-id]').filter((a) => a.dataset.id === c.id).forEach((a) => a.classList.toggle('off', !hit)); });
    if ($('hits')) $('hits').textContent = !s ? '' : k ? `${k} of ${CARDS.length} use it` : 'Nothing found';
  }

  // ---- the page of one card
  const list = (t, a) => ((a || []).length ? `<div><h3>${t}</h3><ul>${li(a)}</ul></div>` : '');
  function card (i) {
    cur = i; v = 0; document.body.className = 'one'; const c = CARDS[i]; const many = c.queries.length > 1; let g = '';
    $('page').innerHTML = `<nav aria-label="Cards">${CARDS.map((x) => `${x.group !== g ? `<b>${esc(g = x.group)}</b>` : ''}<button type="button" data-id="${esc(x.id)}" class="${done.has(x.id) ? 'done' : ''}"${x === c ? ' aria-current="true"' : ''}>${esc(x.title)}</button>`).join('')}</nav>
      <article><div class="head"><div><h2>${esc(c.title)}</h2><p>${esc(c.what)}</p></div><button type="button" class="btn tick" data-go="tick" aria-pressed="${done.has(c.id)}"></button></div>
      ${c.proof ? `<p class="match">${esc(c.proof)}</p>` : ''}
      <div class="split2"><div><div class="pic"><div class="c k-${kind(c)}">${picture(c)}</div></div><p class="cap">${esc((isLive(c) ? G.liveNote : '') || G.pictureNote || '')}</p><h3>How it is calculated</h3><ol>${li(c.how)}</ol></div>
      <div class="sql">${c.queries.some((q) => q.simple) ? '<div class="ways" role="group" aria-label="Kind of query"><button type="button" data-way="1">Simple query</button><button type="button" data-way="">Full query</button></div>' : ''}<div class="ctl">${many && !c.select ? `<div class="tabs" role="group" aria-label="Part of the card">${c.queries.map((q, n) => `<button type="button" data-tab="${n}">${esc(q.name)}</button>`).join('')}</div>` : ''}${c.select ? `<label>${esc(c.select)}<select id="pick">${c.queries.map((q, n) => `<option value="${n}">${esc(q.name)}</option>`).join('')}</select></label>` : ''}${c.period ? `<label>${esc(G.periodName || 'Period')}<select id="period">${Object.keys(PERIODS).map((p) => `<option${p === period ? ' selected' : ''}>${esc(p)}</option>`).join('')}</select></label>` : ''}${G.day ? `<label>${esc(G.day.label)}<input id="day" type="date" min="${esc(G.day.min || '')}" value="${day}"></label>` : ''}${BUTTONS('data-go')}<p id="old" hidden>${esc((G.day || {}).note || '')}</p></div>
      <p class="runs" id="runs"></p><pre id="base" hidden></pre><pre class="own" id="own"></pre></div></div>
      ${c.rules ? `<section><h3>${esc(c.rulesTitle || 'What each one means')}</h3><dl class="rules">${c.rules.map((r) => `<dt>${esc(r[0])}</dt><dd>${esc(r[1])}${r[2] ? `<br><code>${esc(r[2])}</code>` : ''}</dd>`).join('')}</dl></section>` : ''}
      <section><h3>Where it comes from</h3><div class="src" id="src"></div></section><section class="pair">${list('It must match', c.ties)}${list('Good to know', c.notes)}</section>${c.sheet ? `<p class="cap">Sheet in Tableau: ${esc(c.sheet)}</p>` : ''}</article>`;
    bar(); ticks(); sql(); scrollTo(0, 0); const a = $('page').querySelector('nav [aria-current]'); if (a) a.scrollIntoView({ block: 'nearest' });
  }
  function sql () {
    const q = query(); $('own').innerHTML = paint(tail()); $('base').innerHTML = paint(head()); $('base').hidden = !head(); $('old').hidden = !day;
    document.querySelector('.ctl .said').hidden = true; $('runs').innerHTML = `<b>Runs by itself.</b> ${words(simple() ? q.simpleNote || G.simpleNote || '' : q.say || G.baseNote || '')}`; all('[data-way]').forEach((b) => { b.setAttribute('aria-pressed', !!b.dataset.way === simple()); b.disabled = !!b.dataset.way && !q.simple; });
    all('[data-tab]').forEach((b, i) => b.setAttribute('aria-pressed', i === v)); if ($('pick')) $('pick').value = v;
    $('src').innerHTML = Object.entries(q.reads).map(([t, f2]) => `<div><h4><code>${esc(t)}</code></h4><dl>${f2.map((x) => `<dt><code>${esc(x)}</code></dt><dd>${esc(((G.fields || {})[t] || {})[x] || '')}</dd>`).join('')}</dl></div>`).join('');
  }
  function ticks () { const b = document.querySelector('.tick'); const on = done.has(CARDS[cur].id); b.setAttribute('aria-pressed', on); b.textContent = on ? '✓ Checked' : 'Mark as checked'; all('nav [data-id]').forEach((a) => a.classList.toggle('done', done.has(a.dataset.id))); }

  // ---- clicks and keys
  const step = (n) => card((cur + n + CARDS.length) % CARDS.length); const close = () => tableau.extensions.ui.closeDialog('done');
  const GO = {
    home, close, prev: () => step(-1), next: () => step(1), clear: () => { done.clear(); memory.set(KEY, []); home(); },
    copy: (b) => copy(b, text(), [$('base'), $('own')]), file: () => save(`${CARDS[cur].id}-${query().name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, text()),
    tick: () => { const { id } = CARDS[cur]; if (done.has(id)) done.delete(id); else done.add(id); memory.set(KEY, [...done]); bar(); ticks(); }
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.id) card(CARDS.findIndex((c) => c.id === d.id)); else if (d.tab) { v = +d.tab; sql(); } else if ('way' in d) { easy = !!d.way; sql(); } else if (d.check) { const x = G.checks[+d.n]; const p = b.closest('details').lastElementChild; if (d.check === 'copy') copy(b, x.sql, [p, p]); else save(`check-${+d.n + 1}`, x.sql); } else if (d.go) GO[d.go](b);
  });
  document.addEventListener('input', (e) => {
    const { id, value } = e.target; if (id === 'find') { word = value; search(); } else if (id === 'pick') { v = +value; sql(); } else if (id === 'period') { period = value; sql(); } else if (id === 'day') { day = /^\d{4}-\d\d-\d\d$/.test(value) ? value : ''; sql(); }
  });
  document.addEventListener('keydown', (e) => { if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; if (e.key === 'Escape') { if (cur < 0) close(); else home(); } else if (cur >= 0 && e.key === 'ArrowRight') step(1); else if (cur >= 0 && e.key === 'ArrowLeft') step(-1); });
  home();
})();
