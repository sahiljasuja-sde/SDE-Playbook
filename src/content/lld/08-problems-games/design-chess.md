---
title: Design Chess
order: 3
subsection: Problems: Games
difficulty: Medium
tags: [LLD, C++, design]
---

## Goals and constraints

Separate pseudo-legal move generation from king-safety filtering. A full engine includes castling, en passant, promotion, repetition and stalemate.

## Object model

Board stores piece/color by square; piece rules generate candidate moves; game filters moves that expose own king and tracks rights/history.

## Key decisions and tradeoffs

Define an invariant before mutation; validate inputs and make failure behavior explicit. Prefer standard-library value types and RAII ownership. Keep external effects behind a seam so tests can substitute deterministic collaborators.

## Edge cases and invariants

Pinned piece, castling through check, en-passant expiry, promotion, repetition and stalemate. State assumptions explicitly.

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
enum class Color{White,Black};
struct Square{int file,rank;};
struct Move{Square from,to;std::optional<char> promotion;};
struct Piece{Color color;char kind;};
```

## Tests to discuss

Test each piece movement plus special positions; verify illegal king exposure and state rollback after rejected moves.

## Interview follow-ups

State the expected complexity and failure semantics precisely. Explain how the design changes when state becomes persistent, requests become concurrent, or a collaborator becomes remote. Avoid claiming guarantees the excerpt does not provide.
