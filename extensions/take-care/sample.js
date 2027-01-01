/* The sample: buyers of a made-up shop who asked for credit. It is also the description of what a guide is made of. Your own guide
 * arrives as a style code and is saved in the workbook, so none of your names is ever part of this website.
 *
 * Every text that a reader sees is a pair: [English, Arabic]. One text alone is used in both languages.
 *
 * id       the field that names the customer
 * ask      { field, name }: the amount that was asked for, and the words before it
 * ends     the field with the day and time when the request ends without an answer
 * asof     optional: the field that says when the data was refreshed
 * life     how many days a request lives, for the row of days
 * unit     how an amount is written; {v} is the number
 *          {v|year|years} also picks the word that fits the number; Arabic takes four words: one, two, 3 to 10, more
 * decider  who gives the answer
 * signs    what makes a customer valuable
 *   field, name       the number on the data sheet, and its short name
 *   kind              'amount' (written with the unit) or 'count'
 *   from              the number from which the sign is on. Can be changed in Format Extension → Rule
 *   alone             true: this sign is enough on its own. The others count together, see need
 *   full              the sign in one line; {v} is the number of "from"
 *   show, say         the number on the tile, and inside the sentence
 * need     how many of the signs that are not enough alone have to be on
 * groups   the titles of the two parts of the list: enough alone, and by the other signs
 * how      optional: one more sentence under the rule
 * more     optional, { field, say }: a line in the details; {p} is its share of the amount asked for
 * flag     optional, { field, say }: a caution in the details when that field is true
 * request  optional, { field, about }: the number of the request, and what kind of request it is; both can go into a message
 * past     optional: a second list, of requests that ran out of time without an end result. The card then has two halves.
 *   field             the day and time when it ran out. Filled = the row belongs to the second list, empty = it still waits
 *   asked             the words before the amount, in the past
 *   tried, late       optional, { field, say }: said in the row when that field is true
 *   days              how far back the data goes, for the words only
 * facts    optional, [{ field, name, show }]: more about the customer, in the details and in the exported list. Texts, numbers or days.
 *          Never part of the rule, and the window says so. show is for a number, as in signs
 * limits   what the list does not know, one line each
 */
window.TAKE_CARE_SAMPLE = {
  id: 'Buyer', ask: { field: 'Credit Asked', name: ['asks for', 'يطلب'] }, ends: 'Answer By', asof: 'Refreshed', life: 7, unit: ['${v}', '${v}'], decider: ['the credit team', 'فريق الائتمان'],
  signs: [
    { field: 'Usual Spend', name: ['Usual spend', 'الإنفاق المعتاد'], kind: 'amount', from: 20000, alone: true, full: ['Usually spends {v} a month or more', 'ينفق عادةً {v} في الشهر أو أكثر'], show: ['{v}', '{v}'], say: ['usually spends {v} a month', 'ينفق عادةً {v} في الشهر'] },
    { field: 'Orders A Month', name: ['Orders often', 'يطلب كثيرًا'], kind: 'count', from: 8, full: ['Orders {v|time|times} a month or more', 'يطلب {v|مرة|مرتين|مرات|مرة} في الشهر أو أكثر'], show: ['{v} a month', '{v} في الشهر'], say: ['orders {v|time|times} a month', 'يطلب {v|مرة|مرتين|مرات|مرة} في الشهر'] },
    { field: 'Years With Us', name: ['Loyal', 'عميل قديم'], kind: 'count', from: 3, full: ['With us for {v|year|years} or more', 'معنا منذ {v|سنة|سنتين|سنوات|سنة} أو أكثر'], show: ['{v|year|years}', '{v|سنة|سنتان|سنوات|سنة}'], say: ['has been with us for {v|year|years}', 'معنا منذ {v|سنة|سنتين|سنوات|سنة}'] },
    { field: 'Paid On Time', name: ['Pays on time', 'يدفع في الموعد'], kind: 'count', from: 95, full: ['Pays {v}% of the invoices on time or more', 'يدفع {v}% من الفواتير في موعدها أو أكثر'], show: ['{v}%', '{v}%'], say: ['pays {v}% on time', 'يدفع {v}% في الموعد'] }
  ],
  need: 2, groups: [['Big spenders', 'إنفاق كبير'], ['Smaller spend, but very loyal', 'إنفاق أقل، لكن ولاء كبير']],
  how: ['The usual spend is the middle value of the last 12 months, so one big order last week does not count.', 'الإنفاق المعتاد هو القيمة الوسطى لآخر 12 شهرًا، فطلب كبير واحد الأسبوع الماضي لا يُحسب.'],
  more: { field: 'Spend Last Month', say: ['Spend last month: {v}, which is {p} of the amount asked for.', 'الإنفاق في الشهر الماضي: {v}، أي {p} من المبلغ المطلوب.'] },
  flag: { field: 'Sudden Spend', say: ['Most of this spend came shortly before the request.', 'معظم هذا الإنفاق جاء قبل الطلب بوقت قصير.'] },
  facts: [{ field: 'City', name: ['City', 'المدينة'] }, { field: 'First Order', name: ['First order', 'أول طلب'] }, { field: 'Shops', name: ['Shops', 'الفروع'], show: ['{v|shop|shops}', '{v|فرع واحد|فرعان|فروع|فرعًا}'] }],
  request: { field: 'Request No', about: ['Credit request', 'طلب ائتمان'] },
  past: { field: 'Lapsed On', asked: ['asked for', 'طلب'], tried: { field: 'Asked Again', say: ['Tried again, did not finish', 'حاول مرة أخرى ولم يُكمل'] }, late: { field: 'Agreed Late', say: ['Agreed, but it had expired', 'تمت الموافقة لكن الطلب كان قد انتهى'] }, days: 30 },
  limits: [['Whether an invoice is in dispute. The decision stays with the credit team.', 'هل توجد فاتورة محل خلاف. القرار يبقى عند فريق الائتمان.']]
};
