---
title: Memory Ordering and Atomics
order: 33
subsection: "Concurrency / Memory Model and Atomics"
tags: [cs-core, cpp, concurrency, atomics]
---

# Memory Ordering and Atomics

An atomic operation prevents a data race on that atomic object and may impose ordering on other memory operations. It does not automatically make a multi-variable invariant atomic. In C++, conflicting non-atomic accesses without a happens-before relationship constitute a data race and produce undefined behavior.

## Ordering levels

- `memory_order_relaxed` guarantees atomicity and a per-object modification order, but establishes no ordering for unrelated memory.
- `memory_order_release` on a store and a matching `memory_order_acquire` load can publish preceding writes to a thread that observes that store.
- `memory_order_seq_cst` adds a single total order for sequentially consistent operations, simplifying reasoning but potentially constraining optimization.

The right order depends on the synchronization relationship, not on a general “fast versus safe” rule. Start with a mutex or sequentially consistent atomics unless a measured need and a clear proof justify weaker ordering.

```cpp
#include <atomic>
#include <exception>
#include <string>
#include <thread>

int main() {
    std::string message;
    std::atomic<bool> ready{false};

    std::thread producer([&] {
        message = "published";
        ready.store(true, std::memory_order_release);
    });

    std::thread consumer([&] {
        while (!ready.load(std::memory_order_acquire)) {}
        // The acquire that observes true sees the preceding message write.
        if (message != "published") std::terminate();
    });

    producer.join();
    consumer.join();
}
```

This C++17 example demonstrates publication; a production wait should avoid busy-spinning where possible. The release/acquire pair is meaningful only when the acquire observes the release (or its release sequence).

## Failure modes and interview comparisons

Relaxed atomics are often misused to publish adjacent non-atomic data, which can still race. A compare-exchange loop must handle both success and failure orders and refresh its expected value. Lock-free does not mean wait-free: an operation may repeatedly retry or starve. False sharing—independent hot atomics on one cache line—can harm performance without a correctness bug.

Atomics also do not prevent logical races such as lost updates across several fields. Use a mutex when the invariant is multi-step or when proof complexity outweighs measured benefit. In interviews, draw the happens-before edge, state which write is published, and distinguish atomicity, visibility, and ordering. Test concurrent code with stress and race-detection tools, while recognizing that a test run cannot prove correctness.

