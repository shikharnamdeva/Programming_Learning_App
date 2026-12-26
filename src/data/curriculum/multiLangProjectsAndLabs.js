/**
 * Multi-Language Coding Challenges, Practical Capstone Projects & Debugging Lab Scenarios
 * Covers Python, C++, JavaScript, and Java alongside the 22 existing C challenges!
 */

export const MULTI_LANG_CODING_CHALLENGES = [
  // ================= PYTHON =================
  {
    id: 'py_challenge_01',
    languageId: 'python',
    category: 'challenge',
    difficulty: 'easy',
    title: 'Python Frequency & Comprehension Filter',
    description:
      'Read space-separated integers from standard input. Print the sum of the squares of all EVEN numbers.',
    sampleInput: '1 2 3 4 5 6',
    sampleOutput: '56',
    starterCode: `import sys\n\ndef main() -> None:\n    tokens = sys.stdin.read().split()\n    nums = [int(t) for t in tokens]\n    # Sum of squares of even integers:\n    ans = sum(n * n for n in nums if n % 2 == 0)\n    print(ans)\n\nif __name__ == "__main__":\n    main()\n`,
  },
  {
    id: 'py_challenge_02',
    languageId: 'python',
    category: 'project',
    difficulty: 'medium',
    title: 'Project: Safe CLI Expression Calculator',
    description:
      'Build a clean CLI arithmetic evaluator reading `<int_a> <op> <int_b>` (`+`, `-`, `*`, `//`) from stdin and printing the result, or `ERR_DIV_ZERO` when dividing by zero.',
    sampleInput: '42 // 0',
    sampleOutput: 'ERR_DIV_ZERO',
    starterCode: `import sys\n\ndef evaluate(a: int, op: str, b: int) -> str:\n    if op == "+":\n        return str(a + b)\n    if op == "-":\n        return str(a - b)\n    if op == "*":\n        return str(a * b)\n    if op == "//":\n        return "ERR_DIV_ZERO" if b == 0 else str(a // b)\n    return "ERR_OP"\n\nif __name__ == "__main__":\n    parts = sys.stdin.read().split()\n    if len(parts) >= 3:\n        print(evaluate(int(parts[0]), parts[1], int(parts[2])))\n`,
  },
  {
    id: 'py_challenge_03',
    languageId: 'python',
    category: 'project',
    difficulty: 'hard',
    title: 'Project: JSON Contact & Score Manager Aggregator',
    description:
      'Read a JSON array of `{"name": str, "xp": int}` objects from stdin and print the `name` of the active top scorer (ties broken alphabetically by `name`).',
    sampleInput: '[{"name":"ria","xp":240},{"name":"arjun","xp":240},{"name":"dev","xp":180}]',
    sampleOutput: 'arjun',
    starterCode: `import json\nimport sys\n\ndef main() -> None:\n    records = json.loads(sys.stdin.read() or "[]")\n    if not records:\n        print("NONE")\n        return\n    winner = min(records, key=lambda r: (-int(r["xp"]), str(r["name"])))\n    print(winner["name"])\n\nif __name__ == "__main__":\n    main()\n`,
  },

  // ================= C++ =================
  {
    id: 'cpp_challenge_01',
    languageId: 'cpp',
    category: 'project',
    difficulty: 'easy',
    title: 'Project: RAII Bank Account Ledger Class',
    description:
      'Read an initial integer balance followed by `N` signed transaction deltas. Apply deposits and valid withdrawals (ignore any withdrawal that would drop balance below 0) and print the final balance.',
    sampleInput: '100 3\n50 -200 -30',
    sampleOutput: '120',
    starterCode: `#include <iostream>\n\nclass Account {\n    long long balance_;\npublic:\n    explicit Account(long long init) : balance_(init) {}\n    void apply(long long delta) {\n        if (balance_ + delta >= 0) balance_ += delta;\n    }\n    long long balance() const { return balance_; }\n};\n\nint main() {\n    long long init = 0;\n    int n = 0;\n    if (!(std::cin >> init >> n)) return 0;\n    Account acc(init);\n    for (int i = 0; i < n; ++i) {\n        long long d = 0;\n        std::cin >> d;\n        acc.apply(d);\n    }\n    std::cout << acc.balance() << "\\n";\n    return 0;\n}\n`,
  },
  {
    id: 'cpp_challenge_02',
    languageId: 'cpp',
    category: 'challenge',
    difficulty: 'medium',
    title: 'STL K-th Largest Element (Priority Queue / Sort)',
    description:
      'Read `N` and `K`, followed by `N` integers. Print the `K`-th largest integer (1-indexed) using C++ STL.',
    sampleInput: '5 2\n10 50 30 40 20',
    sampleOutput: '40',
    starterCode: `#include <algorithm>\n#include <iostream>\n#include <vector>\n\nint main() {\n    int n = 0, k = 1;\n    if (!(std::cin >> n >> k)) return 0;\n    std::vector<int> v(n);\n    for (int i = 0; i < n; ++i) std::cin >> v[i];\n    std::sort(v.begin(), v.end(), std::greater<int>());\n    std::cout << v[k - 1] << "\\n";\n    return 0;\n}\n`,
  },
  {
    id: 'cpp_challenge_03',
    languageId: 'cpp',
    category: 'project',
    difficulty: 'hard',
    title: 'Project: Smart-Pointer Binary Search Tree Sum',
    description:
      'Insert `N` integers into a BST owned exclusively via `std::unique_ptr<Node>`, then print the sum of values within inclusive range `[L, R]`.',
    sampleInput: '5 10 30\n25 10 40 5 18',
    sampleOutput: '53',
    starterCode: `#include <iostream>\n#include <memory>\n\nstruct Node {\n    int val;\n    std::unique_ptr<Node> left, right;\n    explicit Node(int v) : val(v) {}\n};\n\nvoid insert(std::unique_ptr<Node> &root, int v) {\n    if (!root) { root = std::make_unique<Node>(v); return; }\n    if (v < root->val) insert(root->left, v);\n    else if (v > root->val) insert(root->right, v);\n}\n\nlong long rangeSum(const std::unique_ptr<Node> &root, int L, int R) {\n    if (!root) return 0;\n    long long s = (root->val >= L && root->val <= R) ? root->val : 0;\n    if (root->val > L) s += rangeSum(root->left, L, R);\n    if (root->val < R) s += rangeSum(root->right, L, R);\n    return s;\n}\n\nint main() {\n    int n = 0, L = 0, R = 0;\n    if (!(std::cin >> n >> L >> R)) return 0;\n    std::unique_ptr<Node> root;\n    for (int i = 0; i < n; ++i) { int x; std::cin >> x; insert(root, x); }\n    std::cout << rangeSum(root, L, R) << "\\n";\n    return 0;\n}\n`,
  },

  // ================= JAVASCRIPT =================
  {
    id: 'js_challenge_01',
    languageId: 'javascript',
    category: 'challenge',
    difficulty: 'easy',
    title: 'ES6+ Immutable Pipeline & Nullish Normalizer',
    description:
      'Read a JSON array of numbers/nulls from stdin, replace `null` with `0` using `??`, keep numbers `>= 10`, and print their sum.',
    sampleInput: '[5, null, 10, 25, null, 8]',
    sampleOutput: '35',
    starterCode: `const fs = require("fs");\nconst raw = fs.readFileSync(0, "utf8").trim();\nconst arr = JSON.parse(raw || "[]");\nconst total = arr\n  .map((v) => v ?? 0)\n  .filter((n) => n >= 10)\n  .reduce((a, b) => a + b, 0);\nconsole.log(total);\n`,
  },
  {
    id: 'js_challenge_02',
    languageId: 'javascript',
    category: 'project',
    difficulty: 'medium',
    title: 'Project: Form Payload Validator & XSS Sanitizer',
    description:
      'Validate a JSON registration payload `{"username": str, "email": str}`: username must match `/^[a-z0-9_]{3,20}$/` and email must contain `@` and `.`. Print `VALID` or `INVALID`.',
    sampleInput: '{"username":"code_ninja","email":"ninja@codequest.dev"}',
    sampleOutput: 'VALID',
    starterCode: `const fs = require("fs");\nconst data = JSON.parse(fs.readFileSync(0, "utf8").trim() || "{}");\nconst okUser = /^[a-z0-9_]{3,20}$/.test(String(data.username || ""));\nconst email = String(data.email || "");\nconst okEmail = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email);\nconsole.log(okUser && okEmail ? "VALID" : "INVALID");\n`,
  },
  {
    id: 'js_challenge_03',
    languageId: 'javascript',
    category: 'project',
    difficulty: 'hard',
    title: 'Project: Async Event-Batch Aggregator',
    description:
      'Process a JSON array of API telemetry events `{"endpoint": str, "ms": number, "ok": boolean}` and print `<okCount>:<avgMsRounded>` for successful (`ok: true`) requests.',
    sampleInput: '[{"endpoint":"/a","ms":120,"ok":true},{"endpoint":"/b","ms":500,"ok":false},{"endpoint":"/c","ms":180,"ok":true}]',
    sampleOutput: '2:150',
    starterCode: `const fs = require("fs");\nasync function run() {\n  const events = JSON.parse(fs.readFileSync(0, "utf8").trim() || "[]");\n  const okEvents = events.filter((e) => e && e.ok === true);\n  if (okEvents.length === 0) { console.log("0:0"); return; }\n  const avg = Math.round(okEvents.reduce((s, e) => s + Number(e.ms), 0) / okEvents.length);\n  console.log(\`\${okEvents.length}:\${avg}\`);\n}\nrun();\n`,
  },

  // ================= JAVA =================
  {
    id: 'java_challenge_01',
    languageId: 'java',
    category: 'challenge',
    difficulty: 'easy',
    title: 'Java OOP Record & Polymorphic Score Formatter',
    description:
      'Read `N` pairs of `<username> <xp>` from stdin and print `<username>:<xp>` for the candidate with the highest XP.',
    sampleInput: '3\nkiran 150\nananya 320\nrohan 210',
    sampleOutput: 'ananya:320',
    starterCode: `import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNextInt()) return;\n        int n = sc.nextInt();\n        String bestUser = "";\n        int bestXp = -1;\n        for (int i = 0; i < n; i++) {\n            String u = sc.next();\n            int xp = sc.nextInt();\n            if (xp > bestXp) { bestXp = xp; bestUser = u; }\n        }\n        System.out.println(bestUser + ":" + bestXp);\n    }\n}\n`,
  },
  {
    id: 'java_challenge_02',
    languageId: 'java',
    category: 'project',
    difficulty: 'medium',
    title: 'Project: Collections Distinct Word Counter',
    description:
      'Read a line of space-separated words from stdin, normalize to lowercase, and print the number of unique words using Java `Set<String>`.',
    sampleInput: 'Java JVM java Streams jvm collections',
    sampleOutput: '4',
    starterCode: `import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        Set<String> unique = new HashSet<>();\n        while (sc.hasNext()) {\n            unique.add(sc.next().toLowerCase(Locale.ROOT));\n        }\n        System.out.println(unique.size());\n    }\n}\n`,
  },
  {
    id: 'java_challenge_03',
    languageId: 'java',
    category: 'project',
    difficulty: 'hard',
    title: 'Project: Java Stream Pipeline Threshold Analytics',
    description:
      'Read `N` followed by `N` integers. Use Java Streams to filter integers `>= 50`, double each, and print their sum.',
    sampleInput: '5\n20 50 40 75 10',
    sampleOutput: '250',
    starterCode: `import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNextInt()) return;\n        int n = sc.nextInt();\n        List<Integer> nums = new ArrayList<>();\n        for (int i = 0; i < n; i++) nums.add(sc.nextInt());\n        long ans = nums.stream()\n            .filter(x -> x >= 50)\n            .mapToLong(x -> x * 2L)\n            .sum();\n        System.out.println(ans);\n    }\n}\n`,
  },
];

