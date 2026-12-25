/* The sample: a made-up shop. It is also the description of what a guide is made of. Your own guide arrives as a style code
 * and is saved in the workbook, so none of your names is ever part of this website.
 *
 * Every text that a reader sees is a pair: [English, Arabic]. One text alone is used in both languages.
 *
 * splits   the fields that can explain a change. They stand on the data sheet, next to the numbers.
 *   field    the name of the field on that sheet
 *   name     what the reader sees on the button; by = the same inside a sentence: "we split the orders by …"
 *   groups   optional, by value: { name, about, less, more }: another name for a value, one sentence that says what it is, and the
 *            headline when there are fewer or more of them: "Fewer repeat orders"
 *   needs    optional, { field: value }: offer this split only inside that group
 * cards    the numbers that can be explained
 *   name     exactly the name of the card (that is how the Why? button on a KPI Card finds it)
 *   value    the number on the data sheet, for a number that adds up (orders, sales)
 *   top, of  instead of value, for a rate: top ÷ of; done = what happened to the cases in "top"
 *   noun     what is counted
 *   only     optional, { field: value }: the card counts only this group
 *   splits   optional: the fields for this card, the most natural one first (none = all of them)
 *   ask      optional, { down: [ … ], up: [ … ] }: questions that a team could look into
 *   better   'up' (default), 'down' or 'none': the direction that is drawn in green
 */
window.WHY_SAMPLE = {
  splits: [
    { field: 'Order Type', name: ['Order type', 'نوع الطلب'], by: ['type', 'النوع'], groups: {
      Repeat: { name: ['Repeat orders', 'طلبات متكررة'], about: ['The customer has ordered before.', 'العميل اشترى من قبل.'], less: ['Fewer repeat orders', 'الطلبات المتكررة أقل'], more: ['More repeat orders', 'الطلبات المتكررة أكثر'] },
      First: { name: ['First orders', 'أول طلب'], about: ['The first order of a new customer.', 'أول طلب لعميل جديد.'] } } },
    { field: 'Order Size', name: ['Order size', 'حجم الطلب'], by: ['size', 'الحجم'], groups: {
      Small: { name: ['Small', 'صغير'] }, Medium: { name: ['Medium', 'متوسط'] }, Large: { name: ['Large', 'كبير'] } } },
    { field: 'Region', name: ['Region', 'المنطقة'], by: ['region', 'المنطقة'], groups: {
      North: { name: ['North', 'الشمال'] }, South: { name: ['South', 'الجنوب'] }, East: { name: ['East', 'الشرق'] }, West: { name: ['West', 'الغرب'] } } },
    { field: 'Gift Wrap', name: ['Gift wrap', 'تغليف هدية'], by: ['gift wrap', 'التغليف'], needs: { 'Order Size': 'Large' } }
  ],
  cards: [
    { name: 'Orders', value: 'Orders', noun: ['orders', 'طلب'], ask: { down: [
      ['Did an offer for returning customers end?', 'هل انتهى عرض كان للعملاء الحاليين؟'], ['Did the app or the delivery times change?', 'هل تغيّر شيء في التطبيق أو في مواعيد التوصيل؟']] } },
    { name: 'Repeat Orders', title: ['Repeat Orders', 'الطلبات المتكررة'], value: 'Orders', noun: ['repeat orders', 'طلب متكرر'], only: { 'Order Type': 'Repeat' } },
    { name: 'Large Orders', title: ['Large Orders', 'الطلبات الكبيرة'], value: 'Orders', noun: ['large orders', 'طلب كبير'], only: { 'Order Size': 'Large' }, splits: ['Order Type', 'Region', 'Gift Wrap'] },
    { name: 'Refund Approval Rate', title: ['Refund Approval Rate', 'نسبة قبول الاسترجاع'], top: 'Refunds Approved', of: 'Refunds Decided', noun: ['refund requests', 'طلب استرجاع'], done: ['approved', 'مقبول'], splits: ['Order Type', 'Region'] }
  ]
};
