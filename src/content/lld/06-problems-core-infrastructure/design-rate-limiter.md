---
title: Design a Rate Limiter
order: 2
subsection: Problems: Core Infrastructure
difficulty: Medium
tags: [LLD, C++, design]
---

## Goals and constraints

Clarify burst tolerance, scope, key, and fail-open/closed. Token bucket supports bursts; use steady_clock for elapsed time.

## Object model

A bucket stores token count, capacity, refill rate and last monotonic timestamp; a wrapper selects bucket by identity.

## Key decisions and tradeoffs

Use a monotonic clock for elapsed time. Distributed enforcement requires shared atomic state or partitioning and an explicit consistency/availability tradeoff.

## Edge cases and invariants

Burst boundary, clock progression, parallel admission, key eviction and distributed coordination. State assumptions explicitly.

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
struct Bucket { using Clock=std::chrono::steady_clock; double tokens=5; Clock::time_point last=Clock::now(); bool allow(Clock::time_point now=Clock::now()){double dt=std::chrono::duration<double>(now-last).count();tokens=std::min(5.0,tokens+dt);last=now;if(tokens<1)return false;--tokens;return true;} };
```

## Tests to discuss

Use controlled timestamps to test refill/burst exactly; race concurrent requests and assert limit is never exceeded.

## Interview follow-ups

State the expected complexity and failure semantics precisely. Explain how the design changes when state becomes persistent, requests become concurrent, or a collaborator becomes remote. Avoid claiming guarantees the excerpt does not provide.
