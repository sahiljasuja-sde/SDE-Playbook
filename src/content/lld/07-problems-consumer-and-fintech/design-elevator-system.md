---
title: Design an Elevator System
order: 3
subsection: Problems: Consumer and Fintech
difficulty: Medium
tags: [LLD, C++, design]
---

## Goals and constraints

Dispatch multiple cars across floors. Distinguish hall calls from destination requests and define emergency and capacity behavior.

## Object model

Elevator owns position/direction/load/door state; dispatcher assigns hall calls and cars process destinations.

## Key decisions and tradeoffs

Define an invariant before mutation; validate inputs and make failure behavior explicit. Prefer standard-library value types and RAII ownership. Keep external effects behind a seam so tests can substitute deterministic collaborators.

## Edge cases and invariants

Overload, door obstruction, emergency mode, duplicate calls and conflicting directions. State assumptions explicitly.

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
enum class Direction{Up,Down,Idle};
struct Elevator { int floor=0; Direction direction=Direction::Idle; bool doorsOpen=false; bool step(int target){if(doorsOpen||target==floor)return false;floor+=target>floor?1:-1;return true;} };
```

## Tests to discuss

Simulate request traces; assert no movement with doors open, capacity/floor safety, and service under stated assumptions.

## Interview follow-ups

State the expected complexity and failure semantics precisely. Explain how the design changes when state becomes persistent, requests become concurrent, or a collaborator becomes remote. Avoid claiming guarantees the excerpt does not provide.
