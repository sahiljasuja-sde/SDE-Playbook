---
title: Command
order: 3
subsection: Behavioral Design Patterns
difficulty: Medium
tags: [LLD, C++, design]
---

## Goals and constraints

Represent requests as objects to queue, log, retry, schedule or undo. Retries require idempotency; undo requires a reliable inverse.

## Object model

Invoker schedules a `Command`; concrete command owns request data and references or owns the receiver it changes.

## Key decisions and tradeoffs

Define an invariant before mutation; validate inputs and make failure behavior explicit. Prefer standard-library value types and RAII ownership. Keep external effects behind a seam so tests can substitute deterministic collaborators.

## Edge cases and invariants

Duplicate execution, stale receiver, and partial failure during an irreversible action. State assumptions explicitly.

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
struct Command { virtual ~Command()=default; virtual void execute()=0; };
struct SetValue final: Command { int& target; int value; void execute() override{target=value;} };
```

## Tests to discuss

Test ordering and repeated execution; test undo only for commands with a defined inverse.

## Interview follow-ups

State the expected complexity and failure semantics precisely. Explain how the design changes when state becomes persistent, requests become concurrent, or a collaborator becomes remote. Avoid claiming guarantees the excerpt does not provide.
