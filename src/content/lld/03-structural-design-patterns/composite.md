---
title: Composite
order: 5
subsection: Structural Design Patterns
difficulty: Medium
tags: [LLD, C++, design]
---

## Goals and constraints

Represent part-whole trees uniformly. Use clear ownership and decide how to handle cycles, shared children and empty groups.

## Object model

`Node` exposes a uniform aggregate operation; leaves implement it directly and folders own child nodes through `unique_ptr`.

## Key decisions and tradeoffs

Define an invariant before mutation; validate inputs and make failure behavior explicit. Prefer standard-library value types and RAII ownership. Keep external effects behind a seam so tests can substitute deterministic collaborators.

## Edge cases and invariants

Empty folder, deep nesting, removal, and accidentally shared/cyclic nodes. State assumptions explicitly.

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
struct Node { virtual ~Node()=default; virtual int size() const=0; };
struct File final: Node { int size() const override{return 1;} };
struct Folder final: Node { std::vector<std::unique_ptr<Node>> c; int size() const override{int n=0;for(auto& x:c)n+=x->size();return n;} };
```

## Tests to discuss

Assert leaf and nested aggregate values, empty identity value, and correct ownership after removal.

## Interview follow-ups

State the expected complexity and failure semantics precisely. Explain how the design changes when state becomes persistent, requests become concurrent, or a collaborator becomes remote. Avoid claiming guarantees the excerpt does not provide.
