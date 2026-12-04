---
title: Design In-Memory Pub/Sub
order: 4
subsection: Problems: Core Infrastructure
difficulty: Medium
tags: [LLD, C++, design]
---

## Goals and constraints

Define topic, ordering, delivery guarantee, subscription lifetime and sync/async behavior. Invoke callbacks outside internal locks.

## Object model

Bus indexes subscriptions by topic; subscription handle controls lifetime; publisher sends immutable messages to selected callbacks.

## Key decisions and tradeoffs

Copy subscriptions while protected, then invoke callbacks outside the lock. Specify whether an unsubscribe waits for callbacks already in flight.

## Edge cases and invariants

In-flight unsubscribe, callback reentrancy/throw, topic with no listeners, shutdown and ordering. State assumptions explicitly.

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
struct Bus { using Callback=std::function<void(const std::string&)>; std::unordered_map<std::string,std::vector<Callback>> topics; void publish(const std::string& t,const std::string& m) const{auto i=topics.find(t);if(i!=topics.end())for(auto& f:i->second)f(m);} };
```

## Tests to discuss

Test topic isolation, delivery order, removal, callback failure policy and concurrent publish/subscribe.

## Interview follow-ups

State the expected complexity and failure semantics precisely. Explain how the design changes when state becomes persistent, requests become concurrent, or a collaborator becomes remote. Avoid claiming guarantees the excerpt does not provide.
