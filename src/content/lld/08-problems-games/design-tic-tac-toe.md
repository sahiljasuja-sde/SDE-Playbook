---
title: Design Tic-Tac-Toe
order: 1
subsection: Problems: Games
difficulty: Medium
tags: [LLD, C++, design]
---

## Goals and constraints

Support NxN/K-in-a-row, legal moves, turns, win/draw and terminal state. Validate before mutating; scan directions before optimizing counters.

## Object model

Game owns board, current player and terminal result; move validation precedes board mutation; win check follows a legal move.

## Key decisions and tradeoffs

Define an invariant before mutation; validate inputs and make failure behavior explicit. Prefer standard-library value types and RAII ownership. Keep external effects behind a seam so tests can substitute deterministic collaborators.

## Edge cases and invariants

Occupied/out-of-range move, post-win move, simultaneous winner and draw. State assumptions explicitly.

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
enum class Mark{Empty,X,O};
struct Board { std::array<Mark,9> cells{}; bool place(int i,Mark m){if(i<0||i>=9||cells[static_cast<std::size_t>(i)]!=Mark::Empty)return false;cells[static_cast<std::size_t>(i)]=m;return true;} };
```

## Tests to discuss

Test horizontal/vertical/diagonal wins, draw, turn alternation and unchanged state after illegal moves.

## Interview follow-ups

State the expected complexity and failure semantics precisely. Explain how the design changes when state becomes persistent, requests become concurrent, or a collaborator becomes remote. Avoid claiming guarantees the excerpt does not provide.

## Optional O(1) Win Detection

For a two-player N-by-N game, keep signed counts for each row, column, and diagonal. Add `+1` for one player's move and `-1` for the other's; a count reaching `N` or `-N` is a win. This changes win detection from scanning up to N cells after every move to constant work per move, at the cost of O(N) auxiliary counters.

Validate the player, game status, bounds, and empty cell before changing the board or counters. This signed-count shortcut assumes exactly two players and legal alternating turns; use a different strategy for arbitrary K-in-a-row rules or more than two participants.
