"""Unpacks numpy, pandas, matplotlib, scipy.optimize (with the solver HiGHS), scikit-learn and LightGBM from the official Pyodide 0.27.7 release into plain files: py/pkg/, py/chart/, py/opt/ and py/learn/.

The site may load only its own files, and a page cannot fetch a wheel from another host. So the Python sources
become one JSON file (one [path, source] per line, like stdlib.json). The compiled modules are WebAssembly files.
They become the custom sections of one WebAssembly file, modules.wasm, each under its own path. A browser reads them
back with WebAssembly.Module.customSections(). Nothing is changed inside a file. Tests, headers and modules that the course never imports are left out.

    python3 tools/pack-python.py <folder with the .whl files and python_stdlib.zip of the release>
"""
import json, pathlib, shutil, sys, zipfile

SRC, HOME = pathlib.Path(sys.argv[1]), pathlib.Path(__file__).parent.parent / "py"
SKIP = ("/tests/", "/_pyinstaller/", "/f2py/", "/distutils/", "numpy/typing/tests", "numpy/typing/mypy", "numpy/conftest", "pandas/conftest",
        "_rational_tests.cpython", "_umath_tests.cpython", "_struct_ufunc_tests.cpython", "_operand_flag_tests.cpython", "_simd.cpython", "/_examples/",
        "mpl-data/sample_data", "mpl-data/images", "mpl-data/plot_directive", "matplotlib/testing/", "matplotlib/sphinxext/", "backends/qt_editor", "/web_backend/", "mpl_toolkits/")
FONTS = ("DejaVuSans.ttf", "DejaVuSans-Bold.ttf", "DejaVuSans-Oblique.ttf", "DejaVuSansDisplay.ttf", "STIXGeneral.ttf", "STIXGeneralBol.ttf", "STIXGeneralItalic.ttf",
         "STIXSizOneSymReg.ttf", "STIXSizTwoSymReg.ttf", "STIXSizThreeSymReg.ttf", "STIXSizFourSymReg.ttf", "STIXSizFiveSymReg.ttf", "STIXNonUni.ttf")


def size(n):  # an unsigned LEB128 number, as WebAssembly writes it
    out = b""
    while n > 127:
        out, n = out + bytes([n % 128 + 128]), n // 128
    return out + bytes([n])


# scipy is large. Only the parts that scipy.optimize loads are taken: these packages, but not cython_special, which only other compiled programs use.
PARTS = ("optimize", "fft", "sparse", "linalg", "special", "_lib", "spatial", "constants")


def pack(folder, wheels, std=(), only=None, libs=()):
    out = HOME / folder
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)
    text, binary, notes = [], [], []
    for name in wheels:
        wheel = next(SRC.glob(name + "*.whl"))
        with zipfile.ZipFile(wheel) as z:
            for i in z.infolist():
                p = i.filename
                if any(s in p for s in SKIP) or only and not only(p):
                    continue
                if p.endswith((".py", "/METADATA", "matplotlibrc", ".mplstyle", "lightgbm/VERSION.txt", "sklearn/utils/_estimator_html_repr.css", "utils/_repr_html/estimator.css")):
                    text.append([p, z.read(p).decode("utf-8")])
                elif p.endswith(".so") or p.endswith(".ttf") and p.rsplit("/")[-1] in FONTS:
                    binary.append([p, z.read(p)])
                elif ("LICENSE" in p.upper() or p.endswith("/COPYING")) and not p.endswith("/"):
                    notes.append(f"===== {p}\n" + z.read(p).decode("utf-8", "replace"))
    for archive, p in libs:  # a shared library that several modules use
        with zipfile.ZipFile(SRC / archive) as z:
            binary.append([p, z.read(p)])
    if std:  # parts of the standard library that stdlib.json leaves out
        with zipfile.ZipFile(SRC / "python_stdlib.zip") as z:
            for p in z.namelist():
                if p.endswith(".py") and p.startswith(std):
                    text.append([p, z.read(p).decode("utf-8")])
    (out / "python.json").write_text("[\n" + ",\n".join(json.dumps(t, ensure_ascii=False) for t in text) + "\n]\n", encoding="utf-8")
    sections = [size(len(p)) + p.encode() + data for p, data in sorted(binary)]
    (out / "modules.wasm").write_bytes(b"\0asm\1\0\0\0" + b"".join(b"\0" + size(len(x)) + x for x in sections))
    (out / "modules.json").write_text(json.dumps([p for p, _ in sorted(binary)], indent=1) + "\n")
    (out / "LICENSES.txt").write_text("\n\n".join(notes), encoding="utf-8")
    print(folder, len(text), "sources,", len(binary), "modules and fonts,", sum((out / f).stat().st_size for f in ("python.json", "modules.wasm")), "bytes to load")


pack("pkg", ["numpy-2.0.2", "pandas-2.2.3", "python_dateutil-2.9.0", "pytz-2024.1", "six-1.16.0"], ("ctypes/", "unittest/", "xml/", "doctest.py", "pdb.py", "optparse.py", "encodings/cp1252", "encodings/utf_16", "encodings/utf_32", "encodings/mac_roman"))
pack("chart", ["matplotlib-3.8.4", "pillow-10.2.0", "contourpy-1.3.0", "kiwisolver-1.4.5", "cycler-0.12.1", "pyparsing-3.1.2", "packaging-24.2"])
pack("opt", ["scipy-1.14.1"], only=lambda p: (p.count("/") == 1 or p.split("/")[1] in PARTS) and "cython_special" not in p, libs=[("openblas-0.3.26.zip", "libopenblas.so")])
# scikit-learn needs more of scipy (stats, integrate, interpolate, ndimage, cluster). These parts come on top of py/opt/.
MORE = ("stats", "integrate", "interpolate", "ndimage", "cluster")
pack("learn", ["scikit_learn-1.6.1", "joblib-1.4.0", "threadpoolctl-3.5.0", "lightgbm-4.5.0", "scipy-1.14.1"],
     ("pydoc.py", "multiprocessing/", "http/", "socketserver.py", "concurrent/", "distutils", "cProfile.py", "profile.py", "pstats.py"),
     only=lambda p: not p.startswith("scipy") or p.split("/")[1] in MORE or "cython_special" in p)
