---
title: Vtables and the C++ Object Model
order: 15
subsection: "C++ Language Internals / Object Model"
tags: [cs-core, cpp, object-model]
---

# Vtables and the C++ Object Model

The C++ standard specifies observable behavior, not a universal object layout. Most mainstream implementations use a vtable-like mechanism for dynamic dispatch: an object participating in virtual dispatch contains or can locate implementation-specific metadata, and a virtual call selects an override based on the object’s dynamic type.

```cpp
#include <iostream>

struct Shape {
    virtual ~Shape() = default;
    virtual double area() const = 0;
};

struct Square final : Shape {
    explicit Square(double side) : side(side) {}
    double area() const override { return side * side; }
    double side;
};

int main() {
    Square square(3.0);
    Shape const& shape = square;
    std::cout << shape.area() << '\n';
}
```

This C++17 example is a complete program. Calling `area()` through the base reference dispatches to `Square::area`. A virtual destructor matters when an object may be deleted through a base pointer; without it, that deletion is undefined behavior.

## Object model trade-offs

Virtual dispatch is valuable for substitutability and runtime polymorphism, but it can add indirection and inhibit some optimizations. The cost is workload-dependent and often smaller than the cost of poor data locality. A `final` class or method can make override constraints explicit and may help optimization, but it does not promise a particular layout.

Multiple and virtual inheritance complicate common ABI layouts: a base subobject may have a different address from the complete object, and implementations may use adjustment thunks or additional metadata. Do not serialize raw object bytes or rely on guessed vtable offsets. ABI details differ across compilers, build settings, and platforms.

## Failure modes and interview comparisons

Calling a pure virtual function improperly during construction or destruction is a design hazard: virtual dispatch does not behave as if the most-derived object were fully active during base construction. Avoid virtual calls from constructors/destructors when the derived behavior is required. Object slicing occurs when a derived object is copied into a base value, losing its derived portion; use references, pointers, or value-based alternatives such as `std::variant` where appropriate.

Compare virtual interfaces with templates: virtual dispatch supports runtime heterogeneity and separate compilation; templates enable static polymorphism and often inlining but can increase compile-time and code size. Explain the semantic requirement first; do not claim a standard-guaranteed vtable layout.

