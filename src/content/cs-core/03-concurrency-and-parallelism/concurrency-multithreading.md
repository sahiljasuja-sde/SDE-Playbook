---
title: "Concurrency, Multithreading & Thread Pool Construction"
order: 31
subsection: "Concurrency and Parallelism"
tags: [cs-core, concurrency, multithreading, cpp]
---

# Concurrency, Multithreading & Thread Pool Construction

* **GeeksforGeeks Topic Hub:** [Multithreading in C++ – GeeksforGeeks](https://www.geeksforgeeks.org/multithreading-in-cpp/)
* **Priority:** **P1 – Must Do** *(Frequently tested in live coding at Microsoft, NVIDIA, Amazon, Uber)*
* **Target Companies:** Microsoft, NVIDIA, Amazon, Google, Meta, Bloomberg

---

## 1. Mutexes, Condition Variables & Spurious Wakeups

* **GeeksforGeeks Reference:** [std::mutex in C++ – GeeksforGeeks](https://www.geeksforgeeks.org/std-mutex-in-cpp/) | [Condition Variable in C++ – GeeksforGeeks](https://www.geeksforgeeks.org/cpp-multithreading-condition-variable/)

### Definition
* **Race Condition:** Occurs when two or more threads access shared mutable state concurrently, at least one access is a write, and program correctness depends on non-deterministic thread scheduling.
* **Mutex (`std::mutex`):** Mutual exclusion primitive ensuring only one thread enters a critical section at a time. Always pair with RAII wrappers (`std::lock_guard` for simple scopes; `std::unique_lock` when unlocking/relocking or waiting on a condition variable).
* **Condition Variable (`std::condition_variable`):** Synchronization primitive that puts a thread to sleep (atomically releasing its `unique_lock`) until another thread modifies shared state and calls `notify_one()` or `notify_all()`.

### Why `cv.wait` Must Always Use a Predicate (`while` Loop)
1. **Spurious Wakeups:** OS thread schedulers (`pthread_cond_wait` / Windows Condition Variables) can occasionally wake a sleeping thread even when no thread called `notify`.
2. **Stolen Wakeups:** Between `notify_one()` being called and the woken thread reacquiring the mutex, a third thread might grab the mutex and consume the resource first.
* Always write `cv.wait(lock, [&]{ return condition_is_true; });` (which expands to `while (!condition_is_true) cv.wait(lock);`).

---

## 2. Atomics, Memory Ordering & False Sharing

* **GeeksforGeeks Reference:** [Atomic Operations in C++ – GeeksforGeeks](https://www.geeksforgeeks.org/atomic-operations-in-cpp/) | [False Sharing in C++ – GeeksforGeeks](https://www.geeksforgeeks.org/false-sharing-in-cpp-multithreading/)

### Memory Ordering Models (`std::memory_order`)
* **`memory_order_seq_cst` (Sequential Consistency — Default):** Guarantees all threads observe all atomic operations in a single total global order. Safest, highest fence overhead on weakly-ordered CPUs (ARM/POWER).
* **`memory_order_acquire` & `memory_order_release`:** Establishes a **happens-before** synchronization edge between a thread performing a `release` store and a thread performing an `acquire` load on the same atomic variable—preventing prior writes in the producer from being reordered after the release, and subsequent reads in the consumer from being reordered before the acquire.
* **`memory_order_relaxed`:** Guarantees atomicity and modification order of that single variable only, with zero cross-thread ordering constraints (ideal for simple telemetry/metrics counters).

### False Sharing & Cache Line Alignment
Modern CPUs fetch memory into L1/L2 caches in **64-byte cache lines**.
* **False Sharing:** Occurs when Thread A on Core 0 updates `counterA` and Thread B on Core 1 updates an unrelated variable `counterB` that happens to sit in the **same 64-byte cache line**. Under the **MESI cache coherence protocol**, each write invalidates the entire cache line on the other core, causing severe cache-line bouncing.
* **Fix:** Pad or align per-thread variables onto separate cache lines:
  ```cpp
  struct alignas(64) PaddedCounter {
      std::atomic<long long> value{0};
  };

````

## 3. Complete Production C++17 Thread Pool Implementation

* **GeeksforGeeks Reference:** [Thread Pool in C++ – GeeksforGeeks](https://www.geeksforgeeks.org/thread-pool-in-cpp/)

```
#include <vector>
#include <queue>
#include <thread>
#include <mutex>
#include <condition_variable>
#include <functional>
#include <future>
#include <stdexcept>
#include <type_traits>

class ThreadPool {
public:
    explicit ThreadPool(size_t numThreads) : stop(false) {
        for (size_t i = 0; i < numThreads; ++i) {
            workers.emplace_back([this] {
                while (true) {
                    std::function<void()> task;
                    {
                        std::unique_lock<std::mutex> lock(queueMutex);
                        cv.wait(lock, [this] {
                            return stop || !tasks.empty();
                        });

                        // Exit only after draining all queued tasks during shutdown
                        if (stop && tasks.empty()) {
                            return;
                        }

                        task = std::move(tasks.front());
                        tasks.pop();
                    }
                    // Execute OUTSIDE the mutex lock so workers run in parallel!
                    task();
                }
            });
        }
    }

    template <class F, class... Args>
    auto enqueue(F&& f, Args&&... args)
        -> std::future<std::invoke_result_t<F, Args...>> {
        using ReturnType = std::invoke_result_t<F, Args...>;

        auto packagedTask = std::make_shared<std::packaged_task<ReturnType()>>(
            std::bind(std::forward<F>(f), std::forward<Args>(args)...)
        );

        std::future<ReturnType> resultFuture = packagedTask->get_future();
        {
            std::unique_lock<std::mutex> lock(queueMutex);
            if (stop) {
                throw std::runtime_error("Cannot enqueue task on a stopped ThreadPool");
            }
            tasks.emplace([packagedTask]() { (*packagedTask)(); });
        }
        cv.notify_one();
        return resultFuture;
    }

    ~ThreadPool() {
        {
            std::unique_lock<std::mutex> lock(queueMutex);
            stop = true;
        }
        cv.notify_all();
        for (std::thread& worker : workers) {
            if (worker.joinable()) {
                worker.join();
            }
        }
    }

    ThreadPool(const ThreadPool&) = delete;
    ThreadPool& operator=(const ThreadPool&) = delete;

private:
    std::vector<std::thread> workers;
    std::queue<std::function<void()>> tasks;
    std::mutex queueMutex;
    std::condition_variable cv;
    bool stop;
};

```

#### Step-by-Step Walkthrough of Critical Design Details

1. **Executing `task()` outside the `lock` block:** The inner `{ ... }` scope unlocks `queueMutex` immediately after popping `task`. If `task()` ran inside the lock, all worker threads would serialize and run single-threaded!

2. **Wrapping `std::packaged_task` inside `std::shared_ptr`:** `std::function<void()>` requires its callable target to be **copy-constructible**, whereas `std::packaged_task` is **move-only**. Wrapping it in `std::shared_ptr` makes the lambda copyable while tying the future's result/exception directly to `resultFuture`.

3. **Graceful Shutdown in `~ThreadPool()`:** Sets `stop = true` under `queueMutex` (so no worker misses the flag right before calling `cv.wait`), calls `cv.notify_all()` to wake all idle workers, drains remaining tasks (`if (stop && tasks.empty()) return;`), and joins every thread cleanly.

## 4. Classic Concurrency Coding Pattern: Bounded Blocking Queue

* **GeeksforGeeks Reference:** [Producer-Consumer Problem in C++ – GeeksforGeeks](https://www.geeksforgeeks.org/producer-consumer-problem-in-c/)

```
#include <queue>
#include <mutex>
#include <condition_variable>

template <typename T>
class BoundedBlockingQueue {
private:
    std::queue<T> q;
    size_t capacity;
    std::mutex mtx;
    std::condition_variable notFull;
    std::condition_variable notEmpty;

public:
    explicit BoundedBlockingQueue(size_t cap) : capacity(cap) {}

    void push(T item) {
        std::unique_lock<std::mutex> lock(mtx);
        notFull.wait(lock, [this] { return q.size() < capacity; });
        q.push(std::move(item));
        notEmpty.notify_one();
    }

    T pop() {
        std::unique_lock<std::mutex> lock(mtx);
        notEmpty.wait(lock, [this] { return !q.empty(); });
        T item = std::move(q.front());
        q.pop();
        notFull.notify_one();
        return item;
    }
};

```

## 5. High-Yield Interview Questions & Follow-Ups

1. **What is the ABA Problem in Lock-Free Programming (`compare_exchange_weak`), and how do you solve it?**

   * **Answer:** Thread 1 reads value `A` at the head of a lock-free stack and gets preempted. Thread 2 pops `A`, pops `B`, and pushes `A` back. When Thread 1 resumes, `CAS(&head, A, B)` succeeds because `head` equals `A` again, even though the underlying list structure changed (potentially corrupting `head` to a freed node `B`).

   * **Solution:** Use **Tagged Pointers / Version Counters** (packing a monotonically increasing version tag alongside the pointer using double-width CAS, or hazard pointers / epoch-based reclamation).

2. **Why choose `std::shared_mutex` (Reader-Writer Lock) vs. `std::mutex`?**

   * **Answer:** `std::shared_mutex` allows multiple concurrent readers (`std::shared_lock`) while granting exclusive access to a single writer (`std::unique_lock`). It shines when reads vastly outnumber writes and critical sections are non-trivial; for tiny critical sections, a standard `std::mutex` often outperforms due to lower atomic bookkeeping overhead.

3. **What is Priority Inversion, and how is it mitigated?**

   * **Answer:** A high-priority thread `H` waits on a mutex held by a low-priority thread `L`, while a medium-priority thread `M` preempts `L` indefinitely—effectively starving `H`. Mitigated via **Priority Inheritance** (temporarily boosting `L`'s priority to `H`'s priority until `L` releases the lock).
