---
title: Design BookMyShow
order: 4
subsection: Problems: Consumer and Fintech
difficulty: Medium
tags: [LLD, C++, design]
---

## Goals and constraints

Reserve seats with holds, payment and expiry. Seat inventory is the consistency boundary; payment callbacks must be idempotent.

## Object model

Show owns seat inventory; booking service manages hold/confirm/cancel; payment adapter reports idempotent outcomes.

## Key decisions and tradeoffs

Reservation uses an atomic Available→Held transition. A full design adds hold expiry, booking IDs and idempotent payment callbacks; failure after payment requires compensation.

## Edge cases and invariants

Last-seat race, hold expiry during payment, partial group booking and duplicate payment callback. State assumptions explicitly.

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
enum class SeatState{Available,Held,Booked};
struct Seat { std::mutex m; SeatState state=SeatState::Available; bool hold(){std::lock_guard<std::mutex> l(m);if(state!=SeatState::Available)return false;state=SeatState::Held;return true;} };
```

## Tests to discuss

Race two buyers for one seat; verify exactly one hold, expiry release, idempotent confirmation and all-or-nothing selection.

## Interview follow-ups

State the expected complexity and failure semantics precisely. Explain how the design changes when state becomes persistent, requests become concurrent, or a collaborator becomes remote. Avoid claiming guarantees the excerpt does not provide.
