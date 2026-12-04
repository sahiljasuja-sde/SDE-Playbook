---
title: Concurrency and Parallelism
order: 30
subsection: CS Core
tags: [cs-core, concurrency, cpp]
---

# Concurrency and Parallelism

Build correct synchronization around shared state before optimizing. The guide covers mutexes, condition variables, spurious wakeups, atomics and memory ordering, false sharing, a C++17 thread pool, a bounded blocking queue, and interview follow-ups.

## Guides

- [Concurrency, Multithreading, and Thread Pool Construction](./concurrency-multithreading)
- [Memory Ordering and Atomics](./01-memory-model-and-atomics/_overview)

Use predicate-based condition-variable waits, keep task execution outside queue locks, and prove the synchronization relationship before choosing a relaxed memory order.
