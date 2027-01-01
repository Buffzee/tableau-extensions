/* The window of Take Care: three short pages the first time (one customer, the rule, what the list is for), then the list.
 * The cases arrive with the window, so nothing is read here. Every text of the data and of the guide is shown as text, never as HTML. */
/* global tableau, TakeCare, ExtFonts, copyText, TableFile */
'use strict';

(async function () {
  const $ = (id) => document.getElementById(id); let P = {}; try { P = JSON.parse(await tableau.extensions.initializeDialogAsync() || '{}'); } catch (e) { P = { problem: 'request|' }; }
  const cfg = TakeCare.read(tableau); const guide = TakeCare.guideOf(cfg); const { memory, people } = TakeCare; const langs = cfg.langs === 'both' ? ['en', 'ar'] : [cfg.langs]; const LIFE = Math.max(1, Math.round(+guide.life) || 7);
  let lang = langs.includes(memory.get('lang')) ? memory.get('lang') : langs.includes(cfg.firstLang) ? cfg.firstLang : langs[0]; let W = TakeCare.words(lang === 'ar');
  const M = TakeCare.sort(P.cases || [], guide); const two = !!(cfg.pastHalf && P.hasPast); const S = { step: 3, view: two && P.open === 'past' ? 'past' : 'list', open: -1 };
  const PEOPLE = cfg.send && Array.isArray(cfg.people) ? cfg.people.filter((p) => p && (String(p.button || '').trim() || String(p.name || '').trim())) : []; const picked = new Set(); // who can be messaged, and which rows are ticked
  const EVERY = [...M.live, ...M.past.list]; const OLD = guide.past || {}; const DAYS = Math.round(+OLD.days) || 30; // every row that can be opened
  const lit = (c) => c.on.filter(Boolean).length; const A = [...M.list].sort((a, b) => lit(b) - lit(a))[0]; const B = [...M.rest].sort((a, b) => lit(a) - lit(b) || (a.v[0] ?? 0) - (b.v[0] ?? 0))[0]; const canExplain = cfg.steps && A && B;
  if (canExplain && S.view !== 'past' && memory.get('seen') !== '1') S.step = 0;

  // ---------------------------------------------------------------- words and numbers
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); const ar = () => lang === 'ar'; const L = (e, a) => (ar() ? a : e); const T = (p) => W.pick(p); const E = (p) => esc(T(p));
  const nf = (v) => (Math.abs(v) < 100 ? +v.toFixed(1) : Math.round(v)).toLocaleString('en-US'); const short = (v) => { const a = Math.abs(v); return a >= 999500 ? +(v / 1e6).toFixed(1) + 'M' : a >= 1000 ? +(v / 1000).toFixed(a < 1e4 ? 1 : 0) + 'K' : nf(v); };
  const fill = (p, o) => TakeCare.fill(T(p), o, ar()); const money = (v) => fill(guide.unit || '{v}', { v: W.iso(nf(v)) });
  const full = (s, v) => (s.kind === 'amount' ? money(v) : W.iso(nf(v))); const tile = (s, v) => (v === null ? '–' : fill(s.show || '{v}', { v: W.iso(s.kind === 'amount' ? short(v) : nf(v)) }));
  const MON = { en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'] };
  const when = (t) => { const d = new Date(t); return `${W.iso(d.getDate())} ${MON[lang][d.getMonth()]}${L(', ', '، ')}${W.iso(String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'))}`; };
  const day = (t) => { const d = new Date(t); return `${W.iso(d.getDate())} ${MON[lang][d.getMonth()]} ${W.iso(d.getFullYear())}`; }; const p2 = (n) => String(n).padStart(2, '0');
  const short_ = (t) => { const d = new Date(t); return `${W.iso(d.getDate())} ${MON[lang][d.getMonth()]}`; };
  const isOld = (c) => c.ago !== undefined; const expired = (c) => L(`Expired ${W.ago(c.ago)}`, `انتهى ${W.ago(c.ago)}`);
  const after = (c) => [c.late && OLD.late ? T(OLD.late.say) : '', c.tried && OLD.tried ? T(OLD.tried.say) : ''].filter(Boolean); // what happened, in the guide's words
  const tone = (c) => (isOld(c) ? (c.ago < 7 ? 'hot' : 'mid') : c.days === null ? '' : c.days < 2 ? 'hot' : c.days < 4 ? 'mid' : 'ok'); const isNew = (c) => c.v.every((v) => v === null || v === 0) && c.v.some((v) => v === null);
  function sentence (c) {
    const known = guide.signs.map((s, i) => ({ s, v: c.v[i] })).filter((x) => x.v !== null && (x.v > 0 || x.s.alone)); const facts = known.map(({ s, v }) => fill(s.say, { v: full(s, v) })); const text = facts.length > 1 && !ar() ? `${facts.slice(0, -1).join(', ')} and ${facts[facts.length - 1]}` : facts.join('، و');
    const head = `${L('Customer', 'العميل')} ${W.iso(c.id)}${c.ask === null ? '' : ` ${T(isOld(c) ? OLD.asked || guide.ask.name : guide.ask.name)} ${money(c.ask)}`}. ${isNew(c) || !text ? L('A new customer, with no history yet.', 'عميل جديد، وليس له تاريخ بعد.') : L(`This customer ${text}.`, `${text}.`)}`;
    if (isOld(c)) return `${head} ${L(`The request expired on ${day(c.past)}, ${W.ago(c.ago)}.`, `انتهى الطلب يوم ${day(c.past)}، ${W.ago(c.ago)}.`)}${after(c).map((t) => ` ${t}.`).join('')}`;
    return `${head}${c.end === null ? '' : ` ${W.left(c)}${L(` (ends ${when(c.end)}).`, ` (ينتهي ${when(c.end)}).`)}`}`;
  }

  // ---------------------------------------------------------------- pieces
  const track = (c) => { if (c.part === null) return ''; const gone = LIFE - Math.min(LIFE, Math.ceil(c.part)); return `<span class="track" aria-hidden="true">${Array.from({ length: LIFE }, (_, i) => `<i class="${i < gone ? 'gone' : ''}"></i>`).join('')}</span>`; };
  const tiles = (c) => `<span class="tiles" style="--n:${guide.signs.length}">${guide.signs.map((s, i) => `<span class="tile${c.on[i] ? ' on' : ''}"><small>${E(s.name)}</small><b>${esc(tile(s, c.v[i]))}</b></span>`).join('')}</span>`;
  const factText = (f, x) => (x.day ? day(x.day) : typeof x.n === 'number' ? fill(f.show || '{v}', { v: W.iso(nf(x.n)) }) : x.s || '–');
  const facts = (c) => { const l = (guide.facts || []).map((f, i) => ({ f, x: (c.facts || [])[i] })).filter((o) => o.x); return l.length ? `<p class="s fh">${L('About the customer. Not part of the rule.', 'عن العميل. لا يدخل في القاعدة.')}</p><div class="tiles facts" style="--n:${Math.min(4, l.length)}">${l.map(({ f, x }) => `<span class="tile"><small>${E(f.name)}</small><b><bdi>${esc(factText(f, x))}</bdi></b></span>`).join('')}</div>` : ''; };
  const ask = (c) => (c.ask === null ? '' : `${E(isOld(c) ? OLD.asked || guide.ask.name : guide.ask.name)} ${esc(W.iso(short(c.ask)))}`);
  const rule = () => { const one = guide.signs.filter((s) => s.alone); const rest = guide.signs.filter((s) => !s.alone); const li = (s) => `<li>${esc(fill(s.full || s.name, { v: full(s, s.from) }))}</li>`; const need = Math.min(+guide.need || 1, rest.length);
    return `${one.length ? `<div><h3>${L('Enough on its own', 'تكفي وحدها')}</h3><ul>${one.map(li).join('')}</ul></div>` : ''}${rest.length ? `<div><h3>${one.length ? L(`Or at least ${need} of these ${rest.length}`, `أو ${W.iso(need)} على الأقل من هذه الـ ${W.iso(rest.length)}`) : L(`At least ${need} of these ${rest.length}`, `${W.iso(need)} على الأقل من هذه الـ ${W.iso(rest.length)}`)}</h3><ul>${rest.map(li).join('')}</ul></div>` : ''}`; };
  const nav = (n, next) => `<div class="nav">${n ? `<button type="button" class="btn" data-step="${n - 1}">${L('Back', 'السابق')}</button>` : ''}<span class="pips" role="img" aria-label="${n + 1} / 3">${[0, 1, 2].map((i) => `<i class="${i === n ? 'on' : ''}"></i>`).join('')}</span><button type="button" class="btn main" data-step="${n + 1}">${next}</button></div>`;
  const mini = (c) => `<div class="mini${c.group >= 0 ? ' yes' : ''}"><div class="mh"><b>${c.group >= 0 ? L('On the list', 'في القائمة') : L('Not on the list', 'ليس في القائمة')}</b><span>${ask(c)}</span></div>${tiles(c)}</div>`;

  // ---------------------------------------------------------------- the three pages
  const STEPS = [
    () => `<h2>${L('Start with one customer', 'لنبدأ بعميل واحد')}</h2><p>${L(`This customer is waiting for an answer from ${E(guide.decider)}.`, `هذا العميل ينتظر الرد من ${E(guide.decider)}.`)}</p><div class="mini yes"><div class="mh"><bdi>${esc(A.id)}</bdi><b>${ask(A)}</b></div>${tiles(A)}</div>
      ${A.part === null ? '' : `<div class="long ${tone(A)}">${track(A)}<p><b>${esc(W.left(A))}.</b> ${L(`A request lives for ${W.days(LIFE)}. After that it ends by itself, and the customer never got an answer.`, `عمر الطلب ${W.days(LIFE)}. بعدها ينتهي وحده، دون أن يأخذ العميل أي رد.`)}</p></div>`}${nav(0, L('Why this customer?', 'لماذا هذا العميل؟'))}`,
    () => `<h2>${L('Two requests, two very different customers', 'طلبان، وعميلان مختلفان جدًا')}</h2><p>${L(`In the count of ${M.live.length}, each of them is just “1”. Green shows which signs are on.`, `في العدد ${W.iso(M.live.length)}، كل منهما مجرد «1». الأخضر يبيّن العلامات المتحققة.`)}</p>${mini(A)}${mini(B)}<div class="two">${rule()}</div>${guide.how ? `<p class="s">${E(guide.how)}</p>` : ''}${nav(1, L('What is it for?', 'وما فائدتها؟'))}`,
    () => `<h2>${L('“Look here first”, not “say yes”', '«انظر هنا أولًا»، وليس «وافق»')}</h2><div class="two"><div class="y"><h3>${L('What the list gives you', 'ما تعطيه لك القائمة')}</h3><ul><li>${L('Whom to look at first, by the days left.', 'مَن تنظر إليه أولًا، حسب الأيام الباقية.')}</li><li>${L('One sentence about each customer, ready to send.', 'جملة عن كل عميل، جاهزة للإرسال.')}</li></ul></div>
      <div class="no"><h3>${L('What it does not know', 'ما لا تعرفه')}</h3><ul>${(guide.limits || []).map((x) => `<li>${E(x)}</li>`).join('')}<li>${L('Answers given after the last refresh of the data.', 'الردود التي صدرت بعد آخر تحديث للبيانات.')}</li></ul></div></div>${nav(2, L('Show the list', 'اعرض القائمة'))}`
  ];

  // ---------------------------------------------------------------- a message to a person: copied here, sent by the reader
  const WEEK = { en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], ar: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'] };
  const REQ = guide.request || {}; const amount = (v) => fill(guide.unit || '{v}', { v: W.iso(short(v)) });
  function lines (c, person) {
    const waited = c.part === null ? 0 : Math.max(0, Math.floor(LIFE - c.part));
    const values = { request: c.req || '', type: REQ.about ? T(REQ.about) : '', amount: c.ask === null ? '' : amount(c.ask), customer: c.id, waiting: !waited ? '' : ar() && waited === 2 ? 'يومين' : W.days(waited), left: c.end === null ? '' : W.left(c), ends: c.end === null ? '' : `${WEEK[lang][new Date(c.end).getDay()]} ${when(c.end)}` };
    const signs = cfg.sendSigns ? guide.signs.map((s, i) => (c.v[i] === null ? '' : `${T(s.name)} ${tile(s, c.v[i])}`)).filter(Boolean).join(' · ') : '';
    return [TakeCare.row(String(person.row || '').trim() || TakeCare.ROW[ar() ? 1 : 0], values), signs].filter(Boolean).join('\n');
  }
  function message (cases, person) {
    const say = (ar() && txt(person.sayAr)) || txt(person.say) || (cases.length > 1 ? L('Please look at these first.', 'من فضلك انظر إلى هؤلاء أولًا.') : L('Please look at this one first.', 'من فضلك انظر إلى هذا أولًا.'));
    return [say, ...cases.map((c) => lines(c, person)), String(cfg.shareLink || '').trim() ? `${L('Dashboard', 'الداشبورد')}: ${String(cfg.shareLink).trim()}` : ''].filter(Boolean).join('\n\n').replace(/[\u2066\u2069]/g, '');
  }
  const txt = (v) => String(v || '').trim(); const who = (p) => (ar() && txt(p.nameAr)) || txt(p.name) || txt(p.button); // each text may have its Arabic
  const label = (p) => { const own = ar() ? txt(p.buttonAr) || (txt(p.nameAr) ? '' : txt(p.button)) : txt(p.button); return own ? `<bdi>${esc(own)}</bdi>` : `${L('Message', 'راسل')} <bdi>${esc(who(p))}</bdi>`; };
  const buttons = (what, n) => PEOPLE.map((p, i) => `<button type="button" class="btn ink" data-send="${what}:${i}">${label(p)}${n > 1 ? ` (${W.iso(n)})` : ''}</button>`).join('');
  async function send (data) {
    const [what, i] = data.split(':'); const person = PEOPLE[+i]; const cases = what === 'sel' ? EVERY.filter((c, k) => picked.has(k)) : [EVERY[+what]]; if (!cases.length) return;
    const text = message(cases, person); const link = TakeCare.chatLink(person.link); const copied = copyText(text); // both at once, while the click still counts
    if (link) { const w = window.open(link, '_blank'); if (w) try { w.opener = null; } catch (e) { /* another address */ } }
    const ok = await copied; const box = $('sent'); box.hidden = false;
    box.innerHTML = `<p><b>${ok ? L('Copied.', 'تم النسخ.') : L('Select the message and press Ctrl + C.', 'حدد الرسالة واضغط Ctrl + C.')}</b> ${L(`Paste it in Slack to <bdi>${esc(who(person))}</bdi> and send it. Nothing was sent from here.`, `الصقها في Slack إلى <bdi>${esc(who(person))}</bdi> ثم أرسلها. لم يُرسل شيء من هنا.`)}</p><pre dir="auto">${esc(text)}</pre><div class="seg">${link ? `<a class="btn" href="${esc(link)}" target="_blank" rel="noopener">${L('Open Slack', 'افتح Slack')}</a>` : ''}<button type="button" class="btn" data-shut="1">${L('Done', 'تم')}</button></div>`;
    if (!ok) getSelection().selectAllChildren(box.querySelector('pre'));
  }

  // ---------------------------------------------------------------- the list
  const side = (c) => (isOld(c) ? `<b>${esc(expired(c))}</b><small>${esc(short_(c.past))}</small>${(after(c).length ? after(c) : [L('Nothing since', 'لا شيء بعده')]).map((t) => `<small>${esc(t)}</small>`).join('')}` : `<b>${esc(W.left(c))}</b>${track(c)}${c.end === null ? '' : `<small>${L('ends', 'ينتهي')} ${esc(when(c.end))}</small>`}`);
  const row = (c) => { const i = EVERY.indexOf(c); const on = S.open === i; const may = PEOPLE.length > 0 && !isOld(c); return `<div class="row${c.group >= 0 ? ' big' : ''}${may ? ' pick' : ''}">${may ? `<label class="tick"><input type="checkbox" data-pick="${i}"${picked.has(i) ? ' checked' : ''} aria-label="${L('Choose', 'اختر')} ${esc(c.id)}" /></label>` : ''}<button type="button" class="hd" data-row="${i}" aria-expanded="${on}"><span class="who"><bdi>${esc(c.id)}</bdi><small>${ask(c)}</small></span>${tiles(c)}<span class="lf ${tone(c)}">${side(c)}</span></button>${on ? `<div class="more"><p id="say">${esc(sentence(c))}</p>${guide.more && c.more !== null ? `<p>${esc(fill(guide.more.say, { v: money(c.more), p: c.ask ? W.iso(Math.round(c.more / c.ask * 100) + '%') : '–' }))}</p>` : ''}${c.flag && guide.flag ? `<p class="warn">${E(guide.flag.say)}</p>` : ''}${facts(c)}<div class="seg">${cfg.copy ? `<button type="button" class="btn main" data-copy="one">${L('Copy the sentence', 'انسخ الجملة')}</button>` : ''}${may ? buttons(i, 1) : ''}</div></div>` : ''}</div>`; };
  const parts = (l) => [0, 1].map((g) => l.filter((c) => c.group === g)).map((l2, g) => (l2.length ? `<h3 class="gh">${E((guide.groups || [])[g])} <span>${l2.length}</span></h3>${l2.map(row).join('')}` : '')).join('');
  const shown = () => (S.view === 'past' ? M.past.list : S.view === 'all' ? M.live : M.list);
  function head (title) {
    const seg = (v, t, k) => `<button type="button" data-view="${v}" aria-pressed="${S.view === v}">${t} ${W.iso(k)}</button>`;
    const pick = PEOPLE.length && S.view !== 'past' && shown().length ? `<div class="sel"><b>${picked.size ? L(`${picked.size} selected`, `المختار: ${W.iso(picked.size)}`) : L('Tick customers, or open one, to message someone', 'اختر عملاء، أو افتح واحدًا، لتراسل أحدًا')}</b>${picked.size ? buttons('sel', picked.size) : ''}</div>` : '';
    return `<h2>${title}</h2><div class="bar"><div class="seg" role="group">${seg('list', L('Valuable', 'كبار العملاء'), M.list.length)}${seg('all', L('All waiting', 'كل المنتظرين'), M.live.length)}${two ? seg('past', L('Expired', 'انتهى طلبهم'), M.past.list.length) : ''}</div>${cfg.copy && shown().length ? `<div class="seg"><button type="button" class="btn" data-copy="all">${L('Copy this list', 'انسخ القائمة')}</button><button type="button" class="btn" id="file">${L('Download Excel', 'تنزيل Excel')}</button></div>` : ''}</div>${pick}`;
  }
  const foot = (notes) => `${notes.filter(Boolean).map((t) => `<p class="s">${esc(t)}</p>`).join('')}${(P.missing || []).length ? `<p class="warn">${L('Not on the data sheet: ', 'غير موجود في شيت البيانات: ')}<bdi>${esc(P.missing.join(', '))}</bdi></p>` : ''}`;
  function old () {
    const l = M.past.list; const title = l.length ? L('Valuable customers whose request expired. Go back to them.', 'كبار عملاء انتهى طلبهم. ارجع إليهم.') : L(`No valuable customer has an expired request in the last ${W.days(DAYS)}`, `لا يوجد عميل كبير انتهى طلبه خلال آخر ${W.days(DAYS)}`);
    return `${head(title)}${parts(l)}${foot([L(`Requests that expired in the last ${W.days(DAYS)}. Left out: customers who have asked again and are waiting or got an answer, and those who already have the limit.`, `طلبات انتهت خلال آخر ${W.days(DAYS)}. غير معروض: من طلب مرة أخرى وما زال ينتظر أو جاءه رد، ومن حصل على الحد بالفعل.`), L('The signs are as they were when the customer asked.', 'العلامات كما كانت وقت طلب العميل.'), P.asof ? L(`Data of ${when(P.asof)}.`, `بيانات ${when(P.asof)}.`) : ''])}`;
  }
  function list () {
    if (S.view === 'past') return old();
    const n = people(M.list); const more = M.list.length > n ? L(`, with ${W.asks(M.list.length)}`, `، ولهم ${W.asks(M.list.length)}`) : ''; const soon = M.rest.filter((c) => c.days !== null && c.days < 1).length;
    const notes = [S.view === 'list' && M.rest.length ? L(`${M.rest.length} more ${M.rest.length === 1 ? 'request is' : 'requests are'} waiting outside this list${soon ? `, and ${soon} of them ${soon === 1 ? 'has' : 'have'} less than a day left` : ''}.`, `خارج هذه القائمة ينتظر أيضًا ${W.asks(M.rest.length)}${soon ? `، منها ${W.iso(soon)} باقٍ لها أقل من يوم` : ''}.`) : '', M.gone ? L(`${W.asks(M.gone)} ended since the data was refreshed.`, `انتهى ${W.asks(M.gone)} منذ آخر تحديث للبيانات.`) : '', P.asof ? L(`Data of ${when(P.asof)}. A request answered after that stays here until the next refresh.`, `بيانات ${when(P.asof)}. الطلب الذي تم الرد عليه بعدها يبقى هنا حتى التحديث القادم.`) : ''];
    const title = n ? L(`${W.who(n)} waiting${more}. Start at the top.`, `${W.who(n)} في الانتظار${more}. ابدأ من الأعلى.`) : L('No valuable customer is waiting', 'لا أحد من كبار العملاء في الانتظار');
    return `${head(title)}${S.view === 'all' ? M.live.map(row).join('') : parts(M.list)}${foot(notes)}`;
  }
  // the list as columns, for the clipboard and for the Excel file: a field that is not on the sheet has no column
  function columns () {
    const of = (name, type, get) => ({ name, type, get }); const c0 = shown()[0] || {}; const type = (x) => ('day' in x ? 'date' : 'n' in x ? 'float' : 'string');
    const times = S.view === 'past' ? [of(OLD.field, 'date-time', (c) => c.past), ...[['tried', OLD.tried], ['late', OLD.late]].map(([k, o]) => (o ? of(o.field, 'string', (c) => (c[k] ? 'Yes' : 'No')) : null))] : [of(guide.ends, 'date-time', (c) => c.end)];
    return [of(guide.id, 'string', (c) => c.id), of((guide.ask || {}).field || '', 'float', (c) => c.ask), ...times, ...guide.signs.map((s, i) => of(T(s.name), 'float', (c) => c.v[i])),
      ...(guide.facts || []).map((f, i) => ((c0.facts || [])[i] ? of(T(f.name), type(c0.facts[i]), (c) => { const x = c.facts[i]; return x.day ?? x.n ?? (x.s || null); }) : null))].filter((c) => c && c.name);
  }
  async function excel () { // the file takes a time as it reads in UTC: give it the clock of the data
    const cols = columns(); const utc = (t) => { const d = new Date(t); return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes())); }; const file = TableFile.create('xlsx', { columns: cols, sheet: 'List' });
    await file.add(shown().map((c) => cols.map((k) => { const v = k.get(c); return v !== null && /^date/.test(k.type) ? utc(v) : v; }))); const d = new Date(); const a = document.createElement('a'); a.href = URL.createObjectURL(await file.finish());
    a.download = `${cfg.title} ${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}.xlsx`.replace(/[\\/:*?"<>|]+/g, '-'); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  function table () { const clean = (s) => String(s).replace(/[\u2066\u2069]/g, '').replace(/[\t\n]+/g, ' ').replace(/^[=+@-]/, "'$&"); const cols = columns(); const text = (k, v) => { if (v === null || v === undefined) return ''; if (!/^date/.test(k.type)) return v; const d = new Date(v); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}${k.type === 'date' ? '' : ` ${p2(d.getHours())}:${p2(d.getMinutes())}`}`; }; const rows = shown().map((c) => cols.map((k) => text(k, k.get(c)))); return [cols.map((k) => k.name), ...rows].map((r) => r.map((x) => (typeof x === 'number' ? x : clean(x))).join('\t')).join('\n'); }

  // ---------------------------------------------------------------- something is missing: say what, and who can fix it
  function problem () {
    if (guide === window.TAKE_CARE_SAMPLE && String(P.problem).startsWith('column|')) return `<div class="step"><h2>${L('One step is left: your style code', 'باقية خطوة واحدة: الـ style code')}</h2><p>${L('The card works, but it does not know the names of your fields yet. Right-click the card, choose <b>Format Extension → Data → Paste style code</b>, paste it and press <b>OK</b>.', 'البطاقة تعمل، لكنها لا تعرف أسماء حقولك بعد. اضغط عليها بزر الفأرة الأيمن، ثم <b dir="ltr">Format Extension → Data → Paste style code</b>، والصق الكود واضغط <b>OK</b>.')}</p></div>`;
    const [what, n] = String(P.problem).split('|'); const q = `<b dir="auto">${esc(n)}</b>`; const TEXT = {
      sheet: ['The data sheet is not on this dashboard', 'شيت البيانات غير موجود في هذا الداشبورد', `Put the sheet ${q} on the dashboard, or choose another one in Format Extension.`, `ضع الشيت ${q} في الداشبورد، أو اختر غيره من Format Extension.`],
      column: ['A field is missing on the data sheet', 'حقل ناقص في شيت البيانات', `Put ${q} on the data sheet, on Detail. If your fields have other names, paste your own style code in Format Extension.`, `ضع ${q} في شيت البيانات على Detail. إذا كانت أسماء الحقول عندك مختلفة، الصق الـ style code الخاص بك في Format Extension.`],
      late: ['The data did not arrive', 'لم تصل البيانات', 'Tableau did not answer within 30 seconds. Close this window and click the card again.', 'لم يرد Tableau خلال 30 ثانية. أغلق هذه النافذة واضغط على البطاقة مرة أخرى.'],
      many: ['The data sheet has too many rows', 'شيت البيانات فيه صفوف كثيرة جدًا', `Keep only the requests that are waiting on the sheet ${q}.`, `اترك في الشيت ${q} الطلبات المنتظرة فقط.`] };
    const t = TEXT[what] || ['Something went wrong', 'حدث خطأ', esc(P.problem), esc(P.problem)]; return `<div class="step"><h2>${L(t[0], t[1])}</h2><p>${L(t[2], t[3])}</p></div>`;
  }

  function draw () {
    W = TakeCare.words(ar()); $('sent').hidden = true; document.documentElement.lang = lang; document.documentElement.dir = ar() ? 'rtl' : 'ltr'; $('title').textContent = cfg.title; $('close').textContent = L('Close', 'إغلاق'); $('lang').textContent = ar() ? 'English' : 'العربية'; $('lang').hidden = langs.length < 2; $('lang').lang = ar() ? 'en' : 'ar';
    $('how').textContent = L('How do we choose?', 'كيف نختار؟'); $('how').hidden = !canExplain || S.step < 3 || !!P.problem; if (S.step > 2 && canExplain && !P.problem) memory.set('seen', '1');
    $('main').innerHTML = P.problem ? problem() : S.step < 3 ? `<div class="step">${STEPS[S.step]()}</div>` : list();
  }
  const focus = (q) => { const e = $('main').querySelector(q); if (e) e.focus({ preventScroll: true }); };
  $('main').addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.send) { await send(d.send); return; }
    if (b.id === 'file') { b.disabled = true; let ok = true; try { await excel(); } catch (err) { ok = false; console.error(err); } b.disabled = false; b.textContent = ok ? L('Excel file sent', 'تم إرسال الملف') : L('Not allowed here: copy the list', 'غير مسموح هنا: انسخ القائمة'); return; }
    if (d.copy) { const ok = await copyText(d.copy === 'all' ? table() : $('say').textContent.replace(/[\u2066\u2069]/g, '')); if (!ok && d.copy === 'one') getSelection().selectAllChildren($('say')); b.textContent = ok ? L('Copied', 'تم النسخ') : d.copy === 'one' ? L('Selected: press Ctrl + C', 'تم التحديد: اضغط Ctrl + C') : L('Copying is not allowed here', 'النسخ غير مسموح هنا'); return; }
    if (d.step) { S.step = +d.step; draw(); $('main').scrollTop = 0; focus('.btn.main, .hd'); } else if (d.view) { S.view = d.view; S.open = -1; draw(); focus(`[data-view="${d.view}"]`); } else if (d.row) { S.open = S.open === +d.row ? -1 : +d.row; draw(); focus(`[data-row="${d.row}"]`); }
  });
  $('main').addEventListener('change', (e) => { const k = e.target.dataset.pick; if (k === undefined) return; if (e.target.checked) picked.add(+k); else picked.delete(+k); const at = $('main').scrollTop; draw(); $('main').scrollTop = at; focus(`[data-pick="${k}"]`); });
  $('sent').addEventListener('click', (e) => { if (e.target.closest('[data-shut]')) $('sent').hidden = true; });
  $('how').addEventListener('click', () => { S.step = 0; draw(); $('main').scrollTop = 0; focus('.btn.main'); });
  $('lang').addEventListener('click', () => { lang = ar() ? 'en' : 'ar'; memory.set('lang', lang); draw(); });
  const shut = () => tableau.extensions.ui.closeDialog(''); $('close').addEventListener('click', shut); document.addEventListener('keydown', (e) => { if (e.key === 'Escape') shut(); });
  document.documentElement.style.setProperty('--accent', cfg.accent); ExtFonts.use(cfg.fontFamily, () => {}); draw();
})();
