/**
 * C PROGRAMMING — UNIT 6: Composite Types, Dynamic Memory, Preprocessor & File/CLI I/O (Intermediate)
 * 4 Levels (40 verified interactive exercises):
 * - c_level_21: Structures, Unions & Enumerations
 * - c_level_22: Dynamic Memory Allocation (malloc, calloc, realloc, free)
 * - c_level_23: Preprocessor Directives & Header Files
 * - c_level_24: File Handling & Command-Line Arguments (Unit 6 Assessment)
 */

export const C_UNIT_06_DEF = {
  id: 'c_unit_06',
  languageId: 'c',
  order: 6,
  stage: 'intermediate',
  status: 'published',
  title: 'Unit 6: Structs, Heap Memory, Headers & File/CLI Systems',
  description:
    'Model rich data with structs/unions/enums, manage heap lifecycles safely with malloc and free, engineer modular header guards, and process disk files and command-line arguments.',
  unitBonusXP: 100,
  badge: {
    id: 'badge_c_unit_06',
    name: 'Systems Memory & I/O Engineer',
    icon: '💾',
    tier: 'gold',
    bonusXP: 85,
    description: 'Complete Unit 6 and graduate from the Intermediate C Programming stage!',
  },
};

export const C_UNIT_06_LEVELS = [
  {
    id: 'c_level_21',
    unitId: 'c_unit_06',
    languageId: 'c',
    unitOrder: 1,
    stage: 'intermediate',
    status: 'published',
    codingChallengeId: 'c_challenge_17',
    title: 'Structures, Unions & Enumerations',
    subtitle: 'struct grouping & alignment padding, designated initializers, union shared memory, and enum constants',
    topic: 'Structures, Unions & Enumerations',
    subtopics: ['struct & Designated Initializers', 'typedef Ergonomics', 'Struct Alignment Padding', 'union vs struct & enum'],
    estimatedMinutes: 17,
    objectives: [
      'Group heterogeneous fields into `struct` types using C99 designated initializers (`.field = val`).',
      'Explain why `sizeof(struct)` may exceed the sum of field sizes (alignment padding) and how `union` overlays members in shared memory.',
      'Model finite state machines cleanly with named `enum` integer constants.',
    ],
    concepts: [
      {
        heading: '`struct` vs. `union` Memory Layout',
        body: 'In a `struct`, every member gets its OWN distinct memory offset (plus optional compiler padding bytes for CPU alignment). In a `union`, ALL members share the EXACT SAME starting address (`sizeof(union)` is at least the size of its largest member), holding only one active member at a time!',
        code: `typedef struct {
    int id;
    double xp;
} Player;

Player p1 = { .id = 7, .xp = 250.0 }; // C99 designated initializer`,
      },
      {
        heading: 'Enumerations (`enum`)',
        body: '`enum` defines named integer constants starting at `0` by default (`LOCKED = 0`, `AVAILABLE = 1`, `COMPLETED = 2`), replacing magic numbers with self-documenting symbols in `switch` statements.',
        code: `typedef enum {
    STATE_IDLE = 0,
    STATE_RUNNING = 1,
    STATE_DONE = 2
} QuestState;`,
      },
    ],
    realWorldApplication:
      'Network protocol headers (`struct iphdr`), tagged variant AST nodes (`struct` wrapping an `enum` tag + `union` payload), and OS process descriptors (`task_struct`) are built from `struct`, `union`, and `enum`.',
    questions: [
      {
        id: 'c_l21_q01',
        type: 'mcq',
        difficulty: 'easy',
        prompt: 'What is the fundamental memory difference between a `struct` and a `union` in C?',
        options: [
          'A `struct` lives on the stack while a `union` only lives on the heap',
          'A `struct` allocates separate storage for every member simultaneously, whereas a `union` overlays all members in the same shared memory region',
          'A `union` can only contain `char` fields',
          'A `struct` cannot be passed to functions',
        ],
        correctIndex: 1,
        hint: 'How many members of a `union` can hold independent values at the exact same moment?',
        explanation: 'In a `struct`, each field occupies separate bytes; in a `union`, all fields start at offset 0 in shared memory so writing one overwrites the bytes of the others.',
      },
      {
        id: 'c_l21_q02',
        type: 'predict_output',
        difficulty: 'easy',
        prompt: 'What integer values do `SILVER` and `DIAMOND` receive in this `enum`?',
        codeSnippet: `enum Tier { BRONZE, SILVER, GOLD = 10, DIAMOND };\nprintf("%d %d", SILVER, DIAMOND);`,
        options: ['1 11', '2 11', '1 3', '0 10'],
        correctIndex: 0,
        hint: '`BRONZE` starts at `0`, `SILVER` auto-increments to `1`; `GOLD` jumps to `10`, so `DIAMOND` auto-increments to `11`!',
        explanation: 'Unspecified `enum` enumerators start at `0` and increment by `1` from the preceding value: `BRONZE=0, SILVER=1, GOLD=10, DIAMOND=11`.',
      },
      {
        id: 'c_l21_q03',
        type: 'mcq',
        difficulty: 'medium',
        prompt: 'Why is `sizeof(struct { char tag; int count; })` typically `8` bytes instead of `1 + 4 = 5` bytes on 32/64-bit CPUs?',
        options: [
          'Because `char` takes 4 bytes inside structs',
          'The compiler inserts 3 alignment padding bytes after `tag` so 4-byte `int count` sits on a 4-byte-aligned address',
          'Every struct adds a 3-byte null terminator',
          'Because `sizeof` multiplies member sizes (`1 * 4 * 2`)',
        ],
        correctIndex: 1,
        hint: 'CPUs read 4-byte integers fastest (or exclusively) at addresses divisible by 4!',
        explanation: 'To satisfy `int`\'s 4-byte alignment requirement, the compiler places 3 padding bytes between 1-byte `tag` and 4-byte `count`, totaling `8` bytes.',
      },
      {
        id: 'c_l21_q04',
        type: 'fill_blank',
        difficulty: 'easy',
        prompt: 'Which operator accesses a member of a `struct` VALUE (not a pointer)? `player____xp = 100;`',
        acceptedAnswers: ['.'],
        caseInsensitive: false,
        hint: 'The single dot member-access operator.',
        explanation: 'Use `.` (`player.xp`) on a struct value, and `->` (`playerPtr->xp`) on a pointer to a struct.',
      },
      {
        id: 'c_l21_q05',
        type: 'true_false',
        difficulty: 'medium',
        prompt: 'C99 designated initializers like `Point p = { .y = 20, .x = 10 };` allow initializing `struct` fields by name in any order, zeroing omitted fields.',
        correctBoolean: true,
        hint: 'Designated initializers (`.member = value`) were standardized in C99.',
        explanation: 'True! Designated initializers make struct initialization immune to field-order mistakes and zero-initialize any unspecified fields.',
      },
      {
        id: 'c_l21_q06',
        type: 'find_error',
        difficulty: 'medium',
        prompt: 'Why can\'t you compare two C `struct` values directly with `==` on Line 3?',
        codeSnippet: `1: typedef struct { int x; int y; } Pt;\n2: Pt a = {1, 2}, b = {1, 2};\n3: if (a == b) { printf("Same"); }`,
        options: [
          'Line 3 — ISO C does NOT define `==` or `!=` on `struct` types; compare fields individually (`a.x == b.x && a.y == b.y`)!',
          'Line 2 — `{1, 2}` syntax is illegal',
          'Line 1 — `typedef` cannot alias a `struct`',
          'There is no error; `a == b` compiles in C',
        ],
        correctIndex: 0,
        hint: 'Note: even `memcmp(&a, &b, sizeof(Pt))` can fail due to uninitialized padding bytes! Compare members explicitly.',
        explanation: 'C allows `struct` assignment (`a = b;`), but forbids `a == b` (primarily because padding bytes can hold indeterminate bits). Compare fields explicitly in a helper function.',
      },
      {
        id: 'c_l21_q07',
        type: 'predict_output',
        difficulty: 'medium',
        prompt: 'Because `struct` assignment copies by value, what does this print?',
        codeSnippet: `typedef struct { int score; } Box;\nBox b1 = {50};\nBox b2 = b1;\nb2.score = 99;\nprintf("%d %d", b1.score, b2.score);`,
        options: ['99 99', '50 99', '50 50', 'Compilation Error'],
        correctIndex: 1,
        hint: '`Box b2 = b1;` creates an independent shallow copy of `b1`.',
        explanation: 'Assigning `b2 = b1` copies `b1.score` (`50`) into `b2`. Modifying `b2.score` to `99` leaves `b1.score` at `50`.',
      },
      {
        id: 'c_l21_q08',
        type: 'mcq',
        difficulty: 'medium',
        prompt: 'On a system where `char` is 1 byte, `int` is 4 bytes, and `double` is 8 bytes (8-byte aligned), what is `sizeof(union { char c; int i; double d; })`?',
        options: ['13', '16', '8', '4'],
        correctIndex: 2,
        hint: 'A `union` only needs enough space (and alignment) to hold its LARGEST single member!',
        explanation: 'All members overlap in a `union`; the largest member is `8`-byte `double` (already 8-byte aligned), so `sizeof` is `8`.',
      },
      {
        id: 'c_l21_q09',
        type: 'arrange_code',
        difficulty: 'medium',
        prompt: 'Arrange these lines to define a `typedef struct` for `Rect` and print its area (`24`):',
        blocks: [
          { id: 'su1', code: 'typedef struct {\n    int w;\n    int h;\n} Rect;' },
          { id: 'su2', code: 'int main(void) {' },
          { id: 'su3', code: '    Rect r = { .w = 6, .h = 4 };' },
          { id: 'su4', code: '    printf("%d", r.w * r.h);\n    return 0;\n}' },
        ],
        correctOrder: ['su1', 'su2', 'su3', 'su4'],
        hint: 'Define `Rect` at file scope above `main()`, instantiate `r`, and print `r.w * r.h`.',
        explanation: '`typedef struct { ... } Rect;` defines the type before `main()` initializes `r` with designated initializers and prints `24`.',
      },
      {
        id: 'c_l21_q10',
        type: 'debug_code',
        difficulty: 'hard',
        prompt: 'Fix the missing trailing semicolon at the end of this `struct` definition on Line 1:',
        codeSnippet: `struct Node { int val; }\nint main(void) { return 0; }`,
        acceptedFixes: ['struct Node { int val; };'],
        hint: '`struct`, `union`, and `enum` definitions in C must end with `};`!',
        explanation: 'Omitting `;` after `struct Node { int val; }` causes the compiler to treat `struct Node` as the return type of `main()`! Always close struct declarations with `};`.',
      },
    ],
  },

  {
    id: 'c_level_22',
    unitId: 'c_unit_06',
    languageId: 'c',
    unitOrder: 2,
    stage: 'intermediate',
    status: 'published',
    codingChallengeId: 'c_challenge_18',
    title: 'Dynamic Memory Allocation (Heap Lifecycle)',
    subtitle: 'malloc, calloc, realloc, free, NULL allocation guards, memory leaks, and safe realloc patterns',
    topic: 'Dynamic Memory Allocation',
    subtopics: ['Stack vs Heap Lifetimes', 'malloc vs calloc', 'Safe realloc Temp-Pointer Idiom', 'Memory Leaks & Use-After-Free'],
    estimatedMinutes: 18,
    objectives: [
      'Allocate runtime-sized heap blocks safely with `malloc(n * sizeof(*p))` and zeroed blocks with `calloc(n, sizeof(*p))` from `<stdlib.h>`.',
      'Always verify `if (p == NULL)` after allocation and pair every heap allocation with exactly one `free(p)`.',
      'Resize buffers without leaking memory on failure using a temporary pointer `tmp = realloc(p, newBytes)`.',
    ],
    concepts: [
      {
        heading: 'Heap Allocation: `malloc` vs. `calloc`',
        body: 'Unlike stack variables (freed automatically when a function returns), heap memory allocated via `<stdlib.h>` persists until you explicitly call `free(ptr)`! `malloc(bytes)` leaves memory UNINITIALIZED; `calloc(count, elemSize)` zero-initializes every byte AND checks for `count * elemSize` integer overflow! Note: in C (unlike C++), casting `malloc`\'s `void *` return value is unnecessary; prefer `int *arr = malloc(n * sizeof(*arr));`.',
        code: `#include <stdlib.h>
int *arr = calloc(n, sizeof(*arr));
if (arr == NULL) {
    return 1; // Handle out-of-memory gracefully!
}
// ... use arr[0..n-1] ...
free(arr);
arr = NULL;   // Clear pointer to prevent accidental reuse`,
      },
      {
        heading: 'The Safe `realloc` Pattern',
        body: 'NEVER write `p = realloc(p, newSize);` directly! If `realloc` fails, it returns `NULL` while leaving the original `p` block allocated—overwriting `p` with `NULL` permanently leaks the original block! Always assign to a temporary pointer `int *tmp = realloc(p, newSize);` first.',
        code: `int *tmp = realloc(arr, newCap * sizeof(*arr));
if (tmp == NULL) {
    free(arr); // Original arr is still valid here!
    return 1;
}
arr = tmp;`,
      },
    ],
    realWorldApplication:
      'Long-running databases, web servers, and game engines run for months without restarting—a single 64-byte memory leak per request eventually exhausts server RAM and triggers the OS OOM killer.',
    questions: [
      {
        id: 'c_l22_q01',
        type: 'mcq',
        difficulty: 'easy',
        prompt: 'What are the TWO key differences between `malloc(n * sizeof(int))` and `calloc(n, sizeof(int))`?',
        options: [
          '`malloc` allocates on the stack while `calloc` allocates on the heap',
          '`calloc` zero-initializes all allocated bytes and checks `n * size` multiplication overflow, whereas `malloc` leaves bytes uninitialized',
          '`calloc` automatically frees itself at the end of `main()`',
          '`malloc` returns `int *` while `calloc` returns `char *`',
        ],
        correctIndex: 1,
        hint: 'Think about initial memory contents and overflow checking on `count * size`!',
        explanation: '`calloc(count, size)` checks overflow on `count * size` and zeroes the allocated block; `malloc(bytes)` leaves memory uninitialized for speed.',
      },
      {
        id: 'c_l22_q02',
        type: 'mcq',
        difficulty: 'easy',
        prompt: 'What does `malloc`, `calloc`, or `realloc` return when the system cannot satisfy the memory allocation request?',
        options: ['-1', '0xFFFFFFFF', 'NULL', 'It crashes the program automatically'],
        correctIndex: 2,
        hint: 'Always check `if (ptr == ____)` right after allocating!',
        explanation: 'All standard C heap allocators return `NULL` upon allocation failure.',
      },
      {
        id: 'c_l22_q03',
        type: 'find_error',
        difficulty: 'medium',
        prompt: 'Spot the subtle bug when allocating space to copy a C string `src`:',
        codeSnippet: `1: const char *src = "CODEQUEST";\n2: char *copy = malloc(strlen(src));\n3: if (copy != NULL) strcpy(copy, src);`,
        options: [
          'Line 2 — `strlen(src)` excludes the trailing `\'\\0\'` byte! It must allocate `strlen(src) + 1` bytes',
          'Line 1 — `src` cannot be `const`',
          'Line 3 — `strcpy` takes arguments `(src, copy)`',
          'There is no bug',
        ],
        correctIndex: 0,
        hint: 'How many bytes does `strcpy` write for a 9-character string? 10 bytes (`9` chars + `\'\\0\'`)!',
        explanation: '`strlen("CODEQUEST")` is `9`, so `malloc(9)` allocates 1 byte too few! `strcpy` writes the 10th `\'\\0\'` byte past the heap block (heap buffer overflow!). Always allocate `strlen(src) + 1`.',
      },
      {
        id: 'c_l22_q04',
        type: 'find_error',
        difficulty: 'hard',
        prompt: 'Why is `buf = realloc(buf, newBytes);` considered an anti-pattern in production C?',
        codeSnippet: `char *buf = malloc(64);\n// ... populate buf ...\nbuf = realloc(buf, 1024 * 1024 * 1024);`,
        options: [
          'If `realloc` fails and returns `NULL`, the original 64-byte block is NOT freed and its only pointer `buf` is overwritten with `NULL` (memory leak)!',
          '`realloc` can only shrink buffers, never grow them',
          '`realloc` requires calling `free(buf)` before calling `realloc`',
          '`realloc` is removed in C11',
        ],
        correctIndex: 0,
        hint: 'What happens to the old `buf` address if `realloc` returns `NULL`?',
        explanation: 'When `realloc` fails, the original memory block remains untouched and valid, and `NULL` is returned. Assigning directly back to `buf` loses the old pointer and leaks the memory!',
      },
      {
        id: 'c_l22_q05',
        type: 'true_false',
        difficulty: 'medium',
        prompt: 'According to the ISO C standard, calling `free(NULL);` is completely safe and guaranteed to do nothing (a no-op).',
        correctBoolean: true,
        hint: 'Does ISO C require `if (p != NULL)` around `free(p)`, or does `free(NULL)` safely return?',
        explanation: 'True! ISO C guarantees `free(NULL)` performs no action safely. By contrast, calling `free(p)` TWICE on the same non-NULL pointer (double-free) corrupts the heap!',
      },
      {
        id: 'c_l22_q06',
        type: 'fill_blank',
        difficulty: 'easy',
        prompt: 'Which standard C header declares `malloc`, `calloc`, `realloc`, and `free`? `#include <____.h>`',
        acceptedAnswers: ['stdlib'],
        caseInsensitive: false,
        hint: 'STanDard LIBrary -> `stdlib` (NOT `<malloc.h>`!).',
        explanation: '`#include <stdlib.h>` is the standard portable header for dynamic memory management in ISO C.',
      },
      {
        id: 'c_l22_q07',
        type: 'mcq',
        difficulty: 'medium',
        prompt: 'What is "use-after-free" in C?',
        options: [
          'Calling `malloc` a second time for a new variable',
          'Reading or writing `*p` after `free(p)` has already returned that memory block to the allocator',
          'Setting `p = NULL` after calling `free(p)`',
          'Passing `0` to `calloc`',
        ],
        correctIndex: 1,
        hint: 'Once `free(p)` runs, `p` becomes a dangling pointer!',
        explanation: 'Accessing memory through a pointer after it has been `free()`d is a critical Undefined Behavior & security vulnerability known as Use-After-Free (UAF). Setting `p = NULL;` after `free(p);` prevents silent UAF writes.',
      },
      {
        id: 'c_l22_q08',
        type: 'true_false',
        difficulty: 'medium',
        prompt: 'You can legally pass a pointer to a local stack variable (`int x = 5; free(&x);`) to `free()` to reclaim stack space early.',
        correctBoolean: false,
        hint: '`free()` ONLY accepts `NULL` or pointers returned by `malloc`/`calloc`/`realloc`/`aligned_alloc`!',
        explanation: 'False! Passing a stack or static variable address to `free(&x)` triggers severe Undefined Behavior / heap allocator crash.',
      },
      {
        id: 'c_l22_q09',
        type: 'arrange_code',
        difficulty: 'medium',
        prompt: 'Arrange these lines into a leak-free heap allocation lifecycle for 10 integers:',
        blocks: [
          { id: 'dm1', code: 'int *data = malloc(10 * sizeof(*data));' },
          { id: 'dm2', code: 'if (data == NULL) return 1;' },
          { id: 'dm3', code: 'data[0] = 42;\nprintf("%d", data[0]);' },
          { id: 'dm4', code: 'free(data);\ndata = NULL;' },
        ],
        correctOrder: ['dm1', 'dm2', 'dm3', 'dm4'],
        hint: 'Allocate, check `NULL` BEFORE dereferencing `data[0]`, use `data`, then `free` and nullify.',
        explanation: 'Checking `if (data == NULL)` immediately after `malloc` prevents NULL dereference, and `free(data); data = NULL;` releases the block cleanly.',
      },
      {
        id: 'c_l22_q10',
        type: 'debug_code',
        difficulty: 'hard',
        prompt: 'Fix Line 1 where the developer forgot `sizeof(int)` and allocated only `5` bytes instead of space for `5` integers (`5 * sizeof(int)`):',
        codeSnippet: `int *nums = malloc(5);\nnums[4] = 100;`,
        acceptedFixes: [
          'int *nums = malloc(5 * sizeof(*nums));',
          'int *nums = malloc(5 * sizeof(int));',
        ],
        hint: '`malloc` takes total BYTES, not element count! Multiply `5` by `sizeof(*nums)` or `sizeof(int)`.',
        explanation: '`malloc(5)` only reserves 5 bytes, so `nums[4]` (bytes 16..19) writes way past the heap chunk! `malloc(5 * sizeof(*nums))` reserves `20` bytes.',
      },
    ],
  },

  {
    id: 'c_level_23',
    unitId: 'c_unit_06',
    languageId: 'c',
    unitOrder: 3,
    stage: 'intermediate',
    status: 'published',
    codingChallengeId: 'c_challenge_18',
    title: 'Preprocessor Directives & Header Files',
    subtitle: 'Include guards (#ifndef/#define/#endif), <header> vs "header", macro pitfalls, and conditional builds',
    topic: 'Preprocessor Directives & Header Files',
    subtopics: ['Header Include Guards', '<system.h> vs "local.h"', 'Parameterized Macro Parentheses & Side-Effects', '#ifdef / #ifndef Conditional Builds'],
    estimatedMinutes: 16,
    objectives: [
      'Protect every `.h` header file from duplicate-inclusion redefinition errors with `#ifndef` include guards.',
      'Write defensive parameterized macros `#define MAX(a, b) (((a) > (b)) ? (a) : (b))` and understand double-evaluation hazards.',
      'Use `#ifdef`, `#if defined(...)`, `__FILE__`, and `__LINE__` for cross-platform and debug instrumentation.',
    ],
    concepts: [
      {
        heading: 'Header Include Guards & `<...>` vs. `"..."`',
        body: 'Use `<stdio.h>` for standard/system headers and `"player.h"` for your project\'s own headers. If two headers both `#include "types.h"`, any `struct` or `typedef` inside `types.h` gets pasted TWICE unless wrapped in an `#ifndef` include guard!',
        code: `#ifndef PLAYER_H
#define PLAYER_H

typedef struct {
    int id;
    int xp;
} Player;

void playerReset(Player *p);

#endif /* PLAYER_H */`,
      },
      {
        heading: 'Macro Parentheses & Double-Evaluation Trap',
        body: 'Always parenthesize every macro parameter AND the outer macro body (`#define DOUBLE(x) ((x) * 2)`). Even then, beware side-effects: `MAX(i++, j)` expands to `(((i++) > (j)) ? (i++) : (j))`, incrementing `i` TWICE! Prefer `static inline` functions when types are known.',
        code: `static inline int maxInt(int a, int b) {
    return (a > b) ? a : b; // Evaluates arguments ONCE with full type safety!
}`,
      },
    ],
    realWorldApplication:
      'Cross-platform C libraries like SDL, curl, and SQLite use `#if defined(_WIN32)` vs `#elif defined(__linux__)` and header guards across hundreds of modular headers.',
    questions: [
      {
        id: 'c_l23_q01',
        type: 'mcq',
        difficulty: 'easy',
        prompt: 'What problem do header include guards (`#ifndef FOO_H` / `#define FOO_H` / `#endif`) solve?',
        options: [
          'They encrypt `.h` files so hackers cannot read them',
          'They prevent a header\'s declarations/structs from being expanded multiple times within the same `.c` translation unit',
          'They speed up runtime `for` loops',
          'They automatically allocate heap memory for structs',
        ],
        correctIndex: 1,
        hint: 'What happens if `main.c` includes both `a.h` and `b.h`, and both include `common.h`?',
        explanation: 'Without include guards, transitive `#include`s paste `struct` definitions twice into one translation unit, causing compile-time redefinition errors.',
      },
      {
        id: 'c_l23_q02',
        type: 'mcq',
        difficulty: 'easy',
        prompt: 'What is the difference between `#include <config.h>` and `#include "config.h"`?',
        options: [
          '`"config.h"` searches the current project/local directory first before system include paths, whereas `<config.h>` searches system/configured include directories',
          '`"config.h"` only works for C++ files',
          '`<config.h>` runs at runtime while `"config.h"` runs at compile time',
          'There is zero difference',
        ],
        correctIndex: 0,
        hint: 'Double quotes prioritize your own project headers; angle brackets target system/library headers.',
        explanation: '`#include "..."` searches local project directories first, whereas `#include <...>` searches standard/compiler-configured include paths.',
      },
      {
        id: 'c_l23_q03',
        type: 'predict_output',
        difficulty: 'hard',
        prompt: 'Macro double-evaluation trap! What are `m` and `a` after `MAX(++a, b)` executes?',
        codeSnippet: `#define MAX(x, y) (((x) > (y)) ? (x) : (y))\nint main(void) {\n    int a = 5, b = 3;\n    int m = MAX(++a, b);\n    printf("%d %d", m, a);\n    return 0;\n}`,
        options: ['6 6', '7 7', '6 7', '5 6'],
        correctIndex: 1,
        hint: 'Expand `MAX(++a, b)` literally: `(((++a) > (b)) ? (++a) : (b))`!',
        explanation: 'First `(++a) > 3` increments `a` to `6` (`6 > 3` is true). Then the true branch `(++a)` increments `a` a SECOND time to `7`, assigning `m = 7` (`7 7`)!',
      },
      {
        id: 'c_l23_q04',
        type: 'true_false',
        difficulty: 'medium',
        prompt: 'Defining non-`static` global variables or non-`inline` function bodies directly inside a `.h` header included by two `.c` files typically causes "multiple definition" linker errors.',
        correctBoolean: true,
        hint: 'Include guards only act within ONE `.c` file; two `.c` files both compile their own `.o` copy!',
        explanation: 'True! Include guards prevent duplicate pasting within one `.c` file, NOT across `a.o` and `b.o`. Put declarations/`extern` prototypes in `.h` and definitions in `.c`!',
      },
      {
        id: 'c_l23_q05',
        type: 'fill_blank',
        difficulty: 'easy',
        prompt: 'Which directive closes an `#ifdef` or `#ifndef` conditional compilation block? `#____`',
        acceptedAnswers: ['endif'],
        caseInsensitive: false,
        hint: 'Combines "end" and "if" as one lowercase word.',
        explanation: 'Every `#if`, `#ifdef`, or `#ifndef` block must be terminated by `#endif`.',
      },
      {
        id: 'c_l23_q06',
        type: 'mcq',
        difficulty: 'medium',
        prompt: 'Why is a `static inline int sq(int x) { return x * x; }` function safer than `#define SQ(x) ((x) * (x))` for `int` values?',
        options: [
          'It evaluates its argument `x` once (no `SQ(i++)` double-increment bug) and performs full C type checking',
          'It uses more global variables',
          'Macros cannot multiply numbers',
          '`static inline` runs in the preprocessor before `#include`',
        ],
        correctIndex: 0,
        hint: 'Think about type checking and single evaluation of side-effecting arguments!',
        explanation: '`static inline` functions enforce parameter type safety, evaluate arguments exactly once, and still allow the compiler to inline away call overhead.',
      },
      {
        id: 'c_l23_q07',
        type: 'predict_output',
        difficulty: 'medium',
        prompt: 'Trace `#ifdef` and `#undef`: what prints?',
        codeSnippet: `#define DEBUG_MODE\n#undef DEBUG_MODE\nint main(void) {\n#ifdef DEBUG_MODE\n    printf("Debug");\n#else\n    printf("Release");\n#endif\n    return 0;\n}`,
        options: ['Debug', 'Release', 'DebugRelease', 'Nothing'],
        correctIndex: 1,
        hint: '`#undef DEBUG_MODE` undefines the macro right before `main()`!',
        explanation: '`#undef DEBUG_MODE` removes the macro definition, so `#ifdef DEBUG_MODE` is false and only the `#else` branch (`printf("Release");`) is compiled.',
      },
      {
        id: 'c_l23_q08',
        type: 'mcq',
        difficulty: 'medium',
        prompt: 'What do the predefined standard C macros `__FILE__` and `__LINE__` expand to?',
        options: [
          'The size of the binary and total lines in the OS',
          'The current source filename (string literal) and current source line number (integer constant)',
          'A `FILE *` stream to `stdout` and `stdin`',
          'The user\'s home folder and process ID',
        ],
        correctIndex: 1,
        hint: 'Diagnostic loggers and `assert()` print `[main.c:42]` using these two macros!',
        explanation: '`__FILE__` expands to the current source file name string and `__LINE__` expands to the current integer line number at the call site.',
      },
      {
        id: 'c_l23_q09',
        type: 'arrange_code',
        difficulty: 'medium',
        prompt: 'Arrange these directives to form a complete include-guarded header `math_util.h`:',
        blocks: [
          { id: 'pp1', code: '#ifndef MATH_UTIL_H' },
          { id: 'pp2', code: '#define MATH_UTIL_H' },
          { id: 'pp3', code: 'int clamp(int val, int lo, int hi);' },
          { id: 'pp4', code: '#endif' },
        ],
        correctOrder: ['pp1', 'pp2', 'pp3', 'pp4'],
        hint: 'Test `#ifndef`, `#define` the guard symbol immediately, declare prototypes, close `#endif`.',
        explanation: 'Standard C include guard pattern: `#ifndef` -> `#define` -> declarations -> `#endif`.',
      },
      {
        id: 'c_l23_q10',
        type: 'debug_code',
        difficulty: 'hard',
        prompt: 'Fix the macro on Line 1 by wrapping `x` and the whole expression in parentheses so `DOUBLE(3 + 4)` evaluates to `14` instead of `3 + 4 * 2 = 11`:',
        codeSnippet: `#define DOUBLE(x) x * 2`,
        acceptedFixes: [
          '#define DOUBLE(x) ((x) * 2)',
          '#define DOUBLE(x) (2 * (x))',
        ],
        hint: 'Wrap parameter `(x)` AND the entire outer product `((x) * 2)`.',
        explanation: '`#define DOUBLE(x) ((x) * 2)` protects both the inner argument `3 + 4` and the outer expression when embedded inside larger formulas.',
      },
    ],
  },

  {
    id: 'c_level_24',
    unitId: 'c_unit_06',
    languageId: 'c',
    unitOrder: 4,
    stage: 'intermediate',
    status: 'published',
    isUnitAssessment: true,
    codingChallengeId: 'c_challenge_18',
    title: 'File Handling & Command-Line Arguments (Unit 6 Assessment)',
    subtitle: 'FILE *, fopen modes, fgets/fprintf, binary fread/fwrite, while (!feof) trap, and argc/argv',
    topic: 'File Handling & Command-Line Arguments',
    subtopics: ['fopen Modes ("r", "w", "a", "rb")', 'NULL Check & fclose', 'Why while(!feof(fp)) Is Buggy', 'int main(int argc, char *argv[])'],
    estimatedMinutes: 18,
    objectives: [
      'Open, validate, read/write, and close text and binary streams safely using `FILE *`, `fopen`, `fgets`, `fprintf`, `fread`, and `fclose`.',
      'Avoid the classic `while (!feof(fp))` double-last-line bug by testing read return values directly (`while (fgets(...) != NULL)`).',
      'Parse CLI arguments safely via `int main(int argc, char *argv[])` where `argv[0]` is program name and `argc` counts total tokens.',
    ],
    concepts: [
      {
        heading: 'Safe File I/O Lifecycle & The `feof` Trap',
        body: 'Always test `if (fp == NULL)` after `fopen(path, mode)`! Modes: `"r"` (read existing), `"w"` (truncate/create write), `"a"` (append), `"rb"`/`"wb"` (binary). CRITICAL: NEVER loop with `while (!feof(fp))`—`EOF` flag is only set AFTER a read attempt fails, causing your loop to process the last line TWICE! Loop on the read call itself: `while (fgets(line, sizeof(line), fp) != NULL)`.',
        code: `FILE *fp = fopen("scores.txt", "r");
if (fp == NULL) {
    perror("fopen failed");
    return 1;
}
char line[128];
while (fgets(line, sizeof(line), fp) != NULL) {
    printf("%s", line);
}
fclose(fp);`,
      },
      {
        heading: 'Command-Line Arguments: `argc` and `argv`',
        body: 'In `int main(int argc, char *argv[])`, `argc` (argument count) is `>= 1`: `argv[0]` is the program invocation name, `argv[1] .. argv[argc - 1]` are the user\'s string arguments, and `argv[argc]` is guaranteed to be `NULL`. Convert numeric strings safely with `strtol()`, not unchecked `atoi()`!',
        code: `// Run: ./tool input.txt 50
// argc == 3, argv[0] == "./tool", argv[1] == "input.txt", argv[2] == "50"`,
      },
    ],
    realWorldApplication:
      'Every UNIX system utility (`grep`, `wc`, `tar`, `gcc`) parses `argc`/`argv` flags and streams files through buffered `FILE *` handles.',
    questions: [
      {
        id: 'c_l24_q01',
        type: 'mcq',
        difficulty: 'easy',
        prompt: 'What happens to an existing file `"log.txt"` when you open it with `fopen("log.txt", "w")`?',
        options: [
          '`fopen` fails and returns `NULL` because the file already exists',
          'Its existing contents are immediately truncated (wiped to 0 bytes) for fresh writing',
          'New writes are appended harmlessly after existing lines',
          'It opens in read-only mode',
        ],
        correctIndex: 1,
        hint: 'Mode `"w"` truncates! Mode `"a"` appends!',
        explanation: '`"w"` creates the file if missing or truncates an existing file to zero length! Use `"a"` (append) to preserve existing content and write at the end.',
      },
      {
        id: 'c_l24_q02',
        type: 'mcq',
        difficulty: 'easy',
        prompt: 'If a user runs `./compile main.c -o app` in the terminal, what are `argc` and `argv[2]` inside `main(int argc, char *argv[])`?',
        options: [
          'argc = 3, argv[2] = "-o"',
          'argc = 4, argv[2] = "-o"',
          'argc = 4, argv[2] = "app"',
          'argc = 3, argv[2] = "app"',
        ],
        correctIndex: 1,
        hint: 'Count `./compile` as `argv[0]`, `main.c` as `argv[1]`, `-o` as `argv[2]`, and `app` as `argv[3]`!',
        explanation: 'There are 4 tokens total (`argc == 4`): `argv[0]="./compile"`, `argv[1]="main.c"`, `argv[2]="-o"`, and `argv[3]="app"`.',
      },
      {
        id: 'c_l24_q03',
        type: 'find_error',
        difficulty: 'medium',
        prompt: 'Why does this classic beginner loop often print the last line of a file TWICE?',
        codeSnippet: `1: char buf[128];\n2: while (!feof(fp)) {\n3:     fgets(buf, sizeof(buf), fp);\n4:     printf("%s", buf);\n5: }`,
        options: [
          'Line 2 & 3 — `feof(fp)` only becomes true AFTER `fgets` hits EOF and fails, so on the final iteration `fgets` returns `NULL` leaving stale `buf` to print a second time!',
          'Line 1 — `128` is not a power of 10',
          'Line 4 — `printf` rewinds the file cursor',
          '`fgets` automatically closes `fp`',
        ],
        correctIndex: 0,
        hint: '`feof(fp)` reports whether a PAST read hit EOF—it does NOT predict whether the NEXT read will succeed!',
        explanation: 'After reading the last line, `feof(fp)` is still `0`! The loop enters one more time, `fgets` fails returning `NULL` without changing `buf`, and `printf` prints the stale last line again. Always write `while (fgets(buf, sizeof(buf), fp) != NULL)`.',
      },
      {
        id: 'c_l24_q04',
        type: 'true_false',
        difficulty: 'easy',
        prompt: 'Failing to call `fclose(fp)` before a long-running program continues can leak OS file descriptors AND leave buffered output unflushed.',
        correctBoolean: true,
        hint: 'Think about C stdio write buffers and OS open-file limits (`ulimit -n`).',
        explanation: 'True! `fclose(fp)` flushes buffered user-space data to the OS and releases the underlying file descriptor.',
      },
      {
        id: 'c_l24_q05',
        type: 'fill_blank',
        difficulty: 'medium',
        prompt: 'Which `<stdio.h>` function repositions a `FILE *` stream\'s read/write offset (e.g., to `SEEK_SET`, `SEEK_CUR`, or `SEEK_END`)? `____(fp, 0L, SEEK_SET);`',
        acceptedAnswers: ['fseek'],
        caseInsensitive: false,
        hint: 'Starts with `f` followed by `seek`.',
        explanation: '`fseek(fp, offset, origin)` moves the file position indicator to the requested offset.',
      },
      {
        id: 'c_l24_q06',
        type: 'mcq',
        difficulty: 'medium',
        prompt: 'When reading or writing raw binary data (like an image or serialized struct) on Windows & UNIX portably with `fread`/`fwrite`, which `fopen` mode should you use?',
        options: ['"r" and "w"', '"rb" and "wb"', '"txt" and "bin"', '"raw"'],
        correctIndex: 1,
        hint: 'On Windows, text mode translates `\\r\\n` <-> `\\n`, corrupting binary bytes `0x0D 0x0A`!',
        explanation: '`"rb"` and `"wb"` open streams in binary mode, preventing newline translation (`\\r\\n` <-> `\\n`) on Windows.',
      },
      {
        id: 'c_l24_q07',
        type: 'mcq',
        difficulty: 'medium',
        prompt: 'Why do systems engineers prefer `strtol(arg, &endptr, 10)` over `atoi(arg)` when parsing CLI integer arguments?',
        options: [
          '`atoi` cannot parse negative numbers',
          '`strtol` detects non-numeric garbage (`*endptr != \'\\0\'`) and `ERANGE` overflow, whereas `atoi("abc")` silently returns `0` with no error indication',
          '`strtol` does not require `<stdlib.h>`',
          '`atoi` only parses binary base-2 strings',
        ],
        correctIndex: 1,
        hint: 'How can `atoi(s)` distinguish valid input `"0"` from invalid input `"hello"`?',
        explanation: '`atoi("hello")` returns `0` (indistinguishable from `"0"`) and triggers Undefined Behavior on integer overflow! `strtol` reports exact parse position via `endptr` and sets `errno = ERANGE` on overflow.',
      },
      {
        id: 'c_l24_q08',
        type: 'true_false',
        difficulty: 'medium',
        prompt: 'ISO C guarantees that `argv[argc]` is always a `NULL` pointer.',
        correctBoolean: true,
        hint: 'Just like strings end with `\'\\0\'`, the `argv` pointer array ends with `NULL`!',
        explanation: 'True! The C standard guarantees `argv[argc] == NULL`.',
      },
      {
        id: 'c_l24_q09',
        type: 'arrange_code',
        difficulty: 'medium',
        prompt: 'Arrange these lines to safely open `"out.txt"` for appending, write `"OK\\n"`, and close it:',
        blocks: [
          { id: 'fh1', code: 'FILE *fp = fopen("out.txt", "a");' },
          { id: 'fh2', code: 'if (fp == NULL) return 1;' },
          { id: 'fh3', code: 'fprintf(fp, "OK\\n");' },
          { id: 'fh4', code: 'fclose(fp);' },
        ],
        correctOrder: ['fh1', 'fh2', 'fh3', 'fh4'],
        hint: 'Open `"a"`, guard `fp == NULL`, write with `fprintf`, and `fclose(fp)`.',
        explanation: 'Always check `fp == NULL` immediately after `fopen`, perform I/O, and close with `fclose(fp)`.',
      },
      {
        id: 'c_l24_q10',
        type: 'debug_code',
        difficulty: 'hard',
        prompt: 'Fix Line 1 so the main program checks that AT LEAST one user CLI argument (`argv[1]`) was supplied before reading `argv[1]`:',
        codeSnippet: `if (argc < 1) { return 1; }\nprintf("%s\\n", argv[1]);`,
        acceptedFixes: [
          'if (argc < 2) { return 1; }',
          'if (argc <= 1) { return 1; }',
        ],
        hint: 'When NO arguments are supplied, `argc` is already `1` (`argv[0]` is program name) and `argv[1]` is `NULL`! Require `argc < 2`.',
        explanation: 'With zero user arguments, `argc == 1` and `argv[1]` is `NULL`! Checking `if (argc < 2)` guarantees `argv[1]` exists before printing it.',
      },
    ],
  },
];
