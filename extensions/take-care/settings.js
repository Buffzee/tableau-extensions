/* What the card, the window and the Format dialog share: the settings, and the rule that decides who is on the list.
 *   TakeCare.sort(cases, guide, now)  → { live, list, rest, gone, past: { list, rest } }
 *                                        list = the valuable ones that wait, the first to end on top of its group
 *                                        past = the requests that ran out of time, the latest on top of its group
 *   a case: { id, ask, end, past, tried, late, v: [a number per sign], more, flag }; sort adds on (per sign), group (0 = enough alone, 1 = by the other signs, -1), days and part
 */
(function () {
  'use strict';
  const DEFAULTS = {
    guide: {}, // empty = the sample shop (sample.js): the fields, the rule and the words
    dataSheet: 'Take Care Data',
    langs: 'both', firstLang: 'en', // both | en | ar; the card itself uses firstLang
    title: 'Take care', hint: 'Valuable customers whose request is waiting for an answer', dots: true, button: true, split: true,
    look: 'solid', // solid | soft | outline
    accent: '#c93a26', fontFamily: 'lato', textSize: 0, // 0 = follows the size of the card
    pastHalf: true, pastTitle: 'Go back to them', // the second half of the card: whose request ran out of time
    windowSize: 'large', // large | medium
    steps: true, copy: true, // the three pages that explain the list, and the copy buttons
    send: true, people: [], team: '', // the message buttons, each { button, name, member, link, say, row, buttonAr, nameAr, sayAr }; none, no buttons
    shareLink: '', sendSigns: false // a link to add to the message; and whether the numbers of the signs go with it
  };
  // the lines a message has for each request, until a button has its own. A part between dots is left out when it has nothing to say
  const ROW = ['Request {request} · {type} · asks for {amount}\nCustomer {customer}\nWaiting {waiting} · {left} · ends {ends}', 'الطلب {request} · {type} · يطلب {amount}\nالعميل {customer}\nينتظر منذ {waiting} · {left} · ينتهي {ends}'];
  const row = (template, values) => String(template).split('\n').map((line) => line.split(' · ').filter((part) => (part.match(/\{\w+\}/g) || []).every((k) => values[k.slice(1, -1)] !== '')).map((part) => part.replace(/\{(\w+)\}/g, (k, n) => values[n] ?? k)).join(' · ')).filter((line) => line.trim()).join('\n');
  const SIZES = { large: { width: 1060, height: 780 }, medium: { width: 860, height: 640 } }; const DAY = 864e5;
  function read (tableau) { try { return { ...DEFAULTS, ...JSON.parse(tableau.extensions.settings.get('config') || '{}') }; } catch (e) { return { ...DEFAULTS }; } }
  const guideOf = (cfg) => ((cfg.guide.signs || []).length ? cfg.guide : window.TAKE_CARE_SAMPLE);
  const memory = { get (k) { try { return localStorage.getItem('take-care:' + k); } catch (e) { return null; } }, set (k, v) { try { localStorage.setItem('take-care:' + k, v); } catch (e) { /* refused */ } } };
  // Tableau may write usual_spend as Usual Spend
  const key = (s) => String(s ?? '').trim().toLowerCase().replace(/[\s_]+/g, ' '); const same = (a, b) => key(a) === key(b);

  const isOn = (v, s) => typeof v === 'number' && v >= s.from;
  function groupOf (on, guide) { if (guide.signs.some((s, i) => s.alone && on[i])) return 0; const n = guide.signs.filter((s, i) => !s.alone && on[i]).length; return n && n >= (+guide.need || 1) ? 1 : -1; }
  const ranOut = (c) => c.past !== null && c.past !== undefined;
  function sort (cases, guide, now = Date.now()) {
    const marked = cases.map((c) => { const on = guide.signs.map((s, i) => isOn(c.v[i], s)); const part = c.end === null ? null : (c.end - now) / DAY; return { ...c, on, group: groupOf(on, guide), part, days: part === null ? null : Math.floor(part) }; });
    const old = marked.filter(ranOut).map((c) => ({ ...c, ago: Math.max(0, Math.floor((now - c.past) / DAY)) })).sort((a, b) => b.past - a.past || (b.v[0] || 0) - (a.v[0] || 0) || (a.id < b.id ? -1 : 1));
    const past = { list: [...old.filter((c) => c.group === 0), ...old.filter((c) => c.group === 1)], rest: old.filter((c) => c.group < 0) };
    const all = marked.filter((c) => !ranOut(c));
    const live = all.filter((c) => c.part === null || c.part > 0).sort((a, b) => (a.end ?? Infinity) - (b.end ?? Infinity) || (b.v[0] || 0) - (a.v[0] || 0) || (a.id < b.id ? -1 : 1));
    return { live, list: [...live.filter((c) => c.group === 0), ...live.filter((c) => c.group === 1)], rest: live.filter((c) => c.group < 0), gone: all.length - live.length, past };
  }
  const people = (l) => new Set(l.map((c) => c.id)).size; // one customer can have two requests
  // only a link into Slack is ever opened
  const chatLink = (s) => { const t = String(s || '').trim(); return /^(https:\/\/([a-z0-9-]+\.)*slack\.com\/|slack:\/\/)/i.test(t) ? t : ''; };

  // The team ID and a member ID make the link that opens that person's chat; otherwise the pasted Slack link is used
  const slackId = (s, first) => { const t = String(s || '').trim(); return new RegExp(`^[${first}][A-Z0-9]{5,}$`, 'i').test(t) ? t : ''; };
  const linkOf = (person, cfg) => { const team = slackId(cfg.team, 'T'); const member = slackId(person.member, 'UW'); return team && member ? `slack://user?team=${team}&id=${member}` : chatLink(person.link); };

  // {v} is the number; {v|year|years} also picks the word. Arabic has four: one, two, 3 to 10, more. One and two are said without the number
  function fill (text, o, ar) {
    return String(text).replace(/\{(\w)(?:\|([^{}]*))?\}/g, (_, k, forms) => {
      if (!(k in o)) return ''; if (!forms) return o[k]; const f = forms.split('|'); const n = +String(o[k]).replace(/[^\d.-]/g, '');
      if (!ar) return `${o[k]} ${n === 1 ? f[0] : f[1] ?? f[0]}`; if (n === 1 || n === 2) return f[n - 1] ?? f[0]; const r = n % 100; return `${o[k]} ${(Number.isInteger(n) && r >= 3 && r <= 10 ? f[2] : f[3]) ?? f[0]}`;
    });
  }

  // ---- words that the card and the window share; ar = Arabic
  const wrap = (ar) => (s) => (ar ? '\u2066' + s + '\u2069' : String(s));
  function words (ar) {
    const iso = wrap(ar);
    return {
      iso, pick: (p) => (Array.isArray(p) ? p[ar ? 1 : 0] || p[0] || '' : p || ''),
      days: (n) => (ar ? (n === 1 ? 'يوم واحد' : n === 2 ? 'يومان' : n > 10 ? `${iso(n)} يومًا` : `${iso(n)} أيام`) : n === 1 ? '1 day' : `${n} days`),
      left (c) { return c.days === null ? (ar ? 'بدون موعد نهاية' : 'No end date') : c.days < 1 ? (ar ? 'باقٍ أقل من يوم' : 'Less than a day left') : ar ? `باقٍ ${this.days(c.days)}` : `${this.days(c.days)} left`; },
      ago (n) { return n < 1 ? (ar ? 'اليوم' : 'today') : ar ? `منذ ${n === 2 ? 'يومين' : this.days(n)}` : `${this.days(n)} ago`; },
      who: (n) => (ar ? `${n === 1 ? 'واحد' : n === 2 ? 'اثنان' : iso(n)} من كبار العملاء` : `${n} valuable customer${n === 1 ? '' : 's'}`),
      asks: (n) => (ar ? (n === 1 ? 'طلب واحد' : n === 2 ? 'طلبان' : n > 10 ? `${iso(n)} طلبًا` : `${iso(n)} طلبات`) : `${n} request${n === 1 ? '' : 's'}`)
    };
  }
  window.TakeCare = { DEFAULTS, SIZES, read, guideOf, memory, key, same, sort, people, fill, words, chatLink, slackId, linkOf, ROW, row };
})();
