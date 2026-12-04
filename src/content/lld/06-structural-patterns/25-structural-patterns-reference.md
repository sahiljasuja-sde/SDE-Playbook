---
title: "Structural Patterns Reference"
order: 1025
difficulty: Intermediate
tags: [lld, cpp, design-patterns, structural]
subsection: "LLD - Structural Design Patterns"
---

# Structural Patterns Reference

Structural patterns organize collaborations between objects. Choose the pattern that isolates the actual boundary or variation in the requirements.

| Pattern | Intent | Typical example |
| --- | --- | --- |
| [Adapter](21-adapter-pattern.md) | Translate an incompatible interface | Wrap a legacy payment SDK |
| Bridge | Let an abstraction and its implementation vary independently | Shapes using interchangeable renderers |
| [Composite](24-composite-proxy-bridge-flyweight.md) | Treat leaves and nested groups through one interface | Files and directories |
| [Decorator](22-decorator-pattern.md) | Add composable behavior around an object | Compression or logging wrappers |
| [Facade](23-facade-pattern.md) | Offer a simpler entry point to a subsystem | Checkout coordinating inventory and payment |
| Flyweight | Share immutable intrinsic state across many objects | Glyph styles or map tiles |
| [Proxy](24-composite-proxy-bridge-flyweight.md) | Mediate or defer access to a target | Lazy loading, access checks, remote calls |

## Distinguishing similar patterns

- **Adapter** changes the interface a client sees.
- **Decorator** keeps the same interface while adding behavior.
- **Proxy** keeps the same interface while controlling access or lifecycle.
- **Facade** presents a simpler subsystem-level API rather than wrapping one interchangeable object.
- **Bridge** separates two independently varying dimensions; it is not simply another name for an adapter.
- **Composite** is appropriate when clients should apply the same operation to a leaf and a tree of parts.

Patterns add indirection and should earn it by isolating meaningful variation, composition, or access control.

