/* Format Extension dialog for Welcome Card. The common parts are in shared/format-dialog.js */
/* global FormatDialog, WelcomeMoment, WelcomePerson */
'use strict';

(function () {
  const { put, esc, same, SVG } = FormatDialog; const $ = (id) => document.getElementById(id); const SIZE = 128;
  const look = (set) => ({ box: true, ring: true, colors: true, ...set });
  const fd = FormatDialog.start({
    prefix: 'WC1', name: 'Welcome Card', byName: ['photos'],
    looks: [
      { name: 'Bar', text: 'White bar, the refresh in color', pv: 'linear-gradient(90deg,#fff 62%,#e6f5ec 62%);box-shadow:inset 0 0 0 1px #e3e5ec', set: look({}) },
      { name: 'Quiet bar', text: 'White bar, one color', pv: '#fff;box-shadow:inset 0 0 0 1px #e3e5ec', set: look({ ring: false, colors: false }) },
      { name: 'Open', text: 'No bar, the refresh in color', pv: 'linear-gradient(90deg,#f3f4f7 62%,#e6f5ec 62%)', set: look({ box: false }) },
      { name: 'Plain', text: 'No bar, one color', pv: '#f3f4f7', set: look({ box: false, ring: false, colors: false }) }
    ],
    refresh: (cfg, ctx) => {
      $('bgColorField').hidden = cfg.background !== 'custom'; const bad = cfg.due && !/^([01]?\d|2[0-3]):[0-5]\d$/.test(cfg.due); const on = ctx.on || {}; const day = (a) => `${WelcomeMoment.dayText(a.day, true)} ${WelcomeMoment.clock(a)}`.trim();
      $('untilNow').textContent = ctx.until ? `Read just now: ${day(ctx.until)}.` : on.until ? 'The field on Data until has no date.' : 'Nothing is on Data until, so this part is not shown.';
      $('refreshNow').className = 'fx-hint' + (bad ? ' err' : ''); $('refreshNow').textContent = bad ? 'Write the time like 08:00.' : ctx.refresh ? `Read just now: ${day(ctx.refresh)}. ${WelcomeMoment.late(ctx.refresh, WelcomeMoment.now(cfg.zone), cfg.due) ? 'That is late.' : 'That is on time.'}` : on.refresh ? 'The field on Last refresh has no date.' : 'Nothing is on Last refresh, so this part is not shown.';
    },
    fill: () => draw()
  });
  const say = (t, bad) => { $('photoMsg').textContent = t; $('photoMsg').className = 'fx-hint ' + (bad ? 'err' : 'ok'); };
  function draw () {
    const p = fd.cfg.photos || {}; $('photos').innerHTML = Object.keys(p).filter((u) => WelcomePerson.ok(p[u].src)).map((u) => `<div class="it"><div class="it-head"><img class="ph" src="${esc(p[u].src)}" alt=""><span class="grow it-name" title="${esc(u)}">${esc(u)}</span><button type="button" class="sq" data-drop="${esc(u)}" title="Remove this photo" aria-label="Remove the photo of ${esc(u)}">${SVG.bin}</button></div></div>`).join('');
    $('youAre').textContent = fd.ctx.user ? `Your own user name, as Tableau sends it: ${fd.ctx.user}` : 'For photos, drag a calculated field with USERNAME() in it to User. Without it, write the full name here as Tableau shows it.';
  }
  // a square from the middle, a little higher for a portrait, 128 by 128: a few KB
  async function small (file) {
    const url = URL.createObjectURL(file); try {
      const img = new Image(); img.src = url; await img.decode(); const s = Math.min(img.naturalWidth, img.naturalHeight); if (!s) throw new Error('empty'); const c = document.createElement('canvas'); c.width = c.height = SIZE; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, SIZE, SIZE); g.imageSmoothingQuality = 'high';
      g.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) * 0.25, s, s, 0, 0, SIZE, SIZE); return c.toDataURL('image/jpeg', 0.82);
    } finally { URL.revokeObjectURL(url); }
  }
  async function add () {
    const f = $('newPhoto').files[0]; const u = $('newUser').value.trim(); if (!f) return; if (!u) { say('Write the user name too.', true); return; }
    try { const src = await small(f); const old = Object.keys(fd.cfg.photos).find((k) => same(k, u)); if (old) delete fd.cfg.photos[old]; put(fd.cfg.photos, u, { src }); $('newPhoto').value = ''; $('newUser').value = ''; draw(); fd.schedule(); say(`Added: ${u} (${Math.round(src.length / 1024)} KB).`); } catch (e) { say('This file could not be read as a picture. Use a JPG or PNG.', true); }
  }
  $('newPhoto').addEventListener('change', add); $('newUser').addEventListener('change', add);
  $('photos').addEventListener('click', (e) => { const b = e.target.closest('[data-drop]'); if (!b) return; delete fd.cfg.photos[b.dataset.drop]; draw(); fd.schedule(); say(`Removed: ${b.dataset.drop}.`); });
})();
