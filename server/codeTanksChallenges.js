/**
 * CODE TANKS – Battle of Brains
 * SERVER-ONLY CODING CHALLENGE CATALOG & HIDDEN TEST SUITES
 *
 * SECURITY INVARIANT:
 * - Lives strictly under `server/` (never imported by `src/`).
 * - Public battle payloads expose ONLY `toPublicTankChallenge(challenge)`, stripping
 *   all `hiddenTests` inputs and expected outputs.
 * - Supports all 5 required languages: C, C++, Java, Python, JavaScript.
 */

export const TANK_SUPPORTED_LANGUAGES = Object.freeze([
  { id: 'python', name: 'Python 3', monaco: 'python' },
  { id: 'javascript', name: 'JavaScript (Node)', monaco: 'javascript' },
  { id: 'c', name: 'C (GCC)', monaco: 'c' },
  { id: 'cpp', name: 'C++17', monaco: 'cpp' },
  { id: 'java', name: 'Java', monaco: 'java' },
]);

function makeStarterTemplates({ pyBody, jsBody, cBody, cppBody, javaBody }) {
  return {
    python: `import sys\n\ndef solve():\n    data = sys.stdin.read().strip().split()\n    if not data:\n        return\n${pyBody}\n\nif __name__ == "__main__":\n    solve()\n`,
    javascript: `const fs = require('fs');\nconst data = fs.readFileSync(0, 'utf8').trim().split(/\\s+/);\nif (data.length > 0 && data[0] !== '') {\n${jsBody}\n}\n`,
    c: `#include <stdio.h>\n\nint main(void) {\n${cBody}\n    return 0;\n}\n`,
    cpp: `#include <iostream>\n#include <vector>\n#include <string>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n${cppBody}\n    return 0;\n}\n`,
    java: `import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n${javaBody}\n    }\n}\n`,
  };
}

