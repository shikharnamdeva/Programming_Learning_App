/**
 * CODE ESCAPE — Public Game Metadata & Answer-Free Puzzle Prompts
 *
 * GENERATED FROM `server/codeEscapePuzzleSecrets.js`.
 * SECURITY INVARIANT:
 * - Contains ZERO plaintext puzzle answers (`acceptedAnswers`, `correctAnswer`, `solution`).
 * - Cloud & dev server modes validate submissions strictly on the backend.
 * - Offline Local Sandbox practice validates via salted SHA-256 digests only.
 */

export const ESCAPE_OFFLINE_SALT_PREFIX = "cq_escape_offline_v1";

export const CODE_ESCAPE_KEYS = Object.freeze([
  {
    stage: 1,
    id: 'cyber_key',
    codeLabel: 'KEY 01',
    name: 'CYBER KEY',
    subtitle: 'Electric cyan metallic key with glowing circuit traces',
    theme: 'cyan',
    accentHex: '#06B6D4',
    gradient: 'from-cyan-400 via-sky-500 to-blue-600',
    borderCls: 'border-cyan-400/60',
    glowCls: 'shadow-[0_0_24px_-4px_rgba(6,182,212,0.55)]',
    bgSoftCls: 'bg-cyan-500/15 text-cyan-300',
  },
  {
    stage: 2,
    id: 'quantum_key',
    codeLabel: 'KEY 02',
    name: 'QUANTUM KEY',
    subtitle: 'Purple holographic key with suspended quantum particles',
    theme: 'purple',
    accentHex: '#A855F7',
    gradient: 'from-purple-500 via-fuchsia-500 to-indigo-600',
    borderCls: 'border-purple-400/60',
    glowCls: 'shadow-[0_0_24px_-4px_rgba(168,85,247,0.55)]',
    bgSoftCls: 'bg-purple-500/15 text-purple-300',
  },
  {
    stage: 3,
    id: 'firewall_key',
    codeLabel: 'KEY 03',
    name: 'FIREWALL KEY',
    subtitle: 'Amber plasma key forged with digital flame conduits',
    theme: 'amber',
    accentHex: '#F59E0B',
    gradient: 'from-amber-400 via-orange-500 to-red-500',
    borderCls: 'border-amber-400/60',
    glowCls: 'shadow-[0_0_24px_-4px_rgba(245,158,11,0.55)]',
    bgSoftCls: 'bg-amber-500/15 text-amber-300',
  },
  {
    stage: 4,
    id: 'neural_key',
    codeLabel: 'KEY 04',
    name: 'NEURAL KEY',
    subtitle: 'Crystalline cobalt key pulsing with neural pathways',
    theme: 'blue',
    accentHex: '#3B82F6',
    gradient: 'from-blue-400 via-indigo-500 to-cyan-500',
    borderCls: 'border-blue-400/60',
    glowCls: 'shadow-[0_0_24px_-4px_rgba(59,130,246,0.55)]',
    bgSoftCls: 'bg-blue-500/15 text-blue-300',
  },
  {
    stage: 5,
    id: 'master_key',
    codeLabel: 'KEY 05',
    name: 'MASTER KEY',
    subtitle: 'Rare golden holographic override key for the final vault door',
    theme: 'gold',
    accentHex: '#FACC15',
    gradient: 'from-yellow-300 via-amber-400 to-orange-500',
    borderCls: 'border-yellow-300/70',
    glowCls: 'shadow-[0_0_28px_-2px_rgba(250,204,21,0.65)]',
    bgSoftCls: 'bg-yellow-400/15 text-yellow-200',
  },
]);

export const CODE_ESCAPE_DIFFICULTIES = Object.freeze([
  {
    id: 'easy',
    label: 'Easy',
    badgeTone: 'emerald',
    baseScore: 500,
    description: 'Foundational syntax, loop boundaries, and core operator puzzles.',
  },
  {
    id: 'medium',
    label: 'Medium',
    badgeTone: 'cyan',
    baseScore: 850,
    description: 'Pointers, closures, data structures, bitmasks, and runtime dispatch.',
  },
  {
    id: 'hard',
    label: 'Hard',
    badgeTone: 'purple',
    baseScore: 1250,
    description: 'Systems edge cases, concurrency/async order, heaps, and algorithmic vaults.',
  },
]);

export const CODE_ESCAPE_TIMERS = Object.freeze([
  { minutes: 5, label: '5 Minutes', subtitle: 'Blitz Escape' },
  { minutes: 10, label: '10 Minutes', subtitle: 'Standard Protocol' },
  { minutes: 15, label: '15 Minutes', subtitle: 'Deep Analysis' },
]);

export const CODE_ESCAPE_LANGUAGES = Object.freeze([
  { id: 'c', name: 'C', icon: '⚡' },
  { id: 'python', name: 'Python', icon: '🐍' },
  { id: 'javascript', name: 'JavaScript', icon: '🟨' },
  { id: 'cpp', name: 'C++', icon: '🔷' },
  { id: 'java', name: 'Java', icon: '☕' },
]);

