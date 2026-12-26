/**
 * Weekly Coding Tournament Seed Blueprints (Module 2)
 *
 * Architectural Security Separation:
 * - Public tournament documents NEVER contain `correctIndex`, `correctIndices`, `explanation`, or hidden test cases.
 * - Authoritative answer keys and coding test-suite bindings live exclusively in `tournamentSecrets[tournamentId]`.
 * - Schedules are anchored dynamically relative to `anchorNowMs` so Live, Upcoming, and Completed contests
 *   operate with real server-calculated countdowns and real participant/submission records (never fake static counters!).
 */

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const MIN_TOURNAMENT_QUESTIONS = 30;

import { buildBalancedAssessmentPool } from './curriculum/quizBankBuilder';

export function buildSeededTournamentsAndSecrets(anchorNowMs = Date.now()) {
  const blueprints = [
    {
      id: 'wk_py_arena_live',
      title: 'Weekly Python Algorithmic Sprint #14',
      languageId: 'python',
      description:
        'Compete live on Pythonic data structures, comprehension edge cases, exception flow, and Kadane maximum subarray coding.',
      registrationOpenAt: anchorNowMs - 2 * DAY_MS,
      registrationCloseAt: anchorNowMs + 3 * dayOrHour(HOUR_MS, 4),
      startsAt: anchorNowMs - 45 * 60 * 1000,
      endsAt: anchorNowMs + 4 * HOUR_MS,
      durationMinutes: 45,
      negativeMarking: 0.25,
      partialScoringEnabled: true,
      lifecycleStatus: 'live',
      resultsPublished: true,
      leaderboardVisible: true,
      rules: [
        'Duration is 45 minutes managed by server-authoritative timestamps; refreshing does not reset your clock.',
        'Objective wrong answers carry -25% negative marking; unanswered questions carry 0 penalty.',
        'Coding problem awards partial marks proportional to verified public + hidden test cases passed.',
      ],
      items: [
        {
          id: 'tpy_q1',
          type: 'mcq',
          topic: 'Data Structures & Complexity',
          marks: 10,
          prompt: 'Which Python standard-library container provides O(1) appends and O(1) pops from BOTH the left and right ends?',
          options: ['list', 'collections.deque', 'tuple', 'heapq'],
          secret: {
            correctIndex: 1,
            conceptTag: 'collections.deque Double-Ended Queue',
            explanation: '`collections.deque` is a doubly-linked block deque supporting `O(1)` `append`, `appendleft`, `pop`, and `popleft` (`list.pop(0)` is `O(n)`).',
          },
        },
        {
          id: 'tpy_q2',
          type: 'multiple_select',
          topic: 'Mutability & Hashing',
          marks: 15,
          prompt: 'Select ALL Python expressions that evaluate to `True` without raising an exception:',
          options: [
            '`bool([]) is False`',
            '`(1, 2) == (1, 2)`',
            '`{[1, 2]: "ok"} != {}`',
            '`isinstance(True, int)`',
          ],
          secret: {
            correctIndices: [0, 1, 3],
            conceptTag: 'Python Object Model & Truthiness',
            explanation: 'Empty lists are falsy, tuples compare element-wise, and `bool` subclasses `int` (`isinstance(True, int)` is `True`); `{[1, 2]: "ok"}` raises `TypeError: unhashable type: list`.',
          },
        },
        {
          id: 'tpy_q3',
          type: 'predict_output',
          topic: 'Slicing & References',
          marks: 15,
          prompt: 'What does this slice assignment print?',
          codeSnippet: `vals = [10, 20, 30, 40]\nvals[1:3] = [99]\nprint(len(vals), vals[1])`,
          options: ['4 99', '3 99', '3 30', 'ValueError'],
          secret: {
            correctIndex: 1,
            conceptTag: 'Sequence Slice Assignment',
            explanation: 'Replacing the 2-element slice `vals[1:3]` (`[20, 30]`) with 1-element `[99]` mutates `vals` to `[10, 99, 40]` (`len = 3`, `vals[1] = 99`).',
          },
        },
        {
          id: 'tpy_q4',
          type: 'coding',
          topic: 'Dynamic Programming / Arrays',
          marks: 60,
          prompt:
            'Given `N` followed by `N` space-separated signed integers on stdin, print the maximum sum of any non-empty contiguous subarray (Kadane’s Algorithm in `O(N)` time).',
          sampleInput: '5\n-2 1 -3 4 -1',
          sampleOutput: '4',
          starterCode: `import sys\n\ndef solve() -> None:\n    tokens = sys.stdin.read().split()\n    if not tokens:\n        return\n    n = int(tokens[0])\n    nums = [int(x) for x in tokens[1:1 + n]]\n    best = cur = nums[0]\n    for x in nums[1:]:\n        cur = max(x, cur + x)\n        best = max(best, cur)\n    print(best)\n\nif __name__ == "__main__":\n    solve()\n`,
          secret: {
            serverSuiteId: 'tourn_code_py_subarray',
            conceptTag: 'Kadane’s Maximum Subarray (O(N))',
            explanation: 'Maintain `cur = max(x, cur + x)` and `best = max(best, cur)` across elements in a single `O(N)` pass with `O(1)` auxiliary memory.',
          },
        },
      ],
    },

    {
      id: 'wk_c_systems_live',
      title: 'Weekly C Systems & Memory Championship #14',
      languageId: 'c',
      description:
        'Test your mastery of C11 pointer arithmetic, bitwise operators, undefined-behavior traps, and Fibonacci stream filtering.',
      registrationOpenAt: anchorNowMs - 2 * DAY_MS,
      registrationCloseAt: anchorNowMs + 5 * HOUR_MS,
      startsAt: anchorNowMs - 30 * 60 * 1000,
      endsAt: anchorNowMs + 5 * HOUR_MS,
      durationMinutes: 40,
      negativeMarking: 0.25,
      partialScoringEnabled: true,
      lifecycleStatus: 'live',
      resultsPublished: true,
      leaderboardVisible: true,
      rules: [
        '40-minute server-timed examination with automatic recovery across refreshes.',
        '25% negative marking applies only to wrong objective responses.',
        'Hidden test cases execute inside the isolated Judge0 C11 sandbox.',
      ],
      items: [
        {
          id: 'tc_q1',
          type: 'mcq',
          topic: 'Pointers & Arrays',
          marks: 10,
          prompt: 'Given `int a[5] = {10, 20, 30, 40, 50}; int *p = a + 1;`, what is `*(p + 2)`?',
          options: ['20', '30', '40', '50'],
          secret: {
            correctIndex: 2,
            conceptTag: 'Pointer Arithmetic Scaling',
            explanation: '`p` points to `a[1]` (`20`), so `*(p + 2)` accesses `a[3]`, which is `40`.',
          },
        },
        {
          id: 'tc_q2',
          type: 'multiple_select',
          topic: 'Bitwise Systems Programming',
          marks: 15,
          prompt: 'For a positive unsigned integer `x`, select ALL expressions that accurately test or manipulate powers of two:',
          options: [
            '`(x & (x - 1)) == 0` is true iff `x > 0` is a power of two',
            '`x << 1` multiplies `x` by 2 (when no overflow occurs)',
            '`x ^ x` always evaluates to `0`',
            '`x | 0` always evaluates to `0`',
          ],
          secret: {
            correctIndices: [0, 1, 2],
            conceptTag: 'Bitwise Identities',
            explanation: '`x & (x - 1)` clears the lowest set bit, `x << 1` shifts left (×2), and `x ^ x == 0`; `x | 0` equals `x`, not `0`.',
          },
        },
        {
          id: 'tc_q3',
          type: 'predict_output',
          topic: 'Short-Circuit Operators',
          marks: 15,
          prompt: 'What prints from C’s logical OR (`||`) short-circuit evaluation?',
          codeSnippet: `int a = 1, b = 5;\nint r = (a == 1) || (++b > 5);\nprintf("%d %d", r, b);`,
          options: ['1 6', '1 5', '0 5', '1 1'],
          secret: {
            correctIndex: 1,
            conceptTag: 'Logical Short-Circuiting',
            explanation: 'Because `a == 1` is already truthy (`1`), `||` short-circuits and never evaluates `++b > 5`, leaving `b == 5` → `1 5`.',
          },
        },
        {
          id: 'tc_q4',
          type: 'coding',
          topic: 'Loops & Number Theory',
          marks: 60,
          prompt:
            'Read positive integer `limit` from stdin. Print the sum of all EVEN Fibonacci numbers `<= limit` (starting from `1, 2, 3, 5, 8, 13, 21, 34...`).',
          sampleInput: '10',
          sampleOutput: '10',
          starterCode: `#include <stdio.h>\n\nint main(void) {\n    long long limit = 0;\n    if (scanf("%lld", &limit) != 1) return 0;\n    long long a = 1, b = 2, sum = 0;\n    while (b <= limit) {\n        if (b % 2 == 0) sum += b;\n        long long next = a + b;\n        a = b;\n        b = next;\n    }\n    printf("%lld\\n", sum);\n    return 0;\n}\n`,
          secret: {
            serverSuiteId: 'tourn_code_c_even_fib',
            conceptTag: 'Iterative Fibonacci Filtering',
            explanation: 'Iterate `(a, b) -> (b, a + b)` while `b <= limit`, accumulating even terms in `O(log(limit))` steps.',
          },
        },
      ],
    },

    {
      id: 'wk_cpp_stl_upcoming',
      title: 'Weekly C++ STL & Modern RAII Cup #15',
      languageId: 'cpp',
      description:
        'Upcoming global C++ tournament featuring move semantics, STL hash/tree containers, lambda comparators, and Two-Sum fast lookup.',
      registrationOpenAt: anchorNowMs - DAY_MS,
      registrationCloseAt: anchorNowMs + 2 * DAY_MS,
      startsAt: anchorNowMs + 2 * DAY_MS,
      endsAt: anchorNowMs + 2 * DAY_MS + 3 * HOUR_MS,
      durationMinutes: 50,
      negativeMarking: 0.25,
      partialScoringEnabled: true,
      lifecycleStatus: 'scheduled',
      resultsPublished: false,
      leaderboardVisible: true,
      rules: [
        'Register before start time; the exam arena unlocks automatically when the server clock reaches start time.',
        '50-minute limit with full partial scoring on C++17 coding problems.',
      ],
      items: [
        {
          id: 'tcpp_q1',
          type: 'mcq',
          topic: 'STL Complexity',
          marks: 20,
          prompt: 'Which header provides `std::sort`, `std::lower_bound`, and `std::max_element`?',
          options: ['<vector>', '<algorithm>', '<numeric>', '<utility>'],
          secret: {
            correctIndex: 1,
            conceptTag: 'STL <algorithm>',
            explanation: '`<algorithm>` provides sorting, binary search, and range query algorithms.',
          },
        },
        {
          id: 'tcpp_q2',
          type: 'multiple_select',
          topic: 'Smart Pointers',
          marks: 20,
          prompt: 'Select ALL valid zero-leak ownership practices in modern C++17:',
          options: [
            'Construct exclusive heap objects via `std::make_unique<T>(...)`',
            'Transfer `unique_ptr` ownership explicitly with `std::move(...)`',
            'Break cyclic `shared_ptr` references using `std::weak_ptr`',
            'Delete a `unique_ptr.get()` raw pointer manually with `delete`',
          ],
          secret: {
            correctIndices: [0, 1, 2],
            conceptTag: 'Smart Pointer Ownership',
            explanation: 'Manually calling `delete` on `unique_ptr.get()` causes a double-free when the `unique_ptr` destructor runs!',
          },
        },
        {
          id: 'tcpp_q3',
          type: 'predict_output',
          topic: 'References',
          marks: 10,
          prompt: 'What outputs from this C++ lambda capture by reference?',
          codeSnippet: `int k = 5;\nauto step = [&k](int d) { k += d; return k; };\nstd::cout << step(3) << " " << k;`,
          options: ['8 5', '8 8', '5 8', '3 8'],
          secret: {
            correctIndex: 1,
            conceptTag: 'Lambda Reference Capture',
            explanation: '`[&k]` mutates `k` directly to `8` and returns `8` → `8 8`.',
          },
        },
        {
          id: 'tcpp_q4',
          type: 'coding',
          topic: 'Hash Tables',
          marks: 50,
          prompt: 'Read `N` and `target`, followed by `N` integers. Print `YES` if any two distinct indices sum to `target`, else `NO`.',
          sampleInput: '4 9\n2 7 11 15',
          sampleOutput: 'YES',
          starterCode: `#include <iostream>\n#include <unordered_set>\n\nint main() {\n    int n = 0;\n    long long target = 0;\n    if (!(std::cin >> n >> target)) return 0;\n    std::unordered_set<long long> seen;\n    bool ok = false;\n    for (int i = 0; i < n; ++i) {\n        long long x;\n        std::cin >> x;\n        if (seen.count(target - x)) ok = true;\n        seen.insert(x);\n    }\n    std::cout << (ok ? "YES" : "NO") << "\\n";\n    return 0;\n}\n`,
          secret: {
            serverSuiteId: 'tourn_code_cpp_twosum',
            conceptTag: 'O(N) Hash-Set Complement Lookup',
            explanation: 'Check `seen.count(target - x)` before inserting `x` in `O(N)` average time.',
          },
        },
      ],
    },

    {
      id: 'wk_java_enterprise_upcoming',
      title: 'Weekly Java JVM, Streams & DSA Open #15',
      languageId: 'java',
      description:
        'Upcoming Java tournament testing records, Collections equals/hashCode contracts, Stream reductions, and bracket stack validation.',
      registrationOpenAt: anchorNowMs - 12 * HOUR_MS,
      registrationCloseAt: anchorNowMs + 4 * DAY_MS,
      startsAt: anchorNowMs + 4 * DAY_MS,
      endsAt: anchorNowMs + 4 * DAY_MS + 3 * HOUR_MS,
      durationMinutes: 45,
      negativeMarking: 0,
      partialScoringEnabled: true,
      lifecycleStatus: 'scheduled',
      resultsPublished: false,
      leaderboardVisible: true,
      rules: [
        'No negative marking in this Open division — attempt every question!',
        '45-minute server-authoritative clock.',
      ],
      items: [
        {
          id: 'tjava_q1',
          type: 'mcq',
          topic: 'JVM Collections',
          marks: 25,
          prompt: 'Which `java.util` collection is optimal for a fast non-blocking single-threaded LIFO stack?',
          options: ['Stack', 'ArrayDeque', 'LinkedList', 'TreeSet'],
          secret: {
            correctIndex: 1,
            conceptTag: 'ArrayDeque vs Legacy Stack',
            explanation: '`ArrayDeque` avoids `Vector` synchronization overhead on every push/pop.',
          },
        },
        {
          id: 'tjava_q2',
          type: 'coding',
          topic: 'Stacks & Parsing',
          marks: 75,
          prompt: 'Read a bracket string (`()`, `[]`, `{}`) from stdin and print `VALID` if properly balanced, otherwise `INVALID`.',
          sampleInput: '{[()]}',
          sampleOutput: 'VALID',
          starterCode: `import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        String s = sc.hasNext() ? sc.next() : "";\n        Deque<Character> st = new ArrayDeque<>();\n        for (char c : s.toCharArray()) {\n            if (c == '(') st.push(')');\n            else if (c == '[') st.push(']');\n            else if (c == '{') st.push('}');\n            else if (st.isEmpty() || st.pop() != c) { System.out.println("INVALID"); return; }\n        }\n        System.out.println(st.isEmpty() ? "VALID" : "INVALID");\n    }\n}\n`,
          secret: {
            serverSuiteId: 'tourn_code_java_brackets',
            conceptTag: 'Stack Bracket Matching',
            explanation: 'Push expected closing delimiters onto an `ArrayDeque` and verify each closing token matches `st.pop()`.',
          },
        },
      ],
    },

    {
      id: 'wk_js_fullstack_completed',
      title: 'Weekly JavaScript Event Loop & ES6+ Masters #13',
      languageId: 'javascript',
      description:
        'Completed global JavaScript contest with published official answer keys, percentile analytics, and leaderboard standings.',
      registrationOpenAt: anchorNowMs - 9 * DAY_MS,
      registrationCloseAt: anchorNowMs - 7 * DAY_MS,
      startsAt: anchorNowMs - 7 * DAY_MS,
      endsAt: anchorNowMs - 7 * DAY_MS + 2 * HOUR_MS,
      durationMinutes: 40,
      negativeMarking: 0.25,
      partialScoringEnabled: true,
      lifecycleStatus: 'completed',
      resultsPublished: true,
      leaderboardVisible: true,
      rules: [
        'Official results and concept explanations are published.',
      ],
      items: [
        {
          id: 'tjs_q1',
          type: 'mcq',
          topic: 'Event Loop',
          marks: 20,
          prompt: 'Which queue is drained FIRST right after the current JavaScript call stack finishes?',
          options: ['setTimeout Macrotask Queue', 'Promise Microtask Queue', 'requestIdleCallback Queue', 'DOM Repaint Queue'],
          secret: {
            correctIndex: 1,
            conceptTag: 'Event Loop Microtask Priority',
            explanation: 'All pending microtasks (`Promise.then`, `await` continuations, `queueMicrotask`) execute before the next macrotask.',
          },
        },
        {
          id: 'tjs_q2',
          type: 'predict_output',
          topic: 'Nullish Coalescing',
          marks: 20,
          prompt: 'What logs when combining `??` with `0` and `""`?',
          codeSnippet: `console.log(0 ?? 10, "" ?? "fallback", null ?? "ok");`,
          options: ['10 fallback ok', '0  ok', '0 fallback ok', '10  ok'],
          secret: {
            correctIndex: 1,
            conceptTag: 'Nullish Coalescing (??)',
            explanation: '`??` only falls back on `null` or `undefined`, preserving `0` and `""` → `0  ok`.',
          },
        },
        {
          id: 'tjs_q3',
          type: 'coding',
          topic: 'Arrays & Sets',
          marks: 60,
          prompt: 'Read a JSON integer array from stdin, deduplicate values, sort numerically ascending, and print comma-joined.',
          sampleInput: '[10, 2, 10, 30, 2]',
          sampleOutput: '2,10,30',
          starterCode: `const fs = require("fs");\nconst arr = JSON.parse(fs.readFileSync(0, "utf8").trim() || "[]");\nconst uniq = [...new Set(arr)].sort((a, b) => a - b);\nconsole.log(uniq.join(","));\n`,
          secret: {
            serverSuiteId: 'tourn_code_js_uniq_sort',
            conceptTag: 'Set Deduplication + Numeric Comparator',
            explanation: '`[...new Set(arr)].sort((a, b) => a - b)` deduplicates in `O(N)` and sorts numerically rather than lexicographically.',
          },
        },
      ],
    },
  ];

  const tournaments = {};
  const tournamentSecrets = {};

  for (const bp of blueprints) {
    const corePublic = bp.items.map(({ secret: _secret, ...publicFields }) => publicFields);
    const excludePrompts = new Set(corePublic.map((q) => String(q.prompt || '').trim().toLowerCase()));
    const neededExtra = Math.max(0, MIN_TOURNAMENT_QUESTIONS - corePublic.length);

    // Pull remaining unique, balanced Beginner -> Intermediate -> Advanced verified questions
    // strictly into server-separated public/secret maps (never duplicate, never trivial!)
    const extraPool = buildBalancedAssessmentPool(bp.languageId, {
      targetCount: neededExtra,
      excludePrompts,
      idPrefix: `tx_${bp.id}`,
      marksPerQuestion: 2,
      seedOffset: bp.languageId.length * 3,
    });

    const publicQuestions = [...corePublic, ...extraPool.publicQuestions];
    const maxScore = publicQuestions.reduce((s, q) => s + Number(q.marks || 0), 0);
    const secretsMap = { ...extraPool.secretsById };
    bp.items.forEach((item) => {
      secretsMap[item.id] = {
        questionId: item.id,
        type: item.type,
        marks: item.marks,
        topic: item.topic,
        ...item.secret,
      };
    });

    tournaments[bp.id] = {
      id: bp.id,
      title: bp.title,
      languageId: bp.languageId,
      description: bp.description,
      registrationOpenAt: bp.registrationOpenAt,
      registrationCloseAt: bp.registrationCloseAt,
      startsAt: bp.startsAt,
      endsAt: bp.endsAt,
      durationMinutes: 45, // Standardized 45-minute tournament duration across all contests
      maxScore,
      questionCount: publicQuestions.length,
      negativeMarking: bp.negativeMarking,
      partialScoringEnabled: bp.partialScoringEnabled,
      lifecycleStatus: bp.lifecycleStatus,
      resultsPublished: bp.resultsPublished,
      leaderboardVisible: bp.leaderboardVisible,
      rules: bp.rules,
      questions: publicQuestions,
      createdAt: anchorNowMs - 10 * DAY_MS,
    };

    tournamentSecrets[bp.id] = secretsMap;
  }

  return { tournaments, tournamentSecrets };
}

function dayOrHour(unitMs, count) {
  return unitMs * count;
}
