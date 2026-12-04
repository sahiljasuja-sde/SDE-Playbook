---
title: "Creational Design Patterns"
order: 1016
subsection: "LLD - Creational Design Patterns"
---

# Creational Design Patterns

Creational patterns clarify who chooses a concrete type, how related objects stay compatible, and who owns the resulting object. Prefer simple constructors until construction variability or complexity justifies an additional seam.

## How to apply these ideas

Choose Factory Method for one variable product, Abstract Factory for a compatible family, Builder for many validated options, Prototype for configured copying, and Singleton only when process-wide uniqueness is an actual requirement.

## Topics

- [Singleton Pattern](16-singleton-pattern.md)
- [Factory Method Pattern](17-factory-method-pattern.md)
- [Abstract Factory Pattern](18-abstract-factory-pattern.md)
- [Builder Pattern](19-builder-pattern.md)
- [Prototype Pattern](20-prototype-pattern.md)
- [Creational Patterns Reference](21-creational-patterns-reference.md)

For each design, state the requirement and invariant first, explain the trade-off, and keep ownership and failure behavior explicit.
