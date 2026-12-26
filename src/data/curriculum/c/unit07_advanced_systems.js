/**
 * C PROGRAMMING — UNIT 7: Advanced Pointers, Bitwise Systems & Multi-File Architecture (Advanced)
 * 4 Levels (40 verified interactive exercises):
 * - c_level_25: Pointers to Structures (->) & Function Pointers (qsort callbacks)
 * - c_level_26: Advanced Memory Management (T **, flexible array members, ownership)
 * - c_level_27: Bitwise Programming & Low-Level Manipulation
 * - c_level_28: Multi-File Projects & Modular C Architecture (Unit 7 Assessment)
 */

export const C_UNIT_07_DEF = {
  id: 'c_unit_07',
  languageId: 'c',
  order: 7,
  stage: 'advanced',
  status: 'published',
  title: 'Unit 7: Function Pointers, Bitwise Systems & Modular Architecture',
  description:
    'Master struct arrow indirection, polymorphic C callbacks with function pointers, double-pointer ownership, low-level bitmasking, and multi-file opaque-type engineering.',
  unitBonusXP: 100,
  badge: {
    id: 'badge_c_unit_07',
    name: 'Low-Level Systems Hacker',
    icon: '⚙️',
    tier: 'diamond',
    bonusXP: 100,
    description: 'Master Unit 7: Function Pointers, Bitwise Systems & Modular Architecture.',
  },
};

