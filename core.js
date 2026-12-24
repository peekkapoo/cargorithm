/* Shared parts: saving, text markup, charts, controls, questions, code exercises. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const fmt = (x, d = 0) => (Object.is(Math.round(x * 10 ** d), -0) ? 0 : x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }).replace('-', '−');
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };

const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/* ---------- Saving: this browser at once, the claude.ai account when it is there. Each entry is [value, time]; the newer one wins. ---------- */
const Save = (() => { let d = {}, doc = null, shared = null, timer = 0; try { d = JSON.parse(localStorage.getItem('upstream-v1')) || {}; } catch {}
  // On 24 December 2026 day 3 of S2 was split into days 3 and 4. Whoever had finished the old day has finished both.
  const mend = () => { const a = d['day.s2.2']; if (a?.[0] && a[1] < Date.UTC(2026, 11, 24, 9, 55) && !d['day.s2.3']) d['day.s2.3'] = [1, a[1]]; }; mend();
  const local = () => { try { localStorage.setItem('upstream-v1', JSON.stringify(d)); } catch {} };
  const push = () => { clearTimeout(timer); if (doc) timer = setTimeout(() => doc.set({ d: JSON.stringify(d) }).catch(() => {}), 1200); };
  (async () => { try { const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]), id = db && user && await user.id(); if (!id) return; const ref = db.collection('data/users/' + id).doc('progress'), snap = await ref.get();
    if (snap.exists) { const o = JSON.parse(snap.data().d || '{}'); for (const k in o) if (!d[k] || o[k][1] > d[k][1]) d[k] = o[k]; mend(); local(); } else if (snap.metadata?.fromCache) return;
    doc = ref; shared = db.collection('feedback'); push(); document.dispatchEvent(new Event('saved-loaded')); } catch {} })();
  const STUDY = /^(day|read|quiz|ask|drill|run|code|pass|rev|entry|report|essay)\b/;
  return { get: (k, v = null) => d[k] ? d[k][0] : v, set(k, v) { d[k] = [v, Date.now()]; if (STUDY.test(k)) d['log.' + ymd(new Date())] = [1, Date.now()]; local(); push(); },
    /* Days with study: the log, and for older progress the time at which each entry was saved. */
    dates: () => new Set(Object.keys(d).flatMap(k => k.startsWith('log.') ? [k.slice(4)] : STUDY.test(k) && d[k][1] > 1e12 ? [ymd(new Date(d[k][1]))] : [])), keys: p => Object.keys(d).filter(k => k.startsWith(p)),
    async feedback(where, v) { this.set('fb.' + where, v); if (!shared) return false; try { await shared.doc(where).set({ where, ...v, at: new Date().toISOString() }); return true; } catch { return false; } } }; })();

/* ---------- Text: $maths$, [[term::plain meaning]], {{source,source}} ---------- */
const Lessons = {}, Sources = {};
const tex = (s, display) => katex.renderToString(s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/(\d),(?=\d{3}(?!\d))/g, '$1{,}'), { displayMode: display, throwOnError: false, strict: 'ignore' });
let cites = [];
const text = s => s.replace(/\$\$([\s\S]+?)\$\$/g, (_, m) => `<div class="eq">${tex(m, true)}</div>`).replace(/\$([^$\n]+?)\$/g, (_, m) => tex(m)).replace(/\[\[(.+?)::(.+?)\]\]/g, (_, a, b) => `<button type="button" class="t" data-tip="${esc(b)}" data-head="${esc(a)}">${a}</button>`)
  .replace(/ ?\{\{(.+?)\}\}/g, (_, a) => a.split(',').map(k => { if (!cites.includes(k)) cites.push(k); return `<button type="button" class="c" data-src="${k}" aria-label="Source ${cites.indexOf(k) + 1}">${cites.indexOf(k) + 1}</button>`; }).join(''));
const LENS = { math: ['Mathematics', '<path d="M18 7V4H5l8 8-8 8h13v-3"/>'], sc: ['Supply chain', '<path d="M3 17V8l5 3V8l5 3V8l8 5v8H3z"/>'], data: ['Data', '<path d="M4 20V11M10 20V4M16 20v-6M22 20V8"/>'], tech: ['Technology', '<path d="M8 6l-6 6 6 6M16 6l6 6-6 6"/>'] };
const lens = k => `<svg class="lens l-${k}" viewBox="0 0 24 24" role="img" aria-label="${LENS[k][0]}">${LENS[k][1]}</svg>`;

