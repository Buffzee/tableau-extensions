/* Limit Watch: the HTML of the four views. The data comes from model.js, clicks are handled in limit-watch.js. */
/* global LimitModel, VizSheet */
(function () {
  'use strict';
  const { esc, same } = VizSheet; const L = LimitModel; const { short, long, span, DAY } = L; const N = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
  const P = {
    shield: '<path d="M12 3 4.8 5.8v5.4c0 4.6 3 8 7.2 9.8 4.2-1.8 7.2-5.2 7.2-9.8V5.8Z"/><path d="m8.8 12 2.3 2.3 4.2-4.5"/>', warn: '<path d="M12 4 2.8 19.5h18.4Z"/><path d="M12 10v4.4M12 17v.01"/>', person: '<circle cx="12" cy="8.2" r="3.7"/><path d="M4.8 20c.6-4 3.4-6 7.2-6s6.6 2 7.2 6"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="m8.2 12.3 2.6 2.6 5-5.3"/>', gap: '<circle cx="12" cy="12" r="9"/><path d="M12 7.500v5.200M12 16v.01"/>', cal: '<rect x="4" y="5.5" width="16" height="14.5" rx="3"/><path d="M4 10h16M8.5 3.500v4M15.5 3.500v4"/>', find: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>', down: '<path d="M12 4v11M7 10.500l5 5 5-5M5 20h14"/>', go: '<path d="m9 5.500 6.500 6.500-6.500 6.500"/>', copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>'
  };
  const icon = (k, w = 1.9) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[k]}</svg>`;
  const many = (n, one) => `${N.format(n)} ${plural(one, n)}`; const plural = (w, n) => (n === 1 ? w : /[^aeiou]y$/i.test(w) ? w.slice(0, -1) + 'ies' : /(s|x|ch|sh)$/i.test(w) ? w + 'es' : w + 's'); const lower = (s) => String(s).charAt(0).toLowerCase() + String(s).slice(1);
  // 7.21M; a small number stays whole
  function big (v) { const a = Math.abs(v); const f = (x, u) => x.toFixed(x >= 100 ? 1 : 2).replace(/\.?0+$/, '') + u; return a >= 1e9 ? f(v / 1e9, 'B') : a >= 1e6 ? f(v / 1e6, 'M') : N.format(Math.round(v)); }
  const word = (c, k) => (k === 'max' ? c.maxName : c.capName); const TONE = { max: 'red', cap: 'amber', ok: 'green' }; const ICON = { max: 'warn', cap: 'person', ok: 'check' };
  const title = (c, k) => ({ max: c.maxTitle, cap: c.capTitle, ok: c.okTitle }[k]);
  const checkedOf = (c, name) => { const k = Object.keys(c.checked || {}).find((x) => same(x, name)); return (k && c.checked[k]) || {}; }; const colOf = (c, name) => { const k = Object.keys(c.cols || {}).find((x) => same(x, name)); return (k && c.cols[k]) || {}; };
  const pretty = (n) => { const s = String(n).replace(/_/g, ' ').trim(); return s.charAt(0).toUpperCase() + s.slice(1); };
  // people of several days must not be added up: a customer of two days would count twice
  const inVerdict = (c, x) => { const o = checkedOf(c, x.name).verdict; return o === undefined || o === 'auto' ? !/customer|client|people|user|account/i.test(x.name) : o === 'yes'; };

  // ---------------------------------------------------------------- the verdict
  function verdict (m, c) {
    if (!m.days.length) return none(c, 'calm', 'cal', 'No checked day in this period', 'Choose a longer period to see the result.');
    const max = m.cases.filter((x) => x.k === 'max'); const cap = m.cases.filter((x) => x.k === 'cap'); const inMax = new Set(max.map((x) => x.who)); const onlyCap = m.role.who ? L.people(cap.filter((x) => !inMax.has(x.who))) : 0; const who = L.people(max); const gaps = m.missing.length; const late = m.late || 0;
    const the = `the ${lower(c.maxName)}`; const own = c.ownCap || `their own ${lower(c.capName)}`; let h; let tone = 'green'; let ic = 'shield'; const sub = [];
    if (max.length) { tone = 'red'; ic = 'warn'; h = who ? `${many(who, c.who)} passed ${the}` : `${many(max.length, c.what)} passed ${the}`; sub.push(`${who ? `${many(max.length, c.what)}, the` : 'The'} latest on ${short(max[0].t)}${max[0].clock ? ` at ${max[0].clock.replace(/^(\d+:\d+):\d+$/, '$1')}` : ''}`); } else h = `No ${c.who} passed ${the}`;
    if (cap.length) sub.push(onlyCap ? `${many(onlyCap, max.length ? `more ${c.who}` : c.who)} passed only ${own}` : m.role.who ? '' : `${many(cap.length, c.what)} passed only the ${lower(c.capName)}`); else if (!max.length && !gaps && !late) sub.push(`Nobody passed ${own} either`);
    if (gaps || late) { const l = gaps ? `${m.missing.slice(0, 3).map(short).join(', ')}${gaps > 3 ? ` and ${gaps - 3} more` : ''} ${gaps === 1 ? 'was' : 'were'} not checked` : `Nothing was checked after ${short(m.last)}`; if (!max.length) { tone = 'amber'; ic = 'gap'; h += ' on the checked days'; } sub.push(l); } else if (!max.length) sub.push(span(m.first, m.last));
    const f = c.showFacts ? facts(m, c) : '';
    return `<div class="vd ${tone}"><div class="ico">${icon(ic)}</div><div><h2 dir="auto">${esc(h)}</h2><p dir="auto">${esc(sub.filter(Boolean).join('  ·  '))}</p></div></div>${f ? `<div class="facts">${f}</div>` : ''}`;
  }
  function facts (m, c) {
    const gaps = m.missing.length; const all = m.days.length + gaps; const one = (l, v, s, bad) => `<div class="fact${bad ? ' bad' : ''}"><span dir="auto">${esc(l)}</span><b class="num">${esc(v)}</b><small dir="auto">${esc(s) || '&nbsp;'}</small></div>`;
    return one(c.daysLabel, `${N.format(m.days.length)} of ${N.format(all)}`, gaps ? `${many(gaps, 'day')} missing` : m.late ? `none after ${short(m.last)}` : 'no day is missing', gaps || m.late) + m.checked.map((x, i) => { if (!inVerdict(c, x)) return ''; const o = checkedOf(c, x.name); const v = m.days.reduce((s, d) => s + (d.checked[i] || 0), 0); return one(o.label || pretty(x.name), (o.prefix ? o.prefix.trim() + ' ' : '') + big(v), o.sub || ''); }).join('');
  }

  // ---------------------------------------------------------------- the three floors
  function floors (m, c, s) {
    if (!m.days.length) return none(c, 'calm', 'cal', 'No checked day in this period', 'Choose a longer period to see the result.');
    const line = (soft, a, b) => (c.showLines ? `<div class="line${soft ? ' soft' : ''}"><b dir="auto">${esc(a)}</b>${b ? `<span dir="auto">${esc(b)}</span>` : ''}</div>` : '<div style="height:.8em;flex:none"></div>');
    const clean = m.days.filter((d) => !d.max && !d.cap).length;
    const fresh = (l) => { const f = L.people(l.filter((x) => isNew(m, c, x))); return f ? `, ${N.format(f)} new` : ''; };
    const one = (k) => {
      const l = m.cases.filter((x) => x.k === k); const n = k === 'ok' ? clean : l.length; const on = s.floor === k; const p = L.people(l);
      // a chosen floor with nothing on it stays calm: a red 0 would frighten for no reason
      return `<button type="button" class="fl ${n ? TONE[k] : 'calm'}${on ? ' on' : ''}" data-floor="${k}" aria-pressed="${on}"><span class="ico">${icon(ICON[k])}</span><span class="tx"><b dir="auto">${esc(title(c, k))}</b>${c.showExamples ? `<span dir="auto">${esc({ max: c.maxExample, cap: c.capExample, ok: c.okExample }[k])}</span>` : ''}</span>
        <span class="n"><span class="num">${N.format(n)}</span></span><span class="un"><b>${esc(plural(k === 'ok' ? 'day' : c.what, n))}</b><span>${k === 'ok' ? 'with nothing above a limit' : n ? (p ? `by ${esc(many(p, c.who))}${fresh(l)}` : '&nbsp;') : 'nobody'}</span></span>${c.showPills ? `<span class="pill">${on ? 'Shown below' : k === 'ok' ? 'Show days' : 'Show list'}</span>` : ''}</button>`;
    };
    return one('max') + line(false, c.maxName, c.maxNote) + one('cap') + line(true, c.capName, c.capNote) + one('ok');
  }

  // ---------------------------------------------------------------- the calendar
  function calendar (m, c, s, page) {
    if (!m.days.length) return none(c, 'calm', 'cal', 'No checked day in this period', 'Choose a longer period to see its days.');
    const ws = +c.weekStart || 0; const monday = (t) => t - ((new Date(t).getUTCDay() - ws + 7) % 7) * DAY; const weeks = Math.max(1, +c.weeks || 6); const now = L.today(); const fresh = m.open && now > m.last; // the day after the last one is still to come
    const from = monday(m.first); const to = monday(Math.max(m.last, fresh && now - m.last <= 7 * DAY ? now : m.last)); const all = Math.round((to - from) / (7 * DAY)) + 1; const pages = Math.max(0, all - weeks); const back = Math.min(page, pages); const start = from + Math.max(0, all - weeks - back) * 7 * DAY;
    const out = []; for (let i = 0; i < 7; i++) out.push(`<div class="wd">${L.weekday(start + i * DAY).slice(0, 3)}</div>`); const gone = new Set(m.missing); let seen = new Set();
    for (let i = 0; i < weeks * 7; i++) {
      const t = start + i * DAY; const x = m.byDay.get(t); const st = `style="--i:${i}"`; const name = esc(short(t));
      if (x) { const tone = x.max ? 'red' : x.cap ? 'amber' : 'green'; seen.add(tone); if (x.max && x.cap) seen.add('amber'); const can = c.canPick; const tag = can ? 'button type="button"' : 'div'; const say = x.max || x.cap ? [x.max && `${x.max} ${title(c, 'max')}`, x.cap && `${x.cap} ${title(c, 'cap')}`].filter(Boolean).join(', ') : 'checked, no breach';
        out.push(`<${tag} class="dy ${tone}${can ? ' can' : ''}${s.day === t ? ' on' : ''}" ${st} data-day="${t}" aria-label="${esc(`${long(t)}: ${say}`)}"><b>${name}</b>${x.max || x.cap ? `<span class="cn">${x.max ? `<i class="m">${x.max}</i>` : ''}${x.cap ? `<i class="c">${x.cap}</i>` : ''}</span>${c.showPeople && L.people(m.cases.filter((q) => q.t === t)) ? `<em>${esc(many(L.people(m.cases.filter((q) => q.t === t)), c.who))}</em>` : ''}` : icon('check')}</${can ? 'button' : 'div'}>`); } else if (gone.has(t)) { seen.add('gap'); out.push(`<div class="dy gap" ${st} data-gap="${t}"><b>${name}</b><small>not checked</small></div>`); } else if (fresh && t > m.last && t <= now) { const today = t === now; out.push(`<div class="dy wait" ${st}><b>${name}</b><small>${today ? 'checked tomorrow' : 'not checked yet'}</small></div>`); } else out.push(`<div class="dy" ${st}>${t > m.last ? `<b>${name}</b>` : ''}</div>`);
    }
    const leg = c.showLegend ? [['green', 'Checked, no breach'], ['amber', title(c, 'cap')], ['red', title(c, 'max')]].map(([k, n]) => `<span class="${k}"><i></i>${esc(n)}</span>`).join('') + (seen.has('gap') ? '<span><i style="background:none;border:.14em dashed var(--cap)"></i>Not checked</span>' : '<span><i style="background:#c9cdd6"></i>Not checked yet</span>') : '';
    // a breach on a page that is not shown puts a dot on the button that leads there
    const dot = (a, b) => { const l = m.days.filter((x) => x.t >= a && x.t < b); return l.some((x) => x.max) ? '<i class="m"></i>' : l.some((x) => x.cap) ? '<i class="c"></i>' : ''; }; const end = start + weeks * 7 * DAY;
    const nav = pages ? `<span class="sp"></span><span>${esc(span(Math.max(start, m.first), Math.min(start + (weeks * 7 - 1) * DAY, m.last)))}</span><button type="button" data-page="1" ${back >= pages ? 'disabled' : ''} aria-label="Earlier weeks">‹${dot(-Infinity, start)}</button><button type="button" data-page="-1" ${back ? '' : 'disabled'} aria-label="Later weeks">›${dot(end, Infinity)}</button>` : '';
    return `<div class="cal" style="--weeks:${weeks}">${out.join('')}</div>${leg || nav ? `<div class="cf">${leg}${nav}</div>` : ''}`;
  }
  function dayTip (m, c, t) {
    const x = m.byDay.get(t); if (!x) return `<b>${esc(L.weekday(t))}, ${esc(long(t))}</b>This day was not checked: the data has no row for it.`;
    const who = L.people(m.cases.filter((q) => q.t === t)); const rows = m.checked.map((q, i) => (x.checked[i] === null ? '' : `<tr><td>${esc(checkedOf(c, q.name).label || pretty(q.name))}</td><td><b>${esc((checkedOf(c, q.name).prefix || '').trim() + ' ' + big(x.checked[i]))}</b></td></tr>`)).join(''); const row = (k, n) => (n ? `<tr><td>${esc(title(c, k))}</td><td><b>${esc(many(n, c.what))}</b></td></tr>` : '');
    return `<b>${esc(L.weekday(t))}, ${esc(long(t))}</b><table>${rows}${row('max', x.max)}${row('cap', x.cap)}${who ? `<tr><td>By</td><td><b>${esc(many(who, c.who))}</b></td></tr>` : ''}${x.max || x.cap ? '' : '<tr><td>Result</td><td><b>no breach</b></td></tr>'}</table>`;
  }

  // ---------------------------------------------------------------- the list
  const saveButton = () => `<button type="button" class="dl" data-save title="Download this list" aria-label="Download this list">${icon('down', 2.2)}</button>`;
  const none = (c, tone, ic, h, p, more = '') => `<div class="nothing ${tone}"><div class="ico">${icon(ic)}</div><h3 dir="auto">${esc(h)}</h3><p dir="auto">${esc(p)}</p>${more}</div>`;
  const nameOf = (m, c, x) => colOf(c, x.name).label || pretty(x.name);
  // the columns in the chosen order; the bar against both limits stands after the total
  function columns (m, c, all) {
    const own = ['run', 'no', 'hit'].map((r) => m.role[r] && m.role[r].name).concat(all ? [] : (m.ages || []).map((a) => a.since && a.since.name)); const l = m.cols.filter((x) => !colOf(c, x.name).hide && !own.includes(x.name)).map((x) => ({ ...x, type: colOf(c, x.name).type || x.type, label: nameOf(m, c, x) })); const list = [{ name: 'Day', type: 'day', label: c.dayLabel }, ...l];
    if (c.showBar && m.role.total && (m.role.cap || m.role.max)) { const at = list.findIndex((x) => x.name === m.role.total.name); list.splice(at < 0 ? list.length : at + 1, 0, { name: '{bar}', type: 'bar', label: c.barLabel }); }
    const pos = (x) => { const i = (c.colOrder || []).findIndex((n) => same(n, x.name)); return i < 0 ? 1e3 + list.indexOf(x) : i; }; return (c.colOrder || []).length ? list.slice().sort((a, b) => pos(a) - pos(b)) : list;
  }
  const ageOf = (m, name) => (m.ages || []).find((a) => same(a.col.name, name));
  // new = younger than the number of days in the settings, counted for the account or for the customer
  const isNew = (m, c, x, only) => { const a = (m.ages || []).find((q) => q.kind === c.newFrom); const v = a && (!only || a === only) ? x.cells[a.col.name].v : null; return +c.newDays > 0 && v !== null && v < +c.newDays; };
  const val = (x, r) => (r ? x.cells[r.name].v : null);
  function bar (m, x, top) {
    const v = val(x, m.role.total); const cap = val(x, m.role.cap); const max = val(x, m.role.max); if (v === null) return ''; const w = (n) => Math.min(100, (n / top) * 100).toFixed(2) + '%';
    return `<div class="bu" role="img" aria-label="${esc(`${N.format(v)} against ${[cap !== null && `${N.format(cap)}`, max !== null && N.format(max)].filter(Boolean).join(' and ')}`)}"><i style="width:${w(v)}"></i>${cap === null ? '' : `<u style="left:${w(cap)}"></u>`}${max === null ? '' : `<u class="m" style="left:${w(max)}"></u>`}</div>`;
  }
  function filterCases (m, s, find) { const q = String(find || '').trim().toLowerCase(); return m.cases.filter((x) => x.k === s.floor && (s.day === null || x.t === s.day) && (!q || m.cols.some((k) => x.cells[k.name].t.toLowerCase().includes(q)))); }
  function head (left, s, find, dl) { return `<div class="dh"><span dir="auto">${left}</span>${s.day !== null ? `<button type="button" class="chip" data-clear="day" title="Show all days">${esc(short(s.day))} ${icon('x', 2.6)}</button>` : ''}${find ? `<span class="chip still">${icon('find', 2.4)} ${esc(find)}</span>` : ''}<span class="sp"></span>${dl ? saveButton() : ''}</div>`; }
  function details (m, c, s, find, shown, open) {
    if (!m.days.length) return none(c, 'calm', 'cal', 'No checked day in this period', 'Choose a longer period to see its list.');
    const name = `<b>${esc(title(c, s.floor))}</b>`; const q = String(find || '').trim(); if (s.floor === 'ok') return daysList(m, c, s, q, name, shown);
    const l = filterCases(m, s, q); const p = L.people(l); const intro = `${name}  ·  ${esc(many(l.length, c.what))}${p ? ` by ${esc(many(p, c.who))}, newest first` : ''}`; const stepsOf = (x) => (c.openDay && m.steps.get(`${x.t}|${x.who}`)) || []; const can = l.some((x) => stepsOf(x).length);
    if (!l.length) return head(intro, s, q, false) + empty(m, c, s, q);
    const cols = columns(m, c); const top = Math.max(...l.map((x) => Math.max(val(x, m.role.total) || 0, val(x, m.role.max) || 0, val(x, m.role.cap) || 0))) || 1; const k = s.floor === 'max' ? 'red' : 'amber';
    // each bar has a scale of its own: the maximum of a customer always stands at the same place
    const scale = (x) => { const t = val(x, m.role.total) || 0; const lim = val(x, m.role.max) ?? val(x, m.role.cap); return lim ? Math.max(lim * 1.25, t * 1.04, (val(x, m.role.cap) || 0) * 1.04) : top; };
    // how long the customer or the account exists: the date stands in a tip, and under the number when the row is open
    const since = (x, a) => { const o = a.since && x.cells[a.since.name]; const t = o ? L.parseIso(o.t) : null; return t !== null ? long(t) : o ? o.t : ''; };
    const age = (x, a, wide) => { const v = x.cells[a.col.name].v; const d = since(x, a); return `<td class="e ag"${d ? ` title="Since ${esc(d)}"` : ''}>${v === null ? '–' : `${isNew(m, c, x, a) ? '<span class="tag new">new</span> ' : ''}${esc(many(v, 'day'))}`}${wide && d ? `<small>since ${esc(d)}</small>` : ''}</td>`; };
    const cell = (x, q2) => { const a = ageOf(m, q2.name); if (a) return age(x, a, open === x.i); if (q2.type === 'day') return `<td class="s">${esc(long(x.t))}</td>`; if (q2.type === 'bar') return `<td style="width:22%">${bar(m, x, scale(x))}</td>`; const v = x.cells[q2.name]; const e = v.t;
      if (q2.type === 'code') return `<td>${e ? `<code>${esc(e)}</code><button type="button" class="cp" data-copy="${esc(e)}" title="Copy" aria-label="Copy ${esc(e)}">${icon('copy', 2.2)}</button>` : '–'}</td>`; if (q2.type === 'time') return `<td>${esc(L.timeText(v)) || '–'}</td>`; const n = v.v !== null && (q2.type === 'amount' || q2.type === 'above'); if (n) return `<td class="e${q2.type === 'above' ? ' ab' : m.role.total && same(q2.name, m.role.total.name) ? ' s' : ''}">${N.format(v.v)}</td>`; return `<td class="${q2.type === 'amount' || q2.type === 'above' ? 'e' : ''}" dir="auto">${esc(e) || '–'}</td>`; };
    // the day of a case opens under it, in the same columns: the total grows from row to row until it passes a limit
    const step = (x, y, n, of, last) => { if (y.type === 'day') return `<td class="st"><span>${n} of ${of}</span></td>`; if (y.type === 'bar') { const v = y.x.run; const cap = val(y.x, m.role.cap); const max = val(x, m.role.max); const top2 = scale(x) * (last > scale(x) ? last * 1.04 / scale(x) : 1); const w = (q) => Math.min(100, (q / top2) * 100).toFixed(2) + '%'; return `<td><div class="bu ${y.x.k ? TONE[y.x.k] : 'soft'}"><i style="width:${w(v || 0)}"></i>${cap === null ? '' : `<u style="left:${w(cap)}"></u>`}${max === null ? '' : `<u class="m" style="left:${w(max)}"></u>`}</div></td>`; }
      if (m.role.total && same(y.name, m.role.total.name)) return `<td class="e s">${y.x.run === null ? '–' : N.format(y.x.run)}</td>`; if (y.type === 'above') return `<td class="e">${y.x.k ? `<span class="tag ${TONE[y.x.k]}">passed the ${esc(y.x.k === 'max' ? 'maximum' : lower(c.capName))}</span>` : ''}</td>`; if ((m.role.who && same(y.name, m.role.who.name)) || (m.role.max && same(y.name, m.role.max.name)) || (m.role.cap && same(y.name, m.role.cap.name))) return '<td></td>'; if (y.still) return '<td></td>'; return cell(y.x, y).replace('>–<', '><'); };
    // what is the same on every row of the day is not said again: the row above has it
    const opened = (x) => { const st = stepsOf(x); const still = new Set(cols.filter((y) => x.cells[y.name] && (y.type === 'code' || y.type === 'text' || ageOf(m, y.name)) && !/type|kind/i.test(y.name) && st.every((q) => q.cells[y.name].t === x.cells[y.name].t)).map((y) => y.name)); const last = Math.max(...st.map((q) => q.run || 0)); return st.map((q, i) => `<tr class="step${q.k ? ' hit' : ''}${i === st.length - 1 ? ' end' : ''}">${cols.map((y) => step(x, { ...y, x: q, still: st.length > 1 && still.has(y.name) }, i + 1, st.length, last)).join('')}</tr>`).join(''); };
    const key = `<span class="key">${m.role.cap ? `<i></i>${esc(lower(c.capName))}` : ''}</span><span class="key">${m.role.max ? `<i class="m"></i>${esc(lower(c.maxName))}` : ''}</span>`;
    return head(intro + `. One row = one ${esc(c.what)}.${can ? ' Click a row to see the whole day.' : ''}`, s, q, c.showSave) + `<div class="sc ${k}" tabindex="-1"><table><thead><tr>${cols.map((x) => `<th class="${x.type === 'amount' || x.type === 'above' ? 'e' : ''}" dir="auto">${esc(x.label)}${x.type === 'bar' ? key : ''}</th>`).join('')}</tr></thead><tbody>${l.slice(0, shown).map((x, i) => `<tr style="--i:${i}" data-row="${x.i}"${stepsOf(x).length ? ` class="can${open === x.i ? ' open' : ''}" data-open="${x.i}"` : ''}>${cols.map((y) => (can && y.type === 'day' ? `<td class="s"><button type="button" class="tw" data-open="${x.i}" aria-expanded="${open === x.i}" aria-label="All of this day" ${stepsOf(x).length ? '' : 'hidden'}>${icon('go', 2.6)}</button>${esc(long(x.t))}</td>` : cell(x, y))).join('')}</tr>${open === x.i ? opened(x) : ''}`).join('')}</tbody></table>${l.length > shown ? `<button type="button" class="more" data-more>Show ${N.format(Math.min(200, l.length - shown))} more of ${N.format(l.length - shown)}</button>` : ''}</div>`;
  }
  function empty (m, c, s, q) {
    const lim = s.floor === 'max' ? `the ${lower(c.maxName)}` : `a ${lower(c.capName)}`; const other = s.floor === 'max' ? 'cap' : 'max'; const there = filterCases(m, { floor: other, day: s.day }, q).length; const go = there ? `<button type="button" class="chip" data-go="${other}">Show the ${N.format(there)} in "${esc(title(c, other))}"</button>` : '';
    if (q) return none(c, there ? 'amber' : 'calm', 'find', `Nothing above ${lim} for this search`, there ? `"${q}" is only in the other list.` : `"${q}" is in neither list: only a ${c.who} who passed a limit is listed. Check that the whole ID was pasted.`, go);
    if (s.day !== null) return none(c, 'green', 'shield', `No ${c.what} passed ${lim} on ${long(s.day)}`, 'The list is empty because nothing was found: this day was checked.', go);
    const g = m.missing.length; const range = m.open && !m.late ? `since ${long(m.first)}` : m.first === m.last ? `on ${long(m.first)}` : `from ${span(m.first, m.last)}`;
    if (g) return none(c, 'amber', 'gap', `No ${c.what} passed ${lim} on the checked days`, `Not checked: ${m.missing.slice(0, 5).map(long).join(', ')}${g > 5 ? ` and ${g - 5} more` : ''}. For the other days the list is empty because nothing was found.`, go);
    return none(c, 'green', 'shield', `No ${c.what} passed ${lim} ${range}`, m.late ? `The list is empty because nothing was found. The last checked day is ${long(m.last)}.` : 'This list is empty because nothing was found, not because the check failed: every day in this period was checked.', go);
  }
  function daysList (m, c, s, q, name, shown) {
    const l = m.days.filter((d) => !d.max && !d.cap && (s.day === null || d.t === s.day)).reverse(); if (!l.length) return head(`${name}  ·  0 days`, s, '', false) + none(c, 'calm', 'cal', s.day !== null ? `${long(s.day)} has a breach` : 'Every checked day has a breach', 'Choose one of the other two lists to see it.');
    const shownCols = m.checked.map((x, i) => ({ ...x, i, o: checkedOf(c, x.name) })).filter((x) => x.o.table !== 'no'); const by = shownCols.find((x) => c.dayBar && same(x.name, c.dayBar)) || shownCols.find((x) => inVerdict(c, x)); const top = by ? Math.max(...m.days.map((d) => d.checked[by.i] || 0)) || 1 : 1; const lab = (x) => (x.o.label || pretty(x.name)) + (x.o.prefix ? ` (${x.o.prefix.trim()})` : '');
    return head(`${name}  ·  ${esc(many(l.length, 'day'))}, newest first. One row = one day that was checked.${q ? ' The search works in the other two lists.' : ''}`, s, '', c.showSave) + `<div class="sc green" tabindex="-1"><table><thead><tr><th>${esc(c.dayLabel)}</th>${shownCols.map((x) => `<th class="e" dir="auto">${esc(lab(x))}</th>`).join('')}${by && c.showBar ? `<th dir="auto">${esc(by.o.label || pretty(by.name))}, compared by day</th>` : ''}<th>Result</th></tr></thead><tbody>${l.slice(0, shown).map((d, i) => `<tr style="--i:${i}"><td class="s">${esc(L.weekday(d.t))}, ${esc(long(d.t))}</td>${shownCols.map((x) => `<td class="e">${d.checked[x.i] === null ? '–' : esc(big(d.checked[x.i]))}</td>`).join('')}${by && c.showBar ? `<td style="width:30%"><div class="bu plain"><i style="width:${((d.checked[by.i] || 0) / top * 100).toFixed(1)}%"></i></div></td>` : ''}<td><span class="tag">Checked, no breach</span></td></tr>`).join('')}</tbody></table>${l.length > shown ? '<button type="button" class="more" data-more>Show more days</button>' : ''}</div>`;
  }
  const listed = (m, s, find) => (s.floor === 'ok' ? m.days.filter((d) => !d.max && !d.cap && (s.day === null || d.t === s.day)).length : filterCases(m, s, find).length);
  // the list as a file: the same rows, columns and order as on the screen, all of them
  function csv (m, c, s, find) {
    // text that a spreadsheet would read as a formula gets an apostrophe in front; the byte order mark keeps Arabic readable in Excel
    const cell = (v) => { let t = String(v ?? ''); if (/^[=+\-@\t\r]/.test(t) && !/^-?[\d.]+$/.test(t)) t = "'" + t; return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; }; let rows;
    if (s.floor === 'ok') rows = [[c.dayLabel, ...m.checked.map((x) => checkedOf(c, x.name).label || pretty(x.name)), 'Result'], ...m.days.filter((d) => !d.max && !d.cap && (s.day === null || d.t === s.day)).reverse().map((d) => [L.iso(d.t), ...d.checked, 'Checked, no breach'])];
    else { const cols = columns(m, c, true).filter((x) => x.type !== 'bar'); rows = [cols.map((x) => x.label), ...filterCases(m, s, find).map((x) => cols.map((y) => (y.type === 'day' ? L.iso(x.t) : y.type === 'time' ? L.timeText(x.cells[y.name]) : x.cells[y.name].v ?? x.cells[y.name].t)))]; }
    return '\ufeff' + rows.map((r) => r.map(cell).join(',')).join('\r\n');
  }
  window.LimitViews = { listed, saveButton, verdict, floors, calendar, details, dayTip, csv, columns, title, pretty, inVerdict };
})();
