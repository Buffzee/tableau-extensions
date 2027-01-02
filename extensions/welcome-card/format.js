/* Format Extension dialog for Welcome Card. The common parts are in shared/format-dialog.js */
/* global FormatDialog, WelcomeMoment, WelcomePerson */
'use strict';

(function () {
  const { esc, SVG } = FormatDialog; const $ = (id) => document.getElementById(id); const SIZE = 128;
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
  const P = WelcomePerson; const people = () => fd.cfg.photos; const users = () => Object.keys(people()); const many = (n, one, more) => `${n} ${n === 1 ? one : more}`;
  const say = (t, bad) => { $('photoMsg').textContent = t; $('photoMsg').className = 'fx-hint ' + (bad ? 'err' : 'ok'); };
  const kb = () => Math.ceil(JSON.stringify(people()).length / 1024);
  function draw () {
    $('photos').innerHTML = users().map((u) => {
      const p = people()[u]; const who = esc(p.name || u); const src = P.ok(p.src) ? p.src : '';
      return `<div class="it" data-user="${esc(u)}"><div class="it-head"><button type="button" class="ph" data-do="photo" title="${src ? 'Change' : 'Add'} the photo" aria-label="${src ? 'Change' : 'Add'} the photo of ${who}">${src ? `<img src="${esc(src)}" alt="">` : esc(P.initials(p.name || P.plain(u))) || '+'}</button>` +
        `<label>User name<input type="text" data-is="user" value="${esc(u)}" maxlength="120" dir="auto"></label><label>Name<input type="text" data-is="name" value="${esc(p.name || '')}" maxlength="80" dir="auto" placeholder="from Tableau"></label><label>Title<input type="text" data-is="title" value="${esc(p.title || '')}" maxlength="60" dir="auto" placeholder="none"></label>` +
        `${src ? `<button type="button" class="sq" data-do="nophoto" title="Take the photo away, keep the person" aria-label="Take away the photo of ${who}">${SVG.off}</button>` : ''}<button type="button" class="sq" data-do="drop" title="Remove this person" aria-label="Remove ${who}">${SVG.bin}</button></div></div>`;
    }).join('');
    $('copyList').disabled = !users().length;
    $('youAre').textContent = fd.ctx.user ? `Your own user name, as Tableau sends it: ${fd.ctx.user}` : 'Nothing is on User, so people are found by their full name in Tableau. To find them by user name, drag a calculated field with USERNAME() in it to User.';
  }
  const done = (t, bad) => { draw(); fd.schedule(); say(t, bad); };
  // a new user name keeps the person in the same place of the list
  function rename (from, to) { fd.cfg.photos = Object.fromEntries(Object.entries(people()).map(([k, v]) => [k === from ? to : k, v])); }
  function change (u, set) { const v = { ...people()[u], ...set }; Object.keys(v).forEach((k) => { if (!v[k]) delete v[k]; }); people()[u] = v; }

  // a square from the middle, a little higher for a portrait, 128 by 128: a few KB
  async function small (file) {
    const url = URL.createObjectURL(file); try {
      const img = new Image(); img.src = url; await img.decode(); const s = Math.min(img.naturalWidth, img.naturalHeight); if (!s) throw new Error('empty'); const c = document.createElement('canvas'); c.width = c.height = SIZE; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, SIZE, SIZE); g.imageSmoothingQuality = 'high';
      g.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) * 0.25, s, s, 0, 0, SIZE, SIZE); return c.toDataURL('image/jpeg', 0.82);
    } finally { URL.revokeObjectURL(url); }
  }
  const unread = (names) => (names.length ? ` Could not be read as a picture: ${names.join(', ')}. Use JPG or PNG.` : '');
  $('newPhotos').addEventListener('change', async (e) => {
    const files = [...e.target.files]; e.target.value = ''; const bad = []; let put = 0; let fresh = '';
    for (const f of files) {
      let src; try { src = await small(f); } catch (x) { bad.push(f.name); continue; }
      const name = P.fromFile(f.name); const u = P.find(people(), [name]); if (!u) fresh = name; change(u || name, { src }); put++;
    }
    done(`${many(put, 'photo', 'photos')} added. The list: ${many(users().length, 'person', 'people')}, ${kb()} KB.${fresh ? ' Check the user names below.' : ''}${unread(bad)}`, bad.length);
    if (put === 1 && fresh) { const i = rowOf(fresh).querySelector('[data-is=user]'); i.focus(); i.select(); }
  });
  const rowOf = (u) => [...$('photos').children].find((r) => r.dataset.user === u); let target = '';
  $('onePhoto').addEventListener('change', async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f || !people()[target]) return; try { change(target, { src: await small(f) }); done(`New photo: ${people()[target].name || target}.`); } catch (x) { say(unread([f.name]).trim(), true); } });

  $('photos').addEventListener('click', (e) => {
    const b = e.target.closest('[data-do]'); if (!b) return; const u = b.closest('.it').dataset.user; const who = people()[u].name || u;
    if (b.dataset.do === 'photo') { target = u; $('onePhoto').click(); } else if (b.dataset.do === 'nophoto') { change(u, { src: '' }); done(`Photo taken away: ${who}. The circle shows the initials.`); } else { delete people()[u]; done(`Removed: ${who}.`); }
  });
  $('photos').addEventListener('change', (e) => {
    const el = e.target; const row = el.closest('.it'); const u = row.dataset.user; const v = el.value.trim();
    if (el.dataset.is === 'name') { change(u, { name: v }); el.value = v; fd.schedule(); say(v ? `Name of ${u}: ${v}.` : `${u} has the name from Tableau.`); return; }
    if (el.dataset.is === 'title') { change(u, { title: v }); el.value = v; fd.schedule(); say(v ? `Title of ${u}: ${v}.` : `${u} has no title.`); return; }
    const twin = users().find((k) => k !== u && P.key(k) === P.key(v)); if (!v || twin) { el.value = u; say(v ? `${v} is already in the list.` : 'The user name can not be empty.', true); return; }
    // the row stays as it is, so that the next field keeps the cursor
    rename(u, v); el.value = v; row.dataset.user = v; fd.schedule(); say(`Changed: ${u} is now ${v}.`);
  });

  const openList = (text, hint, take) => { $('listBox').hidden = false; $('listText').value = text; $('useList').hidden = !take; $('listHint').textContent = hint; $('listText').focus(); if (text) $('listText').select(); };
  $('pasteList').addEventListener('click', () => openList('', 'One person per line: user name, name, title. The name and the title may be left out. Columns copied from Excel in this order work too. Or paste here what "Copy this list" gave you on another sheet: this list then becomes the same as that one.', true));
  $('closeList').addEventListener('click', () => { $('listBox').hidden = true; });
  $('copyList').addEventListener('click', async () => {
    const code = P.toCode(people()); openList(code, 'It holds the photos too: do not share it outside your company.', false); const ok = await copyText(code); $('listText').focus(); $('listText').select();
    say(ok ? `Copied: ${many(users().length, 'person', 'people')}. On the other sheet: People → Paste a list… → Use this list.` : 'This window does not allow the button to copy. The text is selected: press Ctrl + C (⌘ C on a Mac).');
  });
  function useList () {
    const r = P.readList($('listText').value); if (r.error) { say(r.error, true); return false; }
    if (r.all) fd.cfg.photos = r.all; else r.rows.forEach(([u, name, title]) => { const k = P.find(people(), [u]); change(k || u, { ...(name && { name }), ...(title && { title }) }); if (k && k !== u) rename(k, u); });
    $('listText').value = ''; $('listBox').hidden = true; done(r.all ? `This list is now the same as the other one: ${many(users().length, 'person', 'people')}.` : `${many(r.rows.length, 'person', 'people')} read. Now press Add photos…, or click a circle.`); return true;
  }
  $('useList').addEventListener('click', useList);
  // OK pressed with a list still in the box: it is used, not lost
  $('ok').addEventListener('click', (e) => { if (!$('listBox').hidden && !$('useList').hidden && $('listText').value.trim() && !useList()) { e.stopImmediatePropagation(); document.querySelector('#tabs [data-tab=photos]').click(); $('listText').focus(); } }, true);
  // Reset is for the look: the people took work, they stay
  $('reset').addEventListener('click', () => { const keep = people(); setTimeout(() => { fd.cfg.photos = keep; done(users().length ? 'The people stayed. Remove them one by one if you want.' : ''); }); });
})();