const link = s => s.url || 'https://doi.org/' + s.doi;

/* ---------- Popover for terms and sources ---------- */
{ const pop = $('#pop'); let by = null, t = 0; const hide = () => { by = null; pop.classList.remove('on'); };
  const show = b => { by = b; const s = Sources[b.dataset.src]; pop.innerHTML = s ? `<b>${esc(s.who)} (${s.year})</b><p>${esc(s.title)}. <i>${esc(s.where)}</i>.</p><p><a href="${link(s)}" target="_blank" rel="noopener">Open the source</a></p>` : `<b>${b.dataset.head}</b><p>${b.dataset.tip}</p>`;
    const r = b.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight; pop.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - w / 2)) + 'px'; pop.style.top = (r.bottom + h + 14 > innerHeight ? r.top - h - 8 : r.bottom + 8) + 'px'; pop.classList.add('on'); };
  addEventListener('click', e => { const b = e.target.closest('.t,.c'); if (b) by === b && e.detail && !matchMedia('(hover:hover)').matches ? hide() : show(b); else if (!pop.contains(e.target)) hide(); });
  addEventListener('pointerover', e => { if (e.pointerType === 'touch') return; const b = e.target.closest?.('.t,.c'); clearTimeout(t); if (b) t = setTimeout(show, 140, b); else if (by && !pop.contains(e.target)) t = setTimeout(hide, 260); });
  addEventListener('keydown', e => e.key === 'Escape' && hide()); addEventListener('scroll', () => by && hide(), { passive: true }); }

/* ---------- Charts and controls ---------- */
let cleanup = [];
// draw(w) returns the inside of an svg of width w. Redraws when the width changes; returns a function that redraws now.
const plot = (box, h, draw, label = '', still = false) => { const host = el('<div></div>'); box.append(host); let w = 0; const go = () => { const v = host.clientWidth, same = v === w; w = v; if (!w) return; const html = `<svg class="plot" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">${draw(w)}</svg>`; if (same && !still) glide(host, html); else host.innerHTML = html; };
  const ro = new ResizeObserver(() => host.clientWidth !== w && go()); ro.observe(host); cleanup.push(() => ro.disconnect()); go(); go.host = host; return go; };
const line = pts => 'M' + pts.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L');
const range = (label, { min, max, step = 1, value, show = v => v }, on) => { const id = 'r' + Math.random().toString(36).slice(2, 8), d = el(`<div class="rng"><label for="${id}"><span>${label}</span><output></output></label><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${value}"></div>`), i = $('input', d);
  const paint = () => { $('output', d).textContent = show(+i.value); i.style.setProperty('--p', (i.value - min) / (max - min) * 100 + '%'); }; i.oninput = () => { paint(); Motion.fast = true; on(+i.value); Motion.fast = false; }; d.set = v => { i.value = v; paint(); }; paint(); return d; };
const seg = (label, opts, value, on) => { const d = el(`<div class="seg" role="group" aria-label="${label}">${opts.map(([k, n]) => `<button type="button" data-k="${k}" aria-pressed="${k === value}">${n}</button>`).join('')}</div>`); d.onclick = e => { const b = e.target.closest('button'); if (!b) return; $$('button', d).forEach(x => x.setAttribute('aria-pressed', x === b)); on(b.dataset.k); }; return d; };
const nums = a => `<div class="nums">${a.map(([v, n, c = '']) => `<div class="${c}"><b>${v}</b>${n}</div>`).join('')}</div>`;
const hbars = (rows, max, d = 0, unit = '') => rows.map(([n, v, c = '', k = n]) => `<div class="hbar ${c}" data-m="${esc(k)}"><span>${n}</span><i data-w="${esc(k)}" style="width:${v / max * 100}%"></i><b>${fmt(v, d)}${unit}</b></div>`).join('');
const legend = a => el(`<div class="legend">${a.map(([n, c]) => `<span><i style="background:${c}"></i>${n}</span>`).join('')}</div>`);
const figure = (box, title, lead) => { box.className = 'fig'; box.append(el(`<h3>${title}</h3>`)); if (lead) box.append(el(`<p>${lead}</p>`)); return box; };
const controls = (box, ...c) => { const d = el('<div class="ctl"></div>'); d.append(...c); box.append(d); return d; };

