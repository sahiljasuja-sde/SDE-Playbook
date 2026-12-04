---
title: "OOP Fundamentals"
order: 1001
subsection: "LLD - OOP Fundamentals"
---

# OOP Fundamentals

Object-oriented design groups state and behavior behind explicit contracts. These guides cover the core mechanisms in C++ and the trade-offs involved in choosing inheritance, composition, and runtime polymorphism.

## How to apply these ideas

Start from domain invariants: decide which object owns each piece of state, which operations may change it, and which behaviors must remain substitutable. Prefer value types and composition when they express the model more directly than a hierarchy.

## Topics

- [Classes and Objects](01-classes-and-objects.md)
- [Encapsulation](02-encapsulation.md)
- [Abstraction](03-abstraction.md)
- [Inheritance](04-inheritance.md)
- [Polymorphism](05-polymorphism.md)
- [OOP Concepts Reference](06-oop-concepts-reference.md)

For each design, state the requirement and invariant first, explain the trade-off, and keep ownership and failure behavior explicit.
