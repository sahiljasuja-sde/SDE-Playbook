---
title: "SOLID Principles"
order: 1009
subsection: "LLD - SOLID Principles"
---

# SOLID Principles

SOLID is a set of design heuristics for controlling the cost of change. Apply each principle to a concrete axis of change and an observable client contract rather than mechanically creating more interfaces.

## How to apply these ideas

Look for modules with multiple independent reasons to change, repeated edits when adding variants, clients that rely on unsupported behavior, oversized interfaces, or high-level policies coupled to concrete details.

## Topics

- [Single Responsibility Principle](09-single-responsibility-principle.md)
- [Open/Closed Principle](10-open-closed-principle.md)
- [Liskov Substitution Principle](11-liskov-substitution-principle.md)
- [Interface Segregation Principle](12-interface-segregation-principle.md)
- [Dependency Inversion Principle](13-dependency-inversion-principle.md)

For each design, state the requirement and invariant first, explain the trade-off, and keep ownership and failure behavior explicit.