export const C_UNIT_07_LEVELS = [
  {
    id: 'c_level_25',
    unitId: 'c_unit_07',
    languageId: 'c',
    unitOrder: 1,
    stage: 'advanced',
    status: 'published',
    codingChallengeId: 'c_challenge_16',
    title: 'Pointers to Structures & Function Pointers',
    subtitle: 'The arrow operator (->), self-referential structs, callback signatures, and overflow-safe qsort comparators',
    topic: 'Pointers to Structures & Function Pointers',
    subtopics: ['Arrow Operator (p->field)', 'Self-Referential Structs', 'Function Pointer Syntax int (*fn)(int)', 'qsort Comparators'],
    estimatedMinutes: 18,
    objectives: [
      'Access and mutate struct members efficiently via `ptr->member` (`(*ptr).member`).',
      'Declare and invoke function pointers (`typedef int (*OpFn)(int, int);`) for dispatch tables and callbacks.',
      'Write overflow-safe `qsort` comparator callbacks `(a > b) - (a < b)` instead of `(a - b)`.',
    ],
    concepts: [
      {
        heading: 'Pointers to Structures (`->`)',
        body: 'Passing a large `struct` via `Player *p` avoids copying the entire struct! Because `.` binds tighter than `*`, `*p.xp` parses wrongly as `*(p.xp)` — C provides the arrow operator `p->xp` as clean shorthand for `(*p).xp`.',
        code: `typedef struct Node {
    int data;
    struct Node *next; // Self-referential pointer!
} Node;

void setScore(Node *n, int val) {
    if (n != NULL) n->data = val;
}`,
      },
      {
        heading: 'Function Pointers & `qsort` Callbacks',
        body: 'Compiled functions reside at memory addresses too! `int (*op)(int, int)` declares a pointer to a function taking two `int`s and returning `int` (parentheses around `(*op)` are mandatory; `int *op(int, int)` declares a function returning `int *`!). Standard `<stdlib.h>` `qsort` takes a comparator `int cmp(const void *a, const void *b)`.',
        code: `int cmpInts(const void *pa, const void *pb) {
    int a = *(const int *)pa;
    int b = *(const int *)pb;
    return (a > b) - (a < b); // Overflow-safe: returns -1, 0, or +1!
}`,
      },
    ],
    realWorldApplication:
      'Linux Virtual File System (VFS) `struct file_operations` achieves C polymorphism by storing function pointers (`read`, `write`, `open`, `release`) inside structs!',
    questions: [
      {
        id: 'c_l25_q01',
        type: 'mcq',
        difficulty: 'easy',
        prompt: 'Given `Player *p = &hero;`, which two expressions are 100% equivalent in C?',
        options: [
          'p->xp and *p.xp',
          'p->xp and (*p).xp',
          'p->xp and &p.xp',
          'p->xp and p[xp]',
        ],
        correctIndex: 1,
        hint: '`.` has higher precedence than unary `*`, so parentheses around `(*p)` are required!',
        explanation: '`p->xp` is defined as `(*p).xp`. Writing `*p.xp` parses as `*(p.xp)`, which fails to compile because `p` is a pointer, not a struct.',
      },
      {
        id: 'c_l25_q02',
        type: 'mcq',
        difficulty: 'medium',
        prompt: 'Which declaration defines `fn` as a POINTER to a function taking `(int, int)` and returning `int`?',
        options: [
          'int *fn(int, int);',
          'int (*fn)(int, int);',
          'int &(fn)(int, int);',
          'fn *int(int, int);',
        ],
        correctIndex: 1,
        hint: 'Without parentheses around `(*fn)`, `int *fn(int, int);` is a function prototype returning `int *`!',
        explanation: '`int (*fn)(int, int);` binds `*` to `fn` first, declaring a function pointer.',
      },
      {
        id: 'c_l25_q03',
        type: 'find_error',
        difficulty: 'hard',
        prompt: 'Why is `return (*(const int *)a - *(const int *)b);` inside a `qsort` integer comparator a subtle bug?',
        codeSnippet: `int cmpBad(const void *a, const void *b) {\n    int x = *(const int *)a;\n    int y = *(const int *)b;\n    return x - y;\n}`,
        options: [
          'When `x = INT_MIN` (e.g. `-2000000000`) and `y = 1000000000`, `x - y` triggers signed integer overflow (Undefined Behavior & wrong sort order)!',
          '`qsort` requires returning a `double`',
          '`const void *` cannot be cast to `const int *`',
          '`qsort` sorts in reverse when returning `0`',
        ],
        correctIndex: 0,
        hint: 'What happens when you subtract a large positive `int` from a large negative `int`?',
        explanation: 'Subtraction `x - y` overflows 32-bit `int` on extreme values! `(x > y) - (x < y)` NEVER overflows and cleanly evaluates to `-1`, `0`, or `+1`.',
      },
      {
        id: 'c_l25_q04',
        type: 'predict_output',
        difficulty: 'medium',
        prompt: 'Trace a dispatch table of function pointers: what is printed?',
        codeSnippet: `int add(int a, int b) { return a + b; }\nint sub(int a, int b) { return a - b; }\nint main(void) {\n    int (*ops[2])(int, int) = { add, sub };\n    printf("%d", ops[1](10, 4));\n    return 0;\n}`,
        options: ['14', '6', '40', '1'],
        correctIndex: 1,
        hint: '`ops[1]` selects the second function pointer (`sub`), calling `sub(10, 4)`.',
        explanation: '`ops[1]` points to `sub`, so `ops[1](10, 4)` returns `10 - 4 = 6`.',
      },
      {
        id: 'c_l25_q05',
        type: 'true_false',
        difficulty: 'medium',
        prompt: 'A C `struct Node` cannot contain a `struct Node value;` by value inside itself (infinite size), whereas it CAN contain a pointer `struct Node *next;` (fixed pointer size).',
        correctBoolean: true,
        hint: 'A pointer has a known 8-byte size even before `struct Node` finishes its definition!',
        explanation: 'True! Embedding `struct Node` directly inside itself would have infinite byte size; holding `struct Node *next` uses a fixed-width pointer.',
      },
      {
        id: 'c_l25_q06',
        type: 'fill_blank',
        difficulty: 'easy',
        prompt: 'Use the arrow operator to read field `id` through struct pointer `itemPtr`: `int k = itemPtr____id;`',
        acceptedAnswers: ['->'],
        caseInsensitive: false,
        hint: 'Hyphen followed by greater-than `->`.',
        explanation: '`itemPtr->id` dereferences `itemPtr` and accesses member `id`.',
      },
      {
        id: 'c_l25_q07',
        type: 'mcq',
        difficulty: 'medium',
        prompt: 'How many arguments does standard `<stdlib.h>` `qsort(base, nmemb, size, compar)` take?',
        options: [
          '2 (array and length)',
          '4 (base pointer, element count, byte size per element, comparator function pointer)',
          '3 (array, start index, end index)',
          '5',
        ],
        correctIndex: 1,
        hint: 'Because `qsort` works generically on `void *base`, it needs both count `nmemb` AND `sizeof(elem)`!',
        explanation: '`qsort(void *base, size_t nmemb, size_t size, int (*compar)(const void *, const void *))` takes 4 parameters so it can sort arrays of ANY C data type or struct.',
      },
      {
        id: 'c_l25_q08',
        type: 'predict_output',
        difficulty: 'medium',
        prompt: 'What does mutating a struct via pointer print?',
        codeSnippet: `typedef struct { int hp; } Unit;\nvoid heal(Unit *u, int amt) { u->hp += amt; }\nint main(void) {\n    Unit hero = { 60 };\n    heal(&hero, 25);\n    printf("%d", hero.hp);\n    return 0;\n}`,
        options: ['60', '85', '25', '0'],
        correctIndex: 1,
        hint: '`heal` receives `&hero` and updates `hero.hp` directly via `u->hp += 25`.',
        explanation: 'Passing `&hero` lets `heal` modify `hero.hp` in place from `60` to `85`.',
      },
      {
        id: 'c_l25_q09',
        type: 'arrange_code',
        difficulty: 'hard',
        prompt: 'Arrange these lines to sort `int arr[4] = {9, 2, 7, 4};` in ascending order with `qsort`:',
        blocks: [
          { id: 'fp1', code: 'int cmp(const void *a, const void *b) {\n    int x = *(const int *)a, y = *(const int *)b;\n    return (x > y) - (x < y);\n}' },
          { id: 'fp2', code: 'int main(void) {\n    int arr[4] = {9, 2, 7, 4};' },
          { id: 'fp3', code: '    qsort(arr, 4, sizeof(arr[0]), cmp);' },
          { id: 'fp4', code: '    printf("%d", arr[0]);\n    return 0;\n}' },
        ],
        correctOrder: ['fp1', 'fp2', 'fp3', 'fp4'],
        hint: 'Define `cmp` first, declare `arr` in `main`, invoke `qsort`, and print `arr[0]` (`2`).',
        explanation: '`qsort` invokes callback `cmp` to order `arr` into `{2, 4, 7, 9}`, printing `2`.',
      },
      {
        id: 'c_l25_q10',
        type: 'debug_code',
        difficulty: 'hard',
        prompt: 'Fix Line 1 where `.` was mistakenly used on a struct POINTER `Node *n` instead of the arrow operator:',
        codeSnippet: `void resetNode(Node *n) { n.val = 0; }`,
        acceptedFixes: [
          'void resetNode(Node *n) { n->val = 0; }',
          'void resetNode(Node *n) { (*n).val = 0; }',
        ],
        hint: 'Change `n.val` to `n->val`.',
        explanation: 'Since `n` is a `Node *` pointer, member access uses `n->val = 0;`.',
      },
    ],
  },

  {
    id: 'c_level_26',
    unitId: 'c_unit_07',
    languageId: 'c',
    unitOrder: 2,
    stage: 'advanced',
    status: 'published',
    codingChallengeId: 'c_challenge_18',
    title: 'Advanced Memory Management',
    subtitle: 'Double pointers (T **), C99 flexible array members, memory ownership contracts, and double-free prevention',
    topic: 'Advanced Memory Management',
    subtopics: ['Double Pointers (int ** / Node **)', 'Out-Pointer Allocation', 'Flexible Array Members (FAM)', 'Single-Allocation Struct + Payload'],
    estimatedMinutes: 18,
    objectives: [
      'Modify a caller\'s pointer variable itself (e.g., head pointer or out-allocated buffer) by accepting a double pointer `T **`.',
      'Use C99 Flexible Array Members (`struct Packet { size_t len; uint8_t data[]; };`) for single-allocation cache-friendly payloads.',
      'Design clear ownership transfer & `destroy(&ptr)` functions that free and zero caller pointers automatically.',
    ],
    concepts: [
      {
        heading: 'Why Double Pointers (`T **`) Exist',
        body: 'Because C is pass-by-value, if a function needs to CHANGE WHERE the caller\'s pointer `Node *head` points (or nullify `ptr` after freeing it!), receiving `Node *p` only modifies a local copy of the pointer! Accepting `Node **pp` lets the function write `*pp = newNode;` or `*pp = NULL;` directly into the caller\'s pointer!',
        code: `void safeFree(void **pp) {
    if (pp != NULL && *pp != NULL) {
        free(*pp);
        *pp = NULL; // Nullifies caller's pointer!
    }
}`,
      },
      {
        heading: 'C99 Flexible Array Members (FAM)',
        body: 'Placing an unsized array `char payload[];` as the LAST member of a struct lets you allocate the struct header AND variable-length data in ONE contiguous `malloc(sizeof(Packet) + len)` call—halving heap allocations and eliminating extra pointer indirection!',
        code: `typedef struct {
    size_t len;
    unsigned char payload[]; // C99 Flexible Array Member (0 bytes in sizeof(Packet))
} Packet;

Packet *pkt = malloc(sizeof(*pkt) + n);`,
      },
    ],
    realWorldApplication:
      'High-throughput network message queues, Redis SDS strings, and Linux kernel packet sk_buff structures use single-allocation headers + flexible trailing payloads to avoid heap fragmentation.',
    questions: [
      {
        id: 'c_l26_q01',
        type: 'mcq',
        difficulty: 'medium',
        prompt: 'Why must `pushFront` take `Node **headRef` instead of `Node *head` if it wants to update the caller\'s `head` pointer without returning it?',
        options: [
          'Because structs cannot be returned in C',
          'Because `Node *head` passes the pointer address by value, so reassigning `head = newNode` inside the function only changes the local parameter copy',
          'Because `**` doubles CPU memory bandwidth',
          'Because `malloc` returns `Node **`',
        ],
        correctIndex: 1,
        hint: 'To mutate an `int`, pass `int *`. To mutate a `Node *`, pass `Node **`!',
        explanation: 'Passing `Node **headRef` gives the function the address of the caller\'s `Node *` variable, allowing `*headRef = newNode;` to update it directly.',
      },
      {
        id: 'c_l26_q02',
        type: 'predict_output',
        difficulty: 'medium',
        prompt: 'Trace double-pointer dereferencing `**pp`:',
        codeSnippet: `int val = 7;\nint *p = &val;\nint **pp = &p;\n**pp = 42;\nprintf("%d", val);`,
        options: ['7', '42', '0', 'Compilation Error'],
        correctIndex: 1,
        hint: '`*pp` evaluates to `p` (`&val`), and `**pp` evaluates to `val`!',
        explanation: '`pp` -> `p` -> `val`, so `**pp = 42` writes `42` directly into `val`.',
      },
      {
        id: 'c_l26_q03',
        type: 'mcq',
        difficulty: 'medium',
        prompt: 'In a C99 struct with a Flexible Array Member (`typedef struct { size_t n; int items[]; } Vec;`), how much does `items[]` add to `sizeof(Vec)`?',
        options: [
          '0 bytes (ignoring any trailing alignment padding of the struct header)',
          '8 bytes (size of a pointer)',
          '4 bytes (1 default int)',
          '400 bytes',
        ],
        correctIndex: 0,
        hint: '`items[]` is NOT a separate pointer—it sits directly at the end of the struct header!',
        explanation: 'ISO C99 defines `sizeof(Vec)` as if the flexible array member were omitted (plus any alignment padding), so you allocate `sizeof(Vec) + count * sizeof(int)`.',
      },
      {
        id: 'c_l26_q04',
        type: 'find_error',
        difficulty: 'hard',
        prompt: 'Why does `allocBuf(buf, 32)` leave `buf` as `NULL` back in `main()` (AND leak 32 bytes)?',
        codeSnippet: `1: void allocBuf(char *p, size_t n) { p = malloc(n); }\n2: int main(void) {\n3:     char *buf = NULL;\n4:     allocBuf(buf, 32);\n5:     return 0;\n6: }`,
        options: [
          'Line 1 & 4 — `p` is only a local copy of `buf` (`char *`); `allocBuf` must accept `char **p` and assign `*p = malloc(n);`',
          'Line 3 — `buf` cannot start at `NULL`',
          'Line 1 — `size_t` cannot be passed by value',
          'There is no bug',
        ],
        correctIndex: 0,
        hint: 'When `allocBuf` writes `p = malloc(32)`, does `buf` in `main()` change?',
        explanation: '`p` receives a copy of `NULL`, overwrites its own local variable `p` with the heap address, and loses that address on return—leaving `buf == NULL` and leaking 32 bytes!',
      },
      {
        id: 'c_l26_q05',
        type: 'true_false',
        difficulty: 'medium',
        prompt: 'Calling `free(p)` twice on the exact same non-NULL heap address without an intervening reallocation ("double-free") causes Undefined Behavior and heap corruption.',
        correctBoolean: true,
        hint: 'Double-free corrupts allocator freelists and is an infamous C security vulnerability (CWE-415).',
        explanation: 'True! Freeing an already-freed non-NULL pointer corrupts the allocator\'s internal metadata. Setting `p = NULL` immediately after `free(p)` turns any accidental second `free(p)` into a safe no-op.',
      },
      {
        id: 'c_l26_q06',
        type: 'fill_blank',
        difficulty: 'medium',
        prompt: 'To allocate a `Vec` header plus `k` integers for its flexible array member `int data[];`, complete: `Vec *v = malloc(sizeof(*v) + k * ____(int));`',
        acceptedAnswers: ['sizeof'],
        caseInsensitive: false,
        hint: 'Multiply element count `k` by the byte size of `int`.',
        explanation: '`sizeof(*v) + k * sizeof(int)` reserves space for both the struct header and `k` trailing `int` elements in one contiguous block.',
      },
      {
        id: 'c_l26_q07',
        type: 'mcq',
        difficulty: 'hard',
        prompt: 'If you allocate a dynamic 2D jagged array using `int **mat = malloc(rows * sizeof(*mat));` plus a loop calling `mat[r] = malloc(cols * sizeof(*mat[r]));`, how must you free it without leaking?',
        options: [
          'Call `free(mat);` once—C recursively frees inner pointers automatically',
          'First `free(mat[r])` for every row `0..rows-1`, and THEN call `free(mat)` last',
          'Call `free(mat)` first, and then loop over `mat[r]` to free each row',
          'Use `realloc(mat, 0)` only',
        ],
        correctIndex: 1,
        hint: 'If you `free(mat)` first, reading `mat[r]` afterward is Use-After-Free!',
        explanation: 'C `free()` is NEVER recursive! Free every child `mat[r]` allocation first while `mat` is still valid, then `free(mat)` last.',
      },
      {
        id: 'c_l26_q08',
        type: 'true_false',
        difficulty: 'medium',
        prompt: 'A single flat contiguous 1D heap block `int *grid = malloc(rows * cols * sizeof(*grid));` accessed as `grid[r * cols + c]` uses fewer allocations and has better CPU cache locality than an `int **` array of pointers.',
        correctBoolean: true,
        hint: '1 allocation with zero pointer chasing vs `rows + 1` scattered heap allocations!',
        explanation: 'True! Flattening a 2D matrix into `rows * cols` contiguous elements requires one `malloc`, one `free`, and maximizes spatial CPU cache prefetching.',
      },
      {
        id: 'c_l26_q09',
        type: 'arrange_code',
        difficulty: 'hard',
        prompt: 'Arrange `destroyIntBuf(int **pp)` so it frees the caller\'s buffer safely and sets the caller\'s pointer to `NULL`:',
        blocks: [
          { id: 'am1', code: 'void destroyIntBuf(int **pp) {' },
          { id: 'am2', code: '    if (pp == NULL || *pp == NULL) return;' },
          { id: 'am3', code: '    free(*pp);' },
          { id: 'am4', code: '    *pp = NULL;\n}' },
        ],
        correctOrder: ['am1', 'am2', 'am3', 'am4'],
        hint: 'Guard NULL pointers first, `free(*pp)`, then zero `*pp = NULL`.',
        explanation: 'Guarding `pp` and `*pp`, calling `free(*pp)`, and setting `*pp = NULL` eliminates dangling pointers and double-frees.',
      },
      {
        id: 'c_l26_q10',
        type: 'debug_code',
        difficulty: 'hard',
        prompt: 'Fix Line 2 where `free(mat)` was called BEFORE freeing `mat[0]`, causing a Use-After-Free on Line 3 — swap Line 2 so `mat[0]` is freed first! (Rewrite Line 2 as freeing `mat[0]`):',
        codeSnippet: `// Line 1: mat has 1 allocated row mat[0]\nfree(mat);\nfree(mat); // Line 3 should be free(mat) after mat[0]`,
        acceptedFixes: ['free(mat[0]);'],
        hint: 'Free the child row `free(mat[0]);` on Line 2 before `free(mat);` on Line 3!',
        explanation: 'Child allocations (`free(mat[0]);`) must always be released before freeing the outer pointer array (`free(mat);`).',
      },
    ],
  },

  {
    id: 'c_level_27',
    unitId: 'c_unit_07',
    languageId: 'c',
    unitOrder: 3,
    stage: 'advanced',
    status: 'published',
    codingChallengeId: 'c_challenge_19',
    title: 'Bitwise Programming & Low-Level Manipulation',
    subtitle: '&, |, ^, ~, <<, >>, bitmasks, setting/clearing/toggling flags, and power-of-two bit tricks',
    topic: 'Bitwise Programming',
    subtopics: ['Bitwise AND/OR/XOR/NOT', 'Setting, Clearing & Toggling Bits', 'Unsigned Left/Right Shifts', 'n & (n - 1) Bit Trick'],
    estimatedMinutes: 18,
    objectives: [
      'Manipulate individual hardware/permission flags using `|` (set), `& ~` (clear), `^` (toggle), and `&` (test).',
      'Always use `unsigned` types (`uint32_t`, `1U << k`) for bitwise shifts to avoid signed-overflow Undefined Behavior.',
      'Apply classic `O(1)` bit idioms like `(n > 0) && ((n & (n - 1)) == 0)` to test powers of two.',
    ],
    concepts: [
      {
        heading: 'Core Bitmask Idioms (Memorize These 4!)',
        body: 'Using unsigned mask `(1U << k)` for bit position `k` (0-indexed from LSB): (1) SET bit `k`: `flags |= (1U << k);` (2) CLEAR bit `k`: `flags &= ~(1U << k);` (3) TOGGLE bit `k`: `flags ^= (1U << k);` (4) TEST bit `k`: `if (flags & (1U << k))`. Always use `1U` (`unsigned`), because `1 << 31` on a 32-bit signed `int` is Undefined Behavior!',
        code: `#include <stdint.h>
uint32_t perms = 0;
perms |= (1U << 2);   // Set bit 2 (value 4)
perms ^= (1U << 0);   // Toggle bit 0 (value +1 -> 5)
perms &= ~(1U << 2);  // Clear bit 2 (back to 1)`,
      },
      {
        heading: 'XOR Properties & `n & (n - 1)`',
        body: 'XOR (`^`) satisfies `x ^ x == 0` and `x ^ 0 == x` (great for finding a single unpaired element in `O(n)` time and `O(1)` space!). Subtracting 1 from `n` flips its lowest set `1` bit and trailing zeros, so `n & (n - 1)` CLEARS the lowest set bit! A positive integer `n` is a power of 2 iff `(n & (n - 1)) == 0`!',
        code: `int isPowerOfTwo(unsigned int n) {
    return (n != 0) && ((n & (n - 1)) == 0);
}`,
      },
    ],
    realWorldApplication:
      'Embedded GPIO control registers, UNIX file permission masks (`0755`), TCP header flags (`SYN | ACK`), cryptography, and compression codecs operate directly on bits.',
    questions: [
      {
        id: 'c_l27_q01',
        type: 'predict_output',
        difficulty: 'easy',
        prompt: 'Evaluate bitwise AND, OR, and XOR on `5` (`0101` binary) and `3` (`0011` binary):',
        codeSnippet: `unsigned int a = 5, b = 3;\nprintf("%u %u %u", a & b, a | b, a ^ b);`,
        options: ['1 7 6', '1 8 6', '0 7 6', '1 7 7'],
        correctIndex: 0,
        hint: '`0101 & 0011 = 0001 (1)`; `0101 | 0011 = 0111 (7)`; `0101 ^ 0011 = 0110 (6)`.',
        explanation: 'Bit-by-bit: `5 & 3 = 1`, `5 | 3 = 7`, and `5 ^ 3 = 6`.',
      },
      {
        id: 'c_l27_q02',
        type: 'mcq',
        difficulty: 'medium',
        prompt: 'Which C expression CLEARS bit `k` (forces bit `k` to `0`) in `unsigned int reg` while leaving all other bits unchanged?',
        options: [
          'reg |= (1U << k);',
          'reg &= ~(1U << k);',
          'reg ^= (1U << k);',
          'reg &= (1U << k);',
        ],
        correctIndex: 1,
        hint: '`~(1U << k)` produces a mask with `0` at bit `k` and `1`s everywhere else!',
        explanation: '`reg &= ~(1U << k);` ANDs bit `k` with `0` (clearing it) and ANDs all other bits with `1` (preserving them).',
      },
      {
        id: 'c_l27_q03',
        type: 'predict_output',
        difficulty: 'medium',
        prompt: 'What does left-shifting `3U << 3` output?',
        codeSnippet: `printf("%u", 3U << 3);`,
        options: ['9', '24', '27', '6'],
        correctIndex: 1,
        hint: 'Left-shifting by `k` (without overflow) multiplies by `2^k` (`3 * 8`)!',
        explanation: '`3U << 3` multiplies `3` by `2^3 = 8`, printing `24`.',
      },
      {
        id: 'c_l27_q04',
        type: 'find_error',
        difficulty: 'hard',
        prompt: 'Operator precedence trap! Why does `if (flags & MASK == 0)` misbehave in C?',
        codeSnippet: `unsigned int flags = 4, MASK = 4;\nif (flags & MASK == 0) {\n    printf("Not set!");\n}`,
        options: [
          '`==` has HIGHER precedence than bitwise `&`, so it parses as `flags & (MASK == 0)` -> `4 & 0` -> `0`! Always write `((flags & MASK) == 0)`',
          'Bitwise `&` is forbidden inside `if`',
          '`unsigned int` cannot be compared to `0`',
          'There is no bug',
        ],
        correctIndex: 0,
        hint: 'Historically, C gave `==` and `!=` higher precedence than `&`, `^`, and `|`!',
        explanation: 'In C precedence rules, `==` binds tighter than `&`! Thus `flags & MASK == 0` evaluates `MASK == 0` first. Always parenthesize bitmask tests: `if ((flags & MASK) == 0)`.',
      },
      {
        id: 'c_l27_q05',
        type: 'mcq',
        difficulty: 'medium',
        prompt: 'What does the expression `n & (n - 1)` do to a positive unsigned integer `n`?',
        options: [
          'Doubles `n`',
          'Clears (sets to 0) the lowest set `1` bit of `n`',
          'Inverts every bit of `n`',
          'Always evaluates to 1',
        ],
        correctIndex: 1,
        hint: 'Try `n = 12` (`1100`): `n - 1 = 11` (`1011`), and `1100 & 1011 = 1000` (`8`)!',
        explanation: 'Brian Kernighan\'s bit trick: `n & (n - 1)` clears the rightmost set `1` bit in `O(1)` time (and equals `0` iff `n` is a power of 2!).',
      },
      {
        id: 'c_l27_q06',
        type: 'true_false',
        difficulty: 'hard',
        prompt: 'Shifting by a negative count or by an amount `>=` the bit-width of the type (e.g., `1U << 32` on a 32-bit `unsigned int`) is Undefined Behavior in ISO C.',
        correctBoolean: true,
        hint: 'x86 `SHL` masks shift counts mod 32, so ISO C marks shifting by `>= width` as Undefined Behavior!',
        explanation: 'True! Shifting by `< 0` or `>= width_in_bits` is Undefined Behavior in C. Use `1ULL << 32` (64-bit `unsigned long long`) when shifting beyond 31 bits.',
      },
      {
        id: 'c_l27_q07',
        type: 'fill_blank',
        difficulty: 'easy',
        prompt: 'Which single-character C bitwise operator TOGGLES (flips) bits where the mask has `1`s? `flags ____= (1U << 3);`',
        acceptedAnswers: ['^'],
        caseInsensitive: false,
        hint: 'Bitwise exclusive-OR (caret symbol).',
        explanation: 'XOR (`^`) flips any bit paired with `1` (`0 ^ 1 = 1`, `1 ^ 1 = 0`) and preserves bits paired with `0`.',
      },
      {
        id: 'c_l27_q08',
        type: 'predict_output',
        difficulty: 'medium',
        prompt: 'Since `x ^ x == 0` and `x ^ 0 == x`, what does this XOR loop print?',
        codeSnippet: `int a[5] = {4, 9, 4, 7, 9};\nint ans = 0;\nfor (int i = 0; i < 5; i++) ans ^= a[i];\nprintf("%d", ans);`,
        options: ['0', '7', '4', '9'],
        correctIndex: 1,
        hint: 'Pairs `4 ^ 4` and `9 ^ 9` cancel out to `0`, leaving the unique element!',
        explanation: 'XOR is commutative and associative: `(4 ^ 4) ^ (9 ^ 9) ^ 7 = 0 ^ 0 ^ 7 = 7`.',
      },
      {
        id: 'c_l27_q09',
        type: 'arrange_code',
        difficulty: 'medium',
        prompt: 'Arrange Brian Kernighan\'s `popcount` function to count how many `1` bits are set in `unsigned int n`:',
        blocks: [
          { id: 'bw1', code: 'int countSetBits(unsigned int n) {' },
          { id: 'bw2', code: '    int count = 0;' },
          { id: 'bw3', code: '    while (n != 0) {\n        n &= (n - 1);\n        count++;\n    }' },
          { id: 'bw4', code: '    return count;\n}' },
        ],
        correctOrder: ['bw1', 'bw2', 'bw3', 'bw4'],
        hint: 'Each `n &= (n - 1)` strips one `1` bit until `n` becomes `0`.',
        explanation: 'Looping `n &= (n - 1)` runs in `O(set_bits)` iterations rather than scanning all 32 bits.',
      },
      {
        id: 'c_l27_q10',
        type: 'debug_code',
        difficulty: 'hard',
        prompt: 'Fix Line 1 where logical NOT `!` was accidentally used instead of bitwise NOT `~` when clearing bit 2 of `mask`:',
        codeSnippet: `mask &= !(1U << 2);`,
        acceptedFixes: ['mask &= ~(1U << 2);'],
        hint: '`!(1U << 2)` evaluates to boolean `0`, zeroing out the entire `mask`! Use bitwise complement `~`.',
        explanation: 'Logical `!4` equals `0`, erasing every bit in `mask`! Bitwise `~(1U << 2)` inverts all bits (`0xFFFFFFFB`), clearing only bit 2.',
      },
    ],
  },

  {
    id: 'c_level_28',
    unitId: 'c_unit_07',
    languageId: 'c',
    unitOrder: 4,
    stage: 'advanced',
    status: 'published',
    isUnitAssessment: true,
    codingChallengeId: 'c_challenge_19',
    title: 'Multi-File Projects & Modular C Architecture (Unit 7 Assessment)',
    subtitle: 'Translation units, opaque pointers (encapsulation in C), header contracts, linkers, and Makefiles',
    topic: 'Multi-File Projects & Modular Programming',
    subtopics: ['Translation Units (.c -> .o)', 'Opaque Pointer Handle Pattern', 'Linker Symbol Errors', 'Incremental Makefiles'],
    estimatedMinutes: 17,
    objectives: [
      'Architect clean multi-file C modules with public `.h` interfaces and private `.c` implementations.',
      'Hide private struct fields completely using C\'s Opaque Pointer pattern (`typedef struct Engine Engine;` in `.h`, `struct Engine { ... };` in `.c`).',
      'Diagnose compile-time errors vs linker errors (`undefined reference`, `multiple definition`).',
    ],
    concepts: [
      {
        heading: 'Information Hiding in C: The Opaque Pointer Pattern',
        body: 'How does `FILE *` in `<stdio.h>` hide internal OS buffer fields so users can\'t corrupt them? Forward-declare `typedef struct Stack Stack;` in `stack.h` WITHOUT revealing the struct body, expose functions taking `Stack *`, and place the actual `struct Stack { ... };` definition privately inside `stack.c`!',
        code: `/* stack.h — Public Interface */
#ifndef STACK_H
#define STACK_H
typedef struct Stack Stack; // Incomplete / opaque type!
Stack *stackCreate(int cap);
void stackDestroy(Stack **s);
#endif`,
      },
      {
        heading: 'Translation Units, Linking & Incremental Builds',
        body: 'Each `.c` file (plus its `#include`d headers) compiles independently into an `.o` object file. Only modified `.c` files need recompilation (`make`), and the linker resolves cross-file function calls into the final executable.',
        code: `# Makefile rule example:
app: main.o stack.o
\tgcc main.o stack.o -o app`,
      },
    ],
    realWorldApplication:
      'Production C codebases like SQLite, cURL, OpenSSL, and Git separate hundreds of translation units behind opaque handle pointers so internal struct layouts can evolve without breaking ABI compatibility.',
    questions: [
      {
        id: 'c_l28_q01',
        type: 'mcq',
        difficulty: 'easy',
        prompt: 'What is a "translation unit" in C?',
        options: [
          'A single line of assembly code',
          'A single `.c` source file together with all headers expanded into it by the preprocessor',
          'An entire GitHub repository',
          'A runtime thread',
        ],
        correctIndex: 1,
        hint: 'GCC compiles one translation unit at a time into one `.o` object file.',
        explanation: 'A translation unit is the preprocessed output of one `.c` file plus everything recursively `#include`d into it.',
      },
      {
        id: 'c_l28_q02',
        type: 'mcq',
        difficulty: 'medium',
        prompt: 'If `main.c` includes `"engine.h"` and calls `engineStart()`, and you compile with `gcc main.c -o app` WITHOUT passing `engine.c` or `engine.o`, which stage fails?',
        options: [
          'The Preprocessor (`#include` fails)',
          'The Linker (`undefined reference to engineStart`)',
          'The Lexer (syntax error)',
          'Runtime Segmentation Fault after starting `main()`',
        ],
        correctIndex: 1,
        hint: '`main.c` compiled fine because `"engine.h"` had the prototype, so `main.o` has an unresolved symbol!',
        explanation: 'The compiler succeeded using the prototype in `engine.h`, then the Linker failed with `undefined reference to engineStart` because `engine.o` was omitted.',
      },
      {
        id: 'c_l28_q03',
        type: 'mcq',
        difficulty: 'medium',
        prompt: 'In the Opaque Pointer pattern (`typedef struct Db Db;` in `db.h`, full `struct Db { ... };` only in `db.c`), what CAN `main.c` do with `Db`?',
        options: [
          'Declare `Db localDb;` by value on `main`\'s stack',
          'Hold and pass `Db *` pointers to `dbOpen()` / `dbQuery()`, while being prevented at compile time from accessing `db->secretKey` directly',
          'Compute `sizeof(Db)` inside `main.c`',
          'Access `db->fields` without calling `db.h` functions',
        ],
        correctIndex: 1,
        hint: 'In `main.c`, `Db` is an incomplete type (`sizeof(Db)` is unknown, whereas `sizeof(Db *)` is 8 bytes!).',
        explanation: 'Because `struct Db` is incomplete in `main.c`, callers can only hold `Db *` pointers and use public API functions, achieving true data encapsulation in C!',
      },
      {
        id: 'c_l28_q04',
        type: 'true_false',
        difficulty: 'easy',
        prompt: 'Each `.c` implementation file (`stack.c`) should `#include` its own header (`#include "stack.h"`) so the compiler verifies that its definitions match its public prototypes.',
        correctBoolean: true,
        hint: 'What if `stack.h` says `int pop(Stack *)` and `stack.c` accidentally defines `void pop(Stack *)`?',
        explanation: 'True! Including `"stack.h"` inside `stack.c` ensures the compiler immediately catches any signature mismatch between public declarations and definitions.',
      },
      {
        id: 'c_l28_q05',
        type: 'find_error',
        difficulty: 'medium',
        prompt: 'Both `main.c` and `network.c` include `globals.h` below, and linking `gcc main.o network.o` fails with `multiple definition of requestCount`. Why?',
        codeSnippet: `/* globals.h */\n#ifndef GLOBALS_H\n#define GLOBALS_H\nint requestCount = 0;\n#endif`,
        options: [
          '`int requestCount = 0;` in the header defines storage in BOTH `main.o` and `network.o`! Declare `extern int requestCount;` in `.h` and define `int requestCount = 0;` in ONE `.c` file',
          'Include guards do not work with uppercase letters',
          'Global ints cannot be initialized to `0`',
          '`network.o` must be compiled before `main.o`',
        ],
        correctIndex: 0,
        hint: 'Include guards only run per translation unit—`main.o` and `network.o` each get their own `requestCount` symbol!',
        explanation: 'Headers must declare globals with `extern int requestCount;` and place the single storage definition `int requestCount = 0;` in one `.c` file.',
      },
      {
        id: 'c_l28_q06',
        type: 'fill_blank',
        difficulty: 'medium',
        prompt: 'Mark a private helper function inside `parser.c` so its symbol is hidden from the linker and other `.c` files: `____ int parseHelper(const char *s) { ... }`',
        acceptedAnswers: ['static'],
        caseInsensitive: false,
        hint: 'Gives internal linkage at file scope.',
        explanation: 'Prefixing internal helper functions with `static` keeps them private to `parser.c` and prevents linker name collisions.',
      },
      {
        id: 'c_l28_q07',
        type: 'mcq',
        difficulty: 'medium',
        prompt: 'What is the primary build-time advantage of compiling `.c` files into individual `.o` object files via `make` / `CMake`?',
        options: [
          'It makes the final executable 10x smaller',
          'Incremental compilation: editing 1 of 200 `.c` files recompiles ONLY that 1 `.c` file before relinking',
          'It removes the need for header files',
          'It converts C into Python',
        ],
        correctIndex: 1,
        hint: 'Imagine editing 1 line in the Linux kernel (~30,000 `.c` files)!',
        explanation: 'Separate compilation lets build systems rebuild only `.o` targets whose `.c` or `.h` dependencies changed.',
      },
      {
        id: 'c_l28_q08',
        type: 'true_false',
        difficulty: 'medium',
        prompt: 'In GCC/Clang, if your program includes `<math.h>` and calls `sqrt(x)` on Linux, you often pass `-lm` at link time to link the standard math library `libm`.',
        correctBoolean: true,
        hint: '`-l<name>` links `lib<name>.so` / `lib<name>.a` (e.g., `-lm` -> `libm`).',
        explanation: 'True! Historically on UNIX/Linux toolchains, `<math.h>` provides prototypes while `-lm` links the `libm` math implementation.',
      },
      {
        id: 'c_l28_q09',
        type: 'arrange_code',
        difficulty: 'medium',
        prompt: 'Arrange these terminal commands to separately compile `main.c` and `vec.c` into object files and link them into `app`:',
        blocks: [
          { id: 'mf1', code: 'gcc -std=c11 -Wall -c vec.c -o vec.o' },
          { id: 'mf2', code: 'gcc -std=c11 -Wall -c main.c -o main.o' },
          { id: 'mf3', code: 'gcc main.o vec.o -o app' },
        ],
        correctOrder: ['mf1', 'mf2', 'mf3'],
        hint: 'Compile `vec.c` to `vec.o`, compile `main.c` to `main.o`, and link `main.o vec.o` into `app` last.',
        explanation: 'Both `.o` object files must be compiled (`-c`) before the final linking command produces `app`.',
      },
      {
        id: 'c_l28_q10',
        type: 'debug_code',
        difficulty: 'hard',
        prompt: 'Fix Line 1 in `config.h` so `maxThreads` is only DECLARED (not defined) in the header file:',
        codeSnippet: `int maxThreads;`,
        acceptedFixes: ['extern int maxThreads;'],
        hint: 'Prepend the external linkage declaration keyword `extern`.',
        explanation: '`extern int maxThreads;` declares the global in the header without emitting duplicate tentative definitions across translation units (which became a hard linker error by default in GCC 10+ `-fno-common`!).',
      },
    ],
  },
];
