/* The style codes on a guide page: one block per picture, with its code, a copy button and fields to put your own names in.
 * Runs in the reader's browser only: nothing that is typed here leaves the page.
 *
 *   window.STYLE_CODES = {                     (extensions/<id>/style-codes.js)
 *     prefix: 'RL1', name: 'Range Lanes',
 *     codes: [{ title, image, alt, fields: [[shelf, field]], names: [[name, what it is]], words: [{ at: [path], where }], set: { settings } }]
 *   };
 *   <div id="codes"></div>                     filled by this file
 */
(function () {
  'use strict';
  const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o); const clone = (o) => JSON.parse(JSON.stringify(o));
  const encode = (prefix, set) => prefix + ':' + btoa(unescape(encodeURIComponent(JSON.stringify(set))));
  const quote = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  // A name of the data can be a whole text, inside SUM(…), a line of a list, or between { } and [ ]. Running text is left alone.
  function swap (text, from, to) {
    if (text === from) return to; const own = text.match(/^((?:m:)?(?:[A-Z][A-Z0-9]*\()?)(.*?)(\)?)$/s); if (own && own[2] === from && own[1]) return own[1] + to + own[3];
    let s = text.split('\n').map((l) => (l === from ? to : l.startsWith(from + ' = ') ? to + l.slice(from.length) : l)).join('\n');
    const word = new RegExp(`(^|[^\\p{L}\\p{N}])${quote(from)}(?![\\p{L}\\p{N}])`, 'gu');
    s = s.replace(/\{[^{}]*\}/g, (t) => t.replace(word, (_, b) => b + to)); return s.split(`[${from}]`).join(`[${to}]`);
  }
  function renameOne (o, from, to, top) {
    if (typeof o === 'string') return swap(o, from, to); if (Array.isArray(o)) return o.map((x) => renameOne(x, from, to));
    if (!isObj(o)) return o; const out = {}; Object.keys(o).forEach((k) => { out[top ? k : swap(k, from, to)] = renameOne(o[k], from, to); }); return out;
  }
  // all at once, so that two names can also change places
  function rename (set, list) {
    const todo = list.filter(([a, b]) => b && a !== b); let out = clone(set);
    todo.forEach(([a], i) => { out = renameOne(out, a, `\u0001${i}\u0002`, true); }); todo.forEach(([, b], i) => { out = renameOne(out, `\u0001${i}\u0002`, b, true); }); return out;
  }
  const at = (o, path) => path.reduce((x, k) => (x === undefined || x === null ? undefined : x[k]), o);
  function put (o, path, v) { const p = at(o, path.slice(0, -1)); if (p) p[path[path.length - 1]] = v; }

  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); kids.flat().forEach((k) => k && e.append(k)); return e; };
  function block (data, c, n) {
    const names = new Map(); const words = new Map(); const area = el('textarea', { readOnly: true, rows: 3, spellcheck: false }); area.setAttribute('aria-label', `Style code: ${c.title}`);
    const say = el('span', { className: 'sc-say' }); say.setAttribute('role', 'status');
    const make = () => { const set = clone(c.set); words.forEach((v, i) => put(set, c.words[i].at, v)); return encode(data.prefix, rename(set, [...names])); };
    const show = () => { area.value = make(); say.textContent = names.size + words.size ? 'The code has your names now.' : ''; };
    const input = (value, label, on) => { const i = value.includes('\n') || value.length > 60 ? el('textarea', { value, rows: Math.min(6, value.split('\n').length + 1) }) : el('input', { type: 'text', value }); i.dir = 'auto'; i.setAttribute('aria-label', label); i.addEventListener('input', () => { on(i.value); show(); }); return i; };
    const copy = el('button', { type: 'button', className: 'btn', textContent: 'Copy code' });
    copy.addEventListener('click', async () => { area.focus(); area.select(); const ok = await copyText(area.value); say.textContent = ok ? 'Copied. Paste it in Format Extension.' : 'The code is selected: press Ctrl + C (⌘ C on a Mac).'; });
    const inputs = [];
    const row = (from, note, i) => { inputs.push([i, i.value]); return el('tr', {}, el('td', {}, el('b', { textContent: from, dir: 'auto' }), note ? el('small', { textContent: note }) : null), el('td', {}, i)); };
    const nameRows = (c.names || []).map(([x, what]) => row(x, what, input(x, `Your name for ${x}`, (v) => { if (v.trim() && v.trim() !== x) names.set(x, v.trim()); else names.delete(x); })));
    const wordRows = (c.words || []).map((w, i) => { const was = at(c.set, w.at); return row(w.where, '', input(was, w.where, (v) => { if (v !== was) words.set(i, v); else words.delete(i); })); });
    const table = (head, rows) => el('div', { className: 'tbl' }, el('table', {}, el('tr', {}, head.map((h) => el('th', { textContent: h }))), rows));
    const back = el('button', { type: 'button', className: 'sc-back', textContent: 'Back to the sample' }); back.addEventListener('click', () => { inputs.forEach(([i, v]) => { i.value = v; }); names.clear(); words.clear(); show(); });
    const own = nameRows.length || wordRows.length ? el('details', {}, el('summary', { textContent: 'Put your own names in' }),
      nameRows.length ? el('p', { textContent: 'Names from the data. Write yours exactly as Tableau shows them.' }) : null, nameRows.length ? table(['In the sample', 'In your data'], nameRows) : null,
      wordRows.length ? el('p', { textContent: 'Words on the chart. Write what you like. You can also change them later, in the place named on the left.' }) : null, wordRows.length ? table(['In Format Extension', 'Your words'], wordRows) : null, back) : null;
    const fields = (c.fields || []).length ? el('p', { className: 'sc-fields' }, 'Fields in the picture: ', c.fields.map(([s, f], i) => [i ? ' · ' : '', el('b', { textContent: s }), ` ${f}`]).flat()) : null;
    show(); return el('div', { className: 'sc', id: `code-${n + 1}` }, el('h3', { textContent: c.title }), c.image ? el('img', { src: c.image, alt: c.alt || '', loading: 'lazy' }) : null, fields, area, el('div', { className: 'sc-row' }, copy, say), own);
  }
  function draw () { const host = document.getElementById('codes'); const data = window.STYLE_CODES; if (host && data) host.replaceChildren(...data.codes.map((c, i) => block(data, c, i))); }
  window.StyleCode = { encode, rename, swap };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', draw); else draw();
})();
