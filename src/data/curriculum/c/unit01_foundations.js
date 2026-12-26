/**
 * C PROGRAMMING — UNIT 1: C Foundations, Toolchain & Formatted I/O (Beginner)
 * 6 Levels (60 verified interactive exercises)
 * Note: Level IDs c_level_01..c_level_05 preserved for seamless backward compatibility with existing user progress,
 * plus dedicated c_level_01_env covering Installation & C Development Environment.
 */

import { C_LEVELS_01_TO_03 } from '../levels01_03';
import { C_LEVELS_04_TO_06 } from '../levels04_06';

const [baseL01, baseL02, baseL03] = C_LEVELS_01_TO_03;
const [baseL04, baseL05] = C_LEVELS_04_TO_06;

const C_LEVEL_01_ENV = {
  id: 'c_level_01_env',
  unitId: 'c_unit_01',
  languageId: 'c',
  unitOrder: 2,
  stage: 'beginner',
  topic: 'Installation & Development Environment',
  subtopics: ['GCC / Clang / MinGW Setup', 'Compiler Flags (-Wall -Wextra -std=c11)', 'Object Files & Linking', 'CLI Workflow'],
  title: 'Installation & C Development Environment',
  subtitle: 'Setting up GCC/Clang, warning flags, C standards, and terminal build workflows',
  estimatedMinutes: 14,
  status: 'published',
  codingChallengeId: 'c_challenge_01',
  objectives: [
    'Install and verify a standards-compliant C toolchain (GCC, Clang, or MinGW-w64/WSL on Windows).',
    'Compile programs with essential diagnostic and standard flags (-Wall, -Wextra, -Werror, -std=c11, -g, -O2).',
    'Distinguish source (.c), header (.h), object (.o), and executable binaries in a terminal workflow.',
  ],
  concepts: [
    {
      heading: 'Setting Up a Professional C Toolchain',
      body: 'To compile C locally, developers use GCC (GNU Compiler Collection) or Clang/LLVM. On Linux, install `build-essential`; on macOS, run `xcode-select --install`; on Windows, use MSYS2 MinGW-w64 or WSL2. Verify your installation in the terminal with `gcc --version`.',
      code: `# Compile main.c into an executable named app with strict warnings & C11 standard:
gcc -std=c11 -Wall -Wextra -pedantic main.c -o app

# Run on Linux/macOS:
./app
# Run on Windows PowerShell:
.\\app.exe`,
    },
    {
      heading: 'Essential Compiler Flags Every C Engineer Uses',
      body: 'By default, C compilers allow dangerous legacy constructs without warning! Always enable `-Wall` and `-Wextra` to catch uninitialized variables and type mismatches, `-g` to embed debug symbols for GDB/LLDB, and `-O2` for release optimizations.',
      code: `# Separate compilation into an object file (.o) without linking yet:
gcc -std=c11 -Wall -c utils.c -o utils.o

# Link multiple object files into one final binary:
gcc main.o utils.o -o program`,
    },
  ],
  realWorldApplication:
    'Continuous Integration (CI) pipelines in embedded and Linux kernel builds compile with `-Wall -Wextra -Werror` so suspicious warnings fail the build before reaching production hardware.',
  questions: [
    {
      id: 'c_lenv_q01',
      type: 'mcq',
      difficulty: 'easy',
      prompt: 'Which terminal command checks whether GCC is installed and prints its version?',
      options: ['gcc --check-install', 'gcc --version', 'c-compiler -v', 'run gcc.exe'],
      correctIndex: 1,
      hint: 'Standard GNU CLI tools accept `--version`.',
      explanation: '`gcc --version` outputs the installed GCC compiler version and target architecture.',
    },
    {
      id: 'c_lenv_q02',
      type: 'mcq',
      difficulty: 'easy',
      prompt: 'In `gcc main.c -o quest`, what does the `-o quest` flag specify?',
      options: [
        'Enable level-2 code optimization',
        'Name the generated output executable `quest` instead of `a.out` / `a.exe`',
        'Open `main.c` in an editor',
        'Only run the preprocessor',
      ],
      correctIndex: 1,
      hint: '`-o` stands for "output file".',
      explanation: 'Without `-o`, GCC writes to `a.out` (UNIX) or `a.exe` (Windows). `-o quest` names the output binary `quest`.',
    },
    {
      id: 'c_lenv_q03',
      type: 'true_false',
      difficulty: 'easy',
      prompt: 'Passing `-Wall` and `-Wextra` to GCC enables crucial compiler warnings that catch common bugs like unused or uninitialized variables.',
      correctBoolean: true,
      hint: 'Think about what "W" in `-Wall` stands for.',
      explanation: 'True! `-W` flags configure warnings. Combining `-Wall -Wextra` surfaces dozens of dangerous C pitfalls at compile time.',
    },
    {
      id: 'c_lenv_q04',
      type: 'fill_blank',
      difficulty: 'easy',
      prompt: 'Which GCC flag embeds debugging symbols into the binary so GDB or LLDB can inspect source lines and variables? `gcc ____ main.c -o app`',
      acceptedAnswers: ['-g'],
      caseInsensitive: false,
      hint: 'A single hyphen followed by lowercase `g`.',
      explanation: '`-g` instructs GCC/Clang to emit DWARF/debug symbol tables required by debuggers like `gdb` and `lldb`.',
    },
    {
      id: 'c_lenv_q05',
      type: 'mcq',
      difficulty: 'medium',
      prompt: 'What does adding `-Werror` to a GCC build command do?',
      options: [
        'Hides all syntax errors so the binary still builds',
        'Treats every compiler warning as a hard compilation error',
        'Automatically fixes memory leaks at runtime',
        'Prints errors to a separate `.err` file',
      ],
      correctIndex: 1,
      hint: 'It upgrades warnings into build-stopping errors.',
      explanation: '`-Werror` forces compilation to fail if any warning is emitted, enforcing zero-warning code hygiene in production.',
    },
    {
      id: 'c_lenv_q06',
      type: 'mcq',
      difficulty: 'medium',
      prompt: 'Which GCC flag compiles `math_utils.c` into an unlinked object file (`math_utils.o`) without requiring `main()` yet?',
      options: ['-c', '-E', '-S', '-shared'],
      correctIndex: 0,
      hint: '`-c` stands for "compile and assemble, but do not link".',
      explanation: '`-c` stops before linking and outputs an object file (`.o`). `-E` stops after preprocessing, and `-S` outputs assembly (`.s`).',
    },
    {
      id: 'c_lenv_q07',
      type: 'true_false',
      difficulty: 'medium',
      prompt: 'On Windows, MSYS2 MinGW-w64 and WSL2 both allow compiling standard C programs using GCC.',
      correctBoolean: true,
      hint: 'MinGW-w64 provides native Windows GCC binaries, and WSL2 runs a real Linux kernel.',
      explanation: 'True! Both MSYS2 MinGW-w64 (native Windows `.exe`) and WSL2 (Ubuntu/Linux GCC) are standard C development environments on Windows.',
    },
    {
      id: 'c_lenv_q08',
      type: 'find_error',
      difficulty: 'medium',
      prompt: 'A developer runs this GCC command and accidentally overwrites their C source code! Why?',
      codeSnippet: `gcc -Wall -o main.c main.c`,
      options: [
        '`-Wall` deletes source files',
        '`-o main.c` tells GCC to write the compiled binary directly over `main.c`!',
        '`gcc` must be capitalized as `GCC`',
        'Source files cannot be named `main.c`',
      ],
      correctIndex: 1,
      hint: 'Whatever filename immediately follows `-o` becomes the destination output file!',
      explanation: '`-o <target>` sets `<target>` as the output path. Writing `-o main.c` designates `main.c` as the output binary target! Always pass an executable name like `-o main`.',
    },
    {
      id: 'c_lenv_q09',
      type: 'arrange_code',
      difficulty: 'medium',
      prompt: 'Arrange this terminal workflow in chronological order to edit, compile with C11 warnings, and run `hello.c` on Linux/WSL:',
      blocks: [
        { id: 'env1', code: '# 1. Save C source code in hello.c' },
        { id: 'env2', code: 'gcc -std=c11 -Wall -Wextra hello.c -o hello' },
        { id: 'env3', code: './hello' },
      ],
      correctOrder: ['env1', 'env2', 'env3'],
      hint: 'Author the `.c` file first, invoke `gcc` to build `hello`, then execute `./hello`.',
      explanation: 'First save `hello.c`, compile it into the `hello` binary via `gcc`, and execute `./hello` from the current directory.',
    },
    {
      id: 'c_lenv_q10',
      type: 'fill_blank',
      difficulty: 'hard',
      prompt: 'Complete the GCC flag to enforce the ISO C11 language standard: `gcc ____=c11 main.c -o app`',
      acceptedAnswers: ['-std'],
      caseInsensitive: false,
      hint: 'Hyphen followed by the 3-letter abbreviation for "standard".',
      explanation: '`-std=c11` (or `-std=c17` / `-std=c99`) selects the exact ISO C standard compliance mode.',
    },
  ],
};

