/**
 * Python Complete Curriculum Expansion — Brings Python to 6 Published Units / 10 Published Levels (100 unique questions)
 * Original educational content grounded in official Python 3 documentation (https://docs.python.org/3/).
 */

export const PYTHON_FULL_EXPANSION_LEVELS = [
  // Unit 1 (Beginner) — Level 2: Environment, Control Flow & Loops
  {
    id: 'py_level_01_env',
    unitId: 'py_unit_01',
    languageId: 'python',
    unitOrder: 2,
    stage: 'beginner',
    status: 'published',
    title: 'Setup, Conditionals, Loops & range()',
    subtitle: 'Installing Python 3, virtual environments (venv), if/elif/else, for/while loops, break/continue, and enumerate/zip',
    topic: 'Python Setup & Control Flow',
    subtopics: ['Python 3 & venv', 'if / elif / else', 'for / while & range()', 'enumerate() & zip()'],
    estimatedMinutes: 16,
    references: ['https://docs.python.org/3/tutorial/controlflow.html', 'https://docs.python.org/3/library/venv.html'],
    objectives: [
      'Create isolated Python project environments using `python -m venv .venv`.',
      'Write clean conditional branches (`if / elif / else`) and loop iterations with `range()`, `enumerate()`, and `zip()`.',
      'Understand Python’s `for ... else` loop clause (runs when the loop completes without `break`).',
    ],
    concepts: [
      {
        heading: 'Environment Setup, `range()`, `enumerate()`, and `zip()`',
        body: 'Modern Python projects isolate dependencies using `python -m venv .venv`. In loops, avoid manual index counters (`i = 0`) when iterating over sequences; use `for idx, item in enumerate(items):` for index+value pairs and `zip(a, b)` for parallel iteration.',
        code: `# Create and verify isolated environment:
# python3 -m venv .venv
names = ["Asha", "Vikram"]
scores = [92, 87]
for i, (name, sc) in enumerate(zip(names, scores), start=1):
    print(f"{i}. {name}: {sc}")`,
      },
      {
        heading: 'The `for ... else` Pattern',
        body: 'In Python, an `else:` block attached to a `for` or `while` loop executes ONLY if the loop finished normally without hitting a `break` statement — ideal for search loops ("if not found, handle fallback").',
        code: `for n in [2, 4, 6]:
    if n % 2 == 1:
        print("Found odd")
        break
else:
    print("All even")  # Runs because break never fired`,
      },
    ],
    realWorldApplication: 'CLI tools, web scrapers, and automated QA suites use `venv` isolation and `enumerate`/`zip` loops for maintainable Python scripts.',
    questions: [
      { id: 'py_env_q01', type: 'mcq', difficulty: 'easy', prompt: 'Which standard command creates a local virtual environment named `.venv` in Python 3?', options: ['python -m pip install venv', 'python -m venv .venv', 'python --new-env .venv', 'venv init .venv'], correctIndex: 1, hint: 'Invoke the standard-library `venv` module with `-m`.', explanation: '`python -m venv .venv` creates an isolated Python interpreter and `site-packages` directory inside `.venv`.' },
      { id: 'py_env_q02', type: 'predict_output', difficulty: 'easy', prompt: 'What list does `list(range(2, 10, 3))` produce?', options: ['[2, 5, 8]', '[2, 5, 8, 11]', '[3, 6, 9]', '[2, 4, 6, 8]'], correctIndex: 0, hint: 'Start at 2, stop before 10, step by 3.', explanation: '`range(start, stop, step)` excludes `stop`: 2, 5, 8.' },
      { id: 'py_env_q03', type: 'true_false', difficulty: 'easy', prompt: 'In Python, an `else:` block attached to a `for` loop executes only when the loop terminates without hitting `break`.', correctBoolean: true, hint: 'Think of it as `nobreak:` rather than `if-empty:`.', explanation: 'True! If `break` exits the loop early, the loop `else:` block is skipped.' },
      { id: 'py_env_q04', type: 'fill_blank', difficulty: 'easy', prompt: 'Which built-in function yields `(index, value)` pairs while looping over a sequence? `for i, v in ____(items):`', acceptedAnswers: ['enumerate'], caseInsensitive: false, hint: 'Starts with `enum`.', explanation: '`enumerate(iterable, start=0)` produces index-value tuples cleanly.' },
      { id: 'py_env_q05', type: 'mcq', difficulty: 'medium', prompt: 'What does `zip([1, 2, 3], ["a", "b"])` yield by default?', options: ['[(1,"a"), (2,"b"), (3,None)]', '[(1,"a"), (2,"b")] (stops at shortest iterable)', 'Raises ValueError immediately', '[(1,2,3), ("a","b")]'], correctIndex: 1, hint: 'Strict length checking requires `strict=True` (Python 3.10+).', explanation: 'By default `zip()` stops when the shortest input iterable is exhausted.' },
      { id: 'py_env_q06', type: 'predict_output', difficulty: 'medium', prompt: 'What prints from Python’s chained comparison?', codeSnippet: `x = 15\nprint(10 < x <= 15, 10 < x < 15)`, options: ['True True', 'True False', 'False True', 'TypeError'], correctIndex: 1, hint: 'Python chains comparisons as `(10 < x) and (x <= 15)`.', explanation: '`15 <= 15` is `True`, while `15 < 15` is `False` → `True False`.' },
      { id: 'py_env_q07', type: 'find_error', difficulty: 'easy', prompt: 'Why does `if x = 5:` raise a `SyntaxError` in Python?', codeSnippet: `if x = 5:\n    print("five")`, options: ['Assignment `=` cannot be used in an `if` condition; use equality `==` (or walrus `:=` for assign-and-test)', 'Numbers cannot be compared to `5`', '`if` requires parentheses', '`print` needs a semicolon'], correctIndex: 0, hint: 'Use `==` for equality testing.', explanation: 'Python prevents accidental assignment bugs in conditions by forbidding `=` there.' },
      { id: 'py_env_q08', type: 'mcq', difficulty: 'medium', prompt: 'Which statement skips the rest of the current loop iteration and jumps immediately to the next iteration?', options: ['break', 'pass', 'continue', 'skip'], correctIndex: 2, hint: '`pass` is a no-op placeholder; `break` exits the entire loop.', explanation: '`continue` proceeds directly to the next iteration of the enclosing loop.' },
      { id: 'py_env_q09', type: 'arrange_code', difficulty: 'easy', prompt: 'Arrange lines to sum integers `1..5` using a `for` loop:', blocks: [{ id: 'b1', code: 'total = 0' }, { id: 'b2', code: 'for n in range(1, 6):' }, { id: 'b3', code: '    total += n' }, { id: 'b4', code: 'print(total)' }], correctOrder: ['b1', 'b2', 'b3', 'b4'], hint: 'Initialize `total`, iterate `range(1, 6)`, accumulate, print.', explanation: '`range(1, 6)` covers 1..5, printing `15`.' },
      { id: 'py_env_q10', type: 'debug_code', difficulty: 'easy', prompt: 'Fix the loop header so it iterates in reverse from `5` down to `1`:', codeSnippet: `for i in range(5, 0, 1):`, acceptedFixes: ['for i in range(5, 0, -1):'], hint: 'Use a negative step `-1`.', explanation: 'Counting downward requires a negative step (`-1`).' },
    ],
  },

  // Unit 2 (Beginner) — Level 2: Strings, Formatting & Regex Basics
  {
    id: 'py_level_02_strings',
    unitId: 'py_unit_02',
    languageId: 'python',
    unitOrder: 2,
    stage: 'beginner',
    status: 'published',
    title: 'Strings, Slicing, f-Strings & Regular Expressions',
    subtitle: 'Immutable Unicode strings, negative slicing, f-string format specs, .join() performance, and the re module',
    topic: 'Python Strings & Text Processing',
    subtopics: ['String Immutability', 'Slice `[start:stop:step]`', 'f-String Format Specifiers', 're.search & Raw Strings'],
    estimatedMinutes: 17,
    references: ['https://docs.python.org/3/library/stdtypes.html#textseq', 'https://docs.python.org/3/library/re.html'],
    objectives: [
      'Transform text efficiently using `.split()`, `.strip()`, and `"".join(parts)` (`O(n)` instead of `O(n²)` loop concatenation).',
      'Format numbers and alignment concisely with f-strings (`f"{val:.2f}"`).',
      'Author safe regex patterns with raw strings (`r"\\d+"`).',
    ],
    concepts: [
      {
        heading: 'Immutability, Negative Slicing & `"".join()`',
        body: 'Python strings are immutable Unicode sequences. Reversing is idiomatic via `s[::-1]`. When assembling thousands of chunks, collect them in a list and call `"".join(chunks)` once.',
        code: `word = "CodeQuest"
print(word[::-1])       # tseuQedoC
print(f"{3.14159:.2f}") # 3.14`,
      },
      {
        heading: 'Raw Strings & the `re` Module',
        body: 'Always prefix regex patterns with `r""` so backslashes (`\\d`, `\\b`, `\\s`) pass directly to the regex engine rather than being interpreted as Python string escapes.',
        code: `import re
m = re.search(r"\\d+", "XP: 450 pts")
print(m.group(0) if m else "none")  # 450`,
      },
    ],
    realWorldApplication: 'Log parsers, template engines, NLP tokenizers, and input validators rely heavily on f-strings, `.join()`, and compiled regex patterns.',
    questions: [
      { id: 'py_str_q01', type: 'predict_output', difficulty: 'easy', prompt: 'What does `"python"[1:4]` evaluate to?', options: ['pyt', 'yth', 'ytho', 'tho'], correctIndex: 1, hint: 'Index 1 is `y`, stops before index 4 (`o`).', explanation: 'Slices include `start` (`1`) and exclude `stop` (`4`) → `"yth"`.' },
      { id: 'py_str_q02', type: 'true_false', difficulty: 'easy', prompt: 'Executing `s = "hello"; s[0] = "H"` succeeds and mutates the first character in place.', correctBoolean: false, hint: 'Python strings are immutable!', explanation: 'False! Strings raise `TypeError: \'str\' object does not support item assignment`.' },
      { id: 'py_str_q03', type: 'fill_blank', difficulty: 'easy', prompt: 'Which string method joins a list of words with commas into one string? `",".____(words)`', acceptedAnswers: ['join'], caseInsensitive: false, hint: 'Called on the separator string.', explanation: '`",".join(words)` concatenates all strings in `O(total length)` time.' },
      { id: 'py_str_q04', type: 'mcq', difficulty: 'medium', prompt: 'What does `f"{7:03d}"` produce in Python?', options: ['7  ', '007', '7.000', '3d7'], correctIndex: 1, hint: '`03d` means zero-pad integer to width 3.', explanation: 'Format spec `03d` pads integer `7` with leading zeros → `"007"`.' },
      { id: 'py_str_q05', type: 'mcq', difficulty: 'medium', prompt: 'Why should regex patterns in Python be written as raw strings (`r"\\d{4}"`)?', options: ['Makes regex run multithreaded', 'Prevents Python from interpreting backslashes like `\\b` or `\\n` before `re` receives the pattern', 'Automatically anchors at start of string', 'Allows spaces inside digits'], correctIndex: 1, hint: 'Otherwise `"\\b"` becomes ASCII backspace instead of word boundary!', explanation: 'Raw strings pass literal backslashes straight to the `re` engine.' },
      { id: 'py_str_q06', type: 'predict_output', difficulty: 'medium', prompt: 'What does `"  a,b,  ".strip().split(",")` return?', options: ['["a", "b", ""]', '["  a", "b", "  "]', '["a", "b"]', '["ab"]'], correctIndex: 0, hint: 'Trailing comma still produces an empty final field after `strip()`!', explanation: '`strip()` yields `"a,b,"`, and `split(",")` produces `["a", "b", ""]`.' },
      { id: 'py_str_q07', type: 'find_error', difficulty: 'medium', prompt: 'What happens if `re.search(r"xyz", "abc")` returns `None` and you immediately call `.group()`?', codeSnippet: `val = re.search(r"xyz", "abc").group()`, options: ['Returns empty string `""`', 'Raises `AttributeError: \'NoneType\' object has no attribute \'group\'`', 'Returns `False`', 'Returns `0`'], correctIndex: 1, hint: 'Always guard with `if match:` before calling `.group()`.', explanation: '`re.search` returns `None` on no match, so calling `.group()` unguarded raises `AttributeError`.' },
      { id: 'py_str_q08', type: 'mcq', difficulty: 'easy', prompt: 'Which expression reverses any string `s` in idiomatic Python?', options: ['s.reverse()', 'reverse(s)', 's[::-1]', 's[-1:0]'], correctIndex: 2, hint: 'Slice with step `-1`.', explanation: '`s[::-1]` steps backward across the entire string.' },
      { id: 'py_str_q09', type: 'arrange_code', difficulty: 'easy', prompt: 'Arrange lines to normalize whitespace and title-case a name:', blocks: [{ id: 'b1', code: 'raw = "  maya sharma  "' }, { id: 'b2', code: 'clean = raw.strip().title()' }, { id: 'b3', code: 'print(clean)' }], correctOrder: ['b1', 'b2', 'b3'], hint: 'Define `raw`, call `.strip().title()`, print.', explanation: 'Outputs `"Maya Sharma"`.' },
      { id: 'py_str_q10', type: 'debug_code', difficulty: 'medium', prompt: 'Fix the line so `msg` becomes a valid f-string interpolating `xp`:', codeSnippet: `msg = "Earned {xp} XP"`, acceptedFixes: ['msg = f"Earned {xp} XP"', "msg = f'Earned {xp} XP'"], hint: 'Prefix the string literal with `f`.', explanation: 'Adding `f` turns a plain literal into a formatted string literal (f-string).' },
    ],
  },

  // Unit 4 (Intermediate — now PUBLISHED!) — Packaging, venv, Pattern Matching & pytest
  {
    id: 'py_level_04_pkg',
    unitId: 'py_unit_04',
    languageId: 'python',
    unitOrder: 1,
    stage: 'intermediate',
    status: 'published',
    isUnitAssessment: true,
    title: 'Modules, Packaging (pyproject.toml), match/case & Testing',
    subtitle: 'Import system, __name__ == "__main__", structural pattern matching (3.10+), pathlib, and pytest fixtures',
    topic: 'Modular Python & Ecosystem Standards',
    subtopics: ['__name__ == "__main__"', 'pyproject.toml Packaging', 'match / case Structural Matching', 'pytest Assertions & Fixtures'],
    estimatedMinutes: 21,
    references: ['https://docs.python.org/3/tutorial/modules.html', 'https://peps.python.org/pep-0621/'],
    objectives: [
      'Prevent side effects during module imports using `if __name__ == "__main__":`.',
      'Use Python 3.10+ structural pattern matching (`match / case`) on dicts, tuples, and classes.',
      'Write clean unit tests using `pytest` functions, `pytest.raises`, and reusable fixtures.',
    ],
    concepts: [
      {
        heading: 'Modules, `if __name__ == "__main__":` & `pathlib.Path`',
        body: 'When Python executes a script directly, `__name__` equals `"__main__"`; when imported by another module, `__name__` equals the module path. Guard executable entrypoints so importing helper functions never triggers scripts unexpectedly. Use `pathlib.Path` for OS-independent paths.',
        code: `from pathlib import Path

def count_py_files(folder: Path) -> int:
    return sum(1 for p in folder.glob("*.py") if p.is_file())

if __name__ == "__main__":
    print(count_py_files(Path(".")))`,
      },
      {
        heading: 'Structural Pattern Matching (`match / case`)',
        body: 'PEP 634 adds `match / case` for destructuring nested dicts, tuples, or dataclasses cleanly with guard clauses (`if cond`).',
        code: `def route(event: dict) -> str:
    match event:
        case {"type": "xp", "amount": n} if n > 0:
            return f"+{n} XP"
        case {"type": "reset"}:
            return "RESET"
        case _:
            return "UNKNOWN"`,
      },
    ],
    realWorldApplication: 'Modern Python libraries (Pydantic, Ruff, FastAPI) use `pyproject.toml`, `pathlib`, `match/case`, and `pytest` across CI/CD pipelines.',
    questions: [
      { id: 'py_pkg_q01', type: 'mcq', difficulty: 'easy', prompt: 'When `utils.py` is imported via `import utils`, what is the value of `__name__` inside `utils.py`?', options: ['"__main__"', '"utils"', '"__init__"', 'None'], correctIndex: 1, hint: 'It is `"__main__"` only when executed directly.', explanation: 'Imported modules receive their module name (`"utils"`) as `__name__`.' },
      { id: 'py_pkg_q02', type: 'mcq', difficulty: 'easy', prompt: 'Which modern file replaces legacy `setup.py` for declaring Python package metadata and build dependencies (PEP 621)?', options: ['package.json', 'pyproject.toml', 'requirements.ini', 'Makefile.py'], correctIndex: 1, hint: 'TOML configuration file at repo root.', explanation: '`pyproject.toml` is the standard PEP 518/621 configuration file for Python packaging and tooling.' },
      { id: 'py_pkg_q03', type: 'multiple_select', difficulty: 'medium', prompt: 'Which operations work cleanly with `pathlib.Path`?', options: ['Joining paths with `/` (`base / "logs" / "app.log"`)', 'Reading UTF-8 text via `p.read_text(encoding="utf-8")`', 'Checking existence with `p.exists()`', 'Mutating strings inside the file via `p[0] = "a"`'], correctIndices: [0, 1, 2], hint: '`Path` objects override `/` (`__truediv__`) for cross-platform joins.', explanation: '`Path` supports `/`, `read_text()`, `write_text()`, and `exists()`, not direct character indexing.' },
      { id: 'py_pkg_q04', type: 'predict_output', difficulty: 'medium', prompt: 'What does `match (1, 2):` return?', codeSnippet: `point = (1, 2)\nmatch point:\n    case (0, 0): res = "origin"\n    case (1, y): res = f"y={y}"\n    case _: res = "other"\nprint(res)`, options: ['origin', 'y=2', 'other', 'SyntaxError'], correctIndex: 1, hint: 'The pattern `(1, y)` binds `y = 2`!', explanation: 'Structural matching extracts `y = 2` and outputs `"y=2"`.' },
      { id: 'py_pkg_q05', type: 'fill_blank', difficulty: 'easy', prompt: 'Which `pytest` context manager asserts that a block raises `ValueError`? `with pytest.____(ValueError):`', acceptedAnswers: ['raises'], caseInsensitive: false, hint: 'Verb for triggering an exception.', explanation: '`with pytest.raises(ValueError):` passes only if the block raises `ValueError`.' },
      { id: 'py_pkg_q06', type: 'true_false', difficulty: 'easy', prompt: 'In Python, `case _:` at the bottom of a `match` statement acts as a wildcard catch-all branch that binds no variable name.', correctBoolean: true, hint: 'Matches any value not handled above.', explanation: 'True! `_` is the irrefutable wildcard pattern.' },
      { id: 'py_pkg_q07', type: 'find_error', difficulty: 'medium', prompt: 'What happens with circular imports when `a.py` runs `from b import B` at top level and `b.py` runs `from a import A` at top level?', codeSnippet: `# a.py: from b import B\n# b.py: from a import A`, options: ['Raises `ImportError` (partially initialized module) because neither finishes defining its symbols before the other reads them', 'Python merges both files automatically', 'Runs twice faster', 'Silently skips `b.py`'], correctIndex: 0, hint: 'Break circular imports by moving shared types to a third module or importing locally inside a function.', explanation: 'Top-level circular `from X import Y` imports fail with `ImportError` on partially initialized modules.' },
      { id: 'py_pkg_q08', type: 'mcq', difficulty: 'medium', prompt: 'Which standard-library module in Python measures small code snippets reliably for micro-benchmarking?', options: ['datetime', 'timeit', 'calendar', 'clock'], correctIndex: 1, hint: 'Name combines `time` + `it`.', explanation: '`timeit` runs repeated loops with GC disabled during timing to reduce noise.' },
      { id: 'py_pkg_q09', type: 'arrange_code', difficulty: 'easy', prompt: 'Arrange a safe script entrypoint guard:', blocks: [{ id: 'b1', code: 'def main():' }, { id: 'b2', code: '    print("Ready")' }, { id: 'b3', code: 'if __name__ == "__main__":' }, { id: 'b4', code: '    main()' }], correctOrder: ['b1', 'b2', 'b3', 'b4'], hint: 'Define `main`, then guard with `if __name__ == "__main__":`.', explanation: 'Prevents `main()` from running during unit-test imports.' },
      { id: 'py_pkg_q10', type: 'debug_code', difficulty: 'medium', prompt: 'Fix the import so it imports `Counter` from `collections`:', codeSnippet: `from collection import Counter`, acceptedFixes: ['from collections import Counter'], hint: 'Module name is plural (`collections`).', explanation: 'The standard library module is `collections` (plural).' },
    ],
  },

  // Unit 6 (Advanced — now PUBLISHED!) — Asyncio, Concurrency, GIL & Algorithms
  {
    id: 'py_level_06_async',
    unitId: 'py_unit_06',
    languageId: 'python',
    unitOrder: 1,
    stage: 'advanced',
    status: 'published',
    isUnitAssessment: true,
    title: 'Asyncio Event Loop, Concurrency, GIL & Algorithmic Complexity',
    subtitle: 'async/await coroutines, asyncio.gather/TaskGroup, threading vs multiprocessing under the GIL, and Big-O',
    topic: 'Asyncio, GIL & Python Algorithms',
    subtopics: ['asyncio.gather & TaskGroup', 'GIL: I/O vs CPU-Bound', 'heapq & bisect', 'Time/Space Complexity'],
    estimatedMinutes: 24,
    references: ['https://docs.python.org/3/library/asyncio.html', 'https://docs.python.org/3/library/heapq.html'],
    objectives: [
      'Choose correctly among `asyncio` (high-concurrency I/O), `threading` (blocking I/O), and `multiprocessing` (CPU-bound parallelism).',
      'Run independent coroutines concurrently with `asyncio.gather(...)` or Python 3.11+ `asyncio.TaskGroup`.',
      'Use `collections.deque`, `heapq` (min-heap), and `bisect` for optimal `O(log n)` / `O(1)` algorithmic solutions.',
    ],
    concepts: [
      {
        heading: 'Choosing `asyncio`, `threading`, or `multiprocessing`',
        body: 'In CPython, the **Global Interpreter Lock (GIL)** allows only one thread to execute Python bytecode at a time. Therefore: use **`asyncio`** for thousands of concurrent network/HTTP I/O calls, **`threading`** for blocking legacy C/I/O libraries, and **`multiprocessing`** (or `ProcessPoolExecutor`) to parallelize CPU-bound work across multiple CPU cores.',
        code: `import asyncio

async def fetch(ms: int) -> int:
    await asyncio.sleep(ms / 1000)
    return ms

async def main() -> None:
    results = await asyncio.gather(fetch(10), fetch(20))
    print(results)  # [10, 20] concurrently!`,
      },
      {
        heading: 'Min-Heap (`heapq`) & Binary Search (`bisect`)',
        body: '`heapq` turns a plain Python list into an `O(log n)` **min-heap** (`heappush`, `heappop`). `bisect.bisect_left` finds insertion points in sorted lists in `O(log n)` time.',
        code: `import heapq
pq = [40, 10, 30]
heapq.heapify(pq)
print(heapq.heappop(pq))  # 10 (smallest!)`,
      },
    ],
    realWorldApplication: 'FastAPI, aiohttp crawlers, Celery workers, and ML preprocessing pipelines combine `asyncio`, `ProcessPoolExecutor`, and `heapq` scheduling.',
    questions: [
      { id: 'py_asy_q01', type: 'mcq', difficulty: 'medium', prompt: 'Which concurrency tool best parallelizes a CPU-bound image-processing loop across 8 CPU cores in standard CPython (with GIL)?', options: ['asyncio', 'threading.Thread', 'concurrent.futures.ProcessPoolExecutor (multiprocessing)', 'itertools.cycle'], correctIndex: 2, hint: 'Each process gets its own Python interpreter and separate GIL.', explanation: '`multiprocessing` / `ProcessPoolExecutor` bypasses the GIL across CPU cores.' },
      { id: 'py_asy_q02', type: 'mcq', difficulty: 'easy', prompt: 'In Python’s `heapq` module, what ordering does the heap maintain by default?', options: ['Max-heap (largest at index 0)', 'Min-heap (smallest at index 0)', 'FIFO queue', 'Sorted ascending across every index'], correctIndex: 1, hint: 'Negate values when you need a max-heap in `heapq`.', explanation: '`heapq` implements a binary min-heap where `pq[0]` is always the smallest item.' },
      { id: 'py_asy_q03', type: 'true_false', difficulty: 'easy', prompt: 'Calling an `async def` coroutine function without `await` or scheduling it as a Task executes its body immediately.', correctBoolean: false, hint: 'It returns an unawaited coroutine object!', explanation: 'False! Calling `fn()` returns a coroutine object; execution begins only when awaited or scheduled on the event loop.' },
      { id: 'py_asy_q04', type: 'fill_blank', difficulty: 'medium', prompt: 'Which `asyncio` function runs multiple coroutines concurrently and returns a list of their results in input order? `await asyncio.____(a(), b())`', acceptedAnswers: ['gather'], caseInsensitive: false, hint: 'Six-letter word meaning collect together.', explanation: '`asyncio.gather(*aws)` schedules coroutines concurrently and preserves result order.' },
      { id: 'py_asy_q05', type: 'multiple_select', difficulty: 'medium', prompt: 'Which operations run in `O(1)` average or amortized time in Python?', options: ['`list.append(x)`', '`dict[key]` lookup', '`deque.popleft()`', '`list.pop(0)` on a 100,000-item list'], correctIndices: [0, 1, 2], hint: '`list.pop(0)` shifts every remaining element left → `O(n)`.', explanation: '`list.append`, `dict` lookup, and `deque.popleft` are `O(1)`; `list.pop(0)` is `O(n)`.' },
      { id: 'py_asy_q06', type: 'find_error', difficulty: 'hard', prompt: 'Why does calling `time.sleep(5)` inside an `async def` FastAPI endpoint freeze ALL other concurrent requests on that worker?', codeSnippet: `async def slow():\n    time.sleep(5)  # Blocks entire event loop thread!`, options: ['`time.sleep` is synchronous and blocks the single-threaded event loop — use `await asyncio.sleep(5)`!', '`time.sleep` crashes Python 3.12', '`async def` cannot return `None`', 'FastAPI ignores `async def`'], correctIndex: 0, hint: 'Never call blocking I/O or `time.sleep` directly on an event loop.', explanation: '`time.sleep` halts the event loop thread; `await asyncio.sleep` yields control to other tasks.' },
      { id: 'py_asy_q07', type: 'predict_output', difficulty: 'medium', prompt: 'What does `bisect.bisect_left([10, 20, 20, 30], 20)` return?', options: ['0', '1', '2', '3'], correctIndex: 1, hint: '`bisect_left` returns the FIRST index where `20` can be inserted while keeping sorted order.', explanation: 'Index `1` is the leftmost insertion position for `20`.' },
      { id: 'py_asy_q08', type: 'mcq', difficulty: 'medium', prompt: 'What Python 3.11+ construct provides structured concurrency so child tasks are automatically awaited or cancelled together if one fails?', options: ['asyncio.TaskGroup', 'threading.Barrier', 'functools.partial', 'queue.Queue'], correctIndex: 0, hint: 'Used via `async with asyncio.TaskGroup() as tg:`.', explanation: '`asyncio.TaskGroup` enforces structured concurrency and raises `ExceptionGroup` on failures.' },
      { id: 'py_asy_q09', type: 'arrange_code', difficulty: 'easy', prompt: 'Arrange lines to execute an async `main()` coroutine:', blocks: [{ id: 'b1', code: 'import asyncio' }, { id: 'b2', code: 'async def main():' }, { id: 'b3', code: '    print("done")' }, { id: 'b4', code: 'asyncio.run(main())' }], correctOrder: ['b1', 'b2', 'b3', 'b4'], hint: 'Import, define `async def main()`, launch via `asyncio.run(main())`.', explanation: '`asyncio.run()` creates an event loop, runs `main()`, and closes resources cleanly.' },
      { id: 'py_asy_q10', type: 'debug_code', difficulty: 'easy', prompt: 'Replace the blocking sleep inside a coroutine with its non-blocking `asyncio` equivalent:', codeSnippet: `time.sleep(1)`, acceptedFixes: ['await asyncio.sleep(1)'], hint: 'Use `await asyncio.sleep(1)`.', explanation: '`await asyncio.sleep(1)` suspends only the current coroutine without stalling the event loop.' },
    ],
  },
];
