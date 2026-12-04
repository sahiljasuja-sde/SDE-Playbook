---
title: C++ Thread Pool
order: 4
subsection: Concurrency and Multithreading
difficulty: Medium
tags: [LLD, C++, design]
---

## Goals and constraints

Reuse a fixed worker set around a task queue. Define bounds, rejection/cancellation and whether shutdown drains queued work.

## Object model

Pool owns workers, task queue, stopping flag and synchronization; workers take jobs under lock and execute outside it.

## Key decisions and tradeoffs

Shutdown sets the stopping flag under lock, notifies all workers, and joins them. The pool drains queued tasks; submissions after stopping are rejected. Only the lifecycle owner should call shutdown, and it must join workers before destroying the pool. Task exceptions are contained so a worker survives; production code should report them through a future or error handler.

## Edge cases and invariants

Submit after shutdown, pending tasks, throwing tasks, zero workers, and destruction/self-join. State assumptions explicitly.

## C++17/20 implementation excerpt

The following focused excerpt uses standard-library types and can be compiled as a translation unit with the listed headers. It demonstrates a core contract or state boundary, not a complete application.

```cpp
#include <cstddef>
#include <algorithm>
#include <array>
#include <chrono>
#include <condition_variable>
#include <functional>
#include <list>
#include <memory>
#include <mutex>
#include <optional>
#include <queue>
#include <shared_mutex>
#include <stdexcept>
#include <string>
#include <thread>
#include <unordered_map>
#include <utility>
#include <vector>
struct Pool {
    std::mutex m;
    std::condition_variable cv;
    std::queue<std::function<void()>> jobs;
    bool stopping = false;
    std::vector<std::thread> workers;

    explicit Pool(std::size_t count) {
        for (std::size_t i = 0; i < count; ++i) {
            workers.emplace_back([this] {
                for (;;) {
                    std::function<void()> job;
                    {
                        std::unique_lock<std::mutex> lock(m);
                        cv.wait(lock, [this] { return stopping || !jobs.empty(); });
                        if (stopping && jobs.empty()) return;
                        job = std::move(jobs.front());
                        jobs.pop();
                    }
                    try { job(); } catch (...) { }
                }
            });
        }
    }

    void post(std::function<void()> job) {
        {
            std::lock_guard<std::mutex> lock(m);
            if (stopping) throw std::runtime_error("pool is stopping");
            jobs.push(std::move(job));
        }
        cv.notify_one();
    }

    void shutdown() {
        {
            std::lock_guard<std::mutex> lock(m);
            stopping = true;
        }
        cv.notify_all();
        for (auto& worker : workers) if (worker.joinable()) worker.join();
    }

    ~Pool() { shutdown(); }
};
```

## Tests to discuss

Test task execution and error reporting, concurrent submit, shutdown draining, rejection after stop, and repeated lifecycle.

## Interview follow-ups

State the expected complexity and failure semantics precisely. Explain how the design changes when state becomes persistent, requests become concurrent, or a collaborator becomes remote. Avoid claiming guarantees the excerpt does not provide.
