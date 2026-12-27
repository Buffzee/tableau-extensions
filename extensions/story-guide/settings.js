/* What the button, the story window and the Format dialog share: the settings, and what this viewer chose last. */
(function () {
  'use strict';
  const DEFAULTS = {
    story: {}, // empty = the sample story (sample.js)
    chapters: [], // empty = all of them
    langs: 'both', firstLang: 'en', // both | en | ar
    heroEn: '', heroAr: '', // another name for the main character
    label: 'New here? Watch the story', labelAr: 'جديد هنا؟ شاهد الحكاية', iconOnly: false, pulse: true,
    look: 'solid', // solid | outline | soft
    color: '#1f2a44', accent: '#e8503a', fontFamily: 'lato', textSize: 0, // 0 = follows the height of the button
    windowSize: 'large', // large | medium
    liveSheet: '', livePart: '', liveValue: '', // the sheet with the numbers of the story; empty = the numbers written in the story
    viewerFrom: 'numbers', // whose name the greeting says: numbers = the sheet of the numbers | sheet = viewerSheet | none
    viewerSheet: '', viewerField: '', viewerShow: 'full' // full | first
  };
  const SIZES = { large: { width: 1180, height: 760 }, medium: { width: 960, height: 640 } };
  function read (tableau) { try { return { ...DEFAULTS, ...JSON.parse(tableau.extensions.settings.get('config') || '{}') }; } catch (e) { return { ...DEFAULTS }; } }
  const langsOf = (cfg) => (cfg.langs === 'both' ? (cfg.firstLang === 'ar' ? ['ar', 'en'] : ['en', 'ar']) : [cfg.langs]);
  // kept in this browser only; where the browser refuses, nothing is remembered
  const memory = { get (k) { try { return localStorage.getItem('story-guide:' + k); } catch (e) { return null; } }, set (k, v) { try { localStorage.setItem('story-guide:' + k, v); } catch (e) { /* refused */ } } };
  window.StorySettings = { DEFAULTS, SIZES, read, langsOf, memory, idOf: (cfg) => cfg.story.id || 'sample' };
})();
