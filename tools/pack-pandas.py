"""Unpacks numpy and pandas from the official Pyodide 0.27.7 release into plain files for py/pkg/.

The site may load only its own files, and a page cannot fetch a wheel from another host. So the Python sources
become one JSON file (one [path, source] per line, like stdlib.json). The compiled modules are WebAssembly files.
They become the custom sections of one WebAssembly file, modules.wasm, each under its own path. A browser reads them
back with WebAssembly.Module.customSections(). Nothing is changed inside a file. Tests, headers and modules that the course never imports are left out.

    python3 tools/pack-pandas.py <folder with the .whl files and python_stdlib.zip of the release>
"""
import json, pathlib, shutil, sys, zipfile

SRC, OUT = pathlib.Path(sys.argv[1]), pathlib.Path(__file__).parent.parent / "py" / "pkg"
WHEELS = ["numpy-2.0.2", "pandas-2.2.3", "python_dateutil-2.9.0", "pytz-2024.1", "six-1.16.0"]
SKIP = ("/tests/", "/_pyinstaller/", "/f2py/", "/distutils/", "numpy/typing/", "numpy/conftest", "pandas/conftest", "/testing/_private/extbuild",
        "_rational_tests.cpython", "_umath_tests.cpython", "_struct_ufunc_tests.cpython", "_operand_flag_tests.cpython", "_simd.cpython", "/_examples/")
if OUT.exists():
    shutil.rmtree(OUT)
OUT.mkdir(parents=True)
text, binary, notes = [], [], []
for name in WHEELS:
    wheel = next(SRC.glob(name + "*.whl"))
    with zipfile.ZipFile(wheel) as z:
        for i in z.infolist():
            p = i.filename
            if any(s in p for s in SKIP):
                continue
            if p.endswith((".py", "/METADATA")):
                text.append([p, z.read(p).decode("utf-8")])
            elif p.endswith(".so"):
                binary.append([p, z.read(p)])
            elif "LICENSE" in p.upper():
                notes.append(f"===== {p}\n" + z.read(p).decode("utf-8", "replace"))
# Parts of the standard library that stdlib.json leaves out and pandas imports
with zipfile.ZipFile(SRC / "python_stdlib.zip") as z:
    for p in z.namelist():
        if p.endswith(".py") and p.startswith(("ctypes/", "unittest/", "xml/", "doctest.py", "pdb.py", "optparse.py")):
            text.append([p, z.read(p).decode("utf-8")])
(OUT / "python.json").write_text("[\n" + ",\n".join(json.dumps(t, ensure_ascii=False) for t in text) + "\n]\n", encoding="utf-8")


def size(n):  # an unsigned LEB128 number, as WebAssembly writes it
    out = b""
    while n > 127:
        out, n = out + bytes([n % 128 + 128]), n // 128
    return out + bytes([n])


sections = [size(len(p)) + p.encode() + data for p, data in sorted(binary)]
(OUT / "modules.wasm").write_bytes(b"\0asm\1\0\0\0" + b"".join(b"\0" + size(len(x)) + x for x in sections))
(OUT / "modules.json").write_text(json.dumps([p for p, _ in sorted(binary)], indent=1) + "\n")
(OUT / "LICENSES.txt").write_text("\n\n".join(notes), encoding="utf-8")
print(len(text), "sources,", len(binary), "modules,", round(sum(f.stat().st_size for f in OUT.iterdir()) / 1e6, 1), "MB")
