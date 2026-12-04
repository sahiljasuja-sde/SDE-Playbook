---
title: RAII and Smart Pointers
order: 13
subsection: "C++ Language Internals / Lifetime and Ownership"
tags: [cs-core, cpp, raii, smart-pointers]
---

# RAII and Smart Pointers

Resource Acquisition Is Initialization (RAII) binds a resource’s lifetime to an object’s lifetime. The constructor acquires or adopts the resource; the destructor releases it. Scope exit runs destructors during normal returns and stack unwinding, making RAII a foundation for exception-safe C++.

Resources include memory, file handles, locks, sockets, and transactions. A destructor should release the owned resource and should not throw. RAII does not mean every object should allocate: it means ownership is explicit and cleanup is automatic.

## Smart pointer ownership

- `std::unique_ptr<T>` expresses exclusive ownership and is movable but not copyable.
- `std::shared_ptr<T>` shares ownership through a control block and destroys the object after the last owner releases it.
- `std::weak_ptr<T>` observes a shared object without extending its lifetime; it can break ownership cycles.
- A raw pointer or reference is generally a non-owning view unless an API explicitly says otherwise.

Prefer `std::make_unique` and `std::make_shared` for creating managed objects. `shared_ptr` adds reference-counting cost and can obscure ownership; use it when shared lifetime is genuinely required, not as a universal default. Cycles of shared pointers leak because each object keeps the other alive.

```cpp
#include <memory>
#include <string>
#include <utility>

struct Document {
    explicit Document(std::string text) : contents(std::move(text)) {}
    std::string contents;
};

int main() {
    auto document = std::make_unique<Document>("notes");
    // The Document is destroyed automatically when document leaves scope.
}
```

This C++17 example is complete as a small program. The constructor’s parameter is moved into the member, and the unique pointer owns the object exclusively.

## Failure modes and interview comparisons

Manual `new`/`delete` invites leaks, double deletion, and exception-path bugs. A dangling reference can still arise if a non-owning view outlives its object; smart pointers do not make all references safe. `shared_ptr` cycles need a deliberate weak edge. Custom deleters are useful for non-memory resources, but the deleter must match the acquisition API.

For locks, `std::lock_guard` and `std::unique_lock` apply the same scope-bound principle. In interviews, explain who owns the resource, when ownership transfers, and how cleanup works when construction or a later operation fails. “Uses smart pointers” is not a substitute for a clear ownership graph.

