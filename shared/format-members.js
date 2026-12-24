/* The list of names in a Format dialog: color, order, another name, and texts per name.
 *   FormatMembers.draw(fd, host, { fields: [{ id, label, ph, area }], color: true, order: true, only: (member) => true })
 * The names come from fd.ctx.members = [{ name, color }]; the settings go to fd.cfg.members by name.
 */
/* global FormatDialog, MemberColors */
(function () {
  'use strict';
  const { get, put, esc, same, SVG } = FormatDialog; let open = null;
  function draw (fd, host, o) {
    const now = (fd.ctx.members || []).filter((m) => !o.only || o.only(m)); const place = (m) => +get(fd.cfg.members, m.name).place || 1e6; const list = now.map((m, i) => [m, i]).sort((a, b) => place(a[0]) - place(b[0]) || a[1] - b[1]).map((x) => x[0]);
    if (!list.length) { host.innerHTML = '<p class="fx-hint">The names appear here once the sheet has data.</p>'; return; }
    host.innerHTML = list.map((m, i) => { const c = get(fd.cfg.members, m.name); const fields = (o.fields || []).filter((f) => !f.only || f.only(m)); const is = open !== null && same(open, m.name);
      return `<div class="it${is ? ' open' : ''}" data-m="${esc(m.name)}"><div class="it-head">${o.color === false ? '' : `<input type="color" data-f="color" value="${MemberColors.hex(c.color) || MemberColors.hex(m.color) || '#757a85'}" aria-label="Color of ${esc(m.name)}">`}<input class="grow" type="text" data-f="name" dir="auto" maxlength="60" value="${esc(c.name || '')}" placeholder="${esc(m.name)}" aria-label="Another name for ${esc(m.name)}">${o.order === false ? '' : `<span class="mvs"><button type="button" class="mv" data-mv="-1" ${i ? '' : 'disabled'} aria-label="Up">▲</button><button type="button" class="mv" data-mv="1" ${i < list.length - 1 ? '' : 'disabled'} aria-label="Down">▼</button></span>`}${fields.length ? `<button type="button" class="sq" data-more aria-expanded="${is}" aria-label="Texts of ${esc(m.name)}">${SVG.down}</button>` : ''}</div>${fields.length ? `<div class="it-body"${is ? '' : ' hidden'}>${fields.map((f) => `<label class="fx-field">${f.label}${f.small ? ` <small>${f.small}</small>` : ''} ${f.area ? `<textarea rows="3" data-f="${f.id}" dir="auto" placeholder="${esc(f.ph || '')}">${esc(c[f.id] || '')}</textarea>` : `<input type="text" data-f="${f.id}" dir="auto" maxlength="160" value="${esc(c[f.id] || '')}" placeholder="${esc(f.ph || '')}">`}</label>`).join('')}</div>` : ''}</div>`; }).join('');
    host.oninput = (e) => { const f = e.target.dataset.f; if (!f) return; put(fd.cfg.members, e.target.closest('.it').dataset.m, { [f]: e.target.value.trim() }); fd.schedule(); e.stopPropagation(); };
    host.onclick = (e) => {
      const b = e.target.closest('button'); if (!b) return; const n = b.closest('.it').dataset.m;
      if ('more' in b.dataset) { open = open !== null && same(open, n) ? null : n; draw(fd, host, o); } else if (b.dataset.mv) { const i = list.findIndex((m) => m.name === n); const j = i + +b.dataset.mv; [list[i], list[j]] = [list[j], list[i]]; list.forEach((m, k) => put(fd.cfg.members, m.name, { place: k + 1 })); draw(fd, host, o); fd.schedule(); }
    };
  }
  window.FormatMembers = { draw };
})();
