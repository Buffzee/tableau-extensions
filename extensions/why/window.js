/* The window of Why?: one page with the story (headline, still moving or not, the days), and behind Details the answer in numbers, the calculation in four steps, and a page to look further.
 * The whole answer arrives with the window, so nothing is read here. Every text of the data and of the guide is shown as text, never as HTML. */
/* global tableau, WhySettings, WhyNumbers, WhyVerdict, ExtFonts, copyText */
'use strict';

(async function () {
  const $ = (id) => document.getElementById(id); let P = {}; try { P = JSON.parse(await tableau.extensions.initializeDialogAsync() || '{}'); } catch (e) { P = { problem: 'request|' }; }
  const cfg = WhySettings.read(tableau); const guide = WhySettings.guideOf(cfg); const { same, memory } = WhySettings;
  const langs = cfg.langs === 'both' ? ['en', 'ar'] : [cfg.langs]; let lang = langs.includes(memory.get('lang')) ? memory.get('lang') : langs.includes(cfg.firstLang) ? cfg.firstLang : langs[0];
  const N = P.problem ? null : WhyNumbers(P, guide); const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const S = { c: null, step: 0, path: [], split: 0, even: false, extra: new Set() }; let run = 0;

  // ---------------------------------------------------------------- words and numbers
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ar = () => lang === 'ar'; const L = (e, a) => (ar() ? a : e); const T = (p) => (Array.isArray(p) ? p[ar() ? 1 : 0] || p[0] : p || ''); const E = (p) => esc(T(p));
  const iso = (s) => (ar() ? '\u2066' + s + '\u2069' : s); const eq = (s) => `<span class="eq">${s}</span>`; let fine = false; // fine = small numbers get one decimal
  const nf = (v) => (fine && Math.abs(v - Math.round(v)) > 0.001 ? +v.toFixed(1) : Math.round(v)).toLocaleString('en-US'); const pct = (v, d = 1) => iso(v.toFixed(d) + '%');
  const sg = (v) => iso((v <= -0.05 ? '−' : v >= 0.05 ? '+' : '') + nf(Math.abs(v))); const sp = (v) => iso((v < 0 ? '−' : '+') + Math.abs(v).toFixed(1) + '%');
  const change = (t) => (t.a ? sp(t.d / t.a * 100) : L('new', 'جديد'));
  const tone = (d, c = S.c) => (Math.abs(d) < 1e-9 || c.better === 'none' ? '' : (d > 0) === (c.better !== 'down') ? 'up' : 'dn');
  const MONTHS = { en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'] };
  const ymd = (s) => s.split('-').map(Number); const mon = (m) => (ar() ? MONTHS.ar[m - 1] : MONTHS.en[m - 1]);
  function short (k) {
    const { from, to } = P.periods[k]; const [y, m, d] = ymd(from); const [y2, m2, d2] = ymd(to); const M = (x) => (ar() ? mon(x) : mon(x).slice(0, 3)); const yr = ymd(P.periods[0].from)[0] !== ymd(P.periods[1].to)[0] && !(y === y2 && P.periods.every((p) => ymd(p.from)[0] === ymd(p.to)[0] && ymd(p.from)[1] !== ymd(P.periods[1 - k].from)[1])) ? ` ${y2}` : '';
    if (from === to) return `${d} ${M(m)}${yr}`; return m === m2 && y === y2 ? `${iso(`${d}–${d2}`)} ${M(m)}${yr}` : `${d} ${M(m)}${y !== y2 ? ' ' + y : ''} ${L('to', 'إلى')} ${d2} ${M(m2)}${yr}`;
  }
  // "December" when each period is (part of) its own month, otherwise its dates
  function name (k) {
    const [p, q] = P.periods.map(({ from, to }) => { const [y, m] = ymd(from); const [y2, m2] = ymd(to); return y === y2 && m === m2 ? { y, m } : null; }); if (!p || !q || (p.y === q.y && p.m === q.m) || P.periods[k].from === P.periods[k].to) return short(k);
    const x = k ? q : p; return mon(x.m) + (p.m === q.m ? ` ${x.y}` : '');
  }
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1); const per = () => (P.daily ? L(' a day', ' يوميًا') : ''); const title = (c) => c.title || c.name;
  const by = (i) => T(N.defs[i].by || N.defs[i].name || N.defs[i].field); const splitName = (i) => T(N.defs[i].name || N.defs[i].field);
  const group = (i, v) => { const g = N.defs[i].groups || {}; const raw = N.splits[i].vals[v]; const k = Object.keys(g).find((x) => same(x, raw)); return (k && g[k]) || {}; };
  const gname = (i, v) => T(group(i, v).name) || N.splits[i].vals[v] || L('Unknown', 'غير معروف'); const label = (path) => path.map(([i, v]) => gname(i, v)).join(L(', ', '، '));
  const many = (l, n) => (l.length > n + 1 ? { top: l.slice(0, n), rest: l.slice(n) } : { top: l, rest: [] }); const others = (n) => L(`${n} other groups`, `${n} مجموعات أخرى`);
  const add = (l) => l.reduce((s, r) => ({ a: s.a + r.a, b: s.b + r.b, d: s.d + r.d, even: s.even + r.even }), { a: 0, b: 0, d: 0, even: 0 });

  const daysAr = (n) => (n > 2 && n < 11 ? `${n} أيام` : n === 1 ? 'يومًا واحدًا' : n === 2 ? 'يومين' : `${n} يومًا`); const casesAr = (n) => (n > 2 && n < 11 ? `${nf(n)} حالات` : n === 1 ? 'حالة واحدة' : n === 2 ? 'حالتان' : `${nf(n)} حالة`);
  // where the change is, in words; never "because of": a group is a place, not a reason. More than 100% (others moved the other way) reads better as "the whole drop"
  function made (who, share, down) {
    const s = Math.round(share); const w = down ? L('drop', 'الانخفاض') : L('rise', 'الزيادة'); return s > 100 ? L(`The whole ${w} is in ${who}`, `${w} كله في «${who}»`.replace('الزيادة كله', 'الزيادة كلها')) : L(`${s}% of the ${w} is in ${who}`, `${iso(s + '%')} من ${w} في «${who}»`);
  }

  // ---------------------------------------------------------------- frame
  function frame () {
    document.documentElement.lang = lang; document.documentElement.dir = ar() ? 'rtl' : 'ltr'; $('close').textContent = L('Close', 'إغلاق'); $('lang').textContent = ar() ? 'English' : 'العربية'; $('lang').hidden = langs.length < 2; $('lang').lang = ar() ? 'en' : 'ar';
    $('all').hidden = !S.c || !N || N.cards.length < 2; $('all').textContent = L('Other numbers', 'أرقام أخرى'); $('title').textContent = S.c ? L(`Why did ${T(title(S.c))} change?`, `لماذا تغيّر «${T(title(S.c))}»؟`) : L('Why did it change?', 'لماذا تغيّر الرقم؟');
  }
  function draw (fly) { frame(); if (P.problem) return problem(); if (!S.c) return choose(); if (S.c.rate) return S.step === -1 ? rateHero() : S.step < 0 ? rateAnswer() : rate(); fine = N.total(S.c).a < 100; if (S.step === -1) return hero(); if (S.step < 0) return answer(); if (S.step < 4) return steps(); return explore(fly); }
  const top = () => { $('main').scrollTop = 0; };
  const pips = (n, at) => `<span class="pips" role="img" aria-label="${at + 1} / ${n}">${Array.from({ length: n }, (_, i) => `<i class="${i === at ? 'on' : ''}"></i>`).join('')}</span>`;
  const nav = (n, at, last) => `<div class="nav"><button type="button" class="btn" data-step="${at - 1}" >${L('Back', 'السابق')}</button>${pips(n, at)}<button type="button" class="btn main" data-step="${at + 1}">${at === n - 1 ? last : L('Next', 'التالي')}</button></div>`;
  const bar = (cls, w, i) => `<i class="pill ${cls}" style="width:${Math.max(0, w)}%;animation-delay:${i * 0.2}s"></i>`;

  // ---------------------------------------------------------------- something is missing: say what, and who can fix it
  function problem () {
    const [what, n] = String(P.problem).split('|'); const q = `<b dir="auto">${esc(n)}</b>`;
    const TEXT = {
      empty: ['There is nothing to explain for these filters', 'لا يوجد ما نشرحه مع هذه الفلاتر', 'The two periods have no rows with the filters of the dashboard. Change the filters and press Why? again.', 'لا توجد صفوف في الفترتين مع فلاتر الداشبورد الحالية. غيّر الفلاتر واضغط Why? مرة أخرى.'],
      late: ['The data needs more time', 'البيانات تحتاج وقتًا أطول', 'Tableau is still busy with the last change. Close this window and press Why? again.', 'ما زال Tableau يعمل على آخر تغيير. أغلق هذه النافذة واضغط Why? مرة أخرى.'],
      short: ['There is no earlier month to compare with', 'لا يوجد شهر سابق نقارن به', 'The data has less than a week of last month, so a comparison would say nothing.', 'في البيانات أقل من أسبوع من الشهر الماضي، فالمقارنة لن تعني شيئًا.'],
      many: ['The data sheet has too many rows', 'شيت البيانات فيه صفوف كثيرة جدًا', `Take the fields with many values off the sheet ${q}: a few hundred rows are enough.`, `أزل الحقول ذات القيم الكثيرة من الشيت ${q}: بضع مئات من الصفوف تكفي.`],
      sheet: ['The data sheet is not on this dashboard', 'شيت البيانات غير موجود في هذا الداشبورد', `Put the sheet ${q} on the dashboard, or choose another one in Format Extension.`, `ضع الشيت ${q} في الداشبورد، أو اختر غيره من Format Extension.`],
      nodate: ['No sheet with dates', 'لا يوجد شيت فيه تواريخ', `Choose a sheet with a date for every day in Format Extension → Data. ${n ? q : ''}`, `اختر شيت فيه تاريخ لكل يوم من Format Extension ثم Data. ${n ? q : ''}`],
      column: ['A field is missing on the data sheet', 'حقل ناقص في شيت البيانات', `Put ${q} on the data sheet, on Detail.`, `ضع ${q} في شيت البيانات على Detail.`],
      param: ['The parameter is missing', 'الـ Parameter غير موجود', `The workbook has no parameter named ${q}. Create it as text (String, All).`, `لا يوجد في الـ Workbook باراميتر باسم ${q}. أنشئه كنص (String, All).`]
    };
    const t = TEXT[what] || ['Something went wrong', 'حدث خطأ', esc(P.problem), esc(P.problem)]; $('main').innerHTML = `<div class="step"><h2>${L(t[0], t[1])}</h2><p>${L(t[2], t[3])}</p></div>`;
  }

  // ---------------------------------------------------------------- which number?
  function choose () {
    const miss = P.card && !N.cards.some((c) => same(c.name, P.card));
    $('main').innerHTML = `<div class="step wide"><h2>${miss ? L(`“${esc(P.card)}” has no explanation yet`, `«${esc(P.card)}» ليس له شرح بعد`) : L('Which number do you want to understand?', 'أي رقم تريد أن تفهمه؟')}</h2>
      <p>${P.daily ? L(`The numbers of your dashboard for ${short(1)}, with its filters. The arrow compares an ordinary day with one in ${short(0)}.`, `أرقام الداشبورد نفسها عن ${short(1)}، بالفلاتر الحالية. والسهم يقارن اليوم العادي بيوم عادي في ${short(0)}.`) : L(`${cap(short(1))} against ${short(0)}, with the filters of the dashboard.`, `${short(1)} مقابل ${short(0)}، بفلاتر الداشبورد الحالية.`)}</p>
      <div class="cards">${N.cards.map((c) => { let big; let d; let t; let sub = ''; if (c.rate) { const r = N.rate(c); if (!r.n0 || !r.n1) return ''; const x = r.t0 / r.n0 * 100; const y = r.t1 / r.n1 * 100; d = y - x; big = pct(y); sub = L(`${nf(r.t1)} of ${nf(r.n1)}`, `${nf(r.t1)} من ${nf(r.n1)}`); t = L(`${pct(x)} before`, `كانت ${pct(x)}`); } else { const x = N.total(c); if (!x.a && !x.b) return ''; fine = x.a < 100; d = x.d; big = nf(x.b); if (P.daily) { sub = `${big}${per()}`; big = nf(N.raw(c, 1)); } t = change(x); }
        return `<button type="button" class="card" data-card="${c.key}"><span>${E(title(c))}</span><b class="n">${big}</b>${sub ? `<small class="n">${sub}</small>` : ''}<span class="${tone(d, c)}">${d < 0 ? '▼' : d > 0 ? '▲' : '■'} ${t}</span><i>${L('Why?', 'لماذا؟')}</i></button>`; }).join('')}</div></div>`;
  }

  // ---------------------------------------------------------------- the short answer
  const gfull = (i, v) => (group(i, v).name ? gname(i, v) : `${splitName(i)} ${gname(i, v)}`);
  // two columns, before and now; every tile on the page has the same scale
  const tile = (head, a, b, mx, cls, say, f = nf, subs, about) => `<div class="tile"><b dir="auto">${esc(head)}</b>${about ? `<span class="s">${E(about)}</span>` : ''}<div class="cols">${[a, b].map((v, k) => `<div><span class="n">${f(v)}</span><i class="${k ? cls || 'same' : 'old'}" style="height:${Math.max(2, v / mx * 100)}px;animation-delay:${k * 0.35}s"></i><small>${short(k)}</small>${subs ? `<small class="n">${subs[k]}</small>` : ''}</div>`).join('')}</div><p class="${cls}">${say}</p></div>`;
  const more = () => `<div class="more"><button type="button" class="btn" data-step="-1">${L('Back', 'السابق')}</button><button type="button" class="btn" data-step="0">${L('Show how it is worked out', 'أرني طريقة الحساب')}</button>`;
  function answer () {
    const c = S.c; const t = N.total(c); const dn = t.d < 0; const D = Math.abs(t.d); const split = N.best(c); const noun = E(c.noun || title(c)); const day = P.daily ? L(' a day', ' في اليوم') : ''; const w = dn ? L('drop', 'الانخفاض') : L('rise', 'الزيادة');
    if (split === undefined || D < (fine ? 0.05 : 0.5) || !t.a) { S.step = 0; return steps(); }
    const p = N.parts(c, split); const l = p.rows[0]; const o = { a: t.a - l.a, b: t.b - l.b, d: t.d - l.d }; const flat = N.uneven(c, split) < 0.06; const g = group(split, l.i); const mx = Math.max(l.a, l.b, o.a, o.b);
    const why = P.daily ? `<p class="s">${L(`Numbers per day, because ${name(0)} has ${P.periods[0].days} days in the data and ${name(1)} has ${P.periods[1].days}.`, `الأرقام لليوم الواحد، لأن بيانات ${name(0)} فيها ${daysAr(P.periods[0].days)} و${name(1)} ${daysAr(P.periods[1].days)}.`)}</p>` : ''; const btn = `${more()}<button type="button" class="btn" data-step="4">${L('Look further', 'ابحث أكثر')}</button></div>`;
    if (flat) { $('main').innerHTML = `<div class="step ans"><h2>${L(`${dn ? 'Fewer' : 'More'} ${noun} in every group`, `العدد ${dn ? 'أقل' : 'أكثر'} في كل المجموعات`)}</h2><p>${L(`From ${nf(t.a)}${day} in ${name(0)} to ${nf(t.b)} in ${name(1)}. Every group changed at about the same rate, so it is not about one of them.`, `من ${nf(t.a)}${day} في ${name(0)} إلى ${nf(t.b)} في ${name(1)}. كل المجموعات تغيّرت بنسبة متقاربة، فالأمر لا يخص مجموعة واحدة.`)}</p>
      <div class="tiles">${tile(T(title(c)), t.a, t.b, Math.max(t.a, t.b), tone(t.d), `${sg(t.d)}${day} (${change(t)})`)}</div>${matches(N.raw(c, 1))}${why}${btn}</div>`; return; }
    const s = l.d / t.d * 100; const how = s >= 99.5 ? L(`That is the whole ${w}.`, `وهذا هو ${w} كله.`.replace('هذا هو الزيادة كله', 'هذه هي الزيادة كلها')) : s >= 85 ? L(`That is almost the whole ${w}.`, dn ? 'وهذا تقريبًا كل الانخفاض.' : 'وهذه تقريبًا كل الزيادة.') : s >= 55 ? L(`That is most of the ${w} (${Math.round(s)}%).`, dn ? `وهذا معظم الانخفاض (${iso(Math.round(s) + '%')}).` : `وهذه معظم الزيادة (${iso(Math.round(s) + '%')}).`) : L(`That is the biggest part of the ${w} (${Math.round(s)}%).`, dn ? `وهذا أكبر جزء من الانخفاض (${iso(Math.round(s) + '%')}).` : `وهذه أكبر جزء من الزيادة (${iso(Math.round(s) + '%')}).`);
    const rel = o.a ? o.d / o.a : 1; const calm = Math.abs(rel) < 0.07; const rest = p.rows.length === 2 ? gname(split, p.rows[1].i) : L('All the others', 'كل الباقي'); const days = line(c); const z = calm && days && days.two ? ends(days.rows, 1) : null; const also = z && Math.abs(z.rel) >= 0.07; const oSay = calm ? L('About the same average', 'المتوسط تقريبًا كما هو') : `${o.d < 0 ? '▼' : '▲'} ${sp(rel * 100)}`;
    const head = T(g[dn ? 'less' : 'more']) || L(`${gfull(split, l.i)}: ${dn ? 'fewer' : 'more'} ${T(c.noun || title(c))}`, `${gfull(split, l.i)}: عدد ${dn ? 'أقل' : 'أكثر'}`);
    $('main').innerHTML = `<div class="step ans"><h2 dir="auto">${esc(head)}</h2><p>${L(`${nf(l.a)}${day} in ${name(0)}, ${nf(l.b)} in ${name(1)}. ${how} ${calm ? `The average of everything else is about the same${also ? `, but the last ${span(z.w)} are ${z.rel < 0 ? 'lower' : 'higher'}` : ''}.` : `Everything else went ${o.d < 0 ? 'down' : 'up'}${(o.d < 0) === dn ? ' too' : ''}.`}`, `${nf(l.a)}${day} في ${name(0)}، و${nf(l.b)} في ${name(1)}. ${how} ${calm ? `ومتوسط الباقي تقريبًا كما هو${also ? `، لكنه ${z.rel < 0 ? 'أقل' : 'أعلى'} في آخر ${span(z.w)}` : ''}.` : `والباقي ${o.d < 0 ? 'انخفض' : 'زاد'}${(o.d < 0) === dn ? ' أيضًا' : ''}.`}`)}</p>
      <div class="tiles">${tile(gfull(split, l.i), l.a, l.b, mx, tone(l.d), `${sg(l.d)}${day}`, nf, null, g.about)}${tile(rest, o.a, o.b, mx, calm ? '' : tone(o.d), oSay, nf, null, p.rows.length === 2 ? group(split, p.rows[1].i).about : '')}</div>${matches(N.raw(c, 1))}${why}${btn}</div>`;
  }
  function rateAnswer () {
    const c = S.c; const r = N.rate(c); if (!r.n0 || !r.n1) { S.step = 0; return rate(); } const x = r.t0 / r.n0 * 100; const y = r.t1 / r.n1 * 100; const dn = y < x; const ch = N.chance(r); const noun = E(c.noun || title(c)); const done = E(c.done || ['yes', 'نعم']); const need = Math.abs(Math.ceil(x / 100 * r.n1 - 1e-9) - r.t1); const of = (t, n) => L(`${nf(t)} of ${nf(n)}`, `${nf(t)} من ${nf(n)}`);
    $('main').innerHTML = `<div class="step ans"><h2>${ch ? L(`Nearly the same as in ${name(0)}`, `تقريبًا مثل ${name(0)}`) : L(`${dn ? 'Lower' : 'Higher'} than in ${name(0)}`, `${dn ? 'أقل' : 'أعلى'} من ${name(0)}`)}</h2><p>${L(`Of the ${noun}, ${nf(r.t1)} of ${nf(r.n1)} were ${done}. `, `من ${noun}: ${of(r.t1, r.n1)} «${done}». `)}${Math.abs(x - y) < 0.05 ? '' : need <= 1 ? L('One case makes the difference.', 'حالة واحدة تصنع الفرق.') : L(`Only ${nf(need)} cases make the difference.`.replace(ch ? '' : 'Only ', '').replace(/^(\d)/, 'About $1'), `الفرق ${ch ? 'فقط ' : 'نحو '}${casesAr(need)}.`)} ${ch ? L('With so few cases, that can be chance.', 'ومع عدد قليل كهذا، قد يكون الأمر صدفة.') : ''}</p>
      <div class="tiles">${tile(T(title(c)), x, y, Math.max(x, y, 1e-9), ch ? '' : tone(y - x), ch ? L('About the same', 'تقريبًا كما هي') : `${dn ? '▼' : '▲'} ${L(`${Math.abs(y - x).toFixed(1)} points`, `${Math.abs(y - x).toFixed(1)} نقطة`)}`, pct, [of(r.t0, r.n0), of(r.t1, r.n1)])}</div>${matches(y, true)}${more()}</div></div>`;
  }

  // ---------------------------------------------------------------- day by day: the group and everything else from the sheet with the days, or the number alone as the card sent it
  function line (c) {
    if (c.rate) return null; const from0 = P.periods[0].from; const to1 = P.periods[1].to; const tail = new Date(Date.parse(to1 + 'T00:00:00Z') - (WhyVerdict.BACK - 1) * 864e5).toISOString().slice(0, 10); const early = tail < from0 ? tail : from0;
    const calendar = (first) => { const out = new Map(); for (let x = Date.parse((first > early ? first : early) + 'T00:00:00Z'); x <= Date.parse(to1 + 'T00:00:00Z'); x += 864e5) out.set(new Date(x).toISOString().slice(0, 10), [0, 0]); return out; };
    const fits = (rows) => rows.length > 4 && rows.length < 200 && [0, 1].every((k) => { const all = rows.reduce((s, [d, v]) => s + (d >= P.periods[k].from && d <= P.periods[k].to ? v[0] + v[1] : 0), 0); return Math.abs(all - N.raw(c, k)) <= Math.max(0.5, N.raw(c, k) * 0.001); }); // another filter, or days that are missing: no line is better than a wrong one
    const d = P.days; const m = d && d.rows ? d.meas.findIndex((n) => same(n, c.value)) : -1; const at = (f) => d.splits.findIndex((s) => same(s, f)); const fix = Object.entries(c.only || {});
    if (m >= 0 && fix.every(([f]) => at(f) >= 0)) {
      const mine = d.rows.filter((r) => fix.every(([f, v]) => (/\*$/.test(v) ? String(r[1 + at(f)]).toLowerCase().startsWith(v.slice(0, -1).toLowerCase()) : same(r[1 + at(f)], v))));
      const split = N.best(c); const s = split === undefined ? -1 : at(N.splits[split].field); const lead = split === undefined ? null : N.parts(c, split).rows[0]; const two = s >= 0 && N.uneven(c, split) >= 0.06; const want = two ? N.splits[split].vals[lead.i] : '';
      const out = calendar(mine.reduce((a, r) => (r[0] < a ? r[0] : a), to1)); mine.forEach((r) => { const o = out.get(r[0]); if (o) o[two && !same(r[1 + s], want) ? 1 : 0] += r[1 + d.splits.length + m]; }); const rows = [...out];
      if (fits(rows)) return { rows, two, name: two ? gfull(split, lead.i) : T(title(c)), rest: two ? (N.parts(c, split).rows.length === 2 ? gname(split, N.parts(c, split).rows[1].i) : L('All the others', 'كل الباقي')) : '' };
    }
    const q = P.series; if (!q || !same(c.name, P.card)) return null; const out = calendar(q.from); const t0 = Date.parse(q.from + 'T00:00:00Z'); q.vals.forEach((v, i) => { const o = out.get(new Date(t0 + i * 864e5).toISOString().slice(0, 10)); if (o) o[0] = v; }); const rows = [...out]; return fits(rows) ? { rows, two: false, name: T(title(c)), rest: '' } : null; // the days that came with the card
  }
  // the start of the line against its end, in whole weeks where there are enough days, so that weekends count the same; and whether the last two weeks are level
  function ends (rows, k) {
    const n = rows.length; const w = n >= 28 ? 14 : n >= 14 ? 7 : Math.floor(n / 2); const avg = (a) => a.reduce((s, r) => s + r[1][k], 0) / a.length; const f = avg(rows.slice(0, w)); const e = avg(rows.slice(-w)); const q = avg(rows.slice(-14, -7)); const z = avg(rows.slice(-7));
    return { w, f, e, rel: f ? (e - f) / f : 0, level: w === 14 && q > 0 && Math.abs(z - q) / q < 0.05 };
  }
  const span = (w) => (w % 7 ? L(`${w} days`, daysAr(w)) : w === 7 ? L('7 days', '7 أيام') : L('two weeks', 'أسبوعين'));
  const date = (s) => { const [, m, d] = ymd(s); return `${d} ${ar() ? mon(m) : mon(m).slice(0, 3)}`; };

  // ---------------------------------------------------------------- the first page: one line that tells the story, a headline, and whether it still moves
  const about = (v) => { if (v < 100) return fine ? nf(v) : String(Math.round(v)); const u = 10 ** (Math.floor(Math.log10(v)) - 1); return (Math.round(v / u) * u).toLocaleString('en-US'); }; // two digits are enough to remember
  const weeksAr = (n) => (n === 2 ? 'أسبوعين' : n < 11 ? `${n} أسابيع` : `${n} أسبوعًا`);
  const HEAD = {
    slowdown: [['Slowly going down', 'ينخفض ببطء']], slowup: [['Slowly going up', 'يرتفع ببطء']],
    steady: [['High at the start, steady now', 'بداية مرتفعة، ثم استقرار'], ['Low at the start, steady now', 'بداية منخفضة، ثم استقرار'], ['Steady the whole time', 'مستقر طوال الوقت']],
    down: [['Still going down', 'ما زال ينخفض'], ['It went up, and is coming down now', 'ارتفع، وينخفض الآن'], ['Going down now', 'ينخفض الآن']], up: [['It went down, and is going up again', 'انخفض، ويرتفع الآن من جديد'], ['Still going up', 'ما زال يرتفع'], ['Going up now', 'يرتفع الآن']]
  };
  const ICON = { steady: '<path d="M4 9h12M4 14h12"/>', down: '<path d="M3 5l5 5 3-3 6 7M17 9v5h-5"/>', up: '<path d="M3 15l5-5 3 3 6-7M17 11V6h-5"/>', few: '<circle cx="6" cy="10" r="1.6"/><circle cx="14" cy="10" r="1.6"/>' };
  // two questions, two answers side by side: against last month, and is it still moving
  const badge = (kind, text, rule, against) => `<div class="now ${kind}">${against ? `<b class="vs">${against}</b>` : ''}<b><svg viewBox="0 0 20 20" aria-hidden="true">${ICON[kind.replace('slow', '')]}</svg>${text}</b><span>${rule}</span></div>`;
  const versus = (t) => { const r = t.d / t.a * 100; return Math.abs(r) < 0.05 ? L(`The same as ${name(0)}`, `مثل ${name(0)}`) : L(`${Math.abs(r).toFixed(1)}% ${r < 0 ? 'lower' : 'higher'} than ${name(0)}`, `${r < 0 ? 'أقل' : 'أعلى'} من ${name(0)} بنسبة ${iso(Math.abs(r).toFixed(1) + '%')}`); };
  const teamNote = () => { const k = Object.keys(cfg.notes || {}).find((n) => same(n, S.c.name)); const n = (k && cfg.notes[k]) || {}; return n.until && P.periods[1].to > n.until ? {} : n; }; const pick = (o) => String((o && (ar() ? o.ar || o.en : o.en || o.ar)) || '').trim();
  function why1 (n, down, quiet) {
    const t = pick(n); if (t) return `<p class="why"><b>${L('From the team:', 'من الفريق:')}</b> <span dir="auto">${esc(t)}</span></p>`; const asks = (S.c.ask || {})[down ? 'down' : 'up'] || ASK[down ? 'down' : 'up'];
    return quiet ? '' : `<p class="why open"><b>${L('The reason is not in the data. Ask the team:', 'السبب ليس في البيانات. اسأل الفريق:')}</b> ${E(asks[0])}</p>`;
  }
  const chip = (cls, who, d, day) => `<span class="${cls}"><b dir="auto">${esc(who)}</b> ${Math.abs(d) < 0.5 && !fine ? L('no change', 'بدون تغيّر') : L(`${about(Math.abs(d))} ${d < 0 ? 'fewer' : 'more'}${day}`, `${d < 0 ? 'أقل' : 'أكثر'} بـ ${about(Math.abs(d))}${day}`)}</span>`;
  // where the month ends if the days stay as they are: only for a steady number, in the last three weeks of a month, always as a range
  function ahead (c, h) {
    const { from, to } = P.periods[1]; const [y, m, d] = ymd(from); const [y2, m2, d2] = ymd(to); const left = new Date(Date.UTC(y, m, 0)).getUTCDate() - d2; if (h.state !== 'steady' || d !== 1 || y !== y2 || m !== m2 || left < 1 || left > 21 || c.rate) return '';
    const mid = N.raw(c, 1) + left * h.now; const e = 2 * h.sd * Math.sqrt(left * (1 + left / (7 * h.k))); const u = 10 ** Math.max(0, Math.floor(Math.log10(mid)) - 2); const f = (v) => (Math.round(v / u) * u).toLocaleString('en-US');
    return `<p class="ahead"><b>${L('Estimate:', 'تقدير:')}</b> ${L(`if the days stay like this, ${name(1)} ends between ${f(mid - e)} and ${f(mid + e)} ${E(c.noun || title(c))}. A busy month end would push it higher.`, `لو ظلت الأيام هكذا، ينتهي ${name(1)} بين ${f(mid - e)} و${f(mid + e)}. ولو كانت نهاية الشهر مزدحمة فسيزيد الرقم.`)}</p>`;
  }
  const page = (head, team, bdg, pic, chips, foot, warn) => { $('main').innerHTML = `<div class="step hero"><h2 dir="auto">${esc(head)}</h2>${bdg}${pic}${chips ? `<div class="chips">${chips}</div>` : ''}${foot}${warn}<div class="more"><button type="button" class="btn" data-step="-3">${L('Details', 'التفاصيل')}</button>${team ? `<span class="s">${L('The headline was written by the team.', 'العنوان من كتابة الفريق.')}</span>` : ''}</div></div>`; };
  const warned = (now, r) => { const m = matches(now, r); return m.includes('warn') ? m : ''; };
  function hero () {
    const c = S.c; const t = N.total(c); const n = teamNote(); const day = P.daily ? L(' a day', ' في اليوم') : ''; const dn = t.d < 0; if (!t.a) { S.step = -3; return answer(); }
    const l = line(c); const h = l && WhyVerdict.days(l.rows.map((r) => r[1][0] + r[1][1])); const split = N.best(c); const uneven = split !== undefined && N.uneven(c, split) >= 0.06;
    if (!h) { // no days for this number: the two periods as two levels, drawn the same way
      const p = uneven ? N.parts(c, split) : null; const a = p && p.rows[0]; const rel = t.d / t.a * 100; const still = Math.abs(rel) < 5;
      page(pick(n.head) || (still ? L(`About the same as in ${name(0)}`, `تقريبًا مثل ${name(0)}`) : L(`${dn ? 'Fewer' : 'More'} than in ${name(0)}`, `${dn ? 'أقل' : 'أكثر'} من ${name(0)}`)), pick(n.head), badge(still ? 'steady' : dn ? 'down' : 'up', L(`${Math.abs(rel).toFixed(0)}% ${dn ? 'lower' : 'higher'}`, `${dn ? 'أقل' : 'أعلى'} بنسبة ${iso(Math.abs(rel).toFixed(0) + '%')}`), L('Averages only: this number has no days to draw.', 'متوسطات فقط: لا توجد أيام لهذا الرقم لنرسمها.')),
        '<div class="chart big" id="chart" dir="ltr"></div>', a ? chip('a', gfull(split, a.i), a.d, day) + chip('b', L('All the others', 'كل الباقي'), t.d - a.d, day) : `<span>${L('It is about the same in every group.', 'التغيّر متقارب في كل المجموعات.')}</span>`, why1(n, dn), warned(N.raw(c, 1)));
      const [d0, d1] = P.periods.map((q) => q.days); paint = () => plot({ v: [...Array(d0).fill([t.a, 0]), ...Array(d1).fill([t.b, 0])], bands: [[0, d0 - 1, cap(name(0)), t.a, 'then'], [d0, d0 + d1 - 1, cap(name(1)), t.b, 'then']], two: false, flat: true }); return paint();
    }
    if (h.state === 'few') {
      const v0 = l.rows; page(pick(n.head) || L('Too early to say', 'ما زال الوقت مبكرًا للحكم'), pick(n.head), badge('few', L('Not enough data yet', 'البيانات لا تكفي بعد'), L(`The rule needs ${h.need} days, and there are ${v0.length}.`, `القاعدة تحتاج ${daysAr(h.need)}، والموجود ${daysAr(v0.length)}.`), versus(t)), '<div class="chart big" id="chart" dir="ltr"></div>', '', why1(n, dn, true), warned(N.raw(c, 1)));
      paint = () => plot({ v: v0.map((r) => r[1]), dates: v0.map((r) => r[0]), bands: [], two: l.two, l }); return paint();
    }
    const m = h.moved; const slow = /^slow/.test(h.state); const w = `${slow ? L(h.state === 'slowdown' ? 'Slowly falling' : 'Slowly rising', h.state === 'slowdown' ? 'ينخفض ببطء' : 'يرتفع ببطء') : h.state === 'steady' ? L(`Steady now, for ${h.k} weeks`, `مستقر الآن، منذ ${weeksAr(h.k)}`) : h.state === 'down' ? L(m < 0 ? 'Still falling' : 'Falling now', m < 0 ? 'ما زال ينخفض' : 'ينخفض الآن') : L(m > 0 ? 'Still rising' : 'Rising now', m > 0 ? 'ما زال يرتفع' : 'يرتفع الآن')}`; const r1 = Math.abs(h.rel * 100);
    const lim = Math.abs(h.rel) <= WhyVerdict.LIMIT || h.state !== 'steady' ? L('Up to 5% counts as steady.', `حتى ${iso('5%')} نعدّه ثابتًا.`) : L('For numbers this small, that can be chance.', 'مع أرقام صغيرة كهذه، قد يكون هذا صدفة.');
    const rule = slow ? L(`Week by week the change is small, but it adds up to ${Math.abs(h.drift * 100).toFixed(0)}% over ${h.weeks} weeks.`, `التغيّر من أسبوع لأسبوع صغير، لكن مجموعه ${iso(Math.abs(h.drift * 100).toFixed(0) + '%')} خلال ${weeksAr(h.weeks)}.`) : `${r1 < 0.5 ? L('The last 7 days are the same as the 7 before.', 'آخر 7 أيام مثل الأيام السبعة قبلها.') : L(`The last 7 days are ${r1.toFixed(0)}% ${h.rel < 0 ? 'lower' : 'higher'} than the 7 before.`, `آخر 7 أيام ${h.rel < 0 ? 'أقل' : 'أعلى'} بنسبة ${iso(r1.toFixed(0) + '%')} من السبعة قبلها.`)} ${lim}`;
    const v = l.rows; const N1 = v.length; const nk = 7 * h.k; const av = (k, a, b) => v.slice(a, b).reduce((s, r) => s + r[1][k], 0) / (b - a); const df = (k) => av(k, N1 - nk, N1) - av(k, h.i0, h.i0 + (h.s || 1));
    const bands = [...(h.start ? [[h.i0, h.i0 + h.s - 1, (!slow && pick(n.start)) || `${date(v[h.i0][0])} – ${date(v[h.i0 + h.s - 1][0])}`, h.start, 'then']] : []), [N1 - nk, N1 - 1, h.state === 'steady' ? (h.start ? L('Now steady', 'مستقر الآن') : L('Steady', 'مستقر')) : L('Last 7 days', 'آخر 7 أيام'), h.now, h.state.replace('slow', '')]];
    page(pick(n.head) || T(HEAD[h.state][slow || m < 0 ? 0 : m > 0 ? 1 : 2]), pick(n.head), badge(h.state, w, rule, versus(t)), `<div class="chart big" id="chart" dir="ltr"></div>`, l.two && h.start ? chip('a', l.name, df(0), day || L(' a day', ' في اليوم')) + chip('b', l.rest, df(1), day || L(' a day', ' في اليوم')) : '', ahead(c, h) + why1(n, dn, !h.start), warned(N.raw(c, 1)));
    paint = () => plot({ v: v.map((r) => r[1]), dates: v.map((r) => r[0]), bands, two: l.two, l }); paint();
  }
  let paint = null; let wide = 0; new ResizeObserver(() => { const b = $('chart'); if (b && paint && Math.abs(b.clientWidth - wide) > 4) paint(); }).observe($('main'));
  function plot ({ v, dates, bands, two, l, flat }) {
    const box = $('chart'); if (!box) return; const W = wide = Math.max(280, box.clientWidth); const n = v.length; const H = W < 520 ? 250 : 304; const x0 = 0; const x1 = W; const y0 = 62; const y1 = H - (dates ? 26 : 8); const all = (r) => r[0] + r[1]; const mx = Math.max(...v.map(all)) || 1; const X = (i) => x0 + (x1 - x0) * i / (n - 1); const Y = (q) => y1 - (y1 - y0) * q / (mx * (flat ? 1.12 : 1.02)); const st = (x1 - x0) / (n - 1);
    const L0 = (i) => (i <= 0 ? x0 : X(i) - st / 2); const R0 = (i) => (i >= n - 1 ? x1 : X(i) + st / 2); const top1 = (f) => v.map((r, i) => (flat ? `${i ? 'L' : 'M'}${L0(i)} ${Y(f(r))}L${R0(i)} ${Y(f(r))}` : `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(f(r)).toFixed(1)}`)).join(''); const area = (f) => `${top1(f)}L${x1} ${y1}L${x0} ${y1}Z`; const small = W < 520;
    const name2 = (b, i) => { const end = i && bands.length > 1; const x = end ? R0(b[1]) - 10 : L0(b[0]) + 10; const at = end ? 'end' : 'start'; return `<text x="${x}" y="22" text-anchor="${at}" class="bn">${esc(b[2])}</text><text x="${x}" y="45" text-anchor="${at}" class="bv">${L(`${small ? '~' : 'about '}${about(b[3])}${P.daily || dates ? ' a day' : ''}`, `${small ? '' : 'حوالي '}${about(b[3])}${P.daily || dates ? ' في اليوم' : ''}`)}</text>`; };
    box.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(bands.map((b) => `${b[2]}: ${about(b[3])}`).join(', '))}"><defs><clipPath id="wipe"><rect x="0" y="0" width="${W}" height="${H}"/></clipPath></defs>
      ${bands.map((b) => `<rect x="${L0(b[0])}" y="0" width="${R0(b[1]) - L0(b[0]) - (flat && b[0] === 0 ? 3 : 0)}" height="${y1}" class="bd ${b[4]}" rx="10"/>`).join('')}
      <g clip-path="url(#wipe)">${two ? `<path d="${area(all)}" class="a2"/>` : ''}<path d="${area((r) => r[0])}" class="a1"/><path d="${top1(all)}" class="tp"/></g>
      ${flat ? '' : bands.map((b) => `<path d="M${L0(b[0])} ${Y(b[3])}H${R0(b[1])}" class="lv"/>`).join('')}${bands.map(name2).join('')}
      ${dates ? [0, ...(small ? [] : [Math.floor((n - 1) / 2)]), n - 1].map((i) => `<text x="${X(i)}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}" class="dt">${date(dates[i])}</text>`).join('') + `<g id="pt" visibility="hidden"><path class="cut" d="M0 ${y0}V${y1}"/><circle r="5" class="c1"/></g>` : ''}</svg><div class="tipd" id="tipd" hidden></div>`;
    if (!dates) return; const svg = box.firstChild; const tip = $('tipd'); const pt = $('pt'); svg.onpointerleave = () => { tip.hidden = true; pt.setAttribute('visibility', 'hidden'); };
    svg.onpointermove = svg.onpointerdown = (ev) => { const r = svg.getBoundingClientRect(); const i = Math.max(0, Math.min(n - 1, Math.round((ev.clientX - r.left) / st))); const px = X(i); pt.setAttribute('visibility', 'visible'); pt.firstChild.setAttribute('transform', `translate(${px})`); pt.lastChild.setAttribute('cx', px); pt.lastChild.setAttribute('cy', Y(all(v[i])));
      tip.hidden = false; tip.dir = ar() ? 'rtl' : 'ltr'; tip.innerHTML = `<b>${date(dates[i])}: <span class="n">${nf(all(v[i]))}</span></b>${two ? `<br>${esc(l.name)}: <span class="n">${nf(v[i][0])}</span><br>${esc(l.rest)}: <span class="n">${nf(v[i][1])}</span>` : ''}`; tip.style.left = Math.max(0, Math.min(W - tip.offsetWidth, px + (px > W / 2 ? -tip.offsetWidth - 14 : 14))) + 'px'; };
  }
  // a rate: out of 100 cases, before and now
  function rateHero () {
    const c = S.c; const r = N.rate(c); if (!r.n0 || !r.n1) { S.step = 0; return rate(); } const n = teamNote(); const x = r.t0 / r.n0 * 100; const y = r.t1 / r.n1 * 100; const dn = y < x; const q0 = WhyVerdict.rate(r.t0, r.n0, r.t1, r.n1).state; const few = q0 === 'few'; const ch = few || q0 === 'steady'; const need = Math.abs(Math.ceil(x / 100 * r.n1 - 1e-9) - r.t1); const done = E(c.done || ['yes', 'نعم']);
    const grid = (k, q, t, m) => `<div><b>${esc(cap(name(k)))}</b><div class="hund${k ? ' is' : ''}" role="img" aria-label="${Math.round(q)} / 100">${Array.from({ length: 100 }, (_, i) => `<i class="${i < Math.round(q) ? 'on' : ''}"></i>`).join('')}</div><p><b class="n">${Math.round(q)}</b> ${L(`of every 100 ${done}`, `من كل 100 «${done}»`)}<span class="s">${L(`${nf(t)} of ${nf(m)} in the data`, `${nf(t)} من ${nf(m)} في البيانات`)}</span></p></div>`;
    page(pick(n.head) || (few ? L('Too early to say', 'ما زال الوقت مبكرًا للحكم') : ch ? L(`About the same as in ${name(0)}`, `تقريبًا مثل ${name(0)}`) : L(`${dn ? 'Lower' : 'Higher'} than in ${name(0)}`, `${dn ? 'أقل' : 'أعلى'} من ${name(0)}`)), pick(n.head), badge(q0, few ? L('Not enough data yet', 'البيانات لا تكفي بعد') : ch ? L('No real change', 'لا تغيّر حقيقي') : dn ? L('A real drop', 'انخفاض حقيقي') : L('A real rise', 'ارتفاع حقيقي'), few ? L('The rule needs at least 5 of each answer in both periods.', 'القاعدة تحتاج 5 حالات على الأقل من كل نتيجة في الفترتين.') : ch ? `${need ? L(`${need === 1 ? 'One case makes' : `${need} cases make`} the whole difference.`, `الفرق كله ${casesAr(need)}.`) : ''} ${L('That can be chance.', 'وهذا قد يكون صدفة.')}` : L('It is more than chance alone would give.', 'أكبر مما تعطيه الصدفة وحدها.'), Math.abs(y - x) < 0.05 ? L(`The same as ${name(0)}`, `مثل ${name(0)}`) : L(`${Math.abs(y - x).toFixed(1)} points ${dn ? 'lower' : 'higher'} than ${name(0)}`, `${dn ? 'أقل' : 'أعلى'} من ${name(0)} بـ ${Math.abs(y - x).toFixed(1)} نقطة`)), `<div class="hunds">${grid(0, x, r.t0, r.n0)}${grid(1, y, r.t1, r.n1)}</div>`, '', why1(n, dn, ch), warned(y, true));
  }

  // ---------------------------------------------------------------- four steps
  // the number on the card, against the same number put together from the rows
  function matches (now, isRate) {
    if (P.shown === null || P.shown === undefined || !same(S.c.name, P.card)) return ''; const card = isRate && P.shown > 0 && P.shown <= 1 && now > 1 ? P.shown * 100 : P.shown; if (Math.abs(card - now) <= Math.max(isRate ? 0.06 : 0.5, Math.abs(card) * 0.0005)) return `<span class="tag">${L('Same number as on the card', 'نفس الرقم الموجود على الكارت')}</span>`;
    const f = (v) => (isRate ? pct(v) : nf(v)); return `<span class="tag warn">${L(`The card shows ${f(card)}, these rows give ${f(now)}. Check the filters of the data sheet.`, `الكارت يعرض ${f(card)}، وهذه الصفوف تعطي ${f(now)}. راجع فلاتر شيت البيانات.`)}</span>`;
  }
  const ASK = { down: [['Did something change in the product or the process?', 'هل تغيّر شيء في المنتج أو في خطوات العمل؟'], ['Was the first period unusual, for example a launch or an offer?', 'هل كانت الفترة الأولى غير عادية، مثل إطلاق أو عرض؟']], up: [['Did a campaign, an offer or a change start in that time?', 'هل بدأت حملة أو عرض أو تغيير في ذلك الوقت؟'], ['Did the same people come back more than once?', 'هل عاد الأشخاص أنفسهم أكثر من مرة؟']] };
  const last = (says, down) => `<h2>${L('So what does it tell us?', 'فماذا نفهم من ذلك؟')}</h2><div class="two"><div class="yes"><h3>${L('What the numbers say', 'ما تقوله الأرقام')}</h3><p>${says}</p></div>
    <div class="no"><h3>${L('What they do not say', 'ما لا تقوله الأرقام')}</h3><p>${L('Whether this is good or bad, and the reason behind it. The numbers show where to look.', 'هل هذا جيد أم سيئ، وما السبب وراءه. الأرقام تدلّك أين تبحث.')}</p></div>
    <div class="ask"><h3>${L('Questions to ask the team', 'أسئلة تطرحها على الفريق')}</h3><ul>${((S.c.ask || {})[down ? 'down' : 'up'] || ASK[down ? 'down' : 'up']).map((x) => `<li>${E(x)}</li>`).join('')}</ul></div></div>`;
  function steps () {
    const c = S.c; const noun = E(c.noun || title(c)); const t = N.total(c); const D = Math.abs(t.d); const dn = t.d < 0; const mx = Math.max(t.a, t.b) || 1; const eqDays = P.periods[0].days === P.periods[1].days; let html;
    // "9 days, from 22 November": why one period has fewer days than the other, in words
    const part = (k) => { const { from, to, days } = P.periods[k]; const [y, m, d] = ymd(from); const [y2, m2, d2] = ymd(to); const one = y === y2 && m === m2; const end = new Date(Date.UTC(y2, m2, 0)).getUTCDate();
      return one && d > 1 ? L(`${cap(name(k))} starts on day ${d} in the data, so it has only <b>${days} days</b>.`, `بيانات ${name(k)} تبدأ من يوم ${d}، ففيها <b>${daysAr(days)}</b> فقط.`) : one && d2 < end ? L(`${cap(name(k))} runs until day ${d2} so far: <b>${days} days</b>.`, `${name(k)} وصل حتى الآن إلى يوم ${d2}، أي <b>${daysAr(days)}</b>.`) : L(`${cap(name(k))} has <b>${days} days</b>.`, `${name(k)} فيه <b>${daysAr(days)}</b>.`); };
    const row = (k, v, cls) => `<div><span><b>${esc(cap(name(k)))}</b><span><b class="n">${nf(v)}</b>${per()}</span></span>${bar(cls, v / mx * 100, k)}${P.daily ? `<span class="s">${L(`${nf(N.raw(c, k))} ${noun} in ${P.periods[k].days} days`, `${nf(N.raw(c, k))} ${noun} خلال ${daysAr(P.periods[k].days)}`)}</span>` : ''}</div>`;
    const split = N.best(c); const small = D < (fine ? 0.05 : 0.5); const lead = split === undefined || !t.d || !t.a ? null : N.parts(c, split).rows[0];
    const first = `<h2>${P.daily ? L('Why do we compare one day with one day?', 'لماذا نقارن يومًا بيوم؟') : L('What are we comparing?', 'ماذا نقارن؟')}</h2>
      <p>${P.daily ? `${part(0)} ${part(1)} ${L('More days bring a bigger total, so comparing the two totals would not be fair. We divide each total by its days and compare one ordinary day with another.', 'الشهر الذي أيامه أكثر يكون إجماليه أكبر، فمقارنة الإجماليين غير عادلة. لذلك نقسم كل إجمالي على عدد أيامه، ونقارن يومًا عاديًا هنا بيوم عادي هناك.')}` : eqDays ? L(`${cap(short(0))} and ${short(1)}: ${P.periods[0].days === 1 ? 'one day each' : `${P.periods[0].days} days each`}, so we can compare the totals directly.`, `${short(0)} و${short(1)}: عدد الأيام متساوٍ (${P.periods[0].days})، فنقارن الإجمالي مباشرة.`) : L(`${cap(short(0))} against ${short(1)}.`, `${short(0)} مقابل ${short(1)}.`)}</p>
      <div class="calc">${row(0, t.a, 'old')}${row(1, t.b, '')}</div>
      <p>${small ? L('There is no change to explain.', 'لا يوجد تغيّر نشرحه.') : L(`The difference: <b>${nf(D)} ${dn ? 'fewer' : 'more'}</b>${per()}${t.a ? `, or ${pct(D / t.a * 100)}` : ''}. Next, we see where it came from.`, `الفرق: ${dn ? 'أقل' : 'أكثر'} بـ <b>${nf(D)}</b>${per()}${t.a ? `، أي ${pct(D / t.a * 100)}` : ''}. في الخطوة التالية نرى من أين جاء.`)}</p>${matches(N.raw(c, 1))}`;
    if (S.step && (split === undefined || !t.d || !t.a)) S.step = 0;
    if (!S.step) { $('main').innerHTML = `<div class="step">${first}${!lead || small ? '' : nav(4, 0)}</div>`; return; }
    const p = N.parts(c, split); const { top: big, rest } = many([...p.rows].sort((x, y) => Math.abs(y.d) - Math.abs(x.d)), 4); const w = dn ? L('drop', 'الانخفاض') : L('rise', 'الزيادة'); const share = (r) => r.d / t.d * 100; const against = p.rows.filter((r) => r.d * t.d < 0 && Math.abs(share(r)) >= 1);
    if (S.step === 1) html = `<h2>${L(`Then: which ones went ${dn ? 'down' : 'up'}?`, `ثم: أي مجموعة ${dn ? 'انخفضت' : 'زادت'}؟`)}</h2><p>${L(`We split the ${noun} by ${esc(by(split))} and compare each group with itself.`, `نقسم الأرقام حسب ${esc(by(split))}، ونقارن كل مجموعة بنفسها في الفترتين.`)}</p>
      <div class="grps${big.length > 2 ? ' many' : ''}">${big.map((r, i) => `<div class="grp"><div class="hd"><b dir="auto">${esc(gname(split, r.i))}</b><b class="n ${tone(r.d)}">${sg(r.d)}</b></div>${group(split, r.i).about ? `<span class="s">${E(group(split, r.i).about)}</span>` : ''}<div class="calc"><div><span>${short(0)}<b class="n">${nf(r.a)}</b></span>${bar('old', r.a / mx * 100, i)}</div><div><span>${short(1)}<b class="n">${nf(r.b)}</b></span>${bar('', r.b / mx * 100, i + 0.5)}</div></div></div>`).join('')}</div>${rest.length ? `<p class="s">${others(rest.length)}: <b class="n">${sg(add(rest).d)}</b></p>` : ''}`;
    if (S.step === 2) html = `<h2>${L(`How much of the ${w} is each one?`, `كم نصيب كل مجموعة من ${w}؟`)}</h2><p>${L(`The whole ${w} is ${nf(D)}${per()}. We divide each group’s part by it.`, `${w} الكلي ${nf(D)}${per()}. نقسم نصيب كل مجموعة على هذا الرقم.`)}</p>
      <div class="split ${tone(t.d)}">${p.rows.filter((r) => r.d * t.d > 0).map((r, i) => `<i style="flex:${Math.max(share(r), 0.5)};animation-delay:${i * 0.25}s">${share(r) > 14 ? Math.round(share(r)) + '%' : ''}</i>`).join('')}</div>
      <div class="calc">${big.map((r) => `<div><span><b dir="auto">${esc(gname(split, r.i))}</b>${eq(`${r.d * t.d < 0 ? '−' : ''}${nf(Math.abs(r.d))} ÷ ${nf(D)} = ${r.d * t.d < 0 ? '−' : ''}${Math.round(Math.abs(share(r)))}%`)}</span></div>`).join('')}</div>${rest.length ? `<p class="s">${others(rest.length)}: ${iso(Math.round(share(add(rest))) + '%')}</p>` : ''}
      ${against.length ? `<p class="s">${L(`A minus means that the group moved the other way, so the others add up to more than 100%.`, 'علامة الناقص تعني أن المجموعة تحركت في الاتجاه المعاكس، لذلك مجموع الباقي أكثر من 100%.')}</p>` : ''}`;
    if (S.step === 3) { const two = p.rows.length === 2 ? p.rows[1] : null; html = last(`<b>${made(esc(gname(split, lead.i)), share(lead), dn)}</b>: ${L(`from ${nf(lead.a)} to ${nf(lead.b)}${per()}.`, `من ${nf(lead.a)} إلى ${nf(lead.b)}${per()}.`)}${two && two.a ? ' ' + L(`${esc(gname(split, two.i))} changed by ${change(two)}.`, `أما «${esc(gname(split, two.i))}» فتغيّر بنسبة ${change(two)}.`) : ''}${N.uneven(c, split) < 0.06 ? ' ' + L('But every group changed at about the same rate, so no single group explains it.', 'لكن كل المجموعات تغيّرت بنسبة متقاربة، فلا توجد مجموعة واحدة تفسّر التغيّر.') : ''}`, dn); }
    $('main').innerHTML = `<div class="step">${html}${nav(4, S.step, L('Look further', 'ابحث أكثر'))}</div>`;
  }

  // ---------------------------------------------------------------- look further
  function sentence () {
    const c = S.c; const t = N.total(c); const r = N.parts(c, S.split, S.path).rows[0]; const dn = t.d < 0; const g = label([...S.path, [S.split, r.i]]); const n = T(title(c));
    return L(`${n}: ${nf(t.b)}${per()} in ${name(1)}, against ${nf(t.a)} in ${name(0)} (${change(t)}). ${made(g, r.d / t.d * 100, dn)} (${sg(r.d)}${per()}).`, `${n}: ${nf(t.b)}${per()} في ${name(1)}، مقابل ${nf(t.a)} في ${name(0)} (${change(t)}). ${made(g, r.d / t.d * 100, dn)} (${sg(r.d)}${per()}).`);
  }
  function explore (fly) {
    const c = S.c; const t = N.total(c); const splits = N.free(c, S.path); if (!splits.includes(S.split)) S.split = splits[0]; const p = N.parts(c, S.split, S.path); const down = t.d < 0; const col = { dn: ['var(--dn)', '#f6c5c3'], up: ['var(--up)', '#bfe5cd'], '': ['var(--ink)', '#d5dae3'] }[tone(t.d)]; const mx = Math.max(t.a, t.b); const w = (v) => v / mx * 100; const sh = (v) => { const x = Math.round(v / t.d * 100); return iso(`${x < 0 ? '−' : ''}${Math.abs(x)}%`); };
    const { top: big, rest } = many(p.rows, 8); const list = rest.length ? [...big, { ...add(rest), i: -1 }] : big; const ev = S.even ? (r) => r.even : () => 0; const lo = Math.min(0, ...list.map((r) => Math.min(r.d, ev(r)))); const hi = Math.max(0, ...list.map((r) => Math.max(r.d, ev(r)))); const px = (v) => (down ? hi - v : v - lo) / (hi - lo || 1) * 97 + 1; const head = label([...S.path, [S.split, p.rows[0].i]]);
    $('main').innerHTML = `<h2>${made(esc(head), p.rows[0].d / t.d * 100, down)}</h2>
      <div class="ba" style="--gc:${col[0]};--gl:${col[1]}"><div><span>${short(0)}</span><span class="track"><i style="width:${w(t.a)}%" class="n">${nf(t.a)}</i>${down ? '' : `<i class="gap" id="gap" style="width:${w(t.d)}%"></i>`}</span></div><div><span>${short(1)}</span><span class="track"><i style="width:${w(t.b)}%" class="n">${nf(t.b)}</i>${down ? `<i class="gap" id="gap" style="width:${w(-t.d)}%"></i>` : ''}</span></div><span class="diff n">${sg(t.d)}${per()} (${change(t)})</span></div>
      <button type="button" class="link" data-step="-1">${L('Back to the short answer', 'ارجع للإجابة المختصرة')}</button>
      ${S.path.length ? `<div class="crumbs"><button type="button" data-back="0">${E(title(c))}</button>${S.path.map(([i, v], n) => `<span>›</span>${n === S.path.length - 1 ? `<b dir="auto">${esc(gname(i, v))}</b>` : `<button type="button" data-back="${n + 1}">${esc(gname(i, v))}</button>`}`).join('')}</div>` : ''}
      <div class="bar2"><div class="seg" role="group" aria-label="${L('Split by', 'قسّم حسب')}">${splits.map((i) => `<button type="button" data-split="${i}" aria-pressed="${S.split === i}">${esc(splitName(i))}</button>`).join('')}</div><button type="button" class="btn main" id="auto" data-auto="${S.path.length ? 'reset' : 'go'}">${S.path.length ? L('Start over', 'ابدأ من جديد') : L('Find it for me', 'ابحث نيابة عني')}</button></div>
      ${S.path.length ? '' : `<p class="s">${L('Choose how to split the change, or let it search: it keeps splitting the biggest part.', 'اختر طريقة التقسيم، أو دعه يبحث: يأخذ أكبر جزء ويقسمه مرة بعد مرة.')}</p>`}
      <div class="rows">${list.map((r) => { const can = r.i >= 0 && r.d && N.free(c, [...S.path, [S.split, r.i]]).length; const x0 = px(0); const x1 = px(r.d); const tag = can ? 'button' : 'div'; return `<${tag} class="r" ${can ? `type="button" data-go="${r.i}"` : ''}><span class="nm"><span dir="auto">${esc(r.i < 0 ? others(rest.length) : gname(S.split, r.i))}</span><small class="n">${L(`from ${nf(r.a)} to ${nf(r.b)}`, `من ${nf(r.a)} إلى ${nf(r.b)}`)}</small></span><span class="plot"><i class="${tone(r.d)}" style="inset-inline-start:${Math.min(x0, x1)}%;width:${Math.max(Math.abs(x1 - x0), 0.5)}%"></i>${S.even ? `<u style="inset-inline-start:${px(r.even)}%"></u>` : ''}</span><span class="val n"><b>${sg(r.d)}</b> <span class="s">${sh(r.d)}</span></span><span class="go">${can ? '›' : ''}</span></${tag}>`; }).join('')}</div>
      ${p.a ? `<div class="seg even"><button type="button" data-even aria-pressed="${S.even}">${L('Is it only because the group is big?', 'هل السبب أن المجموعة كبيرة فقط؟')}</button></div>` : ''}
      ${S.even && p.a ? `<p class="key">${L(`If every group had changed by the same ${sp(p.d / p.a * 100)}, each bar would end at its dark line. A bar that passes its line changed more than its size explains.`, `لو تغيّرت كل المجموعات بالنسبة نفسها ${sp(p.d / p.a * 100)} لانتهى كل شريط عند خطه الداكن. الشريط الذي يتجاوز خطه تغيّر أكثر مما يفسّره حجمه.`)}</p>` : ''}
      <div class="say"><p id="text"></p><button type="button" class="btn" id="copy">${L('Copy this sentence', 'انسخ هذه الجملة')}</button><p class="s">${L('This shows where the change is. It does not say if it is good or bad, or why it happened.', 'هذا يوضح أين حدث التغيّر. لا يقول هل هو جيد أم سيئ، ولا لماذا حدث.')}</p></div>`;
    $('text').textContent = sentence(); if (!fly || still) return;
    const g = $('gap').getBoundingClientRect(); const sum = list.reduce((s, r) => s + Math.abs(r.d), 0) || 1; let off = 0; // the gap breaks up into the groups
    document.querySelectorAll('.r .plot i').forEach((el, n) => { const r = el.getBoundingClientRect(); const gw = g.width * Math.abs(list[n].d) / sum; if (!r.width) return; el.animate([{ transform: `translate(${g.left + off - r.left}px,${g.top - r.top}px) scale(${gw / r.width},${g.height / r.height})` }, { transform: 'none' }], { duration: 650, delay: 140 + n * 90, easing: 'cubic-bezier(.25,.9,.3,1)', fill: 'backwards' }); off += gw; });
  }
  async function search () {
    const me = ++run; const nap = (ms) => new Promise((r) => { setTimeout(r, still ? 0 : ms); }); S.path = []; S.even = false; const all = N.total(S.c).d;
    for (;;) {
      S.split = N.best(S.c, S.path); draw(true); $('auto').textContent = L('Stop', 'توقف'); $('auto').dataset.auto = 'stop'; await nap(1700); if (me !== run) return;
      const r = N.parts(S.c, S.split, S.path).rows[0]; const next = [...S.path, [S.split, r.i]]; document.querySelector('.r').classList.add('hot'); await nap(900); if (me !== run) return; if (r.d / all < 0.25 || !N.telling(S.c, next).length) break; S.path = next;
    }
    run++; draw(false); document.querySelector('.r').classList.add('hot'); $('text').closest('.say').scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'nearest' });
  }

  // ---------------------------------------------------------------- a rate: which cases are behind it
  function rate () {
    fine = false; const c = S.c; const r = N.rate(c); const noun = E(c.noun || title(c)); const done = E(c.done || ['yes', 'نعم']); const x = r.t0 / r.n0; const y = r.t1 / r.n1; const d = (y - x) * 100; const dn = d < 0; const pt = Math.abs(d).toFixed(1); const need = Math.ceil(x * r.n1 - 1e-9) - r.t1; let html;
    if (!r.n0 || !r.n1) { $('main').innerHTML = `<div class="step"><h2>${L('There is nothing to compare', 'لا يوجد ما نقارنه')}</h2><p>${L('One of the two periods has no cases with these filters.', 'إحدى الفترتين ليس فيها حالات مع هذه الفلاتر.')}</p></div>`; return; }
    const line = (k, t, n, cls) => `<div><span><b>${esc(cap(name(k)))}</b>${eq(`${nf(t)} ÷ ${nf(n)} = ${(t / n * 100).toFixed(1)}%`)}</span>${bar(cls, t / n / Math.max(x, y, 1e-9) * 100, k)}</div>`; const dots = r.n1 <= 400 && need > 0;
    if (S.step === 0) html = `<h2>${L('How is this rate worked out?', 'كيف تُحسب هذه النسبة؟')}</h2><p>${L(`Of all ${noun}, how many were ${done}? A rate needs no daily average.`, `من كل ${noun}، كم حالة نتيجتها «${done}»؟ النسبة لا تحتاج إلى متوسط يومي.`)}</p><div class="calc">${line(0, r.t0, r.n0, 'old')}${line(1, r.t1, r.n1, '')}</div><p>${Math.abs(d) < 0.05 ? L('The rate did not change.', 'النسبة لم تتغيّر.') : L(`The rate went ${dn ? 'down' : 'up'} by <b>${pt} points</b>.`, `النسبة ${dn ? 'انخفضت' : 'زادت'} بمقدار <b>${pt}</b> نقطة.`)}</p>${matches(y * 100, true)}`;
    if (S.step === 1) { const back = need > 0 && S.extra.size >= need; const v = r.t1 + S.extra.size;
      html = `<h2>${need > 0 ? L(`${need === 1 ? 'One more case' : `${nf(need)} more cases`} would have kept the rate`, `${casesAr(need)} إضافية كانت ستحافظ على النسبة`) : L(`${nf(Math.max(0, r.t1 - Math.round(x * r.n1)))} cases make the difference`, `الفرق كله ${casesAr(Math.max(0, r.t1 - Math.round(x * r.n1)))}`)}</h2><p>${L(`With the rate of ${name(0)}, about ${nf(x * r.n1)} of the ${nf(r.n1)} cases in ${name(1)} would be ${done}. It was ${nf(r.t1)}.`, `لو بقيت نسبة ${name(0)} كما هي، لكان نحو ${nf(x * r.n1)} من ${nf(r.n1)} حالة في ${name(1)} «${done}». العدد الفعلي ${nf(r.t1)}.`)}</p>
      ${dots ? `<p class="s">${L('One dot is one case. Tap grey dots and watch the rate.', 'كل نقطة حالة. اضغط على النقاط الرمادية وراقب النسبة.')}</p><div id="dots">${Array.from({ length: r.n1 }, (_, i) => (i < r.t1 ? '<i></i>' : `<button type="button" tabindex="-1" data-dot="${i}" class="${S.extra.has(i) ? 'on' : ''}" aria-label="${L('One case', 'حالة')}"></button>`)).join('')}</div><div class="seg"><button type="button" class="btn" data-more="-1">${L('One less', 'أنقص واحدة')}</button><button type="button" class="btn" data-more="1">${L('One more', 'أضف واحدة')}</button></div><div class="say"><p><b class="big n ${S.extra.size ? (back ? 'up' : 'dn') : ''}">${pct(v / r.n1 * 100)}</b> ${eq(`${nf(v)} ÷ ${nf(r.n1)}`)}<br>${back ? L(`With ${S.extra.size} more, the rate is back at ${name(0)}’s ${pct(x * 100)}.`, `بعد إضافة ${S.extra.size} عادت النسبة إلى مستوى ${name(0)}: ${pct(x * 100)}.`) : L(`${cap(name(0))} was ${pct(x * 100)}.`, `نسبة ${name(0)} كانت ${pct(x * 100)}.`)}</p></div>` : ''}`; }
    if (S.step === 2) { const l = N.free(c); if (!l.length) html = `<h2>${L('Which cases?', 'أي حالات؟')}</h2><p>${L('With these filters there is only one group.', 'مع هذه الفلاتر توجد مجموعة واحدة فقط.')}</p>`; else { if (!l.includes(S.split)) S.split = l[0]; const { top: big, rest } = many(N.rates(c, S.split), 8); const cell = (a, b) => (b ? `<b class="n">${pct(a / b * 100)}</b>${eq(`${nf(a)} ÷ ${nf(b)}`)}` : `<b>–</b><span class="s">${L('no cases', 'لا توجد حالات')}</span>`);
      html = `<h2>${L('Is it the same in every group?', 'هل هي نفسها في كل مجموعة؟')}</h2><p>${L('The rate of each group, before and now. Look at the number of cases too: a group with few cases jumps easily.', 'نسبة كل مجموعة قبل وبعد. انظر إلى عدد الحالات أيضًا: المجموعة الصغيرة نسبتها تقفز بسهولة.')}</p><div class="seg">${l.map((i) => `<button type="button" data-split="${i}" aria-pressed="${S.split === i}">${esc(splitName(i))}</button>`).join('')}</div>
      <table class="tb"><thead><tr><th></th><th>${short(0)}</th><th>${short(1)}</th></tr></thead><tbody>${big.map((g) => `<tr><th dir="auto">${esc(gname(S.split, g.i))}</th><td>${cell(g.t0, g.n0)}</td><td>${cell(g.t1, g.n1)}</td></tr>`).join('')}</tbody></table>${rest.length ? `<p class="s">${others(rest.length)}</p>` : ''}`; } }
    if (S.step === 3) { const chance = N.chance(r); html = last(`${L(`The rate went from ${pct(x * 100)} to ${pct(y * 100)}, a difference of ${nf(Math.abs(need > 0 ? need : r.t1 - Math.round(x * r.n1)))} cases out of ${nf(r.n1)}.`, `النسبة انتقلت من ${pct(x * 100)} إلى ${pct(y * 100)}، أي ${casesAr(Math.abs(need > 0 ? need : r.t1 - Math.round(x * r.n1)))} من ${nf(r.n1)}.`)} ${chance ? L('With this many cases, a difference of this size can also come from chance, so it is not a trend yet.', 'مع هذا العدد من الحالات، فرق بهذا الحجم قد يحدث بالصدفة، فهو ليس اتجاهًا بعد.') : L('That is more than chance alone would explain.', 'هذا الفرق أكبر مما تفسّره الصدفة وحدها.')}`, dn); }
    const only = N.cards.length < 2; $('main').innerHTML = `<div class="step">${html}${Math.abs(d) < 0.05 && !S.step ? '' : S.step === 3 && only ? nav(4, 3, L('From the start', 'من البداية')) : nav(4, S.step, L('Another number', 'رقم آخر'))}</div>`;
  }

  // ---------------------------------------------------------------- clicks
  function openCard (c) { run++; Object.assign(S, { c, step: -1, path: [], split: 0, even: false, extra: new Set() }); if (c && !c.rate) S.split = N.best(c); draw(); top(); }
  $('main').addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (b.id === 'copy') { const ok = await copyText($('text').textContent.replace(/[\u2066\u2069]/g, '')); b.textContent = ok ? L('Copied', 'تم النسخ') : L('Select the text to copy it', 'حدد النص لنسخه'); setTimeout(() => { if (b.isConnected) b.textContent = L('Copy this sentence', 'انسخ هذه الجملة'); }, 1800); return; }
    if (d.card) return openCard(N.cards.find((c) => c.key === +d.card)); if (d.auto === 'go') return search(); run++;
    if (d.auto) { if (d.auto === 'reset') { S.path = []; S.split = N.best(S.c); } return draw(d.auto === 'reset'); }
    if (d.step) { S.step = +d.step; if (S.c.rate && S.step > 3) return openCard(N.cards.length < 2 ? S.c : null); if (S.step === 4) { S.path = []; S.split = N.best(S.c); } draw(true); return top(); }
    if (d.dot || d.more) { const r = N.rate(S.c); if (d.dot) { const i = +d.dot; if (S.extra.has(i)) S.extra.delete(i); else S.extra.add(i); } else if (d.more === '1') { for (let i = r.t1; i < r.n1; i++) if (!S.extra.has(i)) { S.extra.add(i); break; } } else S.extra.delete([...S.extra].pop()); const y = $('main').scrollTop; draw(); $('main').scrollTop = y; if (d.more) document.querySelector(`[data-more="${d.more}"]`).focus(); return; }
    if ('even' in d) { S.even = !S.even; const y = $('main').scrollTop; draw(); $('main').scrollTop = y; return; }
    if (d.split) S.split = +d.split; else if (d.back) S.path = S.path.slice(0, +d.back); else if (d.go) { S.path = [...S.path, [S.split, +d.go]]; S.split = N.best(S.c, S.path); } else return; draw(true);
  });
  $('all').onclick = () => openCard(null); $('close').onclick = () => tableau.extensions.ui.closeDialog(''); $('lang').onclick = () => { run++; lang = ar() ? 'en' : 'ar'; memory.set('lang', lang); draw(); };
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') tableau.extensions.ui.closeDialog(''); });
  document.documentElement.style.setProperty('--ink', cfg.color); document.documentElement.style.setProperty('--accent', cfg.accent); ExtFonts.use(cfg.fontFamily);
  const asked = N && P.card ? N.cards.find((c) => same(c.name, P.card)) : null; openCard(asked || (N && N.cards.length === 1 && !P.card ? N.cards[0] : null));
})();
