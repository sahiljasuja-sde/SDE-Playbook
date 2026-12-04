---
title: Facade
order: 4
subsection: Structural Design Patterns
difficulty: Medium
tags: [LLD, C++, design]
---

## Goals and constraints

Expose a use-case-oriented API over a complicated subsystem. Coordinate services without absorbing their business rules into a god object.

## Object model

Checkout facade coordinates inventory reservation and payment; inventory and payment services retain their own domain responsibilities.

## Key decisions and tradeoffs

Define an invariant before mutation; validate inputs and make failure behavior explicit. Prefer standard-library value types and RAII ownership. Keep external effects behind a seam so tests can substitute deterministic collaborators.

## Edge cases and invariants

Payment failure after inventory reservation and repeated checkout requests. State assumptions explicitly.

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
struct Stock { bool reserve(){return true;} };
struct Payment { bool charge(){return true;} };
struct Checkout { Stock& s; Payment& p; bool place(){return s.reserve()&&p.charge();} };
```

## Tests to discuss

Inject failures at each collaborator and assert compensation/idempotency policy.

## Interview follow-ups

State the expected complexity and failure semantics precisely. Explain how the design changes when state becomes persistent, requests become concurrent, or a collaborator becomes remote. Avoid claiming guarantees the excerpt does not provide.