/**
 * Interactive Debugging Lab Scenarios (Module 1.9 — Integrated into Coding Playground & Lessons)
 * Students diagnose real defects (off-by-one, mutable defaults, integer division, async/equality bugs)
 * and verify their repaired code either statically or via isolated Judge0 execution!
 */
export const DEBUGGING_LAB_SCENARIOS = [
  {
    id: 'debug_lab_c_01',
    languageId: 'c',
    title: 'C Bug Hunt: Integer Division Truncates Average to Zero',
    symptom: 'Input `3` followed by `1 2 2` prints `1.00` instead of `1.67` because `sum / n` divides two `int`s before casting!',
    sampleInput: '3\n1 2 2',
    expectedOutput: '1.67',
    buggyCode: `#include <stdio.h>\n\nint main(void) {\n    int n = 0, sum = 0;\n    if (scanf("%d", &n) != 1 || n <= 0) return 0;\n    for (int i = 0; i < n; i++) {\n        int x = 0;\n        scanf("%d", &x);\n        sum += x;\n    }\n    // BUG: sum / n performs integer division BEFORE converting to double!\n    double avg = sum / n;\n    printf("%.2f\\n", avg);\n    return 0;\n}\n`,
    referenceHint: 'Cast `(double)sum / n` so floating-point division occurs before truncation.',
    requiredPattern: /\(\s*double\s*\)\s*sum|sum\s*\*\s*1\.0|\(\s*double\s*\)\s*n/,
    forbiddenPattern: /double\s+avg\s*=\s*sum\s*\/\s*n\s*;/,
  },
  {
    id: 'debug_lab_py_01',
    languageId: 'python',
    title: 'Python Bug Hunt: Shared Mutable Default List Across Calls',
    symptom: 'Calling `collect_tags("sql")` after `collect_tags("python")` leaks `"python"` into the second call’s list!',
    sampleInput: 'python sql',
    expectedOutput: "['python'] ['sql']",
    buggyCode: `def collect_tags(tag: str, bucket=[]):\n    # BUG: bucket=[] is shared across every call!\n    bucket.append(tag)\n    return bucket\n\nif __name__ == "__main__":\n    a = collect_tags("python")\n    b = collect_tags("sql")\n    print(a, b)\n`,
    referenceHint: 'Default `bucket=None` and initialize `if bucket is None: bucket = []` inside the function.',
    requiredPattern: /bucket\s*=\s*None/,
    forbiddenPattern: /def\s+collect_tags\([^)]*bucket\s*=\s*\[\s*\]/,
  },
  {
    id: 'debug_lab_cpp_01',
    languageId: 'cpp',
    title: 'C++ Bug Hunt: Pass-by-Value Fails to Swap Caller Variables',
    symptom: '`swapValues(a, b)` swaps local copies instead of mutating `a` and `b` in `main()`!',
    sampleInput: '10 99',
    expectedOutput: '99 10',
    buggyCode: `#include <iostream>\n\n// BUG: a and b are passed by value instead of lvalue reference (int &)\nvoid swapValues(int a, int b) {\n    int tmp = a;\n    a = b;\n    b = tmp;\n}\n\nint main() {\n    int x = 10, y = 99;\n    swapValues(x, y);\n    std::cout << x << " " << y << "\\n";\n    return 0;\n}\n`,
    referenceHint: 'Change parameters to `void swapValues(int &a, int &b)`.',
    requiredPattern: /int\s*&\s*a\s*,\s*int\s*&\s*b/,
    forbiddenPattern: /void\s+swapValues\s*\(\s*int\s+a\s*,\s*int\s+b\s*\)/,
  },
  {
    id: 'debug_lab_js_01',
    languageId: 'javascript',
    title: 'JavaScript Bug Hunt: Lexicographic `.sort()` Breaks Numeric Ordering',
    symptom: '`[10, 2, 30, 5].sort()` outputs `[10, 2, 30, 5]` because default `.sort()` compares UTF-16 strings!',
    sampleInput: '[10, 2, 30, 5]',
    expectedOutput: '2,5,10,30',
    buggyCode: `const nums = [10, 2, 30, 5];\n// BUG: default .sort() compares strings ("10" < "2")!\nnums.sort();\nconsole.log(nums.join(","));\n`,
    referenceHint: 'Pass a numeric comparator: `nums.sort((a, b) => a - b)`.',
    requiredPattern: /\.sort\s*\(\s*\(\s*[a-zA-Z_$][\w$]*\s*,\s*[a-zA-Z_$][\w$]*\s*\)\s*=>/,
    forbiddenPattern: /nums\.sort\(\s*\)/,
  },
  {
    id: 'debug_lab_java_01',
    languageId: 'java',
    title: 'Java Bug Hunt: Comparing Strings with `==` Instead of `.equals()`',
    symptom: '`new String("QUEST") == "QUEST"` prints `DENIED` because `==` compares object memory references instead of characters!',
    sampleInput: 'QUEST',
    expectedOutput: 'GRANTED',
    buggyCode: `public class Main {\n    public static void main(String[] args) {\n        String token = new String("QUEST");\n        // BUG: == checks reference identity, not character equality!\n        if (token == "QUEST") {\n            System.out.println("GRANTED");\n        } else {\n            System.out.println("DENIED");\n        }\n    }\n}\n`,
    referenceHint: 'Use `"QUEST".equals(token)` or `token.equals("QUEST")`.',
    requiredPattern: /\.equals\s*\(/,
    forbiddenPattern: /token\s*==\s*"QUEST"/,
  },
];
