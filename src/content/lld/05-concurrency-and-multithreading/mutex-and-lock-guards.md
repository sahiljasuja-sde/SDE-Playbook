---
title: Mutexes and Lock Guards
order: 1
subsection: Concurrency and Multithreading
difficulty: Medium
tags: [LLD, C++, design]
---

## Goals and constraints

Protect shared invariants with RAII: lock_guard for lexical sections, unique_lock for waits/deferred acquisition. Return snapshots, not references beyond lock lifetime.

## Object model

Counter owns both value and mutex; each read/write uses the same mutex and returns values, not unlocked references.

## Key decisions and tradeoffs

Protect all reads and writes to the invariant with the same mutex. Lock guards release during exceptions; avoid calling external callbacks under lock.

## Edge cases and invariants

Exception while locked, read/write race, and lock ordering if state expands. State assumptions explicitly.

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
struct Counter { mutable std::mutex m; int n=0; void increment(){std::lock_guard<std::mutex> l(m);++n;} int get() const{std::lock_guard<std::mutex> l(m);return n;} };
```

## Tests to discuss

Run concurrent increments and compare final count; inject exceptions and verify later access remains possible.

## Interview follow-ups

State the expected complexity and failure semantics precisely. Explain how the design changes when state becomes persistent, requests become concurrent, or a collaborator becomes remote. Avoid claiming guarantees the excerpt does not provide.
