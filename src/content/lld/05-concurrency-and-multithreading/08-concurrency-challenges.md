---
title: "Concurrency Challenges: Deadlock and Livelock"
order: 8
difficulty: Intermediate
tags: [lld, cpp, concurrency, deadlock, livelock]
subsection: "LLD - Concurrency and Multithreading"
---

# Concurrency Challenges: Deadlock and Livelock

## Deadlock

A deadlock occurs when threads wait indefinitely for resources held by one another. The four Coffman conditions must all hold:

1. **Mutual exclusion:** A resource can be held by only one thread at a time.
2. **Hold and wait:** A thread holds one resource while waiting for another.
3. **No preemption:** A resource cannot be forcibly taken from its owner.
4. **Circular wait:** Threads form a cycle of waiting dependencies.

Break at least one condition. Common techniques include consistent global lock ordering, minimizing lock scope, and avoiding I/O or unknown callbacks while holding locks. For multiple mutexes, `std::scoped_lock` (C++17) uses a deadlock-avoidance acquisition algorithm:

```cpp
#include <mutex>

struct Account {
    std::mutex mutex;
    int balanceCents = 0;
};

bool transfer(Account& from, Account& to, int amountCents) {
    if (&from == &to || amountCents <= 0) return false;
    std::scoped_lock lock(from.mutex, to.mutex);
    if (from.balanceCents < amountCents) return false;
    from.balanceCents -= amountCents;
    to.balanceCents += amountCents;
    return true;
}
```

Timeouts can bound a wait when using timed-lock primitives, but they do not replace a clear locking protocol.

## Livelock

In a livelock, threads remain active but repeatedly react to each other without useful progress. For example, two workers can both release a contested resource, wait the same interval, and retry in lockstep.

Use randomized backoff or jitter, deterministic tie-breaking, bounded retries, or a queueing primitive to break the repeated synchronized retry pattern. Monitor progress, not only whether threads are blocked.

## Compare

| | Deadlock | Livelock |
| --- | --- | --- |
| Thread state | Blocked or waiting | Runnable and repeatedly executing |
| Useful progress | None | None |
| Typical mitigation | Lock ordering, reduced lock scope, deadlock-avoiding acquisition | Jitter, asymmetric priority, bounded retry |

