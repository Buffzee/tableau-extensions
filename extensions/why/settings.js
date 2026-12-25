/* What the button, the window and the Format dialog share: the settings and the small helpers around the request. */
(function () {
  'use strict';
  const DEFAULTS = {
    guide: {}, // empty = the sample shop (sample.js): the numbers it explains, and the groups it splits them by
    notes: {}, // by card: { en, ar, until }: what the team knows about the change, shown apart from the numbers
    dataSheet: 'Why Data', datesSheet: '', param: 'Why Request',
    langs: 'both', firstLang: 'en', // both | en | ar
    label: 'Why did it change?', hint: 'Which groups made a number go up or down', iconOnly: false,
    hideButton: false, // the cards ask, and the button shows only when an answer cannot open by itself
    look: 'outline', // solid | outline | soft
    color: '#1f2a44', accent: '#e8503a', fontFamily: 'lato', textSize: 0, // 0 = follows the height of the button
    windowSize: 'large' // large | medium
  };
  const SIZES = { large: { width: 1000, height: 780 }, medium: { width: 820, height: 640 } };
  function read (tableau) { try { return { ...DEFAULTS, ...JSON.parse(tableau.extensions.settings.get('config') || '{}') }; } catch (e) { return { ...DEFAULTS }; } }
  const guideOf = (cfg) => ((cfg.guide.cards || []).length ? cfg.guide : window.WHY_SAMPLE);
  // kept in this browser only; where the browser refuses, nothing is remembered
  const memory = { get (k) { try { return localStorage.getItem('why:' + k); } catch (e) { return null; } }, set (k, v) { try { localStorage.setItem('why:' + k, v); } catch (e) { /* refused */ } } };
  const same = (a, b) => String(a ?? '').trim().toLowerCase() === String(b ?? '').trim().toLowerCase();
  window.WhySettings = { DEFAULTS, SIZES, read, guideOf, memory, same };
})();
