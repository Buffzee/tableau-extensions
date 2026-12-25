/* The small pictures of the cards. A guide says what is in a picture, this file draws it.
 * Numbers may be missing (they can come live from the dashboard, see live.js): then the picture shows its shape in gray, without any number.
 *   { kind: 'kpi', title, sub, value, down | up, last: [label, value], series: [numbers], color, foot: [lines] }
 *   { kind: 'split', title, sub, value, parts: [[label, value, color]] }
 *   { kind: 'notes', title, items: [[big, text, warm]] }          { kind: 'pills', title, items: [texts] }
 *   { kind: 'table', title, head, rows: [[label, ...numbers]], unit: { row: '%' } }     green = higher than the column before
 *   { kind: 'bars', title, rows: [[label, share 0-1, color, text]] }     { kind: 'donut', title, parts: [[label, value, color]] }
 *   { kind: 'lines', title, legend: [[text, color]], max, step, points, ticks: [[point, text]], lines: [{ color, from, values, last }] }
 */
(function () {
  'use strict';
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';'); const num = (x) => Number(x).toLocaleString('en-US');
  const color = (c) => (/^#[0-9a-f]{3,8}$/i.test(c) ? c : '#8e9ab5'); const r1 = (x) => +x.toFixed(1);
  const curve = (p) => p.map((b, i) => { if (!i) return 'M' + b; const a = p[i - 1]; const m = r1((a[0] + b[0]) / 2); return `C${m},${a[1]} ${m},${b[1]} ${b}`; }).join('');
  const GRAY = '#dfe3ea'; const none = '<span class="big none" aria-label="No number"></span>'; const wave = (n, s) => Array.from({ length: n }, (_, i) => 6 + 1.5 * Math.sin(i * 0.9 + s) + Math.sin(i * 0.37 + s * 2));
  const title = (p) => `<span class="t">${esc(p.title)}</span>`; const sub = (p) => (p.sub ? `<span class="s">${esc(p.sub)}</span>` : '');
  function spark (v, c) {
    const top = Math.max(...v) || 1; const p = v.map((y, i) => [r1(i * 150 / (v.length - 1) + 2), r1(36 - 30 * y / top)]); const e = p[p.length - 1];
    return `<svg viewBox="0 0 156 40" aria-hidden="true"><path d="${curve(p)}L${e[0]},40L2,40Z" fill="${c}" opacity=".1"/><path d="${curve(p)}" fill="none" stroke="${c}" stroke-width="1.8"/><circle cx="${e[0]}" cy="${e[1]}" r="2.6" fill="${c}"/></svg>`;
  }
  const DRAW = {
    kpi: (p) => `${title(p)}${sub(p)}${p.value ? `<span class="big">${esc(p.value)}</span>` : none}<span class="s">${p.down ? `<span class="dn">▼ ${esc(p.down)}</span>` : p.up ? `<span class="up">▲ ${esc(p.up)}</span>` : '&nbsp;'}</span>${p.last ? `<span class="s">${esc(p.last[0])} <b>${esc(p.last[1])}</b></span>` : ''}${p.series ? spark(p.series, color(p.color)) : !p.value && !p.rate ? spark(wave(20, p.title.length), GRAY) : ''}${p.foot ? `<span class="s foot">${p.foot.map(esc).join('<br>')}</span>` : ''}`,
    split: (p) => `${title(p)}${sub(p)}${p.value ? `<span class="big">${esc(p.value)}</span>` : none}${(p.parts || []).length ? '' : `<span class="sb"><i style="flex:1;background:${GRAY}"></i></span>`}<span class="sb"${(p.parts || []).length ? '' : ' hidden'}>${(p.parts || []).map((x) => `<i style="flex:${+x[1] || 0};background:${color(x[2])}"></i>`).join('')}</span><span class="sbl">${(p.parts || []).map((x) => `<span>${esc(x[0])}<br><b>${num(x[1])}</b></span>`).join('')}</span>`,
    notes: (p) => `${title(p)}<div class="ins">${p.items.map((x) => `<span${x[2] ? ' class="warm"' : ''}>${x[0] ? `<b>${esc(x[0])}</b>` : '<b class="none"></b>'}${esc(x[1])}</span>`).join('')}</div>`,
    pills: (p) => `${title(p)}${p.items.map((x) => `<em>${esc(x)}</em>`).join('')}`,
    table (p) {
      const cell = (row, v, i, n) => { const was = row[i]; const unit = (p.unit || {})[n] || ''; const tone = i && v !== null && was !== null && i < row.length - 2 ? (v >= was ? ' class="hi"' : ' class="lo"') : ''; return `<td${tone}>${v === null ? '–' : num(v) + unit}</td>`; };
      if (p.blank) return `${title(p)}<table class="k blank"><tr>${p.head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr>${p.blank.map((r) => `<tr><td>${esc(r)}</td>${p.head.slice(1).map(() => '<td>&nbsp;</td>').join('')}</tr>`).join('')}</table>`;
      return `${title(p)}<table class="k"><tr>${p.head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr>${p.rows.map((row, n) => `<tr><td>${esc(row[0])}</td>${row.slice(1).map((v, i) => cell(row, v, i, n)).join('')}</tr>`).join('')}</table>`;
    },
    bars: (p) => `${title(p)}<div class="bars">${p.rows.map((b) => `<div><span>${esc(b[0])}</span><u style="--w:${+b[1] || 0};--b:${color(b[2])};--v:${b[3] ? Math.round(String(b[3]).length * 6.6 + 10) : 0}px">${esc(b[3] || '')}</u></div>`).join('')}</div>`,
    donut (p) {
      if (!p.parts) return `${title(p)}<svg viewBox="0 0 200 130" aria-hidden="true" class="donut"><circle cx="100" cy="62" r="42" fill="none" stroke="${GRAY}" stroke-width="16"/></svg>`;
      const all = p.parts.reduce((a, x) => a + x[1], 0); const L = 2 * Math.PI * 38; let at = 0;
      const arcs = p.parts.map((x) => { const s = x[1] / all; const a = `<circle cx="100" cy="52" r="38" stroke="${color(x[2])}" stroke-dasharray="${r1(s * L)} ${r1(L)}" transform="rotate(${r1(at * 360 - 90)} 100 52)"/>`; at += s; return a; }).join('');
      return `${title(p)}<svg viewBox="0 0 200 ${100 + 15 * p.parts.length}" aria-hidden="true" class="donut"><g fill="none" stroke-width="15">${arcs}</g><text x="100" y="57" text-anchor="middle" font-size="15" font-weight="900" fill="#1f2a44">${num(all)}</text>${p.parts.map((x, i) => `<text x="100" y="${112 + 15 * i}" text-anchor="middle" font-size="11" fill="#4b5670">${esc(x[0])} ${num(x[1])} | ${r1(x[1] / all * 100)}%</text>`).join('')}</svg>`;
    },
    lines (p) {
      if (!p.lines) { const v = wave(24, p.title.length); return `${title(p)}<svg viewBox="0 0 420 110" aria-hidden="true"><path d="${curve(v.map((y, i) => [r1(4 + i * 412 / 23), r1(100 - y * 9)]))}" fill="none" stroke="${GRAY}" stroke-width="3"/></svg>`; }
      const W = 420; const H = 140; const X = (i) => r1(34 + i * (W - 50) / (p.points - 1)); const Y = (v) => r1(H - 18 - (H - 28) * v / p.max); const k = (y) => (p.max > 1000 ? y / 1000 + 'K' : y); let grid = '';
      for (let y = 0; y <= p.max; y += p.step) grid += `<line x1="30" x2="${W}" y1="${Y(y)}" y2="${Y(y)}" stroke="#e9ecf2"/><text x="26" y="${Y(y) + 4}" text-anchor="end" font-size="11" fill="#6b7488">${k(y)}</text>`;
      const line = (l) => {
        const c = color(l.color); const from = l.from || 0; const q = l.values.map((v, i) => [X(from + i), Y(v)]); const e = q[q.length - 1];
        return `${l.fill ? `<path d="${curve(q)}L${e[0]},${H - 18}L${q[0][0]},${H - 18}Z" fill="${c}" opacity=".12"/>` : ''}<path d="${curve(q)}" fill="none" stroke="${c}" stroke-width="2.1"/>${l.last ? `<circle cx="${e[0]}" cy="${e[1]}" r="3.4" fill="#fff" stroke="${c}" stroke-width="2"/><text x="${e[0] + 2}" y="${e[1] - 8}" font-size="12" font-weight="700" text-anchor="middle" fill="#1f2a44">${esc(l.last)}</text>` : ''}`;
      };
      return `${title(p)}<span class="s leg">${p.legend.map((g) => `<b style="--c:${color(g[1])}">${esc(g[0])}</b>`).join('')}</span><svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${grid}${p.lines.map(line).join('')}${p.ticks.map((t) => `<text x="${X(t[0])}" y="${H - 3}" font-size="11" text-anchor="${t[0] ? 'middle' : 'start'}" fill="#6b7488">${esc(t[1])}</text>`).join('')}</svg>`;
    }
  };
  window.GuidePictures = { esc, draw: (c) => (c.picture && DRAW[c.picture.kind] ? DRAW[c.picture.kind](c.picture) : `<span class="t">${esc(c.title)}</span>`), kind: (c) => (c.picture || {}).kind || 'none' };
})();
