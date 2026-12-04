---
title: "Concurrency Patterns"
order: 9
difficulty: Intermediate
tags: [lld, cpp, concurrency, thread-pool, producer-consumer, reader-writer]
subsection: "LLD - Concurrency and Multithreading"
---

# Concurrency Patterns

## Signaling

Use a condition variable with a mutex-protected predicate to let a thread sleep until state changes. Use `std::latch` for one-time countdown synchronization and `std::barrier` for reusable phase synchronization in C++20.

## Thread pool

A pool reuses a bounded number of worker threads that consume tasks from a synchronized queue. Define its queue capacity, task-failure policy, shutdown behavior, and whether shutdown drains pending work. A clean shutdown publishes the stop state, wakes workers, and joins them before destroying shared state.

## Producer-consumer

A bounded queue separates task production from processing and applies backpressure when producers outrun consumers. The queue predicate and condition variables should be protected by the same mutex.

```cpp
#include <cstddef>
#include <condition_variable>
#include <mutex>
#include <queue>
#include <stdexcept>
#include <utility>

template <typename T>
class BoundedBuffer {
public:
    explicit BoundedBuffer(std::size_t capacity) : capacity_(capacity) {
        if (capacity_ == 0) {
            throw std::invalid_argument("capacity must be positive");
        }
    }

    bool push(T item) {
        std::unique_lock<std::mutex> lock(mutex_);
        notFull_.wait(lock, [this] { return closed_ || queue_.size() < capacity_; });
        if (closed_) return false;
        queue_.push(std::move(item));
        lock.unlock();
        notEmpty_.notify_one();
        return true;
    }

    bool pop(T& result) {
        std::unique_lock<std::mutex> lock(mutex_);
        notEmpty_.wait(lock, [this] { return closed_ || !queue_.empty(); });
        if (queue_.empty()) return false;
        result = std::move(queue_.front());
        queue_.pop();
        lock.unlock();
        notFull_.notify_one();
        return true;
    }

    void close() {
        {
            std::lock_guard<std::mutex> lock(mutex_);
            closed_ = true;
        }
        notFull_.notify_all();
        notEmpty_.notify_all();
    }

private:
    const std::size_t capacity_;
    std::mutex mutex_;
    std::condition_variable notFull_;
    std::condition_variable notEmpty_;
    std::queue<T> queue_;
    bool closed_ = false;
};
```

Closing the buffer wakes both producers and consumers. Consumers can drain queued items; once it is closed and empty, `pop` returns `false`.

## Reader-writer

`std::shared_mutex` permits multiple readers or one exclusive writer. It can help a read-heavy workload, but fairness and writer starvation are implementation/workload concerns; measure before preferring it to a plain mutex.

```cpp
#include <shared_mutex>
#include <string>
#include <unordered_map>
#include <mutex>

class ConfigCache {
public:
    std::string get(const std::string& key) const {
        std::shared_lock<std::shared_mutex> lock(mutex_);
        auto it = values_.find(key);
        return it == values_.end() ? std::string{} : it->second;
    }

    void put(std::string key, std::string value) {
        std::unique_lock<std::shared_mutex> lock(mutex_);
        values_[std::move(key)] = std::move(value);
    }

private:
    mutable std::shared_mutex mutex_;
    std::unordered_map<std::string, std::string> values_;
};
```

The empty-string miss result is suitable only when it cannot be confused with a stored value; use an optional result if that distinction matters.

