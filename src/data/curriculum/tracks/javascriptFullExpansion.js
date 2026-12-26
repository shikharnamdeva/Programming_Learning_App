/**
 * JavaScript Complete Curriculum Expansion — Brings JavaScript to 5 Published Units / 10 Published Levels (100 unique questions)
 * Original educational content grounded in MDN Web Docs (https://developer.mozilla.org/en-US/docs/Web/JavaScript).
 */

export const JAVASCRIPT_FULL_EXPANSION_LEVELS = [
  // Unit 1 (Beginner) — Level 2: Runtime, Control Flow, Functions & Hoisting
  {
    id: 'js_level_01_flow',
    unitId: 'js_unit_01',
    languageId: 'javascript',
    unitOrder: 2,
    stage: 'beginner',
    status: 'published',
    title: 'Functions, Hoisting, TDZ, Loops & Truthy/Falsy Rules',
    subtitle: 'Temporal Dead Zone (TDZ), function declarations vs expressions, for..of vs for..in, and strict equality edge cases',
    topic: 'JavaScript Execution & Control Flow',
    subtopics: ['Temporal Dead Zone (TDZ)', 'for..of vs for..in', 'Falsy Values (All 8)', 'Default Parameters'],
    estimatedMinutes: 16,
    references: ['https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Control_flow_and_error_handling'],
    objectives: [
      'Avoid `ReferenceError` inside the Temporal Dead Zone (`let`/`const` before initialization).',
      'Distinguish `for..of` (iterates values) from `for..in` (iterates enumerable string property keys).',
      'List JavaScript’s exact falsy values (`false`, `0`, `-0`, `0n`, `""`, `null`, `undefined`, `NaN`).',
    ],
    concepts: [
      {
        heading: 'Temporal Dead Zone (TDZ) & `for..of` vs `for..in`',
        body: 'Accessing a `let` or `const` variable before its declaration line executes throws a `ReferenceError` (the TDZ) — catching bugs that legacy `var` silently hid as `undefined`. Use `for (const v of arr)` for arrays/iterables (`Set`, `Map`, strings) and avoid `for..in` on arrays (which yields string keys and inherited properties).',
        code: `const items = ["a", "b"];
for (const val of items) console.log(val); // "a", "b" (values!)
for (const key in items) console.log(key); // "0", "1" (string keys!)`,
      },
    ],
    realWorldApplication: 'Strict ES modules, ESLint rules, and TypeScript targets enforce TDZ safety and `for..of` iteration across React/Node codebases.',
    questions: [
      { id: 'js_flw_q01', type: 'mcq', difficulty: 'easy', prompt: 'Which loop iterates directly over the VALUES of an array, `Set`, `Map`, or string?', options: ['for..in', 'for..of', 'while..in', 'switch..of'], correctIndex: 1, hint: '`of` = values; `in` = enumerable keys.', explanation: '`for..of` invokes the `[Symbol.iterator]` protocol to yield values.' },
      { id: 'js_flw_q02', type: 'predict_output', difficulty: 'medium', prompt: 'What happens when reading a `const` variable before its declaration line in the same block?', codeSnippet: `console.log(score);\nconst score = 100;`, options: ['undefined', 'null', 'ReferenceError (Temporal Dead Zone)', '100'], correctIndex: 2, hint: '`let` and `const` cannot be accessed before initialization.', explanation: 'Accessing `score` in the Temporal Dead Zone throws `ReferenceError`.' },
      { id: 'js_flw_q03', type: 'multiple_select', difficulty: 'easy', prompt: 'Which values are **falsy** in JavaScript?', options: ['`0`', '`""` (empty string)', '`[]` (empty array)', '`NaN`'], correctIndices: [0, 1, 3], hint: 'ALL objects and arrays (even empty `[]` and `{}`) are TRUTHY!', explanation: '`0`, `""`, and `NaN` are falsy; `[]` is an object so `Boolean([]) === true`.' },
      { id: 'js_flw_q04', type: 'true_false', difficulty: 'easy', prompt: 'In JavaScript, `NaN === NaN` evaluates to `true`.', correctBoolean: false, hint: 'IEEE 754 floating-point rule: `NaN` is never equal to itself — use `Number.isNaN(x)`!', explanation: 'False! `NaN === NaN` is always `false`; check with `Number.isNaN(x)`.' },
      { id: 'js_flw_q05', type: 'fill_blank', difficulty: 'easy', prompt: 'Which strict equality operator checks both value AND type with zero implicit coercion? `a ____ b`', acceptedAnswers: ['==='], caseInsensitive: false, hint: 'Three equals signs.', explanation: '`===` avoids coercion traps like `0 == ""` returning `true`.' },
      { id: 'js_flw_q06', type: 'mcq', difficulty: 'medium', prompt: 'What does `typeof null` famously return in JavaScript due to a legacy 1995 spec quirk?', options: ['"null"', '"undefined"', '"object"', '"symbol"'], correctIndex: 2, hint: 'Always test `val === null` directly!', explanation: '`typeof null` returns `"object"` for historical backwards compatibility.' },
      { id: 'js_flw_q07', type: 'find_error', difficulty: 'easy', prompt: 'Why is `if (userInput == 0)` risky in form validation?', codeSnippet: `if ("" == 0) { /* TRUE! */ }`, options: ['Loose equality `==` coerces empty string `""` to `0`, falsely treating blank input as zero! Use `===`', 'Strings cannot be compared', '`if` forbids numbers', 'Syntax error'], correctIndex: 0, hint: 'Always prefer `===`.', explanation: 'Loose `==` performs implicit ToNumber coercion on `""`.' },
      { id: 'js_flw_q08', type: 'mcq', difficulty: 'medium', prompt: 'What is the difference between `Number.isNaN("abc")` and global `isNaN("abc")`?', options: ['Both return `true`', '`Number.isNaN("abc")` returns `false` (no coercion); global `isNaN("abc")` coerces `"abc"` to `NaN` and returns `true`', 'Both throw TypeError', 'Global `isNaN` is stricter'], correctIndex: 1, hint: 'Always prefer `Number.isNaN()`!', explanation: '`Number.isNaN` checks strictly if the value is already the `NaN` number.' },
      { id: 'js_flw_q09', type: 'arrange_code', difficulty: 'easy', prompt: 'Arrange lines to sum values of an array using `for..of`:', blocks: [{ id: 'b1', code: 'let sum = 0;' }, { id: 'b2', code: 'for (const n of [4, 6, 10]) {' }, { id: 'b3', code: '  sum += n;\n}' }, { id: 'b4', code: 'console.log(sum);' }], correctOrder: ['b1', 'b2', 'b3', 'b4'], hint: 'Init `sum`, loop `for..of`, add `n`, log.', explanation: 'Prints `20`.' },
      { id: 'js_flw_q10', type: 'debug_code', difficulty: 'easy', prompt: 'Fix the equality check so `"5"` and `5` are NOT considered equal:', codeSnippet: `if (val == 5)`, acceptedFixes: ['if (val === 5)'], hint: 'Switch `==` to strict `===`.', explanation: '`===` prevents implicit string-to-number coercion.' },
    ],
  },

  // Unit 2 (Beginner) — Level 2: Strings, Date, JSON & Error Handling
  {
    id: 'js_level_02_err',
    unitId: 'js_unit_02',
    languageId: 'javascript',
    unitOrder: 2,
    stage: 'beginner',
    status: 'published',
    title: 'Error Handling, JSON Serialization, Template Literals & Regex',
    subtitle: 'try/catch/finally, custom Error subclasses, JSON.parse safety, tagged templates, and RegExp flags',
    topic: 'JavaScript Safety & Serialization',
    subtopics: ['JSON.parse / stringify', 'try / catch / finally', 'Custom Error Classes', 'Regex g/i Flags'],
    estimatedMinutes: 17,
    references: ['https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON'],
    objectives: [
      'Guard untrusted `JSON.parse()` calls inside `try / catch` blocks and handle non-serializable values (`undefined`, `BigInt`, circular refs).',
      'Throw informative `new Error(...)` instances instead of raw strings so stack traces stay intact.',
    ],
    concepts: [
      {
        heading: 'Safe `JSON.parse()` & Throwing `Error` Objects',
        body: 'Calling `JSON.parse(badStr)` throws a `SyntaxError`. Always wrap untrusted JSON inputs in `try / catch`. Remember `JSON.stringify` silently drops `undefined` object values and functions, and throws `TypeError` on `BigInt` or circular references!',
        code: `function safeParse(raw, fallback = null) {
  try { return JSON.parse(raw); }
  catch { return fallback; }
}`,
      },
    ],
    realWorldApplication: 'LocalStorage readers, REST webhook handlers, and browser state hydration rely on defensive `safeParse` helpers and typed `Error` classes.',
    questions: [
      { id: 'js_err_q01', type: 'mcq', difficulty: 'easy', prompt: 'What does `JSON.stringify({ a: 1, b: undefined, c: () => {} })` produce?', options: ['{"a":1,"b":null}', '{"a":1}', 'Throws SyntaxError', '{"a":1,"b":"undefined"}'], correctIndex: 1, hint: 'JSON omits keys whose values are `undefined` or functions!', explanation: 'JSON only represents objects, arrays, strings, numbers, booleans, and `null`.' },
      { id: 'js_err_q02', type: 'true_false', difficulty: 'easy', prompt: 'Calling `JSON.parse("{bad}")` returns `null` silently rather than throwing an exception.', correctBoolean: false, hint: 'Always wrap untrusted `JSON.parse` inside `try / catch`!', explanation: 'False! Invalid JSON throws `SyntaxError`.' },
      { id: 'js_err_q03', type: 'fill_blank', difficulty: 'easy', prompt: 'Which method converts a JavaScript object into a JSON string? `JSON.____(obj)`', acceptedAnswers: ['stringify'], caseInsensitive: false, hint: 'Turns an object into a string.', explanation: '`JSON.stringify` serializes JS values to JSON text.' },
      { id: 'js_err_q04', type: 'mcq', difficulty: 'medium', prompt: 'Why should you write `throw new Error("Bad input")` instead of `throw "Bad input"`?', options: ['Strings are banned with `throw`', '`Error` instances preserve `.message`, `.name`, and `.stack` traces for debugging and monitoring tools', 'Strings run slower', '`catch` cannot catch strings'], correctIndex: 1, hint: 'Sentry/Datadog and DevTools rely on `.stack`.', explanation: 'Always throw `Error` (or subclasses) so stack traces are captured.' },
      { id: 'js_err_q05', type: 'predict_output', difficulty: 'medium', prompt: 'Does `finally` run even when `try` executes `return`?', codeSnippet: `function f() {\n  try { return "A"; }\n  finally { console.log("CLEAN"); }\n}\nconsole.log(f());`, options: ['A', 'CLEAN then A', 'A then CLEAN', 'Error'], correctIndex: 1, hint: '`finally` runs right before the function actually returns!', explanation: '`CLEAN` logs during exit before `f()` returns `"A"`.' },
      { id: 'js_err_q06', type: 'mcq', difficulty: 'easy', prompt: 'What does the `i` flag on a JavaScript RegExp (`/hello/i`) enable?', options: ['Integer matching', 'Case-insensitive matching', 'Global replace', 'Multiline mode'], correctIndex: 1, hint: '`i` = insensitive.', explanation: '`/hello/i` matches `"Hello"`, `"HELLO"`, etc.' },
      { id: 'js_err_q07', type: 'find_error', difficulty: 'medium', prompt: 'Why does `JSON.stringify(obj)` throw `TypeError: Converting circular structure to JSON`?', codeSnippet: `const a = {}; a.self = a;\nJSON.stringify(a);`, options: ['JSON trees cannot encode cyclic object references', '`self` is a reserved keyword', 'Empty objects cannot be stringified', '`const` forbids mutation'], correctIndex: 0, hint: 'Use a replacer or avoid circular links before serializing.', explanation: 'JSON is strictly a tree format and rejects cyclic graphs.' },
      { id: 'js_err_q08', type: 'mcq', difficulty: 'easy', prompt: 'Which method parses an integer strictly in base 10 without octal surprises?', options: ['parseInt(s, 10)', 'parse(s)', 'toInt(s)', 'Math.int(s)'], correctIndex: 0, hint: 'Always supply radix `10`.', explanation: '`parseInt(s, 10)` explicitly specifies decimal radix.' },
      { id: 'js_err_q09', type: 'arrange_code', difficulty: 'easy', prompt: 'Arrange lines for a safe JSON parser helper:', blocks: [{ id: 'b1', code: 'function parseSafe(txt) {' }, { id: 'b2', code: '  try { return JSON.parse(txt); }' }, { id: 'b3', code: '  catch { return null; }' }, { id: 'b4', code: '}' }], correctOrder: ['b1', 'b2', 'b3', 'b4'], hint: 'Function header, `try JSON.parse`, `catch return null`, close.', explanation: 'Returns `null` safely on malformed JSON.' },
      { id: 'js_err_q10', type: 'debug_code', difficulty: 'easy', prompt: 'Fix the regex replace so ALL hyphens are replaced (add global `g` flag):', codeSnippet: `slug.replace(/-/, "_")`, acceptedFixes: ['slug.replace(/-/g, "_")', "slug.replace(/-/g, '_')", 'slug.replaceAll("-", "_")'], hint: 'Add `g` flag or use `.replaceAll`.', explanation: 'Without `/g`, `.replace()` only replaces the first match.' },
    ],
  },

  // Unit 3 (Intermediate) — Level 2: Map, Set, Storage & Modern Browser APIs
  {
    id: 'js_level_03_coll',
    unitId: 'js_unit_03',
    languageId: 'javascript',
    unitOrder: 2,
    stage: 'intermediate',
    status: 'published',
    title: 'Map, Set, WeakMap, Web Storage & Class OOP',
    subtitle: 'Map vs plain Object, O(1) Set deduplication, WeakMap GC safety, ES6 class inheritance, and localStorage caveats',
    topic: 'JavaScript Collections & Web APIs',
    subtopics: ['Map vs Plain Object', 'WeakMap & Garbage Collection', 'ES6 class extends / super', 'localStorage Limits & Security'],
    estimatedMinutes: 20,
    references: ['https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map'],
    objectives: [
      'Choose `Map` over plain `{}` when keys are arbitrary types, dynamic user input (avoiding prototype pollution!), or require `.size` and insertion order.',
      'Use `WeakMap` for private object metadata without leaking memory after objects are discarded.',
    ],
    concepts: [
      {
        heading: 'Why `Map` Beats `{}` for Dynamic Keys',
        body: 'Plain objects inherit keys like `"toString"` and `"__proto__"` from `Object.prototype` — making dynamic user lookups (`dict[userKey]`) risky! `Map` accepts ANY key type (even objects), exposes `.size` in `O(1)`, preserves insertion order, and has zero prototype key collisions.',
        code: `const cache = new Map();
cache.set("u1", { xp: 200 });
console.log(cache.get("toString")); // undefined (safe!)
console.log(cache.size);            // 1`,
      },
    ],
    realWorldApplication: 'Auth caches, React internal fiber maps, and rate-limiter tables use `Map`/`Set`/`WeakMap` for safe `O(1)` lookup without prototype pollution.',
    questions: [
      { id: 'js_col_q01', type: 'mcq', difficulty: 'medium', prompt: 'What key types can a JavaScript `Map` store that a plain object `{}` cannot store without stringifying?', options: ['Only strings', 'Objects, functions, numbers, and symbols preserved by identity', 'Only integers', 'Only booleans'], correctIndex: 1, hint: 'Plain objects coerce keys to strings or symbols.', explanation: '`Map` preserves arbitrary key types including object references and numeric keys.' },
      { id: 'js_col_q02', type: 'true_false', difficulty: 'easy', prompt: 'Sensitive secrets like private API keys or raw passwords should be stored in browser `localStorage` because it is encrypted from JavaScript.', correctBoolean: false, hint: '`localStorage` is plaintext and readable by ANY script on the same origin (XSS risk)!', explanation: 'False! Never store secrets, raw passwords, or server API keys in `localStorage`.' },
      { id: 'js_col_q03', type: 'fill_blank', difficulty: 'easy', prompt: 'Which property returns the element count of a JavaScript `Set` or `Map`? `mySet.____`', acceptedAnswers: ['size'], caseInsensitive: false, hint: 'Arrays use `.length`; `Set`/`Map` use `.____`.', explanation: '`Set.prototype.size` and `Map.prototype.size` return count in `O(1)`.' },
      { id: 'js_col_q04', type: 'mcq', difficulty: 'medium', prompt: 'Why is `WeakMap` ideal for attaching metadata to DOM nodes or objects?', options: ['Keys are held weakly, allowing garbage collection when no other reference to the key exists', 'It automatically syncs across browser tabs', 'It stores strings in IndexedDB', 'It sorts keys alphabetically'], correctIndex: 0, hint: 'Prevents memory leaks in long-lived SPAs!', explanation: 'Weak references do not prevent GC of discarded key objects.' },
      { id: 'js_col_q05', type: 'predict_output', difficulty: 'easy', prompt: 'What does `new Set([1, 2, 2, 3, 1]).size` evaluate to?', options: ['5', '3', '2', 'undefined'], correctIndex: 1, hint: '`Set` stores only unique values.', explanation: 'Unique elements are `{1, 2, 3}` → `.size === 3`.' },
      { id: 'js_col_q06', type: 'find_error', difficulty: 'medium', prompt: 'In an ES6 subclass constructor, why must `super(...)` be called before reading or writing `this`?', codeSnippet: `class Pro extends User {\n  constructor(tier) { this.tier = tier; super(); }\n}`, options: ['JavaScript throws `ReferenceError: Must call super constructor in derived class before accessing \'this\'`', '`extends` requires `new`', '`tier` is reserved', 'Classes cannot have constructors'], correctIndex: 0, hint: 'Parent constructor initializes `this` in derived classes.', explanation: 'Always invoke `super(...)` before referencing `this` inside a subclass constructor.' },
      { id: 'js_col_q07', type: 'mcq', difficulty: 'easy', prompt: 'Which method checks whether a `Map` or `Set` contains an entry in `O(1)` average time?', options: ['.includes()', '.has()', '.contains()', '.exists()'], correctIndex: 1, hint: 'Three-letter method name.', explanation: '`map.has(key)` and `set.has(val)` check membership in `O(1)` average time.' },
      { id: 'js_col_q08', type: 'mcq', difficulty: 'medium', prompt: 'Why is checking `obj[userInput]` on a plain object vulnerable when `userInput === "constructor"`?', options: ['Plain objects inherit `constructor` and `toString` from `Object.prototype` (use `Map` or `Object.hasOwn(obj, key)` instead)', 'It deletes `obj`', 'It triggers CORS', 'It makes `obj` read-only'], correctIndex: 0, hint: 'ES2022 added `Object.hasOwn(obj, key)`.', explanation: '`Map` or `Object.hasOwn()` avoids prototype-chain collisions.' },
      { id: 'js_col_q09', type: 'arrange_code', difficulty: 'easy', prompt: 'Arrange lines to deduplicate an array using `Set` and spread syntax:', blocks: [{ id: 'b1', code: 'const raw = [4, 2, 4, 8];' }, { id: 'b2', code: 'const unique = [...new Set(raw)];' }, { id: 'b3', code: 'console.log(unique.length);' }], correctOrder: ['b1', 'b2', 'b3'], hint: 'Create `raw`, spread `new Set(raw)`, print length (`3`).', explanation: 'Produces `[4, 2, 8]` cleanly.' },
      { id: 'js_col_q10', type: 'debug_code', difficulty: 'easy', prompt: 'Fix the method name used to read an entry from a `Map`:', codeSnippet: `const val = myMap.fetch("token");`, acceptedFixes: ['const val = myMap.get("token");', "const val = myMap.get('token');"], hint: '`Map` pairs `.set(k, v)` with `.get(k)`.', explanation: '`myMap.get(key)` retrieves the value for `key`.' },
    ],
  },

  // Unit 5 (Advanced — now PUBLISHED!) — ES Modules, Web Workers, Performance & Security
  {
    id: 'js_level_05_esm',
    unitId: 'js_unit_05',
    languageId: 'javascript',
    unitOrder: 1,
    stage: 'advanced',
    status: 'published',
    isUnitAssessment: true,
    title: 'ES Modules, Generators, Debouncing, Web Workers & Security',
    subtitle: 'Static ESM tree-shaking, dynamic import(), debounce/throttle, Web Workers, and postMessage origin validation',
    topic: 'Production JavaScript Architecture',
    subtopics: ['ESM Tree-Shaking & import()', 'Debounce vs Throttle', 'Web Workers Offloading', 'postMessage Origin Checks'],
    estimatedMinutes: 24,
    references: ['https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules', 'https://developer.mozilla.org/en-US/docs/Web/API/Window/postMessage'],
    objectives: [
      'Reduce initial JS bundle size via static ES module named exports and lazy `import(...)` code splitting.',
      'Smooth scroll/input performance using debounce/throttle and offload heavy CPU tasks to Web Workers.',
      'Always verify `event.origin` inside `window.addEventListener("message", ...)` when integrating embedded iframes.',
    ],
    concepts: [
      {
        heading: 'Debounce vs Throttle & Secure `postMessage`',
        body: '**Debouncing** delays execution until input pauses (great for search boxes). **Throttling** guarantees execution at most once per interval (great for scroll/resize). When communicating with embedded iframes via `postMessage`, ALWAYS verify `event.origin === "https://trusted.example"` before trusting `event.data`!',
        code: `function debounce(fn, delayMs) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delayMs);
  };
}`,
      },
    ],
    realWorldApplication: 'Vite code splitting, Monaco Editor Web Workers, search autocomplete, and OneCompiler iframe bridges rely directly on these patterns.',
    questions: [
      { id: 'js_esm_q01', type: 'mcq', difficulty: 'easy', prompt: 'What is the difference between **debouncing** and **throttling** a high-frequency event handler?', options: ['Debounce fires only after events stop for `delayMs`; throttle fires at most once every `delayMs` while events continue', 'They are identical', 'Throttle blocks the main thread', 'Debounce requires Web Workers'], correctIndex: 0, hint: 'Search-as-you-type = debounce; scroll tracking = throttle.', explanation: 'Debounce resets the timer on every event; throttle rate-limits steady invocations.' },
      { id: 'js_esm_q02', type: 'mcq', difficulty: 'medium', prompt: 'When listening to `window.addEventListener("message", (event) => ...)` for iframe communication, what security check is mandatory?', options: ['Checking `event.origin` strictly matches the expected trusted origin URL', 'Checking `event.data.length > 0`', 'Checking `navigator.onLine`', 'Setting `Access-Control-Allow-Origin: *`'], correctIndex: 0, hint: 'Without an origin check, ANY malicious tab or iframe can spoof messages!', explanation: 'Validating `event.origin` blocks cross-origin message spoofing attacks.' },
      { id: 'js_esm_q03', type: 'true_false', difficulty: 'easy', prompt: 'Dynamic `import("./HeavyChart.js")` returns a `Promise` enabling lazy route-level code splitting in Vite and modern browsers.', correctBoolean: true, hint: 'Used directly by `React.lazy(() => import(...))`.', explanation: 'True! Dynamic `import()` loads ES module chunks on demand asynchronously.' },
      { id: 'js_esm_q04', type: 'fill_blank', difficulty: 'easy', prompt: 'Which browser API runs heavy CPU-bound JavaScript off the main UI thread so animations stay at 60 FPS? `new ____("worker.js")`', acceptedAnswers: ['Worker'], caseInsensitive: false, hint: 'Web `____` API.', explanation: 'Web Workers run scripts on background threads communicating via `postMessage`.' },
      { id: 'js_esm_q05', type: 'multiple_select', difficulty: 'medium', prompt: 'Which ES Module (ESM) behaviors enable Vite/Rollup **tree-shaking** (dead-code elimination)?', options: ['Static top-level `import { add } from "./math.js"` syntax', 'Pure named exports without top-level side effects', 'Using dynamic `eval("require(" + x + ")")`', 'Side-effect-free modules declared in `package.json`'], correctIndices: [0, 1, 3], hint: '`eval` and dynamic CommonJS prevent static bundle analysis.', explanation: 'Static ESM imports/exports let bundlers drop unused functions safely.' },
      { id: 'js_esm_q06', type: 'mcq', difficulty: 'medium', prompt: 'What is `structuredClone(obj)` preferred for over `JSON.parse(JSON.stringify(obj))`?', options: ['Handles `Date`, `Map`, `Set`, `RegExp`, and circular references cleanly without stripping them', 'Works on functions', 'Sends data over HTTP', 'Compresses images'], correctIndex: 0, hint: 'Native built-in deep-clone algorithm in modern browsers & Node 17+.', explanation: '`structuredClone` preserves rich built-in types and handles circular graphs.' },
      { id: 'js_esm_q07', type: 'find_error', difficulty: 'medium', prompt: 'Why does leaking an uncleaned `setInterval` inside a React component hurt mobile performance?', codeSnippet: `useEffect(() => { setInterval(tick, 1000); }, []); // Missing cleanup!`, options: ['Interval keeps firing after unmount, retaining closures and leaking memory/CPU — return `() => clearInterval(id)`!', '`setInterval` works only once', '`useEffect` forbids timers', 'Syntax error'], correctIndex: 0, hint: 'Always return a cleanup function from `useEffect`!', explanation: 'Uncleaned intervals accumulate across route transitions and leak memory.' },
      { id: 'js_esm_q08', type: 'mcq', difficulty: 'easy', prompt: 'In ES Modules, how many `export default` statements may a single file contain?', options: ['Unlimited', 'Exactly zero', 'At most one', 'Two'], correctIndex: 2, hint: 'Named exports are unlimited; default export is max one.', explanation: 'Each ES module can declare at most one `default` export.' },
      { id: 'js_esm_q09', type: 'arrange_code', difficulty: 'easy', prompt: 'Arrange lines to validate an incoming `postMessage` safely:', blocks: [{ id: 'b1', code: 'window.addEventListener("message", (event) => {' }, { id: 'b2', code: '  if (event.origin !== "https://onecompiler.com") return;' }, { id: 'b3', code: '  handlePayload(event.data);' }, { id: 'b4', code: '});' }], correctOrder: ['b1', 'b2', 'b3', 'b4'], hint: 'Attach listener, guard `event.origin`, handle payload, close.', explanation: 'Blocks untrusted cross-origin messages immediately.' },
      { id: 'js_esm_q10', type: 'debug_code', difficulty: 'easy', prompt: 'Fix the timer cancellation call inside a debounce helper:', codeSnippet: `stopTimeout(timer);`, acceptedFixes: ['clearTimeout(timer);'], hint: 'Matches `setTimeout`.', explanation: '`clearTimeout(timer)` cancels a pending scheduled timeout.' },
    ],
  },
];
