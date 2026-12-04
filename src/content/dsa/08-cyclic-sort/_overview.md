---
title: Cyclic Sort
order: 8
subsection: DSA
---

# Cyclic Sort

When values occupy a bounded index range, place each value at its matching index to find missing or duplicate values in linear time.

## When to use this pattern

Use it when the input or state satisfies the named invariant: not as a catch-all, but when a pass, pointer pair, stack, search, heap, graph traversal, recurrence, or greedy choice reduces the remaining decision. For implementation, start with the smallest correct state and prove why a local choice is safe.

## Folder map

- [Missing Number](missing-number)
- [Find All Duplicates in an Array](find-all-duplicates-in-an-array)
- [First Missing Positive](first-missing-positive)

## Key checklist

- State assumptions and bounds before optimizing.
- Identify invariant, not just loop syntax.
- Include empty, duplicate, boundary, and overflow cases.
- Record time and auxiliary space separately from output storage.
