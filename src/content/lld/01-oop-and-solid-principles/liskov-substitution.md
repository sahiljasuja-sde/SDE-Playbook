---
title: Liskov Substitution Principle
order: 4
subsection: OOP and SOLID Principles
difficulty: Medium
tags: [LLD, C++, design]
---

## Goals and constraints

Subtypes preserve caller expectations: do not strengthen preconditions, weaken postconditions or violate base invariants. Test all implementations against the same contract.

## Object model

A read-only `Lookup` promises the same lookup semantics for every implementation; concrete storage is replaceable.

## Key decisions and tradeoffs

Define an invariant before mutation; validate inputs and make failure behavior explicit. Prefer standard-library value types and RAII ownership. Keep external effects behind a seam so tests can substitute deterministic collaborators.

## Edge cases and invariants

Missing key, empty value, and consistency of errors across implementations. State assumptions explicitly.

## Anti-pattern: subtype breaks the base contract

Callers of `Bird` are promised that `fly()` works, but `Penguin` throws. The subtype therefore cannot safely replace the base type wherever that promise is relied upon.

```cpp
#include <stdexcept>

struct Bird {
    virtual ~Bird() = default;
    virtual void fly() = 0;
};

struct Penguin final : Bird {
    void fly() override { throw std::logic_error("cannot fly"); }
};
```

## Refactored C++17/20 example

The lookup contract in the existing excerpt gives every implementation the same operation and semantics. For behavior that not all birds support, split the capability into a separate role instead of making a subtype violate a broad base contract.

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
struct Lookup { virtual ~Lookup()=default; virtual bool contains(int) const=0; };
struct MemoryLookup final: Lookup { bool contains(int k) const override{return k==7;} };
```

## Tests to discuss

Run one contract suite against in-memory and persistent lookup implementations.

## Interview follow-ups

State the expected complexity and failure semantics precisely. Explain how the design changes when state becomes persistent, requests become concurrent, or a collaborator becomes remote. Avoid claiming guarantees the excerpt does not provide.
