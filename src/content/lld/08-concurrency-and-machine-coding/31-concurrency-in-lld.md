---
title: Concurrency in Low-Level Design
order: 1031
difficulty: Intermediate
tags: [lld, cpp, concurrency, mutex, condition-variable, atomics, thread-safety]
subsection: "LLD - Concurrency and Machine Coding"
---

# Low-Level Design: Concurrency and Thread Safety

Many LLD problems—such as a **Parking Lot**, **Rate Limiter**, **Logger**, **Elevator Controller**, or **Booking/Inventory System**—are accessed concurrently by multiple threads. Designing for thread safety requires protecting shared mutable state, avoiding deadlocks, and coordinating waiting threads cleanly.

In simple words:
Never let two threads read-modify-write shared state unsynchronized, always acquire locks in a **consistent global order** to prevent deadlocks, and use **condition variables** instead of busy spin-loops when waiting for state changes.

---

### 1. Real-Life Example: Thread-Safe Bounded Task Queue / Slot Pool

Imagine multiple producer threads enqueuing work items and consumer worker threads dequeuing them:
- If two threads push or pop from a `std::vector` or `std::queue` simultaneously without synchronization, data races and undefined behavior occur.
- Using `std::mutex` + `std::lock_guard` protects the queue invariants, while `std::condition_variable` lets workers sleep efficiently until work arrives or shutdown is requested.

---

### 2. How Concurrency Primitives Work in C++

Let's implement a thread-safe `ThreadSafeCounter` using `std::mutex` and `std::lock_guard` (RAII lock management), alongside a note on `std::atomic` and `std::condition_variable`.

```cpp
#include <iostream>
#include <mutex>
#include <thread>
#include <vector>
using namespace std;

class ThreadSafeCounter {
private:
    mutable mutex mtx;
    long long count = 0;

public:
    void increment() {
        lock_guard<mutex> lock(mtx); // Automatically unlocks on scope exit (RAII)
        ++count;
    }

    long long getValue() const {
        lock_guard<mutex> lock(mtx);
        return count;
    }
};

int main() {
    ThreadSafeCounter counter;
    vector<thread> workers;

    for (int t = 0; t < 4; ++t) {
        workers.emplace_back([&counter]() {
            for (int i = 0; i < 10000; ++i) {
                counter.increment();
            }
        });
    }

    for (auto& th : workers) {
        th.join();
    }

    cout << "Expected: 40000 | Actual: " << counter.getValue() << "\n";
    return 0;
}
```

**Output:**
```text
Expected: 40000 | Actual: 40000
```

---

### 3. Understand the Important Parts

#### A. Always Use RAII Guards (`std::lock_guard` / `std::unique_lock`)
Manual `mtx.lock()` and `mtx.unlock()` risk forgetting an unlock on early returns or exceptions. RAII lock guards release the mutex deterministically when leaving scope.

#### B. Preventing Deadlocks & Race Conditions
- **Lock Ordering:** If code ever acquires two mutexes (`mutexA`, `mutexB`), always acquire them in the **same fixed order** across all threads (or use `std::scoped_lock(mutexA, mutexB)`).
- **Avoid Holding Locks During Slow I/O or External Callbacks:** Release locks before network/disk calls or invoking external observers to prevent lock contention and deadlocks.
- **`std::condition_variable` vs. Busy Waiting:** Use `cv.wait(lock, [&]{ return ready; })` so threads sleep without burning CPU cycles.
- **`std::atomic`:** Great for single lock-free scalar counters/flags, whereas multi-field invariants or compound state transitions usually call for a `std::mutex`.

---

### 4. What Happens Internally?

```text
Thread 1 ──┐
Thread 2 ──┼──► lock_guard<mutex> (serializes critical section `++count`)
Thread 3 ──┤
Thread 4 ──┘     [No lost updates; deterministic 40000 total]
```

---

### 5. Key Concurrency Primitives & When to Use Them

| Primitive | Best For | Key Watch-Out |
| :--- | :--- | :--- |
| **`std::mutex` + `std::lock_guard`** | Protecting shared data & multi-step invariants | Keep critical sections short; enforce lock order |
| **`std::unique_lock` + `std::condition_variable`** | Waiting for a predicate/event without busy-spinning | Always check predicate in a loop / lambda (spurious wakeups) |
| **`std::atomic<T>`** | Lock-free flags, metrics, or single counters | Doesn't automatically protect multi-variable invariants |
| **`std::shared_mutex`** | Reader-heavy shared state (`std::shared_lock` for readers) | Can add overhead if writes are frequent or contention is tiny |

---

### 6. Interview Answer

> *"In concurrency-sensitive LLD problems, I guard shared mutable state using RAII locks like `std::lock_guard` or `std::scoped_lock`, enforce a consistent lock acquisition order to prevent deadlocks, use `std::condition_variable` instead of busy polling for state waits, and keep I/O or external callbacks outside critical sections. For single counters or flags, `std::atomic` is useful, while compound state invariants are safer behind a mutex."*

**The Key Idea:** Protect shared state with RAII locks, avoid nested lock cycles, and wait with condition variables rather than spinning.
