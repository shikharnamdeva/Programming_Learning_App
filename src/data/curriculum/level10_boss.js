/**
 * UNIT 1 — C PROGRAMMING FUNDAMENTALS: Level 10 (Fundamentals Boss Challenge)
 * & All 10 C Coding Playground Challenges (c_challenge_01 .. c_challenge_10)
 */

export const C_LEVEL_10_BOSS = {
  id: 'c_level_10',
  unitId: 'c_unit_01',
  languageId: 'c',
  order: 10,
  isBoss: true,
  title: 'Fundamentals Boss Challenge',
  subtitle: 'Ultimate synthesis test combining types, I/O, operators, precedence, branching, and switch traps!',
  estimatedMinutes: 20,
  codingChallengeId: 'c_challenge_10',
  objectives: [
    'Synthesize every Unit 1 concept under multi-step C code execution scenarios.',
    'Catch subtle compound bugs combining integer division, short-circuiting, format specifiers, and switch fall-through.',
    'Complete Unit 1 to unlock the exclusive Code Explorer & Fundamentals Boss Slayer badges!',
  ],
  concepts: [
    {
      heading: 'Boss Arena Briefing',
      body: 'You have conquered 9 levels of C fundamentals. The Boss Challenge tests how these rules interact together in real programs: ASCII arithmetic inside `switch`, short-circuit side effects, `sizeof` expressions, ternary precedence, and precision formatting. Score 80%+ to claim your +25 XP Level Bonus, +100 XP Unit 1 Bonus, and unit completion badges!',
      code: `// Boss Tip: Trace types, side-effects, and control flow line by line!
int a = 7, b = 2;
double ratio = (a > b) ? (double)a / b : 0.0; // 3.5`,
    },
  ],
  realWorldApplication:
    'Production systems bugs rarely come from a single keyword in isolation—they arise when data conversions, operator precedence, and edge-case branches collide.',
  questions: [
    {
      id: 'c_l10_q01',
      type: 'predict_output',
      difficulty: 'medium',
      prompt: 'Boss Stage 1 — Short-Circuit Side Effects: What exact values are printed?',
      codeSnippet: `#include <stdio.h>\nint main(void) {\n    int a = 0, b = 5;\n    if (a && ++b) {\n        printf("In ");\n    }\n    printf("%d %d", a, b);\n    return 0;\n}`,
      options: ['In 0 6', '0 6', '0 5', 'In 0 5'],
      correctIndex: 2,
      hint: '`a` is `0` on the left of `&&` — does `++b` ever execute?',
      explanation:
        'Because `a` is `0` (false), `a && ++b` short-circuits immediately! `++b` is NEVER evaluated, so `b` stays `5` and `"In "` is skipped, printing `0 5`.',
    },
    {
      id: 'c_l10_q02',
      type: 'predict_output',
      difficulty: 'medium',
      prompt: 'Boss Stage 2 — Mixed Division & Modulo: What is printed?',
      codeSnippet: `int n = 29;\nint tens = n / 10;\nint ones = n % 10;\nprintf("%d", tens + ones);`,
      options: ['11', '11.9', '29', '10'],
      correctIndex: 0,
      hint: '`29 / 10` is `2`, and `29 % 10` is `9`.',
      explanation:
        '`29 / 10` yields integer quotient `2` and `29 % 10` yields remainder `9`. Their sum `2 + 9` prints `11`.',
    },
    {
      id: 'c_l10_q03',
      type: 'find_error',
      difficulty: 'hard',
      prompt: 'Boss Stage 3 — Macro Substitution Trap: Why does `sq` print `11` instead of `25` here?',
      codeSnippet: `1: #define SQUARE(x) x * x\n2: int main(void) {\n3:     int sq = SQUARE(2 + 3);\n4:     printf("%d", sq);\n5:     return 0;\n6: }`,
      options: [
        'Line 1 — unparenthesized macro expands to `2 + 3 * 2 + 3`, which evaluates as `2 + 6 + 3 = 11`',
        'Line 3 — macros cannot take `+` arguments',
        'Line 4 — `%d` cannot print macro results',
        'It actually prints 25',
      ],
      correctIndex: 0,
      hint: 'Substitute `2 + 3` directly into `x * x` without adding parentheses!',
      explanation:
        'Preprocessor macros do literal text replacement: `SQUARE(2 + 3)` expands to `2 + 3 * 2 + 3` = `2 + 6 + 3 = 11`! Macros should always wrap parameters and body: `#define SQUARE(x) ((x) * (x))`.',
    },
    {
      id: 'c_l10_q04',
      type: 'predict_output',
      difficulty: 'hard',
      prompt: 'Boss Stage 4 — ASCII + Switch Fall-Through: What does this code print?',
      codeSnippet: `char grade = 'A' + 1;\nswitch (grade) {\n    case 'A': printf("1"); break;\n    case 'B': printf("2");\n    case 'C': printf("3"); break;\n    default:  printf("0");\n}`,
      options: ['2', '23', '1', '0'],
      correctIndex: 1,
      hint: '`\'A\' + 1` is `\'B\'`, and check whether `case \'B\':` has a `break;`!',
      explanation:
        '`\'A\' + 1` produces `\'B\'`. Control enters `case \'B\':`, prints `"2"`, falls through into `case \'C\':` (no `break` on B), prints `"3"`, and breaks (`23`).',
    },
    {
      id: 'c_l10_q05',
      type: 'true_false',
      difficulty: 'hard',
      prompt: 'Boss Stage 5 — `sizeof` Side-Effect Rule: In `int x = 5; size_t s = sizeof(++x);`, `x` remains `5` after that line executes.',
      correctBoolean: true,
      hint: 'Does `sizeof` evaluate non-VLA expressions at runtime, or inspect their type at compile time?',
      explanation:
        'True! For standard (non-VLA) types, `sizeof` determines the byte width of the operand\'s type at compile time and NEVER evaluates the operand expression at runtime, so `++x` does not happen and `x` stays `5`!',
    },
    {
      id: 'c_l10_q06',
      type: 'fill_blank',
      difficulty: 'medium',
      prompt: 'Boss Stage 6 — Complete the ternary expression so `absVal` equals the absolute value of `n`: `int absVal = (n < 0) ? ____ : n;`',
      acceptedAnswers: ['-n', '(-n)', '0 - n'],
      caseInsensitive: false,
      hint: 'When `n` is negative (e.g. `-7`), negating `n` flips its sign to positive (`7`).',
      explanation:
        'When `n < 0`, `-n` negates the negative integer to yield its positive magnitude (for non-INT_MIN ints); otherwise `n` is already >= 0.',
    },
    {
      id: 'c_l10_q07',
      type: 'mcq',
      difficulty: 'medium',
      prompt: 'Boss Stage 7 — Which `printf` call accurately outputs `Score: 87.5%` given `double s = 87.5;`?',
      options: [
        'printf("Score: %d%", s);',
        'printf("Score: %.1f%%", s);',
        'printf("Score: %.1lf\\%", s);',
        'printf("Score: %1f%", &s);',
      ],
      correctIndex: 1,
      hint: 'Combine 1 decimal place (`%.1f`) with an escaped percent sign (`%%`).',
      explanation:
        '`%.1f` formats `87.5` with 1 decimal digit and `%%` prints a literal `%` sign (`Score: 87.5%`). `\\` does not escape `%` in C strings!',
    },
    {
      id: 'c_l10_q08',
      type: 'arrange_code',
      difficulty: 'hard',
      prompt: 'Boss Stage 8 — Arrange these lines inside `main()` to safely guard against division by zero when computing `a / b`:',
      blocks: [
        { id: 'bs1', code: 'int a = 20, b = 0;' },
        { id: 'bs2', code: 'if (b == 0) {' },
        { id: 'bs3', code: '    printf("Error: div by 0");' },
        { id: 'bs4', code: '} else {\n    printf("%d", a / b);\n}' },
      ],
      correctOrder: ['bs1', 'bs2', 'bs3', 'bs4'],
      hint: 'Declare `a` and `b`, test `b == 0` first, print the error message, and perform `a / b` only inside `else`.',
      explanation:
        'Checking `if (b == 0)` before evaluating `a / b` prevents undefined behavior / hardware trap on zero divisor.',
    },
    {
      id: 'c_l10_q09',
      type: 'predict_output',
      difficulty: 'hard',
      prompt: 'Boss Stage 9 — Logical OR Short-Circuiting: What is printed?',
      codeSnippet: `int x = 1, y = 10;\nif (x == 1 || ++y > 10) {\n    printf("%d", y);\n}`,
      options: ['11', '10', '1', '0'],
      correctIndex: 1,
      hint: '`x == 1` on the left of `||` is already TRUE!',
      explanation:
        'Logical OR (`||`) short-circuits as soon as its left operand (`x == 1`) is true (`1`). Therefore `++y > 10` is skipped and `y` remains `10`.',
    },
    {
      id: 'c_l10_q10',
      type: 'debug_code',
      difficulty: 'hard',
      prompt: 'Boss Stage 10 — Fix the broken range condition on Line 2 so it properly checks that `score` is at least `80` AND at most `100`:',
      codeSnippet: `int score = 88;\nif (80 <= score <= 100) { printf("Valid Pass!"); }`,
      acceptedFixes: [
        'if (score >= 80 && score <= 100) { printf("Valid Pass!"); }',
        'if (80 <= score && score <= 100) { printf("Valid Pass!"); }',
      ],
      hint: 'Split the mathematical chained inequality into two comparisons joined by `&&`.',
      explanation:
        'Chained inequalities like `80 <= score <= 100` evaluate `(80 <= score)` to `0` or `1`, which is always `<= 100`! Joining two explicit checks with `&&` (`score >= 80 && score <= 100`) fixes the bug.',
    },
  ],
};

