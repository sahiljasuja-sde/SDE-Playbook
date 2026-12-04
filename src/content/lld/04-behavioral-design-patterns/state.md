---
title: State
order: 4
subsection: Behavioral Design Patterns
difficulty: Medium
tags: [LLD, C++, design]
---

## Goals and constraints

Model state-dependent behavior without scattering checks. Use state objects for complex variants or an enum transition table for a small fixed machine.

## Object model

Door owns its current state and routes operations through a transition boundary; only declared transitions mutate it.

## Key decisions and tradeoffs

Define an invariant before mutation; validate inputs and make failure behavior explicit. Prefer standard-library value types and RAII ownership. Keep external effects behind a seam so tests can substitute deterministic collaborators.

## Edge cases and invariants

Opening twice, closing while closed, terminal state and concurrent transition. State assumptions explicitly.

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
enum class DoorState{Closed,Open};
struct Door { DoorState state=DoorState::Closed; bool open(){if(state!=DoorState::Closed)return false;state=DoorState::Open;return true;} };
```

## Tests to discuss

Exercise every valid transition and assert rejected operations leave state unchanged.

## Interview follow-ups

State the expected complexity and failure semantics precisely. Explain how the design changes when state becomes persistent, requests become concurrent, or a collaborator becomes remote. Avoid claiming guarantees the excerpt does not provide.
