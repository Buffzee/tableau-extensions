/* The style codes on the guide page (shared/site/style-code.js draws them): the settings behind each picture, with made-up sample data.
 * fields = what is on the shelves, names = names of the data that the settings use, words = free text and where it is in Format Extension */
(function () {
  const fields = [['Day', 'Day (exact date)'], ['Limit Passed', 'Limit Passed'], ['Checked', 'SUM(Customers checked), SUM(Payments checked), SUM(Amount checked)'], ['Details', 'Time, Customer ID, Payment Reference, Payment Type, SUM(Amount), SUM(Total of the day), SUM(Cap at that time), SUM(Maximum at that time), SUM(Above by), Passed by, SUM(Customer age), Customer since, SUM(Account age), Account opened, SUM(Payment no.), SUM(Running total), Step passed']];
  const base = { param: 'Limit View', findParam: 'Customer Search', periodParam: 'Period', who: 'customer', what: 'payment', maxNote: 'set by the provider', capNote: 'set lower by the customer in the app', cols: { 'Customer age': { label: 'Customer for' }, 'Account age': { label: 'Account for' } }, checked: { 'Payments checked': { sub: 'without the ones taken back' }, 'Amount checked': { prefix: 'USD ', sub: 'all wallets of a customer, per day' } } };
  const names = [['Payments checked', 'measure on Checked'], ['Amount checked', 'measure on Checked'], ['Customer age', 'column on Details'], ['Account age', 'column on Details']];
  const words = [{ at: ['param'], where: 'View → What the viewer chose' }, { at: ['findParam'], where: 'View → Search' }, { at: ['periodParam'], where: 'View → Period' }, { at: ['who'], where: 'Words → Who' }, { at: ['what'], where: 'Words → What' }, { at: ['maxNote'], where: 'Words → Upper limit: beside it' }, { at: ['capNote'], where: 'Words → Lower limit: beside it' }];
  const code = (view, title, alt) => ({ title, image: `guide-images/${view}.png`, alt, fields, names, words, set: { view, ...base } });
  // the extra columns for reasons and days that can still change
  const more = { finalAfter: 8, waitNote: 'Some card payments arrive a few days later.', showAllowed: true, frNote: 'customers passed an older limit, but a higher cap allowed it', frLimit: 'Older limit' }; const extra = [fields[0], fields[1], ['Checked', fields[2][1] + ', SUM(Checked after days)'], ['Details', 'Time, Customer ID, Payment Reference, Payment Type, SUM(Amount), SUM(Total of the day), SUM(Cap at that time), SUM(Maximum at that time), Customer since, Account opened, Cap changed, SUM(Payment no.), Step passed, SUM(Own counter), SUM(Own amount), Reason, Reason text, Debit block']];
  const why = (view, title, image, alt, set) => ({ title, image: `guide-images/${image}.png`, alt, fields: extra, names, words, set: { view, ...base, ...more, cols: { ...base.cols, Reason: { label: 'Why' }, 'Debit block': { label: 'Block on the account' } }, ...set } });
  window.STYLE_CODES = { prefix: 'LW1', name: 'Limit Watch', codes: [
    code('verdict', 'Verdict', 'One line: 1 customer passed the maximum limit, and beside it the days, payments and amount that were checked.'),
    code('floors', 'Floors', 'Three floors, one above the other: above the maximum, above the cap only and no breach.'),
    code('calendar', 'Calendar', 'A calendar of the checked days: green with a tick, amber and red with the number of cases.'),
    code('details', 'Details', 'The list of the payments above the maximum, each with a bar against both limits.'),
    why('details', 'Details with reasons', 'reasons', 'An open row: one sentence says why the total is above the limit, and the payments of that day stand under it.'),
    why('verdict', 'Verdict with a guide', 'verdict-guide', 'The verdict with a link to what is not checked, and the button Guide at its end.', { guide: window.SAMPLE_GUIDE }),
    why('check', 'Check it yourself', 'check-window', 'A window with the values of one case, each with a button to copy it, and a query with the number that must come out.', { checks: window.SAMPLE_CHECKS })
  ] };
})();