export const C_UNIT_01_DEF = {
  id: 'c_unit_01',
  languageId: 'c',
  order: 1,
  stage: 'beginner',
  status: 'published',
  title: 'Unit 1: C Foundations, Toolchain & Formatted I/O',
  description:
    'Set up a professional C compiler toolchain and master program anatomy, variables, primitive data types, memory widths, and formatted terminal I/O.',
  unitBonusXP: 100,
  badge: {
    id: 'badge_c_unit_01',
    name: 'C Foundations Pioneer',
    icon: '🧱',
    tier: 'bronze',
    bonusXP: 40,
    description: 'Master Unit 1: C Foundations, Toolchain & Formatted I/O.',
  },
};

export const C_UNIT_01_LEVELS = [
  {
    ...baseL01,
    unitId: 'c_unit_01',
    unitOrder: 1,
    stage: 'beginner',
    status: 'published',
    topic: 'Introduction to Programming and C',
    subtopics: ['Machine Code & Compilers', 'History of C & UNIX', 'main() Entry Point', 'Statements & Comments'],
  },
  C_LEVEL_01_ENV,
  {
    ...baseL02,
    unitId: 'c_unit_01',
    unitOrder: 3,
    stage: 'beginner',
    status: 'published',
    topic: 'Structure of a C Program',
    subtopics: ['Preprocessor Directives', 'Header Files', 'Block Braces', 'Escape Sequences'],
  },
  {
    ...baseL03,
    unitId: 'c_unit_01',
    unitOrder: 4,
    stage: 'beginner',
    status: 'published',
    topic: 'Variables and Constants',
    subtopics: ['Initialization vs Garbage Values', 'Identifier Rules', 'const Qualifier', '#define Macros'],
  },
  {
    ...baseL04,
    unitId: 'c_unit_01',
    unitOrder: 5,
    stage: 'beginner',
    status: 'published',
    topic: 'Data Types',
    subtopics: ['int, float, double, char', 'ASCII Encoding', 'sizeof Operator', 'Signed & Unsigned Ranges'],
  },
  {
    ...baseL05,
    unitId: 'c_unit_01',
    unitOrder: 6,
    stage: 'beginner',
    status: 'published',
    isUnitAssessment: true,
    topic: 'Input, Output & Unit 1 Assessment',
    subtopics: ['Format Specifiers', 'Floating-Point Precision', 'scanf & Address-Of (&)', 'Input Return Validation'],
  },
];
