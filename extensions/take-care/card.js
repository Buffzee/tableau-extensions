/* Take Care – Tableau Dashboard Extension
 * A card that picks the valuable customers out of the requests that wait for an answer; a click opens the list.
 * With a second list (requests that ran out of time) the card has two halves, and each opens its own list.
 * It reads one small sheet when the dashboard opens and when that sheet changes. The days left follow the clock.
 */
/* global tableau, TakeCare, TakeCareReader, ExtFonts, ExtMenu */
'use strict';

(function () {
  const $ = (id) => document.getElementById(id); let cfg = null; let load = null; let open = false;
  const dash = () => tableau.extensions.dashboardContent.dashboard; const page = (name) => new URL(name + window.location.search, window.location.href).href;
  const code = (e) => (tableau.ErrorCodes && e && e.errorCode) || ''; const quiet = (e) => !!code(e) && [tableau.ErrorCodes.DialogClosedByUser, tableau.ErrorCodes.DialogAlreadyOpen].includes(code(e));

  async function init () {
    try { await tableau.extensions.initializeAsync({ configure: openFormat }); } catch (e) { cfg = { ...TakeCare.DEFAULTS }; load = { problem: String((e && e.message) || e), stamp: stamp(cfg) }; draw(); return; }
    let sheet = ''; const again = () => { const c = TakeCare.read(tableau); const g = JSON.stringify(c.guide); if (c.dataSheet + g !== sheet) { sheet = c.dataSheet + g; refresh(); } else draw(); };
    try { tableau.extensions.settings.addEventListener(tableau.TableauEventType.SettingsChanged, again); } catch (e) { /* n/a */ }
    $('card').addEventListener('click', () => show('')); $('past').addEventListener('click', () => show('past'));
    ExtMenu.attach(() => [ExtMenu.authoring() && { label: 'Format Extension…', icon: 'format', action: openFormat }]);
    new ResizeObserver(fit).observe($('app')); setInterval(draw, 5 * 60000); again();
  }
  let off = null; let heard = '';
  function listen () {
    try { const w = TakeCareReader.sheetOf(dash(), cfg.dataSheet); if (heard === w.name) return; if (off) off(); off = null; heard = w.name; let t = 0; off = w.addEventListener(tableau.TableauEventType.SummaryDataChanged, () => { clearTimeout(t); t = setTimeout(refresh, 200); }); } catch (e) { heard = ''; }
  }
  const once = (l) => { const ids = new Set(); return l.filter((c) => !ids.has(c.id) && ids.add(c.id)); }; // a dot is a customer, not a request
  // One reading at a time; a change that comes meanwhile is read right after. What was read with older settings is never shown.
  const stamp = (c) => c.dataSheet + JSON.stringify(c.guide); const fresh = () => !!load && load.stamp === stamp(cfg); let reading = null; let next = false;
  const late = () => new Promise((resolve, reject) => { setTimeout(() => reject(new Error('late|')), 30000); });
  function refresh () { next = true; if (!reading) reading = (async () => { while (next) { next = false; await readOnce(); } })().finally(() => { reading = null; }); return reading; }
  async function readOnce () {
    cfg = TakeCare.read(tableau); draw(); listen(); let got; const s = stamp(cfg);
    try { got = await Promise.race([TakeCareReader.read(dash(), cfg, TakeCare.guideOf(cfg)), late()]); } catch (e) { got = { problem: String((e && e.message) || e) }; }
    load = { ...got, stamp: s }; draw();
  }

  function draw () {
    cfg = TakeCare.read(tableau); const b = $('card'); const p = $('past'); const ar = cfg.firstLang === 'ar' && cfg.langs !== 'en' || cfg.langs === 'ar'; const L = (e, a) => (ar ? a : e); const W = TakeCare.words(ar); const guide = TakeCare.guideOf(cfg);
    document.documentElement.lang = ar ? 'ar' : 'en'; document.documentElement.dir = ar ? 'rtl' : 'ltr'; b.style.setProperty('--accent', cfg.accent); b.title = cfg.hint; b.hidden = false; $('title').textContent = cfg.title; $('see').hidden = !cfg.button; $('see').textContent = L('See who', 'مَن هم؟');
    ExtFonts.use(cfg.fontFamily, fit); $('dots').hidden = true; let head; let line = ''; let two = false; $('line').hidden = false;
    if (!fresh()) { b.className = 'calm'; head = L('Looking at the waiting requests…', 'نراجع الطلبات المنتظرة…'); $('see').hidden = true; } else if (load.problem) { b.className = 'off'; const none = guide === window.TAKE_CARE_SAMPLE && load.problem.startsWith('column|'); head = none ? L('Paste your style code', 'الصق الـ style code') : L('The list needs a fix', 'القائمة تحتاج إلى ضبط'); line = none ? L('Right-click → Format Extension → Data', 'زر أيمن ← Format Extension ← Data') : L('Click to see what is missing', 'اضغط لترى ما الناقص'); $('see').hidden = true; } else {
      const m = TakeCare.sort(load.cases, guide); const n = TakeCare.people(m.list); b.className = n ? cfg.look : 'calm'; const x = TakeCare.people(m.list.filter((c) => c.group === 0)); const y = n - x; two = !!(cfg.pastHalf && load.hasPast);
      head = n ? L(`${W.who(n)} waiting`, `${W.who(n)} في الانتظار`) : L('No valuable customer is waiting', 'لا أحد من كبار العملاء في الانتظار');
      const first = m.live.find((c) => c.group >= 0); const now = TakeCare.people(m.list.filter((c) => c.days !== null && c.days < 1));
      line = !m.live.length ? L('No request is waiting now', 'لا يوجد طلب منتظر الآن') : !n ? L(`${W.asks(m.live.length)} checked`, `راجعنا ${W.asks(m.live.length)}`) : n === 1 ? W.left(first) : now ? L(`${now} of them ${now === 1 ? 'has' : 'have'} less than a day left`, `${now === 1 ? 'أحدهم باقٍ له' : `${W.iso(now)} منهم باقٍ لهم`} أقل من يوم`) : first.days === null ? '' : L(`The first one has ${W.days(first.days)} left`, `أولهم باقٍ له ${W.days(first.days)}`);
      if (n && cfg.split && x && y && !two) line = `${W.pick(guide.groups[0])} ${W.iso(x)} · ${W.pick(guide.groups[1])} ${W.iso(y)}${line ? '\n' + line : ''}`;
      $('dots').hidden = two || !cfg.dots || !n || m.live.length > 80; $('dots').replaceChildren(...once([...m.list, ...m.rest]).map((c) => Object.assign(document.createElement('i'), { className: c.group === 0 ? 'a' : c.group === 1 ? 'b' : '' })));
      if (two) {
        const k = TakeCare.people(m.past.list); const days = Math.round(+guide.past.days) || 30;
        head = big(n, L(`valuable customer${n === 1 ? '' : 's'} waiting now`, 'من كبار العملاء في الانتظار الآن'), W);
        p.className = k ? cfg.look : 'calm'; p.title = L('Valuable customers whose request ran out of time', 'كبار عملاء انتهى طلبهم دون قرار'); $('ptitle').textContent = cfg.pastTitle; $('psee').hidden = !cfg.button; $('psee').textContent = $('see').textContent;
        $('phead').replaceChildren(...big(k, L(`valuable customer${k === 1 ? '' : 's'} whose request expired`, 'من كبار العملاء انتهى طلبهم'), W));
        $('pline').textContent = L(`In the last ${W.days(days)}`, `خلال آخر ${W.days(days)}`);
      }
    }
    $('app').classList.toggle('two', two); p.hidden = !two;
    $('head').replaceChildren(...[].concat(head)); $('line').replaceChildren(...line.split('\n').flatMap((t, i) => (i ? [document.createElement('br'), t] : [t]))); fit();
  }
  // a large number with a few words beside it
  const big = (n, words, W) => [Object.assign(document.createElement('span'), { className: 'num', textContent: W.iso(n) }), Object.assign(document.createElement('span'), { className: 'lab', textContent: words })];
  // everything is in em: one size for the whole card, as large as fits
  function fit () {
    const b = $('card'); if (!cfg || b.hidden) return; const two = !$('past').hidden; const cards = two ? [b, $('past')] : [b]; const n = $('dots').children.length; const big = $('dots').querySelectorAll('.a,.b').length;
    let f = +cfg.textSize || Math.max(10, Math.min(30, two ? Math.min(b.clientWidth / 14.5, b.clientHeight / 8.6) : Math.min(b.clientWidth / 24, b.clientHeight / 7.4)));
    const wide = (el) => [...el.children].some((c) => c.scrollWidth > c.clientWidth + 1); // a long line may wrap, the title may not
    for (;;) { cards.forEach((el) => { el.style.fontSize = f + 'px'; }); const room = b.clientWidth / f - 2; const need = big * 1.1 + (n - big) * 0.6 + (n - 1) * 0.3; b.style.setProperty('--s', Math.min(1, room / need)); if (cards.every((el) => el.scrollHeight <= el.clientHeight + 1 && !wide(el)) || f <= 9) break; f -= 0.5; }
  }

  async function show (view) {
    if (open) return; open = true; cfg = TakeCare.read(tableau); if (!fresh() || String(load.problem).startsWith('late|')) await refresh(); const o = { ...TakeCare.SIZES[cfg.windowSize] || TakeCare.SIZES.large }; if (tableau.DialogStyle) o.dialogStyle = tableau.DialogStyle.Modal; // on the page itself, so no pop-up window has to be allowed
    try { await tableau.extensions.ui.displayDialogAsync(page('window.html'), JSON.stringify({ ...load, open: view }), o); } catch (e) { if (!quiet(e)) console.error(e); } open = false;
  }
  async function openFormat () {
    let sheets = []; try { sheets = dash().worksheets.map((w) => w.name); } catch (e) { /* typed by hand */ }
    try { await tableau.extensions.ui.displayDialogAsync(page('format.html'), JSON.stringify({ defaults: TakeCare.DEFAULTS, ctx: { sheets } }), { width: 620, height: 700 }); } catch (e) { if (!quiet(e)) console.error(e); }
    refresh();
  }
  init();
})();
