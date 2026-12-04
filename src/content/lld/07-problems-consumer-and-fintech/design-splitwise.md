---
title: Design Splitwise
order: 2
subsection: Problems: Consumer and Fintech
difficulty: Medium
tags: [LLD, C++, design]
---

## Goals and constraints

Track groups and expenses with equal/exact/percentage splits. Use integer minor currency units; retain ledger facts separately from simplified net debts.

## Object model

Expense is immutable ledger input; split policies allocate minor units; balance projection derives net obligations by member.

## Key decisions and tradeoffs

Define an invariant before mutation; validate inputs and make failure behavior explicit. Prefer standard-library value types and RAII ownership. Keep external effects behind a seam so tests can substitute deterministic collaborators.

## Edge cases and invariants

Remainder cents, percentage rounding, duplicate participant, payer share and expense edit/audit. State assumptions explicitly.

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
inline std::vector<int> split_equal(int cents,std::size_t n){if(!n)throw std::invalid_argument("participants");std::vector<int> r(n,cents/static_cast<int>(n));for(int i=0;i<cents%static_cast<int>(n);++i)++r[static_cast<std::size_t>(i)];return r;}
```

## Tests to discuss

Test equal/exact/percentage conservation, invalid split, and that simplifying debts does not mutate ledger history.

## Interview follow-ups

State the expected complexity and failure semantics precisely. Explain how the design changes when state becomes persistent, requests become concurrent, or a collaborator becomes remote. Avoid claiming guarantees the excerpt does not provide.
