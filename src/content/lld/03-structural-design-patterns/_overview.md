---
title: Structural Design Patterns
order: 3
---

# Structural Design Patterns

Structural patterns describe how objects are connected and how their contracts are presented to clients. In C++, their design is inseparable from ownership: a wrapper may own its inner object with `std::unique_ptr`, borrow it by reference, or share it deliberately. Make that choice explicit and keep wrappers focused on one structural responsibility.

## Concept map

- **Translate a contract:** Adapter maps an external or legacy API to a domain interface.
- **Add a layered responsibility:** Decorator wraps the same interface and delegates while adding behavior.
- **Control access:** Proxy stands in for a subject to enforce access, lazy creation, caching, or remote communication.
- **Simplify collaboration:** Facade offers a use-case-oriented entry point to a subsystem.
- **Model a tree:** Composite lets clients treat leaves and groups uniformly for shared operations.

## Choosing and trading off

Choose Adapter when the caller and existing component disagree about an interface; choose Decorator when the interface already fits and behavior should compose. Proxy is appropriate when access policy or lifecycle belongs at the boundary, but a remote proxy must make latency and failure visible. Facade is useful for a stable common workflow, not as a home for every subsystem rule. Composite suits recursive part-whole structures; do not force operations onto leaves that cannot support them.

## Common pitfalls

Wrappers can obscure call order, duplicate side effects, or create deep stacks that are difficult to debug. Returning references to owned inner objects can create dangling lifetimes. Composite trees need clear policies for removal, empty groups, and cycles; shared ownership can make cycles especially hazardous.

## Interview approach

**Checklist:** identify the contract mismatch or composition goal; draw ownership and delegation; describe behavior on errors and exceptions; check wrapper ordering and resource lifetime; test both forwarding and added behavior; and state whether remote calls, recursion, or concurrency change the guarantees. Code samples are focused Modern C++17/20 excerpts, not complete applications.

## Topics

- [Adapter](adapter.md)
- [Decorator](decorator.md)
- [Proxy](proxy.md)
- [Facade](facade.md)
- [Composite](composite.md)
