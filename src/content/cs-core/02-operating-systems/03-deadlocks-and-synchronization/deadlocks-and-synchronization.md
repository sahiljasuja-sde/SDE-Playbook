---
title: Deadlocks and Synchronization
order: 27
subsection: "Operating Systems / Deadlocks and Synchronization"
tags: [cs-core, operating-systems, deadlocks]
---

# Deadlocks and Synchronization

Synchronization preserves invariants when execution can interleave. A mutex gives exclusive access to a critical section; a condition variable lets a thread sleep until a predicate may have changed; a semaphore represents a count of available permits. Atomics are appropriate for particular lock-free or low-level coordination patterns, but they do not automatically make multi-step invariants safe.

Protect an invariant, not merely a variable. For example, if a queue’s size and backing storage must agree, all operations that can change that relationship need a coherent synchronization policy. Keep critical sections short and avoid holding a lock while waiting for network, disk, or user input.

## Deadlock and prevention

The four classic necessary conditions for deadlock are mutual exclusion, hold-and-wait, no preemption, and circular wait. A common pattern is thread A holding lock 1 while requesting lock 2, while thread B holds lock 2 and requests lock 1.

Prevent circular wait with a global lock order and acquire every related lock in that order. Alternatives include reducing nested locking, using `std::scoped_lock` for a fixed set of C++ mutexes, or using `try_lock` with rollback and retry. Retry must be bounded or backed off: otherwise it can cause livelock or starvation.

```cpp
#include <mutex>

std::mutex account_a_mutex;
std::mutex account_b_mutex;
int account_a = 100;
int account_b = 50;

void transfer(int amount) {
    std::scoped_lock lock(account_a_mutex, account_b_mutex);
    account_a -= amount;
    account_b += amount;
}
```

This illustrative C++20 function omits validation, account selection, and application-level error handling. `std::scoped_lock` avoids deadlock while acquiring both mutexes; it does not define business rules such as insufficient funds.

## Other concurrency failures

Race conditions occur when correctness depends on an uncontrolled interleaving. A data race in C++—conflicting unsynchronized accesses where at least one is a write—is undefined behavior. Starvation means a thread makes no progress because others continually win resources. Livelock means participants remain active but repeatedly undo one another’s progress. Priority inversion occurs when a high-priority task waits on a lock held by a lower-priority task that cannot run promptly.

Condition-variable waits must test a predicate in a loop because wakeups can be spurious and another thread may consume the condition first. Prefer RAII lock ownership (`std::lock_guard` or `std::unique_lock`) so early returns and exceptions do not leave a mutex locked.

In interviews, state the invariant, lock ownership, acquisition order, blocking points, and progress guarantee. Then explain how you would detect the failure: thread stacks and lock-wait traces for deadlock; race detection and stress tests for data races; queue and scheduling metrics for starvation.

