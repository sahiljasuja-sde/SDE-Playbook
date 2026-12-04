---
title: "Creational Patterns Reference"
order: 1021
difficulty: Intermediate
tags: [lld, cpp, design-patterns, creational]
subsection: "LLD - Creational Design Patterns"
---

# Creational Patterns Reference

Creational patterns separate object construction from use when construction varies, has meaningful validation, or coordinates related products. Prefer ordinary constructors when they already express the requirement clearly.

| Pattern | Use it when | Watch for |
| --- | --- | --- |
| [Singleton](16-singleton-pattern.md) | One process-wide instance is an explicit domain constraint | Hidden global state, difficult tests, destruction-order issues |
| [Factory Method](17-factory-method-pattern.md) | A creator's subtype decides which product to construct | Subclass overhead for a trivial set of products |
| [Abstract Factory](18-abstract-factory-pattern.md) | Several related products must come from a compatible family | Adding a product can require updating every factory |
| [Builder](19-builder-pattern.md) | Many optional values or validation steps make construction hard to read | Boilerplate for objects with only a few required fields |
| [Prototype](20-prototype-pattern.md) | A configured object is expensive to recreate or its runtime type is selected dynamically | Shallow copies that accidentally share mutable state |

## Choosing a pattern

1. Start with a constructor and explicit invariants.
2. Introduce a factory when callers should not select concrete product types.
3. Use an abstract factory when compatibility across multiple products matters.
4. Use a builder when construction has several named options or staged validation.
5. Use prototype cloning only when copying a configured instance is simpler than reconstructing it.
6. Choose Singleton only when uniqueness is required by the domain, not merely to make access convenient.

## Interview trade-off

Explain which construction decision is varying and who owns the created object. Return ownership explicitly, usually with a value or `std::unique_ptr`; avoid factories that obscure lifetime or add indirection without a requirement.

