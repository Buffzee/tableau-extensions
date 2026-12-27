/* The name of the person who opened the dashboard, for the greeting. Tableau gives an extension no user name, so it comes
 * from a calculation on a sheet: FULLNAME() or USERNAME(). It is shown and forgotten: never stored, logged or sent.
 *   StoryViewer.find(table, field)   → the text in the column called `field`, or an Error that says why not
 *   StoryViewer.name(text, how)      → what the greeting shows ('' = nothing that looks like a name). how = full | first
 */
(function () {
  'use strict';
  const FIELD = 'Viewer Name'; const LONGEST = 60;
  const NOBODY = /^(guest|admin|administrator|user|unknown|null|none|tableau( server)?|service( account)?|system|%.*%|\*)$/i;
  const TITLE = /^(mr|mrs|ms|miss|dr|eng|prof)\.?$/i;
  const JOINED = /^(abd|abdul|abdel|abdal|abdur|abu|abo|al|el|bin|ibn|umm|عبد|أبو|ابو|أم|بن|ابن)$/i; // half of a name: "Abdul Rahman"

  function find (table, field) {
    const wanted = (field || FIELD).trim().toLowerCase(); const c = table.columns.find((x) => x.fieldName.toLowerCase().includes(wanted)); if (!c) throw new Error(`the sheet has no field called ${field || FIELD}`);
    const cell = table.rows.map((r) => r[c.index]).find((x) => x && x.value !== null && x.value !== undefined && String(x.value).trim() !== ''); if (!cell) throw new Error(`the field ${field || FIELD} is empty`);
    return String(cell.formattedValue || cell.value);
  }
  // a display name stays as it is; an account name (COMPANY\sara.adams, sara.adams@…) is turned into one, if it can be read
  function full (text) {
    let s = String(text ?? '').replace(/[\u0000-\u001f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').trim(); if (!/\s/.test(s)) s = s.replace(/^.*\\/, '').replace(/@.*$/, '').replace(/[._]+/g, ' ');
    const comma = s.split(/\s*,\s*/); if (comma.length === 2) s = `${comma[1]} ${comma[0]}`; // Adams, Sara
    let w = s.split(/\s+/).filter(Boolean); while (w.length > 1 && TITLE.test(w[0])) w = w.slice(1); s = w.join(' ');
    if (!/\p{L}{2}/u.test(s) || /\d/.test(s) || s.length > LONGEST || NOBODY.test(s)) return '';
    if (s === s.toLowerCase() || s === s.toUpperCase()) s = s.toLowerCase().replace(/(^|[\s'-])(\p{L})/gu, (all, a, b) => a + b.toUpperCase());
    return s;
  }
  function name (text, how) {
    const s = full(text); if (how !== 'first' || !s) return s; const w = s.split(' '); let n = 1; while (n < w.length && JOINED.test(w[n - 1])) n++;
    const first = w.slice(0, n).join(' '); return /\p{L}{2}/u.test(first) ? first : s; // "J. Adams" says more than "J."
  }
  window.StoryViewer = { find, name, FIELD };
})();
