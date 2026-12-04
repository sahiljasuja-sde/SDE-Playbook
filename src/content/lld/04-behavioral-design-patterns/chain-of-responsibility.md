---
title: Chain of Responsibility
order: 5
subsection: Behavioral Design Patterns
difficulty: Medium
tags: [LLD, C++, design]
---

## Goals and constraints

Pass requests through ordered handlers until one handles it. Make order, terminal behavior and unhandled requests explicit.

## Object model

Handlers receive a request and may handle it or forward to a successor; chain order is configured explicitly.

## Key decisions and tradeoffs

Define an invariant before mutation; validate inputs and make failure behavior explicit. Prefer standard-library value types and RAII ownership. Keep external effects behind a seam so tests can substitute deterministic collaborators.

## Edge cases and invariants

No handler accepts, duplicate handling, cyclic links, and handler exception. State assumptions explicitly.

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
struct Handler { virtual ~Handler()=default; virtual bool handle(int) const=0; };
struct Positive final: Handler { bool handle(int n) const override{return n>0;} };
```

## Tests to discuss

Verify first-match behavior, order, short-circuiting, and final unhandled result.

## Interview follow-ups

State the expected complexity and failure semantics precisely. Explain how the design changes when state becomes persistent, requests become concurrent, or a collaborator becomes remote. Avoid claiming guarantees the excerpt does not provide.
