---
title: "Synchronization Primitives"
order: 7
difficulty: Intermediate
tags: [lld, cpp, concurrency, mutex, semaphore, condition-variable, atomic]
subsection: "LLD - Concurrency and Multithreading"
---

# Synchronization Primitives

Choose a primitive based on the invariant or coordination requirement. A lock protects shared state; a condition variable waits for a state predicate; an atomic supports individual atomic operations.

## Mutexes and condition variables

- `std::mutex` provides exclusive ownership. Prefer `std::lock_guard` for a simple scope and `std::unique_lock` when a condition-variable wait or explicit unlock is needed.
- `std::condition_variable` waits efficiently for shared state to change. Always wait with a predicate protected by the same mutex; wakeups can be spurious.

```cpp
#include <condition_variable>
#include <mutex>

class ReadySignal {
public:
    void signal() {
        {
            std::lock_guard<std::mutex> lock(mutex_);
            ready_ = true;
        }
        condition_.notify_all();
    }

    void wait() {
        std::unique_lock<std::mutex> lock(mutex_);
        condition_.wait(lock, [this] { return ready_; });
    }

private:
    std::mutex mutex_;
    std::condition_variable condition_;
    bool ready_ = false;
};
```

## Semaphores

A semaphore counts permits. Acquire waits until a permit is available; release returns one. Use it to limit concurrent access or represent available slots. C++20 provides `std::counting_semaphore`; it is not a mutex replacement because it does not enforce that the acquiring thread is the one that releases a permit.

## Locking trade-offs

- **Coarse-grained locking** is simpler but can serialize unrelated work.
- **Fine-grained locking** may increase throughput under contention, but requires careful lock ordering and has more complex failure modes.
- `std::recursive_mutex` allows the same thread to acquire a mutex repeatedly; frequent need for it can indicate that locked and unlocked helper boundaries should be clearer.
- `std::timed_mutex` supports bounded waits; timeout is a policy choice, not a proof that deadlock cannot happen.

## Compare-and-swap

`compare_exchange_weak` and `compare_exchange_strong` atomically replace a value only if it still equals an expected value. In a retry loop, recompute the desired value after failure because `expected` is updated. Lock-free algorithms also need to address ABA and memory reclamation; CAS alone does not solve those problems.

```cpp
#include <atomic>
#include <mutex>

void atomicMax(std::atomic<int>& target, int candidate) {
    int current = target.load(std::memory_order_relaxed);
    while (current < candidate &&
           !target.compare_exchange_weak(
               current, candidate,
               std::memory_order_acq_rel,
               std::memory_order_acquire)) {
    }
}
```

