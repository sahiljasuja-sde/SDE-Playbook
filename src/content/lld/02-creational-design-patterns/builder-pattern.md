---
title: Builder Pattern
order: 4
subsection: Creational Design Patterns
difficulty: Medium
tags: [LLD, C++, design]
---

## Goals and constraints

Build objects with many optional settings readably, then validate once. Constructors are better for a small number of required fields.

## Object model

The builder holds intermediate options and validates required host/port at `build`; the returned server is a value object.

```mermaid
classDiagram
    class Builder {
        +on(host, port) Builder
        +build() Server
    }
    class Server {
        +host
        +port
    }
    Builder ..> Server : validates and builds
```

## Key decisions and tradeoffs

Define an invariant before mutation; validate inputs and make failure behavior explicit. Prefer standard-library value types and RAII ownership. Keep external effects behind a seam so tests can substitute deterministic collaborators.

## Edge cases and invariants

Missing host, invalid port, repeated setters, and conflicting options. State assumptions explicitly.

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
struct Server { std::string host; int port; };
struct Builder { std::string host; int port=0; Builder& on(std::string h,int p){host=std::move(h);port=p;return *this;} Server build() const {if(host.empty()||port<1||port>65535)throw std::invalid_argument("server");return {host,port};} };
```

## Tests to discuss

Build minimal and fully configured servers; assert invalid combinations fail at the build boundary.

## Interview follow-ups

State the expected complexity and failure semantics precisely. Explain how the design changes when state becomes persistent, requests become concurrent, or a collaborator becomes remote. Avoid claiming guarantees the excerpt does not provide.
