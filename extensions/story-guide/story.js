/* The story window. It reads the settings of the button and plays the story; the numbers and the name of the viewer come from the button. */
/* global tableau, StoryPlayer, StorySample, StorySettings, ExtFonts */
(async function () {
  'use strict';
  let numbers = null; let viewer = '';
  try { const p = await tableau.extensions.initializeDialogAsync(); try { const sent = JSON.parse(p || '{}'); numbers = sent.numbers || null; viewer = sent.viewer || ''; } catch (e) { /* no numbers */ } } catch (e) { document.body.textContent = 'Could not open the story: ' + (e.message || e); return; }
  const cfg = StorySettings.read(tableau); const { memory } = StorySettings; ExtFonts.use(cfg.fontFamily);
  const langs = StorySettings.langsOf(cfg); const story = cfg.story.text ? cfg.story : StorySample;
  window.player = StoryPlayer(document.getElementById('story'), {
    story, langs, names: { en: cfg.heroEn, ar: cfg.heroAr }, numbers, viewer, chapters: cfg.chapters, lang: langs.includes(memory.get('lang')) ? memory.get('lang') : langs[0],
    onLang: (l) => memory.set('lang', l), onClose: () => tableau.extensions.ui.closeDialog('done')
  });
  window.player.start(0);
})();
