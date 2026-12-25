/* What every Format Extension dialog of ours does the same way: live preview, Cancel puts everything back, tabs,
 * ready-made looks and the style code. Fields with a name in the defaults need no code of their own.
 *
 *   const fd = FormatDialog.start({
 *     prefix: 'RT1', name: 'Rich Table',       the style code starts with the prefix
 *     nums: ['titleSize'],                     settings kept as numbers
 *     looks: [{ name, text, pv, set }],        ready-made looks (optional)
 *     byName: ['cols', 'members'],             settings by name: a style code adds to them
 *     refresh: (cfg, ctx) => {},               after every change: show and hide fields
 *     fill: (cfg, ctx) => {},                  draw the parts that are not plain fields
 *   });
 *   fd.cfg, fd.ctx, fd.schedule() (save soon), fd.fill()
 *   FormatDialog.get(obj, name) and FormatDialog.put(obj, name, change)      settings by name, whatever the case of the letters
 */
/* global tableau */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id); const clone = (o) => JSON.parse(JSON.stringify(o)); const same = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
  const SVG = {
    down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>',
    off: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18"/><path d="M10.6 5.1A10.4 10.4 0 0 1 22 12a11 11 0 0 1-2.3 3.4M6.5 6.6A11.3 11.3 0 0 0 2 12c1.7 4 5.5 7 10 7 1.7 0 3.3-.4 4.7-1.2"/><path d="M9.9 10a3 3 0 0 0 4.2 4.2"/></svg>',
    bin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>'
  };
  const keyOf = (obj, name) => Object.keys(obj || {}).find((k) => same(k, name));
  const get = (obj, name) => (obj || {})[keyOf(obj, name)] || {};
  function put (obj, name, change) { const k = keyOf(obj, name) || name; const v = { ...(obj[k] || {}), ...change }; Object.keys(v).forEach((x) => { if (v[x] === '' || v[x] === undefined || v[x] === null) delete v[x]; }); if (Object.keys(v).length) obj[k] = v; else delete obj[k]; }

  function start (o) {
    const form = $('form'); const nums = new Set(o.nums || []); let timer = 0; let original = null;
    const fd = { cfg: {}, ctx: {}, defaults: {} };
    const refresh = () => { if (o.refresh) o.refresh(fd.cfg, fd.ctx); };
    fd.fill = () => {
      for (const el of form.elements) { if (!el.name || !(el.name in fd.defaults)) continue; if (el.type === 'checkbox') el.checked = !!fd.cfg[el.name]; else el.value = fd.cfg[el.name]; }
      refresh(); if (o.fill) o.fill(fd.cfg, fd.ctx);
    };
    async function save () { clearTimeout(timer); try { tableau.extensions.settings.set('config', JSON.stringify(fd.cfg)); await tableau.extensions.settings.saveAsync(); } catch (e) { console.warn('Could not save settings', e); } }
    fd.schedule = () => { clearTimeout(timer); timer = setTimeout(save, 250); };
    function msg (t, ok) { const m = $('presetMsg'); m.textContent = t; m.className = 'fx-hint ' + (ok ? 'ok' : 'err'); }
    async function copyCode () {
      const code = o.prefix + ':' + btoa(unescape(encodeURIComponent(JSON.stringify(fd.cfg)))); const t = $('presetCode'); t.hidden = false; t.value = code; t.select(); $('codeRow').hidden = true; const ok = await copyText(code);
      msg(ok ? 'Copied. On the other sheet: Presets → Paste style code.' : 'This window does not allow the button to copy. The code above is selected: press Ctrl + C (⌘ C on a Mac).', true);
    }
    // a code may hold only some settings: the others stay as they are
    // The code may come with other text around it (a whole setup file), or broken into lines
    function readCode (text) {
      const at = text.lastIndexOf(o.prefix + ':'); if (at < 0) return { none: true }; const rest = text.slice(at + o.prefix.length + 1).trim(); const joined = rest.replace(/\s+/g, '');
      for (const t of [rest.split(/\s/)[0], joined.match(/^[A-Za-z0-9+/]*=*/)[0]]) { try { const v = JSON.parse(decodeURIComponent(escape(atob(t)))); if (isObj(v)) return { v }; } catch (e) { /* the next one */ } }
      return { size: joined.length + o.prefix.length + 1 };
    }
    let applied = ''; // what is in the box and already in use
    function useCode () {
      const text = $('presetCode').value; const { v: st, none, size } = readCode(text); if (!st) { msg(none ? `This is not a ${o.name} style code. It starts with ${o.prefix}:` : `Only a part of the code arrived (${size.toLocaleString('en-US')} characters). Copy all of it, from ${o.prefix}: to the end.`, false); return false; }
      Object.keys(st).forEach((k) => {
        if (!(k in fd.defaults) || typeof st[k] !== typeof fd.defaults[k] || Array.isArray(st[k]) !== Array.isArray(fd.defaults[k])) return;
        if ((o.byName || []).includes(k)) Object.keys(st[k]).forEach((n) => { if (!isObj(st[k][n])) return; const old = keyOf(fd.cfg[k], n); if (old) delete fd.cfg[k][old]; fd.cfg[k][n] = st[k][n]; }); else fd.cfg[k] = st[k];
      });
      applied = text; fd.fill(); fd.schedule(); msg('Applied.', true); return true;
    }
    async function init () {
      const payload = await tableau.extensions.initializeDialogAsync(); try { const p = JSON.parse(payload || '{}'); fd.ctx = p.ctx || {}; fd.defaults = p.defaults || {}; } catch (e) { /* empty */ }
      original = tableau.extensions.settings.get('config') || null; let saved = {}; try { saved = original ? JSON.parse(original) : {}; } catch (e) { saved = {}; }
      fd.cfg = clone({ ...fd.defaults, ...saved });
      const ver = document.querySelector('meta[name="ext-version"]'); if (ver) document.querySelector('.fx-top p').textContent += ` · v${ver.content}`;
      if (o.looks && $('looks')) $('looks').innerHTML = o.looks.map((l, i) => `<button type="button" data-preset="${i}"><i class="pv" style="background:${l.pv}"></i><b>${l.name}</b><span>${l.text}</span></button>`).join('');
      fd.fill();
      form.addEventListener('submit', (e) => e.preventDefault());
      form.addEventListener('input', (e) => { const el = e.target; if (!el.name || !(el.name in fd.defaults)) return; fd.cfg[el.name] = el.type === 'checkbox' ? el.checked : nums.has(el.name) ? +el.value : el.value; refresh(); fd.schedule(); });
      form.addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.tab) { document.querySelectorAll('#tabs button').forEach((x) => x.classList.toggle('on', x === b)); document.querySelectorAll('.fx-tab').forEach((p) => { p.hidden = p.dataset.pane !== b.dataset.tab; }); } else if (b.dataset.preset) { Object.assign(fd.cfg, clone(o.looks[+b.dataset.preset].set)); fd.fill(); fd.schedule(); } else if (b.id === 'copyCode') copyCode(); else if (b.id === 'useCode') useCode(); else if (b.id === 'pasteCode') { const t = $('presetCode'); t.hidden = false; t.value = ''; t.focus(); $('codeRow').hidden = false; msg('', true); }
      });
      // a pasted code works at once; what is still in the box when OK is pressed is not lost either
      const box = $('presetCode'); if (box) box.addEventListener('input', () => { if (!$('codeRow').hidden && box.value.length > 40) useCode(); });
      $('ok').addEventListener('click', async () => { if (box && !$('codeRow').hidden && box.value.trim() && box.value !== applied && !useCode()) { const pane = box.closest('.fx-tab'); const tab = pane && document.querySelector(`#tabs [data-tab="${pane.dataset.pane}"]`); if (tab) tab.click(); box.focus(); return; } await save(); tableau.extensions.ui.closeDialog('ok'); });
      $('cancel').addEventListener('click', async () => {
        clearTimeout(timer); if (original === null) tableau.extensions.settings.erase('config'); else tableau.extensions.settings.set('config', original);
        try { await tableau.extensions.settings.saveAsync(); } catch (e) { /* ignore */ } tableau.extensions.ui.closeDialog('cancel');
      });
      $('reset').addEventListener('click', () => { fd.cfg = clone(fd.defaults); fd.fill(); fd.schedule(); });
    }
    fd.ready = init().catch((e) => { document.body.innerHTML = '<p style="padding:20px">Could not open the format dialog: ' + esc(e.message || e) + '</p>'; });
    return fd;
  }
  window.FormatDialog = { start, get, put, esc, same, SVG };
})();
