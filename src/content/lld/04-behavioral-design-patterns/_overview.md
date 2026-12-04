---
title: Behavioral Design Patterns
order: 4
---

# Behavioral Design Patterns

Behavioral patterns make policies, transitions, and communication visible. They are useful when a growing conditional hides independent behavior, when requests need a lifecycle of their own, or when several components need to react to events. Avoid choosing a pattern by name before explaining the behavior that changes and the contract that remains stable.

## Concept map

- **Vary an algorithm:** Strategy delegates a policy such as pricing or routing.
- **Notify interested parties:** Observer distributes events to subscribers.
- **Represent a request:** Command packages work for execution, queuing, logging, or possible undo.
- **Represent state-dependent behavior:** State centralizes legal transitions and their effects.
- **Pass work through handlers:** Chain of Responsibility makes ordered filtering or escalation explicit.
- **Fix a workflow with extension hooks:** Template Method keeps step order stable while subclasses fill selected steps.

## Choosing and trading off

Strategy is often simpler than a conditional when policies vary independently; for a small closed set, an enum and switch may be clearer. Observer decouples producer and consumer, but synchronous callbacks couple latency and exceptions. Command enables queuing and auditing, but does not make irreversible work safely undoable. State is helpful when transitions are numerous and rules differ by state; a small state machine may not need polymorphic state classes. Prefer composition over Template Method when behavior must vary at runtime. Use a chain only when ordering and short-circuiting are part of the design.

## Common pitfalls

Hidden callback order, dangling observers, re-entrant calls, duplicate command execution, and invalid state transitions make behavior difficult to trust. Define callback lifetime and exception policy, command idempotency, terminal states, and chain fall-through explicitly.

## Interview approach

**Checklist:** identify the behavior that varies; name the stable caller contract; trace one success and one rejected/failing flow; define ownership and lifecycle; state ordering, retry, or transition guarantees; and describe tests for every policy or state boundary. Code samples are focused Modern C++17/20 excerpts, not complete applications.

## Topics

- [Strategy](strategy.md)
- [Observer](observer.md)
- [Command](command.md)
- [State](state.md)
- [Chain of Responsibility](chain-of-responsibility.md)
- [Template Method](template-method.md)
