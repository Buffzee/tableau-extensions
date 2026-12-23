/* The font of an extension, the same list in every one.
 *   ExtFonts.use(id, onReady)  → sets --font on the page; onReady runs once a web font has arrived, to measure text again
 *   ExtFonts.css()             → the font-family now in use, for canvas text
 *   ExtFonts.id(value)         → a valid id for a saved setting (the older "system" becomes the default, Lato)
 * Lato travels with the extension (shared/fonts, SIL Open Font License), so it looks the same on every computer.
 */
(function () {
  'use strict';
  const LATIN = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
  const LATIN_EXT = 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF';
  const REST = '-apple-system, "Segoe UI", Roboto, Arial, sans-serif'; // also for letters a font does not have, e.g. Arabic
  const FONTS = {
    lato: `"Ext Lato", Lato, ${REST}`,
    device: REST,
    segoe: '"Segoe UI", Tahoma, Arial, sans-serif',
    tableau: `"Benton Sans", "Tableau Book", ${REST}`,
    inter: `Inter, ${REST}`,
    arial: 'Arial, Helvetica, sans-serif',
    helvetica: '"Helvetica Neue", Helvetica, Arial, sans-serif',
    georgia: 'Georgia, "Times New Roman", serif'
  };
  const base = new URL('fonts/', document.currentScript.src).href;
  let now = 'lato'; let ready = null; let asked = false; let timer = 0;
  const id = (v) => (Object.prototype.hasOwnProperty.call(FONTS, v) ? v : 'lato');
  function addLato () {
    if (asked) return; asked = true;
    const face = (w, set, range) => `@font-face{font-family:"Ext Lato";font-weight:${w};font-display:swap;src:url("${base}lato-${set}-${w}-normal.woff2") format("woff2");unicode-range:${range}}`;
    const s = document.createElement('style');
    s.textContent = [300, 400, 700, 900].map((w) => face(w, 'latin', LATIN)).join('') + [400, 700].map((w) => face(w, 'latin-ext', LATIN_EXT)).join('');
    document.head.appendChild(s);
    if (!document.fonts) return;
    // a weight that arrives later (each is fetched when it is first used) changes the text widths too
    document.fonts.addEventListener('loadingdone', (e) => {
      if (now !== 'lato' || !ready || ![...(e.fontfaces || [])].some((f) => /Ext Lato/.test(f.family))) return;
      clearTimeout(timer); timer = setTimeout(() => ready(), 0);
    });
    [400, 700].forEach((w) => document.fonts.load(`${w} 12px "Ext Lato"`).catch(() => {}));
  }
  function use (v, onReady) {
    now = id(v); if (onReady) ready = onReady;
    document.documentElement.style.setProperty('--font', FONTS[now]);
    if (now === 'lato') addLato();
  }
  window.ExtFonts = { use, id, css: () => FONTS[now] };
})();
