/* The style code on the guide page (shared/site/style-code.js draws it): the sample of sample.js, with made-up names. */
(function () {
  const guide = window.TAKE_CARE_SAMPLE; const signs = guide.signs.map((s, i) => ({ at: ['guide', 'signs', i, 'name', 0], where: `Sign ${i + 1}: its short name` }));
  window.STYLE_CODES = {
    prefix: 'TC1', name: 'Take Care',
    codes: [{
      title: 'Buyers who asked for credit', image: 'guide-images/hero.png', alt: 'The card with four valuable customers, and the list behind it.',
      fields: [['Detail', 'Buyer, Answer By, Refreshed, Sudden Spend, City, First Order, Lapsed On, Asked Again, Agreed Late, Request No'], ['Detail', 'SUM(Credit Asked), SUM(Usual Spend), SUM(Orders A Month), SUM(Years With Us), SUM(Paid On Time), SUM(Spend Last Month), SUM(Shops)']],
      names: [['Buyer', 'the customer'], ['Credit Asked', 'the amount asked for'], ['Answer By', 'the day and time when the request ends'], ['Refreshed', 'when the data was refreshed'], ['Usual Spend', 'sign, enough on its own'], ['Orders A Month', 'sign'], ['Years With Us', 'sign'], ['Paid On Time', 'sign'], ['Spend Last Month', 'a line in the details'], ['Sudden Spend', 'a caution when it is true'], ['City', 'about the customer, optional'], ['First Order', 'about the customer, optional'], ['Shops', 'about the customer, optional'], ['Lapsed On', 'second list: when the request ran out, empty while it waits'], ['Asked Again', 'second list: optional, true or false'], ['Agreed Late', 'second list: optional, true or false'], ['Request No', 'optional: the number of the request, for a message']],
      words: [{ at: ['title'], where: 'Card → Title' }, ...signs, { at: ['guide', 'decider', 0], where: 'Who gives the answer' }, { at: ['guide', 'unit', 0], where: 'How an amount is written ({v} = the number)' }],
      set: { dataSheet: 'Take Care Data', title: 'Take care', look: 'solid', accent: '#c93a26', langs: 'both', firstLang: 'en', guide }
    }]
  };
})();
