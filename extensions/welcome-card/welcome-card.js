/* Welcome Card: who opened the dashboard, the last day in the data and the last refresh. Loading is in shared/viz-sheet.js */
/* global ExtFonts, ExtMenu, MemberColors, StoryViewer, VizSheet, WelcomeMoment, WelcomePerson */
'use strict';

(function () {
  const defaults = {
    box: true, side: 'right', fontFamily: 'lato', avatarColor: '#1f2a44', inkColor: '#1f2a44', iconColor: '#e8503a', titleColor: '#c8432e', goodColor: '#2f9f5f', lateColor: '#e79a26', background: 'transparent', bgColor: '#ffffff',
    showAvatar: true, ring: true, showName: true, nameHow: 'first', hello: 'Welcome', showUntil: true, untilText: 'Data until', showRefresh: true, refreshText: 'Last refresh', colors: true,
    due: '', zone: '', info: '', photos: {}
  };
  const { esc, resolve, text } = VizSheet; const $ = (id) => document.getElementById(id);
  const CAL = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16v14H4zM4 10.500h16M8.500 3v5M15.500 3v5"/></svg>'; const SPIN = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M19.500 12a7.500 7.500 0 1 1-2.300-5.400M19.500 3.500v4.500H15"/></svg>';
  const WHO = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="8.500" r="4"/><path d="M4 21c0-4.500 3.500-7 8-7s8 2.500 8 7Z"/></svg>';

  const first = (data, enc, id) => { const f = (enc[id] || [])[0]; const c = f && resolve(f.name, data.columns.map((x) => x.fieldName)); return { on: !!f, field: f ? f.name : '', all: c ? data.rows.map((r) => r[c]).filter((v) => text(v)) : [] }; };
  const newest = (list) => list.map(WelcomeMoment.read).filter(Boolean).sort((a, b) => b.day - a.day || (b.mins || 0) - (a.mins || 0))[0] || null;
  function build (data, enc) {
    const [name, user, until, refresh] = ['name', 'user', 'until', 'refresh'].map((id) => first(data, enc, id)); if (![name, until, refresh].some((x) => x.on)) return { need: true };
    return { rows: data.rows.length, name: name.all.length ? text(name.all[0]) : '', user: user.all.length ? text(user.all[0]) : '', on: { until: until.on, refresh: refresh.on, name: name.on }, until: newest(until.all), refresh: newest(refresh.all), odd: [until, refresh].filter((x) => x.all.length && !newest(x.all)).map((x) => `${x.field} = ${text(x.all[0])}`) };
  }

  function render (m, cfg) {
    const app = $('app'); const r = document.documentElement.style; const color = (k) => MemberColors.hex(cfg[k]) || defaults[k]; ExtFonts.use(cfg.fontFamily, fit);
    r.setProperty('--surface', cfg.background === 'custom' ? MemberColors.hex(cfg.bgColor) || '#ffffff' : 'transparent'); if (!m) return;
    if (m.need || m.error) { app.className = 'msg'; app.style.transform = ''; app.innerHTML = m.error ? `<span>Could not read the data. ${esc(m.error)}</span>` : '<span>Drag <b>FULLNAME()</b> to <b>Name</b>, then the dates to <b>Data until</b> and <b>Last refresh</b>.</span>'; return; }
    const now = WelcomeMoment.now(cfg.zone); const late = m.refresh && WelcomeMoment.late(m.refresh, now, cfg.due); const state = color(late ? 'lateColor' : 'goodColor'); const tint = m.refresh && cfg.colors;
    r.setProperty('--avatar', color('avatarColor')); r.setProperty('--ink', color('inkColor')); r.setProperty('--icon', color('iconColor')); r.setProperty('--title', color('titleColor')); r.setProperty('--state', state); r.setProperty('--state-bg', MemberColors.mix(state, '#ffffff', late ? 0.8 : 0.88)); r.setProperty('--state-ink', MemberColors.mix(state, '#14171f', late ? 0.55 : 0.5));
    const { src, name, title } = WelcomePerson.person(cfg.photos, [m.user, m.name]); const full = name || StoryViewer.name(m.name, 'full'); const shown = name && cfg.nameHow === 'full' ? name : StoryViewer.name(name || m.name, cfg.nameHow) || name; const letters = WelcomePerson.initials(full);
    const cell = (cls, icon, label, value, tip) => `<div class="cell ${cls}" title="${esc(tip)}">${icon}<span><small dir="auto">${esc(label)}</small><b dir="auto">${esc(value)}</b></span></div>`; const parts = [];
    if (cfg.showAvatar) parts.push(`<i class="av${tint && cfg.ring ? ' ring' : ''}${letters || src ? '' : ' who'}" title="${esc(full)}">${src ? `<img src="${esc(src)}" alt="">` : letters ? `<b>${esc(letters)}</b>` : WHO}</i>`);
    if (cfg.showName && (cfg.hello || shown)) parts.push(`<div class="who" title="${esc(full)}">${cfg.hello && shown ? `<small dir="auto">${esc(cfg.hello)}</small>` : ''}<b class="nm" dir="auto">${esc(shown || cfg.hello)}</b>${title ? `<em class="job" dir="auto" title="${esc(title)}">${esc(title)}</em>` : ''}</div>`);
    const cells = [];
    if (cfg.showUntil && m.until) cells.push(cell('', CAL, cfg.untilText, WelcomeMoment.dayText(m.until.day), WelcomeMoment.dayText(m.until.day, true)));
    if (cfg.showRefresh && m.refresh) cells.push(cell(tint ? 'state' : '', tint ? '<i class="dot"></i>' : SPIN, cfg.refreshText, WelcomeMoment.age(m.refresh, now), `${WelcomeMoment.dayText(m.refresh.day, true)} ${WelcomeMoment.clock(m.refresh)}${late ? '. A newer refresh is expected.' : ''}`));
    if (parts.length && cells.length) parts.push('<hr>');
    // for the author: what is missing, in plain words. Viewers see the card without that part
    const lost = ExtMenu.authoring() ? (!m.rows ? 'Tableau sent no rows: remove the filters of this sheet.' : m.odd.length ? `Not a date: ${m.odd.join(', ')}` : '') : '';
    app.className = `card${cfg.box ? ' box' : ''} at-${cfg.side}${cells.length && tint && cfg.showRefresh && m.refresh ? ' tail' : ''}`; app.innerHTML = parts.join('') + cells.join('') + (lost ? `<em>${esc(lost)}</em>` : ''); if (cfg.info) app.title = cfg.info; else app.removeAttribute('title'); fit();
  }
  // the card is drawn 72 high and made to fit the sheet, whatever its size
  function fit () {
    const app = $('app'); if (!app.classList.contains('card')) return; app.style.transform = 'none'; const W = document.body.clientWidth; const H = document.body.clientHeight; const pad = app.classList.contains('box') ? 4 : 0;
    const k = Math.max(0.2, Math.min((H - 2 * pad) / 72, (W - 2 * pad) / app.offsetWidth)); const x = app.classList.contains('at-left') ? pad : app.classList.contains('at-center') ? (W - app.offsetWidth * k) / 2 : W - pad - app.offsetWidth * k; app.style.transform = `translate(${x.toFixed(2)}px, ${((H - 72 * k) / 2).toFixed(2)}px) scale(${k.toFixed(4)})`;
  }
  const sheet = VizSheet.start({ defaults, needs: (enc) => !!(enc.name || enc.until || enc.refresh), maxRows: () => 1000, build, render, dialog: { width: 560, height: 700 }, context: (m) => ({ name: m.name || '', user: m.user || '', hasUser: !!(sheet.enc && sheet.enc.user), until: m.until, refresh: m.refresh, on: m.on }) });
  ExtMenu.attach(() => [ExtMenu.authoring() && { label: 'Format Extension…', icon: 'format', action: sheet.openFormat }]);
  // a dashboard that stays open: Today becomes Yesterday. Only the words are written again, nothing is read
  setInterval(() => { if (!document.hidden && sheet.model && !sheet.model.need && !sheet.model.error) sheet.render(); }, 300000); document.addEventListener('visibilitychange', () => { if (!document.hidden && sheet.model) sheet.render(); });
})();
