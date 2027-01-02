/* The initials of a name, and the people the author added: a photo, a better name. The name itself is tidied by StoryViewer. */
(function () {
  'use strict';
  const HALF = /^(abd|abdul|abdel|abdal|abdur|abu|abo|bin|ibn|umm|عبد|أبو|ابو|أم|بن|ابن)$/i; // half of a name: "Abdul Rahman"
  // the first letter of the first two names: Sara Adams → SA, Abdul Rahman Saleh → AS, Sara → SA
  function initials (name) {
    const w = String(name || '').split(/\s+/).map((x) => x.replace(/[^\p{L}\p{M}'-]/gu, '')).filter(Boolean); if (!w.length) return '';
    let i = 0; while (i < w.length - 1 && HALF.test(w[i])) i++; const second = w[i + 1];
    const letters = second ? [[...w[0]][0], [...second][0]] : [...w[0]].slice(0, 2); const s = letters.join('').toUpperCase(); return /\p{Script=Arabic}/u.test(s) ? letters.join('\u200c') : s; // Arabic letters stay apart
  }
  const key = (u) => String(u ?? '').trim().toLowerCase();
  const ok = (src) => /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(src || '');
  // "D360\Sara.Adams", "sara.adams@company.com", "Sara Adams" and "sara_adams" are the same person
  const plain = (u) => String(u ?? '').trim().replace(/^.*\\/, '').replace(/@.*$/, '').replace(/[._-]+/g, ' ').trim();
  const loose = (u) => plain(u).toLowerCase().replace(/\s+/g, '');
  // the name in the list of the first of these users. The very same name wins over a similar one
  function find (people, users) { const all = Object.keys(people || {}); for (const f of [key, loose]) for (const u of users) { const v = f(u); const k = v && all.find((x) => f(x) === v || (f === loose && loose(people[x].name) === v)); if (k) return k; } return ''; }
  const person = (people, users) => { const p = (people || {})[find(people, users)] || {}; return { src: ok(p.src) ? p.src : '', name: String(p.name || ''), title: String(p.title || '') }; };
  // "sara.adams (1).jpg" → sara.adams
  const fromFile = (f) => String(f).replace(/\.(jpe?g|png|webp|gif|bmp|heic|heif|avif|tiff?)$/i, '').replace(/(\s*\(\d+\)|\s+-\s+copy|\s+copy)+$/i, '').trim() || 'photo';
  const PREFIX = 'WC1:';
  const toCode = (photos) => PREFIX + btoa(unescape(encodeURIComponent(JSON.stringify({ photos }))));
  // what was pasted: a code of another sheet (the whole list), or lines "user name, name, title"
  function readList (text) {
    const at = text.indexOf(PREFIX);
    if (at >= 0) {
      let v; try { v = JSON.parse(decodeURIComponent(escape(atob(text.slice(at + PREFIX.length).replace(/\s+/g, ''))))).photos; } catch (e) { return { error: 'Only a part of the code arrived. Copy all of it.' }; }
      if (!v || typeof v !== 'object' || !Object.keys(v).length) return { error: 'This code has no people in it.' };
      const all = {}; Object.keys(v).forEach((u) => { const p = v[u] || {}; if (key(u)) all[u] = { ...(ok(p.src) && { src: p.src }), ...(p.name && { name: String(p.name) }), ...(p.title && { title: String(p.title) }) }; }); return { all };
    }
    const rows = text.split(/\r?\n/).map((l) => { const cut = /\t/.test(l) ? /\t/ : /;/.test(l) ? /;/ : /[,،]/; const c = l.split(cut); return [c[0], c[1] || '', c.slice(2).join(', ').replace(/\s+,/g, ',').replace(/,\s+/g, ', ')].map((x) => x.replace(/^[\s"]+|[\s",;]+$/g, '')); }).filter(([u]) => u && !/^user ?name$/i.test(u));
    return rows.length ? { rows } : { error: 'Write at least one line: the user name, a comma, the name, a comma, the title.' };
  }
  window.WelcomePerson = { initials, person, find, key, plain, fromFile, toCode, readList, ok };
})();
