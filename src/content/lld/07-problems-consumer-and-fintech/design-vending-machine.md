---
title: Design a Vending Machine
order: 5
subsection: Problems: Consumer and Fintech
difficulty: Medium
tags: [LLD, C++, design]
---

## Goals and constraints

Accept payment, vend, return change and handle stock/hardware failures. Model state transitions and compensation for failed dispense.

## Object model

Machine state machine coordinates selection, credit, inventory and dispenser; hardware/payment ports isolate external effects.

## Key decisions and tradeoffs

Define an invariant before mutation; validate inputs and make failure behavior explicit. Prefer standard-library value types and RAII ownership. Keep external effects behind a seam so tests can substitute deterministic collaborators.

## Edge cases and invariants

Underpayment, unavailable change, stock race, jam, cancel and duplicate input. State assumptions explicitly.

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
enum class MachineState{Idle,Selected,Paid};
struct Machine { MachineState state=MachineState::Idle; int credit=0; bool insert(int cents){if(state==MachineState::Paid||cents<=0)return false;credit+=cents;state=MachineState::Selected;return true;} bool enough(int price)const{return state==MachineState::Selected&&credit>=price;} };
```

## Tests to discuss

Test successful vend/change, cancel/refund, stock conflict and compensation after dispense failure.

## Interview follow-ups

State the expected complexity and failure semantics precisely. Explain how the design changes when state becomes persistent, requests become concurrent, or a collaborator becomes remote. Avoid claiming guarantees the excerpt does not provide.
