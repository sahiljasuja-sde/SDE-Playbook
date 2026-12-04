---
title: "Behavioral Design Patterns"
order: 1025
subsection: "LLD - Behavioral Design Patterns"
---

# Behavioral Design Patterns

Behavioral patterns make algorithms, event propagation, state transitions, and request handling explicit. They are most useful when behavior varies independently or a long conditional is obscuring ownership and change boundaries.

## How to apply these ideas

Use Strategy for interchangeable algorithms, Observer for subscriptions, State for state-dependent behavior, Command for a first-class request, Chain for ordered handlers, and Template Method for a stable algorithm skeleton with variable steps.

## Topics

- [Strategy Pattern](25-strategy-pattern.md)
- [Observer Pattern](26-observer-pattern.md)
- [State Pattern](27-state-pattern.md)
- [Command Pattern](28-command-pattern.md)
- [Chain of Responsibility Pattern](29-chain-of-responsibility-pattern.md)
- [Template Method, Iterator, Mediator, Memento, and Visitor](30-template-iterator-mediator-memento-visitor.md)

For each design, state the requirement and invariant first, explain the trade-off, and keep ownership and failure behavior explicit.