export const SERVER_TANK_CHALLENGES = [
  // ==========================================================================
  // EASY TIER (4 Problems)
  // ==========================================================================
  {
    id: 'ct_easy_01',
    title: 'Plasma Shell Energy Sum',
    difficulty: 'easy',
    description:
      'Your tank cannon draws power from two auxiliary fusion cells A and B. Read two integers A and B from standard input and print their exact sum (A + B) to charge the cannon.',
    inputFormat: 'Two space-separated integers A and B.',
    outputFormat: 'A single integer representing A + B.',
    constraints: '-10^9 <= A, B <= 10^9',
    sampleInput: '14 28',
    sampleOutput: '42',
    starterCode: makeStarterTemplates({
      pyBody: '    a, b = int(data[0]), int(data[1])\n    # TODO: print a + b\n    print(0)',
      jsBody: '  const a = Number(data[0]);\n  const b = Number(data[1]);\n  // TODO: print a + b\n  console.log(0);',
      cBody: '    long long a, b;\n    if (scanf("%lld %lld", &a, &b) == 2) {\n        // TODO: print a + b\n        printf("0\\n");\n    }',
      cppBody: '    long long a, b;\n    if (cin >> a >> b) {\n        // TODO: print a + b\n        cout << 0 << "\\n";\n    }',
      javaBody: '        if (sc.hasNextLong()) {\n            long a = sc.nextLong();\n            long b = sc.nextLong();\n            // TODO: print a + b\n            System.out.println(0);\n        }',
    }),
    publicTests: [
      { id: 'p1', input: '14 28', expectedOutput: '42' },
      { id: 'p2', input: '-5 19', expectedOutput: '14' },
    ],
    hiddenTests: [
      { id: 'h1', input: '0 0', expectedOutput: '0' },
      { id: 'h2', input: '1000000000 1000000000', expectedOutput: '2000000000' },
      { id: 'h3', input: '-450 -550', expectedOutput: '-1000' },
    ],
  },
  {
    id: 'ct_easy_02',
    title: 'Armor Plate Maximum Shield',
    difficulty: 'easy',
    description:
      'Enemy radar scans N armor plates on your hull. Given N followed by N integers representing each plate’s thickness, output the maximum thickness value.',
    inputFormat: 'First line: integer N. Second line: N space-separated integers.',
    outputFormat: 'A single integer — the maximum value among the N integers.',
    constraints: '1 <= N <= 10^4, -10^6 <= plate[i] <= 10^6',
    sampleInput: '5\n12 45 9 67 31',
    sampleOutput: '67',
    starterCode: makeStarterTemplates({
      pyBody: '    n = int(data[0])\n    nums = [int(x) for x in data[1:1 + n]]\n    # TODO: print maximum value in nums\n    print(0)',
      jsBody: '  const n = Number(data[0]);\n  const nums = data.slice(1, 1 + n).map(Number);\n  // TODO: print maximum value in nums\n  console.log(0);',
      cBody: '    int n;\n    if (scanf("%d", &n) == 1) {\n        int best = -1000000000, x;\n        for (int i = 0; i < n; i++) {\n            scanf("%d", &x);\n            // TODO: update best\n        }\n        printf("%d\\n", best);\n    }',
      cppBody: '    int n;\n    if (cin >> n) {\n        vector<int> a(n);\n        for (int i = 0; i < n; i++) cin >> a[i];\n        // TODO: print maximum element\n        cout << 0 << "\\n";\n    }',
      javaBody: '        if (sc.hasNextInt()) {\n            int n = sc.nextInt();\n            int best = Integer.MIN_VALUE;\n            for (int i = 0; i < n; i++) {\n                int x = sc.nextInt();\n                // TODO: update best\n            }\n            System.out.println(best);\n        }',
    }),
    publicTests: [
      { id: 'p1', input: '5\n12 45 9 67 31', expectedOutput: '67' },
      { id: 'p2', input: '3\n-10 -3 -25', expectedOutput: '-3' },
    ],
    hiddenTests: [
      { id: 'h1', input: '1\n99', expectedOutput: '99' },
      { id: 'h2', input: '6\n0 -1 -2 -3 -4 0', expectedOutput: '0' },
      { id: 'h3', input: '4\n500 500 499 501', expectedOutput: '501' },
    ],
  },
  {
    id: 'ct_easy_03',
    title: 'Even-Frequency Radar Pulses',
    difficulty: 'easy',
    description:
      'Only even-numbered radar frequencies penetrate the arena jammer. Given N followed by N positive integers, print the sum of all EVEN integers in the list (or 0 if none are even).',
    inputFormat: 'First line: integer N. Second line: N space-separated integers.',
    outputFormat: 'A single integer — sum of all even integers.',
    constraints: '1 <= N <= 10^4, 1 <= val <= 10^5',
    sampleInput: '6\n3 8 5 10 7 4',
    sampleOutput: '22',
    starterCode: makeStarterTemplates({
      pyBody: '    n = int(data[0])\n    nums = [int(x) for x in data[1:1 + n]]\n    # TODO: print sum of even numbers\n    print(0)',
      jsBody: '  const n = Number(data[0]);\n  const nums = data.slice(1, 1 + n).map(Number);\n  // TODO: print sum of even numbers\n  console.log(0);',
      cBody: '    int n;\n    if (scanf("%d", &n) == 1) {\n        long long total = 0;\n        for (int i = 0; i < n; i++) {\n            long long x;\n            scanf("%lld", &x);\n            // TODO: add x if even\n        }\n        printf("%lld\\n", total);\n    }',
      cppBody: '    int n;\n    if (cin >> n) {\n        long long total = 0, x;\n        for (int i = 0; i < n; i++) {\n            cin >> x;\n            // TODO: add x if even\n        }\n        cout << total << "\\n";\n    }',
      javaBody: '        if (sc.hasNextInt()) {\n            int n = sc.nextInt();\n            long total = 0;\n            for (int i = 0; i < n; i++) {\n                long x = sc.nextLong();\n                // TODO: add x if even\n            }\n            System.out.println(total);\n        }',
    }),
    publicTests: [
      { id: 'p1', input: '6\n3 8 5 10 7 4', expectedOutput: '22' },
      { id: 'p2', input: '3\n1 9 15', expectedOutput: '0' },
    ],
    hiddenTests: [
      { id: 'h1', input: '4\n2 2 2 2', expectedOutput: '8' },
      { id: 'h2', input: '5\n100 101 200 201 300', expectedOutput: '600' },
      { id: 'h3', input: '1\n42', expectedOutput: '42' },
    ],
  },
  {
    id: 'ct_easy_04',
    title: 'Turret Trajectory Reversal',
    difficulty: 'easy',
    description:
      'Reverse an encrypted single-word targeting token S and print the reversed string so your turret locks onto the enemy coordinates.',
    inputFormat: 'A single non-empty alphanumeric string S (no spaces).',
    outputFormat: 'The exact reversed string of S.',
    constraints: '1 <= |S| <= 2000',
    sampleInput: 'TANK99',
    sampleOutput: '99KNAT',
    starterCode: makeStarterTemplates({
      pyBody: '    s = data[0]\n    # TODO: print s reversed\n    print("")',
      jsBody: '  const s = data[0];\n  // TODO: print s reversed\n  console.log("");',
      cBody: '    char s[2048];\n    if (scanf("%2047s", s) == 1) {\n        // TODO: print s in reverse\n    }',
      cppBody: '    string s;\n    if (cin >> s) {\n        // TODO: reverse s and print\n        cout << "" << "\\n";\n    }',
      javaBody: '        if (sc.hasNext()) {\n            String s = sc.next();\n            // TODO: print reversed string\n            System.out.println("");\n        }',
    }),
    publicTests: [
      { id: 'p1', input: 'TANK99', expectedOutput: '99KNAT' },
      { id: 'p2', input: 'cyber', expectedOutput: 'rebyc' },
    ],
    hiddenTests: [
      { id: 'h1', input: 'A', expectedOutput: 'A' },
      { id: 'h2', input: 'racecar', expectedOutput: 'racecar' },
      { id: 'h3', input: 'CodeQuest2026', expectedOutput: '6202tseuQedoC' },
    ],
  },

  // ==========================================================================
  // MEDIUM TIER (4 Problems)
  // ==========================================================================
  {
    id: 'ct_med_01',
    title: 'Kadane Railgun Burst Window',
    difficulty: 'medium',
    description:
      'Given N consecutive power fluctuations (positive or negative integers), find the maximum possible sum of a non-empty contiguous subarray to fire a maximum-output railgun shot.',
    inputFormat: 'First line: integer N. Second line: N space-separated integers.',
    outputFormat: 'A single integer — maximum non-empty contiguous subarray sum.',
    constraints: '1 <= N <= 5 * 10^4, -10^4 <= a[i] <= 10^4',
    sampleInput: '8\n-2 1 -3 4 -1 2 1 -5',
    sampleOutput: '6',
    starterCode: makeStarterTemplates({
      pyBody: '    n = int(data[0])\n    arr = [int(x) for x in data[1:1 + n]]\n    # TODO: compute maximum non-empty subarray sum\n    print(0)',
      jsBody: '  const n = Number(data[0]);\n  const arr = data.slice(1, 1 + n).map(Number);\n  // TODO: compute maximum non-empty subarray sum\n  console.log(0);',
      cBody: '    int n;\n    if (scanf("%d", &n) == 1) {\n        // TODO: implement Kadane algorithm\n    }',
      cppBody: '    int n;\n    if (cin >> n) {\n        vector<long long> a(n);\n        for (int i = 0; i < n; i++) cin >> a[i];\n        // TODO: implement Kadane algorithm\n    }',
      javaBody: '        if (sc.hasNextInt()) {\n            int n = sc.nextInt();\n            long[] a = new long[n];\n            for (int i = 0; i < n; i++) a[i] = sc.nextLong();\n            // TODO: implement Kadane algorithm\n        }',
    }),
    publicTests: [
      { id: 'p1', input: '8\n-2 1 -3 4 -1 2 1 -5', expectedOutput: '6' },
      { id: 'p2', input: '4\n-8 -3 -6 -2', expectedOutput: '-2' },
    ],
    hiddenTests: [
      { id: 'h1', input: '5\n5 4 -1 7 8', expectedOutput: '23' },
      { id: 'h2', input: '1\n-42', expectedOutput: '-42' },
      { id: 'h3', input: '6\n10 -20 35 -5 15 -50', expectedOutput: '45' },
    ],
  },
  {
    id: 'ct_med_02',
    title: 'Balanced Shield Brackets',
    difficulty: 'medium',
    description:
      'A shield activation packet S consists solely of `(`, `)`, `[`, `]`, `{`, and `}`. Print `YES` if every opening bracket is closed in the proper LIFO order, or `NO` otherwise.',
    inputFormat: 'A single bracket string S with no spaces.',
    outputFormat: 'Print YES or NO in uppercase.',
    constraints: '1 <= |S| <= 10^4',
    sampleInput: '{[()()]}',
    sampleOutput: 'YES',
    starterCode: makeStarterTemplates({
      pyBody: '    s = data[0]\n    # TODO: print YES if balanced, else NO\n    print("NO")',
      jsBody: '  const s = data[0];\n  // TODO: print YES if balanced, else NO\n  console.log("NO");',
      cBody: '    char s[10005];\n    if (scanf("%10004s", s) == 1) {\n        // TODO: stack check -> YES or NO\n    }',
      cppBody: '    string s;\n    if (cin >> s) {\n        // TODO: stack check -> YES or NO\n    }',
      javaBody: '        if (sc.hasNext()) {\n            String s = sc.next();\n            // TODO: stack check -> YES or NO\n        }',
    }),
    publicTests: [
      { id: 'p1', input: '{[()()]}', expectedOutput: 'YES' },
      { id: 'p2', input: '([)]', expectedOutput: 'NO' },
    ],
    hiddenTests: [
      { id: 'h1', input: '(((', expectedOutput: 'NO' },
      { id: 'h2', input: '()[]{}(([]))', expectedOutput: 'YES' },
      { id: 'h3', input: ']', expectedOutput: 'NO' },
    ],
  },
  {
    id: 'ct_med_03',
    title: 'Two-Core Target Pair Count',
    difficulty: 'medium',
    description:
      'Given N distinct integer cell voltages and a target voltage T, count how many unordered index pairs (i < j) satisfy a[i] + a[j] == T.',
    inputFormat: 'First line: two integers N and T. Second line: N distinct space-separated integers.',
    outputFormat: 'A single integer — number of pairs summing to T.',
    constraints: '1 <= N <= 5 * 10^4, -10^9 <= a[i], T <= 10^9',
    sampleInput: '6 10\n2 8 4 6 1 9',
    sampleOutput: '3',
    starterCode: makeStarterTemplates({
      pyBody: '    n, target = int(data[0]), int(data[1])\n    nums = [int(x) for x in data[2:2 + n]]\n    # TODO: count pairs summing to target\n    print(0)',
      jsBody: '  const n = Number(data[0]);\n  const target = Number(data[1]);\n  const nums = data.slice(2, 2 + n).map(Number);\n  // TODO: count pairs summing to target\n  console.log(0);',
      cBody: '    int n; long long target;\n    if (scanf("%d %lld", &n, &target) == 2) {\n        // TODO: sort + two-pointer pair count\n    }',
      cppBody: '    int n; long long target;\n    if (cin >> n >> target) {\n        vector<long long> a(n);\n        for (int i = 0; i < n; i++) cin >> a[i];\n        // TODO: count pairs summing to target\n    }',
      javaBody: '        if (sc.hasNextInt()) {\n            int n = sc.nextInt();\n            long target = sc.nextLong();\n            long[] a = new long[n];\n            for (int i = 0; i < n; i++) a[i] = sc.nextLong();\n            // TODO: count pairs summing to target\n        }',
    }),
    publicTests: [
      { id: 'p1', input: '6 10\n2 8 4 6 1 9', expectedOutput: '3' },
      { id: 'p2', input: '4 100\n10 20 30 40', expectedOutput: '0' },
    ],
    hiddenTests: [
      { id: 'h1', input: '5 0\n-5 -2 0 2 5', expectedOutput: '2' },
      { id: 'h2', input: '1 5\n5', expectedOutput: '0' },
      { id: 'h3', input: '7 15\n7 8 3 12 5 10 1', expectedOutput: '3' },
    ],
  },
  {
    id: 'ct_med_04',
    title: 'Binary Set-Bit Salvo',
    difficulty: 'medium',
    description:
      'Every `1` bit in the binary representation of non-negative integer X fires a micro-missile. Given X, print the number of set bits (`1`s) in X.',
    inputFormat: 'A single non-negative 64-bit integer X.',
    outputFormat: 'A single integer — number of 1-bits in X.',
    constraints: '0 <= X <= 10^18',
    sampleInput: '29',
    sampleOutput: '4',
    starterCode: makeStarterTemplates({
      pyBody: '    x = int(data[0])\n    # TODO: print count of 1-bits in binary representation of x\n    print(0)',
      jsBody: '  let x = BigInt(data[0]);\n  // TODO: print count of 1-bits in binary representation of x\n  console.log(0);',
      cBody: '    unsigned long long x;\n    if (scanf("%llu", &x) == 1) {\n        // TODO: count set bits in x\n    }',
      cppBody: '    unsigned long long x;\n    if (cin >> x) {\n        // TODO: count set bits in x\n    }',
      javaBody: '        if (sc.hasNextLong()) {\n            long x = sc.nextLong();\n            // TODO: count set bits in x\n        }',
    }),
    publicTests: [
      { id: 'p1', input: '29', expectedOutput: '4' },
      { id: 'p2', input: '64', expectedOutput: '1' },
    ],
    hiddenTests: [
      { id: 'h1', input: '0', expectedOutput: '0' },
      { id: 'h2', input: '1023', expectedOutput: '10' },
      { id: 'h3', input: '1152921504606846975', expectedOutput: '60' },
    ],
  },

  // ==========================================================================
  // HARD TIER (4 Problems)
  // ==========================================================================
  {
    id: 'ct_hard_01',
    title: 'Minimum Ammo Coin Synthesis',
    difficulty: 'hard',
    description:
      'To fire an exact caliber burst of energy E, you have N unlimited energy cartridge types. Print the minimum number of cartridges needed to sum to E, or `-1` if E cannot be formed.',
    inputFormat: 'First line: two integers N and E. Second line: N positive cartridge values.',
    outputFormat: 'A single integer — minimum cartridges required, or -1.',
    constraints: '1 <= N <= 50, 0 <= E <= 10^4',
    sampleInput: '3 11\n1 2 5',
    sampleOutput: '3',
    starterCode: makeStarterTemplates({
      pyBody: '    n, target = int(data[0]), int(data[1])\n    coins = [int(x) for x in data[2:2 + n]]\n    # TODO: DP minimum coins for target, or -1\n    print(-1)',
      jsBody: '  const n = Number(data[0]);\n  const target = Number(data[1]);\n  const coins = data.slice(2, 2 + n).map(Number);\n  // TODO: DP minimum coins for target, or -1\n  console.log(-1);',
      cBody: '    int n, target;\n    if (scanf("%d %d", &n, &target) == 2) {\n        // TODO: bottom-up DP\n    }',
      cppBody: '    int n, target;\n    if (cin >> n >> target) {\n        vector<int> c(n);\n        for (int i = 0; i < n; i++) cin >> c[i];\n        // TODO: bottom-up DP\n    }',
      javaBody: '        if (sc.hasNextInt()) {\n            int n = sc.nextInt(), target = sc.nextInt();\n            int[] c = new int[n];\n            for (int i = 0; i < n; i++) c[i] = sc.nextInt();\n            // TODO: bottom-up DP\n        }',
    }),
    publicTests: [
      { id: 'p1', input: '3 11\n1 2 5', expectedOutput: '3' },
      { id: 'p2', input: '1 3\n2', expectedOutput: '-1' },
    ],
    hiddenTests: [
      { id: 'h1', input: '2 0\n3 5', expectedOutput: '0' },
      { id: 'h2', input: '3 6\n1 3 4', expectedOutput: '2' },
      { id: 'h3', input: '4 27\n4 7 9 11', expectedOutput: '3' },
    ],
  },
  {
    id: 'ct_hard_02',
    title: 'Longest Increasing Trajectory',
    difficulty: 'hard',
    description:
      'Given N altitude checkpoints along a missile trajectory, compute the length of the Longest Strictly Increasing Subsequence (LIS).',
    inputFormat: 'First line: integer N. Second line: N space-separated integers.',
    outputFormat: 'A single integer — length of the longest strictly increasing subsequence.',
    constraints: '1 <= N <= 2500, -10^5 <= a[i] <= 10^5',
    sampleInput: '8\n10 9 2 5 3 7 101 18',
    sampleOutput: '4',
    starterCode: makeStarterTemplates({
      pyBody: '    n = int(data[0])\n    arr = [int(x) for x in data[1:1 + n]]\n    # TODO: print length of LIS\n    print(0)',
      jsBody: '  const n = Number(data[0]);\n  const arr = data.slice(1, 1 + n).map(Number);\n  // TODO: print length of LIS\n  console.log(0);',
      cBody: '    int n;\n    if (scanf("%d", &n) == 1) {\n        // TODO: compute LIS length\n    }',
      cppBody: '    int n;\n    if (cin >> n) {\n        vector<int> a(n);\n        for (int i = 0; i < n; i++) cin >> a[i];\n        // TODO: compute LIS length\n    }',
      javaBody: '        if (sc.hasNextInt()) {\n            int n = sc.nextInt();\n            int[] a = new int[n];\n            for (int i = 0; i < n; i++) a[i] = sc.nextInt();\n            // TODO: compute LIS length\n        }',
    }),
    publicTests: [
      { id: 'p1', input: '8\n10 9 2 5 3 7 101 18', expectedOutput: '4' },
      { id: 'p2', input: '5\n7 7 7 7 7', expectedOutput: '1' },
    ],
    hiddenTests: [
      { id: 'h1', input: '6\n0 1 0 3 2 3', expectedOutput: '4' },
      { id: 'h2', input: '5\n9 7 5 3 1', expectedOutput: '1' },
      { id: 'h3', input: '7\n1 3 6 7 9 4 10', expectedOutput: '6' },
    ],
  },
  {
    id: 'ct_hard_03',
    title: 'Armor Crater Rainwater Trap',
    difficulty: 'hard',
    description:
      'Given N non-negative integers representing elevation bars of width 1 across damaged tank armor, compute how many total units of coolant fluid are trapped between the bars.',
    inputFormat: 'First line: integer N. Second line: N non-negative integers.',
    outputFormat: 'A single integer — total trapped units.',
    constraints: '1 <= N <= 5 * 10^4, 0 <= h[i] <= 10^4',
    sampleInput: '12\n0 1 0 2 1 0 1 3 2 1 2 1',
    sampleOutput: '6',
    starterCode: makeStarterTemplates({
      pyBody: '    n = int(data[0])\n    h = [int(x) for x in data[1:1 + n]]\n    # TODO: two-pointer trapped fluid volume\n    print(0)',
      jsBody: '  const n = Number(data[0]);\n  const h = data.slice(1, 1 + n).map(Number);\n  // TODO: two-pointer trapped fluid volume\n  console.log(0);',
      cBody: '    int n;\n    if (scanf("%d", &n) == 1) {\n        // TODO: compute trapped volume\n    }',
      cppBody: '    int n;\n    if (cin >> n) {\n        vector<long long> h(n);\n        for (int i = 0; i < n; i++) cin >> h[i];\n        // TODO: compute trapped volume\n    }',
      javaBody: '        if (sc.hasNextInt()) {\n            int n = sc.nextInt();\n            long[] h = new long[n];\n            for (int i = 0; i < n; i++) h[i] = sc.nextLong();\n            // TODO: compute trapped volume\n        }',
    }),
    publicTests: [
      { id: 'p1', input: '12\n0 1 0 2 1 0 1 3 2 1 2 1', expectedOutput: '6' },
      { id: 'p2', input: '6\n4 2 0 3 2 5', expectedOutput: '9' },
    ],
    hiddenTests: [
      { id: 'h1', input: '4\n1 2 3 4', expectedOutput: '0' },
      { id: 'h2', input: '3\n5 0 5', expectedOutput: '5' },
      { id: 'h3', input: '7\n3 0 1 3 0 5 2', expectedOutput: '8' },
    ],
  },
  {
    id: 'ct_hard_04',
    title: 'Subarray Exact Energy Count',
    difficulty: 'hard',
    description:
      'Given an array of N integers (which may include negatives and zeros) and target K, count the total number of contiguous subarrays whose sum equals K.',
    inputFormat: 'First line: two integers N and K. Second line: N space-separated integers.',
    outputFormat: 'A single integer — count of contiguous subarrays summing to K.',
    constraints: '1 <= N <= 5 * 10^4, -1000 <= a[i] <= 1000, -10^7 <= K <= 10^7',
    sampleInput: '3 2\n1 1 1',
    sampleOutput: '2',
    starterCode: makeStarterTemplates({
      pyBody: '    n, k = int(data[0]), int(data[1])\n    arr = [int(x) for x in data[2:2 + n]]\n    # TODO: prefix-sum frequency map count\n    print(0)',
      jsBody: '  const n = Number(data[0]);\n  const k = Number(data[1]);\n  const arr = data.slice(2, 2 + n).map(Number);\n  // TODO: prefix-sum frequency map count\n  console.log(0);',
      cBody: '    int n; long long k;\n    if (scanf("%d %lld", &n, &k) == 2) {\n        // TODO: count subarrays summing to k\n    }',
      cppBody: '    int n; long long k;\n    if (cin >> n >> k) {\n        vector<long long> a(n);\n        for (int i = 0; i < n; i++) cin >> a[i];\n        // TODO: prefix-sum unordered_map count\n    }',
      javaBody: '        if (sc.hasNextInt()) {\n            int n = sc.nextInt();\n            long k = sc.nextLong();\n            long[] a = new long[n];\n            for (int i = 0; i < n; i++) a[i] = sc.nextLong();\n            // TODO: prefix-sum HashMap count\n        }',
    }),
    publicTests: [
      { id: 'p1', input: '3 2\n1 1 1', expectedOutput: '2' },
      { id: 'p2', input: '3 3\n1 2 3', expectedOutput: '2' },
    ],
    hiddenTests: [
      { id: 'h1', input: '5 0\n1 -1 1 -1 0', expectedOutput: '7' },
      { id: 'h2', input: '4 5\n5 0 0 5', expectedOutput: '6' },
      { id: 'h3', input: '4 99\n1 2 3 4', expectedOutput: '0' },
    ],
  },
];

