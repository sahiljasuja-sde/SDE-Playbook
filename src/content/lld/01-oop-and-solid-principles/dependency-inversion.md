---
title: Dependency Inversion Principle
order: 6
subsection: OOP and SOLID Principles
difficulty: Medium
tags: [LLD, C++, design]
---

## Goals and constraints

High-level policy depends on a domain-owned abstraction; concrete infrastructure implements it. Inject via constructors at a composition root.

## Object model

`Checkout` owns the payment use case and references `Gateway`; provider adapters and test fakes implement that port.

## Key decisions and tradeoffs

Define an invariant before mutation; validate inputs and make failure behavior explicit. Prefer standard-library value types and RAII ownership. Keep external effects behind a seam so tests can substitute deterministic collaborators.

## Edge cases and invariants

Timeout, provider decline, duplicate charge, and gateway lifetime. State assumptions explicitly.

## Anti-pattern: high-level policy constructs infrastructure

Checkout is coupled to a concrete provider type and constructs it internally. Tests cannot substitute a fake without changing checkout, and switching providers changes policy code.

```cpp
struct CardProvider {
    bool charge(int cents) { return cents > 0; }
};

struct Checkout {
    bool pay(int cents) {
        CardProvider provider;
        return provider.charge(cents);
    }
};
```

## Refactored C++17/20 example

The existing excerpt makes `Checkout` depend on the `Gateway` contract; the composition root supplies a provider adapter or test fake. This reverses the compile-time dependency while keeping provider-specific behavior at the boundary.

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
struct Gateway { virtual ~Gateway()=default; virtual bool charge(int)=0; };
struct Checkout { Gateway& g; bool pay(int cents){return cents>0&&g.charge(cents);} };
```

## Tests to discuss

Inject a fake gateway for success/failure; test provider error mapping in adapter tests.

## Interview follow-ups

State the expected complexity and failure semantics precisely. Explain how the design changes when state becomes persistent, requests become concurrent, or a collaborator becomes remote. Avoid claiming guarantees the excerpt does not provide.
