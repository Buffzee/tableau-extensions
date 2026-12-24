/* What the button, the window and the Format dialog share: the settings, and what this viewer ticked. */
(function () {
  'use strict';
  const DEFAULTS = {
    guide: {}, // empty = the sample guide (sample.js)
    label: 'How it\'s calculated', hint: 'What each number means, and the query behind it', iconOnly: false,
    look: 'outline', // solid | outline | soft
    color: '#1f2a44', accent: '#e8503a', fontFamily: 'lato', textSize: 0, // 0 = follows the height of the button
    windowSize: 'large' // large | medium
  };
  const SIZES = { large: { width: 1280, height: 800 }, medium: { width: 1000, height: 680 } };
  function read (tableau) { try { return { ...DEFAULTS, ...JSON.parse(tableau.extensions.settings.get('config') || '{}') }; } catch (e) { return { ...DEFAULTS }; } }
  // kept in this browser only; where the browser refuses, nothing is remembered
  const memory = { get (k) { try { return JSON.parse(localStorage.getItem('query-guide:' + k)); } catch (e) { return null; } }, set (k, v) { try { localStorage.setItem('query-guide:' + k, JSON.stringify(v)); } catch (e) { /* refused */ } } };
  window.GuideSettings = { DEFAULTS, SIZES, read, memory };
})();