/* Reads 1,200 and 1200 and 3/4 and 12.5% and 0,75 */
const readNum = s => { s = s.trim().replace(/−/g, '-').replace(/[\s%]/g, ''); if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, ''); s = s.replace(',', '.'); const f = s.match(/^(-?[\d.]+)\/([\d.]+)$/); return f ? f[1] / f[2] : /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? +s : NaN; };
/* The first try is stored under key + '.f' (1 right, 0 wrong), so that a check can be scored honestly. */
const first = (key, ok) => { if (Save.get(key + '.f') === null) { Save.set(key + '.f', ok ? 1 : 0); document.dispatchEvent(new Event('answered')); } };

/* ---------- Questions: a wrong answer gives a reason and a hint, never the solution at once ---------- */
const question = (box, q, key) => { box.className = 'ask'; let tries = 0; const saved = Save.get(key);
  const back = (ok, t, live) => { let b = $('.back', box); if (!b) box.append(b = el('<p class="back" role="status"></p>')); const put = () => { b.className = 'back' + (ok ? '' : ' no'); b.innerHTML = `${ok ? tick(live) : ''}<b>${ok ? 'Yes.' : 'Not yet.'}</b> ${text(t)}`; }; live ? grow(b, put) : put(); };
  if (q.num !== undefined) { box.innerHTML = `<p>${text(q.q)}</p><form><input inputmode="decimal" autocomplete="off" aria-label="Your answer"><button class="go">Check</button><button type="button" class="plain" hidden>Show the working</button></form>`; const i = $('input', box), more = $('.plain', box);
    $('form', box).onsubmit = e => { e.preventDefault(); const v = readNum(i.value); if (!Number.isFinite(v)) return i.focus(); const ok = Math.abs(v - q.num) <= q.tol; first(key, ok); if (ok) { Save.set(key, v); back(true, q.why, true); } else { tries++; shake(i); back(false, q.hint, true); more.hidden = tries < 2; } }; more.onclick = () => back(false, q.why, true); if (saved !== null) { i.value = saved; back(true, q.why); } return; }
  const mix = dice([...q.q].reduce((h, c) => h * 31 + c.charCodeAt() | 0, 7)), order = q.opts.map((_, i) => [mix.int(0, 1e6), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  box.innerHTML = `<p>${text(q.q)}</p><div class="opts">${order.map(i => `<button type="button" data-i="${i}"><span>${text(q.opts[i][0])}</span></button>`).join('')}</div>`;
  const pick = (i, live) => { const b = $(`[data-i="${i}"]`, box), ok = i === 0; b.classList.add(ok ? 'yes' : 'no'); if (ok) $$('.opts button', box).forEach(x => x.disabled = true); else { b.disabled = true; if (live) shake(b); } back(ok, q.opts[i][1], live); };
  $('.opts', box).onclick = e => { const b = e.target.closest('button'); if (!b) return; first(key, b.dataset.i === '0'); pick(+b.dataset.i, true); if (b.dataset.i === '0') Save.set(key, 1); }; if (saved) pick(0); };

/* ---------- Written answers. Write first, then compare with a strong answer and tick what you really had. x = { q, min, points: [..], answer } ---------- */
const essay = (box, x, key) => { box.className = 'ask essay'; const min = x.min || 40, saved = Save.get(key, {}); box.innerHTML = `<div class="q">${text(x.q)}</div><textarea rows="6" aria-label="Your answer" placeholder="Write in full sentences."></textarea><div class="row"><button type="button" class="go" data-a="compare">Compare with a strong answer</button><button type="button" data-a="send">Send to Claude for feedback</button><span class="soft" role="status"></span></div><div class="model" hidden></div>`;
  const t = $('textarea', box), say = $('[role=status]', box), m = $('.model', box), words = () => t.value.trim().split(/\s+/).filter(Boolean).length, count = () => { say.textContent = words() < min ? `${words()} words. Write at least ${min} before you compare.` : `${words()} words`; }; let v = { t: saved.t || '', open: saved.open || 0, ticks: saved.ticks || [] }; const keep = () => Save.set(key, v);
  const show = () => { m.hidden = false; m.innerHTML = `<h4>A strong answer</h4><div>${text(x.answer)}</div><h4>What did yours have?</h4>${x.points.map((p, i) => `<label><input type="checkbox" data-i="${i}" ${v.ticks[i] ? 'checked' : ''}><span>${text(p)}</span></label>`).join('')}`; };
  t.value = v.t; count(); if (v.open) show(); t.oninput = () => { v.t = t.value; keep(); count(); }; m.onchange = e => { v.ticks[e.target.dataset.i] = e.target.checked ? 1 : 0; keep(); document.dispatchEvent(new Event('answered')); };
  box.onclick = async e => { const a = e.target.closest('[data-a]')?.dataset.a; if (a === 'compare') { if (words() < min) { count(); shake(say); return t.focus(); } v.open = 1; keep(); grow(m, show); } if (a === 'send') { if (!words()) return t.focus(); const ok = await Save.feedback(key.replace(/\./g, '-'), { k: 'essay', note: t.value }); say.textContent = ok ? 'Saved. Ask Claude in the chat to read it.' : 'Saved in this browser only. Copy it into the chat to get feedback.'; } }; };

/* ---------- Code with gaps. ___ marks a gap; gaps: [[accepted answers, hint, width in characters]] ---------- */
const codeBox = (box, c, key) => { box.className = 'code'; let k = 0, shown = 0; const saved = Save.get(key, []);
  box.innerHTML = `<pre><code>${c.src.trim().replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/(#.*)/g, '<em>$1</em>').replace(/___/g, () => { const g = c.gaps[k]; return `<input data-k="${k}" style="--w:${g[2] || 9}ch" aria-label="Gap ${k + 1}" autocomplete="off" spellcheck="false" autocapitalize="off" value="${esc(saved[k++] || '')}">`; })}</code></pre><div class="row"><button type="button" class="go" data-a="check">Check my code</button><button type="button" data-a="hint">Give me a hint</button><button type="button" data-a="copy">Copy code with the data</button></div><div class="say" role="status">${c.task}</div>`;
  const I = $$('input', box), say = $('.say', box), norm = s => s.replace(/\s/g, ''), right = i => c.gaps[i.dataset.k][0].some(a => norm(a) === norm(i.value)); I.forEach(i => i.oninput = () => { i.className = ''; Save.set(key, I.map(x => x.value)); });
  box.onclick = async e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'check') { I.forEach(i => { i.className = right(i) ? 'ok' : 'bad'; if (!right(i)) shake(i); }); const n = I.filter(right).length; say.innerHTML = n === I.length ? `${tick(true)}<b>All gaps are right.</b> ${c.done}${c.out ? `<span class="res">Python prints:</span><pre class="out">${esc(c.out)}</pre>` : ''}` : `${n} of ${I.length} gaps are right. Ask for a hint on the next one.`; }
    if (a === 'hint') { const i = I.find(x => !right(x)); if (!i) return say.textContent = 'Nothing left to fill. Run it in Python and compare the output.'; const g = c.gaps[i.dataset.k]; i.focus(); if (shown === +i.dataset.k + 1) say.innerHTML = `Gap ${+i.dataset.k + 1} is <code>${esc(g[0][0])}</code>. Type it, and say to yourself why.`; else { shown = +i.dataset.k + 1; say.innerHTML = `Gap ${shown}: ${g[1]}`; } }
    if (a === 'copy') { let j = 0; const full = (c.pre ? c.pre() : '') + c.src.trim().replace(/___/g, () => I[j++].value || '___').replace('DATA', c.data ? '[' + c.data().join(', ') + ']' : 'DATA'); try { await navigator.clipboard.writeText(full); say.textContent = 'Copied. Paste it into a notebook or a .py file. Empty gaps stay as ___.'; } catch { say.textContent = 'The browser blocked copying. Select the code by hand.'; } } }; };

