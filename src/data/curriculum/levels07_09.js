/**
 * UNIT 1 — C PROGRAMMING FUNDAMENTALS: Levels 7 to 9
 * Level 7: Conditional Statements | Level 8: If-Else and Nested Conditions | Level 9: Switch Statements
 */

export const C_LEVELS_07_TO_09 = [
  {
    id: 'c_level_07',
    unitId: 'c_unit_01',
    languageId: 'c',
    order: 7,
    title: 'Conditional Statements',
    subtitle: 'Truthiness in C (0 vs non-zero), if statements, relational guards, and the = vs == trap',
    estimatedMinutes: 15,
    codingChallengeId: 'c_challenge_07',
    objectives: [
      'Understand how C evaluates truthiness (0 is false; ANY non-zero value is true).',
      'Write safe `if` guards with compound relational and logical operators.',
      'Spot and prevent accidental assignment (`=`) inside `if (...)` conditions.',
    ],
    concepts: [
      {
        heading: 'How C Defines True and False',
        body: 'In C, integer `0` means FALSE, and ANY non-zero value (`1`, `42`, `-5`) means TRUE! Relational expressions like `score >= 80` evaluate to `1` when true and `0` when false. You can also include `<stdbool.h>` (C99+) to use `bool`, `true`, and `false`.',
        code: `int score = 85;
if (score >= 80) {
    printf("Level Unlocked!\\n");
}`,
      },
      {
        heading: 'Two Classic C Traps: `if (x = 5)` and Chained `10 < x < 20`',
        body: 'Trap 1: `if (x = 5)` ASSIGNS `5` to `x` and evaluates to `5` (non-zero = TRUE!). Always use `==`. Trap 2: NEVER write `if (10 < x < 20)` in C — `(10 < x)` becomes `0` or `1`, and both `0 < 20` and `1 < 20` are ALWAYS true! Write `if (x > 10 && x < 20)` instead.',
        code: `if (x > 10 && x < 20) {
    printf("In range!\\n");
}`,
      },
    ],
    realWorldApplication:
      'Security bounds checks in OS system calls validate buffer indices (`if (idx >= 0 && idx < maxLen)`) before touching memory to block buffer-overflow exploits.',
    questions: [
      {
        id: 'c_l07_q01',
        type: 'mcq',
        difficulty: 'easy',
        prompt: 'In C, which integer value(s) evaluate to FALSE inside an `if (...)` condition?',
        options: [
          'Only negative numbers',
          'Only 0',
          '0 and -1',
          'Any even number',
        ],
        correctIndex: 1,
        hint: 'What about `-1`? In C, `-1` is non-zero!',
        explanation:
          'In C, ONLY `0` (or null pointer `0` / `0.0`) is false. Every non-zero value—including negative numbers like `-1`—is true!',
      },
      {
        id: 'c_l07_q02',
        type: 'predict_output',
        difficulty: 'medium',
        prompt: 'Look closely at `-5` inside `if (-5)`. What is printed?',
        codeSnippet: `#include <stdio.h>\nint main(void) {\n    if (-5) {\n        printf("Alpha");\n    }\n    printf("Beta");\n    return 0;\n}`,
        options: ['Beta', 'AlphaBeta', 'Alpha', 'Compilation Error'],
        correctIndex: 1,
        hint: 'Is `-5` equal to `0`, or is it non-zero?',
        explanation:
          'Because `-5` is non-zero, `if (-5)` is TRUE! `"Alpha"` prints, followed unconditionally by `"Beta"`, yielding `AlphaBeta`.',
      },
      {
        id: 'c_l07_q03',
        type: 'find_error',
        difficulty: 'medium',
        prompt: 'Why does this program print `"Zero!"` even though `lives` started at `0` and the condition says `lives = 3`?',
        codeSnippet: `1: int lives = 0;\n2: if (lives = 3) {\n3:     printf("Three lives!");\n4: }`,
        options: [
          'Line 2 — uses assignment `=` instead of equality `==`, overwriting `lives` to `3` (true)',
          'Line 1 — `lives` cannot be 0',
          'Line 3 — missing newline causes bug',
          'It actually does not print anything',
        ],
        correctIndex: 0,
        hint: 'Single `=` assigns `3` to `lives` and evaluates to `3`!',
        explanation:
          '`if (lives = 3)` assigns `3` to `lives` and evaluates to `3` (non-zero = true), so `"Three lives!"` ALWAYS executes! Use `if (lives == 3)`.',
      },
      {
        id: 'c_l07_q04',
        type: 'mcq',
        difficulty: 'medium',
        prompt: 'How do you properly check whether `temp` is strictly between `20` and `30` in C?',
        options: [
          'if (20 < temp < 30)',
          'if (temp > 20 && temp < 30)',
          'if (temp > 20 || temp < 30)',
          'if (temp between 20 and 30)',
        ],
        correctIndex: 1,
        hint: 'Combine two separate comparisons with logical AND (`&&`).',
        explanation:
          '`temp > 20 && temp < 30` checks both bounds properly. `20 < temp < 30` parses as `(20 < temp) < 30`, which compares `0` or `1` against `30` (always true!), and `||` is also true for every number!',
      },
      {
        id: 'c_l07_q05',
        type: 'predict_output',
        difficulty: 'hard',
        prompt: 'Beware the stray semicolon after `if (...)`! What does this snippet print?',
        codeSnippet: `int x = 2;\nif (x > 10);\n{\n    printf("Big");\n}`,
        options: ['Nothing (empty output)', 'Big', '2', 'Compilation Error'],
        correctIndex: 1,
        hint: 'Look at the `;` at the end of `if (x > 10);` — it terminates the `if` with an empty statement!',
        explanation:
          'The semicolon on `if (x > 10);` acts as the entire body of the `if` (an empty null statement). The `{ printf("Big"); }` block after it runs unconditionally, printing `Big`!',
      },
      {
        id: 'c_l07_q06',
        type: 'fill_blank',
        difficulty: 'easy',
        prompt: 'Which C99 standard header defines the `bool`, `true`, and `false` macros? `#include <____.h>`',
        acceptedAnswers: ['stdbool'],
        caseInsensitive: false,
        hint: 'STanDard BOOLean -> `stdbool`.',
        explanation:
          '`#include <stdbool.h>` (introduced in C99) provides `bool`, `true` (`1`), and `false` (`0`).',
      },
      {
        id: 'c_l07_q07',
        type: 'true_false',
        difficulty: 'easy',
        prompt: 'The relational expression `(10 == 10)` evaluates to the integer `1` in C.',
        correctBoolean: true,
        hint: 'What integer value do relational operators produce when true?',
        explanation:
          'True! In C, relational (`==`, `!=`, `<`, `>`, `<=`, `>=`) and logical (`&&`, `||`, `!`) operators always yield `int` value `1` for true and `0` for false.',
      },
      {
        id: 'c_l07_q08',
        type: 'arrange_code',
        difficulty: 'medium',
        prompt: 'Arrange these lines to check if `n` is even and print `"Even"`:',
        blocks: [
          { id: 'c1', code: 'int n = 14;' },
          { id: 'c2', code: 'if (n % 2 == 0) {' },
          { id: 'c3', code: '    printf("Even");' },
          { id: 'c4', code: '}' },
        ],
        correctOrder: ['c1', 'c2', 'c3', 'c4'],
        hint: 'An integer is even when its remainder modulo 2 equals 0.',
        explanation:
          'Initialize `n = 14`, check `if (n % 2 == 0) {`, print `"Even"`, and close `}`.',
      },
      {
        id: 'c_l07_q09',
        type: 'predict_output',
        difficulty: 'medium',
        prompt: 'What does logical NOT (`!`) output here?',
        codeSnippet: `int ready = 0;\nif (!ready) {\n    printf("Wait");\n}`,
        options: ['Nothing', 'Wait', '0', '1'],
        correctIndex: 1,
        hint: '`ready` is `0` (false), so `!ready` flips it to `1` (true).',
        explanation:
          '`!0` evaluates to `1` (true), so the `if` body executes and prints `Wait`.',
      },
      {
        id: 'c_l07_q10',
        type: 'debug_code',
        difficulty: 'hard',
        prompt: 'Fix the buggy equality check on Line 2 so it tests whether `xp` equals `100` instead of assigning `100`:',
        codeSnippet: `int xp = 40;\nif (xp = 100) { printf("Century!"); }`,
        acceptedFixes: [
          'if (xp == 100) { printf("Century!"); }',
        ],
        hint: 'Replace `=` inside `if (...)` with `==`.',
        explanation:
          '`if (xp == 100) { printf("Century!"); }` compares `xp` against `100` without mutating `xp`.',
      },
    ],
  },

  {
    id: 'c_level_08',
    unitId: 'c_unit_01',
    languageId: 'c',
    order: 8,
    title: 'If-Else and Nested Conditions',
    subtitle: 'if-else ladders, nested branching, dangling-else resolution, and ternary (?:)',
    estimatedMinutes: 16,
    codingChallengeId: 'c_challenge_08',
    objectives: [
      'Construct mutually exclusive multi-way branches with `if / else if / else`.',
      'Trace nested conditions and avoid the "dangling else" ambiguity with braces.',
      'Write concise value selections using the conditional ternary operator `cond ? a : b`.',
    ],
    concepts: [
      {
        heading: 'Mutually Exclusive if / else if / else Ladders',
        body: 'In an `if ... else if ... else` chain, conditions are tested top-to-bottom. As soon as the FIRST true branch executes, all remaining `else if` and `else` blocks are skipped! Order thresholds from strictest to broadest.',
        code: `if (score >= 90) {
    printf("Rank S\\n");
} else if (score >= 80) {
    printf("Pass\\n");
} else {
    printf("Retry\\n");
}`,
      },
      {
        heading: 'Dangling Else & Ternary Operator (?:)',
        body: 'Without curly braces, an `else` always binds to the NEAREST preceding unmatched `if` (the "dangling else" rule) — always use `{ }`! For simple value choices, use the ternary expression `condition ? valueIfTrue : valueIfFalse`.',
        code: `int maxVal = (a > b) ? a : b;`,
      },
    ],
    realWorldApplication:
      'Tax-bracket calculators, HTTP response routers, and game rank matchmakers rely on ordered `else if` ladders so a user falls into exactly one tier.',
    questions: [
      {
        id: 'c_l08_q01',
        type: 'predict_output',
        difficulty: 'easy',
        prompt: 'What is printed when `score = 92`?',
        codeSnippet: `int score = 92;\nif (score >= 90) {\n    printf("Gold");\n} else if (score >= 80) {\n    printf("Silver");\n} else {\n    printf("Bronze");\n}`,
        options: ['GoldSilver', 'Gold', 'Silver', 'GoldSilverBronze'],
        correctIndex: 1,
        hint: 'Once `if (score >= 90)` matches, does `else if` run?',
        explanation:
          'Because `92 >= 90` is true, `"Gold"` prints and the entire remainder of the `else if / else` ladder is skipped.',
      },
      {
        id: 'c_l08_q02',
        type: 'find_error',
        difficulty: 'medium',
        prompt: 'Why does this grading ladder give `"Pass"` instead of `"Distinction"` when `marks = 95`?',
        codeSnippet: `1: int marks = 95;\n2: if (marks >= 50) {\n3:     printf("Pass");\n4: } else if (marks >= 90) {\n5:     printf("Distinction");\n6: }`,
        options: [
          'Line 2 checks the broader condition `marks >= 50` first, shadowing `marks >= 90` on Line 4',
          'Line 4 — `else if` is not valid syntax in C',
          'Line 1 — `95` overflows an `int`',
          'Line 5 — `"Distinction"` is too long for `printf`',
        ],
        correctIndex: 0,
        hint: 'Is `95 >= 50` true on Line 2?',
        explanation:
          '`95 >= 50` is already true on Line 2, so `"Pass"` runs and `else if (marks >= 90)` is unreachable dead logic! Always test `marks >= 90` BEFORE `marks >= 50`.',
      },
      {
        id: 'c_l08_q03',
        type: 'predict_output',
        difficulty: 'medium',
        prompt: 'Evaluate the ternary expression:',
        codeSnippet: `int a = 12, b = 20;\nint res = (a > b) ? a : b;\nprintf("%d", res);`,
        options: ['12', '20', '1', '0'],
        correctIndex: 1,
        hint: '`a > b` (`12 > 20`) is false, so the value after `:` is chosen.',
        explanation:
          '`12 > 20` is false (`0`), so the ternary operator evaluates to the third operand `b` (`20`).',
      },
      {
        id: 'c_l08_q04',
        type: 'predict_output',
        difficulty: 'hard',
        prompt: 'Dangling-else test! Watch indentation vs actual C grammar (no braces!): what prints?',
        codeSnippet: `int a = 0, b = 5;\nif (a > 0)\n    if (b > 0)\n        printf("One");\nelse\n    printf("Two");\nprintf("End");`,
        options: ['TwoEnd', 'End', 'OneEnd', 'Two'],
        correctIndex: 1,
        hint: 'Indentation is ignored by C! `else` attaches to `if (b > 0)`, and the outer `if (a > 0)` is false!',
        explanation:
          'In C, `else` binds to the nearest unmatched `if` (`if (b > 0)`), regardless of indentation! Because the outer `if (a > 0)` is false, the entire inner `if-else` is skipped, printing only `End`.',
      },
      {
        id: 'c_l08_q05',
        type: 'true_false',
        difficulty: 'easy',
        prompt: 'An `else` block in C can have its own parenthesized condition like `else (x < 0) { ... }` without the `if` keyword.',
        correctBoolean: false,
        hint: 'To test another condition, you MUST write `else if (...)`.',
        explanation:
          'False! Bare `else` cannot take a condition; writing `else (x < 0)` treats `(x < 0);` as the body expression and causes a syntax error on `{`. Always write `else if (x < 0)`.',
      },
      {
        id: 'c_l08_q06',
        type: 'fill_blank',
        difficulty: 'easy',
        prompt: 'Fill in the missing symbol in C\'s conditional ternary operator: `int sign = (n >= 0) ? 1 ____ -1;`',
        acceptedAnswers: [':'],
        caseInsensitive: false,
        hint: 'Ternary syntax pairs `?` with a colon.',
        explanation:
          'C\'s ternary operator has syntax `condition ? exprIfTrue : exprIfFalse`.',
      },
      {
        id: 'c_l08_q07',
        type: 'mcq',
        difficulty: 'medium',
        prompt: 'For a year `y`, which condition accurately tests if `y` is a Gregorian leap year?',
        options: [
          'y % 4 == 0',
          '(y % 400 == 0) || (y % 4 == 0 && y % 100 != 0)',
          '(y % 4 == 0) && (y % 400 == 0)',
          'y % 100 == 0',
        ],
        correctIndex: 1,
        hint: 'Century years like 1900 are NOT leap years, whereas 2000 IS a leap year!',
        explanation:
          'A year is a leap year if it is divisible by 400 (`2000`), OR divisible by 4 and NOT divisible by 100 (`2024`, excluding `1900`).',
      },
      {
        id: 'c_l08_q08',
        type: 'arrange_code',
        difficulty: 'medium',
        prompt: 'Arrange these blocks to classify `n = -3` into Positive, Negative, or Zero:',
        blocks: [
          { id: 'ie1', code: 'int n = -3;' },
          { id: 'ie2', code: 'if (n > 0) {\n    printf("Positive");' },
          { id: 'ie3', code: '} else if (n < 0) {\n    printf("Negative");' },
          { id: 'ie4', code: '} else {\n    printf("Zero");\n}' },
        ],
        correctOrder: ['ie1', 'ie2', 'ie3', 'ie4'],
        hint: 'Start with `int n = -3;`, then `if`, `else if`, and `else`.',
        explanation:
          'The ordered `if (n > 0)` -> `else if (n < 0)` -> `else` chain cleanly partitions all integers into three mutually exclusive cases.',
      },
      {
        id: 'c_l08_q09',
        type: 'predict_output',
        difficulty: 'medium',
        prompt: 'Trace this nested condition carefully: what prints?',
        codeSnippet: `int age = 20, hasTicket = 0;\nif (age >= 18) {\n    if (hasTicket) {\n        printf("Enter");\n    } else {\n        printf("Buy Ticket");\n    }\n} else {\n    printf("Too Young");\n}`,
        options: ['Enter', 'Buy Ticket', 'Too Young', 'Nothing'],
        correctIndex: 1,
        hint: '`age >= 18` is true (`20 >= 18`), and inside it `hasTicket` is `0` (false).',
        explanation:
          'Outer `age >= 18` succeeds; inner `hasTicket` is `0` (false), taking the inner `else` branch to print `Buy Ticket`.',
      },
      {
        id: 'c_l08_q10',
        type: 'debug_code',
        difficulty: 'hard',
        prompt: 'Fix Line 2 where `elseif` was written as one word (invalid in C):',
        codeSnippet: `if (x > 0) { printf("Pos"); }\nelseif (x < 0) { printf("Neg"); }`,
        acceptedFixes: ['else if (x < 0) { printf("Neg"); }'],
        hint: 'In C, `else if` must be two separate keywords separated by a space.',
        explanation:
          'Unlike PHP or Lua (`elseif`) or Python (`elif`), C has no single-word `elseif` keyword; it uses `else` followed by `if`: `else if (x < 0) { printf("Neg"); }`.',
      },
    ],
  },

  {
    id: 'c_level_09',
    unitId: 'c_unit_01',
    languageId: 'c',
    order: 9,
    title: 'Switch Statements',
    subtitle: 'Integer/char dispatch, case constant expressions, fall-through, break, and default',
    estimatedMinutes: 15,
    codingChallengeId: 'c_challenge_09',
    objectives: [
      'Dispatch discrete integer and `char` values cleanly with `switch (expr)`.',
      'Control execution flow using `break` and deliberate multi-case grouping.',
      'Know C\'s compile-time restrictions on `switch` expressions and `case` labels.',
    ],
    concepts: [
      {
        heading: 'How switch Works (and Fall-Through!)',
        body: '`switch (expr)` evaluates an integer (or `char` / `enum`) expression and jumps to the matching constant `case` label. CRITICAL: Without `break;`, execution FALLS THROUGH directly into subsequent `case` blocks! `default:` handles any unmatched value.',
        code: `char cmd = 's';
switch (cmd) {
    case 'w':
        printf("Move Up\\n");
        break;
    case 's':
        printf("Move Down\\n");
        break;
    default:
        printf("Idle\\n");
        break;
}`,
      },
      {
        heading: 'Switch Rules in C',
        body: '1. The `switch (...)` controlling expression MUST have an integer type (`int`, `char`, `long`, `enum`) — NEVER `float`, `double`, or strings (`char *`). 2. Every `case` label must be an integer constant expression known at compile time (no runtime variables) and cannot duplicate another `case` value.',
        code: `// Intentional grouped cases:
case 'y':
case 'Y':
    printf("Confirmed!\\n");
    break;`,
      },
    ],
    realWorldApplication:
      'Bytecode virtual machines, protocol packet parsers, and game state machines use `switch` over opcodes/enums because compilers optimize dense cases into O(1) jump tables.',
    questions: [
      {
        id: 'c_l09_q01',
        type: 'mcq',
        difficulty: 'easy',
        prompt: 'Which data types are allowed inside a C `switch (expression)`?',
        options: [
          'Only strings (char *)',
          'Integer types (including int, char, short, long, enum)',
          'float and double',
          'Any data type including arrays and structs',
        ],
        correctIndex: 1,
        hint: 'Remember `char` is an integer type in C, while `float`, `double`, and strings are forbidden!',
        explanation:
          'C requires the `switch` controlling expression to have an integer type (`int`, `char`, `enum`, etc.). `float`, `double`, and strings (`"abc"`) cause compile errors.',
      },
      {
        id: 'c_l09_q02',
        type: 'predict_output',
        difficulty: 'medium',
        prompt: 'Watch closely for missing `break;` statements! What is printed when `day = 2`?',
        codeSnippet: `int day = 2;\nswitch (day) {\n    case 1: printf("Mon"); break;\n    case 2: printf("Tue");\n    case 3: printf("Wed"); break;\n    default: printf("Other");\n}`,
        options: ['Tue', 'TueWed', 'TueWedOther', 'MonTueWed'],
        correctIndex: 1,
        hint: '`case 2` has NO `break;`, while `case 3` DOES have `break;`!',
        explanation:
          '`day = 2` jumps to `case 2`, prints `"Tue"`, falls through into `case 3` because `case 2` lacks `break;`, prints `"Wed"`, and exits at `case 3`\'s `break;`, yielding `TueWed`.',
      },
      {
        id: 'c_l09_q03',
        type: 'fill_blank',
        difficulty: 'easy',
        prompt: 'Which keyword inside a `switch` block handles all values that do not match any `case` label? `____:`',
        acceptedAnswers: ['default'],
        caseInsensitive: false,
        hint: 'A 7-letter lowercase C keyword.',
        explanation:
          'The `default:` label catches any value of the switch expression not matched by an explicit `case`.',
      },
      {
        id: 'c_l09_q04',
        type: 'find_error',
        difficulty: 'medium',
        prompt: 'Why does this `switch` statement fail to compile?',
        codeSnippet: `1: int target = 5, x = 5;\n2: switch (x) {\n3:     case target:\n4:         printf("Hit!");\n5:         break;\n6: }`,
        options: [
          'Line 3 — `target` is a runtime `int` variable, not a compile-time integer constant expression',
          'Line 2 — `x` cannot be named a single letter',
          'Line 5 — `break` is only allowed inside loops',
          'Line 6 — missing `default:` (which C makes mandatory)',
        ],
        correctIndex: 0,
        hint: 'Case labels must be compile-time integer constants (literals, `enum` values, or `#define` macros).',
        explanation:
          'In C, `case` labels require an integer constant expression evaluated at compile time. Regular variables like `int target = 5;` cannot be used as `case` labels (and `default:` is optional).',
      },
      {
        id: 'c_l09_q05',
        type: 'true_false',
        difficulty: 'easy',
        prompt: 'Two different `case` labels inside the same `switch` block are allowed to have the exact same constant value (e.g., `case 1:` and `case 6 - 5:`).',
        correctBoolean: false,
        hint: 'Notice `6 - 5` evaluates to `1` at compile time!',
        explanation:
          'False! Duplicate `case` values inside the same `switch` (even when written as `1` and `6 - 5`) cause a compile-time "duplicate case value" error.',
      },
      {
        id: 'c_l09_q06',
        type: 'predict_output',
        difficulty: 'medium',
        prompt: 'Intentional grouped cases: what prints when `ch = \'e\'`?',
        codeSnippet: `char ch = 'e';\nswitch (ch) {\n    case 'a':\n    case 'e':\n    case 'i':\n    case 'o':\n    case 'u':\n        printf("Vowel");\n        break;\n    default:\n        printf("Consonant");\n}`,
        options: ['Nothing', 'Vowel', 'VowelConsonant', 'Consonant'],
        correctIndex: 1,
        hint: 'Stacked empty cases intentionally share the `"Vowel"` handler ending in `break;`.',
        explanation:
          '`ch = \'e\'` matches `case \'e\':`, falls through empty labels `i`, `o`, `u` into `printf("Vowel");`, and hits `break;`, outputting `Vowel`.',
      },
      {
        id: 'c_l09_q07',
        type: 'mcq',
        difficulty: 'medium',
        prompt: 'What happens if no `case` matches the `switch` expression AND there is no `default:` label?',
        options: [
          'The program crashes with a runtime exception',
          'The first case executes automatically',
          'Execution simply skips the entire switch block without doing anything',
          'It fails to compile because default is mandatory',
        ],
        correctIndex: 2,
        hint: '`default:` is optional in C.',
        explanation:
          'If no `case` matches and `default:` is omitted, none of the statements in the `switch` body execute, and control continues cleanly after the closing `}`.',
      },
      {
        id: 'c_l09_q08',
        type: 'arrange_code',
        difficulty: 'medium',
        prompt: 'Arrange these blocks to build a valid `switch` on `code = 1` that prints `"Start"` and breaks:',
        blocks: [
          { id: 'sw1', code: 'int code = 1;' },
          { id: 'sw2', code: 'switch (code) {' },
          { id: 'sw3', code: '    case 1:\n        printf("Start");\n        break;' },
          { id: 'sw4', code: '    default:\n        printf("Unknown");\n}' },
        ],
        correctOrder: ['sw1', 'sw2', 'sw3', 'sw4'],
        hint: 'Initialize `code`, open `switch (code) {`, handle `case 1:`, and finish with `default:` & closing brace.',
        explanation:
          '`code = 1` enters `switch (code)`, matches `case 1:`, prints `"Start"`, and exits cleanly via `break;`.',
      },
      {
        id: 'c_l09_q09',
        type: 'predict_output',
        difficulty: 'hard',
        prompt: 'Tricky! What if `default:` is placed AT THE TOP without a `break;` and `x = 9`?',
        codeSnippet: `int x = 9;\nswitch (x) {\n    default: printf("D");\n    case 1:  printf("1"); break;\n    case 2:  printf("2"); break;\n}`,
        options: ['D', 'D1', 'D12', 'Nothing'],
        correctIndex: 1,
        hint: '`default:` can appear anywhere, AND fall-through applies to `default:` too if `break;` is missing!',
        explanation:
          'Because `x = 9` matches neither `1` nor `2`, C jumps to `default:`, prints `"D"`, and—because `default:` has NO `break;`—falls straight into `case 1:`, printing `"1"` before hitting `case 1`\'s `break;` (`D1`)!',
      },
      {
        id: 'c_l09_q10',
        type: 'debug_code',
        difficulty: 'hard',
        prompt: 'Fix Line 2 where a semicolon `;` was accidentally used instead of a colon `:` after `case 1`:',
        codeSnippet: `switch (opt) {\n    case 1; printf("One"); break;\n}`,
        acceptedFixes: ['case 1: printf("One"); break;'],
        hint: '`case` labels require a colon `:`, not a semicolon `;`.',
        explanation:
          'Every `case` and `default` label in C terminates its label header with a colon `:`: `case 1: printf("One"); break;`.',
      },
    ],
  },
];
