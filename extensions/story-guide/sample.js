/* The story the extension starts with: a made-up bank and a made-up shop dashboard, with the shape every story has.
 * A story of your own arrives as a style code (Format Extension → Presets), so its words never have to be in this folder.
 *   names      {name} in the words becomes this name                hero      'shirt' or 'thobe'
 *   amounts    first → now = the limit before and after it is opened, stop = where it was held, ask = the big request
 *   tiers      up to which amount (null = no end), and how many of the four locks
 *   numbers    used where no sheet is chosen for them: {total}, {part}, {in10} (part, in tenths), {from} and {to} in the words
 *   chiefs     'suit' or 'bisht'
 *   map        a small copy of the dashboard for the tour: tiles by kind (cards, insights, filters, table, bars, ring, lines,
 *              columns) with their real place; s = the stop of the tour they belong to
 *   text       the words, by language. chapters.hello = own words for the welcome, where {viewer} is the name of the viewer (optional)
 */
window.StorySample = {
  id: 'sample', hero: 'shirt', chiefs: 'suit', numbers: { total: 48210, part: 19300, from: '2026-01-05', to: '2026-03-29' }, names: { en: 'Sam', ar: 'سام' },
  amounts: { first: 20000, stop: 30000, now: 40000, ask: 200000, small: [1000, 5000, 15000], other: [180000, 300000], days: 5 },
  tiers: [{ to: 80000, locks: 1 }, { to: 160000, locks: 2 }, { to: null, locks: 4 }],
  map: { w: 1600, h: 800, tabs: 3, tab: 0, tiles: [
    { k: 'cards', x: 20, y: 60, w: 1560, h: 150, n: 4, s: 0 }, { k: 'filters', x: 20, y: 225, w: 1560, h: 70, n: 7, s: 1 }, { k: 'table', x: 20, y: 310, w: 760, h: 470, rows: 7, s: 2 },
    { k: 'columns', x: 800, y: 310, w: 780, h: 230, s: 3 }, { k: 'lines', x: 800, y: 550, w: 380, h: 230, s: 3 }, { k: 'ring', x: 1200, y: 550, w: 380, h: 230, v: 0.3, s: 3 }
  ] },
  text: {
    en: {
      name: 'English', dir: 'ltr', asOf: 'As of {to}', next: 'Next', done: 'Open the dashboard', money: '${n}', thousands: '{n}K',
      chapters: {
        limit: { short: 'The limit', title: 'Every customer has a daily limit', text: 'Think of a gate with a height bar. The bar is the most money {name} can send in one day.', ruler: ['The most to', 'send in one day'] },
        opening: { short: 'Opening', title: 'A new account starts with a stop', text: 'The bar cannot rise above $30,000. Once the account is opened fully, that stop is gone.' },
        request: { short: 'The request', title: 'One day, the bar is too low', text: '{name} wants to buy a house and needs to send $200,000. It does not fit, so {name} asks for a higher bar.' },
        tiers: { short: 'The levels', title: 'The higher the bar, the more locks', text: 'The amount decides the level, and the level decides who has to check it. Drag the slider to try it.' },
        checks: { short: 'The checks', title: 'First: is it really {name}?', text: 'An ID check confirms who is asking. For larger amounts there is a phone call too.' },
        approval: { short: 'Approval', title: 'Two people hold the keys', text: 'The largest requests go to two managers at the same time.' },
        endings: { short: 'The ending', title: 'A case can end in three ways', text: 'It takes two yeses to raise the bar, and one no to keep it. After 5 days without an answer, a case expires.' },
        crowd: { short: 'The why', title: 'Now picture {total} requests', text: 'They came in from {from} to {to}. Nobody can follow them one by one, so the dashboard answers three questions.' },
        tour: { short: 'The dashboard', title: 'How to read the dashboard', text: '' },
        words: { short: 'The words', title: 'Words you will meet', text: 'Come back to this page any time from the story button.' }
      },
      opening: { stop: 'Stop: $30,000', badge: 'Opened' }, request: { phone: ['Raise my limit', 'New daily limit'], button: 'Send' },
      tiers: { slider: 'Limit asked for', list: [['Level 1', 'Up to $80,000'], ['Level 2', 'Above $80,000, up to 160,000'], ['Level 3', 'Above $160,000']], locks: [['ID', 'ID check'], ['Call', 'Phone call'], ['M1', 'Manager 1'], ['M2', 'Manager 2']] },
      checks: [{ name: 'ID check', lines: ['Choose this number', 'It’s me'], ok: 'It’s {name}' }, { name: 'Call', lines: ['The bank is calling', 'Was this you?'], ok: 'The answer is yes' }],
      approval: { people: [['M1', 'Manager 1'], ['M2', 'Manager 2']], file: [['Customer', '{name}'], ['Limit today', '$40,000'], ['Limit asked for', '$200,000'], ['Reason', 'Buying a house']] },
      endings: { day: 'DAY', list: [['Approved', 'Both said yes'], ['Rejected', 'One no is enough'], ['Expired', 'No answer in 5 days']] },
      crowd: [['How many customers', 'ask, and for how much?'], ['Where do the big', 'requests stop?'], ['Which cases', 'are waiting now?']],
      tour: [['Start with the cards', 'They count this month so far.'], ['Use the filters to look at one group', 'Pick a value, and the charts follow.'], ['The table compares the weeks', 'Green went up, red went down against the week before.'], ['Day by day', 'The bars show every day. The ring shows the share of large requests.']],
      words: [['Limit', 'The most money a customer can send in one day.'], ['Level', 'The size of the request. It decides the checks.'], ['ID check', 'Confirms who is asking.'], ['Expired', 'Nobody decided in time.']]
    },
    ar: {
      name: 'العربية', dir: 'rtl', asOf: 'حتى {to}', next: 'التالي', done: 'افتح الداشبورد', money: '{n} دولار', thousands: '{n} ألف',
      chapters: {
        limit: { short: 'الحد', title: 'لكل عميل حد يومي', text: 'تخيّل بوابة لها عارضة. ارتفاع العارضة هو أكبر مبلغ يستطيع {name} إرساله في اليوم.', ruler: ['أكبر مبلغ يُرسل', 'في اليوم'] },
        opening: { short: 'الفتح', title: 'الحساب الجديد يبدأ بحاجز', text: 'لا ترتفع العارضة فوق 30,000 دولار. وعندما يُفتح الحساب بالكامل يزول الحاجز.' },
        request: { short: 'الطلب', title: 'وذات يوم، لم يعد الحد كافيًا', text: '{name} يريد شراء بيت ويحتاج إلى إرسال 200,000 دولار. المبلغ لا يمر، فيطلب رفع العارضة.' },
        tiers: { short: 'المستويات', title: 'كلما ارتفعت العارضة زادت الأقفال', text: 'المبلغ يحدد المستوى، والمستوى يحدد من يراجع الطلب. حرّك المؤشر وجرّب.' },
        checks: { short: 'التحقق', title: 'أولًا: هل هو {name} فعلًا؟', text: 'فحص الهوية يؤكد من يطلب. وللمبالغ الأكبر يوجد اتصال هاتفي أيضًا.' },
        approval: { short: 'الموافقة', title: 'شخصان معهما المفاتيح', text: 'أكبر الطلبات تصل إلى مديرَين في الوقت نفسه.' },
        endings: { short: 'النهاية', title: 'تنتهي الحالة بإحدى ثلاث طرق', text: 'ترتفع العارضة بموافقتين، ويكفي رفض واحد لتبقى مكانها. وبعد 5 أيام دون رد تنتهي صلاحية الحالة.' },
        crowd: { short: 'لماذا؟', title: 'والآن تخيّل هذا العدد: {total}', text: 'هذه هي الطلبات من {from} إلى {to}. لا أحد يستطيع متابعتها واحدًا واحدًا، لذلك تجيب الداشبورد عن ثلاثة أسئلة.' },
        tour: { short: 'الداشبورد', title: 'كيف تقرأ الداشبورد', text: '' },
        words: { short: 'الكلمات', title: 'كلمات ستقابلها', text: 'يمكنك الرجوع إلى هذه الصفحة في أي وقت من زر الحكاية.' }
      },
      opening: { stop: 'الحاجز: 30,000 دولار', badge: 'مفتوح' }, request: { phone: ['ارفع حدّي', 'الحد اليومي الجديد'], button: 'إرسال' },
      tiers: { slider: 'الحد المطلوب', list: [['مستوى 1', 'حتى 80,000 دولار'], ['مستوى 2', 'فوق 80,000 وحتى 160,000 دولار'], ['مستوى 3', 'فوق 160,000 دولار']], locks: [['الهوية', 'فحص الهوية'], ['اتصال', 'اتصال هاتفي'], ['مدير 1', 'المدير الأول'], ['مدير 2', 'المدير الثاني']] },
      checks: [{ name: 'الهوية', lines: ['اختر هذا الرقم', 'هذا أنا'], ok: 'إنه {name}' }, { name: 'اتصال', lines: ['البنك يتصل بك', 'هل هذا طلبك؟'], ok: 'الإجابة نعم' }],
      approval: { people: [['مدير 1', 'المدير الأول'], ['مدير 2', 'المدير الثاني']], file: [['العميل', '{name}'], ['الحد الحالي', '40,000 دولار'], ['الحد المطلوب', '200,000 دولار'], ['السبب', 'شراء بيت']] },
      endings: { day: 'يوم', list: [['موافقة', 'موافقة الاثنين'], ['رفض', 'رفض واحد يكفي'], ['انتهت', 'لا رد خلال 5 أيام']] },
      crowd: [['كم عميلًا يطلب،', 'وكم المبلغ؟'], ['أين تتوقف', 'الطلبات الكبيرة؟'], ['ما الذي', 'ينتظر الآن؟']],
      tour: [['ابدأ بالبطاقات', 'تعدّ هذا الشهر حتى الآن.'], ['استخدم الفلاتر لترى مجموعة واحدة', 'اختر قيمة، وستتغير الرسوم معك.'], ['الجدول يقارن بين الأسابيع', 'الأخضر ارتفع والأحمر انخفض عن الأسبوع السابق.'], ['يومًا بيوم', 'الأعمدة تعرض كل يوم، والحلقة تعرض نسبة الطلبات الكبيرة.']],
      words: [['الحد', 'أكبر مبلغ يستطيع العميل إرساله في اليوم.'], ['المستوى', 'حجم الطلب، وهو الذي يحدد خطوات التحقق.'], ['فحص الهوية', 'يؤكد من يقدّم الطلب.'], ['انتهت', 'لم يصدر قرار في الوقت المحدد.']]
    }
  }
};
