---
title: Stack and Monotonic Stack
order: 4
subsection: DSA
---

# Stack and Monotonic Stack

A stack resolves nested or deferred decisions. A monotonic stack exposes the next smaller or larger element efficiently.

## When to use this pattern

Use it when the input or state satisfies the named invariant: not as a catch-all, but when a pass, pointer pair, stack, search, heap, graph traversal, recurrence, or greedy choice reduces the remaining decision. For implementation, start with the smallest correct state and prove why a local choice is safe.

## Folder map

- [Valid Parentheses](valid-parentheses)
- [Daily Temperatures](daily-temperatures)
- [Largest Rectangle in Histogram](largest-rectangle-in-histogram)

## Key checklist

- State assumptions and bounds before optimizing.
- Identify invariant, not just loop syntax.
- Include empty, duplicate, boundary, and overflow cases.
- Record time and auxiliary space separately from output storage.
