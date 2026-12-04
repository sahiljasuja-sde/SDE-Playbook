---
title: Observer
order: 2
subsection: Behavioral Design Patterns
difficulty: Medium
tags: [LLD, C++, design]
---

## Goals and constraints

Notify subscribers without hard-wiring consumers to producers. Define delivery order, lifetime, unsubscribe and callback-failure behavior.

## Object model

Subject stores subscriptions; observers receive immutable event values and own their own response behavior.

## Key decisions and tradeoffs

Define an invariant before mutation; validate inputs and make failure behavior explicit. Prefer standard-library value types and RAII ownership. Keep external effects behind a seam so tests can substitute deterministic collaborators.

## Edge cases and invariants

Subscriber destruction, unsubscribe during publication, reentrancy, and callback exception. State assumptions explicitly.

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
struct Subject { std::vector<std::function<void(int)>> callbacks; void subscribe(std::function<void(int)> f){callbacks.push_back(std::move(f));} void publish(int n) const{for(auto& f:callbacks)f(n);} };
```

## Tests to discuss

Verify delivery to all subscribers, no delivery after unsubscribe, and documented exception isolation.

## Interview follow-ups

State the expected complexity and failure semantics precisely. Explain how the design changes when state becomes persistent, requests become concurrent, or a collaborator becomes remote. Avoid claiming guarantees the excerpt does not provide.
