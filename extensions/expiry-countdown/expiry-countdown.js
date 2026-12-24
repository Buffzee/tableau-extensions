/* Expiry Countdown – Tableau Viz Extension
 * Cases that wait and expire after a number of days. Two pictures of the same rows, together or alone:
 *   the line  = from 0 to the expiry, with the average and the longest wait
 *   the lanes = a lane per day waited, a dot per case, up to the flag where they expire
 * The colors come from two limits: from which day to watch, and from which day the expiry is near.
 */
/* global ExtFonts, ExtMenu, InfoText, MemberColors, RawButton, VizSheet */
'use strict';

(function () {
  const DEFAULTS = {
    title: 'Waiting time', showTitle: false, titleSize: 16, info: '', infoColor: '#6b6a66', infoFill: false,
    show: 'both', // both | line | lanes
    expiry: 5, watchFrom: 2, nearFrom: 4,
    okName: 'On track', okColor: '#22a35a', watchName: 'Watch', watchColor: '#f0a43a', nearName: 'Near expiry', nearColor: '#e5484d', lateName: 'Past expiry', lateColor: '#a32a35',
    unit: 'd', dayName: 'day', caseName: 'case', expiresText: 'expires',
    lineTitle: 'How long they have been waiting', lineCard: true, showAverage: true, averageText: 'avg.', showLongest: true, longestText: 'longest',
    showCounts: true, showZones: true, dotSize: 18, pulse: true, animate: true, note: '',
    fontFamily: 'lato', textSize: 13, accent: '#e8503a', background: 'transparent', bgColor: '#ffffff', canPick: true,
    rawBtn: false, rawParam: 'Download Request', rawSet: 'Waiting time'
  };
  const { esc, cleanName, resolve, number, text } = VizSheet; const $ = (id) => document.getElementById(id); const N = new Intl.NumberFormat('en-US');
  let first = true; let picked = null; let pickedFor = null; // { days, row }
  const plural = (n, w) => `${N.format(n)} ${w}${n === 1 || !/[a-z]$/i.test(w) ? '' : 's'}`;
  const dec = (v) => (Math.round(v * 10) / 10).toLocaleString('en-US', { maximumFractionDigits: 1 });

  function build ({ rows, columns }, enc, cfg) {
    const names = columns.map((c) => c.fieldName); const f = (enc.days || [])[0]; if (!f) return { empty: true };
    const dayField = resolve(f.name, names); const caseField = enc.cases && enc.cases[0] ? resolve(enc.cases[0].name, names) : null; const E = Math.max(1, Math.round(+cfg.expiry) || 5);
    const more = names.filter((n) => n !== dayField && n !== caseField); const lanes = Array.from({ length: E + 1 }, (_, d) => ({ day: d, n: 0, rows: [] })); const late = { late: true, day: E + 1, n: 0, rows: [] };
    let sum = 0; let total = 0; let longest = null;
    rows.forEach((r, i) => {
      const dv = r[dayField]; let d = number(dv); if (d === null) { const m = text(dv).match(/-?\d+(\.\d+)?/); d = m ? parseFloat(m[0]) : null; } if (d === null) return; // not waiting
      const n = caseField ? number(r[caseField]) || 0 : 1; if (n <= 0) return; d = Math.max(0, d); const lane = Math.floor(d) > E ? late : lanes[Math.floor(d)];
      lane.n += n; lane.rows.push({ i, n, d, about: more.map((c) => { const t = text(r[c]) || '–'; return [cleanName(c), number(r[c]) === null ? t : NumberText.tidy(t, NumberText.places([t], 1))]; }) }); sum += d * n; total += n; longest = longest === null ? d : Math.max(longest, d);
    });
    return { E, lanes: late.n ? [...lanes, late] : lanes, total, average: total ? sum / total : null, longest };
  }
  const zoneOf = (cfg, l) => (l.late ? 'late' : l.day >= +cfg.nearFrom ? 'near' : l.day >= +cfg.watchFrom ? 'watch' : 'ok');
  const color = (cfg, z) => MemberColors.hex(cfg[z + 'Color']) || MemberColors.hex(DEFAULTS[z + 'Color']);
  const dark = (c) => MemberColors.mix(c, '#000000', 0.3);
  const ctx = document.createElement('canvas').getContext('2d');
  const wide = (t, size, weight = 700) => { ctx.font = `${weight} ${size}px ${ExtFonts.css()}`; return ctx.measureText(t).width; };

  function style (cfg) {
    const r = document.documentElement.style; InfoText.look(cfg.infoColor, cfg.infoFill); ExtFonts.use(cfg.fontFamily, () => sheet.model && sheet.render());
    r.setProperty('--surface', cfg.background === 'white' ? '#ffffff' : cfg.background === 'custom' ? MemberColors.hex(cfg.bgColor) || '#ffffff' : 'transparent');
    r.setProperty('--accent', MemberColors.hex(cfg.accent) || '#e8503a'); r.setProperty('--title-size', (+cfg.titleSize || 16) + 'px'); r.setProperty('--fs', (+cfg.textSize || 13) + 'px');
  }
  function say (html) { $('empty').innerHTML = `<div>${html}</div>`; $('empty').hidden = false; $('gauge').hidden = true; $('lanes').hidden = true; }
  function render (m, cfg) {
    style(cfg); hideTip(); InfoText.hide(); $('empty').hidden = true; if (!m) return; if (pickedFor !== m) { pickedFor = m; picked = null; }
    if (m.error) { say('<b>Could not read the data.</b><br>' + esc(m.error)); return; }
    if (m.empty) { say('<b>Drag the days waited onto Days waited</b><br>And the number of cases onto Cases.'); return; }
    const raw = RawButton.icon(cfg.rawSet); const t = $('title'); t.hidden = !(cfg.showTitle || cfg.info);
    if (!t.hidden) { t.innerHTML = `${cfg.showTitle ? `<span dir="auto">${esc(cfg.title || DEFAULTS.title)}</span>` : ''}${InfoText.icon(cfg.title, cfg.info)}<span class="grow"></span>${raw}`; InfoText.wire(t, cfg.title, cfg.info); RawButton.wire(t, cfg.rawSet, () => ({ number: m.total })); }
    $('note').hidden = !cfg.note; $('note').textContent = cfg.note || '';
    if (!m.total) { say(`Nothing is waiting${cfg.showTitle ? '' : ' now'}.`); return; }
    const line = $('gauge'); const lanes = $('lanes'); line.hidden = cfg.show === 'lanes'; lanes.hidden = cfg.show === 'line'; line.classList.toggle('card', !!cfg.lineCard);
    const H = $('app').clientHeight - (t.hidden ? 0 : t.offsetHeight) - ($('note').hidden ? 0 : $('note').offsetHeight); line.style.flex = cfg.show === 'line' ? '1' : 'none'; line.style.height = cfg.show === 'line' ? 'auto' : Math.round(Math.max(84, Math.min(190, H * 0.36))) + 'px';
    if (!line.hidden) drawLine(m, cfg, line); if (!lanes.hidden) drawLanes(m, cfg, lanes);
    if (t.hidden && raw) { const host = line.hidden ? lanes : line; host.insertAdjacentHTML('beforeend', `<div class="ec-raw">${raw}</div>`); RawButton.wire(host, cfg.rawSet, () => ({ number: m.total })); }
    first = false;
  }
  const svg = (w, h, body, cls = '') => `<svg class="ec ${cls}" viewBox="0 0 ${w} ${h}">${body}</svg>`;

  // ---------------------------------------------------------------- the line: 0 → expiry
  function drawLine (m, cfg, box) {
    const W = box.clientWidth; const H = box.clientHeight; const fs = +cfg.textSize || 13; if (W < 60 || H < 40) { box.innerHTML = ''; return; }
    const title = cfg.lineTitle && H >= 140; const L = 30; const R = W - 30; const at = (d) => L + (R - L) * Math.min(1, d / m.E); const T = 14; const y = Math.round(title ? H * 0.62 : H * 0.55); let s = '';
    if (title) s += `<text class="ti" x="22" y="${fs + 20}">${esc(cfg.lineTitle)}</text>`;
    const cuts = [0, Math.min(m.E, +cfg.watchFrom), Math.min(m.E, +cfg.nearFrom), m.E]; ['ok', 'watch', 'near'].forEach((z, i) => { const a = at(cuts[i]); const b = at(cuts[i + 1]); if (b - a < 1) return; s += `<rect x="${a + (i ? 1 : 0)}" y="${y - T / 2}" width="${b - a - 2}" height="${T}" rx="${T / 2}" fill="${color(cfg, z)}" opacity=".88"/>`; });
    s += `<path d="M${at(m.E)} ${y - 15}v30" stroke="${color(cfg, 'near')}" stroke-width="2.5" stroke-linecap="round"/>`;
    const step = Math.max(1, Math.ceil((m.E + 1) * (wide('88 ' + cfg.unit, fs) + 14) / (R - L))); for (let d = 0; d <= m.E; d++) if (d % step === 0 || d === m.E) s += `<text class="ax" x="${at(d)}" y="${y + T / 2 + fs + 9}" text-anchor="middle">${d} ${esc(cfg.unit)}</text>`;
    // the two marks; labels move apart when they meet
    const marks = []; if (cfg.showAverage !== false && m.average !== null) marks.push({ d: m.average, t: `${cfg.averageText} ${dec(m.average)} ${cfg.unit}`, c: '#1f2a44' });
    if (cfg.showLongest !== false && m.longest !== null) marks.push({ d: m.longest, t: `${cfg.longestText} ${dec(m.longest)} ${cfg.unit}`, c: dark(color(cfg, m.longest > m.E ? 'late' : m.longest >= +cfg.nearFrom ? 'near' : m.longest >= +cfg.watchFrom ? 'watch' : 'ok')) });
    marks.forEach((k) => { k.w = wide(k.t.trim(), fs, 900); k.at = at(k.d); k.x = Math.max(8 + k.w / 2, Math.min(W - 8 - k.w / 2, k.at)); });
    if (marks.length === 2) { const [a, b] = marks; const need = (a.w + b.w) / 2 + 14; const gap = need - (b.x - a.x); if (gap > 0) { a.x -= gap / 2; b.x += gap / 2; const l = 8 + a.w / 2 - a.x; if (l > 0) { a.x += l; b.x += l; } const r = b.x - (W - 8 - b.w / 2); if (r > 0) { a.x -= r; b.x -= r; } } }
    marks.forEach((k) => { s += `<g class="mark"><path d="M${k.at - 8} ${y - T / 2 - 13}h16l-8 10z" fill="${k.c}"/><text class="mk" x="${k.x}" y="${y - T / 2 - 19}" text-anchor="middle" style="fill:${k.c}">${esc(k.t.trim())}</text></g>`; });
    box.innerHTML = svg(W, H, s, first && cfg.animate !== false ? 'is-in' : ''); box.firstChild.setAttribute('role', 'img'); box.firstChild.setAttribute('aria-label', marks.map((k) => k.t).join(', '));
  }

  // ---------------------------------------------------------------- the lanes
  function drawLanes (m, cfg, box) {
    const W = box.clientWidth; const H = box.clientHeight; const fs = +cfg.textSize || 13; if (W < 80 || H < 60) { box.innerHTML = ''; return; }
    const FLAG = 34; const foot = fs + 14; const head = cfg.showZones !== false ? fs + 18 : 8; const area = H - foot; const late = m.lanes.length > m.E + 1; const lw = (W - FLAG) / m.lanes.length; const bottom = area - 10;
    const count = cfg.showCounts !== false ? fs + 12 : 0; const room = bottom - head - count; const top = Math.max(...m.lanes.map((l) => l.n));
    // the largest dot with which the fullest lane fits; when even small dots don't fit, a dot stands for several cases
    let fit = null; for (const per of [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 1e4, 1e5]) { for (let d = +cfg.dotSize || 18; d >= 6 && !fit; d--) { const g = d > 9 ? 4 : 2.5; const rows = Math.floor((room + g) / (d + g)); if (rows < 1) continue; const k = Math.ceil(Math.ceil(top / per) / rows); if (k * (d + g) - g <= lw * 0.82) fit = { d, g, k, per }; } if (fit) break; }
    if (!fit) { box.innerHTML = ''; return; }
    const { d, g, k, per } = fit; let s = ''; const x0 = (i) => i * lw + (i > m.E ? FLAG : 0);
    let i = 0; while (i < m.lanes.length) { const z = zoneOf(cfg, m.lanes[i]); let j = i; while (j + 1 < m.lanes.length && zoneOf(cfg, m.lanes[j + 1]) === z) j++; const c = color(cfg, z); const x = x0(i) + (i ? 3 : 0); const w = x0(j) + lw - x - (j === m.lanes.length - 1 ? 0 : 3);
      s += `<rect x="${x}" y="0" width="${w}" height="${area}" rx="10" fill="${c}" opacity=".13"/>`; const name = cfg[z + 'Name']; if (cfg.showZones !== false && name && wide(name, fs) + 20 < w) s += `<text class="zn" x="${x + 13}" y="${fs + 9}" style="fill:${dark(c)}">${esc(name)}</text>`; i = j + 1; }
    const oneByOne = per === 1 && m.lanes.every((l) => l.rows.every((r) => r.n === 1) || !l.rows.length) && m.lanes.some((l) => l.rows.length > 1);
    m.lanes.forEach((l, n) => {
      const z = zoneOf(cfg, l); const c = color(cfg, z); const cx = x0(n) + lw / 2; const dots = Math.ceil(l.n / per); const inRow = Math.min(k, dots); const left = cx - (inRow * (d + g) - g) / 2 + d / 2; let circles = '';
      for (let q = 0; q < dots; q++) { const row = Math.floor(q / k); const r = oneByOne ? l.rows[q] : null; circles += `<circle cx="${(left + (q % k) * (d + g)).toFixed(1)}" cy="${(bottom - d / 2 - row * (d + g)).toFixed(1)}" r="${d / 2}" fill="${c}"${r ? ` data-r="${r.i}"${picked && picked.row === r.i ? ' class="on"' : ''}` : ''} style="--d:${(Math.min(0.5, row * 0.03 + n * 0.05)).toFixed(2)}s"/>`; }
      const h = Math.ceil(dots / k) * (d + g); const label = `${l.late ? cfg.lateName : plural(l.day, cfg.dayName)}: ${plural(l.n, cfg.caseName)}`;
      s += `<g class="lane${z === 'near' || z === 'late' ? ' near' : ''}${picked && picked.lane === n ? ' on' : ''}" data-n="${n}" tabindex="0" role="button" aria-label="${esc(label)}"><rect class="hit" x="${x0(n) + 3}" y="0" width="${lw - 6}" height="${area}" rx="9"/><g class="dots${picked && picked.lane === n && picked.row !== null ? ' has-pick' : ''}">${circles}</g>${count ? `<text class="ct${l.n ? '' : ' none'}" x="${cx}" y="${bottom - h - 7}" text-anchor="middle">${N.format(l.n)}</text>` : ''}<text class="ax" x="${cx}" y="${area + fs + 7}" text-anchor="middle">${l.late ? '&gt; ' + m.E : l.day} ${esc(cfg.unit)}</text></g>`;
    });
    const fx = (m.E + 1) * lw + (late ? FLAG / 2 - 6 : 12); const fc = color(cfg, 'near'); s += `<path d="M${fx} 2V${area + 4}" stroke="${fc}" stroke-width="2.4" stroke-dasharray="6 4"/><path d="M${fx - 1.2} 0h22l-6.5 7.5 6.5 7.5h-22z" fill="${fc}"/>`;
    if (cfg.expiresText) { const w = wide(cfg.expiresText, fs - 0.5); const x = late ? fx : Math.min(fx, W - w / 2 - 1); if (x - w / 2 > (m.E + 0.5) * lw + wide(m.E + ' ' + cfg.unit, fs) / 2 + 4) s += `<text class="ax" x="${x}" y="${area + fs + 7}" text-anchor="middle" style="fill:${dark(fc)}">${esc(cfg.expiresText)}</text>`; }
    // what a dot stands for: at the top right, a line lower when the name of the zone is there
    const ky = per > 1 && wide(cfg.nearName || '', fs) + wide(`= ${plural(per, cfg.caseName)}`, fs - 1, 400) + 50 > (m.E - +cfg.nearFrom + 1) * lw ? fs + 5 : 0;
    if (per > 1) s += `<g><circle cx="${W - FLAG - 14 - wide(`= ${plural(per, cfg.caseName)}`, fs - 1, 400) - 9}" cy="${fs + 4 + ky}" r="4.5" fill="#8d93a1"/><text class="key" x="${W - FLAG - 14}" y="${fs + 8 + ky}" text-anchor="end">= ${esc(plural(per, cfg.caseName))}</text></g>`;
    box.innerHTML = svg(W, H, s, `${first && cfg.animate !== false ? 'is-in' : ''}${cfg.pulse ? ' pulse' : ''}${picked ? ' picked' : ''}`);
  }

  // ---------------------------------------------------------------- mouse and keyboard
  function onHover (e) {
    const g = e.target.closest('.lane'); if (!g) { hideTip(); return; } const m = sheet.model; const cfg = sheet.cfg; const l = m.lanes[+g.dataset.n]; const row = e.target.dataset.r !== undefined ? l.rows.find((r) => r.i === +e.target.dataset.r) : null; const t = $('tip'); const left = m.E - l.day;
    const when = l.late ? cfg.lateName : left === 0 ? `Last ${cfg.dayName} before the expiry` : `${plural(left, cfg.dayName)} left before the expiry`;
    t.innerHTML = `<b>Waiting ${l.late ? `more than ${plural(m.E, cfg.dayName)}` : l.day === 0 ? `less than 1 ${esc(cfg.dayName)}` : esc(plural(l.day, cfg.dayName))}</b>${row && row.about.length ? `<table>${row.about.slice(0, 10).map(([k, v]) => `<tr><td>${esc(k)}</td><td><b dir="auto">${esc(v)}</b></td></tr>`).join('')}</table>` : `${esc(plural(l.n, cfg.caseName))}, ${(l.n / m.total * 100).toFixed(l.n / m.total < 0.1 ? 1 : 0)}% of those waiting`}<br>${esc(when)}`; t.hidden = false;
    const X = e.clientX + 14 + t.offsetWidth > innerWidth - 4 ? e.clientX - t.offsetWidth - 14 : e.clientX + 14; const Y = e.clientY + 14 + t.offsetHeight > innerHeight - 4 ? e.clientY - t.offsetHeight - 14 : e.clientY + 14; t.style.left = Math.max(4, X) + 'px'; t.style.top = Math.max(4, Y) + 'px';
  }
  function hideTip () { $('tip').hidden = true; }
  function pick (n, row, ev) {
    if (!sheet.cfg.canPick) return; const same = picked && picked.lane === n && picked.row === row; picked = same || n === null ? null : { lane: n, row }; drawLanes(sheet.model, sheet.cfg, $('lanes'));
    sheet.select(!picked ? [] : row !== null ? [row] : sheet.model.lanes[n].rows.map((r) => r.i), ev);
  }
  const sheet = VizSheet.start({ defaults: DEFAULTS, needs: (enc) => (enc.days || []).length, build, render, dialog: { width: 600, height: 740 }, context: (m) => ({ total: m.total || 0 }) });
  sheet.ready.then(() => RawButton.setup(sheet.worksheet, () => sheet.cfg));
  $('lanes').addEventListener('mousemove', onHover); $('lanes').addEventListener('mouseleave', hideTip);
  $('lanes').addEventListener('click', (e) => { const g = e.target.closest('.lane'); if (g) pick(+g.dataset.n, e.target.dataset.r !== undefined ? +e.target.dataset.r : null, e); else if (picked && !e.target.closest('.ext-raw')) pick(null, null, e); });
  $('lanes').addEventListener('keydown', (e) => { const g = e.target.closest('.lane'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); const n = +g.dataset.n; pick(n, null); const again = $('lanes').querySelector(`[data-n="${n}"]`); if (again) again.focus(); } });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && picked) pick(null, null); });
  ExtMenu.attach(() => { hideTip(); return [ExtMenu.authoring() && { label: 'Format Extension…', icon: 'format', action: sheet.openFormat }, picked && { label: 'Clear selection', icon: 'clear', action: () => pick(null, null) }]; });
})();
