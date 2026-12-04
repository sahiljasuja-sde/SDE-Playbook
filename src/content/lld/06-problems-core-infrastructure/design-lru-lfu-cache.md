---
title: Design an LRU/LFU Cache
order: 1
subsection: Problems: Core Infrastructure
difficulty: Medium
tags: [LLD, C++, design]
---

## Goals and constraints

Clarify capacity, expiry and thread safety. LRU uses list plus hash map for average O(1); LFU needs frequency buckets and tie-breaking.

## Object model

LRU keeps key→list-iterator plus MRU-to-LRU list. LFU needs key→entry, frequency buckets and minimum-frequency tracking.

## Key decisions and tradeoffs

Define an invariant before mutation; validate inputs and make failure behavior explicit. Prefer standard-library value types and RAII ownership. Keep external effects behind a seam so tests can substitute deterministic collaborators.

## Edge cases and invariants

Zero capacity, update existing key, exact eviction ties, expiry and concurrent recency updates. State assumptions explicitly.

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
struct Lru {
    explicit Lru(std::size_t limit) : capacity(limit) {}
    bool get(int key, int& value) {
        auto it = index.find(key);
        if (it == index.end()) return false;
        order.splice(order.begin(), order, it->second);
        value = it->second->second;
        return true;
    }
    void put(int key, int value) {
        if (capacity == 0) return;
        auto it = index.find(key);
        if (it != index.end()) {
            it->second->second = value;
            order.splice(order.begin(), order, it->second);
            return;
        }
        if (order.size() == capacity) {
            index.erase(order.back().first);
            order.pop_back();
        }
        order.emplace_front(key, value);
        index[key] = order.begin();
    }
    std::size_t capacity;
    std::list<std::pair<int, int>> order;
    std::unordered_map<int, decltype(order.begin())> index;
};
```

## Tests to discuss

Assert access changes LRU order; test LFU tie-break, update, miss, capacity and thread-safety policy.

## Interview follow-ups

State the expected complexity and failure semantics precisely. Explain how the design changes when state becomes persistent, requests become concurrent, or a collaborator becomes remote. Avoid claiming guarantees the excerpt does not provide.
