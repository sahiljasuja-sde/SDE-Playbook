---
title: Design Snake and Ladder
order: 2
subsection: Problems: Games
difficulty: Medium
tags: [LLD, C++, design]
---

## Goals and constraints

Model positions, dice, turns and jumps. Inject randomness for deterministic tests; specify chained jumps and exact-finish rules.

## Object model

Game owns player positions and turn; board maps transition squares; injected dice source makes rolls testable.

## Key decisions and tradeoffs

Define an invariant before mutation; validate inputs and make failure behavior explicit. Prefer standard-library value types and RAII ownership. Keep external effects behind a seam so tests can substitute deterministic collaborators.

## Edge cases and invariants

Jump cycle, invalid jump endpoint, chained transition and overshoot/final-square policy. State assumptions explicitly.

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
struct Board { std::unordered_map<int,int> jumps; int resolve(int n) const{auto i=jumps.find(n);return i==jumps.end()?n:i->second;} };
struct Player { int position=0; void move(int roll,const Board& b){position=b.resolve(position+roll);} };
```

## Tests to discuss

Use deterministic rolls to test transition, turn sequence, exact win rule and malformed board rejection.

## Interview follow-ups

State the expected complexity and failure semantics precisely. Explain how the design changes when state becomes persistent, requests become concurrent, or a collaborator becomes remote. Avoid claiming guarantees the excerpt does not provide.
