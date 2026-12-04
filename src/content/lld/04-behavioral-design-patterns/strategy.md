---
title: Strategy
order: 1
subsection: Behavioral Design Patterns
difficulty: Medium
tags: [LLD, C++, design]
---

## Goals and constraints

Select interchangeable algorithms at runtime. Inject a policy such as pricing or routing; std::function or templates may be simpler for small cases.

## Object model

Checkout uses a `Pricing` reference; concrete policies implement quote calculation without the context branching on type.

## Key decisions and tradeoffs

Define an invariant before mutation; validate inputs and make failure behavior explicit. Prefer standard-library value types and RAII ownership. Keep external effects behind a seam so tests can substitute deterministic collaborators.

## Edge cases and invariants

Missing policy, price bounds, and policy mutation during a request. State assumptions explicitly.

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
struct Pricing { virtual ~Pricing()=default; virtual int quote(int) const=0; };
struct Half final: Pricing { int quote(int n) const override{return n/2;} };
```

## Tests to discuss

Run common input vectors against every pricing strategy and test policy selection at composition time.

## Interview follow-ups

State the expected complexity and failure semantics precisely. Explain how the design changes when state becomes persistent, requests become concurrent, or a collaborator becomes remote. Avoid claiming guarantees the excerpt does not provide.
