/* The style code on the guide page (shared/site/style-code.js draws it): the sample of sample.js, with made-up names.
 * fields = what is on the data sheet, names = names of the data that the settings use, words = free text and where it is */
(function () {
  const { splits, cards } = window.WHY_SAMPLE;
  window.STYLE_CODES = {
    prefix: 'WH1', name: 'Why?',
    codes: [{
      title: 'Four numbers of a shop', image: 'guide-images/hero.png',
      alt: 'The window for Orders: repeat orders made the whole drop, and first orders went up a little.',
      fields: [['Detail', 'Why Key, Why Period, Order Type, Order Size, Region, Gift Wrap'], ['Detail', 'SUM(Orders), SUM(Refunds Approved), SUM(Refunds Decided)']],
      names: [['Orders', 'a number that adds up, and the name of its card'], ['Repeat Orders', 'name of a card'], ['Large Orders', 'name of a card'], ['Refund Approval Rate', 'name of a card'], ['Refunds Approved', 'the top of the rate'], ['Refunds Decided', 'the bottom of the rate'], ['Order Type', 'field'], ['Repeat', 'value of Order Type'], ['First', 'value of Order Type'], ['Order Size', 'field'], ['Large', 'value of Order Size'], ['Region', 'field'], ['Gift Wrap', 'field']],
      words: [{ at: ['label'], where: 'Button → On the button' }],
      set: { dataSheet: 'Why Data', param: 'Why Request', label: 'Why did it change?', langs: 'both', firstLang: 'en', look: 'outline', color: '#1f2a44', accent: '#e8503a', guide: { splits, cards } }
    }]
  };
})();
