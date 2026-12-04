---
title: Open/Closed Principle
order: 3
subsection: OOP and SOLID Principles
difficulty: Medium
tags: [LLD, C++, design]
---

## Goals and constraints

Extend stable behavior through explicit variation points rather than editing a central conditional for each policy. Avoid speculative abstractions.

## Object model

Checkout owns orchestration and calls a `Discount` policy. Each new pricing rule implements the same contract.

## Key decisions and tradeoffs

Define an invariant before mutation; validate inputs and make failure behavior explicit. Prefer standard-library value types and RAII ownership. Keep external effects behind a seam so tests can substitute deterministic collaborators.

## Edge cases and invariants

No-discount default, boundary price, and addition of a policy without changing existing behavior. State assumptions explicitly.

## Anti-pattern: central type switch

Every new discount requires editing this function, and the set of supported types is encoded as integer values with no compiler-checked contract.

```cpp
inline double discounted_total(double price, int kind) {
    if (kind == 1) return price * 0.9;
    if (kind == 2) return price - 5.0;
    return price;
}
```

## Refactored C++17/20 example

The existing excerpt makes discount behavior a polymorphic policy. Add another implementation of `Discount` without changing the caller or previously tested policies; use this seam only when discount rules are expected to vary.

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
struct Discount { virtual ~Discount()=default; virtual double apply(double) const=0; };
struct NoDiscount final: Discount { double apply(double p) const override{return p;} };
```

## Tests to discuss

Add a new discount implementation; compare old policy outputs and checkout behavior before/after.

## Interview follow-ups

State the expected complexity and failure semantics precisely. Explain how the design changes when state becomes persistent, requests become concurrent, or a collaborator becomes remote. Avoid claiming guarantees the excerpt does not provide.
