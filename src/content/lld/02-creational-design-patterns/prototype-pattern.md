---
title: Prototype Pattern
order: 5
subsection: Creational Design Patterns
difficulty: Medium
tags: [LLD, C++, design]
---

## Goals and constraints

Clone configured objects when construction is expensive or data-driven. Specify deep versus shallow copy and use virtual clone for polymorphic values.

## Object model

A polymorphic prototype exposes `clone`; each subtype returns a copy preserving dynamic type and ownership.

```mermaid
classDiagram
    class Shape {
        <<interface>>
        +clone() unique_ptr~Shape~
    }
    class Circle {
        +clone() unique_ptr~Shape~
    }
    Shape <|.. Circle
    Circle ..> Circle : copies itself
```

## Key decisions and tradeoffs

Define an invariant before mutation; validate inputs and make failure behavior explicit. Prefer standard-library value types and RAII ownership. Keep external effects behind a seam so tests can substitute deterministic collaborators.

## Edge cases and invariants

Shallow copies of mutable members, resource handles, and failed clone allocation. State assumptions explicitly.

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
struct Shape { virtual ~Shape()=default; virtual std::unique_ptr<Shape> clone() const=0; };
struct Circle final: Shape { double r=1; std::unique_ptr<Shape> clone() const override{return std::make_unique<Circle>(*this);} };
```

## Tests to discuss

Clone through base pointer, check dynamic type, then mutate clone and compare prototype state.

## Interview follow-ups

State the expected complexity and failure semantics precisely. Explain how the design changes when state becomes persistent, requests become concurrent, or a collaborator becomes remote. Avoid claiming guarantees the excerpt does not provide.
