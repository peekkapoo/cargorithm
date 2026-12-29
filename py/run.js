/* Runs Python (CPython 3.12, Pyodide 0.27.7) in a worker, from files of this site only.
   stdlib.json holds the standard library as plain text, one [path, source] per line; it is packed in memory, uncompressed, because Python imports from a zip. */
const T = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
const crc = a => { let c = ~0; for (const b of a) c = T[(c ^ b) & 255] ^ c >>> 8; return ~c >>> 0; };
const zip = files => { const enc = new TextEncoder(), parts = [], dir = []; let at = 0, dirSize = 0;
  for (const [name, src] of files) { const n = enc.encode(name), d = enc.encode(src), h = new DataView(new ArrayBuffer(30)), e = new DataView(new ArrayBuffer(46)), c = crc(d);
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(12, 33, true); h.setUint32(14, c, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, n.length, true);
    e.setUint32(0, 0x02014b50, true); e.setUint16(4, 20, true); e.setUint16(6, 20, true); e.setUint16(14, 33, true); e.setUint32(16, c, true); e.setUint32(20, d.length, true); e.setUint32(24, d.length, true); e.setUint16(28, n.length, true); e.setUint32(42, at, true);
    parts.push(h.buffer, n, d); dir.push(e.buffer, n); at += 30 + n.length + d.length; dirSize += 46 + n.length; }
  const end = new DataView(new ArrayBuffer(22)); end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, dirSize, true); end.setUint32(16, at, true);
  return new Blob([...parts, ...dir, end.buffer]); };
let py;
/* Python arrives in two large files. Count their bytes as they come, so that the page can show real progress. */
const BIG = { 'pyodide.asm.wasm': 10105545, 'stdlib.json': 5701771 }, ALL = 15807316, load = self.fetch.bind(self); let got = 0, tell = () => {};
self.fetch = async (u, o) => { const r = await load(u, o), name = String(u?.url || u).split('/').pop(); if (!BIG[name] || !r.ok || !r.body) return r; let shown = 0; return new Response(r.body.pipeThrough(new TransformStream({ transform(c, t) { got += c.length; if (got - shown > 2e5) { shown = got; tell(Math.min(1, got / ALL)); } t.enqueue(c); } })), { status: r.status, headers: { 'content-type': name.endsWith('wasm') ? 'application/wasm' : 'application/json' } }); };
const start = async base => { importScripts(base + 'pyodide.js'); const lib = await (await self.fetch(base + 'stdlib.json')).json(); py = await loadPyodide({ indexURL: base, stdLibURL: URL.createObjectURL(zip(lib)) }); };
/* pandas with numpy, matplotlib, scipy.optimize with the solver HiGHS, and scikit-learn with LightGBM are added by the first program that asks for them. python.json has the sources, and modules.wasm holds the compiled modules and fonts as sections (see tools/pack-python.py). */
const SETS = { pkg: ['pandas', 35.85e6, 'import encodings; encodings.__path__.append("/lib/python3.12/site-packages/encodings")\nimport pandas\npandas.set_option("display.width", 110, "display.max_columns", 20)'], chart: ['matplotlib', 14e6, `import os; os.environ["MPLBACKEND"] = "agg"; os.environ["MPLCONFIGDIR"] = "/tmp"
import matplotlib, matplotlib.pyplot as plt
plt.show = lambda *a, **k: None
matplotlib.rcParams.update({"figure.figsize": (7, 4), "font.size": 11, "axes.spines.top": False, "axes.spines.right": False, "axes.prop_cycle": matplotlib.cycler(color=["#0a7550", "#b83a1c", "#6b46d4", "#8a8a8a", "#1565b0", "#7e5c00"])})`], opt: ['the solver HiGHS', 33.3e6, 'import sys, types, numpy; numpy.f2py = sys.modules["numpy.f2py"] = types.ModuleType("numpy.f2py")'], learn: ['scikit-learn', 41e6, 'import os; os.environ["JOBLIB_MULTIPROCESSING"] = "0"; os.environ["LOKY_MAX_CPU_COUNT"] = "1"'] }, here = new Set();
const add = async (base, set, say) => { const at = base + set + '/', S = '/lib/python3.12/site-packages/', made = new Set(), [what, size, first] = SETS[set]; let n = 0; say(0, what, size);
  const get = async f => { const r = await load(at + f); if (!r.ok) throw new Error(f + ' did not load'); const parts = []; for (const rd = r.body.getReader(); ;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; say(Math.min(1, n / size), what, size); } return new Uint8Array(await new Blob(parts).arrayBuffer()); };
  const put = (p, d) => { let dir = S; for (const q of p.split('/').slice(0, -1)) { dir += q + '/'; if (!made.has(dir)) { made.add(dir); try { py.FS.mkdir(dir); } catch { } } } py.FS.writeFile(S + p, d); };
  const [src, list, mod] = await Promise.all([get('python.json'), load(at + 'modules.json').then(r => r.json()), get('modules.wasm').then(b => WebAssembly.compile(b))]); for (const [p, s] of JSON.parse(new TextDecoder().decode(src))) put(p, s); for (const p of list) put(p, new Uint8Array(WebAssembly.Module.customSections(mod, p)[0])); if (set === 'opt') await py._api.loadDynlib(S + 'libopenblas.so', true); /* scipy's modules ask for it by name */
  py.runPython('import importlib, warnings; importlib.invalidate_caches(); warnings.simplefilter("ignore", DeprecationWarning)\n' + first); here.add(set); };
