---
title: Thread-Safe Singleton
order: 1
subsection: Creational Design Patterns
difficulty: Medium
tags: [LLD, C++, design]
---

## Goals and constraints

Use one process-wide instance only for a genuine global resource; first consider explicit ownership and injection. Function-local static initialization is thread-safe since C++11; later mutation needs synchronization.

## Object model

A private constructor and function-local static expose one instance; callers should not own or delete it.

```mermaid
classDiagram
    class Config {
        -Config()
        +instance() Config
    }
    class Client
    Client --> Config : obtains shared instance
```

## Key decisions and tradeoffs

Define an invariant before mutation; validate inputs and make failure behavior explicit. Prefer standard-library value types and RAII ownership. Keep external effects behind a seam so tests can substitute deterministic collaborators.

## Edge cases and invariants

Concurrent first access, mutable state, and static destruction ordering. State assumptions explicitly.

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
class Config { public: static Config& instance(){static Config c;return c;} Config(const Config&)=delete; private: Config()=default; };
```

## Tests to discuss

Start concurrent first accesses and compare addresses; separately test synchronization of any mutable member.

## Interview follow-ups

State the expected complexity and failure semantics precisely. Explain how the design changes when state becomes persistent, requests become concurrent, or a collaborator becomes remote. Avoid claiming guarantees the excerpt does not provide.
