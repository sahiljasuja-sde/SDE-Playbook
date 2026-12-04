---
title: Producer-Consumer with Condition Variable
order: 2
subsection: Concurrency and Multithreading
difficulty: Medium
tags: [LLD, C++, design]
---

## Goals and constraints

A bounded queue provides backpressure. Protect queue and closed flag with one mutex; condition_variable waits always use a predicate.

## Object model

Queue owns the buffer, capacity/closed state, mutex and condition variable; producers and consumers synchronize through queue operations.

## Key decisions and tradeoffs

Shutdown sets closed under the queue mutex and notifies all waiters. The destructor must not race with users; join producer/consumer threads before destroying shared state. Predicate waits handle spurious wakeups.

## Edge cases and invariants

Spurious wakeups, close while blocked, full queue, and close with buffered items. State assumptions explicitly.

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
struct Queue {
    explicit Queue(std::size_t limit) : capacity(limit) {
        if (capacity == 0) throw std::invalid_argument("capacity must be positive");
    }
    bool push(int value) {
        std::unique_lock<std::mutex> lock(m);
        notFull.wait(lock, [this] { return closed || q.size() < capacity; });
        if (closed) return false;
        q.push(value);
        lock.unlock();
        notEmpty.notify_one();
        return true;
    }
    std::optional<int> pop() {
        std::unique_lock<std::mutex> lock(m);
        notEmpty.wait(lock, [this] { return closed || !q.empty(); });
        if (q.empty()) return std::nullopt;
        int value = q.front();
        q.pop();
        lock.unlock();
        notFull.notify_one();
        return value;
    }
    void close() {
        { std::lock_guard<std::mutex> lock(m); closed = true; }
        notEmpty.notify_all();
        notFull.notify_all();
    }
    const std::size_t capacity;
    std::mutex m;
    std::condition_variable notEmpty, notFull;
    std::queue<int> q;
    bool closed = false;
};
```

## Tests to discuss

Test blocked producer/consumer wakeup, drain-on-close behavior, and no lost or duplicated items.

## Interview follow-ups

State the expected complexity and failure semantics precisely. Explain how the design changes when state becomes persistent, requests become concurrent, or a collaborator becomes remote. Avoid claiming guarantees the excerpt does not provide.