/* ---------- Drills: each one is a recipe that makes a new problem from a seed. Steps open one line at a time. ----------
   { s: skill, make: r => ({ q, num, tol, hint, steps: [..] }) } with r.int(a, b) and r.pick(list) */
const dice = seed => { const f = Model.rng(seed); return { int: (a, b) => a + Math.floor(f() * (b - a + 1)), pick: a => a[Math.floor(f() * a.length)] }; };
const drillCard = (box, d, seed, done, missed) => { const p = d.make(dice(seed)); let tries = 0, open = 0, over = false; box.innerHTML = `<p class="skill">${d.s}</p><div class="q">${text(p.q)}</div><form><input inputmode="decimal" autocomplete="off" aria-label="Your answer"><button class="go">Check</button><button type="button" data-a="hint">Hint</button><button type="button" data-a="step">Next step</button></form><p class="back" role="status" hidden></p><ol class="steps"></ol>`;
  const i = $('input', box), b = $('.back', box), say = (ok, t) => { if (!ok) shake(i); grow(b, () => { b.hidden = false; b.className = 'back' + (ok ? '' : ' no'); b.innerHTML = `${ok ? tick(true) : ''}<b>${ok ? 'Yes.' : 'Not yet.'}</b> ${t}`; }); };
  const step = () => { if (open < p.steps.length) { $('.steps', box).append(el(`<li>${text(p.steps[open++])}</li>`)); $('[data-a=step]', box).disabled = open === p.steps.length; } };
  $('form', box).onsubmit = e => { e.preventDefault(); const v = readNum(i.value); if (!Number.isFinite(v)) return i.focus(); if (Math.abs(v - p.num) <= (p.tol ?? .011)) { say(true, open ? 'Now try it once more with new numbers, without opening the steps.' : 'Solved without help.'); const alone = !open; while (open < p.steps.length) step(); if (!over) { over = true; done({ alone }); } } else { if (!tries && !over) missed?.(); say(false, ++tries > 1 ? text(p.hint) + ' Open the first step if you need it.' : text(p.hint)); } };
  $('form', box).onclick = e => { const a = e.target.closest('[data-a]')?.dataset.a; if (a === 'hint') grow(b, () => { b.hidden = false; b.className = 'back'; b.innerHTML = text(p.hint); }); if (a === 'step') step(); }; };