export const PUBLIC_ESCAPE_PUZZLES = Object.freeze([
  {
    "id": "ce_c_easy_s1",
    "languageId": "c",
    "difficulty": "easy",
    "stage": 1,
    "archetype": "predict_output",
    "archetypeLabel": "Output Prediction",
    "title": "Cyber Terminal Boot Sequence",
    "storyHook": "Decode the integer signal emitted by the outer airlock relay.",
    "prompt": "What exact output is printed to stdout by this C snippet?",
    "codeSnippet": "#include <stdio.h>\nint main(void) {\n    int x = 4;\n    int y = x * 3 - 2;\n    printf(\"%d\", y);\n    return 0;\n}",
    "inputFormatHint": "Enter the exact printed integer (e.g. 42)",
    "hint": "Multiply first (4 * 3 = 12), then subtract 2.",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "b2ec726af4347adce290b792e7ee33622461a1a18e6e4dc69fc88133ea332ec8"
    ]
  },
  {
    "id": "ce_c_easy_s2",
    "languageId": "c",
    "difficulty": "easy",
    "stage": 2,
    "archetype": "debug_error",
    "archetypeLabel": "Bug Forensics",
    "title": "Quantum Parity Gate Defect",
    "storyHook": "The Quantum Key latch uses assignment instead of equality comparison.",
    "prompt": "Replace the defective condition inside `if (...)` so it checks whether `code` equals `7`.",
    "codeSnippet": "int code = 5;\n// BUG: currently assigns 7 instead of testing equality!\nif (code = 7) {\n    unlock();\n}",
    "inputFormatHint": "Enter only the corrected condition expression (without parentheses)",
    "hint": "In C, `=` assigns a value while `==` compares two values for equality.",
    "normalizationMode": "code_compact",
    "offlineAnswerDigests": [
      "a96753319df500808e325d97029d995e65e0d2afba5fd4e8cc916421505d781f",
      "a019445d7fc62ce066e9cf811f4ca8006d6f173cd5bb96c4f301a09e45925532"
    ]
  },
  {
    "id": "ce_c_easy_s3",
    "languageId": "c",
    "difficulty": "easy",
    "stage": 3,
    "archetype": "complete_code",
    "archetypeLabel": "Missing Code Completion",
    "title": "Firewall Packet Accumulator",
    "storyHook": "Patch the missing loop bound so all 5 firewall cells are summed.",
    "prompt": "Fill in `___` so the loop visits indices `0, 1, 2, 3, 4` of `cells[5]`.",
    "codeSnippet": "int cells[5] = {2, 4, 6, 8, 10};\nint sum = 0;\nfor (int i = 0; ___; i++) {\n    sum += cells[i];\n}",
    "inputFormatHint": "Enter the missing loop condition (e.g. i < 10)",
    "hint": "A 5-element C array has valid indices 0 through 4.",
    "normalizationMode": "code_compact",
    "offlineAnswerDigests": [
      "9e7e4f64e217c7393133b6c70613d2851f16ecc1d255831e15749fedc92cc8f9",
      "001357f1904ac082d60b09a377f34fa590addc020eb24831b05a0917c6dfb0af",
      "56bff07aca76a36befde555f2ba7e58da3d21bcc47d7adc00defd4e000a64f0c"
    ]
  },
  {
    "id": "ce_c_easy_s4",
    "languageId": "c",
    "difficulty": "easy",
    "stage": 4,
    "archetype": "logic_challenge",
    "archetypeLabel": "Logic Trace Challenge",
    "title": "Neural Synapse Counter",
    "storyHook": "Compute the final signal pulse stored in `pulse` when the loop terminates.",
    "prompt": "Trace the loop carefully. What is the final value of `pulse`?",
    "codeSnippet": "int pulse = 1;\nfor (int step = 1; step <= 4; step++) {\n    if (step % 2 == 0) {\n        pulse += step;\n    } else {\n        pulse *= 2;\n    }\n}",
    "inputFormatHint": "Enter the final integer value of pulse",
    "hint": "Trace step=1 (*2 -> 2), step=2 (+2 -> 4), step=3 (*2 -> 8), step=4 (+4 -> ?).",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "70dbb5609020182e044ae2ffff6c1fd97dcb961135a5969005a81492b67f2765"
    ]
  },
  {
    "id": "ce_c_easy_s5",
    "languageId": "c",
    "difficulty": "easy",
    "stage": 5,
    "archetype": "final_master_challenge",
    "archetypeLabel": "Master Vault Challenge",
    "title": "Master Key Checksum Synthesis",
    "storyHook": "Derive the final vault checksum from the null-terminated C string.",
    "prompt": "What integer does `printf(\"%d\", vault)` output to unlock the Master Key?",
    "codeSnippet": "#include <stdio.h>\nint main(void) {\n    char key[] = \"C20\";\n    int len = 0;\n    while (key[len] != '\\0') {\n        len++;\n    }\n    int vault = len * 15 + (key[1] - '0');\n    printf(\"%d\", vault);\n    return 0;\n}",
    "inputFormatHint": "Enter the exact printed integer",
    "hint": "`len` is 3 characters (\"C20\"), and `key[1]` is `'2'`, so `key[1] - '0'` is 2.",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "cc94d72a5ee9aaf71051fc7f0ce2bf991c2bc05e0023f21c13e8f4fee00a804a"
    ]
  },
  {
    "id": "ce_c_medium_s1",
    "languageId": "c",
    "difficulty": "medium",
    "stage": 1,
    "archetype": "predict_output",
    "archetypeLabel": "Output Prediction",
    "title": "Pointer Offset Telemetry",
    "storyHook": "Read the memory cell targeted by pointer arithmetic.",
    "prompt": "What exact output is printed by this C pointer snippet?",
    "codeSnippet": "#include <stdio.h>\nint main(void) {\n    int grid[] = {10, 25, 40, 55, 70};\n    int *p = grid + 1;\n    printf(\"%d-%d\", *p, *(p + 2));\n    return 0;\n}",
    "inputFormatHint": "Enter the exact output string (e.g. 10-20)",
    "hint": "`p` points to `grid[1]` (25), and `p + 2` points to `grid[3]` (55).",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "aa4b55228d04d977b4a8cff8d443b267d121202830d3cc4ef991283097c1b745"
    ]
  },
  {
    "id": "ce_c_medium_s2",
    "languageId": "c",
    "difficulty": "medium",
    "stage": 2,
    "archetype": "debug_error",
    "archetypeLabel": "Bug Forensics",
    "title": "Quantum Swap Dereference Fault",
    "storyHook": "The pointer swap routine overwrites local addresses instead of pointed values.",
    "prompt": "Write the corrected assignment statement for line 3 so the integer pointed to by `a` receives `*b`.",
    "codeSnippet": "void swap(int *a, int *b) {\n    int temp = *a;\n    a = b; // BUG: fails to write *b into *a!\n    *b = temp;\n}",
    "inputFormatHint": "Enter the corrected assignment statement (e.g. *x = *y)",
    "hint": "Dereference both pointers when copying the value from `b` into `a`.",
    "normalizationMode": "code_compact",
    "offlineAnswerDigests": [
      "93904eee3920fb7dd4a4cd2dc6d91d29ec8197190d9970f2e6c8e9608bccf9ab"
    ]
  },
  {
    "id": "ce_c_medium_s3",
    "languageId": "c",
    "difficulty": "medium",
    "stage": 3,
    "archetype": "complete_code",
    "archetypeLabel": "Missing Code Completion",
    "title": "Firewall Bitmask Filter",
    "storyHook": "Isolate whether bit 3 (value 8) is active in the status register.",
    "prompt": "Fill in `___` using a bitwise AND expression that checks the `0x08` bit in `flags`.",
    "codeSnippet": "unsigned int flags = 0x2A;\nif ((___) != 0) {\n    allow_packet();\n}",
    "inputFormatHint": "Enter the bitwise AND expression (e.g. flags & 0x01)",
    "hint": "Use the bitwise `&` operator between `flags` and `0x08` (or `8` / `1 << 3`).",
    "normalizationMode": "code_compact",
    "offlineAnswerDigests": [
      "218c9edc4119d09f8ed095ce1eade057bad69f03694fbb9564551b83cdb093c8",
      "7f1708cbfdfbba3123c2a3798eb81ebe771d92ab3163d6be6597da2c9601cebc",
      "a04aee1c86fb19edf67e96ded7f586e924e07390bab61ae2c62f1ed350cab47e",
      "4fc81814d517ec2999ef08854bc72e023c500a314f85d1586e882107afd77de5",
      "bc5747de5208545652d21ce62bd96f227f3bd095d76b0f044cccf9f19c99bb3f"
    ]
  },
  {
    "id": "ce_c_medium_s4",
    "languageId": "c",
    "difficulty": "medium",
    "stage": 4,
    "archetype": "logic_challenge",
    "archetypeLabel": "Logic Trace Challenge",
    "title": "Recursive Neural Relay",
    "storyHook": "Evaluate the recursive call tree to unlock the Neural Key.",
    "prompt": "What integer value is returned by `relay(5)`?",
    "codeSnippet": "int relay(int n) {\n    if (n <= 1) return 2;\n    return n + relay(n - 2);\n}",
    "inputFormatHint": "Enter the exact returned integer",
    "hint": "`relay(5)` = `5 + relay(3)`, `relay(3)` = `3 + relay(1)`, and `relay(1)` = `2`.",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "2cbc22e9fbd569d95bee590085e090fbfeb9ea3e8aef8260d1375452bffc71d8"
    ]
  },
  {
    "id": "ce_c_medium_s5",
    "languageId": "c",
    "difficulty": "medium",
    "stage": 5,
    "archetype": "final_master_challenge",
    "archetypeLabel": "Master Vault Challenge",
    "title": "Static State Vault Accumulator",
    "storyHook": "Static local storage retains state across invocations inside the vault kernel.",
    "prompt": "What exact value does `printf(\"%d\", total)` print?",
    "codeSnippet": "#include <stdio.h>\nint step(int delta) {\n    static int acc = 3;\n    acc += delta;\n    return acc;\n}\nint main(void) {\n    int a = step(4);\n    int b = step(2);\n    int c = step(-1);\n    int total = a + b + c;\n    printf(\"%d\", total);\n    return 0;\n}",
    "inputFormatHint": "Enter the exact integer printed",
    "hint": "`static int acc` initializes to 3 only once: `a=7`, `b=9`, `c=8`. Sum them.",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "1082e2be1fe0460c4a1d21a6e8851a9df7b605bd47c2f2aafc197d110f6bc760"
    ]
  },
  {
    "id": "ce_c_hard_s1",
    "languageId": "c",
    "difficulty": "hard",
    "stage": 1,
    "archetype": "predict_output",
    "archetypeLabel": "Output Prediction",
    "title": "XOR Bit-Shift Cipher Stream",
    "storyHook": "Predict the register output after bit-shifting and XOR masking.",
    "prompt": "What integer is printed to stdout?",
    "codeSnippet": "#include <stdio.h>\nint main(void) {\n    unsigned int v = 13; // 1101 in binary\n    unsigned int out = ((v << 2) ^ 0x0F) & 0x3F;\n    printf(\"%u\", out);\n    return 0;\n}",
    "inputFormatHint": "Enter the exact unsigned integer printed",
    "hint": "`13 << 2` is `52` (`110100` binary). XOR with `15` (`001111` binary) flips the lower 4 bits.",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "f3293877c1f062cbabc746fc65f6a05c95f50e9f2aa84b4910e22641e95f4f3f"
    ]
  },
  {
    "id": "ce_c_hard_s2",
    "languageId": "c",
    "difficulty": "hard",
    "stage": 2,
    "archetype": "debug_error",
    "archetypeLabel": "Bug Forensics",
    "title": "Binary Search Midpoint Overflow Fix",
    "storyHook": "Large 32-bit indices overflow `(low + high) / 2` in the quantum index table.",
    "prompt": "Write the standard overflow-safe C expression for `mid` using `low` and `high`.",
    "codeSnippet": "// BUG: low + high can signed-overflow INT_MAX!\nint mid = (low + high) / 2;",
    "inputFormatHint": "Enter only the right-hand side expression (e.g. low + ...)",
    "hint": "Add half the distance `(high - low) / 2` to `low`.",
    "normalizationMode": "code_compact",
    "offlineAnswerDigests": [
      "1d17b39ae08a7d76d24feb0a8cdcadfce55dfb391214318dd0b040e7adb4bfc5",
      "47a3aee0875385eb6e5ce878f1f566a2374ae605c3c094439346d002629e3491",
      "c114d4750030de6861a284dc57aecf130a0e8be3499ffa4d413c4761ad103ca8"
    ]
  },
  {
    "id": "ce_c_hard_s3",
    "languageId": "c",
    "difficulty": "hard",
    "stage": 3,
    "archetype": "complete_code",
    "archetypeLabel": "Missing Code Completion",
    "title": "Kernighan Set-Bit Isolator",
    "storyHook": "Clear the lowest set bit in `O(1)` per set bit to pass the Firewall check.",
    "prompt": "Fill in `___` with Brian Kernighan’s bitwise expression that clears the lowest set bit of `n`.",
    "codeSnippet": "int count_bits(unsigned int n) {\n    int count = 0;\n    while (n > 0) {\n        n = ___;\n        count++;\n    }\n    return count;\n}",
    "inputFormatHint": "Enter the bitwise expression using n (e.g. n & ...)",
    "hint": "AND `n` with `n - 1`.",
    "normalizationMode": "code_compact",
    "offlineAnswerDigests": [
      "e4dbc4f90017f011a4ddae5c39d641871f2455d614091378b96b6f0ed905ed1d",
      "ed813c14715d5aeba58216183304bba202cb1fbd6a1f0cc525647e268c7c6276"
    ]
  },
  {
    "id": "ce_c_hard_s4",
    "languageId": "c",
    "difficulty": "hard",
    "stage": 4,
    "archetype": "logic_challenge",
    "archetypeLabel": "Logic Trace Challenge",
    "title": "Function Pointer Dispatch Matrix",
    "storyHook": "Follow the function pointer table traversal to derive the Neural Key.",
    "prompt": "What integer value is stored in `val` after the loop finishes?",
    "codeSnippet": "int f0(int x) { return x + 3; }\nint f1(int x) { return x * 2; }\nint f2(int x) { return x - 4; }\n\nint (*ops[3])(int) = {f0, f1, f2};\nint seq[4] = {0, 1, 2, 1};\nint val = 2;\nfor (int i = 0; i < 4; i++) {\n    val = ops[seq[i]](val);\n}",
    "inputFormatHint": "Enter the final integer value of val",
    "hint": "Start at 2 -> f0(2)=5 -> f1(5)=10 -> f2(10)=6 -> f1(6)=?.",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "e2ed89aa135574e429b61ddb0d5fabc8416e93d6566f7e383a5c5f94d4077175"
    ]
  },
  {
    "id": "ce_c_hard_s5",
    "languageId": "c",
    "difficulty": "hard",
    "stage": 5,
    "archetype": "final_master_challenge",
    "archetypeLabel": "Master Vault Challenge",
    "title": "Circular Ring Buffer Master Lock",
    "storyHook": "Simulate modular ring-buffer head/tail pointer transitions to unseal the exit.",
    "prompt": "What exact number is printed by `printf(\"%d\", checksum)`?",
    "codeSnippet": "#include <stdio.h>\nint main(void) {\n    int buf[4] = {0, 0, 0, 0};\n    int head = 0, tail = 0;\n    int stream[6] = {5, 8, 3, 11, 6, 9};\n    for (int i = 0; i < 6; i++) {\n        buf[tail] = stream[i];\n        tail = (tail + 1) % 4;\n        if (i >= 2) {\n            head = (head + 1) % 4;\n        }\n    }\n    int checksum = buf[head] * 10 + buf[tail];\n    printf(\"%d\", checksum);\n    return 0;\n}",
    "inputFormatHint": "Enter the exact integer printed",
    "hint": "After 6 writes (`tail = 6 % 4 = 2`), `buf` holds `[6, 9, 3, 11]`. `head` incremented 4 times (`i=2,3,4,5`), so `head = 4 % 4 = 0`.",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "ee82644488943409f6c32d1813f4725077e334de4427da84c31dc81b68cb9fa9"
    ]
  },
  {
    "id": "ce_py_easy_s1",
    "languageId": "python",
    "difficulty": "easy",
    "stage": 1,
    "archetype": "predict_output",
    "archetypeLabel": "Output Prediction",
    "title": "Python Slice Airlock",
    "storyHook": "Read the substring sliced by the terminal decoder.",
    "prompt": "What exact text is printed by this Python code?",
    "codeSnippet": "word = \"ESCAPE\"\nprint(word[1:4])",
    "inputFormatHint": "Enter the exact printed uppercase characters",
    "hint": "Python slice `[1:4]` includes indices 1, 2, and 3 (`S`, `C`, `A`).",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "a750badb5509c39004700720761aa36e13174bfc5bb21c926068e548495061b3"
    ]
  },
  {
    "id": "ce_py_easy_s2",
    "languageId": "python",
    "difficulty": "easy",
    "stage": 2,
    "archetype": "debug_error",
    "archetypeLabel": "Bug Forensics",
    "title": "Quantum Range Boundary Fix",
    "storyHook": "The range stops one number too early and misses `5`.",
    "prompt": "Write the corrected `range(...)` call so `n` iterates through `1, 2, 3, 4, 5`.",
    "codeSnippet": "total = 0\n# BUG: currently only sums 1..4\nfor n in range(1, 5):\n    total += n",
    "inputFormatHint": "Enter the corrected range(...) call",
    "hint": "In Python, `range(start, stop)` excludes `stop`, so pass `6` as the stop value.",
    "normalizationMode": "code_compact",
    "offlineAnswerDigests": [
      "aa7409967243b436129e012ef2a94c9a306c18b490dfac132cfd569b3401d841"
    ]
  },
  {
    "id": "ce_py_easy_s3",
    "languageId": "python",
    "difficulty": "easy",
    "stage": 3,
    "archetype": "complete_code",
    "archetypeLabel": "Missing Code Completion",
    "title": "Firewall Dictionary Lookup",
    "storyHook": "Safely retrieve a key with default `0` when missing.",
    "prompt": "Fill in `___` with the dictionary method name that returns a default value when a key is absent.",
    "codeSnippet": "ports = {\"ssh\": 22, \"http\": 80}\ncode = ports.___(\"https\", 443)",
    "inputFormatHint": "Enter only the method name (e.g. keys)",
    "hint": "Use the standard 3-letter dict lookup method with fallback.",
    "normalizationMode": "code_compact",
    "offlineAnswerDigests": [
      "d66787a6cd081eac6ac076db5a5a21a0689dd6d9385cc6e24ee5fd3a2117b363"
    ]
  },
  {
    "id": "ce_py_easy_s4",
    "languageId": "python",
    "difficulty": "easy",
    "stage": 4,
    "archetype": "logic_challenge",
    "archetypeLabel": "Logic Trace Challenge",
    "title": "List Comprehension Pulse",
    "storyHook": "Sum the filtered squares produced by the neural comprehension.",
    "prompt": "What integer does `sum(vals)` evaluate to?",
    "codeSnippet": "vals = [x * x for x in range(1, 6) if x % 2 == 1]\nresult = sum(vals)",
    "inputFormatHint": "Enter the exact integer value of result",
    "hint": "Odd numbers in `1..5` are `1, 3, 5`. Sum their squares (`1 + 9 + 25`).",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "c26ea992d0989efcaa4ce1cc99d5aaff6a1669c65155cf40aa54d509b432647f"
    ]
  },
  {
    "id": "ce_py_easy_s5",
    "languageId": "python",
    "difficulty": "easy",
    "stage": 5,
    "archetype": "final_master_challenge",
    "archetypeLabel": "Master Vault Challenge",
    "title": "Master Tuple Unpack Cipher",
    "storyHook": "Combine floor division and modulo remainder to open the vault.",
    "prompt": "What exact value is printed by `print(passkey)`?",
    "codeSnippet": "q, r = divmod(29, 6)\nitems = [10, 20, 30, 40]\npasskey = items[q - 2] + r * 3\nprint(passkey)",
    "inputFormatHint": "Enter the exact integer printed",
    "hint": "`divmod(29, 6)` gives `q = 4, r = 5`. `items[2]` is `30`.",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "12b06da105d1a3fa5b7cfa6fdfda7a2371864e1bccf6af250dde40224935e05e"
    ]
  },
  {
    "id": "ce_py_medium_s1",
    "languageId": "python",
    "difficulty": "medium",
    "stage": 1,
    "archetype": "predict_output",
    "archetypeLabel": "Output Prediction",
    "title": "Negative Step Reversal Signal",
    "storyHook": "Decode the strided reverse slice transmitted by the cyber lock.",
    "prompt": "What exact string is printed?",
    "codeSnippet": "s = \"A1B2C3D4\"\nprint(s[::-2])",
    "inputFormatHint": "Enter the exact 4-character output",
    "hint": "`[::-2]` starts from the last character (`4`) and steps backward by 2.",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "9948aa91c6facd2eb0cd49be754ec5af3f67a7d6b0bf5ff615c0a7a39dbd6e72"
    ]
  },
  {
    "id": "ce_py_medium_s2",
    "languageId": "python",
    "difficulty": "medium",
    "stage": 2,
    "archetype": "debug_error",
    "archetypeLabel": "Bug Forensics",
    "title": "Mutable Default Argument Leak",
    "storyHook": "A shared list persists across calls and corrupts Quantum Key state.",
    "prompt": "What Python singleton keyword should replace `[]` in the parameter default `def log(item, bucket=[]):`?",
    "codeSnippet": "# BUG: [] is shared across every call!\ndef log(item, bucket=[]):\n    bucket.append(item)\n    return bucket",
    "inputFormatHint": "Enter the exact Python keyword (e.g. None)",
    "hint": "Use `None` as the sentinel default and create a new list inside the function when `bucket is None`.",
    "normalizationMode": "code_compact",
    "offlineAnswerDigests": [
      "4a470b754fcf2e9d1d12e77466c1c4d16bac36ddd5d0f2c41c3bb6ea66c9d80b"
    ]
  },
  {
    "id": "ce_py_medium_s3",
    "languageId": "python",
    "difficulty": "medium",
    "stage": 3,
    "archetype": "complete_code",
    "archetypeLabel": "Missing Code Completion",
    "title": "Firewall Set Intersection",
    "storyHook": "Compute common allowed ports using Python set intersection.",
    "prompt": "Fill in `___` with the single-character bitwise/set operator that computes set intersection in Python.",
    "codeSnippet": "zone_a = {22, 80, 443, 8080}\nzone_b = {80, 443, 3000}\nshared = zone_a ___ zone_b",
    "inputFormatHint": "Enter the operator character",
    "hint": "In Python sets, `|` is union, `&` is intersection, and `^` is symmetric difference.",
    "normalizationMode": "code_compact",
    "offlineAnswerDigests": [
      "377d96ea07477d90fd21e3325ea85a8289eb59ba67fceec871247fe132e7debd"
    ]
  },
  {
    "id": "ce_py_medium_s4",
    "languageId": "python",
    "difficulty": "medium",
    "stage": 4,
    "archetype": "logic_challenge",
    "archetypeLabel": "Logic Trace Challenge",
    "title": "Generator Pipeline Reduction",
    "storyHook": "Trace lazy generator consumption through `next()` and `sum()`.",
    "prompt": "What integer is stored in `out`?",
    "codeSnippet": "gen = (n * 3 for n in range(1, 6))\nfirst = next(gen)\nsecond = next(gen)\nout = first + sum(gen)",
    "inputFormatHint": "Enter the exact integer value of out",
    "hint": "`gen` yields `3, 6, 9, 12, 15`. `first=3`, `second=6` (consumed!), and `sum(gen)` sums the remaining `9+12+15`.",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "8392fb93564519493d9af6c61f3e08592adb875f725fe43061835eff12840c1e"
    ]
  },
  {
    "id": "ce_py_medium_s5",
    "languageId": "python",
    "difficulty": "medium",
    "stage": 5,
    "archetype": "final_master_challenge",
    "archetypeLabel": "Master Vault Challenge",
    "title": "Frequency Counter Vault Key",
    "storyHook": "Rank token frequencies in the cipher log to extract the Master Key.",
    "prompt": "What integer is printed to stdout?",
    "codeSnippet": "from collections import Counter\nc = Counter(\"ABRACADABRA\")\n(_, top_count), (_, second_count) = c.most_common(2)\nprint(top_count * 10 + second_count)",
    "inputFormatHint": "Enter the exact printed integer",
    "hint": "Count `\"A\"`s (5) and `\"B\"`s/`\"R\"`s (2) in `\"ABRACADABRA\"`.",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "5510135325e109d0376c0576a214ef9b9c2add8ddbf06590f67846a28f23344e"
    ]
  },
  {
    "id": "ce_py_hard_s1",
    "languageId": "python",
    "difficulty": "hard",
    "stage": 1,
    "archetype": "predict_output",
    "archetypeLabel": "Output Prediction",
    "title": "Late-Binding Closure Trap",
    "storyHook": "Predict what late-bound lambda closures return when invoked after the loop.",
    "prompt": "What exact integer is printed?",
    "codeSnippet": "funcs = [lambda x: x + i for i in range(4)]\nprint(funcs[0](10) + funcs[2](10))",
    "inputFormatHint": "Enter the exact printed integer",
    "hint": "All lambdas close over the same loop variable `i`, whose final value after `range(4)` is `3`!",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "a1b67f5c3f85261c6b57408a81bb3a1791f9bf9e30cdad1a8976f23ceb732101"
    ]
  },
  {
    "id": "ce_py_hard_s2",
    "languageId": "python",
    "difficulty": "hard",
    "stage": 2,
    "archetype": "debug_error",
    "archetypeLabel": "Bug Forensics",
    "title": "Nonlocal Counter Scope Repair",
    "storyHook": "The nested closure fails with `UnboundLocalError` when incrementing `ticks`.",
    "prompt": "Write the exact 2-word Python statement needed on the first line inside `step()` to bind `ticks` to the enclosing scope.",
    "codeSnippet": "def make_clock():\n    ticks = 0\n    def step():\n        # ADD STATEMENT HERE\n        ticks += 1\n        return ticks\n    return step",
    "inputFormatHint": "Enter the two-word statement (e.g. global ticks)",
    "hint": "Use Python’s keyword for enclosing (non-global) lexical scope variables.",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "eff2ed2be631134523c6e415dff7e576b3f02c271b642fd53ff1fee65b59c72e"
    ]
  },
  {
    "id": "ce_py_hard_s3",
    "languageId": "python",
    "difficulty": "hard",
    "stage": 3,
    "archetype": "complete_code",
    "archetypeLabel": "Missing Code Completion",
    "title": "Bisect Left Insertion Gate",
    "storyHook": "Maintain sorted firewall thresholds in `O(log N)` binary search.",
    "prompt": "Fill in `___` with the `bisect` function name that finds the leftmost insertion index for `target`.",
    "codeSnippet": "import bisect\ngates = [10, 20, 20, 35, 50]\nidx = bisect.___(gates, 20) # must return 1",
    "inputFormatHint": "Enter the exact function name from bisect",
    "hint": "It ends with `_left`.",
    "normalizationMode": "code_compact",
    "offlineAnswerDigests": [
      "c4f5f045be4552a91d760c4bc3390ff486ae61c77b1fa9e866b47fac2fae2e6b"
    ]
  },
  {
    "id": "ce_py_hard_s4",
    "languageId": "python",
    "difficulty": "hard",
    "stage": 4,
    "archetype": "logic_challenge",
    "archetypeLabel": "Logic Trace Challenge",
    "title": "Min-Heap Priority Extraction",
    "storyHook": "Simulate `heapq` push/pop operations to compute the Neural Key.",
    "prompt": "What integer is stored in `signal`?",
    "codeSnippet": "import heapq\nh = [9, 4, 7]\nheapq.heapify(h)\nheapq.heappush(h, 2)\na = heapq.heappop(h)\nheapq.heappush(h, 5)\nb = heapq.heappop(h)\nsignal = a * 10 + b + h[0]",
    "inputFormatHint": "Enter the exact integer value of signal",
    "hint": "Min-heap pops smallest first: `a = 2`, then heap has `[4, 5, 7, 9]`, `b = 4`, remaining `h[0] = 5`.",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "ea5825ade1c966bdc7c85cb08d5a1f59c90f2904f24b3e6539dd6e69a2008e48"
    ]
  },
  {
    "id": "ce_py_hard_s5",
    "languageId": "python",
    "difficulty": "hard",
    "stage": 5,
    "archetype": "final_master_challenge",
    "archetypeLabel": "Master Vault Challenge",
    "title": "Memoized Grid Paths Master Cipher",
    "storyHook": "Count dynamic-programming lattice paths across the blocked cyber grid.",
    "prompt": "What integer is printed by `print(dp[2][2])`?",
    "codeSnippet": "dp = [[0] * 3 for _ in range(3)]\ndp[0][0] = 1\nblocked = {(1, 1)}\nfor r in range(3):\n    for c in range(3):\n        if (r, c) in blocked or (r == 0 and c == 0):\n            continue\n        up = dp[r - 1][c] if r > 0 else 0\n        left = dp[r][c - 1] if c > 0 else 0\n        dp[r][c] = up + left\nprint(dp[2][2] * 17)",
    "inputFormatHint": "Enter the exact integer printed",
    "hint": "In a 3x3 grid with center `(1,1)` blocked, only the 2 outer perimeter paths reach `(2,2)`. Multiply by 17.",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "9c856c1d2c1db2b41f4eef4ae2610e017c4dbf1e0da279cde223c464a9353ead"
    ]
  },
  {
    "id": "ce_js_easy_s1",
    "languageId": "javascript",
    "difficulty": "easy",
    "stage": 1,
    "archetype": "predict_output",
    "archetypeLabel": "Output Prediction",
    "title": "Nullish Coalescing Relay",
    "storyHook": "Determine how `??` handles `0` versus `null` in ES2020.",
    "prompt": "What exact string is logged to the console?",
    "codeSnippet": "const a = 0 ?? 42;\nconst b = null ?? 9;\nconsole.log(`${a}-${b}`);",
    "inputFormatHint": "Enter the exact logged output (e.g. 42-9)",
    "hint": "`??` only falls back on `null` or `undefined` — so `0` is preserved!",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "3934712170d486cf8fe67bbacae2816b0edb0429e26956d486af2e82e5a6d459"
    ]
  },
  {
    "id": "ce_js_easy_s2",
    "languageId": "javascript",
    "difficulty": "easy",
    "stage": 2,
    "archetype": "debug_error",
    "archetypeLabel": "Bug Forensics",
    "title": "Strict Equality Guard Fix",
    "storyHook": "Loose coercion lets string `\"0\"` slip past a numeric check.",
    "prompt": "Replace `==` with the strict equality comparison expression testing `token` against number `0`.",
    "codeSnippet": "// BUG: \"0\" == 0 coerces to true!\nif (token == 0) {\n  grantKey();\n}",
    "inputFormatHint": "Enter the strict equality expression (e.g. token === 0)",
    "hint": "Use triple equals `===` in JavaScript to prevent implicit type coercion.",
    "normalizationMode": "code_compact",
    "offlineAnswerDigests": [
      "a10586a7dd7b636fd19cecdef2fc0e73a5bcb5a87e697df9fd7955eb84678f20",
      "3e8686acc487ee2d687ea2ab593b7c7232f651406542aae3a2ad6aafa005062e"
    ]
  },
  {
    "id": "ce_js_easy_s3",
    "languageId": "javascript",
    "difficulty": "easy",
    "stage": 3,
    "archetype": "complete_code",
    "archetypeLabel": "Missing Code Completion",
    "title": "Firewall Array Filter Pipeline",
    "storyHook": "Keep only active sensors (`score >= 50`) in a new array.",
    "prompt": "Fill in `___` with the built-in `Array.prototype` method that keeps elements matching a predicate.",
    "codeSnippet": "const scores = [30, 55, 80, 20, 95];\nconst active = scores.___(s => s >= 50);",
    "inputFormatHint": "Enter only the array method name",
    "hint": "Returns a subset array of elements for which the callback returns `true`.",
    "normalizationMode": "code_compact",
    "offlineAnswerDigests": [
      "f41208970df7e6949aeb11cac53ddc2aa053ff25ef47cff4d35737594c24fa7a"
    ]
  },
  {
    "id": "ce_js_easy_s4",
    "languageId": "javascript",
    "difficulty": "easy",
    "stage": 4,
    "archetype": "logic_challenge",
    "archetypeLabel": "Logic Trace Challenge",
    "title": "Array Reduce Neural Accumulator",
    "storyHook": "Evaluate the `reduce` pipeline to unlock Key 04.",
    "prompt": "What number is stored in `key`?",
    "codeSnippet": "const nums = [2, 3, 4];\nconst key = nums.reduce((acc, n) => acc + n * 2, 5);",
    "inputFormatHint": "Enter the final numeric value of key",
    "hint": "Initial `acc` is `5`, then add `4`, `6`, and `8`.",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "b5dcca7e4a23223fe0f616e9be4ddb3dafdb8d501e593af6b95dfdbe7118b51a"
    ]
  },
  {
    "id": "ce_js_easy_s5",
    "languageId": "javascript",
    "difficulty": "easy",
    "stage": 5,
    "archetype": "final_master_challenge",
    "archetypeLabel": "Master Vault Challenge",
    "title": "Destructured Object Vault Lock",
    "storyHook": "Trace destructuring defaults and rest properties to unlock the exit.",
    "prompt": "What exact number is logged?",
    "codeSnippet": "const cfg = { port: 80, retries: undefined };\nconst { port = 3000, retries = 4, host = \"x\" } = cfg;\nconsole.log(port + retries * 5 + host.length);",
    "inputFormatHint": "Enter the exact number logged",
    "hint": "`port` is `80`, `retries` uses default `4` (since property is `undefined`), `host.length` is `1`.",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "59b66ebd6b9fc426a2ec4d449e9602a498078685eb564ec79cdade450ca64e2a"
    ]
  },
  {
    "id": "ce_js_medium_s1",
    "languageId": "javascript",
    "difficulty": "medium",
    "stage": 1,
    "archetype": "predict_output",
    "archetypeLabel": "Output Prediction",
    "title": "Microtask Event Loop Order",
    "storyHook": "Determine exact execution order between synchronous code, Promises, and `setTimeout`.",
    "prompt": "What exact 3-digit sequence is logged?",
    "codeSnippet": "const log = [];\nsetTimeout(() => log.push(1), 0);\nPromise.resolve().then(() => log.push(2));\nlog.push(3);\nsetTimeout(() => console.log(log.join(\"\")), 10);",
    "inputFormatHint": "Enter the 3 digits without spaces (e.g. 123)",
    "hint": "Synchronous (`3`) runs first, then Promise microtask (`2`), then macrotask timer (`1`).",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "6f9e9c57621637531142284d867406760c9914e57b0aa09d0cca801e4ea99158"
    ]
  },
  {
    "id": "ce_js_medium_s2",
    "languageId": "javascript",
    "difficulty": "medium",
    "stage": 2,
    "archetype": "debug_error",
    "archetypeLabel": "Bug Forensics",
    "title": "Numeric Array Sort Defect",
    "storyHook": "Default `.sort()` sorts numbers lexicographically (`[10, 2, 30]`).",
    "prompt": "Write the ascending comparator arrow function body `___` inside `nums.sort((a, b) => ___)`!",
    "codeSnippet": "const nums = [30, 2, 10];\nnums.sort((a, b) => ___);",
    "inputFormatHint": "Enter the subtraction expression (e.g. a - b)",
    "hint": "Subtract the second parameter from the first for ascending numeric sort.",
    "normalizationMode": "code_compact",
    "offlineAnswerDigests": [
      "9e6169257d2d94be59cad2fe69af0652539e4610c9cb4c0e02e4e306b9a33697"
    ]
  },
  {
    "id": "ce_js_medium_s3",
    "languageId": "javascript",
    "difficulty": "medium",
    "stage": 3,
    "archetype": "complete_code",
    "archetypeLabel": "Missing Code Completion",
    "title": "Firewall Deduplication Set",
    "storyHook": "Convert a `Set` of unique IPs back into an array cleanly.",
    "prompt": "Fill in `___` with the static `Array` method that converts an iterable `Set` into an Array.",
    "codeSnippet": "const unique = Array.___(new Set([1, 2, 2, 3]));",
    "inputFormatHint": "Enter only the method name on Array",
    "hint": "`Array.____(iterable)` creates a new Array instance from any iterable.",
    "normalizationMode": "code_compact",
    "offlineAnswerDigests": [
      "6bb91cbcb10eba45f360a6877bbfb50dba882e4e07fe2ab4ec28e4e0feaa9c6b"
    ]
  },
  {
    "id": "ce_js_medium_s4",
    "languageId": "javascript",
    "difficulty": "medium",
    "stage": 4,
    "archetype": "logic_challenge",
    "archetypeLabel": "Logic Trace Challenge",
    "title": "Closure State Multiplexer",
    "storyHook": "Two independent closure instances track separate private states.",
    "prompt": "What number does `c1(3) + c2(5) + c1(2)` evaluate to?",
    "codeSnippet": "function counter(seed) {\n  let n = seed;\n  return (step) => (n += step);\n}\nconst c1 = counter(10);\nconst c2 = counter(20);\nconst out = c1(3) + c2(5) + c1(2);",
    "inputFormatHint": "Enter the exact numeric value of out",
    "hint": "`c1(3)` -> 13, `c2(5)` -> 25, `c1(2)` -> 15 (adds to 13!). Sum all three return values.",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "9ea16b55053da06845ded85057dbc093f9e37695258a550de914740eda6c9d38"
    ]
  },
  {
    "id": "ce_js_medium_s5",
    "languageId": "javascript",
    "difficulty": "medium",
    "stage": 5,
    "archetype": "final_master_challenge",
    "archetypeLabel": "Master Vault Challenge",
    "title": "Map & flatMap Master Decoder",
    "storyHook": "Combine `flatMap` expansion with `Map` key accumulation.",
    "prompt": "What number is printed by `console.log(code)`?",
    "codeSnippet": "const pairs = [[1, 2], [2, 3], [3, 4]];\nconst flat = pairs.flatMap(([a, b]) => [a + b]);\nconst m = new Map();\nfor (const v of flat) m.set(v, (m.get(v) ?? 0) + 1);\nconst code = flat.reduce((s, v) => s + v, 0) * m.size;\nconsole.log(code);",
    "inputFormatHint": "Enter the exact printed integer",
    "hint": "`flat` is `[3, 5, 7]` (sum `15`), and all 3 sums are distinct so `m.size` is `3`.",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "24dbedc29fc77933f703b636e0b2305f986730222f909ba7479e581ad4500215"
    ]
  },
  {
    "id": "ce_js_hard_s1",
    "languageId": "javascript",
    "difficulty": "hard",
    "stage": 1,
    "archetype": "predict_output",
    "archetypeLabel": "Output Prediction",
    "title": "Async/Await Microtask Interleaving",
    "storyHook": "Trace suspension points across `await` boundaries.",
    "prompt": "What exact string is logged?",
    "codeSnippet": "const seq = [];\nasync function run() {\n  seq.push(\"A\");\n  await Promise.resolve();\n  seq.push(\"B\");\n}\nrun();\nseq.push(\"C\");\nPromise.resolve().then(() => console.log(seq.join(\"\")));",
    "inputFormatHint": "Enter the exact uppercase letters logged (e.g. ABC)",
    "hint": "`run()` pushes `\"A\"` synchronously before yielding at `await`; `\"C\"` runs synchronously next; then `\"B\"` resumes before the second `.then`.",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "a742dabaaa57606ad89b287ef764b4b05cc064f146e2fcdaa3442a54f3497896"
    ]
  },
  {
    "id": "ce_js_hard_s2",
    "languageId": "javascript",
    "difficulty": "hard",
    "stage": 2,
    "archetype": "debug_error",
    "archetypeLabel": "Bug Forensics",
    "title": "Lost `this` Receiver Binding Fix",
    "storyHook": "Passing `vault.read` as a callback loses its `this` receiver.",
    "prompt": "Complete `vault.read.___(vault)` with the `Function.prototype` method that permanently binds `this` without invoking immediately.",
    "codeSnippet": "const vault = { pin: 77, read() { return this.pin; } };\nconst safeRead = vault.read.___(vault);",
    "inputFormatHint": "Enter the 4-letter method name",
    "hint": "Unlike `call` and `apply`, this method returns a new bound function.",
    "normalizationMode": "code_compact",
    "offlineAnswerDigests": [
      "b26e14994a25085e1e892169c017dcb641ecc7ea5a7716ae48458c7f89cd8de5"
    ]
  },
  {
    "id": "ce_js_hard_s3",
    "languageId": "javascript",
    "difficulty": "hard",
    "stage": 3,
    "archetype": "complete_code",
    "archetypeLabel": "Missing Code Completion",
    "title": "Deep Clone Isolation Gate",
    "storyHook": "Shallow spread `{ ...obj }` leaks nested object mutations across firewall states.",
    "prompt": "Enter the modern built-in global function name `___` that deep-clones structured JS objects natively.",
    "codeSnippet": "const copy = ___(originalState);",
    "inputFormatHint": "Enter the exact camelCase global function name",
    "hint": "Standardized across modern browsers & Node 17+: `structured_____`.",
    "normalizationMode": "code_compact",
    "offlineAnswerDigests": [
      "f693ba3effc3c07bd974e8cfaf4b2be78f1457641a5021025a5da9746818c590"
    ]
  },
  {
    "id": "ce_js_hard_s4",
    "languageId": "javascript",
    "difficulty": "hard",
    "stage": 4,
    "archetype": "logic_challenge",
    "archetypeLabel": "Logic Trace Challenge",
    "title": "Generator Two-Way `.next(val)` Protocol",
    "storyHook": "Values passed to `.next(arg)` replace the suspended `yield` expression!",
    "prompt": "What number is returned in `step3.value`?",
    "codeSnippet": "function* cipher() {\n  const x = yield 4;\n  const y = yield x * 3;\n  return x + y;\n}\nconst it = cipher();\nconst s1 = it.next();      // yields 4\nconst s2 = it.next(5);     // x becomes 5\nconst step3 = it.next(s2.value - 2);",
    "inputFormatHint": "Enter the exact numeric value of step3.value",
    "hint": "`x = 5`, so `s2.value` is `15`. Then `y = 15 - 2 = 13`, and `x + y = 5 + 13`.",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "80f62cc3b0e13b3fc8e50fb906c0b4294bcaf24a58ecc0d6eab53c519c21417f"
    ]
  },
  {
    "id": "ce_js_hard_s5",
    "languageId": "javascript",
    "difficulty": "hard",
    "stage": 5,
    "archetype": "final_master_challenge",
    "archetypeLabel": "Master Vault Challenge",
    "title": "Monotonic Stack Span Master Key",
    "storyHook": "Trace the monotonic stack algorithm to unlock the final vault door.",
    "prompt": "What exact integer is printed to the console?",
    "codeSnippet": "const arr = [6, 3, 4, 2, 5];\nconst st = [];\nlet score = 0;\nfor (let i = 0; i < arr.length; i++) {\n  while (st.length && arr[st[st.length - 1]] <= arr[i]) {\n    score += arr[st.pop()];\n  }\n  st.push(i);\n}\nconsole.log(score * 10 + st.length);",
    "inputFormatHint": "Enter the exact printed integer",
    "hint": "Popped values: at `4` pops `3`; at `5` pops `2`, `4`. Total `score = 3 + 2 + 4 = 9`. Remaining stack indices `[0, 4]` (`length = 2`).",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "40174eab411e0f0c19ea4432911bdcdb749a5904fb741597523a24514ffd28d6"
    ]
  },
  {
    "id": "ce_cpp_easy_s1",
    "languageId": "cpp",
    "difficulty": "easy",
    "stage": 1,
    "archetype": "predict_output",
    "archetypeLabel": "Output Prediction",
    "title": "Reference Alias Signal",
    "storyHook": "Track lvalue reference mutation on the C++ airlock controller.",
    "prompt": "What integer is sent to `std::cout`?",
    "codeSnippet": "#include <iostream>\nint main() {\n    int core = 12;\n    int &ref = core;\n    ref += 8;\n    std::cout << core;\n}",
    "inputFormatHint": "Enter the exact printed integer",
    "hint": "`ref` aliases `core` directly, so modifying `ref` modifies `core`.",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "1ecb11cb5cb566788c6f06322d863048075f9aa3873dfd6e0bc1e40c67d0d163"
    ]
  },
  {
    "id": "ce_cpp_easy_s2",
    "languageId": "cpp",
    "difficulty": "easy",
    "stage": 2,
    "archetype": "debug_error",
    "archetypeLabel": "Bug Forensics",
    "title": "Vector Bounds Access Repair",
    "storyHook": "The loop accesses `v[v.size()]` one element past the end.",
    "prompt": "Write the corrected expression using `v` to read the LAST element of non-empty `std::vector<int> v`.",
    "codeSnippet": "std::vector<int> v = {10, 20, 30};\n// BUG: v[v.size()] is out-of-bounds!\nint last = ___;",
    "inputFormatHint": "Enter a valid C++ expression (e.g. v.back())",
    "hint": "Use `v.back()` or `v[v.size() - 1]`.",
    "normalizationMode": "code_compact",
    "offlineAnswerDigests": [
      "2fef3409e07a012097845cc15db1621da6fa056ceaffa2def57c56c74dde9034",
      "4d775b3f764516f89575eaae44385235070d8c6905a41ea4dbdf6f768feb8d6c",
      "59323b6486e74f814f760079f1a1fc4543468f52bafd6686c7a2c87fa2c1599b"
    ]
  },
  {
    "id": "ce_cpp_easy_s3",
    "languageId": "cpp",
    "difficulty": "easy",
    "stage": 3,
    "archetype": "complete_code",
    "archetypeLabel": "Missing Code Completion",
    "title": "Firewall Vector Append",
    "storyHook": "Append the verified port ID to the end of `std::vector<int> ports`.",
    "prompt": "Fill in `___` with the standard `std::vector` method that appends an element at the end.",
    "codeSnippet": "std::vector<int> ports = {80, 443};\nports.___(8080);",
    "inputFormatHint": "Enter the method name (e.g. push_back)",
    "hint": "Standard STL sequence append method: `push_____` or `emplace_____`.",
    "normalizationMode": "code_compact",
    "offlineAnswerDigests": [
      "c9200bddf8dbb22935820eb47827916846641adb7f8bd9bc0af10ab3a9dcfa00",
      "af0692759c3d4c0f44582875aab1615e48ba047aa00895bd03afebd13bb51354"
    ]
  },
  {
    "id": "ce_cpp_easy_s4",
    "languageId": "cpp",
    "difficulty": "easy",
    "stage": 4,
    "archetype": "logic_challenge",
    "archetypeLabel": "Logic Trace Challenge",
    "title": "Range-For Reference Multiplier",
    "storyHook": "Trace in-place mutation via `auto &x` followed by summation.",
    "prompt": "What is the final value of `sum`?",
    "codeSnippet": "int arr[] = {1, 3, 5};\nfor (auto &x : arr) { x += 2; }\nint sum = arr[0] + arr[1] + arr[2];",
    "inputFormatHint": "Enter the exact integer value of sum",
    "hint": "Array becomes `{3, 5, 7}`.",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "c6e5cb3de35a91f753b7d2b92930745e7569d7f74b015c3b9755ca143770db14"
    ]
  },
  {
    "id": "ce_cpp_easy_s5",
    "languageId": "cpp",
    "difficulty": "easy",
    "stage": 5,
    "archetype": "final_master_challenge",
    "archetypeLabel": "Master Vault Challenge",
    "title": "std::string Substring Master Lock",
    "storyHook": "Combine `std::string::substr` and `length()` to compute the Master Key.",
    "prompt": "What exact string is printed?",
    "codeSnippet": "#include <iostream>\n#include <string>\nint main() {\n    std::string s = \"CYBERVAULT\";\n    std::string sub = s.substr(5, 3);\n    std::cout << sub << s.length();\n}",
    "inputFormatHint": "Enter the exact output (letters + digits)",
    "hint": "`substr(5, 3)` extracts 3 characters starting at 0-based index 5, followed immediately by the total string length.",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "9b1ac65e862c60ff9b846d121b4f8da550c87285ba7214cbfbdcda4fa1a8c985"
    ]
  },
  {
    "id": "ce_cpp_medium_s1",
    "languageId": "cpp",
    "difficulty": "medium",
    "stage": 1,
    "archetype": "predict_output",
    "archetypeLabel": "Output Prediction",
    "title": "RAII Constructor/Destructor Trace",
    "storyHook": "Track LIFO stack unwinding order of C++ automatic objects.",
    "prompt": "What exact character sequence is printed?",
    "codeSnippet": "#include <iostream>\nstruct Lock {\n    char id;\n    Lock(char c) : id(c) { std::cout << id; }\n    ~Lock() { std::cout << id; }\n};\nint main() {\n    Lock a('A');\n    { Lock b('B'); }\n    Lock c('C');\n}",
    "inputFormatHint": "Enter the exact 6-letter output",
    "hint": "`a` constructs (`A`), inner block constructs & destroys `b` (`BB`), then `c` constructs (`C`), then `main` destroys `c` then `a` (`CA`).",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "344bb4aa22d9d18a9a4dc8d52296ce5e0293dacab96ef37d82c3ba27e08987e1"
    ]
  },
  {
    "id": "ce_cpp_medium_s2",
    "languageId": "cpp",
    "difficulty": "medium",
    "stage": 2,
    "archetype": "debug_error",
    "archetypeLabel": "Bug Forensics",
    "title": "Polymorphic Base Destructor Leak",
    "storyHook": "Deleting a derived lock through `Base*` skips `~Derived()` without one keyword.",
    "prompt": "Which C++ keyword must precede `~Base() = default;` to prevent polymorphic memory leaks?",
    "codeSnippet": "class Base {\npublic:\n    // ADD KEYWORD BEFORE ~Base()\n    ~Base() = default;\n};",
    "inputFormatHint": "Enter the single C++ keyword",
    "hint": "Enables dynamic dispatch on destructor calls.",
    "normalizationMode": "code_compact",
    "offlineAnswerDigests": [
      "432720fc12da577eb88eb184c5d6e8473e40f81dfaea7915f9f20b0ed0cc98e4"
    ]
  },
  {
    "id": "ce_cpp_medium_s3",
    "languageId": "cpp",
    "difficulty": "medium",
    "stage": 3,
    "archetype": "complete_code",
    "archetypeLabel": "Missing Code Completion",
    "title": "Unique Pointer Factory Allocation",
    "storyHook": "Allocate an exception-safe `std::unique_ptr<int>` without raw `new`.",
    "prompt": "Fill in `___` with the C++14 `<memory>` factory template name.",
    "codeSnippet": "auto ptr = std::___<int>(42);",
    "inputFormatHint": "Enter the template function name (without std:: or <int>)",
    "hint": "Companion to `make_shared`, for exclusive ownership.",
    "normalizationMode": "code_compact",
    "offlineAnswerDigests": [
      "6572aee6d1d2504bb617cf360afe225ab6bc49c38857ab6a8a787601adfeb43e"
    ]
  },
  {
    "id": "ce_cpp_medium_s4",
    "languageId": "cpp",
    "difficulty": "medium",
    "stage": 4,
    "archetype": "logic_challenge",
    "archetypeLabel": "Logic Trace Challenge",
    "title": "std::map Ordered Key Accumulation",
    "storyHook": "Remember that `std::map` iterates keys in sorted ascending order!",
    "prompt": "What integer value is computed in `acc`?",
    "codeSnippet": "std::map<int, int> m;\nm[3] = 4;\nm[1] = 2;\nm[2] = 5;\nint acc = 0, step = 1;\nfor (auto &[k, v] : m) {\n    acc += v * step;\n    step++;\n}",
    "inputFormatHint": "Enter the exact integer value of acc",
    "hint": "Sorted key order is `k=1 (v=2, step=1)`, `k=2 (v=5, step=2)`, `k=3 (v=4, step=3)`.",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "47fc05997f73c397d8b26b5f5732b8d05578153783634b9b7b70a2a82bd86e53"
    ]
  },
  {
    "id": "ce_cpp_medium_s5",
    "languageId": "cpp",
    "difficulty": "medium",
    "stage": 5,
    "archetype": "final_master_challenge",
    "archetypeLabel": "Master Vault Challenge",
    "title": "Mutable Lambda Capture Vault",
    "storyHook": "Compare by-value `mutable` lambda state versus outer variable state.",
    "prompt": "What integer is printed to `std::cout`?",
    "codeSnippet": "#include <iostream>\nint main() {\n    int seed = 10;\n    auto bump = [seed]() mutable {\n        seed += 5;\n        return seed;\n    };\n    int r1 = bump();\n    int r2 = bump();\n    std::cout << (r1 + r2 + seed);\n}",
    "inputFormatHint": "Enter the exact printed integer",
    "hint": "Lambda copy goes `10 -> 15` (`r1=15`) then `15 -> 20` (`r2=20`), while outer `seed` stays `10`!",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "4ba2f83ae5c2a25b91b8ecbeb097217e23210d5894531bdfac76c9c965144e53"
    ]
  },
  {
    "id": "ce_cpp_hard_s1",
    "languageId": "cpp",
    "difficulty": "hard",
    "stage": 1,
    "archetype": "predict_output",
    "archetypeLabel": "Output Prediction",
    "title": "Move Semantics Ownership Transfer",
    "storyHook": "Predict vector sizes after `std::move` transfers buffer ownership.",
    "prompt": "What exact text is printed?",
    "codeSnippet": "#include <iostream>\n#include <vector>\n#include <utility>\nint main() {\n    std::vector<int> a = {1, 2, 3, 4};\n    std::vector<int> b = std::move(a);\n    b.push_back(5);\n    std::cout << a.size() << \"-\" << b.size();\n}",
    "inputFormatHint": "Enter the exact output (e.g. 4-5)",
    "hint": "Move-constructing `std::vector` steals `a`’s internal buffer, leaving `a.size() == 0` and `b.size() == 5`.",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "650ee31def6e387652644853fcf8dfdf2800ce2dea84ccc026fe70b7baa08017"
    ]
  },
  {
    "id": "ce_cpp_hard_s2",
    "languageId": "cpp",
    "difficulty": "hard",
    "stage": 2,
    "archetype": "debug_error",
    "archetypeLabel": "Bug Forensics",
    "title": "Erase-Remove Idiom Defect",
    "storyHook": "`std::remove` shifts elements without shrinking the vector unless paired with `erase`.",
    "prompt": "Fill in the second argument `___` to `v.erase(it, ___)` so all removed trailing slots are erased.",
    "codeSnippet": "auto it = std::remove(v.begin(), v.end(), 0);\nv.erase(it, ___);",
    "inputFormatHint": "Enter the iterator expression on v",
    "hint": "Erase from the new logical end `it` up to the physical end of `v`.",
    "normalizationMode": "code_compact",
    "offlineAnswerDigests": [
      "27912629fee37cc356e763d423241b913c3840ee09db90932c747373c5c3209d",
      "5e9591a02b462b0cee2af52daf744d296a44de08703aadd2c5564f1e51050ede"
    ]
  },
  {
    "id": "ce_cpp_hard_s3",
    "languageId": "cpp",
    "difficulty": "hard",
    "stage": 3,
    "archetype": "complete_code",
    "archetypeLabel": "Missing Code Completion",
    "title": "Perfect Forwarding Utility",
    "storyHook": "Preserve lvalue/rvalue value category across forwarding references `T&&`.",
    "prompt": "Fill in `___` with the `<utility>` cast template name used for perfect forwarding.",
    "codeSnippet": "template <typename T>\nvoid relay(T&& arg) {\n    sink(std::___<T>(arg));\n}",
    "inputFormatHint": "Enter the template name (without std:: or <T>)",
    "hint": "Forwards lvalues as lvalues and rvalues as rvalues.",
    "normalizationMode": "code_compact",
    "offlineAnswerDigests": [
      "26e4327c2dc43cbe67bf876d4db933ebc6bc49959308ba95b330edf4efc46e09"
    ]
  },
  {
    "id": "ce_cpp_hard_s4",
    "languageId": "cpp",
    "difficulty": "hard",
    "stage": 4,
    "archetype": "logic_challenge",
    "archetypeLabel": "Logic Trace Challenge",
    "title": "Priority Queue Max-Heap Synthesis",
    "storyHook": "`std::priority_queue<int>` is a max-heap by default.",
    "prompt": "What integer value is stored in `code`?",
    "codeSnippet": "std::priority_queue<int> pq;\nfor (int x : {4, 9, 2, 7}) pq.push(x);\nint a = pq.top(); pq.pop();\npq.push(8);\nint b = pq.top(); pq.pop();\nint code = a * 10 + b + pq.top();",
    "inputFormatHint": "Enter the exact integer value of code",
    "hint": "`a = 9`, then push `8` -> heap has `{8, 7, 4, 2}` -> `b = 8`, remaining `pq.top() = 7`.",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "ba788032c462b84ffc03702431150842bea68ec33cd56b1b8649e84bcd9e2803"
    ]
  },
  {
    "id": "ce_cpp_hard_s5",
    "languageId": "cpp",
    "difficulty": "hard",
    "stage": 5,
    "archetype": "final_master_challenge",
    "archetypeLabel": "Master Vault Challenge",
    "title": "Constexpr Fold Expression Vault",
    "storyHook": "Evaluate the C++17 variadic fold expression and `lower_bound` offset at compile/run time.",
    "prompt": "What integer is printed to `std::cout`?",
    "codeSnippet": "#include <iostream>\n#include <algorithm>\n#include <vector>\ntemplate <typename... Args>\nconstexpr int fold_sum(Args... args) {\n    return (10 + ... + args);\n}\nint main() {\n    constexpr int base = fold_sum(3, 5, 7);\n    std::vector<int> v = {10, 20, 25, 30, 40};\n    auto it = std::lower_bound(v.begin(), v.end(), base);\n    std::cout << (base + (it - v.begin()) * 6);\n}",
    "inputFormatHint": "Enter the exact printed integer",
    "hint": "`base = 10 + 3 + 5 + 7 = 25`. `lower_bound` finds `25` at index `2`. `25 + 2 * 6 = ?`.",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "a7ecb38154b6a4b6c519c13fe032c810cb087b79683b499333f4eac6a63d22e3"
    ]
  },
  {
    "id": "ce_java_easy_s1",
    "languageId": "java",
    "difficulty": "easy",
    "stage": 1,
    "archetype": "predict_output",
    "archetypeLabel": "Output Prediction",
    "title": "Java String Concatenation Precedence",
    "storyHook": "Evaluate left-to-right `+` operator associativity in Java.",
    "prompt": "What exact text does `System.out.print` output?",
    "codeSnippet": "System.out.print(3 + 4 + \"K\" + 2 + 5);",
    "inputFormatHint": "Enter the exact printed characters (e.g. 7K7)",
    "hint": "`3 + 4` adds numerically (`7`) before `\"K\"`, after which `+ 2` and `+ 5` concatenate as strings!",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "4278d51b7669c0e33212ca45b232e7f9d4f24e1d98acabf168fd82b3adb89d25"
    ]
  },
  {
    "id": "ce_java_easy_s2",
    "languageId": "java",
    "difficulty": "easy",
    "stage": 2,
    "archetype": "debug_error",
    "archetypeLabel": "Bug Forensics",
    "title": "String Reference Equality Defect",
    "storyHook": "`==` compares object references instead of string content in Java.",
    "prompt": "Write the safe Java expression checking whether `input` has the exact text `\"OPEN\"` (calling the method on `\"OPEN\"`).",
    "codeSnippet": "// BUG: == checks reference identity, not characters!\nif (input == \"OPEN\") { unlock(); }",
    "inputFormatHint": "Enter the `.equals(...)` expression on \"OPEN\"",
    "hint": "Call `\"OPEN\".equals(input)` so it is also null-safe!",
    "normalizationMode": "code_compact",
    "offlineAnswerDigests": [
      "aa4f4e16008d5dc945795d010b264e44975bb1b0687b9b7e8d9e4c1f140eff35",
      "60874fa78db8dfc15e63c6f069dfd5fd92f34e1dbf6e98fa37111bfa5bb43535"
    ]
  },
  {
    "id": "ce_java_easy_s3",
    "languageId": "java",
    "difficulty": "easy",
    "stage": 3,
    "archetype": "complete_code",
    "archetypeLabel": "Missing Code Completion",
    "title": "ArrayList Element Count",
    "storyHook": "Query the number of active sockets in a `java.util.ArrayList`.",
    "prompt": "Fill in `___` with the `ArrayList` method call (including `()`) that returns the element count.",
    "codeSnippet": "ArrayList<Integer> list = new ArrayList<>();\nlist.add(10);\nint count = list.___;",
    "inputFormatHint": "Enter the method call with parentheses (e.g. size())",
    "hint": "Arrays use `.length`, Strings use `.length()`, Collections use `.___()`.",
    "normalizationMode": "code_compact",
    "offlineAnswerDigests": [
      "0ca6581cf7cab97b58982268c8ac8eae2b34c3b036354c574fa26305658f8f79"
    ]
  },
  {
    "id": "ce_java_easy_s4",
    "languageId": "java",
    "difficulty": "easy",
    "stage": 4,
    "archetype": "logic_challenge",
    "archetypeLabel": "Logic Trace Challenge",
    "title": "Enhanced For-Each Gate Sum",
    "storyHook": "Trace integer division and modulo filtering across the array.",
    "prompt": "What integer value is stored in `acc`?",
    "codeSnippet": "int[] data = {5, 12, 7, 18, 9};\nint acc = 0;\nfor (int v : data) {\n    if (v > 8) acc += v / 3;\n}",
    "inputFormatHint": "Enter the exact integer value of acc",
    "hint": "Values `> 8` are `12` (`12/3=4`), `18` (`18/3=6`), and `9` (`9/3=3`).",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "416085b0e8afd584dbc7155f8f7b37df33ef2cd2951a95f43ce955d3abca887b"
    ]
  },
  {
    "id": "ce_java_easy_s5",
    "languageId": "java",
    "difficulty": "easy",
    "stage": 5,
    "archetype": "final_master_challenge",
    "archetypeLabel": "Master Vault Challenge",
    "title": "StringBuilder Reverse Vault Cipher",
    "storyHook": "Trace `StringBuilder` mutation to reveal the Master Key passkey.",
    "prompt": "What exact string is printed?",
    "codeSnippet": "StringBuilder sb = new StringBuilder(\"KEY\");\nsb.append(\"45\").reverse().deleteCharAt(1);\nSystem.out.print(sb.toString());",
    "inputFormatHint": "Enter the exact 4-character output",
    "hint": "Reverse the appended 5-character string first, then delete the character at 0-based index 1.",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "1f63bbaa90a199460c7f560e90795a1e6edb36d68d65b0d141c3ac761c981d1b"
    ]
  },
  {
    "id": "ce_java_medium_s1",
    "languageId": "java",
    "difficulty": "medium",
    "stage": 1,
    "archetype": "predict_output",
    "archetypeLabel": "Output Prediction",
    "title": "Integer Cache Autoboxing Boundary",
    "storyHook": "JVM caches boxed `Integer` instances only in `-128..127`.",
    "prompt": "What exact text is printed?",
    "codeSnippet": "Integer a1 = 100, a2 = 100;\nInteger b1 = 200, b2 = 200;\nSystem.out.print((a1 == a2) + \"-\" + (b1 == b2));",
    "inputFormatHint": "Enter the exact printed output (e.g. true-true)",
    "hint": "`100` hits the JVM `IntegerCache` (`true`), while `200` allocates distinct objects (`false`).",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "e0275a77236fb6b9808fb24e89670b508cc3d1ba1bf86e8b35528fc9c3e48ebf"
    ]
  },
  {
    "id": "ce_java_medium_s2",
    "languageId": "java",
    "difficulty": "medium",
    "stage": 2,
    "archetype": "debug_error",
    "archetypeLabel": "Bug Forensics",
    "title": "Try-With-Resources Auto-Close Fix",
    "storyHook": "Ensure `BufferedReader` closes automatically even when an exception occurs.",
    "prompt": "Which Java interface must a custom resource implement to be usable inside `try (MyLock lock = ...)`?",
    "codeSnippet": "public class MyLock implements ___ {\n    @Override public void close() { /* release */ }\n}",
    "inputFormatHint": "Enter the exact interface name",
    "hint": "Introduced in Java 7 (`java.lang.Auto_________`) or `java.io.Closeable`.",
    "normalizationMode": "code_compact",
    "offlineAnswerDigests": [
      "eda35655d79f1be8f113a7513b2cbc1fe752539ff71ca2b337c602a422c68c55",
      "395966c6a109bd52e8c9d7be80935fd003b3c65fcd703aff7c9a9d5918170735"
    ]
  },
  {
    "id": "ce_java_medium_s3",
    "languageId": "java",
    "difficulty": "medium",
    "stage": 3,
    "archetype": "complete_code",
    "archetypeLabel": "Missing Code Completion",
    "title": "HashMap Default Accumulation",
    "storyHook": "Increment frequency count cleanly when a key may not exist yet.",
    "prompt": "Fill in `___` with the `Map` method that returns a fallback value if the key is absent.",
    "codeSnippet": "counts.put(k, counts.___(k, 0) + 1);",
    "inputFormatHint": "Enter the camelCase Map method name",
    "hint": "Added in Java 8: `getOr_______`.",
    "normalizationMode": "code_compact",
    "offlineAnswerDigests": [
      "c2d565a17a0d6657880b7030a009ba6a097030647143ae0e6c905997e3198127"
    ]
  },
  {
    "id": "ce_java_medium_s4",
    "languageId": "java",
    "difficulty": "medium",
    "stage": 4,
    "archetype": "logic_challenge",
    "archetypeLabel": "Logic Trace Challenge",
    "title": "Java Stream Pipeline Checksum",
    "storyHook": "Trace `filter`, `map`, and `reduce` over the integer stream.",
    "prompt": "What integer value is produced in `res`?",
    "codeSnippet": "int res = List.of(2, 5, 8, 3, 6).stream()\n    .filter(n -> n % 2 == 0)\n    .mapToInt(n -> n / 2 + 1)\n    .sum();",
    "inputFormatHint": "Enter the exact integer value of res",
    "hint": "Evens are `2, 8, 6` -> mapped to `(1+1)=2`, `(4+1)=5`, `(3+1)=4`.",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "975ce16e98584e2658510d19bd8dfcaccb707a07aed18ff91892ec9ebaf45180"
    ]
  },
  {
    "id": "ce_java_medium_s5",
    "languageId": "java",
    "difficulty": "medium",
    "stage": 5,
    "archetype": "final_master_challenge",
    "archetypeLabel": "Master Vault Challenge",
    "title": "Polymorphic Dispatch Master Key",
    "storyHook": "Distinguish virtual instance method dispatch from static field/method binding.",
    "prompt": "What integer is printed?",
    "codeSnippet": "class Base {\n    int scale = 2;\n    int calc(int x) { return x * scale; }\n}\nclass Sub extends Base {\n    int scale = 5;\n    @Override int calc(int x) { return x * scale + 1; }\n}\nBase ref = new Sub();\nSystem.out.print(ref.calc(4) + ref.scale);",
    "inputFormatHint": "Enter the exact printed integer",
    "hint": "`ref.calc(4)` dispatches dynamically to `Sub.calc` (`4 * 5 + 1 = 21`), while field `ref.scale` binds statically to `Base.scale` (`2`)!",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "8133a552576917bb747bb6b029795745f37df80ba9b7aeda47583beaa6fde670"
    ]
  },
  {
    "id": "ce_java_hard_s1",
    "languageId": "java",
    "difficulty": "hard",
    "stage": 1,
    "archetype": "predict_output",
    "archetypeLabel": "Output Prediction",
    "title": "Finally Block Return Execution Trace",
    "storyHook": "Trace side-effects mutated inside `try` and `finally` when returning a primitive.",
    "prompt": "What exact output is printed?",
    "codeSnippet": "static int box = 1;\nstatic int probe() {\n    int local = 10;\n    try {\n        box += 2;\n        return local;\n    } finally {\n        local += 99;\n        box += 4;\n    }\n}\npublic static void main(String[] args) {\n    int r = probe();\n    System.out.print(r + \"-\" + box);\n}",
    "inputFormatHint": "Enter the exact output (e.g. 10-7)",
    "hint": "Return value `10` is copied before `finally` mutates `local`, whereas static `box` is updated by both `try` (`+2`) and `finally` (`+4`)!",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "e488dd013d94ce20af8c53eb3db27847d461dc85954e6be2966d677e21b2e0c4"
    ]
  },
  {
    "id": "ce_java_hard_s2",
    "languageId": "java",
    "difficulty": "hard",
    "stage": 2,
    "archetype": "debug_error",
    "archetypeLabel": "Bug Forensics",
    "title": "SQL Injection PreparedStatement Repair",
    "storyHook": "Raw string concatenation in JDBC opens an injection breach.",
    "prompt": "Fill in `___` with the `Connection` method name used to compile a parameterized `PreparedStatement`.",
    "codeSnippet": "PreparedStatement ps = conn.___(\"SELECT * FROM vaults WHERE code = ?\");\nps.setString(1, userCode);",
    "inputFormatHint": "Enter the camelCase method name on Connection",
    "hint": "`conn.prepare_________(\"...\")`.",
    "normalizationMode": "code_compact",
    "offlineAnswerDigests": [
      "22802932ac9b4a84375f26647090b0fc74ae79786cc6e1e0d66d5a238e0a9c9a"
    ]
  },
  {
    "id": "ce_java_hard_s3",
    "languageId": "java",
    "difficulty": "hard",
    "stage": 3,
    "archetype": "complete_code",
    "archetypeLabel": "Missing Code Completion",
    "title": "PECS Producer Wildcard Bound",
    "storyHook": "Allow reading `Number` items from `List<Integer>` or `List<Double>`.",
    "prompt": "Fill in the two-token bounded wildcard `___` inside `List<___>` using the PECS producer rule for `Number`.",
    "codeSnippet": "double sumAll(List<___> src) {\n    double s = 0;\n    for (Number n : src) s += n.doubleValue();\n    return s;\n}",
    "inputFormatHint": "Enter the wildcard bound (e.g. ? extends Number)",
    "hint": "Producer Extends, Consumer Super (`? extends ...`).",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "c80c76257603dc3d9a87d611875a825456afcd84a7aa7a9bc07e6e5887f79598"
    ]
  },
  {
    "id": "ce_java_hard_s4",
    "languageId": "java",
    "difficulty": "hard",
    "stage": 4,
    "archetype": "logic_challenge",
    "archetypeLabel": "Logic Trace Challenge",
    "title": "TreeMap Floor/Ceiling Navigation",
    "storyHook": "Navigate Red-Black Tree keys using `floorKey` and `higherKey`.",
    "prompt": "What integer is stored in `key`?",
    "codeSnippet": "TreeMap<Integer, Integer> tm = new TreeMap<>();\ntm.put(10, 1); tm.put(20, 4); tm.put(30, 9); tm.put(40, 16);\nint a = tm.get(tm.floorKey(25));\nint b = tm.get(tm.higherKey(20));\nint key = a * 10 + b;",
    "inputFormatHint": "Enter the exact integer value of key",
    "hint": "`floorKey(25)` is `20` (value `4`), and `higherKey(20)` is strictly greater -> `30` (value `9`).",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "84feb5a5551196381365ddee4161bce5a99e73846e219c9b49269b259b6505f9"
    ]
  },
  {
    "id": "ce_java_hard_s5",
    "languageId": "java",
    "difficulty": "hard",
    "stage": 5,
    "archetype": "final_master_challenge",
    "archetypeLabel": "Master Vault Challenge",
    "title": "Deque Sliding Window Maximum Vault",
    "storyHook": "Compute the sum of sliding-window maximums (`k = 3`) across the security stream.",
    "prompt": "What exact integer is printed?",
    "codeSnippet": "int[] nums = {2, 7, 3, 5, 9, 1};\nint k = 3, sumMax = 0;\nDeque<Integer> dq = new ArrayDeque<>();\nfor (int i = 0; i < nums.length; i++) {\n    while (!dq.isEmpty() && dq.peekFirst() <= i - k) dq.pollFirst();\n    while (!dq.isEmpty() && nums[dq.peekLast()] <= nums[i]) dq.pollLast();\n    dq.offerLast(i);\n    if (i >= k - 1) sumMax += nums[dq.peekFirst()];\n}\nSystem.out.print(sumMax);",
    "inputFormatHint": "Enter the exact printed integer",
    "hint": "Windows of size 3: `[2,7,3]->7`, `[7,3,5]->7`, `[3,5,9]->9`, `[5,9,1]->9`. Sum the 4 maximums.",
    "normalizationMode": "exact_trim",
    "offlineAnswerDigests": [
      "767e75ab263a32dc3de32b2d40d79ccafc4f4ca7ac67d6812acf4b1d61e66b32"
    ]
  }
]);
