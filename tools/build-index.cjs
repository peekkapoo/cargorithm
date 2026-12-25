/* Reads every lesson and writes two files, so that the site does not have to load all lessons at once:
     catalog.js   a stub of each lesson: names, parts, sections, and how much there is to do. Loaded with every page.
     words.js     the terms, the plain text for the search, and where each source is used. Loaded by the handbook and the search.
   Run it after every change to a lesson, a store or sources.js:   node tools/build-index.cjs */
const fs = require('fs'), vm = require('vm'), path = require('path'), ROOT = path.join(__dirname, '..') + '/', read = f => fs.readFileSync(ROOT + f, 'utf8');
const load = () => { Object.assign(global, { window: global, katex: require(ROOT + 'lib/katex.min.js'), matchMedia: () => ({ matches: true }), localStorage: { getItem: () => null, setItem() {} }, addEventListener() {},
    document: { querySelector: () => null, querySelectorAll: () => [], createElement: () => ({}), documentElement: {}, addEventListener() {}, dispatchEvent() {} } });
  const core = read('core.js').replace(/\{ const pop = [\s\S]*?\n(?=\n\/\* -+ Charts)/, ''), all = fs.readdirSync(ROOT), stores = ['store.js', 'store-d2.js', ...all.filter(f => /^store-.*\.js$/.test(f) && f !== 'store-d2.js' && !/^store-p\d/.test(f)), 'store-p2.js', 'store-p3.js'];
  const src = ['model.js', ...stores, 'course.js'].map(read).join('\n') + '\n' + core + '\n' + ['sources.js', 'wave.js', ...all.filter(f => /^lesson-.*\.js$/.test(f)), 'entry.js'].map(read).join('\n') + '\n' + read('handbook.js').split('/* Formulas:')[0].replace(/const Terms = [\s\S]*/, '') +
    '\nglobal.X = { Lessons, Shop, Sources, Store, Model, Stat, Orders, Chicago, Real, Week, Arrive, Daily, Weeks, COURSE, BY, READY, OPEN, STAGES, FILES, DATA, compareTables, sameCell, text, dice, readNum, EntryTest, plain, slug };';
  vm.runInThisContext(src, { filename: 'all.js' }); return global.X; };
module.exports = load;
if (require.main === module) { const { Lessons, Sources, OPEN, READY, plain, slug } = load(), order = OPEN, codeOf = k => Object.keys(READY).find(c => READY[c] === k) || Lessons[k].code;
  { const keys = [...read('sources.js').matchAll(/^  (\w+): \{ who/gm)].map(m => m[1]), twice = keys.filter((k, i) => keys.indexOf(k) !== i), unknown = order.flatMap(k => Lessons[k].sections.flatMap(s => [...s.html.matchAll(/\{\{([\w,\s]+)\}\}/g)].flatMap(m => m[1].split(',').map(x => x.trim())).filter(x => !Sources[x]).map(x => `${k}-${s.id}: ${x}`))); if (twice.length || unknown.length) throw new Error('Sources used twice: ' + twice + '. Unknown: ' + unknown); }
  const j = JSON.stringify, stub = k => { const L = Lessons[k], fill = (a, f) => a && a.map(f); return { stub: 1, code: L.code, title: L.title, cpim: L.cpim, lead: L.lead, days: L.days, sections: L.sections.map(({ id, lens, title }) => ({ id, lens, title })), drills: fill(L.drills, d => ({ s: d.s })), runs: fill(L.runs, r => r.check || r.want || r.tests ? { check: 1 } : {}), essays: fill(L.essays, () => 0), quiz: fill(L.quiz, () => 0), codes: fill(L.codes, () => 0) }; };
  fs.writeFileSync(ROOT + 'catalog.js', '/* Made by tools/build-index.cjs. Do not edit. */\nObject.assign(Lessons, {\n' + order.map(k => `${k}: ${j(stub(k))}`).join(',\n') + '\n});\n');
  const m = new Map(), add = (name, def, at) => { const k = slug(name); if (!m.has(k)) m.set(k, { k, name: name[0].toUpperCase() + name.slice(1), def, at }); };
  for (const l of order) for (const s of Lessons[l].sections) { for (const x of s.html.matchAll(/\[\[(.+?)::(.+?)\]\]/g)) add(x[1], x[2], `${l}-${s.id}`); if (s.html.includes('class="terms"')) for (const x of s.html.matchAll(/<tr><td>(.+?)<\/td><td>(.+?)<\/td><\/tr>/g)) add(plain(x[1]), plain(x[2]), `${l}-${s.id}`); }
  const terms = [...m.values()].filter(t => { const p = t.name.split(', '); return p.length < 2 || !p.every(x => m.has(slug(x))); }).sort((a, b) => a.name.localeCompare(b.name));
  const uses = Object.fromEntries(Object.keys(Sources).map(k => [k, order.filter(l => Lessons[l].sections.some(s => new RegExp(`\\{\\{([^}]*,)?${k}[,}]`).test(s.html))).map(codeOf)]));
  const body = order.flatMap(k => Lessons[k].sections.map(s => [`${k}-${s.id}`, plain(s.html)]));
  fs.writeFileSync(ROOT + 'words.js', '/* Made by tools/build-index.cjs. Do not edit. */\nconst Words = {\nterms: [\n' + terms.map(j).join(',\n') + '\n],\nuses: ' + j(uses) + ',\nbody: {\n' + body.map(([k, t]) => `${j(k)}: ${j(t)}`).join(',\n') + '\n} };\n');
  console.log(order.length, 'lessons,', terms.length, 'terms; catalog', fs.statSync(ROOT + 'catalog.js').size, 'bytes, words', fs.statSync(ROOT + 'words.js').size, 'bytes'); }
