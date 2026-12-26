/**
 * UNIT 1 — C PROGRAMMING FUNDAMENTALS: Levels 4 to 6
 * Level 4: Data Types | Level 5: Input and Output | Level 6: Operators and Expressions
 */

export const C_LEVELS_04_TO_06 = [
  {
    id: 'c_level_04',
    unitId: 'c_unit_01',
    languageId: 'c',
    order: 4,
    title: 'Data Types',
    subtitle: 'int, float, double, char, ASCII codes, sizeof, and type qualifiers',
    estimatedMinutes: 15,
    codingChallengeId: 'c_challenge_04',
    objectives: [
      'Choose appropriately between int, float, double, and char based on precision and range.',
      'Understand how char stores ASCII integer values under the hood.',
      'Inspect memory footprints portably using the `sizeof` operator.',
    ],
    concepts: [
      {
        heading: 'Core Primitive Types in C',
        body: 'On modern 64-bit platforms (LP64/LLP64): `char` occupies 1 byte (-128 to 127 or 0 to 255), `int` typically occupies 4 bytes (~ -2.14 billion to +2.14 billion), `float` uses 4 bytes (~6-7 decimal digits of precision), and `double` uses 8 bytes (~15-17 decimal digits).',
        code: `int level = 4;
double accuracy = 98.75;
char rankGrade = 'S';   // Single quotes for a single char!`,
      },
      {
        heading: 'Characters Are Small Integers (ASCII) & sizeof',
        body: 'Single quotes (`\'A\'`) create a character constant (ASCII 65), whereas double quotes (`"A"`) create a 2-byte null-terminated string array! Use `sizeof(type)` to query byte width.',
        code: `char letter = 'A';
printf("Char: %c, ASCII: %d\\n", letter, letter); // Char: A, ASCII: 65
printf("Size of char: %zu byte\\n", sizeof(char)); // Always 1 byte in C`,
      },
    ],
    realWorldApplication:
      'Embedded IoT sensors with 32 KB of RAM choose `uint8_t` / `char` or `short` over 8-byte `double` types to store thousands of telemetry readings without exhausting memory.',
    questions: [
      {
        id: 'c_l04_q01',
        type: 'mcq',
        difficulty: 'easy',
        prompt: 'Which C data type offers ~15–17 decimal digits of floating-point precision (typically 8 bytes)?',
        options: ['int', 'float', 'double', 'char'],
        correctIndex: 2,
        hint: 'It provides "double-precision" IEEE-754 floating-point storage.',
        explanation:
          '`double` provides double-precision floating-point numbers (8 bytes, ~15–17 digits), whereas `float` is single-precision (4 bytes, ~6–7 digits).',
      },
      {
        id: 'c_l04_q02',
        type: 'mcq',
        difficulty: 'easy',
        prompt: 'What does `sizeof(char)` ALWAYS evaluate to according to the ISO C standard?',
        options: ['0', '1', '2', '4'],
        correctIndex: 1,
        hint: 'The C standard defines byte size relative to `char`.',
        explanation:
          'By definition in the ISO C standard, `sizeof(char)` is guaranteed to equal `1` byte on every compliant C implementation.',
      },
      {
        id: 'c_l04_q03',
        type: 'true_false',
        difficulty: 'easy',
        prompt: 'In C, single character literals must use single quotes (e.g., `char grade = \'A\';`), not double quotes.',
        correctBoolean: true,
        hint: 'Double quotes `"A"` create a string pointer (`char *`), not a `char`!',
        explanation:
          'True! `\'A\'` is a single character constant, whereas `"A"` is a string literal containing `\'A\'` followed by the null terminator `\'\\0\'`.',
      },
      {
        id: 'c_l04_q04',
        type: 'predict_output',
        difficulty: 'medium',
        prompt: 'Given that ASCII `\'A\'` is `65`, what does this snippet print?',
        codeSnippet: `#include <stdio.h>\nint main(void) {\n    char ch = 'A' + 2;\n    printf("%c %d", ch, ch);\n    return 0;\n}`,
        options: ['A2 67', 'C 67', 'C 65', 'Compilation Error'],
        correctIndex: 1,
        hint: '`65 + 2 = 67`, which corresponds to the third uppercase English letter.',
        explanation:
          '`\'A\'` has ASCII value `65`. Adding `2` gives `67`, which prints as character `C` under `%c` and integer `67` under `%d`.',
      },
      {
        id: 'c_l04_q05',
        type: 'fill_blank',
        difficulty: 'easy',
        prompt: 'Which compile-time C operator returns the size in bytes of a data type or variable? `____(int)`',
        acceptedAnswers: ['sizeof'],
        caseInsensitive: false,
        hint: 'One lowercase keyword combining "size" and "of".',
        explanation:
          '`sizeof` is a built-in compile-time unary operator in C (e.g., `sizeof(int)` or `sizeof x`).',
      },
      {
        id: 'c_l04_q06',
        type: 'predict_output',
        difficulty: 'medium',
        prompt: 'What happens when a floating-point value is assigned to an `int` variable?',
        codeSnippet: `#include <stdio.h>\nint main(void) {\n    int n = 9.99;\n    printf("%d", n);\n    return 0;\n}`,
        options: ['10', '9', '9.99', '0'],
        correctIndex: 1,
        hint: 'Converting floating-point to `int` in C truncates toward zero; it does NOT round!',
        explanation:
          'Assigning `9.99` to an `int` discards the fractional `.99` part (truncation toward zero), storing `9`.',
      },
      {
        id: 'c_l04_q07',
        type: 'find_error',
        difficulty: 'medium',
        prompt: 'Spot the type mismatch error in this snippet:',
        codeSnippet: `1: #include <stdio.h>\n2: int main(void) {\n3:     char badge = "S";\n4:     printf("%c", badge);\n5:     return 0;\n6: }`,
        options: [
          'Line 3 — `"S"` is a string literal (`char *`), not a single character `\'S\'`',
          'Line 4 — `%c` cannot print a `char` variable',
          'Line 2 — `main` cannot hold `char` variables',
          'Line 5 — `return 0;` only works with `double`',
        ],
        correctIndex: 0,
        hint: 'Look at the quotation marks around `S` on Line 3.',
        explanation:
          'Line 3 assigns `"S"` (a `const char[2]` array decaying to a pointer) to a 1-byte `char` variable. It must use single quotes: `char badge = \'S\';`.',
      },
      {
        id: 'c_l04_q08',
        type: 'mcq',
        difficulty: 'medium',
        prompt: 'What is the main effect of adding the `unsigned` qualifier to `int` (`unsigned int`)?',
        options: [
          'It allows storing decimal fractions like 3.14',
          'It represents only non-negative integers (0 and above), roughly doubling the maximum positive range',
          'It shrinks the variable to 1 bit',
          'It makes the variable immutable like const',
        ],
        correctIndex: 1,
        hint: 'Think about what happens when no sign bit is reserved for negative numbers.',
        explanation:
          '`unsigned int` stores values >= 0 (e.g., `0` to `4,294,967,295` for 32-bit ints) instead of splitting the bit range between negative and positive integers.',
      },
      {
        id: 'c_l04_q09',
        type: 'arrange_code',
        difficulty: 'medium',
        prompt: 'Arrange these declarations and `printf` so the program prints `Grade: A`:',
        blocks: [
          { id: 'd1', code: '#include <stdio.h>' },
          { id: 'd2', code: 'int main(void) {' },
          { id: 'd3', code: "    char grade = 'A';" },
          { id: 'd4', code: '    printf("Grade: %c", grade);' },
          { id: 'd5', code: '    return 0;\n}' },
        ],
        correctOrder: ['d1', 'd2', 'd3', 'd4', 'd5'],
        hint: 'Declare `grade` inside `main` before passing it to `printf`.',
        explanation:
          '`char grade = \'A\';` initializes the character variable before `printf("Grade: %c", grade);` formats and prints it.',
      },
      {
        id: 'c_l04_q10',
        type: 'debug_code',
        difficulty: 'hard',
        prompt: 'Fix Line 1 so `pi` uses a floating-point type (`double`) capable of storing `3.14159` without truncation:',
        codeSnippet: `int pi = 3.14159;\nprintf("%.2f", pi);`,
        acceptedFixes: ['double pi = 3.14159;', 'float pi = 3.14159;'],
        hint: 'Change `int` to `double` (and note `%f` in `printf` expects a `double`!).',
        explanation:
          'Declaring `int pi` truncates `3.14159` to `3` AND passes an `int` to `%f` (undefined behavior!). Changing `int` to `double` (`double pi = 3.14159;`) fixes both!',
      },
    ],
  },

  {
    id: 'c_level_05',
    unitId: 'c_unit_01',
    languageId: 'c',
    order: 5,
    title: 'Input and Output',
    subtitle: 'Format specifiers (%d, %f, %lf, %c, %s), precision formatting, and scanf(&var)',
    estimatedMinutes: 16,
    codingChallengeId: 'c_challenge_05',
    objectives: [
      'Match C data types to exact format specifiers in `printf` and `scanf`.',
      'Format floating-point output precision cleanly (e.g., `%.2f`).',
      'Pass memory addresses with `&` to `scanf` safely and check return values.',
    ],
    concepts: [
      {
        heading: 'Format Specifiers Reference',
        body: 'In `printf`: `%d` prints `int`, `%u` prints `unsigned int`, `%f` (or `%.2f` for 2 decimal places) prints `float`/`double`, `%c` prints `char`, and `%s` prints null-terminated strings. Careful in `scanf`: use `%f` to read a `float`, and `%lf` ("long float") to read a `double`!',
        code: `int xp = 120;
double ratio = 87.456;
printf("XP: %d | Accuracy: %.2f%%\\n", xp, ratio);
// Output: XP: 120 | Accuracy: 87.46%`,
      },
      {
        heading: 'Reading Input With scanf and Address-Of (&)',
        body: '`scanf` modifies your variable directly in memory, so primitive variables (`int`, `float`, `double`, `char`) MUST be prefixed with the address-of operator `&`! Hint: adding a leading space in `" %c"` skips leftover newline whitespace.',
        code: `int age = 0;
scanf("%d", &age);   // &age passes the memory address of age`,
      },
    ],
    realWorldApplication:
      'Command-line judges, competitive programming solutions, and system utilities parse structured numeric data streams via formatted I/O specifiers.',
    questions: [
      {
        id: 'c_l05_q01',
        type: 'mcq',
        difficulty: 'easy',
        prompt: 'Which format specifier is required in `scanf` to read an input number into a `double` variable?',
        options: ['%d', '%f', '%lf', '%c'],
        correctIndex: 2,
        hint: 'In `scanf`, `%f` expects `float *`, while `double *` needs an `l` prefix.',
        explanation:
          'In `scanf`, `%lf` reads into a `double *`, whereas `%f` reads into a `float *`. Mixing them corrupts memory!',
      },
      {
        id: 'c_l05_q02',
        type: 'predict_output',
        difficulty: 'easy',
        prompt: 'What does this `printf` statement display?',
        codeSnippet: `double price = 49.5;\nprintf("%.2f", price);`,
        options: ['49.5', '49.50', '49.500', '50'],
        correctIndex: 1,
        hint: '`%.2f` formats floating-point output with exactly 2 digits after the decimal point.',
        explanation:
          '`%.2f` pads or rounds to 2 digits after the decimal point, outputting `49.50`.',
      },
      {
        id: 'c_l05_q03',
        type: 'find_error',
        difficulty: 'medium',
        prompt: 'Why will this program likely crash with a Segmentation Fault at runtime?',
        codeSnippet: `1: #include <stdio.h>\n2: int main(void) {\n3:     int level = 0;\n4:     scanf("%d", level);\n5:     printf("%d", level);\n6:     return 0;\n7: }`,
        options: [
          'Line 3 — `level` should not be initialized to 0',
          'Line 4 — missing `&` address-of operator before `level` in `scanf`',
          'Line 5 — `printf` requires `&level` instead of `level`',
          'Line 1 — `scanf` requires `<math.h>`',
        ],
        correctIndex: 1,
        hint: '`scanf` needs the memory address where the integer should be written.',
        explanation:
          'Line 4 passes the value `0` instead of `&level`! `scanf` treats `0` (NULL address) as a memory pointer and crashes. Correct: `scanf("%d", &level);`.',
      },
      {
        id: 'c_l05_q04',
        type: 'fill_blank',
        difficulty: 'easy',
        prompt: 'Complete the specifier to print a literal percent sign after an integer: `printf("%d____", 85);` -> `85%`',
        acceptedAnswers: ['%%'],
        caseInsensitive: false,
        hint: 'Since `%` starts a format specifier in `printf`, write it twice to escape it!',
        explanation:
          'Inside a `printf` format string, `%%` outputs a single literal `%` character (`85%`).',
      },
      {
        id: 'c_l05_q05',
        type: 'true_false',
        difficulty: 'medium',
        prompt: 'In `scanf(" %c", &choice);`, the leading space before `%c` tells `scanf` to skip leading whitespace (such as leftover `\\n` newlines).',
        correctBoolean: true,
        hint: '`%c` normally reads the very next byte—even a newline—unless preceded by whitespace!',
        explanation:
          'True! Unlike `%d` (which skips whitespace automatically), bare `%c` reads the next character immediately, including a leftover Enter (`\\n`). `" %c"` skips any leading whitespace first.',
      },
      {
        id: 'c_l05_q06',
        type: 'mcq',
        difficulty: 'medium',
        prompt: 'What value does `scanf("%d %d", &a, &b)` return when the user enters `"15 30"`?',
        options: ['45 (the sum of inputs)', '2 (the count of successfully matched & assigned items)', '0', '15'],
        correctIndex: 1,
        hint: '`scanf` returns an `int` telling you how many placeholders succeeded.',
        explanation:
          '`scanf` returns the number of input items successfully matched and assigned (`2` when both `%d` inputs succeed), or `EOF` on input failure.',
      },
      {
        id: 'c_l05_q07',
        type: 'predict_output',
        difficulty: 'medium',
        prompt: 'What is printed by `%04d` here?',
        codeSnippet: `int id = 7;\nprintf("%04d", id);`,
        options: ['7000', '0007', '   7', '047'],
        correctIndex: 1,
        hint: '`0` means pad with leading zeros, and `4` sets the minimum field width to 4 characters.',
        explanation:
          '`%04d` formats integer `7` to a minimum width of 4 digits left-padded with zeros: `0007`.',
      },
      {
        id: 'c_l05_q08',
        type: 'arrange_code',
        difficulty: 'medium',
        prompt: 'Arrange these lines inside `main()` to read an integer `n` and print twice its value:',
        blocks: [
          { id: 'io1', code: 'int n = 0;' },
          { id: 'io2', code: 'scanf("%d", &n);' },
          { id: 'io3', code: 'int doubled = n * 2;' },
          { id: 'io4', code: 'printf("%d\\n", doubled);' },
        ],
        correctOrder: ['io1', 'io2', 'io3', 'io4'],
        hint: 'Read `n` with `scanf` BEFORE multiplying `n * 2`!',
        explanation:
          'First declare `n`, read the user\'s input into `&n`, compute `doubled = n * 2` using the newly read value, and print `doubled`.',
      },
      {
        id: 'c_l05_q09',
        type: 'true_false',
        difficulty: 'easy',
        prompt: 'When printing an `int` variable `score` with `printf`, you must write `printf("%d", &score);` with `&`.',
        correctBoolean: false,
        hint: '`printf` needs the VALUE of `score`, not its memory address!',
        explanation:
          'False! Passing `&score` to `%d` in `printf` tries to print parts of a memory pointer as an int (undefined behavior). Pass `score` by value: `printf("%d", score);`.',
      },
      {
        id: 'c_l05_q10',
        type: 'debug_code',
        difficulty: 'hard',
        prompt: 'Fix the `scanf` call on Line 2 so it safely reads an integer into `coins`:',
        codeSnippet: `int coins = 0;\nscanf("%d", coins);`,
        acceptedFixes: ['scanf("%d", &coins);'],
        hint: 'Add the address-of operator `&` before `coins`.',
        explanation:
          '`scanf("%d", &coins);` passes the pointer `&coins` so `scanf` can store the parsed integer in `coins`.',
      },
    ],
  },

  {
    id: 'c_level_06',
    unitId: 'c_unit_01',
    languageId: 'c',
    order: 6,
    title: 'Operators and Expressions',
    subtitle: 'Integer division, modulo (%), precedence, pre/post-increment, and logical short-circuiting',
    estimatedMinutes: 16,
    codingChallengeId: 'c_challenge_06',
    objectives: [
      'Avoid integer-division bugs by understanding operand types and explicit casting.',
      'Master modulo (`%`), compound assignment (`+=`), and `++i` vs `i++`.',
      'Evaluate operator precedence and short-circuit logical expressions (`&&`, `||`, `!`).',
    ],
    concepts: [
      {
        heading: 'Integer Division & Modulo (%)',
        body: 'In C, dividing two integers ALWAYS performs integer division, discarding any remainder (`7 / 2` evaluates to `3`, NOT `3.5`!). Cast at least one operand to `double` (`(double)7 / 2` -> `3.5`) for exact division. The modulo operator `%` computes the remainder of integer division (`7 % 2` -> `1`).',
        code: `int a = 17, b = 5;
printf("Quotient: %d, Remainder: %d\\n", a / b, a % b); // 3, 2
printf("Exact: %.1f\\n", (double)a / b);               // 3.4`,
      },
      {
        heading: 'Pre/Post Increment & Short-Circuit Logic',
        body: '`++x` increments `x` first and yields the new value; `x++` yields the old value and increments `x` afterward. Logical AND (`&&`) skips its right-hand side if the left is false (0); Logical OR (`||`) skips its right-hand side if the left is true (non-zero).',
        code: `int x = 5;
int y = x++; // y is 5, x becomes 6
int z = ++x; // x becomes 7, z is 7`,
      },
    ],
    realWorldApplication:
      'Hash tables, circular ring buffers (`(index + 1) % capacity`), clock arithmetic, and guard checks (`ptr != NULL && ptr->active`) all depend on modulo and short-circuit operators.',
    questions: [
      {
        id: 'c_l06_q01',
        type: 'predict_output',
        difficulty: 'easy',
        prompt: 'What does this expression print?',
        codeSnippet: `int result = 9 / 2;\nprintf("%d", result);`,
        options: ['4.5', '5', '4', '1'],
        correctIndex: 2,
        hint: 'Both `9` and `2` are `int` literals!',
        explanation:
          'Integer division `9 / 2` truncates the `.5` fraction toward zero, yielding `4`.',
      },
      {
        id: 'c_l06_q02',
        type: 'predict_output',
        difficulty: 'easy',
        prompt: 'What is the output of `17 % 5`?',
        codeSnippet: `printf("%d", 17 % 5);`,
        options: ['3', '2', '3.4', '5'],
        correctIndex: 1,
        hint: '`5 * 3 = 15`. How much is left over to reach `17`?',
        explanation:
          '`17` divided by `5` is `3` with a remainder of `2`, so `17 % 5` evaluates to `2`.',
      },
      {
        id: 'c_l06_q03',
        type: 'predict_output',
        difficulty: 'medium',
        prompt: 'Respecting C operator precedence, what does this code print?',
        codeSnippet: `int ans = 2 + 3 * 4;\nprintf("%d", ans);`,
        options: ['20', '14', '24', '9'],
        correctIndex: 1,
        hint: 'Multiplication (`*`) has higher precedence than addition (`+`).',
        explanation:
          '`3 * 4` is evaluated first (`12`), then `2 + 12` produces `14`.',
      },
      {
        id: 'c_l06_q04',
        type: 'predict_output',
        difficulty: 'medium',
        prompt: 'Trace `x++` carefully: what are `a` and `x` when printed?',
        codeSnippet: `int x = 10;\nint a = x++;\nprintf("%d %d", a, x);`,
        options: ['11 11', '10 11', '11 10', '10 10'],
        correctIndex: 1,
        hint: 'Postfix `x++` returns the original value (`10`) to `a` and increments `x` to `11`.',
        explanation:
          '`a` receives `x`\'s prior value `10`, while `x` increments to `11`, printing `10 11`.',
      },
      {
        id: 'c_l06_q05',
        type: 'mcq',
        difficulty: 'medium',
        prompt: 'Given `int num = 5, den = 2;`, which expression evaluates to `2.5` as a `double`?',
        options: [
          '(double)(num / den)',
          '(double)num / den',
          'num / den * 1.0',
          '(int)num / (int)den',
        ],
        correctIndex: 1,
        hint: 'Look closely at when the cast happens: BEFORE `/` or AFTER `/`!',
        explanation:
          '`(double)num / den` casts `num` to `5.0` BEFORE dividing by `2`, yielding `2.5`. In `(double)(num / den)` and `num / den * 1.0`, `num / den` already truncated to `2` first (`2.0`)!',
      },
      {
        id: 'c_l06_q06',
        type: 'true_false',
        difficulty: 'medium',
        prompt: 'In `0 && (10 / x > 1)`, if `x` is `0`, C still evaluates `10 / x` and crashes with division by zero.',
        correctBoolean: false,
        hint: 'Remember short-circuit evaluation for `&&` when the left operand is false (`0`)!',
        explanation:
          'False! Logical `&&` guarantees left-to-right short-circuit evaluation: because the left operand is `0` (false), the right operand `(10 / x > 1)` is NEVER evaluated.',
      },
      {
        id: 'c_l06_q07',
        type: 'fill_blank',
        difficulty: 'easy',
        prompt: 'Write the two-character C relational operator used to test if two values are equal: `a ____ b`',
        acceptedAnswers: ['=='],
        caseInsensitive: false,
        hint: 'A single `=` assigns; two of them test equality!',
        explanation:
          '`==` is the equality comparison operator in C, whereas single `=` is the assignment operator.',
      },
      {
        id: 'c_l06_q08',
        type: 'find_error',
        difficulty: 'medium',
        prompt: 'Why does the modulo operation on Line 3 fail to compile?',
        codeSnippet: `1: #include <stdio.h>\n2: int main(void) {\n3:     double rem = 7.5 % 2.0;\n4:     printf("%.1f", rem);\n5:     return 0;\n6: }`,
        options: [
          'Line 3 — the `%` operator in C only accepts integer operands, not `double` or `float`',
          'Line 4 — `%.1f` is invalid syntax',
          'Line 2 — `main` must return `double`',
          'Line 3 — `7.5` is too large for `double`',
        ],
        correctIndex: 0,
        hint: 'Can C\'s built-in `%` operator be applied to floating-point operands?',
        explanation:
          'In C, built-in `%` works exclusively on integer types (`int`, `long`, etc.). For floating-point remainders, C uses `fmod()` from `<math.h>`.',
      },
      {
        id: 'c_l06_q09',
        type: 'arrange_code',
        difficulty: 'medium',
        prompt: 'Arrange these lines to extract and print the last digit (`7`) of `number = 247`:',
        blocks: [
          { id: 'op1', code: 'int number = 247;' },
          { id: 'op2', code: 'int lastDigit = number % 10;' },
          { id: 'op3', code: 'printf("%d", lastDigit);' },
        ],
        correctOrder: ['op1', 'op2', 'op3'],
        hint: 'Modulo 10 (`% 10`) isolates the ones digit of a non-negative integer.',
        explanation:
          '`247 % 10` leaves remainder `7`, which is stored in `lastDigit` and printed.',
      },
      {
        id: 'c_l06_q10',
        type: 'debug_code',
        difficulty: 'hard',
        prompt: 'Fix Line 2 so `avg` computes exact floating-point division `2.5` instead of `2.0`:',
        codeSnippet: `int sum = 5, count = 2;\ndouble avg = sum / count;`,
        acceptedFixes: [
          'double avg = (double)sum / count;',
          'double avg = sum / (double)count;',
          'double avg = (double)sum / (double)count;',
        ],
        hint: 'Cast `sum` to `(double)` before dividing by `count`.',
        explanation:
          'Casting `sum` with `(double)sum / count` promotes the division to double-precision floating point (`2.5`).',
      },
    ],
  },
];