/* Every open figure becomes a PNG after the check has looked at it. */
const FIGS = `def _figs():
    import sys
    if "matplotlib.pyplot" not in sys.modules: return []
    import io, base64, matplotlib.pyplot as plt
    found = []
    for n in plt.get_fignums()[:6]:
        b = io.BytesIO(); plt.figure(n).savefig(b, format="png", dpi=160, bbox_inches="tight", facecolor="white"); found.append(base64.b64encode(b.getvalue()).decode())
    plt.close("all")
    return found
_figs()`;
const figs = () => { if (!here.has('chart')) return []; const g = py.globals.get('dict')(); try { const p = py.runPython(FIGS, { globals: g }), a = p.toJs(); p.destroy(); return a; } finally { g.destroy(); } };
onmessage = async ({ data: { id, base, code, check, files } }) => { try { if (!py) { tell = part => postMessage({ id, state: 'loading', part }); tell(0); await start(base); } const mods = Object.entries(files || {}).filter(([n]) => n.endsWith('.py')), using = t => mods.filter(([n, x]) => x !== t && new RegExp(`\\b(from|import) ${n.slice(0, -3)}\\b`).test(t)).map(([, x]) => x), first = using(code), all = [code, check || '', ...first, ...first.flatMap(using)].join('\n'), wants = m => new RegExp(`^\\s*(import|from)\\s+(${m})\\b`, 'm').test(all), say = (part, what, size) => postMessage({ id, state: 'loading', part, what, size: Math.round(size / 1e6) }); if (!here.has('pkg') && wants('pandas|numpy|matplotlib|scipy|sklearn|lightgbm')) await add(base, 'pkg', say); if (!here.has('chart') && wants('matplotlib')) await add(base, 'chart', say); if (!here.has('opt') && wants('scipy|sklearn|lightgbm')) await add(base, 'opt', say); if (!here.has('learn') && wants('sklearn|lightgbm|scipy\\.(stats|integrate|interpolate|ndimage|cluster)')) await add(base, 'learn', say); postMessage({ id, state: 'running' });
    let out = ''; const put = s => { if (out.length < 20000) out += s + '\n'; }; py.setStdout({ batched: put }); py.setStderr({ batched: put });
    for (const [n, t] of Object.entries(files || {})) py.FS.writeFile(n, t);
    const ns = py.globals.get('dict')(); try { py.runPython(code, { globals: ns }); let note = ''; if (check) { const shown = out; ns.set('out', shown); try { py.runPython(check, { globals: ns }); } catch (e) { const l = String(e.message || e).trim().split('\n').pop(); note = l.startsWith('AssertionError: ') ? l.slice(16) : l.startsWith('NameError') ? 'The check looks for a name that your code does not have. Keep the names given in the task. ' + l : 'The check stopped with: ' + l; } out = shown; } postMessage({ id, out, note, figs: figs() }); } catch (e) { try { figs(); } catch { } const m = String(e.message || e), i = m.indexOf('File "<exec>"'); postMessage({ id, out, error: (i < 0 ? m : m.slice(i)).replaceAll('File "<exec>", ', '').trim() }); } finally { ns.destroy(); }
  } catch (e) { postMessage({ id, fail: String(e?.message || e) }); } };
