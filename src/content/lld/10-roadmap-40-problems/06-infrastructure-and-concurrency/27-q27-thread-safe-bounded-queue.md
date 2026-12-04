---
title: "Q27: Thread-Safe Bounded Queue"
order: 2127
difficulty: Medium
tags: [lld, cpp, concurrency, condition-variable, producer-consumer, bounded-queue]
subsection: "LLD - Infrastructure and Concurrency"
---

# Q27: Thread-Safe Bounded Queue

A **Thread-Safe Bounded Queue** implements the producer-consumer pattern using a **circular ring buffer**, a `std::mutex`, and **two `std::condition_variable`s** (`notFull` and `notEmpty`) with predicate-based waits (`while` loops / `wait(lk, pred)`) to prevent spurious wakeups and deadlocks, plus clean shutdown/poison-pill handling.

---

## Part 1: Problem Framing & Design Kickoff

### 1. Problem Statement
Design a fixed-capacity blocking queue supporting concurrent producers and consumers with condition variables, timeout support, and clean shutdown.

### 2. Basic Requirements
1. Construct with positive `capacity` (throw `invalid_argument` if `capacity == 0`).
2. `enqueue(item)` blocks while `size == capacity` and queue is not shut down; otherwise pushes item and notifies one waiting consumer.
3. `dequeue(outItem)` blocks while `size == 0` and queue is not shut down; otherwise pops item and notifies one waiting producer.
4. Support timed operations (`tryEnqueueFor`, `tryDequeueFor`) using `wait_for` so callers can bound wait latency.
5. Support `shutdown()` waking all waiting producers and consumers cleanly so worker threads never hang forever.

### 3. Suggested Classes

| Class | Responsibility |
| :--- | :--- |
| `BoundedBlockingQueue<T>` | Ring buffer (`vector<T>`) with `head`, `tail`, `count`, `shutdownFlag`, `queueMutex`, `notFullCv`, and `notEmptyCv` |

### 4. Concepts from Your Roadmap
- **Condition Variables & Predicate Loops:** Always wait with a predicate (`[&]{ return ...; }`) to handle spurious wakeups safely.
- **Ring Buffer & Shutdown Wakeup:** Fixed-size ring buffer avoids unbounded heap growth; `shutdown()` sets `closed = true` and calls `notify_all()` on both condition variables.

### 5. Your First Task (Before Coding)
1. Why use a predicate condition inside `cv.wait(lk, pred)` instead of a plain `if` statement?
2. Why separate `notFullCv` and `notEmptyCv` instead of waking every thread on a single condition variable?
3. When `shutdown()` is called, what should happen to threads currently blocked in `enqueue()` or `dequeue()`?
4. How do `head`, `tail`, `count`, and `capacity` wrap around in a circular buffer?

---

## Part 2: Architecture & Complete C++17 Implementation

### 1. Producer-Consumer Ring Buffer Design

```text
Producers ──(enqueue / notFullCv)──► [ Ring Buffer (capacity N) ] ──(dequeue / notEmptyCv)──► Consumers
                                        head ──► ... ──► tail
shutdown() -> closed = true; notFullCv.notify_all(); notEmptyCv.notify_all();
```

### 2. Complete C++17 Implementation

