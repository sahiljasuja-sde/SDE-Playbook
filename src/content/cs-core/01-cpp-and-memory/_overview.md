---
title: C++ and Memory
order: 10
subsection: CS Core
tags: [cs-core, cpp, memory]
---

# C++ and Memory

This area connects C++ object lifetime and ownership to low-level memory behavior in C. Prefer the Rule of Zero and standard RAII types; use pointer arithmetic and manual allocation only when the representation and lifetime rules are explicit.

## Guides and subtopics

- [C++ Core and Systems Mechanics](./cpp-core-systems) — RAII, smart pointers, move semantics, Rule of 0/3/5, virtual dispatch, and compile-time evaluation.
- [C++ Language Internals](./01-cpp-language-internals/_overview) — focused guides on lifetime, value semantics, and the object model.
- [C Memory and Pointers](./02-c-memory-and-pointers/_overview) — pointer categories, array decay, arithmetic, dynamic 2D layouts, and common traps.

## Self-check

- What does `std::move` do, and what determines whether an object actually moves?
- Why should owning resources be tied to object lifetime?
- Why is `&array + 1` different from `array + 1`?