const drills = (box, list, key, from = 0) => { box.className = 'drills'; let at = 0; const k = i => `drill.${key}.${from + i}`, seed = {}; box.innerHTML = `<div class="dots" role="group" aria-label="Choose a problem">${list.map((d, i) => `<button type="button" data-i="${i}" aria-label="Problem ${i + 1}: ${esc(d.s)}">${i + 1}</button>`).join('')}</div><div class="card"></div><div class="row"><button type="button" data-n="new">New numbers</button><button type="button" data-n="next">Next problem</button></div>`;
  const paint = () => { $$('.dots button', box).forEach((b, i) => { b.setAttribute('aria-pressed', i === at); b.classList.toggle('done', !!Save.get(k(i))); }); };
  const show = i => { at = i; seed[i] ??= 100 + from + i; const n = noteDrill(key, from + i); drillCard($('.card', box), list[i], seed[i], r => { n.solved(r.alone); paint(); }, n.missed); paint(); }; show(Math.max(0, list.findIndex((_, i) => !Save.get(k(i)))));
  box.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.i) show(+b.dataset.i); if (b.dataset.n === 'new') { seed[at] = 1 + Math.floor(Math.random() * 1e6); show(at); } if (b.dataset.n === 'next') show((at + 1) % list.length); }; };

/* ---------- Python in the page: a real interpreter in a worker, started by the first Run ---------- */
const Py = (() => { let w = null, id = 0, wait = null, timer = 0; const stop = () => { w?.terminate(); w = null; };
  const run = (code, check, files, say) => new Promise(done => { if (wait) return done({ error: 'Another program is still running.' }); if (!w) { try { w = new Worker('py/run.js'); } catch (e) { return done({ fail: String(e) }); } }
    const me = ++id, end = r => { clearTimeout(timer); wait = null; done(r); }; wait = end; w.onerror = e => { stop(); end({ fail: e.message || 'The worker did not start.' }); };
    w.onmessage = ({ data }) => { if (data.id !== me) return; if (data.state === 'loading') say(data.part < 1 ? `${data.what ? 'Adding pandas' : 'Starting Python'}, ${Math.round(data.part * 100)}% of ${data.what ? 36 : 16} MB. Later runs are quick.` : data.what ? 'pandas is here. It is getting ready.' : 'Python is here. It is getting ready.', data.part); else if (data.state === 'running') { say('Running…'); timer = setTimeout(() => { stop(); end({ out: '', error: 'Stopped after 10 seconds. A loop probably never ends.' }); }, 10000); } else { if (data.fail) stop(); end(data); } };
    w.postMessage({ id: me, base: new URL('py/', document.baseURI).href, code, check, files }); }); return { run }; })();
