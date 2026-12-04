---
title: OOP Pillars in C++
order: 1
subsection: OOP and SOLID Principles
difficulty: Medium
tags: [LLD, C++, design]
---

## Goals and constraints

Encapsulation protects invariants; abstraction names contracts; inheritance enables substitutability; polymorphism dispatches behavior. Prefer composition, value semantics and RAII where possible.

## Object model

`Shape` defines an abstract behavior; concrete shapes own dimensions and preserve valid geometry. Callers use `Shape&` without taking ownership.

## Key decisions and tradeoffs

Define an invariant before mutation; validate inputs and make failure behavior explicit. Prefer standard-library value types and RAII ownership. Keep external effects behind a seam so tests can substitute deterministic collaborators.

## Edge cases and invariants

Zero/negative dimensions, base slicing, and deleting a derived object through a base pointer. State assumptions explicitly.

## Anti-pattern: public data and type-specific assumptions

This representation exposes mutable state and silently treats every shape as a rectangle. Callers cannot rely on a shape contract or dispatch behavior by actual type.

```cpp
struct Shape {
    double width = 0;
    double height = 0;
};

inline double area(const Shape& shape) {
    return shape.width * shape.height;
}
```

## Refactored C++17/20 example

Encapsulate shape-specific representation behind an abstract behavior. The virtual destructor makes deletion through an owning base pointer safe, while `override` makes runtime dispatch explicit.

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
struct Shape { virtual ~Shape()=default; virtual double area() const=0; };
struct Rectangle final: Shape { double w,h; double area() const override{return w*h;} };
```

## Tests to discuss

Check area invariants, call through a base reference, and verify polymorphic destruction with an owning base pointer.

## Interview follow-ups

State the expected complexity and failure semantics precisely. Explain how the design changes when state becomes persistent, requests become concurrent, or a collaborator becomes remote. Avoid claiming guarantees the excerpt does not provide.
