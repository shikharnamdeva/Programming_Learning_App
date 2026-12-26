/**
 * C PROGRAMMING — UNIT 8: Data Structures in C (Advanced)
 * 3 Levels (30 verified interactive exercises):
 * - c_level_29: Linked Lists (Singly & Doubly Linked, dynamic nodes, safe deletion, cycle detection)
 * - c_level_30: Stacks & Queues (LIFO stacks, circular ring-buffer FIFO queues)
 * - c_level_31: Trees, Binary Search Trees & Graph Representations (Unit 8 Assessment)
 */

export const C_UNIT_08_DEF = {
  id: 'c_unit_08',
  languageId: 'c',
  order: 8,
  stage: 'advanced',
  status: 'published',
  title: 'Unit 8: Classic Data Structures in C',
  description:
    'Implement pointer-linked and array-backed data structures from scratch in C: singly/doubly linked lists, LIFO stacks, circular FIFO queues, binary search trees, and graph adjacency lists.',
  unitBonusXP: 100,
  badge: {
    id: 'badge_c_unit_08',
    name: 'Data Structures Architect',
    icon: '🌲',
    tier: 'diamond',
    bonusXP: 110,
    description: 'Master Unit 8: Classic Data Structures in C.',
  },
};

export const C_UNIT_08_LEVELS = [
  {
    id: 'c_level_29',
    unitId: 'c_unit_08',
    languageId: 'c',
    unitOrder: 1,
    stage: 'advanced',
    status: 'published',
    codingChallengeId: 'c_challenge_20',
    title: 'Linked Lists (Singly & Doubly Linked)',
    subtitle: 'Dynamic node allocation, O(1) head insertion, pointer-order preservation, list freeing, and Floyd cycle detection',
    topic: 'Linked Lists',
    subtopics: ['Node Struct & O(1) Prepend', 'Pointer Order Before Overwrite', 'Safe Full-List Free Loop', 'Floyd Tortoise & Hare Cycle Check'],
    estimatedMinutes: 19,
    objectives: [
      'Insert and delete nodes in singly and doubly linked lists without losing the rest of the chain.',
      'Free an entire linked list safely by saving `Node *next = cur->next;` BEFORE calling `free(cur)`.',
      'Compare linked lists (`O(1)` head insert, `O(n)` random access) against dynamic arrays (`O(1)` random access, better cache locality).',
    ],
    concepts: [
      {
        heading: 'Golden Rule of Linked-List Pointer Updates',
        body: 'Always wire the NEW node\'s `next` pointer (`newNode->next = head;`) BEFORE updating `head = newNode;`! Similarly, when freeing a list, ALWAYS save `Node *next = cur->next;` BEFORE calling `free(cur);`—reading `cur->next` after `free(cur)` is Use-After-Free!',
        code: `Node *pushFront(Node *head, int val) {
    Node *n = malloc(sizeof(*n));
    if (!n) return head;
    n->val = val;
    n->next = head; // Wire new node to old head FIRST!
    return n;       // New node becomes the new head
}`,
      },
      {
        heading: 'Reversing a List & Floyd\'s Cycle Detection',
        body: 'Three-pointer iterative reversal (`prev = NULL, cur = head, next`) reverses a list in `O(n)` time and `O(1)` extra space. Floyd\'s Tortoise-and-Hare (`slow = slow->next; fast = fast->next->next;`) detects cycles in `O(n)` time and `O(1)` memory!',
        code: `void freeList(Node *head) {
    while (head != NULL) {
        Node *next = head->next;
        free(head);
        head = next;
    }
}`,
      },
    ],
    realWorldApplication:
      'OS kernel scheduler runqueues, memory allocator free-lists, and hash-table collision chains use intrusive doubly and singly linked lists.',
    questions: [
      {
        id: 'c_l29_q01',
        type: 'mcq',
        difficulty: 'easy',
        prompt: 'What is the worst-case time complexity to access the `k`-th element (`0 <= k < n`) in a singly linked list vs. a contiguous C array?',
        options: [
          'Linked List: O(1) | Array: O(n)',
          'Linked List: O(n) | Array: O(1)',
          'Both are O(1)',
          'Both are O(log n)',
        ],
        correctIndex: 1,
        hint: 'Linked nodes are scattered across the heap, so you must follow `next` pointers one by one!',
        explanation: 'A linked list lacks contiguous indexing so reaching index `k` takes `O(k)` (`O(n)`) pointer hops, whereas an array computes `base + k` in `O(1)`.',
      },
      {
        id: 'c_l29_q02',
        type: 'find_error',
        difficulty: 'medium',
        prompt: 'Spot the catastrophic pointer-order bug when inserting `newNode` at the head of a non-empty list:',
        codeSnippet: `1: head = newNode;\n2: newNode->next = head;`,
        options: [
          'Line 1 overwrites `head` FIRST, losing the entire existing list and making `newNode->next` point to `newNode` itself (a 1-node infinite cycle)!',
          '`newNode` cannot be assigned to `head`',
          'Linked lists cannot insert at the front',
          'There is no bug',
        ],
        correctIndex: 0,
        hint: 'Trace what `head` holds on Line 2 after Line 1 overwrote it!',
        explanation: 'Overwriting `head = newNode;` first orphans the old list (memory leak) AND sets `newNode->next = newNode` (self-loop!). Always set `newNode->next = head;` BEFORE `head = newNode;`.',
      },
      {
        id: 'c_l29_q03',
        type: 'find_error',
        difficulty: 'medium',
        prompt: 'Why is this list-freeing loop a Use-After-Free bug?',
        codeSnippet: `for (Node *cur = head; cur != NULL; cur = cur->next) {\n    free(cur);\n}`,
        options: [
          'The `for` update clause evaluates `cur = cur->next` AFTER `free(cur)` has already freed `cur`!',
          '`for` loops cannot use pointers',
          '`cur != NULL` should be `cur == NULL`',
          '`free` only works on arrays',
        ],
        correctIndex: 0,
        hint: 'When does `cur = cur->next` run in a `for` loop? Right after the loop body (`free(cur)`)!',
        explanation: 'After `free(cur)` executes in the body, `cur = cur->next` reads memory from the just-freed struct! Save `Node *next = cur->next;` BEFORE calling `free(cur)`.',
      },
      {
        id: 'c_l29_q04',
        type: 'mcq',
        difficulty: 'medium',
        prompt: 'How does Floyd\'s Tortoise-and-Hare algorithm detect a cycle in a singly linked list using `O(1)` extra memory?',
        options: [
          'It sorts the node values first',
          'It advances `slow` by 1 node and `fast` by 2 nodes per step; if `fast` ever meets `slow`, a cycle exists (if `fast` hits `NULL`, no cycle)',
          'It counts up to 10 nodes and stops',
          'It calls `sizeof` on the head pointer',
        ],
        correctIndex: 1,
        hint: 'On a circular track, a runner moving at 2x speed always laps a runner moving at 1x speed!',
        explanation: 'With `slow` moving 1 step and `fast` moving 2 steps (guarding `fast != NULL && fast->next != NULL`), `fast` catches `slow` inside any cycle in `O(n)` steps and `O(1)` space.',
      },
      {
        id: 'c_l29_q05',
        type: 'true_false',
        difficulty: 'medium',
        prompt: 'In a doubly linked list (`prev` and `next` pointers), deleting a known node pointer `Node *target` takes `O(1)` time without needing a linear search for its predecessor.',
        correctBoolean: true,
        hint: '`target->prev` already gives direct `O(1)` access to the previous node!',
        explanation: 'True! Unlike a singly linked list (where finding the node before `target` takes `O(n)`), a doubly linked node rewires `target->prev->next` and `target->next->prev` in `O(1)`.',
      },
      {
        id: 'c_l29_q06',
        type: 'fill_blank',
        difficulty: 'easy',
        prompt: 'In a non-circular singly linked list, what sentinel pointer value marks the `next` field of the final tail node? `tail->next = ____;`',
        acceptedAnswers: ['NULL', '0'],
        caseInsensitive: false,
        hint: 'Standard C null pointer macro.',
        explanation: 'The tail node\'s `next` pointer is set to `NULL` to mark the end of the list.',
      },
      {
        id: 'c_l29_q07',
        type: 'predict_output',
        difficulty: 'medium',
        prompt: 'If you push `10`, then `20`, then `30` onto the FRONT (head) of an initially `NULL` list, what order do values print when traversing from `head`?',
        codeSnippet: `Node *head = NULL;\nhead = pushFront(head, 10);\nhead = pushFront(head, 20);\nhead = pushFront(head, 30);\n// Traverse head -> NULL printing val:`,
        options: ['10 20 30', '30 20 10', '20 10 30', '30 10 20'],
        correctIndex: 1,
        hint: 'Each `pushFront` places the newest element at the front (LIFO order)!',
        explanation: '`10` becomes `[10]`, then `[20 -> 10]`, then `[30 -> 20 -> 10]`, printing `30 20 10`.',
      },
      {
        id: 'c_l29_q08',
        type: 'arrange_code',
        difficulty: 'hard',
        prompt: 'Arrange the iterative 3-pointer linked-list reversal loop (`reverseList(Node *head)`):',
        blocks: [
          { id: 'll1', code: 'Node *prev = NULL, *cur = head;' },
          { id: 'll2', code: 'while (cur != NULL) {\n    Node *next = cur->next;' },
          { id: 'll3', code: '    cur->next = prev;\n    prev = cur;\n    cur = next;\n}' },
          { id: 'll4', code: 'return prev;' },
        ],
        correctOrder: ['ll1', 'll2', 'll3', 'll4'],
        hint: 'Save `next = cur->next`, flip `cur->next = prev`, advance `prev = cur` and `cur = next`, finally `return prev` (the new head).',
        explanation: 'Classic `O(n)` time, `O(1)` space reversal: `prev` trails `cur` and becomes the new head once `cur` reaches `NULL`.',
      },
      {
        id: 'c_l29_q09',
        type: 'mcq',
        difficulty: 'medium',
        prompt: 'Maintaining BOTH `head` and `tail` pointers on a singly linked list improves `pushBack` (append at end) from `O(n)` to what time complexity?',
        options: ['O(log n)', 'O(1)', 'O(n^2)', 'O(n log n)'],
        correctIndex: 1,
        hint: 'With a `tail` pointer, you don\'t have to walk from `head` to find the end!',
        explanation: 'Keeping a `tail` pointer allows appending `tail->next = newNode; tail = newNode;` directly in `O(1)` time.',
      },
      {
        id: 'c_l29_q10',
        type: 'debug_code',
        difficulty: 'hard',
        prompt: 'Fix the crash guard on Line 1 of Floyd\'s cycle check so `fast->next->next` never dereferences a `NULL` `fast->next`:',
        codeSnippet: `while (fast != NULL) { slow = slow->next; fast = fast->next->next; }`,
        acceptedFixes: [
          'while (fast != NULL && fast->next != NULL) { slow = slow->next; fast = fast->next->next; }',
        ],
        hint: 'Check BOTH `fast != NULL` AND `fast->next != NULL` in the `while` condition!',
        explanation: 'On an odd-length non-cyclic list, `fast` reaches the last node where `fast != NULL` is true while `fast->next` is `NULL`! Guarding `fast != NULL && fast->next != NULL` prevents a NULL dereference.',
      },
    ],
  },

  {
    id: 'c_level_30',
    unitId: 'c_unit_08',
    languageId: 'c',
    unitOrder: 2,
    stage: 'advanced',
    status: 'published',
    codingChallengeId: 'c_challenge_20',
    title: 'Stacks & Queues in C',
    subtitle: 'LIFO stacks, balanced delimiter matching, circular ring-buffer FIFO queues, and underflow/overflow guards',
    topic: 'Stacks & Queues',
    subtopics: ['LIFO Stack Invariants', 'Parenthesis / Expression Matching', 'FIFO Circular Queue ((idx + 1) % cap)', 'Overflow & Underflow Checks'],
    estimatedMinutes: 17,
    objectives: [
      'Implement `O(1)` array-backed and linked LIFO stacks (`push`, `pop`, `peek`, `isEmpty`) with overflow/underflow safety.',
      'Eliminate `O(n)` array shifting in FIFO queues by wrapping indices with a circular ring buffer `(idx + 1) % capacity`.',
      'Select stacks vs queues appropriately for DFS/undo/parsing vs BFS/task buffering.',
    ],
    concepts: [
      {
        heading: 'LIFO Stack Mechanics',
        body: 'A Stack follows Last-In, First-Out (LIFO). In an array-backed stack with `top = -1` (empty): `push(x)` checks `top + 1 < cap` and sets `data[++top] = x`; `pop()` checks `top >= 0` (preventing stack underflow!) and returns `data[top--]`. All operations run in `O(1)`.',
        code: `typedef struct {
    int data[64];
    int top; // Initialize to -1 when empty
} Stack;`,
      },
      {
        heading: 'Circular Ring-Buffer FIFO Queue',
        body: 'A Queue follows First-In, First-Out (FIFO). Shifting array elements left on `dequeue` wastes `O(n)` time! Instead, store `head`, `tail`, `size`, and `cap`: enqueue at `buf[tail]`, advance `tail = (tail + 1) % cap`, `size++`; dequeue from `buf[head]`, advance `head = (head + 1) % cap`, `size--` — pure `O(1)` with zero wasted shifts!',
        code: `q->buf[q->tail] = item;
q->tail = (q->tail + 1) % q->cap;
q->size++;`,
      },
    ],
    realWorldApplication:
      'UART serial drivers, audio streaming buffers, and Linux `io_uring` submission/completion queues use fixed-capacity power-of-two circular ring buffers for lock-free `O(1)` throughput.',
    questions: [
      {
        id: 'c_l30_q01',
        type: 'mcq',
        difficulty: 'easy',
        prompt: 'Which ordering principles define a Stack and a Queue respectively?',
        options: [
          'Stack: FIFO | Queue: LIFO',
          'Stack: LIFO (Last-In, First-Out) | Queue: FIFO (First-In, First-Out)',
          'Both are LIFO',
          'Stack: Random Access | Queue: Sorted Order',
        ],
        correctIndex: 1,
        hint: 'Think of a stack of plates vs. a ticket queue line.',
        explanation: 'Stacks pop the most recently pushed item (LIFO); Queues dequeue the earliest enqueued item (FIFO).',
      },
      {
        id: 'c_l30_q02',
        type: 'predict_output',
        difficulty: 'easy',
        prompt: 'On an empty stack, we `push(5)`, `push(8)`, `pop()`, `push(3)`, and then `pop()` twice, printing each popped value. Wait—let\'s trace: what are the TWO values popped at the end?',
        codeSnippet: `// Operations:\n// push(5); push(8); int a = pop(); push(3); int b = pop(); int c = pop();\n// printf("%d %d %d", a, b, c);`,
        options: ['8 3 5', '5 8 3', '8 5 3', '3 8 5'],
        correctIndex: 0,
        hint: 'First `pop()` removes `8` (`a=8`), leaving `[5]`; `push(3)` makes `[5, 3]`; then `b=3` and `c=5`!',
        explanation: '`a` pops `8`, `push(3)` places `3` above `5`, `b` pops `3`, and `c` pops `5`, printing `8 3 5`.',
      },
      {
        id: 'c_l30_q03',
        type: 'mcq',
        difficulty: 'medium',
        prompt: 'Why do array-backed FIFO queues wrap indices using `(index + 1) % capacity` (circular buffer) instead of shifting elements left on dequeue?',
        options: [
          'Modulo makes elements sorted automatically',
          'Shifting all elements left on every dequeue costs `O(n)`, whereas circular wrap-around keeps both enqueue and dequeue strictly `O(1)`',
          'C arrays cannot shift elements',
          'To use more heap allocations',
        ],
        correctIndex: 1,
        hint: 'Compare `O(n)` element copying on dequeue vs updating one integer index in `O(1)`!',
        explanation: 'A circular ring buffer reuses freed front slots via modulo wrap-around, making both `enqueue` and `dequeue` strict `O(1)` operations.',
      },
      {
        id: 'c_l30_q04',
        type: 'mcq',
        difficulty: 'medium',
        prompt: 'Which data structure is the classic choice for validating balanced nested brackets `"{[()]}"` in a C compiler lexer?',
        options: ['FIFO Queue', 'LIFO Stack', 'Unordered Set', 'Union'],
        correctIndex: 1,
        hint: 'The MOST RECENTLY opened bracket `[` or `(` must be closed FIRST!',
        explanation: 'Nested delimiters close in reverse order of opening (LIFO), making a Stack the exact match.',
      },
      {
        id: 'c_l30_q05',
        type: 'find_error',
        difficulty: 'medium',
        prompt: 'In an array stack where `s->top == -1` indicates empty, what bug occurs in `pop` below?',
        codeSnippet: `int pop(Stack *s) {\n    return s->data[s->top--];\n}`,
        options: [
          'Missing stack-underflow check (`if (s->top < 0)`): calling `pop` on an empty stack reads `s->data[-1]` out of bounds!',
          '`s->top--` should be `s->top++`',
          '`Stack *s` cannot use `->`',
          'There is no bug',
        ],
        correctIndex: 0,
        hint: 'What happens if `s->top` is `-1` when `pop(s)` is called?',
        explanation: 'Popping an empty stack without guarding `if (s->top < 0)` reads `s->data[-1]` (negative index out-of-bounds Undefined Behavior) and decrements `top` to `-2`!',
      },
      {
        id: 'c_l30_q06',
        type: 'fill_blank',
        difficulty: 'easy',
        prompt: 'Complete the circular buffer wrap-around step for `capacity`: `q->head = (q->head + 1) ____ q->capacity;`',
        acceptedAnswers: ['%'],
        caseInsensitive: false,
        hint: 'The remainder/modulo operator.',
        explanation: '`(q->head + 1) % q->capacity` wraps `capacity - 1 + 1` cleanly back to index `0`.',
      },
      {
        id: 'c_l30_q07',
        type: 'true_false',
        difficulty: 'medium',
        prompt: 'Breadth-First Search (BFS) for shortest unweighted graph paths uses a FIFO Queue, whereas Depth-First Search (DFS) uses a LIFO Stack (explicitly or via recursion).',
        correctBoolean: true,
        hint: 'BFS explores level-by-level in arrival order (FIFO); DFS plunges deep before backtracking (LIFO).',
        explanation: 'True! FIFO Queues explore vertices layer-by-layer (BFS), while LIFO Stacks explore deep paths first (DFS).',
      },
      {
        id: 'c_l30_q08',
        type: 'predict_output',
        difficulty: 'medium',
        prompt: 'In a circular buffer of `cap = 4` starting with `tail = 3`, what index does `tail` move to after `(tail + 1) % cap`?',
        codeSnippet: `int cap = 4, tail = 3;\ntail = (tail + 1) % cap;\nprintf("%d", tail);`,
        options: ['4', '0', '1', '3'],
        correctIndex: 1,
        hint: '`(3 + 1) % 4 = 4 % 4`.',
        explanation: '`4 % 4` evaluates to `0`, wrapping `tail` seamlessly back to slot `0`.',
      },
      {
        id: 'c_l30_q09',
        type: 'arrange_code',
        difficulty: 'medium',
        prompt: 'Arrange a safe `stackPush` returning `1` on success and `0` when full (`cap = 64`, `top` initialized to `-1`):',
        blocks: [
          { id: 'sq1', code: 'int stackPush(Stack *s, int val) {' },
          { id: 'sq2', code: '    if (s->top >= 63) return 0;' },
          { id: 'sq3', code: '    s->data[++s->top] = val;' },
          { id: 'sq4', code: '    return 1;\n}' },
        ],
        correctOrder: ['sq1', 'sq2', 'sq3', 'sq4'],
        hint: 'Check overflow (`top >= 63` for 64 slots `0..63`), pre-increment `++s->top` and store `val`, return `1`.',
        explanation: 'Guarding `s->top >= 63` prevents buffer overflow, and `++s->top` advances from `-1` to `0` on the first push.',
      },
      {
        id: 'c_l30_q10',
        type: 'debug_code',
        difficulty: 'hard',
        prompt: 'Fix Line 2 in `stackPush` where postfix `s->top++` writes to `s->data[-1]` on an empty stack (`top == -1`) instead of pre-incrementing `++s->top`:',
        codeSnippet: `// s->top starts at -1 when empty\ns->data[s->top++] = val;`,
        acceptedFixes: [
          's->data[++s->top] = val;',
          's->data[++(s->top)] = val;',
        ],
        hint: 'Use prefix `++s->top` so `top` increments from `-1` to `0` BEFORE indexing `data`!',
        explanation: 'When `top == -1`, `s->data[s->top++]` indexes `s->data[-1]` (out-of-bounds memory corruption!). Prefix `s->data[++s->top]` increments `top` to `0` first.',
      },
    ],
  },

  {
    id: 'c_level_31',
    unitId: 'c_unit_08',
    languageId: 'c',
    unitOrder: 3,
    stage: 'advanced',
    status: 'published',
    isUnitAssessment: true,
    codingChallengeId: 'c_challenge_20',
    title: 'Trees, Binary Search Trees & Graphs (Unit 8 Assessment)',
    subtitle: 'BST ordering invariant, Inorder/Preorder/Postorder traversals, tree freeing, and Adjacency Lists vs Matrices',
    topic: 'Trees & Graphs',
    subtopics: ['BST Ordering Property', 'Inorder / Preorder / Postorder', 'Postorder Tree Freeing', 'Graph Adjacency List vs Matrix'],
    estimatedMinutes: 19,
    objectives: [
      'Maintain and query the Binary Search Tree invariant (all left-subtree keys `< node->key <` all right-subtree keys).',
      'Know why Inorder traversal of a BST visits keys in sorted order, and why freeing a tree MUST use Postorder!',
      'Choose Adjacency Lists (`O(V + E)` memory) vs Adjacency Matrices (`O(V^2)` memory) for sparse vs dense graphs.',
    ],
    concepts: [
      {
        heading: 'Binary Search Trees & Traversals',
        body: 'In a BST, every key in `node->left` is strictly smaller than `node->key`, and every key in `node->right` is strictly larger. Average search/insert is `O(log n)` (balanced), degrading to `O(n)` if skewed into a line! Three classic DFS traversals: Preorder (`Root, Left, Right`), Inorder (`Left, Root, Right` — yields SORTED order on a BST!), and Postorder (`Left, Right, Root` — required when `free()`ing nodes!).',
        code: `void freeTree(TreeNode *root) {
    if (root == NULL) return;
    freeTree(root->left);
    freeTree(root->right);
    free(root); // Postorder: children freed BEFORE parent!
}`,
      },
      {
        heading: 'Graph Representations in C',
        body: 'For a graph with `V` vertices and `E` edges: an Adjacency Matrix `int adj[V][V]` checks edge `(u, v)` in `O(1)` but costs `O(V^2)` RAM (for `V = 100,000`, `10^10` ints = 40 GB!). An Adjacency List (array of `V` linked lists or dynamic arrays) uses only `O(V + E)` RAM—ideal for sparse real-world networks!',
        code: `// Adjacency list edge node:
typedef struct Edge {
    int to;
    int weight;
    struct Edge *next;
} Edge;`,
      },
    ],
    realWorldApplication:
      'Database B-Trees, compiler syntax trees, routing tables, and map navigation road networks (millions of intersections, ~3–4 roads each = sparse graph!) rely on tree and adjacency-list structures.',
    questions: [
      {
        id: 'c_l31_q01',
        type: 'mcq',
        difficulty: 'easy',
        prompt: 'Which depth-first traversal of a Binary Search Tree (BST) ALWAYS visits all keys in ascending sorted order?',
        options: ['Preorder (Root, Left, Right)', 'Inorder (Left, Root, Right)', 'Postorder (Left, Right, Root)', 'Reverse Postorder'],
        correctIndex: 1,
        hint: 'Visit all smaller keys (`Left`), then `Root`, then all larger keys (`Right`)!',
        explanation: 'Because `Left < Root < Right` at every BST node, Inorder traversal (`Left, Root, Right`) outputs keys in strictly sorted order.',
      },
      {
        id: 'c_l31_q02',
        type: 'mcq',
        difficulty: 'medium',
        prompt: 'Why MUST recursive tree deallocation (`freeTree(root)`) use Postorder (`freeTree(left); freeTree(right); free(root);`) rather than Preorder?',
        options: [
          'Postorder runs in O(1) time',
          'If you `free(root)` first (Preorder), reading `root->left` and `root->right` afterward is Use-After-Free!',
          'C forbids recursive calls after `free`',
          'Preorder only works on AVL trees',
        ],
        correctIndex: 1,
        hint: 'Where are the `left` and `right` child pointers stored? Inside `*root`!',
        explanation: 'Freeing `root` before traversing its children invalidates `root->left` and `root->right` (Use-After-Free). Postorder frees children first, then `root`.',
      },
      {
        id: 'c_l31_q03',
        type: 'mcq',
        difficulty: 'medium',
        prompt: 'What happens to BST search complexity if you insert already-sorted keys `1, 2, 3, 4, 5, ..., n` into an unbalanced BST?',
        options: [
          'It stays O(log n)',
          'It degenerates into a right-skewed chain (linked list) with O(n) worst-case search time',
          'It becomes O(1)',
          'The BST rejects sorted insertions',
        ],
        correctIndex: 1,
        hint: 'Every new key is larger than all previous keys, so `left` is always `NULL`!',
        explanation: 'Sorted insertion into an unbalanced BST creates a height-`n` chain (`O(n)` search). Self-balancing trees (AVL, Red-Black) prevent this by keeping height `O(log n)`.',
      },
      {
        id: 'c_l31_q04',
        type: 'mcq',
        difficulty: 'medium',
        prompt: 'For a sparse road-network graph with `V = 100,000` cities and `E = 300,000` roads, why is an Adjacency List preferred over an Adjacency Matrix?',
        options: [
          'Adjacency List uses O(V + E) memory (~a few MB), whereas a V×V Adjacency Matrix requires 10^10 entries (tens of GBs)',
          'Adjacency Matrix cannot represent directed edges',
          'Adjacency List checks if edge (u,v) exists in O(1) worst-case without hashing',
          'Adjacency Matrix cannot store edge weights',
        ],
        correctIndex: 0,
        hint: 'Compute `V^2` (`100,000 * 100,000 = 10,000,000,000`) vs `V + E` (`400,000`)!',
        explanation: 'Sparse graphs (`E << V^2`) save orders of magnitude in RAM and neighbor-iteration speed using `O(V + E)` Adjacency Lists.',
      },
      {
        id: 'c_l31_q05',
        type: 'true_false',
        difficulty: 'medium',
        prompt: 'To check whether a binary tree is a valid BST, checking ONLY `node->left->val < node->val` and `node->right->val > node->val` locally at each parent is NOT sufficient—every node in the entire left subtree must be `< node->val` (requiring `(min, max)` range bounds).',
        correctBoolean: true,
        hint: 'Imagine root `10`, left child `5`, and `5`\'s RIGHT child is `15` (`15 > 5` locally, yet `15` is in `10`\'s left subtree!).',
        explanation: 'True! A grandchild `15` inside `10`\'s left subtree satisfies `15 > 5` locally while violating the global BST invariant `< 10`. Validating a BST propagates `(minBound, maxBound)` down recursive calls.',
      },
      {
        id: 'c_l31_q06',
        type: 'fill_blank',
        difficulty: 'easy',
        prompt: 'In a binary tree, a node whose `left` and `right` child pointers are BOTH `NULL` is called a ____ node.',
        acceptedAnswers: ['leaf'],
        caseInsensitive: true,
        hint: 'Botanical 4-letter term contrasting with root and internal branches.',
        explanation: 'A node with zero children (`left == NULL && right == NULL`) is a leaf node.',
      },
      {
        id: 'c_l31_q07',
        type: 'predict_output',
        difficulty: 'medium',
        prompt: 'Consider a BST rooted at `8` with left child `3` and right child `10`. What order does PREORDER (`Root, Left, Right`) print?',
        codeSnippet: `void preorder(Node *r) {\n    if (!r) return;\n    printf("%d ", r->val);\n    preorder(r->left);\n    preorder(r->right);\n}`,
        options: ['3 8 10 ', '8 3 10 ', '3 10 8 ', '10 8 3 '],
        correctIndex: 1,
        hint: 'Preorder visits `Root` (`8`) first, then `Left` (`3`), then `Right` (`10`).',
        explanation: 'Preorder prints `8 ` (root), recurses left (`3 `), then recurses right (`10 `), outputting `8 3 10 `.',
      },
      {
        id: 'c_l31_q08',
        type: 'mcq',
        difficulty: 'medium',
        prompt: 'When performing DFS or BFS on a general graph (which unlike a tree may contain cycles!), what extra array/bitset is essential to avoid infinite loops?',
        options: [
          'A `visited[V]` boolean/char array marking vertices already discovered',
          'A sorting comparator',
          'A floating-point accumulator',
          'A `union` of floats',
        ],
        correctIndex: 0,
        hint: 'Without remembering which vertices you already entered, a cycle `A -> B -> C -> A` loops forever!',
        explanation: 'Graphs can contain cycles and multiple paths to the same vertex; tracking `visited[v] = 1` ensures each vertex is processed at most once (`O(V + E)`).',
      },
      {
        id: 'c_l31_q09',
        type: 'arrange_code',
        difficulty: 'medium',
        prompt: 'Arrange iterative BST search (`bstFind`) returning the matching `Node *` or `NULL`:',
        blocks: [
          { id: 'tr1', code: 'Node *bstFind(Node *cur, int target) {' },
          { id: 'tr2', code: '    while (cur != NULL) {\n        if (target == cur->val) return cur;' },
          { id: 'tr3', code: '        cur = (target < cur->val) ? cur->left : cur->right;\n    }' },
          { id: 'tr4', code: '    return NULL;\n}' },
        ],
        correctOrder: ['tr1', 'tr2', 'tr3', 'tr4'],
        hint: 'Loop while `cur != NULL`, return on exact match, branch left/right in `O(1)` stack space, return `NULL` if not found.',
        explanation: 'Iterative BST search descends left or right at each level in `O(height)` time and `O(1)` auxiliary stack memory.',
      },
      {
        id: 'c_l31_q10',
        type: 'debug_code',
        difficulty: 'hard',
        prompt: 'Fix Line 2 in `treeHeight` where the empty-tree base case was omitted, causing an immediate NULL dereference on `r->left`:',
        codeSnippet: `int treeHeight(Node *r) {\n    // Add NULL base case returning 0:\n    int lh = treeHeight(r->left);\n}`,
        acceptedFixes: [
          'if (r == NULL) return 0;',
          'if (!r) return 0;',
        ],
        hint: 'Guard `if (r == NULL) return 0;` at the very top of `treeHeight`.',
        explanation: 'Every recursive tree algorithm must check `if (r == NULL) return 0;` (or `-1` for edge-height convention) before accessing `r->left` or `r->right`.',
      },
    ],
  },
];
