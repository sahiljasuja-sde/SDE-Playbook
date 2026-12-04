---
title: Creational Design Patterns
order: 2
---

# Creational Design Patterns

Creational patterns address how objects are selected, assembled, copied, and owned. In C++, that includes a practical question often missed in pattern sketches: who owns the result, and how is its lifetime expressed? Prefer constructors and value semantics when they make construction clear. Add a pattern when construction logic is variable, complicated, or needs a stable seam for testing.

## Concept map

- **One process-wide instance:** Singleton; initialization safety does not make later mutation thread-safe.
- **Select one product:** Factory Method; callers use a product contract while a creator chooses the implementation.
- **Create a compatible family:** Abstract Factory; related products come from the same variant.
- **Assemble many options:** Builder; collect settings, validate, then produce the final value.
- **Copy a configured object:** Prototype; a virtual `clone` can preserve dynamic type and make ownership explicit with `std::unique_ptr`.

## Choosing and trading off

Start with the least elaborate option that meets the requirements. A constructor is usually enough for a fixed type and a few required values. Use a factory when callers should not know concrete types; use an abstract factory only when products must remain compatible as a family. Builders improve readability for many optional settings, but validation should happen before a usable object escapes. Prototype helps when copying configuration is simpler than reconstructing it; decide whether nested state is deep-copied.

## Common pitfalls

Singletons hide dependencies and complicate tests. Factories can grow into large switches. Builders can permit contradictory states. Shallow prototype copies can share mutable resources unexpectedly. In every case, document ownership, failure behavior, and whether construction can throw.

## Interview approach

**Checklist:** clarify variability and lifetime; identify who selects or owns concrete objects; compare a plain constructor with the proposed pattern; state invalid-input and construction-failure behavior; explain how a fake or alternate implementation enters tests; and mention concurrency only where shared construction or mutable state requires it. Code samples are focused Modern C++17/20 excerpts, not complete applications.

## Topics

- [Thread-Safe Singleton](singleton-thread-safe.md)
- [Factory Method](factory-method.md)
- [Abstract Factory](abstract-factory.md)
- [Builder Pattern](builder-pattern.md)
- [Prototype Pattern](prototype-pattern.md)
