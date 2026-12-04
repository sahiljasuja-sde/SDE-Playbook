---
title: Adapter
order: 1
subsection: Structural Design Patterns
difficulty: Medium
tags: [LLD, C++, design]
---

## Goals and constraints

Translate a legacy/vendor interface into a domain contract at the boundary, including units, errors and ownership.

## Object model

A domain `Sensor` contract wraps a legacy Fahrenheit sensor and converts values at the boundary.

## Key decisions and tradeoffs

Define an invariant before mutation; validate inputs and make failure behavior explicit. Prefer standard-library value types and RAII ownership. Keep external effects behind a seam so tests can substitute deterministic collaborators.

## Edge cases and invariants

Conversion near freezing, rounding, legacy errors, and wrapped object lifetime. State assumptions explicitly.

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
struct Legacy { double fahrenheit() const{return 68;} };
struct Sensor { virtual ~Sensor()=default; virtual double celsius() const=0; };
struct Adapter final: Sensor { const Legacy& x; double celsius() const override{return (x.fahrenheit()-32)*5/9;} };
```

## Tests to discuss

Test known Fahrenheit/Celsius pairs and adapter mapping of legacy errors.

## Interview follow-ups

State the expected complexity and failure semantics precisely. Explain how the design changes when state becomes persistent, requests become concurrent, or a collaborator becomes remote. Avoid claiming guarantees the excerpt does not provide.
