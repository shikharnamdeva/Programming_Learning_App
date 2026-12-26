/**
 * UNIT 1 — C PROGRAMMING FUNDAMENTALS: Levels 1 to 3
 * 10 verified interactive exercises per level across MCQ, True/False, Fill-in-Blank,
 * Predict Output, Find Error, Arrange Code Blocks, and Debugging Challenges.
 */

export const C_LEVELS_01_TO_03 = [
  {
    id: 'c_level_01',
    unitId: 'c_unit_01',
    languageId: 'c',
    order: 1,
    title: 'Introduction to Programming and C',
    subtitle: 'Compilers, machine code, history of C, and your very first program',
    estimatedMinutes: 12,
    codingChallengeId: 'c_challenge_01',
    objectives: [
      'Understand how a C compiler translates human-readable source code into machine code.',
      'Identify why Dennis Ritchie created C at Bell Labs for the UNIX operating system.',
      'Recognize the role of main(), statements, semicolons, and comments in C.',
    ],
    concepts: [
      {
        heading: 'Why Learn C?',
        body: 'Created by Dennis Ritchie at Bell Labs in 1972 to build UNIX, C bridges high-level human readability and low-level hardware efficiency. Operating system kernels (Linux, Windows, macOS), embedded microcontrollers, databases (PostgreSQL, Redis, SQLite), and language runtimes (CPython) are written in C.',
        code: `// Your first complete C program
#include <stdio.h>

int main(void) {
    printf("Welcome to C Programming!\\n");
    return 0;
}`,
      },
      {
        heading: 'Compiled vs. Interpreted Execution',
        body: 'Computers only execute binary machine instructions. Unlike interpreted scripts that run line-by-line at runtime, C source files (.c) pass through a Preprocessing -> Compilation -> Assembly -> Linking pipeline (via GCC or Clang) to produce a fast native executable.',
        code: `/* Multi-line comment:
   Step 1: gcc hello.c -o hello
   Step 2: ./hello
*/`,
      },
    ],
    realWorldApplication:
      'Every time an anti-lock braking controller in a car or a Linux server processes packets in microseconds, compiled C code executes directly on the processor without virtual-machine overhead.',
    questions: [
      {
        id: 'c_l01_q01',
        type: 'mcq',
        difficulty: 'easy',
        prompt: 'Who developed the C programming language at Bell Labs in 1972?',
        options: ['Bjarne Stroustrup', 'Dennis Ritchie', 'Guido van Rossum', 'James Gosling'],
        correctIndex: 1,
        hint: 'He co-developed UNIX alongside Ken Thompson.',
        explanation:
          'Dennis Ritchie created C at Bell Labs in 1972. Bjarne Stroustrup created C++, Guido van Rossum created Python, and James Gosling created Java.',
      },
      {
        id: 'c_l01_q02',
        type: 'true_false',
        difficulty: 'easy',
        prompt: 'C is a compiled language whose source code (.c) is translated into native machine instructions before execution.',
        correctBoolean: true,
        hint: 'Think about what GCC or Clang produces from a .c file.',
        explanation:
          'True! A C compiler translates .c source files into native object/machine code linked into an executable binary, unlike pure line-by-line interpreters.',
      },
      {
        id: 'c_l01_q03',
        type: 'fill_blank',
        difficulty: 'easy',
        prompt: 'Every standalone C program begins execution inside a required function named ____.',
        acceptedAnswers: ['main', 'main()'],
        caseInsensitive: false,
        hint: 'C is case-sensitive; write the lowercase entry-point function name.',
        explanation:
          'In hosted C environments, program execution always starts at the lowercase `main` function (`MAIN` or `start` will fail to link).',
      },
      {
        id: 'c_l01_q04',
        type: 'mcq',
        difficulty: 'easy',
        prompt: 'Which character terminates almost every executable statement in C?',
        options: ['Colon (:)', 'Period (.)', 'Semicolon (;)', 'Comma (,)'],
        correctIndex: 2,
        hint: 'Look at the end of `printf("Hi");` and `return 0;`.',
        explanation:
          'A semicolon (`;`) marks the end of a C statement. Omitting it causes a compile-time syntax error.',
      },
      {
        id: 'c_l01_q05',
        type: 'predict_output',
        difficulty: 'easy',
        prompt: 'What is the exact output printed by this C snippet?',
        codeSnippet: `#include <stdio.h>\nint main(void) {\n    printf("Code");\n    printf("Quest");\n    return 0;\n}`,
        options: ['Code Quest', 'CodeQuest', 'Code\\nQuest', 'Compilation Error'],
        correctIndex: 1,
        hint: '`printf` does NOT automatically add a space or newline unless you include one!',
        explanation:
          'Unlike Python\'s `print()`, C\'s `printf()` outputs only the exact characters specified. With no space or `\\n`, `"Code"` and `"Quest"` appear side-by-side as `CodeQuest`.',
      },
      {
        id: 'c_l01_q06',
        type: 'find_error',
        difficulty: 'medium',
        prompt: 'Which line contains a syntax error that prevents compilation?',
        codeSnippet: `1: #include <stdio.h>\n2: int main(void) {\n3:     printf("Level 1 Ready!")\n4:     return 0;\n5: }`,
        options: [
          'Line 1 — missing semicolon after #include',
          'Line 2 — void is not allowed in main',
          'Line 3 — missing semicolon at end of printf statement',
          'Line 4 — return 0 must be return 1',
        ],
        correctIndex: 2,
        hint: 'Preprocessor directives (#include) do not use semicolons, whereas function calls inside main() do.',
        explanation:
          'Line 3 calls `printf(...)` without a trailing semicolon (`;`). Line 1 is valid because `#include` is a preprocessor directive, and `int main(void)` on Line 2 is standard ANSI/ISO C.',
      },
      {
        id: 'c_l01_q07',
        type: 'true_false',
        difficulty: 'medium',
        prompt: 'C is case-insensitive, so writing `Printf("Hi");` works identically to `printf("Hi");`.',
        correctBoolean: false,
        hint: 'Does C distinguish uppercase letters from lowercase letters in identifiers?',
        explanation:
          'False! C is strictly case-sensitive. Standard library function `printf` must be lowercase; `Printf` causes an undefined reference error unless you defined your own function with that name.',
      },
      {
        id: 'c_l01_q08',
        type: 'arrange_code',
        difficulty: 'medium',
        prompt: 'Arrange these lines to build a valid C program that prints "Ready" and exits cleanly.',
        blocks: [
          { id: 'b1', code: '#include <stdio.h>' },
          { id: 'b2', code: 'int main(void) {' },
          { id: 'b3', code: '    printf("Ready");' },
          { id: 'b4', code: '    return 0;' },
          { id: 'b5', code: '}' },
        ],
        correctOrder: ['b1', 'b2', 'b3', 'b4', 'b5'],
        hint: 'Start with the header include, open `main`, print, return 0, and close the brace.',
        explanation:
          '`#include <stdio.h>` declares `printf` at the top, followed by `int main(void) {`, the `printf` call, `return 0;` to signal success to the OS, and closing `}`.',
      },
      {
        id: 'c_l01_q09',
        type: 'mcq',
        difficulty: 'medium',
        prompt: 'What does `return 0;` at the end of `main()` communicate to the operating system?',
        options: [
          'The program crashed with zero memory left',
          'The program finished successfully without errors',
          'The program will restart from line 1',
          'Nothing; 0 prints to the screen',
        ],
        correctIndex: 1,
        hint: 'Think of exit status codes in UNIX/Windows shells.',
        explanation:
          'By convention across UNIX, Linux, macOS, and Windows, an exit code of `0` from `main()` indicates successful execution, whereas non-zero values signal an error condition.',
      },
      {
        id: 'c_l01_q10',
        type: 'debug_code',
        difficulty: 'hard',
        prompt: 'Fix the broken comment on line 1 so it becomes a valid single-line C99 comment: replace the buggy line completely.',
        codeSnippet: `# My first C program\n#include <stdio.h>\nint main(void) { return 0; }`,
        acceptedFixes: ['// My first C program', '/* My first C program */'],
        hint: '`#` starts comments in Python, not C! Use `//` or `/* ... */`.',
        explanation:
          'In C, `#` introduces preprocessor directives (`#include`, `#define`), so `# My first C program` triggers an invalid preprocessing directive error. Comments in C use `// ...` or `/* ... */`.',
      },
    ],
  },

  {
    id: 'c_level_02',
    unitId: 'c_unit_01',
    languageId: 'c',
    order: 2,
    title: 'Structure of a C Program',
    subtitle: 'Preprocessor directives, headers, blocks, escape sequences, and compilation stages',
    estimatedMinutes: 14,
    codingChallengeId: 'c_challenge_02',
    objectives: [
      'Break down the 4 compilation phases: Preprocessor, Compiler, Assembler, and Linker.',
      'Use standard header files like <stdio.h> and understand curly-brace block scoping.',
      'Format console text cleanly using escape sequences (\\n, \\t, \\", \\\\).',
    ],
    concepts: [
      {
        heading: 'Anatomy of a Standard C File',
        body: 'A structured C file typically follows a clean top-to-bottom layout: (1) Documentation comments, (2) Preprocessor directives (#include, #define), (3) Function prototypes / global declarations, and (4) int main(void) { ... }.',
        code: `#include <stdio.h>   // Preprocessor pulls in Standard I/O declarations

int main(void) {     // Entry point function header & opening block brace
    printf("Line 1\\nLine 2\\n");
    return 0;        // Exit status
}                    // Closing block brace`,
      },
      {
        heading: 'Escape Sequences in String Literals',
        body: 'Inside double-quoted strings, a backslash (\\) combines with the next character to represent special control characters: \\n (newline), \\t (horizontal tab), \\\\ (literal backslash), and \\" (literal double quote).',
        code: `printf("Column1\\tColumn2\\n");
printf("Path: C:\\\\dev\\\\main.c\\n");`,
      },
    ],
    realWorldApplication:
      'CLI tools like git and curl rely on escape sequences, exit status codes, and modular header files (<stdio.h>, <stdlib.h>) to format terminal output and compose cleanly in shell pipelines.',
    questions: [
      {
        id: 'c_l02_q01',
        type: 'mcq',
        difficulty: 'easy',
        prompt: 'What does `#include <stdio.h>` instruct the C build toolchain to do?',
        options: [
          'Connect to the internet to download C libraries at runtime',
          'Insert the declarations of the Standard Input/Output header before compilation',
          'Allocate 1 MB of RAM for the console screen',
          'Execute the program immediately without compiling',
        ],
        correctIndex: 1,
        hint: 'Lines starting with `#` are handled by the C Preprocessor before compilation.',
        explanation:
          'The C Preprocessor runs first and replaces `#include <stdio.h>` with the contents of the Standard Input/Output header so the compiler knows the type signatures of `printf`, `scanf`, etc.',
      },
      {
        id: 'c_l02_q02',
        type: 'fill_blank',
        difficulty: 'easy',
        prompt: 'Write the two-character escape sequence used inside a C string to move output to a new line: ____',
        acceptedAnswers: ['\\n'],
        caseInsensitive: false,
        hint: 'It starts with a backslash (`\\`) followed by `n`.',
        explanation:
          '`\\n` represents the newline character (ASCII 10). Note that `/n` (forward slash) prints literally as `/n` instead of breaking the line!',
      },
      {
        id: 'c_l02_q03',
        type: 'predict_output',
        difficulty: 'easy',
        prompt: 'What does this code print to stdout?',
        codeSnippet: `#include <stdio.h>\nint main(void) {\n    printf("A\\nB");\n    return 0;\n}`,
        options: ['A\\nB', 'AB', 'A on line 1, B on line 2', 'A B'],
        correctIndex: 2,
        hint: '`\\n` inserts a line break right between `A` and `B`.',
        explanation:
          '`printf("A\\nB")` prints `A`, emits a newline character moving the cursor to the next line, and prints `B`.',
      },
      {
        id: 'c_l02_q04',
        type: 'mcq',
        difficulty: 'medium',
        prompt: 'Which sequence shows the 4 stages of the C build pipeline in exact chronological order?',
        options: [
          'Linker -> Compiler -> Preprocessor -> Assembler',
          'Preprocessor -> Compiler -> Assembler -> Linker',
          'Compiler -> Preprocessor -> Linker -> Assembler',
          'Assembler -> Preprocessor -> Compiler -> Linker',
        ],
        correctIndex: 1,
        hint: '`#include` directives expand first, and external libraries are linked last.',
        explanation:
          '1. Preprocessor expands `#include`/`#define` -> 2. Compiler generates assembly -> 3. Assembler outputs object code (`.o`) -> 4. Linker combines object files and standard libraries into the executable.',
      },
      {
        id: 'c_l02_q05',
        type: 'true_false',
        difficulty: 'easy',
        prompt: 'Preprocessor directives such as `#include <stdio.h>` MUST end with a semicolon (`;`).',
        correctBoolean: false,
        hint: 'Preprocessor lines are terminated by the end of the line, not `;`.',
        explanation:
          'False! Preprocessor directives are newline-delimited, not C statements. Adding `;` after `#include <stdio.h>;` causes extra stray tokens or compiler warnings/errors.',
      },
      {
        id: 'c_l02_q06',
        type: 'predict_output',
        difficulty: 'medium',
        prompt: 'What exact text does this `printf` display?',
        codeSnippet: `printf("Say \\"Hi\\"");`,
        options: ['Say \\"Hi\\"', 'Say "Hi"', '"Say Hi"', 'Compilation Error'],
        correctIndex: 1,
        hint: '`\\"` escapes a double quote so it prints literally instead of closing the string.',
        explanation:
          'Each `\\"` inside a double-quoted C string outputs a single literal `"` character, producing `Say "Hi"`.',
      },
      {
        id: 'c_l02_q07',
        type: 'find_error',
        difficulty: 'medium',
        prompt: 'Identify the bug in this C program:',
        codeSnippet: `1: #include <stdio.h>\n2: int main(void) (\n3:     printf("Blocks matter!\\n");\n4:     return 0;\n5: )`,
        options: [
          'Line 1 — <stdio.h> should use square brackets [stdio.h]',
          'Lines 2 & 5 — function bodies must be enclosed in curly braces { }, not parentheses ( )',
          'Line 3 — exclamation marks are forbidden inside strings',
          'Line 4 — return requires parentheses around 0',
        ],
        correctIndex: 1,
        hint: 'Look closely at the symbols opening and closing the body of `main`.',
        explanation:
          'In C, compound statements and function bodies are delimited by curly braces `{` and `}`, never parentheses `(` and `)`.',
      },
      {
        id: 'c_l02_q08',
        type: 'arrange_code',
        difficulty: 'medium',
        prompt: 'Arrange the blocks to print two separate lines ("C" then "Rocks") using two `printf` statements:',
        blocks: [
          { id: 's1', code: '#include <stdio.h>' },
          { id: 's2', code: 'int main(void) {' },
          { id: 's3', code: '    printf("C\\n");' },
          { id: 's4', code: '    printf("Rocks\\n");' },
          { id: 's5', code: '    return 0;\n}' },
        ],
        correctOrder: ['s1', 's2', 's3', 's4', 's5'],
        hint: '"C\\n" must execute before "Rocks\\n" inside `main`.',
        explanation:
          'Statements inside `main` execute sequentially from top to bottom: `"C\\n"` prints first with a newline, then `"Rocks\\n"`, followed by `return 0;`.',
      },
      {
        id: 'c_l02_q09',
        type: 'mcq',
        difficulty: 'medium',
        prompt: 'If you want to print a single literal backslash `\\` in `printf`, what must you write inside the string?',
        options: ['\\', '\\\\', '/\\', '\\b'],
        correctIndex: 1,
        hint: 'Since `\\` starts an escape sequence, you escape the backslash itself!',
        explanation:
          '`\\\\` represents one literal backslash character. A lone `\\` tries to escape whatever character follows it, while `\\b` is the backspace control character.',
      },
      {
        id: 'c_l02_q10',
        type: 'debug_code',
        difficulty: 'hard',
        prompt: 'Line 1 has a misspelled standard header name. Write the corrected Line 1:',
        codeSnippet: `#include <studio.h>\nint main(void) {\n    printf("Hello\\n");\n    return 0;\n}`,
        acceptedFixes: ['#include <stdio.h>'],
        hint: 'It stands for STanDard Input Output (`stdio`), not a recording `studio`!',
        explanation:
          'Beginners frequently type `<studio.h>` by mistake. The header is `<stdio.h>` (Standard Input/Output).',
      },
    ],
  },

  {
    id: 'c_level_03',
    unitId: 'c_unit_01',
    languageId: 'c',
    order: 3,
    title: 'Variables and Constants',
    subtitle: 'Declarations, initialization, identifier rules, const, and #define',
    estimatedMinutes: 15,
    codingChallengeId: 'c_challenge_03',
    objectives: [
      'Declare, initialize, and update typed variables in memory.',
      'Apply C identifier naming rules and distinguish valid names from reserved keywords.',
      'Enforce immutability with `const` variables and `#define` symbolic constants.',
    ],
    concepts: [
      {
        heading: 'Variables & Initialization',
        body: 'A variable is a named storage location in memory with a fixed data type. Always initialize local variables in C! Reading an uninitialized local variable yields indeterminate ("garbage") memory values and undefined behavior.',
        code: `int playerXP = 0;       // Declared and initialized
playerXP = 25;          // Reassigned to a new value`,
      },
      {
        heading: 'Identifier Rules & Constants',
        body: 'Valid C identifiers start with a letter (A-Z, a-z) or underscore (_), followed by letters, digits (0-9), or underscores — no spaces, hyphens, or C keywords (like int, return, switch). Use `const` for typed read-only variables.',
        code: `#define MAX_LEVELS 10
const int PASS_SCORE = 80;
// PASS_SCORE = 50; // Compile-time error: assignment of read-only variable`,
      },
    ],
    realWorldApplication:
      'Flight-control and physics engines store physical constants like GRAVITY or MAX_RPM using `const` or `#define` so accidental reassignment is caught at compile time before software ever runs.',
    questions: [
      {
        id: 'c_l03_q01',
        type: 'mcq',
        difficulty: 'easy',
        prompt: 'Which of the following is a VALID variable identifier in C?',
        options: ['2ndPlayer', 'total-xp', 'max_streak_1', 'return'],
        correctIndex: 2,
        hint: 'Identifiers cannot start with a digit, contain hyphens `-`, or match reserved keywords.',
        explanation:
          '`max_streak_1` uses letters, underscores, and a trailing digit. `2ndPlayer` starts with a digit, `total-xp` uses the subtraction operator `-`, and `return` is a reserved C keyword.',
      },
      {
        id: 'c_l03_q02',
        type: 'true_false',
        difficulty: 'easy',
        prompt: 'In C, reading a local variable inside `main()` before assigning any value to it automatically guarantees its value is `0`.',
        correctBoolean: false,
        hint: 'Automatic (stack) local variables are NOT zeroed out by C!',
        explanation:
          'False! Uninitialized automatic local variables hold indeterminate memory contents ("garbage values"), and reading them causes undefined behavior. Always initialize local variables explicitly (e.g., `int score = 0;`).',
      },
      {
        id: 'c_l03_q03',
        type: 'fill_blank',
        difficulty: 'easy',
        prompt: 'Which C keyword makes a typed variable read-only after initialization? `____ int MAX_LIVES = 3;`',
        acceptedAnswers: ['const'],
        caseInsensitive: false,
        hint: 'It is a 5-letter lowercase C keyword short for "constant".',
        explanation:
          'The `const` qualifier tells the compiler that `MAX_LIVES` cannot be modified after initialization; any later assignment produces a compile error.',
      },
      {
        id: 'c_l03_q04',
        type: 'predict_output',
        difficulty: 'easy',
        prompt: 'What value is printed by this program?',
        codeSnippet: `#include <stdio.h>\nint main(void) {\n    int xp = 10;\n    xp = 25;\n    xp = xp + 5;\n    printf("%d", xp);\n    return 0;\n}`,
        options: ['10', '25', '30', '40'],
        correctIndex: 2,
        hint: 'Trace each assignment step-by-step: `xp = 25` overwrites `10`, then `25 + 5` is stored.',
        explanation:
          '`xp` starts at `10`, is overwritten with `25` (not added to 10!), and then updated to `25 + 5 = 30`.',
      },
      {
        id: 'c_l03_q05',
        type: 'find_error',
        difficulty: 'medium',
        prompt: 'Why does this code fail to compile?',
        codeSnippet: `1: #include <stdio.h>\n2: int main(void) {\n3:     const int LIMIT = 100;\n4:     LIMIT = 120;\n5:     printf("%d", LIMIT);\n6:     return 0;\n7: }`,
        options: [
          'Line 3 — variable names cannot be uppercase',
          'Line 4 — reassigning a `const`-qualified variable is illegal',
          'Line 5 — `const int` cannot be printed with `%d`',
          'Line 6 — missing constant return value',
        ],
        correctIndex: 1,
        hint: 'Check what `const` on Line 3 prevents.',
        explanation:
          'Line 4 attempts to mutate `LIMIT`, which was declared `const` on Line 3. The compiler rejects assignments to read-only variables.',
      },
      {
        id: 'c_l03_q06',
        type: 'mcq',
        difficulty: 'medium',
        prompt: 'How do you correctly define a preprocessor macro constant `PI` equal to `3.14`?',
        options: [
          '#define PI = 3.14;',
          '#define PI 3.14',
          'macro PI = 3.14;',
          '#const PI 3.14;',
        ],
        correctIndex: 1,
        hint: '`#define` performs direct text substitution—avoid `=` and `;`!',
        explanation:
          '`#define PI 3.14` substitutes `PI` with `3.14`. Writing `#define PI = 3.14;` would literally paste `= 3.14;` into the middle of arithmetic expressions and break syntax!',
      },
      {
        id: 'c_l03_q07',
        type: 'predict_output',
        difficulty: 'medium',
        prompt: 'Predict the output after swapping two variables using `temp`:',
        codeSnippet: `#include <stdio.h>\nint main(void) {\n    int a = 4, b = 9;\n    int temp = a;\n    a = b;\n    b = temp;\n    printf("%d %d", a, b);\n    return 0;\n}`,
        options: ['4 9', '9 4', '9 9', '4 4'],
        correctIndex: 1,
        hint: '`temp` saves `4`, `a` becomes `9`, and `b` gets `temp` (`4`).',
        explanation:
          'Classic 3-variable swap: `temp` stores `4`, `a` receives `b` (`9`), and `b` receives `temp` (`4`), printing `9 4`.',
      },
      {
        id: 'c_l03_q08',
        type: 'arrange_code',
        difficulty: 'medium',
        prompt: 'Arrange the statements inside `main()` to compute and print `area` from `width` and `height`:',
        blocks: [
          { id: 'v1', code: 'int width = 6;' },
          { id: 'v2', code: 'int height = 5;' },
          { id: 'v3', code: 'int area = width * height;' },
          { id: 'v4', code: 'printf("%d", area);' },
        ],
        correctOrder: ['v1', 'v2', 'v3', 'v4'],
        hint: 'In C, variables must be declared and initialized before they are used in an expression!',
        explanation:
          'Both `width` (`6`) and `height` (`5`) must be declared before `int area = width * height;`, and `area` must exist before `printf("%d", area);`. (Note: `width` then `height` in order `v1, v2, v3, v4`).',
      },
      {
        id: 'c_l03_q09',
        type: 'true_false',
        difficulty: 'medium',
        prompt: 'In C, `int score = 10;` and `int Score = 20;` in the same block declare two distinct variables without colliding.',
        correctBoolean: true,
        hint: 'Remember C\'s case-sensitivity rules (though doing this in real projects hurts readability!).',
        explanation:
          'True! Because C identifiers are case-sensitive, `score` and `Score` are distinct symbols to the compiler—even though good style avoids names differing only by capitalization.',
      },
      {
        id: 'c_l03_q10',
        type: 'debug_code',
        difficulty: 'hard',
        prompt: 'Fix the invalid variable declaration on Line 1 by replacing the hyphen with an underscore:',
        codeSnippet: `int max-score = 50;\nprintf("%d", max_score);`,
        acceptedFixes: ['int max_score = 50;'],
        hint: 'Hyphens `-` are parsed as subtraction in C; match the identifier `max_score` printed on line 2.',
        explanation:
          '`int max_score = 50;` uses a valid underscore identifier matching `max_score` on line 2.',
      },
    ],
  },
];
