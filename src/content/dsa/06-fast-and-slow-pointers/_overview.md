---
title: Fast and Slow Pointers
order: 6
subsection: DSA
---

# Fast and Slow Pointers

Cycle detection and linked-list middle use pointer speed differences; some array problems model the value as the next index.

## When to use this pattern

Use it when the input or state satisfies the named invariant: not as a catch-all, but when a pass, pointer pair, stack, search, heap, graph traversal, recurrence, or greedy choice reduces the remaining decision. For implementation, start with the smallest correct state and prove why a local choice is safe.

## Folder map

- [Linked List Cycle II](linked-list-cycle-ii)
- [Find the Duplicate Number](find-the-duplicate-number)
- [Middle of the Linked List](middle-of-the-linked-list)

## Key checklist

- State assumptions and bounds before optimizing.
- Identify invariant, not just loop syntax.
- Include empty, duplicate, boundary, and overflow cases.
- Record time and auxiliary space separately from output storage.