const CHALLENGE_MAP = new Map(SERVER_TANK_CHALLENGES.map((c) => [c.id, c]));

export function getServerTankChallengeById(challengeId) {
  return CHALLENGE_MAP.get(challengeId) || null;
}

export function selectTankBattleChallengeSequence(difficulty = 'easy', count = 6) {
  const pool = SERVER_TANK_CHALLENGES.filter((c) => c.difficulty === difficulty);
  const others = SERVER_TANK_CHALLENGES.filter((c) => c.difficulty !== difficulty);
  const combined = [...pool, ...others];
  return combined.slice(0, Math.max(4, count));
}

export function toPublicTankChallenge(challenge) {
  if (!challenge) return null;
  return {
    id: challenge.id,
    title: challenge.title,
    difficulty: challenge.difficulty,
    description: challenge.description,
    inputFormat: challenge.inputFormat,
    outputFormat: challenge.outputFormat,
    constraints: challenge.constraints,
    sampleInput: challenge.sampleInput,
    sampleOutput: challenge.sampleOutput,
    starterCode: challenge.starterCode,
    publicTestCount: challenge.publicTests.length,
    hiddenTestCount: challenge.hiddenTests.length,
    totalTestCount: challenge.publicTests.length + challenge.hiddenTests.length,
  };
}
