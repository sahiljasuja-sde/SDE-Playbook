---
title: Single Responsibility Principle
order: 2
subsection: OOP and SOLID Principles
difficulty: Medium
tags: [LLD, C++, design]
---

## Goals and constraints

Give each class one cohesive reason to change. Separate business policy from persistence, presentation and I/O when their change cycles differ.

## Object model

`Invoice` holds business data, `TaxPolicy` calculates tax, and an application service coordinates calculation; repository and formatter are separate collaborators.

## Key decisions and tradeoffs

Define an invariant before mutation; validate inputs and make failure behavior explicit. Prefer standard-library value types and RAII ownership. Keep external effects behind a seam so tests can substitute deterministic collaborators.

## Edge cases and invariants

Tax rules changing independently from storage, invalid invoice values, and persistence failure after calculation. State assumptions explicitly.

## Anti-pattern: one class owns every concern

This invoice type combines tax policy, report formatting, and persistence. A tax-rule change, a presentation change, or a storage change all force edits to the same class.

```cpp
#include <string>

struct Invoice {
    double subtotal;

    double total_with_tax() const { return subtotal * 1.1; }
    std::string report() const { return "Total: " + std::to_string(total_with_tax()); }
    void save() const {}
};
```

## Refactored C++17/20 example

Keep invoice data and total calculation separate from tax policy. Formatting and persistence can be separate collaborators too, so each concern can evolve and be tested without coupling the others.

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
struct Invoice { double subtotal; };
struct TaxPolicy { virtual ~TaxPolicy()=default; virtual double tax(double) const=0; };
inline double total(const Invoice& i,const TaxPolicy& p){return i.subtotal+p.tax(i.subtotal);}
```

## Tests to discuss

Use a fake tax policy to test totals; test repository failure separately without changing calculation tests.

## Interview follow-ups

State the expected complexity and failure semantics precisely. Explain how the design changes when state becomes persistent, requests become concurrent, or a collaborator becomes remote. Avoid claiming guarantees the excerpt does not provide.
