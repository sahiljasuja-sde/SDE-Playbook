---
title: Abstract Factory
order: 3
subsection: Creational Design Patterns
difficulty: Medium
tags: [LLD, C++, design]
---

## Goals and constraints

Create compatible related products as a family. Use only when the products genuinely belong together; ordinary constructors are simpler otherwise.

## Object model

A client receives one `UiFactory` and creates related button/checkbox products from the same concrete family.

```mermaid
classDiagram
    class UiFactory {
        <<interface>>
        +button() unique_ptr~Button~
        +checkbox() unique_ptr~Checkbox~
    }
    class Button {
        <<interface>>
    }
    class Checkbox {
        <<interface>>
    }
    UiFactory ..> Button : creates
    UiFactory ..> Checkbox : creates
```

## Key decisions and tradeoffs

Define an invariant before mutation; validate inputs and make failure behavior explicit. Prefer standard-library value types and RAII ownership. Keep external effects behind a seam so tests can substitute deterministic collaborators.

## Edge cases and invariants

Accidentally mixing platform families and factory lifetime. State assumptions explicitly.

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
struct Button { virtual ~Button()=default; };
struct Checkbox { virtual ~Checkbox()=default; };
struct UiFactory { virtual ~UiFactory()=default; virtual std::unique_ptr<Button> button() const=0; virtual std::unique_ptr<Checkbox> checkbox() const=0; };
```

## Tests to discuss

Run the same client tests against each factory and verify products share expected family behavior.

## Interview follow-ups

State the expected complexity and failure semantics precisely. Explain how the design changes when state becomes persistent, requests become concurrent, or a collaborator becomes remote. Avoid claiming guarantees the excerpt does not provide.
