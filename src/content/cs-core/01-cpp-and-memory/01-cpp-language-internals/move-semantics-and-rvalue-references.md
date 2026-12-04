---
title: Move Semantics and Rvalue References
order: 14
subsection: "C++ Language Internals / Value Semantics"
tags: [cs-core, cpp, move-semantics]
---

# Move Semantics and Rvalue References

Move semantics let a type transfer resources rather than duplicate them. An rvalue reference (`T&&`) can bind to an expiring value, while `std::move` is a cast that enables overload resolution for moving; it does not itself move anything. The selected move operation defines what happens.

```cpp
#include <string>
#include <utility>

std::string make_message() {
    std::string message = "ready";
    return message;
}

int main() {
    std::string first = make_message();
    std::string second = std::move(first);
    // first remains valid but its value is unspecified.
}
```

This C++17 example is complete. A moved-from standard-library object remains valid for destruction and assignment, but code should not assume it retains its previous value.

## Value categories and rules

An lvalue identifies an object with a stable identity; a prvalue computes a value; an xvalue identifies an object whose resources may be reused. Named variables are lvalues even when their declared type is an rvalue reference. Thus a named `T&&` parameter must be forwarded or explicitly moved to preserve the intended category.

`std::forward<T>` conditionally preserves the caller’s value category in a forwarding reference. It is not interchangeable with `std::move`: forwarding is for generic pass-through, while move expresses a transfer decision. Return-by-value often benefits from copy elision; adding `std::move` to a local return can inhibit named return value optimization.

A user-declared destructor or copy operation can affect implicit move generation. Rule of Zero—using member types that already manage their resources—is safer than manually implementing copy, move, and destruction. If a custom move operation is needed, define the moved-from state and handle self-assignment appropriately.

## Failure modes and comparisons

Moving from an object too early can surprise later code. A move can be no faster than a copy for small or non-owning types. Container reallocation may move elements, so exception guarantees and `noexcept` move constructors can matter. Moving through a `const` object often selects a copy because a conventional move constructor needs a non-const rvalue reference.

In interviews, distinguish the reference type from the expression’s value category, explain that `std::move` is only a cast, and describe validity of moved-from objects. Prefer returning values naturally and profile before introducing manual move-heavy complexity.

