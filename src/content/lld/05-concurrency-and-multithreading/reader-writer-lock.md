---
title: Reader-Writer Lock
order: 3
subsection: Concurrency and Multithreading
difficulty: Medium
tags: [LLD, C++, design]
---

## Goals and constraints

std::shared_mutex allows concurrent readers and exclusive writers. Fairness is unspecified; benchmark against a plain mutex.

## Object model

Catalog protects the shared value; readers hold shared locks only while copying, writers hold exclusive locks while replacing.

## Key decisions and tradeoffs

Use shared locks for reads and exclusive locks for writes. Fairness is unspecified, so writer starvation and workload-specific performance are explicit tradeoffs.

## Edge cases and invariants

Writer starvation, attempts to upgrade, and references escaping the lock. State assumptions explicitly.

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
struct Catalog { mutable std::shared_mutex m; std::string value; std::string read() const{std::shared_lock<std::shared_mutex> l(m);return value;} void write(std::string s){std::unique_lock<std::shared_mutex> l(m);value=std::move(s);} };
```

## Tests to discuss

Stress concurrent readers/writers; benchmark with a representative read/write ratio and check eventual writes.

## Interview follow-ups

State the expected complexity and failure semantics precisely. Explain how the design changes when state becomes persistent, requests become concurrent, or a collaborator becomes remote. Avoid claiming guarantees the excerpt does not provide.
