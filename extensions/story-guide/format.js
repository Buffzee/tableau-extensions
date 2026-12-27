/* Format Extension dialog for the Story Guide. The common parts are in shared/format-dialog.js */
/* global FormatDialog, StoryScenes, StoryNumbers, StorySample, StoryViewer */
'use strict';

(function () {
  const { esc, SVG } = FormatDialog; const $ = (id) => document.getElementById(id); const form = $('form'); const ORDER = StoryScenes.ORDER; let at = { id: 'hello', lang: 'en' };
  const tile = (bg, ring, dot) => `linear-gradient(${dot},${dot}) 7px 50%/12px 12px no-repeat ${bg};box-shadow:inset 0 0 0 1.5px ${ring};border-radius:99px`;
  const fd = FormatDialog.start({
    prefix: 'SG1', name: 'Story Guide', nums: ['textSize'],
    looks: [
      { name: 'Navy', text: 'Stands out', pv: tile('#1f2a44', '#1f2a44', '#e8503a'), set: { look: 'solid', color: '#1f2a44', accent: '#e8503a' } },
      { name: 'Coral', text: 'The strongest', pv: tile('#e8503a', '#e8503a', '#1f2a44'), set: { look: 'solid', color: '#e8503a', accent: '#1f2a44' } },
      { name: 'Outline', text: 'White, with a line', pv: tile('#fff', '#1f2a44', '#e8503a'), set: { look: 'outline', color: '#1f2a44', accent: '#e8503a' } },
      { name: 'Soft', text: 'Quiet', pv: tile('#e4e6ea', '#e4e6ea', '#e8503a'), set: { look: 'soft', color: '#1f2a44', accent: '#e8503a' } }
    ],
    refresh: (cfg) => { $('firstField').hidden = cfg.langs !== 'both'; $('liveFields').hidden = !cfg.liveSheet; now(); who(); },
    fill: () => draw()
  });
  const story = () => StoryScenes.greeted(fd.cfg.story.text ? fd.cfg.story : StorySample);
  const own = () => { fd.cfg.story = JSON.parse(JSON.stringify(story())); return fd.cfg.story; }; // the first change makes the sample yours
  const chosen = () => (fd.cfg.chapters.length ? fd.cfg.chapters : ORDER);

  function draw () {
    const s = story(); const langs = Object.keys(s.text); if (!langs.includes(at.lang)) at.lang = langs[0]; const T = s.text[langs.includes('en') ? 'en' : langs[0]].chapters; const names = s.names || {}; const shown = StoryScenes.named(s, { en: fd.cfg.heroEn, ar: fd.cfg.heroAr }, fd.ctx.numbers, fd.ctx.viewer).text[langs.includes('en') ? 'en' : langs[0]].chapters;
    $('which').innerHTML = fd.cfg.story.text ? 'This dashboard has <b>its own story</b>.' : 'This is the <b>sample story</b>. To bring in your own, open <b>Presets → Paste style code</b>, or change the words under <b>Words</b>.';
    form.elements.heroEn.placeholder = names.en || ''; form.elements.heroAr.placeholder = names.ar || '';
    const sheets = [...(fd.ctx.sheets || [])]; const w = fd.cfg.liveSheet; if (w && !sheets.some((n) => FormatDialog.same(n, w))) sheets.push(w);
    $('liveSheet').innerHTML = `<option value="">The story itself (they stay the same)</option>${sheets.map((n) => `<option ${w && FormatDialog.same(n, w) ? 'selected' : ''}>${esc(n)}</option>`).join('')}`;
    const v = fd.cfg.viewerFrom; const vs = v === 'sheet' ? fd.cfg.viewerSheet : ''; const all = [...(fd.ctx.sheets || [])]; if (vs && !all.some((n) => FormatDialog.same(n, vs))) all.push(vs);
    $('viewerSheet').innerHTML = `<option value="numbers">The sheet of the numbers</option><option value="none" ${v === 'none' ? 'selected' : ''}>Nowhere: welcome without a name</option>${all.map((n) => `<option value="sheet:${esc(n)}" ${vs && FormatDialog.same(n, vs) ? 'selected' : ''}>${esc(n)}</option>`).join('')}`;
    $('chapters').innerHTML = ORDER.filter((id) => T[id]).map((id) => `<label class="fx-check"><input type="checkbox" data-chapter="${id}" ${chosen().includes(id) ? 'checked' : ''}> ${esc(T[id].short)} <small>${esc(shown[id].title)}</small></label>`).join('');
    $('pickChapter').innerHTML = ORDER.filter((id) => T[id]).map((id) => `<option value="${id}" ${id === at.id ? 'selected' : ''}>${esc(T[id].short)}</option>`).join('');
    $('pickLang').innerHTML = langs.map((l) => `<option value="${l}" ${l === at.lang ? 'selected' : ''}>${esc(s.text[l].name || l)}</option>`).join(''); fields();
  }
  // what the sheet gave when this window opened
  let first = null;
  function now () {
    const c = fd.cfg; const x = fd.ctx; const mine = [c.liveSheet, c.livePart, c.liveValue].join('\n'); if (first === null) first = mine; const t = (n) => { const k = StoryNumbers.tokens(n, 'en'); return `${k.total}${n.part ? `, of which ${k.part} apart` : ''}, from ${k.from} to ${k.to}`; };
    $('liveNow').textContent = !c.liveSheet ? 'The numbers written in the story are used. They do not change.' : mine !== first ? 'Press OK, then open the story: it reads the sheet every time. The date in the picture shows how new the numbers are.' : x.numbers ? `Read just now: ${t(x.numbers)}.` : `Not read: ${x.problem || 'unknown reason'}. The story uses the numbers written in it.`;
  }
  let asked = null;
  function who () {
    const c = fd.cfg; const x = fd.ctx; const mine = [c.viewerFrom, c.viewerSheet, c.viewerField, c.viewerShow, c.liveSheet, chosen().includes('hello')].join('\n'); if (asked === null) asked = mine; const field = c.viewerField || StoryViewer.FIELD;
    form.querySelectorAll('.viewer').forEach((e) => { e.hidden = c.viewerFrom === 'none'; });
    $('viewerNow').textContent = !chosen().includes('hello') ? 'The welcome is switched off under Chapters.' : c.viewerFrom === 'none' ? 'The story starts with "Welcome!" alone.' : c.viewerFrom === 'numbers' && !c.liveSheet ? 'No sheet is chosen under Numbers in the story, so the story starts with "Welcome!" alone.' : mine !== asked ? 'Press OK, then open the story: it reads the name every time.' : x.viewer ? `Read just now: ${x.viewer}. Everybody sees their own name.` : `No name: ${x.noName || 'unknown reason'}. The story starts with "Welcome!" alone. The sheet needs a calculation called ${field}, with FULLNAME() in it.`;
  }
  // every text of a chapter: its title and text, the texts in its picture, and the two lists
  const leaves = (o, path) => (typeof o === 'string' ? [[path, o]] : o && typeof o === 'object' ? Object.keys(o).flatMap((k) => leaves(o[k], [...path, k])) : []);
  const input = (path, v, label, long) => `<label class="fx-field">${label}${long ? `<textarea rows="3" dir="auto" data-path="${esc(JSON.stringify(path))}">${esc(v)}</textarea>` : `<input type="text" dir="auto" data-path="${esc(JSON.stringify(path))}" value="${esc(v)}">`}</label>`;
  function fields () {
    const S = story().text[at.lang]; const c = S.chapters[at.id]; const base = ['chapters', at.id]; let h = '';
    if (at.id !== 'tour') h += input([...base, 'title'], c.title, 'Title', false) + input([...base, 'text'], c.text, 'Text', true); h += input([...base, 'short'], c.short, 'Name in the bar at the bottom', false);
    if (at.id === 'tour' || at.id === 'words') h += S[at.id].map((x, i) => `<div class="it"><div class="it-head"><span class="grow"><input type="text" dir="auto" data-path="${esc(JSON.stringify([at.id, i, 0]))}" value="${esc(x[0])}" aria-label="${at.id === 'tour' ? 'Title' : 'Word'}"></span>${at.id === 'words' ? `<button type="button" class="sq" data-drop="${i}" aria-label="Remove this word">${SVG.bin}</button>` : ''}</div><div class="it-body"><textarea rows="2" dir="auto" data-path="${esc(JSON.stringify([at.id, i, 1]))}" aria-label="Text">${esc(x[1])}</textarea></div></div>`).join('') + (at.id === 'words' ? '<button type="button" class="fx-btn ghost add" data-more="1">+ Word</button>' : '');
    else { const l = [...leaves(S[at.id], [at.id]), ...leaves(c.ruler, [...base, 'ruler'])]; if (l.length) h += `<p class="lab">In the picture</p><div class="fx-grid">${l.map(([p, v]) => input(p, v, '', false)).join('')}</div>`; }
    $('fields').innerHTML = h;
  }
  form.addEventListener('input', (e) => {
    const el = e.target; if (el.id === 'liveSheet') { fd.cfg.liveSheet = el.value; $('liveFields').hidden = !el.value; now(); who(); fd.schedule(); return; }
    if (el.id === 'viewerSheet') { const s = el.value.startsWith('sheet:'); fd.cfg.viewerFrom = s ? 'sheet' : el.value; fd.cfg.viewerSheet = s ? el.value.slice(6) : ''; who(); fd.schedule(); return; }
    if (el.dataset.path) { let o = own().text[at.lang]; const p = JSON.parse(el.dataset.path); p.slice(0, -1).forEach((k) => { o = o[k]; }); o[p[p.length - 1]] = el.value; fd.schedule(); } else if (el.dataset.chapter) {
      const l = [...form.querySelectorAll('[data-chapter]:checked')].map((x) => x.dataset.chapter); if (!l.length) { el.checked = true; return; } fd.cfg.chapters = l.length === form.querySelectorAll('[data-chapter]').length ? [] : l; who(); fd.schedule();
    } else if (el.id === 'pickChapter') { at.id = el.value; fields(); } else if (el.id === 'pickLang') { at.lang = el.value; fields(); }
  });
  form.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; if (b.dataset.tab === 'story') { draw(); return; }
    if (b.dataset.drop) own().text[at.lang].words.splice(+b.dataset.drop, 1); else if (b.dataset.more) own().text[at.lang].words.push(['', '']); else return; fields(); fd.schedule();
  });
})();
