---
title: Interface Segregation Principle
order: 5
subsection: OOP and SOLID Principles
difficulty: Medium
tags: [LLD, C++, design]
---

## Goals and constraints

Clients should depend only on capabilities they use. Split broad contracts into cohesive roles, but avoid fragmentation that makes clients assemble many interfaces.

## Object model

Clients depend on small roles such as `Printer` or `Scanner`; multifunction devices can implement both.

## Key decisions and tradeoffs

Define an invariant before mutation; validate inputs and make failure behavior explicit. Prefer standard-library value types and RAII ownership. Keep external effects behind a seam so tests can substitute deterministic collaborators.

## Edge cases and invariants

Unsupported capability should be absent from a type, not represented by a fake method. State assumptions explicitly.

## Anti-pattern: clients implement unused operations

A print-only device must provide scan and fax methods it cannot support. Throwing at runtime leaves clients with an interface that promises more than the implementation can do.

```cpp
#include <stdexcept>

struct Machine {
    virtual ~Machine() = default;
    virtual void print() = 0;
    virtual void scan() = 0;
    virtual void fax() = 0;
};

struct BasicPrinter final : Machine {
    void print() override {}
    void scan() override { throw std::logic_error("unsupported"); }
    void fax() override { throw std::logic_error("unsupported"); }
};
```

## Refactored C++17/20 example

The existing excerpt gives a print-only client a `Printer` capability without requiring scanner or fax behavior. A multifunction device may implement multiple small interfaces; callers depend only on the role they use.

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
struct Printer { virtual ~Printer()=default; virtual void print()=0; };
struct TextPrinter final: Printer { void print() override{} };
```

## Tests to discuss

Compile a print-only client against `Printer`; verify scanner implementation independently.

## Interview follow-ups

State the expected complexity and failure semantics precisely. Explain how the design changes when state becomes persistent, requests become concurrent, or a collaborator becomes remote. Avoid claiming guarantees the excerpt does not provide.
