/* Plays a story: StoryPlayer(element, { story, names, numbers, viewer, chapters, lang, langs, onLang, onClose }) → { start(chapter), show(chapter, second), close() } */
/* global StoryScenes */
(function () {
  'use strict';
  const UI = {
    en: { close: 'Close the story', play: 'Play', pause: 'Pause', back: 'Back', name: 'English' },
    ar: { close: 'إغلاق الحكاية', play: 'تشغيل', pause: 'إيقاف مؤقت', back: 'السابق', name: 'العربية' }
  };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;

  window.StoryPlayer = function (host, opt) {
    const story = StoryScenes.named(opt.story, opt.names, opt.numbers, opt.viewer); const langs = (opt.langs || Object.keys(story.text)).filter((l) => story.text[l]); let lang = langs.includes(opt.lang) ? opt.lang : langs[0];
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; const order = (opt.chapters && opt.chapters.length ? StoryScenes.ORDER.filter((id) => opt.chapters.includes(id)) : StoryScenes.ORDER);
    let S; let kit; let cur = -1; let t = 0; let playing = false; let last = 0; let raf = 0; let q = null; let st = {}; let held = false;
    const $ = (s) => host.querySelector(s); const def = () => kit.scenes[order[cur]]; const ui = () => UI[lang] || UI.en;
    host.classList.add('sp'); host.tabIndex = -1;
    host.innerHTML = `<div class="sky"></div><div class="cap" aria-live="polite"><h2></h2><p></p></div>
      <div class="corner"><button type="button" class="lang" id="spLang"></button><button type="button" class="x" id="spClose">${svg('<path d="M6 6 18 18M18 6 6 18"/>')}</button></div>
      <div class="stage"></div><div class="words" hidden></div>
      <div class="foot"><label class="sl" hidden><span></span><input id="spAmount" type="range" min="283" max="1000" step="1"></label>
      <div class="ctl"><button type="button" id="spPlay"></button><button type="button" id="spBack">${svg('<path d="M15 5 8 12l7 7"/>')}</button><nav></nav><button type="button" id="spNext" class="next"></button></div></div>`;

    function speak (l) { // everything on the page that has words
      lang = l; S = story.text[l]; kit = StoryScenes.make(story, l); host.lang = l; host.dir = S.dir || 'ltr';
      const other = langs[(langs.indexOf(l) + 1) % langs.length]; const b = $('#spLang'); b.hidden = langs.length < 2; b.textContent = story.text[other].name || (UI[other] || UI.en).name; b.lang = other;
      $('#spClose').setAttribute('aria-label', ui().close); $('#spBack').setAttribute('aria-label', ui().back);
      const T = S.chapters; $('nav').innerHTML = order.map((id, i) => (id === 'hello' ? '' : `<button type="button" data-i="${i}" title="${esc(T[id].title)}" aria-label="${esc(T[id].title)}"><i><b></b></i><span>${esc(T[id].short)}</span></button>`)).join(''); // the greeting is no step of the story
      $('.words').innerHTML = `<dl>${(S.words || []).map(([a, d]) => `<div><dt>${esc(a)}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl>`;
      $('.sl span').textContent = S.tiers ? S.tiers.slider : '';
    }
    const caption = (c) => { const e = $('.cap'); e.querySelector('h2').textContent = c.title; e.querySelector('p').textContent = c.text; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; };
    // q.name(...) moves a named part; q.name.op / .set / .text / .raw change it
    function parts (root) {
      const o = { root };
      root.querySelectorAll('[data-k]').forEach((e) => {
        const f = (kind, a, b, c, d) => e.setAttribute('transform', kind === 'translate' ? `translate(${a} ${b})${c === undefined ? '' : ` scale(${c})`}` : kind === 'scale' ? `scale(${a})` : kind === 'rotate' ? `rotate(${a})` : `translate(${a} ${b}) scale(${c} ${d === undefined ? c : d}) translate(${-a} ${-b})`);
        f.op = (v) => e.setAttribute('opacity', v); f.set = (k, v) => e.setAttribute(k, v); f.text = (v) => { if (e.textContent !== String(v)) e.textContent = v; }; f.raw = (v) => e.setAttribute('transform', v); o[e.dataset.k] = f;
      });
      return o;
    }
    function paint () {
      const d = def(); d.tick(t, q, st); if (d.slider) $('#spAmount').value = Math.sqrt(st.shown / st.top) * 1000;
      $('nav').querySelectorAll('button').forEach((b) => { const i = +b.dataset.i; b.querySelector('b').style.width = (i < cur ? 100 : i > cur ? 0 : d.html ? 100 : (t / d.dur) * 100) + '%'; b.classList.toggle('on', i === cur); if (i === cur) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    }
    function setPlay (v) {
      playing = v && !calm && !def().html; const b = $('#spPlay'); b.innerHTML = playing ? svg('<path d="M8 5v14M16 5v14"/>') : svg('<path d="M8 5l11 7-11 7Z" fill="currentColor"/>'); b.setAttribute('aria-label', playing ? ui().pause : ui().play); b.disabled = calm || !!def().html;
      last = 0; cancelAnimationFrame(raf); if (playing || held) raf = requestAnimationFrame(loop);
    }
    function loop (now) {
      if (last && playing) t += Math.min(0.1, (now - last) / 1000); last = now; const d = def();
      if (playing && t >= d.dur) { if (cur < order.length - 1) { go(cur + 1); return; } t = d.dur; }
      paint(); if (playing || held) raf = requestAnimationFrame(loop);
    }
    function fit () { const w = host.clientWidth; host.classList.toggle('slim', w < 760); host.querySelectorAll('.stage svg').forEach((s) => s.setAttribute('viewBox', w < 760 ? '225 40 750 480' : s.dataset.view)); }
    function go (i, o = {}) {
      i = Math.max(0, Math.min(order.length - 1, i)); const dir = (i >= cur ? 1 : -1) * (S.dir === 'rtl' ? -1 : 1); const stage = $('.stage');
      [...stage.children].forEach((e) => { if (o.first || e.classList.contains('gone')) { e.remove(); return; } e.classList.add('gone'); e.style.setProperty('--to', -dir * 105 + '%'); setTimeout(() => e.remove(), 700); });
      cur = i; const d = def(); const id = order[i]; const T = S.chapters[id]; const art = kit.art(id); st = { value: null, first: true, still: calm, caption };
      host.style.setProperty('--sky', d.sky); host.classList.toggle('dark', !!d.dark); host.classList.toggle('list', !!d.html); host.classList.toggle('hello', id === 'hello');
      const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); el.setAttribute('role', 'img'); el.setAttribute('aria-label', T.title); el.setAttribute('preserveAspectRatio', 'xMidYMax meet'); el.dataset.view = art.view; el.innerHTML = art.html; if (o.first) el.style.animation = 'none'; else el.style.setProperty('--from', dir * 105 + '%'); stage.appendChild(el);
      q = parts(el); t = o.at !== undefined ? Math.min(o.at, d.dur) : calm ? d.still : 0; held = false; if (!d.stops) caption(T);
      $('.words').hidden = !d.html; $('.words').scrollTop = 0; $('.sl').hidden = !d.slider; $('#spBack').disabled = i === 0; $('#spNext').textContent = i === order.length - 1 ? S.done : S.next; fit(); paint(); setPlay(o.play !== undefined ? o.play : true);
    }
    const stopNow = () => Math.min(def().stops - 1, Math.floor(t / (def().dur / def().stops)));
    function jump (n) { const d = def(); t = n * (d.dur / d.stops) + 0.01; paint(); if (!playing) { t += 0.6; paint(); } }
    function next () { const d = def(); if (d.stops && stopNow() < d.stops - 1) jump(stopNow() + 1); else if (cur === order.length - 1) close(); else go(cur + 1); }
    function prev () { if (def().stops && stopNow() > 0) jump(stopNow() - 1); else if (cur > 0) go(cur - 1); }
    function close () { held = false; setPlay(false); cancelAnimationFrame(raf); if (opt.onClose) opt.onClose(); }

    $('#spClose').onclick = close; $('#spNext').onclick = next; $('#spBack').onclick = prev;
    $('#spLang').onclick = () => { const at = t; const was = playing; speak(langs[(langs.indexOf(lang) + 1) % langs.length]); go(cur, { first: true, at, play: was }); if (opt.onLang) opt.onLang(lang); };
    $('#spPlay').onclick = () => { if (st.value !== null) { st.value = null; held = false; t = 0; st.first = true; } setPlay(!playing); };
    $('nav').onclick = (e) => { const b = e.target.closest('button'); if (b) go(+b.dataset.i); };
    host.addEventListener('click', (e) => { if (order[cur] === 'hello' && !e.target.closest('button')) next(); });
    $('.stage').onclick = (e) => { const b = e.target.closest('[data-stop]'); if (b && def().stops) { setPlay(false); jump(+b.dataset.stop); } };
    $('#spAmount').oninput = (e) => { st.value = (e.target.value / 1000) ** 2 * st.top; if (calm) { paint(); return; } held = true; setPlay(false); };
    host.addEventListener('keydown', (e) => {
      if (e.target.id === 'spAmount' && e.key !== 'Escape') return; const fwd = S.dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight'; const bwd = S.dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
      if (e.key === fwd) next(); else if (e.key === bwd) prev(); else if (e.key === 'Escape') close(); else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); $('#spPlay').click(); }
    });
    new ResizeObserver(fit).observe(host); speak(lang);
    return { start: (i = 0) => { cur = -1; go(i, { first: true }); host.focus({ preventScroll: true }); }, show: (i, at, l) => { if (l && l !== lang) speak(l); go(i, { first: true, at, play: false }); }, close, get chapter () { return order[cur]; } };
  };
})();