```cpp
#include <chrono>
#include <condition_variable>
#include <iostream>
#include <mutex>
#include <stdexcept>
#include <string>
#include <thread>
#include <utility>
#include <vector>

using namespace std;

template <typename T>
class BoundedBlockingQueue {
private:
    size_t capacity;
    vector<T> buffer;
    size_t head = 0;  // index of next item to dequeue
    size_t tail = 0;  // index of next free slot to enqueue
    size_t count = 0;
    bool closed = false;

    mutable mutex mtx;
    condition_variable notFullCv;
    condition_variable notEmptyCv;

public:
    explicit BoundedBlockingQueue(size_t cap) : capacity(cap), buffer(cap) {
        if (capacity == 0) {
            throw invalid_argument("BoundedBlockingQueue capacity must be > 0.");
        }
    }

    bool enqueue(T item) {
        unique_lock<mutex> lk(mtx);
        notFullCv.wait(lk, [&] { return closed || count < capacity; });
        if (closed) {
            return false;
        }
        buffer[tail] = move(item);
        tail = (tail + 1) % capacity;
        ++count;
        notEmptyCv.notify_one();
        return true;
    }

    template <typename Rep, typename Period>
    bool tryEnqueueFor(T item, const chrono::duration<Rep, Period>& timeout) {
        unique_lock<mutex> lk(mtx);
        if (!notFullCv.wait_for(lk, timeout, [&] { return closed || count < capacity; })) {
            return false; // Timed out while full
        }
        if (closed) {
            return false;
        }
        buffer[tail] = move(item);
        tail = (tail + 1) % capacity;
        ++count;
        notEmptyCv.notify_one();
        return true;
    }

    bool dequeue(T& outItem) {
        unique_lock<mutex> lk(mtx);
        notEmptyCv.wait(lk, [&] { return closed || count > 0; });
        if (count == 0) {
            // Queue is closed and drained
            return false;
        }
        outItem = move(buffer[head]);
        head = (head + 1) % capacity;
        --count;
        notFullCv.notify_one();
        return true;
    }

    template <typename Rep, typename Period>
    bool tryDequeueFor(T& outItem, const chrono::duration<Rep, Period>& timeout) {
        unique_lock<mutex> lk(mtx);
        if (!notEmptyCv.wait_for(lk, timeout, [&] { return closed || count > 0; })) {
            return false; // Timed out while empty
        }
        if (count == 0) {
            return false;
        }
        outItem = move(buffer[head]);
        head = (head + 1) % capacity;
        --count;
        notFullCv.notify_one();
        return true;
    }

    void shutdown() {
        {
            lock_guard<mutex> lk(mtx);
            closed = true;
        }
        notFullCv.notify_all();
        notEmptyCv.notify_all();
    }

    size_t size() const {
        lock_guard<mutex> lk(mtx);
        return count;
    }
};

// ---------- Demo ----------

int main() {
    BoundedBlockingQueue<string> q(2);

    thread producer([&] {
        for (int i = 1; i <= 4; ++i) {
            q.enqueue("task-" + to_string(i));
        }
        q.shutdown();
    });

    thread consumer([&] {
        string item;
        while (q.dequeue(item)) {
            cout << "Consumed: " << item << "\n";
        }
        cout << "Consumer exiting cleanly after shutdown & drain.\n";
    });

    producer.join();
    consumer.join();
    return 0;
}
```

**Output:**
```text
Consumed: task-1
Consumed: task-2
Consumed: task-3
Consumed: task-4
Consumer exiting cleanly after shutdown & drain.
```

---

## Part 3: Detailed Code Walkthrough & Pattern Analysis

### 1. Graceful Drain on Shutdown
Notice `dequeue()` waits until `closed || count > 0`, and only returns `false` once `count == 0` (when `closed` is true and all queued items have been drained). This ensures consumers process remaining items before exiting.

### 2. Complexity Table
- `enqueue()` / `dequeue()` / `try*For()`: **$O(1)$** per operation once unblocked; space is **$O(C)$** where $C$ is queue capacity.

---

## Part 4: Revision Strategy & Interview Tips
- **Always Use Predicate Waits:** Never rely on bare `cv.wait(lk)` without a predicate loop (`while` / lambda predicate).
- **Avoid Lost Wakeups:** Mutate shared state (`count`, `closed`) while holding `mtx`, then notify condition variables.

---

## Part 5: Important Follow-Up Questions (With Complete C++ Code to Add)

### Follow-Up 1: How do you handle shutdown cleanly without waking threads prematurely or losing messages?
**Answer:** Set `closed = true` under `mtx` and call `notFullCv.notify_all()` and `notEmptyCv.notify_all()`, while letting `dequeue()` drain any remaining items (`count > 0`) before returning `false`.

### Follow-Up 2: What happens if a producer pushes when the queue is full and no consumer is active?
**Answer:** `enqueue()` blocks on `notFullCv` (or returns `false` after `timeout` in `tryEnqueueFor()`), providing natural backpressure so memory doesn't blow up.

### Follow-Up 3: How do you measure/tune queue capacity for peak throughput vs. latency?
**Answer:** Size capacity to absorb bursty producer spikes (`burstRate * maxConsumerPauseTime`) while keeping latency bounded, and monitor queue depth/wait times.

### Follow-Up 4: Why use `unique_lock<mutex>` instead of `lock_guard<mutex>` with `std::condition_variable`?
**Answer:** `std::condition_variable::wait` and `wait_for` temporarily unlock and re-lock the mutex during waiting, which requires a `std::unique_lock<std::mutex>`.

### Follow-Up 5: What if a consumer calls `tryDequeueFor()` and times out?
**Answer:** `wait_for` returns `false` when the predicate remains false after `timeout`, and `tryDequeueFor()` returns `false` without touching `outItem`.

### Follow-Up 6: Why pre-size `buffer(cap)` in the constructor?
**Answer:** Pre-allocating `vector<T> buffer(cap)` avoids heap reallocations during steady-state `enqueue`/`dequeue` cycles.

### Follow-Up 7: How do you support multiple producers and multiple consumers?
**Answer:** Because `mtx` guards `head`, `tail`, `count`, and `closed` on every push/pop, arbitrary numbers of producer and consumer threads are safe.

### Follow-Up 8: How do you prevent `capacity == 0` bugs?
**Answer:** Validate `if (capacity == 0) throw invalid_argument(...)` in the constructor.
