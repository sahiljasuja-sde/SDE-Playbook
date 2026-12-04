---
title: Design a Task Scheduler
order: 5
subsection: Problems: Core Infrastructure
difficulty: Medium
tags: [LLD, C++, design]
---

## Goals and constraints

Support delayed/recurring work, cancellation, bounded workers and explicit shutdown. Specify precision and missed-run policy.

## Object model

Scheduler owns due-time queue and cancellation state; workers execute dequeued tasks outside scheduler lock.

## Key decisions and tradeoffs

A condition variable should wake when a newly inserted task has an earlier deadline. Separate deadline management from execution so slow tasks do not block scheduling.

## Edge cases and invariants

Cancel after dequeue, deadline ties, recurring overlap, task exception and pending shutdown. State assumptions explicitly.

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
struct Task { std::chrono::steady_clock::time_point due; unsigned id; std::function<void()> run; };
struct Later { bool operator()(const Task& a,const Task& b) const{return a.due>b.due;} };
using Tasks=std::priority_queue<Task,std::vector<Task>,Later>;
```

## Tests to discuss

Use fake clock for ordering; test cancellation race, earliest-deadline wakeup, worker failure and shutdown policy.

## Interview follow-ups

State the expected complexity and failure semantics precisely. Explain how the design changes when state becomes persistent, requests become concurrent, or a collaborator becomes remote. Avoid claiming guarantees the excerpt does not provide.
