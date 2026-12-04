---
title: Decorator
order: 2
subsection: Structural Design Patterns
difficulty: Medium
tags: [LLD, C++, design]
---

## Goals and constraints

Add behavior while preserving an interface; compose metrics, caching, compression or authorization. Wrapper order and side effects must be explicit.

## Object model

A decorator implements `Reader`, owns a wrapped reader, delegates each operation, and records the added concern.

## Key decisions and tradeoffs

Define an invariant before mutation; validate inputs and make failure behavior explicit. Prefer standard-library value types and RAII ownership. Keep external effects behind a seam so tests can substitute deterministic collaborators.

## Edge cases and invariants

Decorator order, wrapped operation throwing, and ownership of the inner reader. State assumptions explicitly.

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
struct Reader { virtual ~Reader()=default; virtual int read()=0; };
struct Counting final: Reader { std::unique_ptr<Reader> inner; unsigned calls=0; int read() override{++calls;return inner->read();} };
```

## Tests to discuss

Use a fake reader to assert exactly one delegation; test counter/cache behavior and composed order.

## Interview follow-ups

State the expected complexity and failure semantics precisely. Explain how the design changes when state becomes persistent, requests become concurrent, or a collaborator becomes remote. Avoid claiming guarantees the excerpt does not provide.
