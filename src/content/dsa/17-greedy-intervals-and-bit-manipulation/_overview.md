---
title: Greedy, Intervals, and Bit Manipulation
order: 17
subsection: DSA
---

# Greedy, Intervals, and Bit Manipulation

Intervals need sorting and merge/skip decisions; bit tricks follow directly from binary representation.

## When to use this pattern

Use it when the input or state satisfies the named invariant: not as a catch-all, but when a pass, pointer pair, stack, search, heap, graph traversal, recurrence, or greedy choice reduces the remaining decision. For implementation, start with the smallest correct state and prove why a local choice is safe.

## Folder map

- [Merge Intervals](merge-intervals)
- [Jump Game II](jump-game-ii)
- [Single Number](single-number)
- [Counting Bits](counting-bits)

## Key checklist

- State assumptions and bounds before optimizing.
- Identify invariant, not just loop syntax.
- Include empty, duplicate, boundary, and overflow cases.
- Record time and auxiliary space separately from output storage.
