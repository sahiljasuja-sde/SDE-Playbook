---
title: Concurrency and Multithreading
order: 5
---

# Concurrency and Multithreading

Concurrency designs are defined by shared invariants, not by the number of threads. Identify which data is shared, which operations may run concurrently, and who owns worker and task lifetimes before selecting a primitive. C++ data races are undefined behavior; protect each invariant consistently and keep critical sections short. Prefer RAII locks so exceptions and early returns do not strand a mutex.

## Concept map

- **Protect a small invariant:** `std::mutex` with `std::lock_guard`; use `std::unique_lock` when a lock must be released/reacquired or passed to a condition-variable wait.
- **Wait for work or capacity:** `std::condition_variable` plus a predicate guarded by the same mutex; notify after changing the predicate state.
- **Many readers, fewer writers:** `std::shared_mutex` with shared and exclusive locks, only when workload measurements justify it.
- **Reuse worker threads:** a thread pool combines a synchronized task queue, worker loop, failure policy, and explicit shutdown contract.

## Choosing and trading off

Begin with a mutex; a reader-writer lock is not automatically faster and may starve writers. Condition variables are for waiting on state changes, not for storing notifications—always wait on a predicate to handle spurious wakeups. A bounded producer-consumer queue adds backpressure; decide whether producers block, time out, or fail. A pool limits active threads but requires policy for queue bounds, task errors, cancellation, and whether shutdown drains pending jobs.

## Common pitfalls

Unsynchronized reads, callbacks under a lock, inconsistent lock ordering, and returning references after unlocking can cause races or deadlocks. Shutdown must publish a stopping state, wake blocked workers, and join them before shared state is destroyed. Do not detach workers that still access an owning object.

## Interview approach

**Checklist:** state the invariant and its mutex; draw producer/consumer and ownership lifetimes; show predicates and notifications; define lock ordering and callback boundaries; explain stop, drain, and join behavior; test blocked shutdown and contention; and mention ThreadSanitizer or workload benchmarking where useful. Code samples are focused Modern C++17/20 excerpts, not complete applications.

## Topics

- [Concurrency 101](06-concurrency-101.md)
- [Mutexes and Lock Guards](mutex-and-lock-guards.md)
- [Synchronization Primitives](07-synchronization-primitives.md)
- [Deadlock and Livelock](08-concurrency-challenges.md)
- [Concurrency Patterns](09-concurrency-patterns.md)
- [Producer-Consumer with Condition Variable](producer-consumer-condvar.md)
- [Reader-Writer Lock](reader-writer-lock.md)
- [C++ Thread Pool](cpp-thread-pool.md)
