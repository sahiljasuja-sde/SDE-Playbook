---
title: Design a Logging Framework
order: 3
subsection: Problems: Core Infrastructure
difficulty: Medium
tags: [LLD, C++, design]
---

## Goals and constraints

Separate event creation, formatting and sinks. Async mode requires bounded queues and explicit ordering, overflow and shutdown behavior.

## Object model

Logger filters and constructs events; formatter serializes them; sink owns destination I/O. Async worker owns queue lifecycle.

## Key decisions and tradeoffs

Define an invariant before mutation; validate inputs and make failure behavior explicit. Prefer standard-library value types and RAII ownership. Keep external effects behind a seam so tests can substitute deterministic collaborators.

## Edge cases and invariants

Sink failure, queue overflow, rotation, concurrent write interleaving and sensitive field redaction. State assumptions explicitly.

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
enum class Level{Debug,Info,Error};
struct Sink { virtual ~Sink()=default; virtual void write(Level,const std::string&)=0; };
struct Logger { Sink& sink; Level minimum=Level::Info; void log(Level l,const std::string& s){if(l>=minimum)sink.write(l,s);} };
```

## Tests to discuss

Test level filtering, structured escaping, sink error behavior, queue saturation and flush before shutdown.

## Interview follow-ups

State the expected complexity and failure semantics precisely. Explain how the design changes when state becomes persistent, requests become concurrent, or a collaborator becomes remote. Avoid claiming guarantees the excerpt does not provide.
