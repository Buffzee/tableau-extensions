/* The initials of a name, and the photo of a user, if the author added one. The name itself is tidied by StoryViewer. */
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
  function photo (photos, users) { for (const u of users) { if (!key(u)) continue; const k = Object.keys(photos || {}).find((x) => key(x) === key(u)); if (k && ok((photos[k] || {}).src)) return photos[k].src; } return ''; }
  window.WelcomePerson = { initials, photo, ok };
})();
