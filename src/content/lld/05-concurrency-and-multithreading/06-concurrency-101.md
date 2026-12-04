---
title: "Concurrency 101"
order: 6
difficulty: Beginner
tags: [lld, cpp, concurrency, threads, race-conditions]
subsection: "LLD - Concurrency and Multithreading"
---

# Concurrency 101

Concurrency structures multiple tasks so their lifetimes overlap and each can make progress. It helps keep applications responsive and hide I/O wait time. Parallelism is simultaneous execution on multiple processing units; concurrency can also be interleaved on one core.

## Processes and threads

| Process | Thread |
| --- | --- |
| Has an isolated virtual address space | Shares the process heap and globals |
| Communicates through IPC or explicit shared memory | Communicates directly through shared state |
| Usually has stronger fault isolation | A thread bug can corrupt or terminate its process |
| Creation and context switching are generally heavier | Has its own stack and registers within the process |

## Thread lifecycle

A thread is created, becomes runnable, runs when scheduled, may block on a lock/condition variable/I/O, and eventually terminates. In C++, a `std::thread` must be joined or detached before its destructor runs; joining is generally the safer ownership contract.

## Critical sections and races

A **critical section** accesses shared mutable state that must be protected as one operation. A **race condition** is behavior that depends on the interleaving of operations. In C++, conflicting non-atomic accesses without a happens-before relationship constitute a data race and cause undefined behavior.

```cpp
#include <atomic>
#include <mutex>

int guardedCounter = 0;
std::mutex counterMutex;
std::atomic<int> atomicCounter{0};

void incrementCounters() {
    {
        std::lock_guard<std::mutex> lock(counterMutex);
        ++guardedCounter;
    }
    atomicCounter.fetch_add(1, std::memory_order_relaxed);
}
```

Use a mutex when several operations must preserve a shared invariant. An atomic operation is appropriate for a standalone atomic value; it does not automatically make a larger multi-field invariant safe.

## Interview checklist

- Identify shared mutable state and state the invariant.
- Decide which operations must be atomic with respect to one another.
- Prefer RAII synchronization and short critical sections.
- Explain ownership and shutdown: wake blocked workers, then join them before destroying shared state.

