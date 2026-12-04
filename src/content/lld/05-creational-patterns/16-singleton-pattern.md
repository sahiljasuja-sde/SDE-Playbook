---
title: Singleton Pattern
order: 1016
difficulty: Beginner
tags: [lld, cpp, design-patterns, creational, singleton, concurrency]
subsection: "LLD - Creational Design Patterns"
---

# Creational Pattern: Singleton

**Singleton** guarantees that a class has **only one instance** across the application and provides a single global access point to that instance.

In simple words:
Ensure there is strictly one shared object of a type (like a logger or configuration manager) and hand back that exact same instance every time anyone asks for it.

---

### 1. Real-Life Example: Application Logger / Print Spooler

Imagine a service where 20 worker threads write diagnostic logs to a file:
- If every module spun up its own uncoordinated logger instance opening the same file, log lines could interleave, duplicate file handles, or waste resources.
- A **Singleton logger** provides one central point of access so all callers write through the same logger instance.

---

### 2. How Singleton Works in C++

In modern C++ (`C++11` and later), **Meyers' Singleton** uses a function-local `static` variable, which the standard guarantees is initialized **lazily and thread-safely** on first call without manual locks.

```cpp
#include <iostream>
#include <string>
using namespace std;

class LoggerService {
private:
    LoggerService() {
        cout << "[LoggerService] Initialized single instance.\n";
    }
    ~LoggerService() = default;

    // Prevent copying and assignment
    LoggerService(const LoggerService&) = delete;
    LoggerService& operator=(const LoggerService&) = delete;

public:
    static LoggerService& getInstance() {
        static LoggerService instance; // Lazy + thread-safe in C++11+
        return instance;
    }

    void log(const string& level, const string& msg) const {
        cout << "[" << level << "] " << msg << "\n";
    }
};

int main() {
    LoggerService& log1 = LoggerService::getInstance();
    LoggerService& log2 = LoggerService::getInstance();

    log1.log("INFO", "Service booted");
    log2.log("WARN", "High memory watermark");

    cout << "Same instance? " << (&log1 == &log2 ? "Yes" : "No") << "\n";
    return 0;
}
```

**Output:**
```text
[LoggerService] Initialized single instance.
[INFO] Service booted
[WARN] High memory watermark
Same instance? Yes
```

---

### 3. Understand the Important Parts

#### A. Private Constructor + Deleted Copy/Move Operations
Making the constructor `private` and marking the copy constructor and copy assignment operator `= delete` prevents external code from creating extra copies (`LoggerService copy = log1;` won't compile).

#### B. Meyers' Singleton vs. Double-Checked Locking
- **Meyers' Singleton (`static LoggerService instance` inside `getInstance()`):** Idiomatic C++11+, lazy, thread-safe, and needs no manual mutex.
- **Double-Checked Locking (raw pointer + `std::mutex`):** Useful when you must explicitly control destruction order or manage a dynamically allocated pointer/reset lifecycle, though prone to subtle memory-ordering bugs if written carelessly without `std::atomic`.

---

### 4. What Happens Internally?

```text
Caller A: LoggerService::getInstance() ──┐
                                        ├──► Function-local static `instance`
Caller B: LoggerService::getInstance() ──┘    (Created once on first call;
                                              &log1 == &log2 is always true)
```

---

### 5. When to Use vs. When to Avoid

| Use When | Avoid / Be Careful When |
| :--- | :--- |
| Truly single shared resource/coordinator (logger, config cache) | You might later want multiple instances (e.g., two DB pools) |
| You need a single global access point | Global state makes unit testing or parallel isolation harder |

---

### 6. Interview Answer

> *"The Singleton pattern ensures a class has only one instance and provides a global access point to it. In C++11 and later, Meyers' Singleton—a function-local `static` variable inside `getInstance()` with deleted copy operations—gives thread-safe lazy initialization cleanly, though I prefer explicit dependency injection when testability or multiple instances may be needed."*

**The Key Idea:** Restrict instantiation so only one instance can exist, while watching out for hidden global-state coupling.
