/* The guide of Limit Watch: a window that explains the check. Its texts come from the settings (a style code), the numbers from the sheet that opened it.
 * A guide = { title, lead, pages: [{ name, h, lead, blocks: [block] }] }, or { en: guide, ar: guide } for two languages. Every text is shown as text, never as HTML.
 * Blocks:  day { h, p, unit, cap, max, capName, maxName, steps: [[time, what, amount]], end }     two { yes: { h, items: [[name, note]] }, no: { … } }
 *          words { items: [[word, meaning, example]] }     cases { ours, own, limit, items: [[title, text, ours, own, limit]] }
 *          split { of, line, foot, soon, none, cards: [{ tone, h, p, items: [[name, note, group]] }], other }: one day split into what was checked (tone ok), what still could be (cap)
 *                and what has no limit (calm). A group is the name on the rows Not checked. {n} in a note = its customers. Without such rows the cards show no numbers
 *          pick { items: [[what, amount, 1 when it counts]], total }: a small sum of what counts
 *          screen { items: [[title, text]] }     cards { items: [[title, text]] }     live { h, items: [[key, label, note]] }     note { p }
 */
/* global tableau, ExtFonts */
'use strict';

(function () {
  const $ = (id) => document.getElementById(id); const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const N = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }); let load = {}; let lang = 'en'; let at = 0; let day = 0;
  const S = (p, w = 2.2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`; const YES = S('<path d="m5.500 12.500 4.200 4.200 9-9.400"/>', 3); const NO = S('<path d="m7 7 10 10M17 7 7 17"/>', 3); const WAIT = S('<path d="M12 7v5.500l3.500 2"/>', 3);
  const big = (v) => { const a = Math.abs(v); return (v < 0 ? '−' : '') + (a >= 9.9995e8 ? (a / 1e9).toFixed(2) + 'B' : a >= 1e6 ? (a / 1e6).toFixed(1) + 'M' : N.format(Math.round(a))); };
  const guide = () => { const g = load.guide || {}; return g.pages ? g : g[lang] || g.en || g.ar || { pages: [] }; }; const both = () => load.guide && load.guide.en && load.guide.ar;
  const pct = (v, top) => Math.min(100, v / top * 100).toFixed(2) + '%';

  const DRAW = {
    day (b) {
      const top = b.max * 1.22; let sum = 0; const mark = (v, k, n) => (v ? `<i class="mk ${k}" style="inset-inline-start:${pct(v, top)}">${n ? `<b>${esc(n)}<small>${N.format(v)}</small></b>` : ''}</i>` : '');
      return `<div class="day"><div class="r hd"><span></span><span></span><span></span><span class="tr">${mark(b.cap, 'c', b.capName)}${mark(b.max, 'm', b.maxName)}</span><span></span></div>${b.steps.map(([t, w, a], i) => { const was = sum; sum += a; const k = sum > b.max ? 'red' : b.cap && sum > b.cap ? 'amber' : ''; return `<div class="r ${k}" style="--i:${i}"><span>${esc(t)}</span><span>${esc(w)}</span><span class="n"><bdi dir="ltr">+ ${N.format(a)}</bdi></span><span class="tr"><u style="width:${pct(was, top)}"></u><em style="inset-inline-start:${pct(was, top)};width:${pct(a, top)}"></em>${mark(b.cap, 'c')}${mark(b.max, 'm')}</span><span class="n s">${N.format(sum)}</span></div>`; }).join('')}${b.end ? `<p class="end">${esc(b.end)}</p>` : ''}</div>`;
    },
    two (b) { const col = (x, k, ic) => `<div class="col ${k}"><h3>${esc(x.h)}</h3><ul>${x.items.map(([n, t]) => `<li><i>${ic}</i><div><b>${esc(n)}</b>${t ? `<span>${esc(t)}</span>` : ''}</div></li>`).join('')}</ul></div>`; return `<div class="two">${col(b.yes, 'yes', YES)}${col(b.no, 'no', NO)}</div>`; },
    words (b) { return `<dl class="words">${b.items.map(([w, m, e]) => `<div><dt>${esc(w)}</dt><dd>${esc(m)}${e ? `<small>${esc(e)}</small>` : ''}</dd></div>`).join('')}</dl>`; },
    cases (b) {
      return `<div class="cases">${b.items.map(([h, t, ours, own, limit]) => { const top = Math.max(ours, own, limit) * 1.12; const row = (n, v, k) => `<div class="bar"><span>${esc(n)}</span><span class="tr"><u class="${k}" style="width:${pct(v, top)}"></u><i class="mk m" style="inset-inline-start:${pct(limit, top)}"></i></span><b class="${v > limit ? 'over' : ''}">${N.format(v)}</b></div>`; return `<section><h3>${esc(h)}</h3><p>${esc(t)}</p>${ours ? row(b.ours, ours, ours > limit ? 'red' : '') + row(b.own, own, own > limit ? 'red' : '') + `<small class="lim">${esc(b.limit)} ${N.format(limit)}</small>` : ''}</section>`; }).join('')}</div>`;
    },
    screen (b) { const z = [[0, 0, 62, 13], [0, 16, 54, 42], [56, 16, 44, 42], [0, 61, 100, 39]]; return `<div class="scr"><div class="map" aria-hidden="true">${z.map(([x, y, w, h], i) => `<i style="left:${x}%;top:${y}%;width:${w}%;height:${h}%"><b>${i + 1}</b></i>`).join('')}</div><ol>${b.items.map(([h, t]) => `<li><b>${esc(h)}</b><span>${esc(t)}</span></li>`).join('')}</ol></div>`; },
    cards (b) { return `<div class="cards">${b.items.map(([h, t]) => `<section><h3>${esc(h)}</h3><p>${esc(t)}</p></section>`).join('')}</div>`; },
    live (b) { const l = b.items.filter(([k]) => load.live && load.live[k] !== undefined && load.live[k] !== null); return l.length ? `<div class="live">${l.map(([k, n, t]) => `<div><b>${esc(typeof load.live[k] === 'number' ? N.format(load.live[k]) : load.live[k])}</b><span>${esc(n)}</span>${t ? `<small>${esc(t)}</small>` : ''}</div>`).join('')}</div>` : ''; },
    pick (b) { return `<div class="pick">${b.items.map(([w, a, on]) => `<div class="${on ? 'on' : ''}"><span>${esc(w)}</span><b>${N.format(a)}</b></div>`).join('')}<div class="sum"><span>${esc(b.total)}</span><b>${N.format(b.items.reduce((s, x) => s + (x[2] ? x[1] : 0), 0))}</b></div></div>`; },
    split (b) {
      const l = load.split || []; const d0 = l[day]; const x = d0 && Object.keys(d0.out).length ? d0 : null; const got = x ? x.out : {}; /* no such rows: not added up yet, and the cards show no numbers */ const known = new Set(b.cards.flatMap((c) => c.items.map((i) => i[2]).filter(Boolean))); const rest = Object.keys(got).filter((n) => !known.has(n)); const val = (n) => (got[n] ? got[n][0] : 0); const num = (v) => `<bdi dir="ltr">${esc(big(v))}</bdi>`;
      const items = (c, i) => (i === b.cards.length - 1 ? [...c.items, ...rest.map((n) => [n, '', n])] : c.items); const sum = (c, i) => (c.tone === 'ok' ? x.v : items(c, i).reduce((s, q) => s + (q[2] ? val(q[2]) : 0), 0)); const sums = x ? b.cards.map(sum) : [];
      const note = (t, g) => { const k = got[g] ? got[g][1] : x ? 0 : null; return !/\{n\}/.test(t) ? t : k || k === 0 ? t.replace('{n}', N.format(k)) : t.replace(/\s*[^.]*\{n\}[^.]*\.?/, ''); };
      const card = (c, i) => `<section class="${c.tone}"><header><i>${{ ok: YES, cap: WAIT }[c.tone] || NO}</i><h3>${esc(c.h)}</h3>${x ? `<b>${num(sums[i])}</b>` : ''}</header><p>${esc(c.p)}</p><ul>${items(c, i).map(([n, t, g]) => `<li><div><b>${esc(n)}</b>${t && note(t, g) ? `<span>${esc(note(t, g))}</span>` : ''}</div>${x && g ? `<em>${num(val(g))}</em>` : ''}</li>`).join('')}</ul></section>`;
      const ar = lang === 'ar'; let when = ''; if (d0) {
        const step = (d, t, s) => `<button type="button" data-step="${d}" ${l[day + d] ? '' : 'disabled'} aria-label="${t}">${s}</button>`; const name = new Intl.DateTimeFormat(ar ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(d0.day + 'T00:00:00Z'));
        when = `<span class="when">${step(-1, ar ? 'اليوم السابق' : 'Day before', '‹')}<span>${esc(name)}${d0.soon && b.soon ? `<small>${esc(b.soon)}</small>` : ''}</span>${step(1, ar ? 'اليوم التالي' : 'Day after', '›')}</span>`;
      }
      let hero = d0 ? `<div class="hero"><div><div class="top"><b>${esc(b.none || (ar ? 'لم نجمع هذا اليوم بعد' : 'This day is not added up yet'))}</b>${when}</div></div></div>` : ''; if (x) {
        const ok = Math.max(0, x.v); const open = Math.max(0, b.cards.reduce((s, c, i) => s + (c.tone === 'cap' ? sums[i] : 0), 0)); const all = ok + open; const p = all ? ok / all * 100 : 100; const say = p > 0 && p < 1 ? '<1%' : p > 99 && p < 100 ? '>99%' : Math.round(p) + '%';
        hero = `<div class="hero"><strong><bdi dir="ltr">${esc(say)}</bdi></strong><div><div class="top"><b>${esc(b.of)}</b>${when}</div><p>${esc(b.line).replace('{a}', num(x.v)).replace('{b}', num(x.v + b.cards.reduce((s, c, i) => s + (c.tone === 'cap' ? sums[i] : 0), 0)))}</p><div class="one" aria-hidden="true">${[[p, 'ok'], [100 - p, 'cap']].filter((q) => q[0] > 0).map(([w, k]) => `<u class="${k}" style="flex:${w.toFixed(2)}"></u>`).join('')}</div></div></div>`;
      }
      return `${hero}<div class="three">${b.cards.map(card).join('')}</div>${x && b.foot ? `<p class="foot">${esc(b.foot).replace('{a}', num(sums.reduce((s, v) => s + v, 0)))}</p>` : ''}`;
    },
    note (b) { return `<p class="note">${esc(b.p)}</p>`; }
  };
  function draw () {
    const g = guide(); const p = g.pages[at] || g.pages[0]; const ar = lang === 'ar'; document.documentElement.lang = lang; document.documentElement.dir = ar ? 'rtl' : 'ltr'; if (!p) { $('page').textContent = 'This guide has no text yet.'; return; }
    $('name').textContent = g.title || 'Guide'; $('lead').textContent = g.lead || ''; $('lang').hidden = !both(); $('lang').textContent = ar ? 'English' : 'العربية';
    $('nav').innerHTML = g.pages.map((x, i) => `<button type="button" data-go="${i}"${i === at ? ' aria-current="page"' : ''}><i>${i + 1}</i>${esc(x.name)}</button>`).join('');
    $('page').innerHTML = `<h1>${esc(p.h || p.name)}</h1>${p.lead ? `<p class="lead">${esc(p.lead)}</p>` : ''}${(p.blocks || []).map((b) => (b.h ? `<h2>${esc(b.h)}</h2>` : '') + (b.p && b.type !== 'note' ? `<p>${esc(b.p)}</p>` : '') + (DRAW[b.type] ? DRAW[b.type](b) : '')).join('')}`;
    [['x', 'Close', 'إغلاق'], ['back', 'Back', 'السابق'], ['next', 'Next', 'التالي']].forEach(([k, e, a]) => { $(k).textContent = ar ? a : e; }); $('page').scrollTop = 0; $('back').disabled = at === 0; $('next').disabled = at >= g.pages.length - 1;
  }
  const go = (i) => { at = Math.max(0, Math.min(guide().pages.length - 1, i)); draw(); }; const shut = () => { try { tableau.extensions.ui.closeDialog(''); } catch (e) { /* the preview in a browser */ } };
  document.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.go) go(+b.dataset.go); else if (b.dataset.step) { const d = b.dataset.step; day += +d; const s = $('page').scrollTop; draw(); $('page').scrollTop = s; const n = document.querySelector(`[data-step="${d}"]:not(:disabled)`) || document.querySelector('[data-step]:not(:disabled)'); if (n) n.focus({ preventScroll: true }); } else if (b.id === 'next') go(at + 1); else if (b.id === 'back') go(at - 1); else if (b.id === 'x') shut(); else if (b.id === 'lang') { lang = lang === 'ar' ? 'en' : 'ar'; draw(); } });
  document.addEventListener('keydown', (e) => { const f = document.documentElement.dir === 'rtl' ? -1 : 1; if (e.key === 'ArrowRight') go(at + f); else if (e.key === 'ArrowLeft') go(at - f); });
  tableau.extensions.initializeDialogAsync().then((s) => { load = JSON.parse(s || '{}'); const r = document.documentElement.style; Object.entries(load.colors || {}).forEach(([k, v]) => r.setProperty('--' + k, v)); if (load.font) ExtFonts.use(load.font); if (load.lang) lang = load.lang; at = +load.page || 0;
    const l = load.split || []; day = l.findIndex((x) => x.day === load.day); for (let i = l.length - 1; day < 0 && i >= 0; i--) if (!l[i].soon && Object.keys(l[i].out).length) day = i; if (day < 0) day = l.length - 1; draw(); }); // the day chosen on the screen, else the newest one that is final
})();
