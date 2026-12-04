---
title: Proxy
order: 3
subsection: Structural Design Patterns
difficulty: Medium
tags: [LLD, C++, design]
---

## Goals and constraints

Stand in for an object to control access, lazy creation, caching or remote calls. A remote proxy still needs explicit latency and failure semantics.

## Object model

A proxy implements the subject interface, checks authorization, and forwards only permitted calls.

## Key decisions and tradeoffs

Define an invariant before mutation; validate inputs and make failure behavior explicit. Prefer standard-library value types and RAII ownership. Keep external effects behind a seam so tests can substitute deterministic collaborators.

## Edge cases and invariants

Denied access, revocation, remote timeout, and proxy/subject lifetime. State assumptions explicitly.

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
struct Image { virtual ~Image()=default; virtual void draw()=0; };
struct Guarded final: Image { Image& inner; bool allowed=false; void draw() override{if(allowed)inner.draw();} };
```

## Tests to discuss

Verify denied calls do not reach the subject; permitted calls forward once and preserve errors.

## Interview follow-ups

State the expected complexity and failure semantics precisely. Explain how the design changes when state becomes persistent, requests become concurrent, or a collaborator becomes remote. Avoid claiming guarantees the excerpt does not provide.
