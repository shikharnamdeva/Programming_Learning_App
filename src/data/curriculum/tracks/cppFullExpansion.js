/**
 * C++ Complete Curriculum Expansion — Brings C++ to 6 Published Units / 10 Published Levels (100 unique questions)
 * Original educational content grounded in cppreference.com & ISO C++ Core Guidelines.
 */

export const CPP_FULL_EXPANSION_LEVELS = [
  // Unit 1 (Beginner) — Level 2: Environment, Loops, Functions & Overloading
  {
    id: 'cpp_level_01_env',
    unitId: 'cpp_unit_01',
    languageId: 'cpp',
    unitOrder: 2,
    stage: 'beginner',
    status: 'published',
    title: 'Toolchain, Control Flow, Functions & Overloading',
    subtitle: 'g++/clang++ -std=c++20, range-for loops, function overloading, default arguments, and inline/constexpr',
    topic: 'C++ Compilation & Functions',
    subtopics: ['g++ -std=c++20 -Wall', 'Function Overloading', 'constexpr Compile-Time Math', 'Header Guards (#pragma once)'],
    estimatedMinutes: 16,
    references: ['https://en.cppreference.com/w/cpp/language/overload_resolution', 'https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines'],
    objectives: [
      'Compile C++ programs cleanly with `g++ -std=c++20 -Wall -Wextra -Wpedantic`.',
      'Overload functions cleanly by parameter count/type and leverage `constexpr` for zero-runtime-cost constants.',
      'Explain why C++ name-mangles function symbols (and when `extern "C"` is required).',
    ],
    concepts: [
      {
        heading: 'Overloading, Default Arguments & `constexpr`',
        body: 'Unlike C, C++ allows multiple functions with the same name as long as their parameter lists differ (return type alone cannot overload!). `constexpr` tells the compiler a value or pure function can be evaluated at compile time.',
        code: `constexpr int square(int n) { return n * n; }
int add(int a, int b) { return a + b; }
double add(double a, double b) { return a + b; }
static_assert(square(5) == 25);`,
      },
    ],
    realWorldApplication: 'High-performance math libraries and embedded firmware verify invariants at compile time using `constexpr` and `static_assert`.',
    questions: [
      { id: 'cpp_env_q01', type: 'mcq', difficulty: 'easy', prompt: 'Which GCC command compiles `app.cpp` using ISO C++20 with strict warnings?', options: ['gcc app.cpp', 'g++ -std=c++20 -Wall -Wextra app.cpp -o app', 'cpp run app.cpp', 'g++ --version app.cpp'], correctIndex: 1, hint: 'Use `g++` (not `gcc`) so the C++ standard library links automatically.', explanation: '`g++ -std=c++20 -Wall -Wextra` compiles modern C++ and links `libstdc++`.' },
      { id: 'cpp_env_q02', type: 'true_false', difficulty: 'easy', prompt: 'In C++, two functions inside the same scope can be overloaded solely by having different return types (identical parameter lists).', correctBoolean: false, hint: 'Callers can ignore return values, making the call ambiguous!', explanation: 'False! Overload resolution considers parameter types/count/cv-qualifiers, never return type alone.' },
      { id: 'cpp_env_q03', type: 'fill_blank', difficulty: 'easy', prompt: 'Which C++ keyword evaluates pure constant functions or values at compile time? `____ int limit = 1024;`', acceptedAnswers: ['constexpr'], caseInsensitive: false, hint: 'Combines `const` and `expr`.', explanation: '`constexpr` guarantees compile-time constant expression eligibility.' },
      { id: 'cpp_env_q04', type: 'mcq', difficulty: 'medium', prompt: 'Why does `static_assert(square(4) == 16);` catch bugs earlier than `assert(square(4) == 16);`?', options: ['It runs in a background thread', 'It fails at COMPILE time with zero runtime overhead', 'It prints stack traces to JSON', 'It auto-patches the code'], correctIndex: 1, hint: 'Zero runtime cost because verification happens during compilation.', explanation: '`static_assert` verifies constant expressions during compilation.' },
      { id: 'cpp_env_q05', type: 'predict_output', difficulty: 'easy', prompt: 'What prints when calling overloaded `area` with default height?', codeSnippet: `int area(int w, int h = 5) { return w * h; }\nint main() { std::cout << area(4); }`, options: ['4', '9', '20', 'Compilation Error'], correctIndex: 2, hint: '`h` defaults to `5`.', explanation: '`area(4)` uses `h = 5`, outputting `20`.' },
      { id: 'cpp_env_q06', type: 'mcq', difficulty: 'medium', prompt: 'What is **function name mangling** in C++?', options: ['A compiler bug', 'Encoding parameter types and namespaces into linker symbol names so overloaded functions stay distinct', 'Encrypting source files', 'Renaming `main()`'], correctIndex: 1, hint: 'Use `extern "C"` when exposing functions to C linkers.', explanation: 'Name mangling lets object files distinguish `foo(int)` from `foo(double)`.' },
      { id: 'cpp_env_q07', type: 'find_error', difficulty: 'medium', prompt: 'Why is defining a non-`inline` function body directly inside a header included by two `.cpp` files a linker error?', codeSnippet: `// math.h\nint triple(int x) { return x * 3; }`, options: ['Violates the One Definition Rule (ODR): both `.cpp` translation units emit duplicate `triple` symbols at link time', 'Functions cannot return `int` in headers', '`x * 3` overflows', 'Headers only allow comments'], correctIndex: 0, hint: 'Mark header function definitions `inline` or move definitions into a `.cpp` file.', explanation: 'The linker rejects multiple strong definitions unless the function is `inline` (or a template / `constexpr`).' },
      { id: 'cpp_env_q08', type: 'mcq', difficulty: 'easy', prompt: 'Which range-based loop iterates without copying each `std::string` element?', options: ['for (std::string s : words)', 'for (const auto &s : words)', 'for (int s : words)', 'for (std::string *s : words)'], correctIndex: 1, hint: 'Bind by `const auto &` for zero-copy read-only traversal.', explanation: '`const auto &s` avoids heap allocations/copies while protecting elements from mutation.' },
      { id: 'cpp_env_q09', type: 'arrange_code', difficulty: 'easy', prompt: 'Arrange lines for a `constexpr` helper verified at compile time:', blocks: [{ id: 'b1', code: 'constexpr int dbl(int n) { return n * 2; }' }, { id: 'b2', code: 'static_assert(dbl(6) == 12);' }, { id: 'b3', code: 'int main() { return 0; }' }], correctOrder: ['b1', 'b2', 'b3'], hint: 'Define `constexpr` function, assert at compile time, define `main()`.', explanation: 'Compiles cleanly only if `dbl(6) == 12`.' },
      { id: 'cpp_env_q10', type: 'debug_code', difficulty: 'easy', prompt: 'Fix the header guard directive typo so headers include only once per translation unit:', codeSnippet: `#pragma single`, acceptedFixes: ['#pragma once'], hint: 'Standard widely supported pragma is `#pragma once`.', explanation: '`#pragma once` prevents duplicate header inclusion within one translation unit.' },
    ],
  },

  // Unit 2 (Beginner) — Level 2: Arrays, std::array, Operator Overloading & Inheritance
  {
    id: 'cpp_level_02_ops',
    unitId: 'cpp_unit_02',
    languageId: 'cpp',
    unitOrder: 2,
    stage: 'beginner',
    status: 'published',
    title: 'std::array, Operator Overloading & Inheritance Hierarchy',
    subtitle: 'Fixed-size std::array vs C arrays, operator+/== overloading, friend stream insertion, and public inheritance',
    topic: 'C++ Value Types & Inheritance',
    subtopics: ['std::array<T, N>', 'Operator Overloading', 'friend operator<<', 'Public Inheritance & Slicing'],
    estimatedMinutes: 19,
    references: ['https://en.cppreference.com/w/cpp/container/array', 'https://en.cppreference.com/w/cpp/language/operators'],
    objectives: [
      'Prefer `std::array<T, N>` over raw C arrays so `.size()` and bounds checks never decay away.',
      'Overload binary operators (`+`, `==`, `<<`) cleanly while avoiding object slicing.',
    ],
    concepts: [
      {
        heading: 'Preventing Array Decay & Object Slicing',
        body: 'Passing a raw C array decays it to a pointer (`sizeof` loses length). `std::array<int, 4>` preserves `.size()` with zero runtime overhead. Similarly, passing a `Derived` object by VALUE to `void draw(Base b)` **slices** off derived members — always pass polymorphically by reference (`const Base &`) or pointer!',
        code: `#include <array>
struct Vec2 {
    int x, y;
    Vec2 operator+(const Vec2 &rhs) const { return {x + rhs.x, y + rhs.y}; }
};`,
      },
    ],
    realWorldApplication: 'Graphics/physics engines (Eigen, GLM) overload vector/matrix operators and pass base scene nodes by reference to eliminate object slicing.',
    questions: [
      { id: 'cpp_ops_q01', type: 'mcq', difficulty: 'easy', prompt: 'What advantage does `std::array<int, 5>` offer over `int a[5]`?', options: ['It allocates on the heap and grows dynamically', 'It knows `.size()`, supports `.at()` bounds checking, and does not silently decay to a pointer', 'It runs automatically on the GPU', 'It takes half the memory'], correctIndex: 1, hint: 'Same stack footprint as `int a[5]`, much safer API.', explanation: '`std::array` keeps zero overhead while providing value semantics, `.size()`, and iterators.' },
      { id: 'cpp_ops_q02', type: 'mcq', difficulty: 'medium', prompt: 'What is **object slicing** in C++?', options: ['Splitting an array in half', 'Copying a `Derived` object into a `Base` value variable, stripping away all derived-class fields and overriding vtable behavior', 'Destroying a pointer twice', 'Casting `double` to `int`'], correctIndex: 1, hint: 'Prevent it by passing `const Base &` or smart pointers.', explanation: 'Assigning/passing a `Derived` by value to `Base` copies only the `Base` subobject.' },
      { id: 'cpp_ops_q03', type: 'true_false', difficulty: 'easy', prompt: 'In C++, the operators `::`, `.`, `.*`, and `?:` cannot be overloaded.', correctBoolean: true, hint: 'Scope resolution and member-access syntax stay fixed.', explanation: 'True! C++ forbids overloading `::`, `.`, `.*`, `?:`, and `sizeof`.' },
      { id: 'cpp_ops_q04', type: 'fill_blank', difficulty: 'medium', prompt: 'To overload `std::cout << myObj`, which keyword lets a free function access private fields of `MyClass` when declared inside it? `____ std::ostream& operator<<(std::ostream&, const MyClass&);`', acceptedAnswers: ['friend'], caseInsensitive: false, hint: 'Six-letter access-granting keyword.', explanation: 'Stream insertion `operator<<` takes `std::ostream&` on the left, so it is commonly declared as a `friend` non-member function.' },
      { id: 'cpp_ops_q05', type: 'predict_output', difficulty: 'easy', prompt: 'What does `v1 + v2` produce?', codeSnippet: `struct V { int x; V operator+(const V& o) const { return {x + o.x}; } };\nint main() { V a{7}, b{8}; std::cout << (a + b).x; }`, options: ['7', '8', '15', 'Error'], correctIndex: 2, hint: '`a + b` invokes `a.operator+(b)`.', explanation: 'Returns `{15}`, printing `15`.' },
      { id: 'cpp_ops_q06', type: 'mcq', difficulty: 'medium', prompt: 'Why must `operator<<` return `std::ostream&` (by reference) instead of `void`?', options: ['To allow chaining like `std::cout << a << b << "\\n";`', 'Because `void` is illegal in C++', 'To copy the entire stream buffer', 'To flush to disk'], correctIndex: 0, hint: 'Each `<<` evaluates left-to-right returning the same stream reference.', explanation: 'Returning `std::ostream&` enables fluent chaining (`cout << a << b`).' },
      { id: 'cpp_ops_q07', type: 'find_error', difficulty: 'medium', prompt: 'Why does `void render(Shape s)` ignore `Circle::draw()` when passed a `Circle`?', codeSnippet: `void render(Shape s) { s.draw(); } // Circle passed by value!`, options: ['Passing by value slices `Circle` down to a plain `Shape` — change parameter to `const Shape &s`!', '`Shape` cannot have a `draw()` method', '`Circle` must be allocated with `malloc`', 'References are forbidden in parameters'], correctIndex: 0, hint: 'Use `const Shape &s` for dynamic dispatch.', explanation: 'Polymorphic calls require references or pointers to preserve the dynamic vptr.' },
      { id: 'cpp_ops_q08', type: 'mcq', difficulty: 'easy', prompt: 'Which inheritance keyword exposes `public` base members as `public` in the derived class?', options: ['class Dog : private Animal', 'class Dog : public Animal', 'class Dog : static Animal', 'class Dog extends Animal'], correctIndex: 1, hint: 'Models an "is-a" relationship.', explanation: 'Public inheritance (`: public Animal`) preserves the base public interface.' },
      { id: 'cpp_ops_q09', type: 'arrange_code', difficulty: 'easy', prompt: 'Arrange lines for a defaulted C++20 spaceship equality comparison:', blocks: [{ id: 'b1', code: 'struct Score {' }, { id: 'b2', code: '    int xp;' }, { id: 'b3', code: '    auto operator<=>(const Score&) const = default;' }, { id: 'b4', code: '};' }], correctOrder: ['b1', 'b2', 'b3', 'b4'], hint: 'Open struct, declare field `xp`, add defaulted `<=>`, close `};`.', explanation: 'C++20 `operator<=> = default;` auto-synthesizes `==`, `!=`, `<`, `<=`, `>`, and `>=`.' },
      { id: 'cpp_ops_q10', type: 'debug_code', difficulty: 'medium', prompt: 'Fix the equality operator header so it can be called on `const` objects without mutating `this`:', codeSnippet: `bool operator==(const Tag &other) { return id == other.id; }`, acceptedFixes: ['bool operator==(const Tag &other) const { return id == other.id; }'], hint: 'Add trailing `const` qualifier.', explanation: 'Trailing `const` guarantees comparison does not modify the left-hand operand.' },
    ],
  },

  // Unit 4 (Intermediate — now PUBLISHED!) — Templates, Exceptions & fstream
  {
    id: 'cpp_level_04_tpl',
    unitId: 'cpp_unit_04',
    languageId: 'cpp',
    unitOrder: 1,
    stage: 'intermediate',
    status: 'published',
    isUnitAssessment: true,
    title: 'Templates, Concepts (C++20), Exceptions & File Streams',
    subtitle: 'Generic function/class templates, C++20 concepts, RAII exception safety, and <fstream> I/O',
    topic: 'Generic C++, Exceptions & File I/O',
    subtopics: ['Function & Class Templates', 'C++20 requires / Concepts', 'Catch by const Reference', 'std::ifstream / ofstream'],
    estimatedMinutes: 22,
    references: ['https://en.cppreference.com/w/cpp/language/templates', 'https://en.cppreference.com/w/cpp/io/basic_ifstream'],
    objectives: [
      'Author zero-overhead generic functions and classes with `template <typename T>`.',
      'Constrain templates cleanly with C++20 `std::integral` concepts for readable compiler errors.',
      'Catch exceptions by `const std::exception &e` (preventing slicing) and close files automatically via `std::ifstream` RAII.',
    ],
    concepts: [
      {
        heading: 'Templates, Exceptions & RAII `<fstream>`',
        body: 'Templates instantiate type-specialized machine code at compile time (zero boxing!). Always catch exceptions by **`const &`** (`catch (const std::exception &e)`). File streams (`std::ifstream`, `std::ofstream`) automatically close OS file descriptors in their destructor — no manual `fclose()` needed.',
        code: `#include <concepts>
#include <fstream>
template <std::integral T>
T clampMin(T v, T lo) { return v < lo ? lo : v; }`,
      },
    ],
    realWorldApplication: 'STL, Boost, Protobuf, and game serialization layers combine generic templates with RAII file streams.',
    questions: [
      { id: 'cpp_tpl_q01', type: 'mcq', difficulty: 'easy', prompt: 'How should C++ exceptions always be caught to avoid object slicing and unnecessary copies?', options: ['By value (`catch (std::exception e)`)', 'By const reference (`catch (const std::exception &e)`)', 'By raw pointer (`catch (std::exception *e)`)', 'By integer code'], correctIndex: 1, hint: 'Throw by value, catch by `const &`.', explanation: 'Catching by `const &` preserves dynamic derived exception types and avoids copying.' },
      { id: 'cpp_tpl_q02', type: 'true_false', difficulty: 'easy', prompt: 'A `std::ifstream` opened inside a function automatically closes its underlying file when the stream leaves scope (even if an exception is thrown).', correctBoolean: true, hint: 'Classic C++ RAII guarantee!', explanation: 'True! `std::ifstream::~basic_ifstream()` closes the file deterministically during stack unwinding.' },
      { id: 'cpp_tpl_q03', type: 'fill_blank', difficulty: 'easy', prompt: 'Which keyword introduces a generic type parameter inside a template header? `template <____ T>`', acceptedAnswers: ['typename', 'class'], caseInsensitive: false, hint: 'Preferred modern keyword is `typename`.', explanation: 'Both `typename` and `class` declare a type template parameter.' },
      { id: 'cpp_tpl_q04', type: 'mcq', difficulty: 'medium', prompt: 'Why must function template definitions normally live in header files (`.h`/`.hpp`)?', options: ['Linkers reject templates outside `.h`', 'The compiler needs the full template body at every instantiation site to generate code for concrete types `T`', 'Templates are interpreted at runtime', '`.cpp` files forbid angle brackets'], correctIndex: 1, hint: 'Instantiation happens per concrete type at compile time.', explanation: 'Without the definition visible in the header, other translation units cannot instantiate `T`.' },
      { id: 'cpp_tpl_q05', type: 'multiple_select', difficulty: 'medium', prompt: 'Which statements about C++20 `concepts` (`<concepts>`) are true?', options: ['Replace obscure 50-line template errors with readable constraint messages', 'Allow constraining `template <std::integral T>` directly', 'Execute slower than virtual functions at runtime', 'Are checked completely at compile time with zero runtime overhead'], correctIndices: [0, 1, 3], hint: 'Concepts are purely compile-time predicates.', explanation: 'C++20 concepts improve diagnostics and overload selection purely at compile time.' },
      { id: 'cpp_tpl_q06', type: 'predict_output', difficulty: 'easy', prompt: 'What does `std::max` return for `maxVal(3, 9)`?', codeSnippet: `template <typename T> T maxVal(T a, T b) { return a > b ? a : b; }\nstd::cout << maxVal(3, 9);`, options: ['3', '9', 'Compilation Error', '0'], correctIndex: 1, hint: '`T` is deduced as `int`.', explanation: 'Deduces `T = int`, evaluates `3 > 9 ? 3 : 9` → `9`.' },
      { id: 'cpp_tpl_q07', type: 'find_error', difficulty: 'medium', prompt: 'Why does `maxVal(3, 4.5)` fail template argument deduction?', codeSnippet: `template <typename T> T maxVal(T a, T b);`, options: ['`T` is deduced as `int` from `3` and `double` from `4.5` — conflicting types! Specify `maxVal<double>(3, 4.5)` or use two template parameters', '`double` is illegal in templates', '`4.5` must be cast to `char`', 'C++ forbids negative numbers'], correctIndex: 0, hint: 'Template argument deduction does NOT perform implicit numeric conversions.', explanation: 'Both parameters share a single `T`, causing deduction conflict between `int` and `double`.' },
      { id: 'cpp_tpl_q08', type: 'mcq', difficulty: 'medium', prompt: 'Which `<fstream>` class is specifically for WRITING output files?', options: ['std::ifstream', 'std::ofstream', 'std::istringstream', 'std::istream'], correctIndex: 1, hint: '`o` stands for output.', explanation: '`std::ofstream` (output file stream) creates/writes files.' },
      { id: 'cpp_tpl_q09', type: 'arrange_code', difficulty: 'easy', prompt: 'Arrange lines to catch a `std::runtime_error` safely by const reference:', blocks: [{ id: 'b1', code: 'try { throw std::runtime_error("boom"); }' }, { id: 'b2', code: 'catch (const std::runtime_error &e) {' }, { id: 'b3', code: '    std::cerr << e.what();' }, { id: 'b4', code: '}' }], correctOrder: ['b1', 'b2', 'b3', 'b4'], hint: 'Write `try`, catch by `const &`, log `e.what()`, close.', explanation: 'Catches cleanly without slicing or copying.' },
      { id: 'cpp_tpl_q10', type: 'debug_code', difficulty: 'easy', prompt: 'Fix the exception handler so it catches by const reference instead of by value:', codeSnippet: `catch (std::exception e)`, acceptedFixes: ['catch (const std::exception &e)', 'catch (const std::exception& e)'], hint: 'Add `const` and `&`.', explanation: 'Catching by `const std::exception &e` prevents exception slicing.' },
    ],
  },

  // Unit 6 (Advanced — now PUBLISHED!) — Concurrency, Atomics & DSA Capstones
  {
    id: 'cpp_level_06_conc',
    unitId: 'cpp_unit_06',
    languageId: 'cpp',
    unitOrder: 1,
    stage: 'advanced',
    status: 'published',
    isUnitAssessment: true,
    title: 'Concurrency, std::mutex, Atomics & Systems DSA',
    subtitle: 'std::thread / std::jthread, std::scoped_lock deadlock prevention, std::atomic<int>, and cache-friendly DSA',
    topic: 'Concurrent C++ & High-Performance DSA',
    subtopics: ['std::thread & join()', 'std::lock_guard / scoped_lock', 'std::atomic<T> Race Freedom', 'Cache Locality (vector vs list)'],
    estimatedMinutes: 25,
    references: ['https://en.cppreference.com/w/cpp/thread', 'https://en.cppreference.com/w/cpp/atomic/atomic'],
    objectives: [
      'Prevent data races using `std::atomic<T>` or RAII locks (`std::lock_guard`, `std::scoped_lock`).',
      'Always join or detach a `std::thread` (or prefer C++20 `std::jthread`) before destruction to avoid `std::terminate()`.',
      'Explain why contiguous `std::vector` typically outperforms node-based `std::list` in real hardware benchmarks.',
    ],
    concepts: [
      {
        heading: 'Deadlock-Free Locking & `std::atomic`',
        body: 'Calling `.lock()` / `.unlock()` manually risks deadlocks if an exception exits early. Use `std::lock_guard<std::mutex>` (single mutex) or C++17 `std::scoped_lock lock(m1, m2);` (acquires multiple mutexes deadlock-free!). For simple counters, `std::atomic<int>` avoids mutex blocking entirely.',
        code: `#include <atomic>
#include <mutex>
#include <thread>
std::atomic<int> hits{0};
void worker() { hits.fetch_add(1, std::memory_order_relaxed); }`,
      },
    ],
    realWorldApplication: 'Database storage engines (RocksDB, DuckDB), trading systems, and browsers rely on lock-free atomics, `scoped_lock`, and contiguous CPU-cache-friendly structures.',
    questions: [
      { id: 'cpp_cnc_q01', type: 'mcq', difficulty: 'medium', prompt: 'What happens when a joinable `std::thread` object is destroyed without calling `.join()` or `.detach()`?', options: ['It quietly finishes in the background', 'C++ calls `std::terminate()` and aborts the entire program!', 'It sleeps for 10 seconds', 'It leaks memory silently'], correctIndex: 1, hint: 'C++20 introduced `std::jthread` which joins automatically in its destructor!', explanation: 'Destroying a joinable `std::thread` immediately invokes `std::terminate()`.' },
      { id: 'cpp_cnc_q02', type: 'mcq', difficulty: 'medium', prompt: 'Why does `std::vector<int>` usually iterate 5–20× faster than `std::list<int>` on modern CPUs?', options: ['`std::list` is written in Python', 'Contiguous memory in `std::vector` maximizes CPU cache-line hits and hardware prefetching, whereas `std::list` causes pointer-chasing cache misses', '`std::vector` skips odd elements', '`std::list` acquires a mutex on every read'], correctIndex: 1, hint: 'L1/L2 CPU cache locality dominates real-world throughput.', explanation: 'Contiguous layout prevents scattered heap dereferences and pointer overhead.' },
      { id: 'cpp_cnc_q03', type: 'true_false', difficulty: 'easy', prompt: 'In C++17, `std::scoped_lock lock(m1, m2);` acquires both mutexes simultaneously using a deadlock-avoidance algorithm and unlocks both on scope exit.', correctBoolean: true, hint: 'Superior replacement for manual dual `lock()` calls.', explanation: 'True! `std::scoped_lock` prevents classic lock-order-inversion deadlocks.' },
      { id: 'cpp_cnc_q04', type: 'fill_blank', difficulty: 'easy', prompt: 'Which C++20 thread class automatically joins on destruction (and supports cooperative cancellation)? `std::____ t(fn);`', acceptedAnswers: ['jthread'], caseInsensitive: false, hint: '`j` stands for joining.', explanation: '`std::jthread` prevents accidental `std::terminate()` by auto-joining in its destructor.' },
      { id: 'cpp_cnc_q05', type: 'multiple_select', difficulty: 'medium', prompt: 'Which techniques eliminate C++ data races on shared mutable state?', options: ['Guarding accesses with `std::mutex` + `std::lock_guard`', 'Using `std::atomic<T>` for lock-free scalar operations', 'Keeping state immutable (`const`) across reader threads', 'Reading and writing a plain `int` concurrently without synchronization'], correctIndices: [0, 1, 2], hint: 'Unsynchronized concurrent writes to plain `int` are Undefined Behavior!', explanation: 'Mutexes, atomics, and immutability are race-free; plain unsynchronized read/write is UB.' },
      { id: 'cpp_cnc_q06', type: 'find_error', difficulty: 'hard', prompt: 'Why is locking `m1` then `m2` in Thread A while locking `m2` then `m1` in Thread B dangerous?', codeSnippet: `// T1: lock(m1); lock(m2);\n// T2: lock(m2); lock(m1);`, options: ['Causes classic AB-BA deadlock when T1 holds `m1` waiting for `m2` while T2 holds `m2` waiting for `m1`', 'Causes stack overflow', 'Corrupts `std::cout`', 'Compilation error'], correctIndex: 0, hint: 'Fix with `std::scoped_lock lk(m1, m2);` or strict global lock ordering.', explanation: 'Opposite acquisition order deadlocks when both threads hold one mutex and block on the other.' },
      { id: 'cpp_cnc_q07', type: 'mcq', difficulty: 'medium', prompt: 'Which C++ wrapper lets a background thread deliver a computed value (or exception) to a consumer thread cleanly?', options: ['std::future<T> paired with std::async or std::promise<T>', 'std::tuple<T>', 'std::span<T>', 'std::variant<T>'], correctIndex: 0, hint: 'Consumer calls `.get()` once.', explanation: '`std::future` retrieves either the return value or any exception thrown asynchronously.' },
      { id: 'cpp_cnc_q08', type: 'mcq', difficulty: 'easy', prompt: 'Which RAII guard is best for locking a single mutex without manual unlock calls?', options: ['std::lock_guard<std::mutex>', 'std::auto_mutex', 'new Mutex()', 'malloc_lock'], correctIndex: 0, hint: 'Acquires on construction, unlocks on destruction.', explanation: '`std::lock_guard` guarantees exception-safe mutex release.' },
      { id: 'cpp_cnc_q09', type: 'arrange_code', difficulty: 'easy', prompt: 'Arrange lines to safely increment a shared counter inside a mutex scope:', blocks: [{ id: 'b1', code: 'void inc(std::mutex &m, int &count) {' }, { id: 'b2', code: '    std::lock_guard<std::mutex> lk(m);' }, { id: 'b3', code: '    ++count;' }, { id: 'b4', code: '}' }], correctOrder: ['b1', 'b2', 'b3', 'b4'], hint: 'Function header, acquire `lock_guard`, increment, close scope.', explanation: 'Mutex unlocks automatically when `lk` leaves scope.' },
      { id: 'cpp_cnc_q10', type: 'debug_code', difficulty: 'easy', prompt: 'Fix the missing synchronization call so `worker` completes before `main` exits:', codeSnippet: `std::thread worker(run);\n// missing join!`, acceptedFixes: ['worker.join();'], hint: 'Wait for `worker` via `.join()`.', explanation: '`worker.join();` waits for completion and prevents `std::terminate()`.' },
    ],
  },
];