/**
 * 10 Real C Coding Challenges (1 per Level) for the Monaco Coding Playground & Judge0 Backend Verifier.
 * Note: Hidden test cases are verified on the backend (`/api/execute` or Cloud Function `submitCodingChallenge`).
 */
export const C_CODING_CHALLENGES = [
  {
    id: 'c_challenge_01',
    levelId: 'c_level_01',
    order: 1,
    languageId: 'c',
    title: 'Quest 1: Signal the Arena',
    difficulty: 'easy',
    xpReward: 20,
    description:
      'Write a complete C program that prints the exact message `Hello, CODEQUEST!` followed by a newline (`\\n`) and returns `0`.',
    constraints: ['Output must match character-for-character (case-sensitive).'],
    starterCode: `#include <stdio.h>\n\nint main(void) {\n    // Print Hello, CODEQUEST! followed by a newline\n    \n    return 0;\n}\n`,
    sampleInput: '',
    sampleOutput: 'Hello, CODEQUEST!\n',
    publicTestCases: [
      { id: 'tc1', input: '', expectedOutput: 'Hello, CODEQUEST!' },
    ],
  },
  {
    id: 'c_challenge_02',
    levelId: 'c_level_02',
    order: 2,
    languageId: 'c',
    title: 'Quest 2: Two-Line Banner',
    difficulty: 'easy',
    xpReward: 20,
    description:
      'Use escape sequences inside `printf` to output `Learn to Code.` on the first line and `Level Up!` on the second line.',
    constraints: ['Use standard `<stdio.h>` and return 0 from `main`.'],
    starterCode: `#include <stdio.h>\n\nint main(void) {\n    // Print the two-line banner\n    \n    return 0;\n}\n`,
    sampleInput: '',
    sampleOutput: 'Learn to Code.\nLevel Up!\n',
    publicTestCases: [
      { id: 'tc1', input: '', expectedOutput: 'Learn to Code.\nLevel Up!' },
    ],
  },
  {
    id: 'c_challenge_03',
    levelId: 'c_level_03',
    order: 3,
    languageId: 'c',
    title: 'Quest 3: Swap Two Energy Cores',
    difficulty: 'easy',
    xpReward: 20,
    description:
      'Read two space-separated integers `a` and `b` from standard input, swap them, and print them separated by a single space.',
    constraints: ['-100000 <= a, b <= 100000'],
    starterCode: `#include <stdio.h>\n\nint main(void) {\n    int a = 0, b = 0;\n    if (scanf("%d %d", &a, &b) != 2) return 1;\n    // Swap a and b, then print "%d %d\\n"\n    \n    return 0;\n}\n`,
    sampleInput: '15 42',
    sampleOutput: '42 15',
    publicTestCases: [
      { id: 'tc1', input: '15 42', expectedOutput: '42 15' },
      { id: 'tc2', input: '-7 99', expectedOutput: '99 -7' },
    ],
  },
  {
    id: 'c_challenge_04',
    levelId: 'c_level_04',
    order: 4,
    languageId: 'c',
    title: 'Quest 4: ASCII Code Inspector',
    difficulty: 'easy',
    xpReward: 20,
    description:
      'Read a single non-whitespace character `ch` from standard input and print its integer ASCII value.',
    constraints: ['Input is a printable ASCII character.'],
    starterCode: `#include <stdio.h>\n\nint main(void) {\n    char ch = '\\0';\n    if (scanf(" %c", &ch) != 1) return 1;\n    // Print the integer ASCII code of ch\n    \n    return 0;\n}\n`,
    sampleInput: 'A',
    sampleOutput: '65',
    publicTestCases: [
      { id: 'tc1', input: 'A', expectedOutput: '65' },
      { id: 'tc2', input: 'z', expectedOutput: '122' },
    ],
  },
  {
    id: 'c_challenge_05',
    levelId: 'c_level_05',
    order: 5,
    languageId: 'c',
    title: 'Quest 5: Precision Temperature Converter',
    difficulty: 'medium',
    xpReward: 20,
    description:
      'Read a Celsius temperature as a `double` (`c`) and print the equivalent Fahrenheit value `F = (c * 9.0 / 5.0) + 32.0` formatted to exactly 2 decimal places (`%.2f`).',
    constraints: ['-273.15 <= c <= 1000.0'],
    starterCode: `#include <stdio.h>\n\nint main(void) {\n    double c = 0.0;\n    if (scanf("%lf", &c) != 1) return 1;\n    // Compute Fahrenheit and print with %.2f\n    \n    return 0;\n}\n`,
    sampleInput: '37.0',
    sampleOutput: '98.60',
    publicTestCases: [
      { id: 'tc1', input: '37.0', expectedOutput: '98.60' },
      { id: 'tc2', input: '0', expectedOutput: '32.00' },
    ],
  },
  {
    id: 'c_challenge_06',
    levelId: 'c_level_06',
    order: 6,
    languageId: 'c',
    title: 'Quest 6: Quotient & Remainder Splitter',
    difficulty: 'medium',
    xpReward: 20,
    description:
      'Read two positive integers `a` and `b` (`b > 0`) and print `a / b` followed by a space and `a % b`.',
    constraints: ['1 <= a <= 10^9, 1 <= b <= 10^9'],
    starterCode: `#include <stdio.h>\n\nint main(void) {\n    int a = 0, b = 1;\n    if (scanf("%d %d", &a, &b) != 2) return 1;\n    // Print quotient and remainder separated by a space\n    \n    return 0;\n}\n`,
    sampleInput: '29 6',
    sampleOutput: '4 5',
    publicTestCases: [
      { id: 'tc1', input: '29 6', expectedOutput: '4 5' },
      { id: 'tc2', input: '100 25', expectedOutput: '4 0' },
    ],
  },
  {
    id: 'c_challenge_07',
    levelId: 'c_level_07',
    order: 7,
    languageId: 'c',
    title: 'Quest 7: Level Pass Gatekeeper',
    difficulty: 'medium',
    xpReward: 20,
    description:
      'Read an integer `accuracy` (`0` to `100`). Print `UNLOCKED` if `accuracy >= 80`, otherwise print `RETRY`.',
    constraints: ['0 <= accuracy <= 100'],
    starterCode: `#include <stdio.h>\n\nint main(void) {\n    int accuracy = 0;\n    if (scanf("%d", &accuracy) != 1) return 1;\n    // Print UNLOCKED if >= 80, else RETRY\n    \n    return 0;\n}\n`,
    sampleInput: '85',
    sampleOutput: 'UNLOCKED',
    publicTestCases: [
      { id: 'tc1', input: '85', expectedOutput: 'UNLOCKED' },
      { id: 'tc2', input: '79', expectedOutput: 'RETRY' },
    ],
  },
  {
    id: 'c_challenge_08',
    levelId: 'c_level_08',
    order: 8,
    languageId: 'c',
    title: 'Quest 8: Gregorian Leap Year Validator',
    difficulty: 'medium',
    xpReward: 20,
    description:
      'Read a positive integer `year` and print `LEAP` if it is a Gregorian leap year (`divisible by 400`, OR `divisible by 4 and not by 100`), otherwise print `COMMON`.',
    constraints: ['1600 <= year <= 9999'],
    starterCode: `#include <stdio.h>\n\nint main(void) {\n    int year = 0;\n    if (scanf("%d", &year) != 1) return 1;\n    // Print LEAP or COMMON\n    \n    return 0;\n}\n`,
    sampleInput: '2000',
    sampleOutput: 'LEAP',
    publicTestCases: [
      { id: 'tc1', input: '2000', expectedOutput: 'LEAP' },
      { id: 'tc2', input: '1900', expectedOutput: 'COMMON' },
      { id: 'tc3', input: '2028', expectedOutput: 'LEAP' },
    ],
  },
  {
    id: 'c_challenge_09',
    levelId: 'c_level_09',
    order: 9,
    languageId: 'c',
    title: 'Quest 9: Switch Arithmetic Dispatcher',
    difficulty: 'medium',
    xpReward: 20,
    description:
      'Read `int a`, `char op` (`+`, `-`, `*`, `/`), and `int b`. Use a `switch (op)` statement to print the integer result. If `op` is `/` and `b == 0`, print `ERR`.',
    constraints: ['-10000 <= a, b <= 10000'],
    starterCode: `#include <stdio.h>\n\nint main(void) {\n    int a = 0, b = 0;\n    char op = '+';\n    if (scanf("%d %c %d", &a, &op, &b) != 3) return 1;\n    // Dispatch using switch(op)\n    \n    return 0;\n}\n`,
    sampleInput: '12 * 4',
    sampleOutput: '48',
    publicTestCases: [
      { id: 'tc1', input: '12 * 4', expectedOutput: '48' },
      { id: 'tc2', input: '15 / 0', expectedOutput: 'ERR' },
    ],
  },
  {
    id: 'c_challenge_10',
    levelId: 'c_level_10',
    order: 10,
    languageId: 'c',
    title: 'Boss Quest 10: CODEQUEST Rank Classifier',
    difficulty: 'hard',
    xpReward: 20,
    description:
      'Read two integers: `correct` and `total` (`total > 0`). Compute exact floating-point percentage `pct = ((double)correct / total) * 100.0`. Print `S` if `pct == 100.0`, `A` if `pct >= 90.0`, `B` if `pct >= 80.0`, or `F` if `pct < 80.0`, followed by a space and `pct` formatted to 1 decimal place (`%.1f`).',
    constraints: ['0 <= correct <= total <= 1000, total > 0'],
    starterCode: `#include <stdio.h>\n\nint main(void) {\n    int correct = 0, total = 1;\n    if (scanf("%d %d", &correct, &total) != 2 || total <= 0) return 1;\n    // Compute exact percentage and print "<RANK> <PCT>\\n"\n    \n    return 0;\n}\n`,
    sampleInput: '9 10',
    sampleOutput: 'A 90.0',
    publicTestCases: [
      { id: 'tc1', input: '9 10', expectedOutput: 'A 90.0' },
      { id: 'tc2', input: '10 10', expectedOutput: 'S 100.0' },
      { id: 'tc3', input: '7 10', expectedOutput: 'F 70.0' },
    ],
  },
];
