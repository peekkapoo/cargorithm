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
onmessage = async ({ data: { id, base, code, check, files } }) => { try { if (!py) { tell = part => postMessage({ id, state: 'loading', part }); tell(0); await start(base); } postMessage({ id, state: 'running' });
    let out = ''; const add = s => { if (out.length < 20000) out += s + '\n'; }; py.setStdout({ batched: add }); py.setStderr({ batched: add });
    for (const [n, t] of Object.entries(files || {})) py.FS.writeFile(n, t);
    const ns = py.globals.get('dict')(); try { py.runPython(code, { globals: ns }); let note = ''; if (check) { const shown = out; ns.set('out', shown); try { py.runPython(check, { globals: ns }); } catch (e) { const l = String(e.message || e).trim().split('\n').pop(); note = l.startsWith('AssertionError: ') ? l.slice(16) : l.startsWith('NameError') ? 'The check looks for a name that your code does not have. Keep the names given in the task. ' + l : 'The check stopped with: ' + l; } out = shown; } postMessage({ id, out, note }); } catch (e) { const m = String(e.message || e), i = m.indexOf('File "<exec>"'); postMessage({ id, out, error: (i < 0 ? m : m.slice(i)).replaceAll('File "<exec>", ', '').trim() }); } finally { ns.destroy(); }
  } catch (e) { postMessage({ id, fail: String(e?.message || e) }); } };
