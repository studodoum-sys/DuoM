# PyPI code scan (short design)

**Why:** reassure users before install. npm servers (20,694) already get their package code read; PyPI servers (5,883)
only get an OSV lookup, though uvx runs their code on the user's machine.

**Goal:** read the code of the PyPI file uvx would install and raise the same code signals npm gets.
**Non-goals:** mcpb, Docker, nuget, cargo, remote servers; GitHub source; new signal types or UI.
**Anti-goal:** noisy false positives (docstrings, tests) that teach users to ignore signals.

## Approaches
- **A (picked): the installed file.** Wheel (`py3-none-any` first, then any wheel), else sdist. Matches what runs.
- B: sdist only. Reuses the tar reader, but misses wheel-only packages and may differ from the wheel.
- C: GitHub source. Not what gets installed; costs GitHub quota. Rejected.

## Design
- `lib/zip.ts` (new): minimal zip reader (central directory, stored + deflate via node:zlib `inflateRawSync`),
  caps on total unpacked bytes; zip64 not supported (returns null, so the package is just not code-checked).
- `lib/code-scan.ts`:
  - `pypiCode(name, version)`: `https://pypi.org/pypi/<name>/<version>/json`, pick the file as above, only from
    `files.pythonhosted.org`, same limits as npm (15 MB download, 80 MB unpacked, 5 MB per file).
  - `scanPython(files, sdistOnly)`: same signal ids and messages as npm (translations reused):
    `code.decode-exec` (exec/eval of base64/zlib/marshal/bytes.fromhex/codecs), `code.pipe-run` (subprocess/os.system
    with `curl|wget ... | sh`), `code.exfil` (open/read_text + secret path + requests/httpx/urlopen send),
    `code.obfuscated` (pyarmor), `code.install-script` (low) when only an sdist exists and it has `setup.py`.
    Skips `#` comments, triple-quoted blocks, tests (`tests/`, `test_*.py`, `*_test.py`, `conftest.py`).
  - `refreshCodeSignals`: add the PyPI branch next to npm.
- One-off after deploy: clear `code_checked_version` for PyPI rows so the daily job re-checks them (runs in GitHub
  Actions, not on Vercel).
- Copy (4 languages): badge tip, no-signals tip and the docs table say npm and PyPI code are checked.
- Tests: zip reader round trip and size cap; scanPython hits and misses (docstring, comment, test file).
- After the first run: open every flagged PyPI item and report false positives.
