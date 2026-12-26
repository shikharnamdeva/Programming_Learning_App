/**
 * Java Complete Curriculum Expansion — Brings Java to 5 Published Units / 10 Published Levels (100 unique questions)
 * Original educational content grounded in official Oracle Java / OpenJDK documentation (https://docs.oracle.com/en/java/).
 */

export const JAVA_FULL_EXPANSION_LEVELS = [
  // Unit 1 (Beginner) — Level 2: Environment, Loops, Arrays & StringBuilder
  {
    id: 'java_level_01_env',
    unitId: 'java_unit_01',
    languageId: 'java',
    unitOrder: 2,
    stage: 'beginner',
    status: 'published',
    title: 'JDK Setup, Loops, Arrays & StringBuilder Performance',
    subtitle: 'JDK vs JRE vs JVM, javac/java CLI, enhanced for-loops, varargs, and O(n) StringBuilder concatenation',
    topic: 'Java Toolchain & Core Loops',
    subtopics: ['JDK vs JRE vs JVM', 'String Pool & Immutability', 'StringBuilder vs + in Loops', 'Enhanced for-each'],
    estimatedMinutes: 16,
    references: ['https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/StringBuilder.html'],
    objectives: [
      'Distinguish JDK (compiler & dev tools), JRE/runtime, and JVM (bytecode execution & JIT).',
      'Explain why concatenating `String` with `+=` inside a large loop is `O(n²)` and replace it with `StringBuilder`.',
    ],
    concepts: [
      {
        heading: 'String Immutability & `StringBuilder`',
        body: 'Java `String` objects are immutable — every `s += ch` inside a loop allocates a brand new `String` and copies all previous characters (`O(n²)` total work). Use `StringBuilder` for `O(n)` amortized accumulation!',
        code: `StringBuilder sb = new StringBuilder();
for (int i = 1; i <= 3; i++) {
    sb.append("L").append(i).append(" ");
}
System.out.println(sb.toString().trim()); // L1 L2 L3`,
      },
    ],
    realWorldApplication: 'JSON serializers, SQL query builders, and log formatters across Spring Boot services rely on `StringBuilder` to keep GC allocation low.',
    questions: [
      { id: 'jv_env_q01', type: 'mcq', difficulty: 'easy', prompt: 'Which Java tool/bundle includes the `javac` compiler required to compile `.java` source files into `.class` bytecode?', options: ['JVM only', 'JDK (Java Development Kit)', 'JAR file', 'JSON parser'], correctIndex: 1, hint: '`D` stands for Development.', explanation: 'The JDK bundles `javac`, `java`, `javadoc`, and standard libraries.' },
      { id: 'jv_env_q02', type: 'mcq', difficulty: 'medium', prompt: 'Why should `StringBuilder` be used instead of `String s = ""; s += x;` inside a loop of 50,000 iterations?', options: ['`+=` throws a syntax error in loops', '`String` is immutable, so `+=` allocates and copies O(n²) characters whereas `StringBuilder` appends in O(n) amortized time', '`StringBuilder` automatically writes to disk', '`String` holds max 255 chars'], correctIndex: 1, hint: 'Every immutable `String` concatenation creates a brand new char/byte array!', explanation: '`StringBuilder` mutates a resizable buffer in place, preventing O(n²) memory churn.' },
      { id: 'jv_env_q03', type: 'true_false', difficulty: 'easy', prompt: 'In Java 10+, `var count = 42;` still has a strict static compile-time type (`int`) and cannot later be reassigned a `String`.', correctBoolean: true, hint: 'Local variable type inference is NOT dynamic typing!', explanation: 'True! `var` infers `int` at compile time; Java remains statically typed.' },
      { id: 'jv_env_q04', type: 'fill_blank', difficulty: 'easy', prompt: 'Which mutable single-threaded class efficiently appends text in Java? `new ____()`', acceptedAnswers: ['StringBuilder'], caseInsensitive: false, hint: 'Preferred over legacy synchronized `StringBuffer`.', explanation: '`StringBuilder` provides fast unsynchronized mutable text assembly.' },
      { id: 'jv_env_q05', type: 'predict_output', difficulty: 'easy', prompt: 'What prints from Java’s integer division vs double division?', codeSnippet: `System.out.println((7 / 2) + " " + (7 / 2.0));`, options: ['3.5 3.5', '3 3.5', '3 3', '4 3.5'], correctIndex: 1, hint: '`7 / 2` divides two `int`s → truncates toward zero.', explanation: '`7 / 2` is `3` (integer division); `7 / 2.0` promotes to `double` → `3.5`.' },
      { id: 'jv_env_q06', type: 'mcq', difficulty: 'easy', prompt: 'Which property returns the element count of a Java array `int[] nums`?', options: ['nums.length()', 'nums.size()', 'nums.length', 'nums.count'], correctIndex: 2, hint: 'Arrays use a field (no parentheses); `String` uses `.length()`; `List` uses `.size()`.', explanation: 'Java arrays expose the `final` field `nums.length`.' },
      { id: 'jv_env_q07', type: 'find_error', difficulty: 'easy', prompt: 'Why does `if (count)` fail to compile when `count` is an `int`?', codeSnippet: `int count = 1;\nif (count) { System.out.println("ok"); }`, options: ['Java strictly requires a `boolean` expression inside `if (...)` — write `if (count != 0)`', '`count` must be `double`', '`if` requires brackets `[]`', 'Missing `return`'], correctIndex: 0, hint: 'Unlike C/JS, integers are NOT truthy in Java!', explanation: 'Java rejects non-boolean conditions at compile time.' },
      { id: 'jv_env_q08', type: 'mcq', difficulty: 'medium', prompt: 'In `public static void log(String... msgs)`, what type is `msgs` inside the method?', options: ['List<String>', 'String[] (varargs array)', 'StringBuilder', 'Object'], correctIndex: 1, hint: 'Varargs compiles to an array parameter.', explanation: 'Java varargs (`String...`) is treated inside the method as a `String[]` array.' },
      { id: 'jv_env_q09', type: 'arrange_code', difficulty: 'easy', prompt: 'Arrange lines to concatenate `"A"` and `"B"` using `StringBuilder`:', blocks: [{ id: 'b1', code: 'StringBuilder sb = new StringBuilder();' }, { id: 'b2', code: 'sb.append("A").append("B");' }, { id: 'b3', code: 'System.out.println(sb.toString());' }], correctOrder: ['b1', 'b2', 'b3'], hint: 'Construct `StringBuilder`, chain `.append()`, print `.toString()`.', explanation: 'Outputs `"AB"` cleanly with one buffer.' },
      { id: 'jv_env_q10', type: 'debug_code', difficulty: 'easy', prompt: 'Fix the array length access (remove invalid parentheses):', codeSnippet: `int n = arr.length();`, acceptedFixes: ['int n = arr.length;'], hint: 'Array length is a field, not a method.', explanation: '`arr.length` accesses the array length field.' },
    ],
  },

  // Unit 2 (Beginner) — Level 2: Inheritance, Abstract Classes & Encapsulation
  {
    id: 'java_level_02_oop',
    unitId: 'java_unit_02',
    languageId: 'java',
    unitOrder: 2,
    stage: 'beginner',
    status: 'published',
    title: 'Encapsulation, Abstract Classes, Enums & Static Members',
    subtitle: 'Getters/invariants, abstract vs concrete base classes, rich Java enums, and static factory methods',
    topic: 'Java Domain Modeling & Enums',
    subtopics: ['Rich Java enums', 'Abstract Classes', 'Static Factory Methods', 'Defensive Copying'],
    estimatedMinutes: 19,
    references: ['https://docs.oracle.com/javase/tutorial/java/javaOO/enum.html'],
    objectives: [
      'Model closed sets of states cleanly using Java `enum` types with fields and methods.',
      'Prefer `private` fields with validation invariants and static factory methods where clearer than overloaded constructors.',
    ],
    concepts: [
      {
        heading: 'Rich Type-Safe Java `enum` Types',
        body: 'Java enums are full classes supporting fields, constructors, methods, and `==` identity comparison (safe even against `null`!). Use them instead of fragile integer or string status constants.',
        code: `public enum Tier {
    BRONZE(0), SILVER(150), GOLD(400);
    private final int minXp;
    Tier(int minXp) { this.minXp = minXp; }
    public int minXp() { return minXp; }
}`,
      },
    ],
    realWorldApplication: 'Order states, HTTP status codes, and workflow transitions in Java enterprise backends use rich `enum`s and sealed hierarchies.',
    questions: [
      { id: 'jv_oop_q01', type: 'mcq', difficulty: 'easy', prompt: 'Can a Java `enum` define private final fields, a constructor, and instance methods?', options: ['No, enums only hold integer numbers', 'Yes, every Java `enum` is a full class extending `java.lang.Enum`', 'Only in Java 21+', 'Only static methods are allowed'], correctIndex: 1, hint: 'Enums can store rich metadata like `minXp` or error codes.', explanation: 'Java enums are full-featured singleton-constant classes.' },
      { id: 'jv_oop_q02', type: 'true_false', difficulty: 'easy', prompt: 'A `static` method inside a Java class can directly access non-static instance field `this.balance` without creating an object instance.', correctBoolean: false, hint: '`static` methods belong to the class, not any instance!', explanation: 'False! `static` contexts have no `this` reference.' },
      { id: 'jv_oop_q03', type: 'fill_blank', difficulty: 'easy', prompt: 'Which Java 17 keyword restricts which subclasses may extend an interface or class (e.g. `public ____ interface Shape permits Circle, Rect`)? `____`', acceptedAnswers: ['sealed'], caseInsensitive: false, hint: 'Six-letter keyword paired with `permits`.', explanation: '`sealed` classes/interfaces enable exhaustive pattern-matching checks.' },
      { id: 'jv_oop_q04', type: 'mcq', difficulty: 'medium', prompt: 'When should you choose an `abstract class` over an `interface` in Java?', options: ['When unrelated classes share a behavior contract', 'When closely related subclasses share protected mutable state/fields and common constructor initialization', 'Whenever you need multiple inheritance', 'Never — abstract classes are banned'], correctIndex: 1, hint: 'Interfaces cannot hold instance fields or constructors.', explanation: 'Use `abstract class` for shared instance state/constructors, `interface` for flexible contracts.' },
      { id: 'jv_oop_q05', type: 'predict_output', difficulty: 'medium', prompt: 'What prints from `static` field sharing across two instances?', codeSnippet: `class Counter { static int n = 0; Counter() { n++; } }\nnew Counter(); new Counter();\nSystem.out.println(Counter.n);`, options: ['1', '2', '0', 'Error'], correctIndex: 1, hint: '`static` fields belong to the class and are shared by all instances.', explanation: 'Both constructors increment the shared `Counter.n` → `2`.' },
      { id: 'jv_oop_q06', type: 'mcq', difficulty: 'easy', prompt: 'Why is `if (status == Status.ACTIVE)` safe for Java enums?', options: ['Each enum constant is a guaranteed unique singleton instance within its classloader, and `==` is null-safe!', 'Enums are primitives', 'Java converts enums to `int`', '`.equals()` is forbidden on enums'], correctIndex: 0, hint: 'Avoids `NullPointerException` when `status` is `null`.', explanation: 'Enum constants are singletons, making `==` both faster and null-safe.' },
      { id: 'jv_oop_q07', type: 'find_error', difficulty: 'medium', prompt: 'Why does `new Shape()` fail when `Shape` is declared `public abstract class Shape`?', codeSnippet: `Shape s = new Shape();`, options: ['Abstract classes cannot be instantiated directly; instantiate a concrete subclass instead', '`Shape` needs a `static` constructor', 'Missing `public` on `s`', 'Java forbids `new`'], correctIndex: 0, hint: 'Instantiate `new Circle()` or another concrete subclass.', explanation: 'An `abstract` class is an incomplete template that cannot be instantiated directly.' },
      { id: 'jv_oop_q08', type: 'mcq', difficulty: 'medium', prompt: 'What is defensive copying in Java encapsulation?', options: ['Cloning a returned/passed mutable `List` or `Date` (`List.copyOf(items)`) so callers cannot corrupt private internal state', 'Using `try/catch` everywhere', 'Writing two constructors', 'Making every field `public`'], correctIndex: 0, hint: 'Protects invariants even when a field is `final`.', explanation: 'Defensive copying prevents external mutation of internal mutable collections.' },
      { id: 'jv_oop_q09', type: 'arrange_code', difficulty: 'easy', prompt: 'Arrange lines for a simple `Role` enum:', blocks: [{ id: 'b1', code: 'public enum Role {' }, { id: 'b2', code: '    LEARNER, ADMIN;' }, { id: 'b3', code: '}' }], correctOrder: ['b1', 'b2', 'b3'], hint: 'Header, constants, closing brace.', explanation: 'Defines a clean type-safe `Role` enum.' },
      { id: 'jv_oop_q10', type: 'debug_code', difficulty: 'easy', prompt: 'Fix the constructor call to chain to another constructor in the SAME class:', codeSnippet: `public User() { self("guest"); }`, acceptedFixes: ['public User() { this("guest"); }'], hint: 'Java uses `this(...)`, not `self(...)`.', explanation: '`this("guest");` delegates to the parameterized constructor in the same class.' },
    ],
  },

  // Unit 3 (Intermediate) — Level 2: File I/O (java.nio.file) & Serialization
  {
    id: 'java_level_03_nio',
    unitId: 'java_unit_03',
    languageId: 'java',
    unitOrder: 2,
    stage: 'intermediate',
    status: 'published',
    title: 'Modern File I/O (java.nio.file) & Streaming Readers',
    subtitle: 'Files.readString/writeString, UTF-8 charsets, BufferedReader streaming, and Path safety',
    topic: 'Java NIO.2 File Handling',
    subtopics: ['Path.of & Files', 'Explicit StandardCharsets.UTF_8', 'BufferedReader Line Streaming', 'Path Traversal Guards'],
    estimatedMinutes: 19,
    references: ['https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/nio/file/Files.html'],
    objectives: [
      'Prefer `java.nio.file.Path` + `Files` over legacy `java.io.File` for modern exception diagnostics and atomic operations.',
      'Stream large files line-by-line with `try (var br = Files.newBufferedReader(path, UTF_8))` in constant memory.',
    ],
    concepts: [
      {
        heading: 'Modern NIO.2 (`Files` & `StandardCharsets.UTF_8`)',
        body: 'In Java 11+, small UTF-8 files can be read/written in one line via `Files.readString(path, StandardCharsets.UTF_8)`. For multi-gigabyte logs, stream lazily via `Files.lines(path)` inside `try-with-resources` so the OS file handle always closes.',
        code: `import java.nio.charset.StandardCharsets;
import java.nio.file.*;
Path p = Path.of("notes.txt");
Files.writeString(p, "Hello NIO", StandardCharsets.UTF_8);`,
      },
    ],
    realWorldApplication: 'Batch ETL processors, log shippers, and static-site generators use `java.nio.file` streaming readers with `try-with-resources`.',
    questions: [
      { id: 'jv_nio_q01', type: 'mcq', difficulty: 'easy', prompt: 'Which modern Java package replaces much of legacy `java.io.File` with richer APIs and symbolic-link support?', options: ['java.net', 'java.nio.file (`Path`, `Files`)', 'java.util.files', 'java.disk'], correctIndex: 1, hint: 'Introduced in Java 7 (NIO.2).', explanation: '`java.nio.file` (`Path` & `Files`) is the modern Java file API.' },
      { id: 'jv_nio_q02', type: 'true_false', difficulty: 'medium', prompt: 'Calling `Files.lines(path)` without wrapping it in `try-with-resources` can leak OS file descriptors.', correctBoolean: true, hint: '`Stream<String>` returned by `Files.lines` holds an open file handle until `.close()` runs!', explanation: 'True! Always wrap `Files.lines(path)` inside `try (var lines = Files.lines(path)) { ... }`.' },
      { id: 'jv_nio_q03', type: 'fill_blank', difficulty: 'easy', prompt: 'Which constant specifies explicit UTF-8 encoding without magic string typos? `StandardCharsets.____`', acceptedAnswers: ['UTF_8'], caseInsensitive: false, hint: 'Uppercase with underscore.', explanation: '`StandardCharsets.UTF_8` guarantees consistent cross-OS encoding.' },
      { id: 'jv_nio_q04', type: 'mcq', difficulty: 'medium', prompt: 'How do you prevent **path traversal** (`../../etc/passwd`) when joining a user-supplied filename to a base directory `baseDir`?', options: ['Concatenate strings with `+`', 'Resolve via `Path target = baseDir.resolve(userName).normalize();` and verify `target.startsWith(baseDir.normalize())`', 'Check `userName.length() < 50`', 'Convert to lowercase'], correctIndex: 1, hint: 'Verify normalized resolved path still begins with the allowed root.', explanation: 'Normalizing and asserting `startsWith(baseDir)` blocks `../` escape sequences.' },
      { id: 'jv_nio_q05', type: 'mcq', difficulty: 'easy', prompt: 'Which method streams a 5 GB text file without loading the whole file into JVM heap RAM?', options: ['Files.readAllBytes(p)', 'Files.readAllLines(p)', 'Files.newBufferedReader(p, UTF_8)', 'Files.readString(p)'], correctIndex: 2, hint: '`readAll*` methods materialize the entire file into heap memory!', explanation: '`BufferedReader` reads line-by-line in bounded memory.' },
      { id: 'jv_nio_q06', type: 'mcq', difficulty: 'medium', prompt: 'What checked exception do most `java.nio.file.Files` read/write operations declare?', options: ['NullPointerException', 'IOException', 'ArithmeticException', 'ClassCastException'], correctIndex: 1, hint: 'Checked exception in `java.io`.', explanation: 'File I/O throws checked `IOException` (and subclasses like `NoSuchFileException`).' },
      { id: 'jv_nio_q07', type: 'find_error', difficulty: 'medium', prompt: 'Why can `Files.readAllLines(hugeLog)` throw `OutOfMemoryError` in production?', codeSnippet: `List<String> lines = Files.readAllLines(Path.of("8gb.log"));`, options: ['`readAllLines` loads every line simultaneously into an in-memory `List<String>` instead of streaming!', '`Path.of` accepts only `.txt`', '`hugeLog` must be static', '`List<String>` max size is 1000'], correctIndex: 0, hint: 'Use `Files.lines()` or `BufferedReader` for large files.', explanation: 'Materializing multi-gigabyte files in RAM exhausts JVM heap space.' },
      { id: 'jv_nio_q08', type: 'mcq', difficulty: 'easy', prompt: 'Which `Files` option appends to an existing file rather than overwriting it?', options: ['StandardOpenOption.TRUNCATE_EXISTING', 'StandardOpenOption.APPEND', 'StandardOpenOption.DELETE_ON_CLOSE', 'StandardOpenOption.READ'], correctIndex: 1, hint: 'Word meaning add to the end.', explanation: '`StandardOpenOption.APPEND` appends new writes to the file end.' },
      { id: 'jv_nio_q09', type: 'arrange_code', difficulty: 'easy', prompt: 'Arrange lines to stream a file safely with `try-with-resources`:', blocks: [{ id: 'b1', code: 'try (var lines = Files.lines(Path.of("app.log"))) {' }, { id: 'b2', code: '    long errs = lines.filter(l -> l.contains("ERR")).count();' }, { id: 'b3', code: '    System.out.println(errs);' }, { id: 'b4', code: '}' }], correctOrder: ['b1', 'b2', 'b3', 'b4'], hint: 'Open inside `try (...)`, filter & count, print, close.', explanation: 'Guarantees OS file descriptor cleanup even if filtering throws.' },
      { id: 'jv_nio_q10', type: 'debug_code', difficulty: 'easy', prompt: 'Fix the Java 11+ `Path` factory method typo:', codeSnippet: `Path p = Path.from("data.csv");`, acceptedFixes: ['Path p = Path.of("data.csv");'], hint: 'Use `Path.of(...)`.', explanation: 'Java 11 introduced `Path.of(...)` as the concise factory method.' },
    ],
  },

  // Unit 5 (Advanced — now PUBLISHED!) — Virtual Threads (Project Loom), GC & Design Patterns
  {
    id: 'java_level_05_loom',
    unitId: 'java_unit_05',
    languageId: 'java',
    unitOrder: 1,
    stage: 'advanced',
    status: 'published',
    isUnitAssessment: true,
    title: 'Virtual Threads (Java 21), JVM Garbage Collection & Design Patterns',
    subtitle: 'Project Loom virtual threads, G1/ZGC memory tuning, Builder & Strategy patterns, and CompletableFuture',
    topic: 'Modern High-Throughput JVM Engineering',
    subtopics: ['Virtual Threads (Project Loom)', 'Heap Regions & G1GC / ZGC', 'CompletableFuture Chaining', 'Builder & Strategy Patterns'],
    estimatedMinutes: 24,
    references: ['https://docs.oracle.com/en/java/javase/21/core/virtual-threads.html'],
    objectives: [
      'Scale blocking I/O servers cleanly using lightweight Java 21 virtual threads (`Executors.newVirtualThreadPerTaskExecutor()`).',
      'Compose non-blocking pipelines with `CompletableFuture.thenApply` / `thenCombine`.',
      'Apply Builder and Strategy design patterns to eliminate telescoping constructors and giant switch blocks.',
    ],
    concepts: [
      {
        heading: 'Java 21 Virtual Threads (Project Loom)',
        body: 'Platform threads map 1:1 to expensive OS threads (~1 MB stack each). **Virtual threads** are managed by the JVM and mount/unmount onto carrier threads automatically whenever blocking I/O occurs, allowing millions of concurrent requests with readable synchronous code!',
        code: `try (var exec = java.util.concurrent.Executors.newVirtualThreadPerTaskExecutor()) {
    var f1 = exec.submit(() -> "task-1");
    System.out.println(f1.get());
}`,
      },
    ],
    realWorldApplication: 'Modern Spring Boot 3.2+ and Helidon services enable virtual threads to handle massive concurrent microservice I/O with minimal memory overhead.',
    questions: [
      { id: 'jv_lm_q01', type: 'mcq', difficulty: 'medium', prompt: 'What is the primary advantage of Java 21 **virtual threads** over classic OS platform threads for I/O-bound web services?', options: ['They bypass CPU caches', 'They are lightweight JVM-managed threads that unmount during blocking I/O, scaling to hundreds of thousands of concurrent tasks with minimal RAM', 'They parallelize single-threaded math 100× faster', 'They disable garbage collection'], correctIndex: 1, hint: 'Cheap creation + non-blocking unmount on I/O!', explanation: 'Virtual threads let blocking I/O scale massively without complex callback chains.' },
      { id: 'jv_lm_q02', type: 'true_false', difficulty: 'medium', prompt: 'Virtual threads should generally NOT be pooled in a small fixed-size pool; instead create a new virtual thread per task via `Executors.newVirtualThreadPerTaskExecutor()`.', correctBoolean: true, hint: 'Oracle’s official Loom guidelines emphasize never pooling virtual threads!', explanation: 'True! Virtual threads are cheap and disposable; limit concurrency to downstream resources with a `Semaphore` instead.' },
      { id: 'jv_lm_q03', type: 'fill_blank', difficulty: 'medium', prompt: 'Which factory creates an executor spawning a fresh Java 21 virtual thread per submitted task? `Executors.____()`', acceptedAnswers: ['newVirtualThreadPerTaskExecutor'], caseInsensitive: false, hint: 'Descriptive Java 21 `Executors` method name.', explanation: '`Executors.newVirtualThreadPerTaskExecutor()` is the standard virtual-thread executor.' },
      { id: 'jv_lm_q04', type: 'mcq', difficulty: 'easy', prompt: 'Which design pattern cleanly replaces a class constructor with 9 optional parameters (the "telescoping constructor" anti-pattern)?', options: ['Singleton', 'Builder', 'Flyweight', 'Iterator'], correctIndex: 1, hint: 'Fluent `.host(...).timeout(...).build()` API.', explanation: 'The Builder pattern constructs immutable complex objects step-by-step with readable named setters.' },
      { id: 'jv_lm_q05', type: 'mcq', difficulty: 'medium', prompt: 'Which garbage collector became the default in modern OpenJDK (Java 9+) balancing throughput and predictable pause times across heap regions?', options: ['SerialGC', 'G1GC (Garbage-First GC)', 'NoGC', 'Manual malloc GC'], correctIndex: 1, hint: 'Divides the heap into equal regions and collects garbage-richest regions first.', explanation: 'G1GC is the default OpenJDK collector targeting balanced throughput and low pauses.' },
      { id: 'jv_lm_q06', type: 'multiple_select', difficulty: 'medium', prompt: 'Which statements about `CompletableFuture<T>` are true?', options: ['`.thenApply(fn)` transforms a resolved value synchronously', '`.exceptionally(ex -> fallback)` recovers from an upstream failure', '`CompletableFuture.allOf(f1, f2)` completes once all given futures finish', '`.join()` always catches and deletes exceptions silently'], correctIndices: [0, 1, 2], hint: '`.join()` throws unchecked `CompletionException` on failure.', explanation: '`thenApply`, `exceptionally`, and `allOf` compose async stages cleanly.' },
      { id: 'jv_lm_q07', type: 'find_error', difficulty: 'hard', prompt: 'Why is pooling virtual threads (`Executors.newFixedThreadPool(10)`) with a virtual thread factory an anti-pattern?', codeSnippet: `// Anti-pattern: pooling cheap disposable virtual threads!`, options: ['A tiny pool artificially caps virtual-thread concurrency and defeats their lightweight per-task design; use `Semaphore` for rate limiting downstream DB calls instead', 'It causes syntax errors', 'Virtual threads crash inside pools', 'Pools delete heap objects'], correctIndex: 0, hint: 'Never pool virtual threads — throttle external resources with a `Semaphore`.', explanation: 'Virtual threads are meant to be created per task and discarded when complete.' },
      { id: 'jv_lm_q08', type: 'mcq', difficulty: 'easy', prompt: 'Which behavioral design pattern lets an application swap sorting or pricing algorithms at runtime via a common interface?', options: ['Strategy', 'Bridge', 'Prototype', 'Memento'], correctIndex: 0, hint: '`Collections.sort(list, comparator)` uses this pattern!', explanation: 'Strategy encapsulates interchangeable algorithms behind a common interface.' },
      { id: 'jv_lm_q09', type: 'arrange_code', difficulty: 'easy', prompt: 'Arrange lines to transform an async `CompletableFuture` with a fallback:', blocks: [{ id: 'b1', code: 'CompletableFuture.supplyAsync(() -> "ok")' }, { id: 'b2', code: '    .thenApply(String::toUpperCase)' }, { id: 'b3', code: '    .exceptionally(e -> "FALLBACK")' }, { id: 'b4', code: '    .thenAccept(System.out::println);' }], correctOrder: ['b1', 'b2', 'b3', 'b4'], hint: 'Supply, map uppercase, handle error, accept output.', explanation: 'Logs `"OK"` or `"FALLBACK"` on error.' },
      { id: 'jv_lm_q10', type: 'debug_code', difficulty: 'medium', prompt: 'Fix the Java 21 virtual thread starter method name typo:', codeSnippet: `Thread.ofVirt().start(task);`, acceptedFixes: ['Thread.ofVirtual().start(task);'], hint: 'Spell out `ofVirtual()`.', explanation: '`Thread.ofVirtual().start(task)` creates and starts a virtual thread.' },
    ],
  },
];
