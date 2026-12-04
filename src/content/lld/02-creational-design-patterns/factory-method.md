---
title: Factory Method
order: 2
subsection: Creational Design Patterns
difficulty: Medium
tags: [LLD, C++, design]
---

## Goals and constraints

Defer concrete product selection behind a stable product contract. Return unique_ptr for exclusive ownership and define unsupported configuration behavior.

## Object model

A factory selects a concrete `Product`; callers retain only the product contract and exclusive `unique_ptr` ownership.

```mermaid
sequenceDiagram
    actor Client
    participant make_product
    participant Pdf
    Client->>make_product: call
    make_product->>Pdf: construct
    make_product-->>Client: unique_ptr<Product>
```

## Key decisions and tradeoffs

Define an invariant before mutation; validate inputs and make failure behavior explicit. Prefer standard-library value types and RAII ownership. Keep external effects behind a seam so tests can substitute deterministic collaborators.

## Edge cases and invariants

Unsupported format, allocation/construction failure, and ownership cleanup. State assumptions explicitly.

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
struct Product { virtual ~Product()=default; virtual int value() const=0; };
struct Pdf final: Product { int value() const override{return 1;} };
inline std::unique_ptr<Product> make_product(){return std::make_unique<Pdf>();}
```

## Tests to discuss

Test each registered format, invalid configuration, and product use through the abstract interface.

## Interview follow-ups

State the expected complexity and failure semantics precisely. Explain how the design changes when state becomes persistent, requests become concurrent, or a collaborator becomes remote. Avoid claiming guarantees the excerpt does not provide.