/* An editor. x = { task, start, check (Python that asserts, may use `out`), hint, answer, files } */
const runBox = (box, x, key) => { box.className = 'code run'; const saved = Save.get(key), rows = x.start.trim().split('\n').length; box.innerHTML = `${x.task ? `<p class="task">${text(x.task)}</p>` : ''}<textarea spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Python code" rows="${Math.max(3, rows + 1)}"></textarea><div class="row"><button type="button" class="go" data-a="run">Run</button>${x.hint ? '<button type="button" data-a="hint">Hint</button>' : ''}${x.answer ? '<button type="button" data-a="answer">Show one solution</button>' : ''}<button type="button" data-a="reset">Start again</button></div><pre class="out" hidden></pre><p class="say" role="status"></p>`;
  const t = $('textarea', box), out = $('.out', box), say = m => { $('.say', box).innerHTML = m; }; t.value = saved ?? x.start.trim(); const fit = () => { t.rows = Math.max(3, t.value.split('\n').length + 1); }; fit(); let runs = 0, leave = false; t.onfocus = () => { leave = false; }; if (Save.get(key + '.ok')) say('<b>Solved.</b>');
  t.oninput = () => { Save.set(key, t.value); fit(); }; const go = async () => { const b = $('[data-a=run]', box); b.disabled = true; const r = await Py.run(t.value, x.check, x.files ? Store.files : null, (m, part) => { say(m); b.textContent = part === undefined ? 'Running' : 'Loading'; b.style.setProperty('--load', part ?? 1); b.classList.add('busy'); }); b.disabled = false; b.textContent = 'Run'; b.classList.remove('busy'); runs++; out.hidden = false; out.className = 'out' + (r.error ? ' bad' : '');
    if (r.fail) { out.hidden = true; return say(`Python could not start here (${esc(r.fail.slice(0, 120))}). Copy the code into <a href="https://colab.research.google.com/" target="_blank" rel="noopener">Google Colab</a> instead.`); }
    out.textContent = (r.out || '') + (r.error ? r.error : '') || '(nothing was printed)'; if (r.error) say('Read the last line of the message first. It names the kind of error. The number says which line.'); else if (!x.check) say(''); else if (r.note) { say(`<b class="warn">Not yet.</b> ${esc(r.note)}`); shake($('.say', box)); } else { Save.set(key + '.ok', 1); say(`${tick(true)}<b>Correct.</b> ${text(x.done || '')}`); } };
  t.onkeydown = e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); go(); } else if (e.key === 'Escape') leave = true; else if (e.key === 'Tab' && !e.shiftKey && !leave) { e.preventDefault(); t.setRangeText('    ', t.selectionStart, t.selectionEnd, 'end'); t.oninput(); } else if (e.key === 'Enter') { const l = t.value.slice(t.value.lastIndexOf('\n', t.selectionStart - 1) + 1, t.selectionStart), pad = l.match(/^ */)[0] + (/:\s*(#.*)?$/.test(l) ? '    ' : ''); if (pad) { e.preventDefault(); t.setRangeText('\n' + pad, t.selectionStart, t.selectionEnd, 'end'); t.oninput(); } } };
  box.onclick = e => { const a = e.target.closest('[data-a]')?.dataset.a; if (a === 'run') go(); if (a === 'hint') say(text(x.hint)); if (a === 'answer') { if (runs < 1 && !Save.get(key + '.ok')) return say('Run your own try first, even if it is wrong. Then ask again.'); say('One solution. Compare it with yours, then close it from memory:'); out.hidden = false; out.className = 'out'; out.textContent = x.answer.trim(); } if (a === 'reset') { t.value = x.start.trim(); t.oninput(); out.hidden = true; say(''); } }; };

/* ---------- Check and review ---------- */
const DAY = 864e5, GAPS = [2, 7, 21];
const due = () => STAGE0.concat(SAMPLE).filter(k => { const p = Save.get('pass.' + k), n = Save.get('rev.' + k, 0); return p && n < 3 && Date.now() > p + GAPS[n] * DAY; });
