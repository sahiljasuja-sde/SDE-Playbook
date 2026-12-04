---
title: Design a Parking Lot
order: 1
subsection: Problems: Consumer and Fintech
difficulty: Medium
tags: [LLD, C++, design]
---

## Goals and constraints

Support vehicle categories, multiple floors, ticketing, assignment and pricing. Preserve existing concepts: strategy-based assignment/pricing and atomic spot claim before issuing a ticket.

## Object model

Lot coordinates floors; spot owns compatibility/occupancy; ticket identifies entry; strategies choose spots and calculate fees.

## Key decisions and tradeoffs

A spot claim is one atomic state transition: acquire the lock, verify compatibility and availability, mark occupied, then issue a ticket. For multiple spots/floors, keep selection and claim in one transaction.

## Edge cases and invariants

Two entries racing for one spot, vehicle/spot mismatch, duplicate exit, lost ticket and refund retry. State assumptions explicitly.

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
struct Lot { std::mutex m; bool occupied=false; bool park(){std::lock_guard<std::mutex> l(m);if(occupied)return false;occupied=true;return true;} bool leave(){std::lock_guard<std::mutex> l(m);if(!occupied)return false;occupied=false;return true;} };
```

## Tests to discuss

Test compatibility, nearest available spot, full lot, concurrent claim, repeated exit and fee boundaries.

## Interview follow-ups

State the expected complexity and failure semantics precisely. Explain how the design changes when state becomes persistent, requests become concurrent, or a collaborator becomes remote. Avoid claiming guarantees the excerpt does not provide.
