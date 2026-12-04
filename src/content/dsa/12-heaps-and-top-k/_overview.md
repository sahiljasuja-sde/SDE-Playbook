---
title: Heaps and Top K
order: 12
subsection: DSA
---

# Heaps and Top K

Use a heap to retain the best K or maintain two heaps around a running median.

## When to use this pattern

Use it when the input or state satisfies the named invariant: not as a catch-all, but when a pass, pointer pair, stack, search, heap, graph traversal, recurrence, or greedy choice reduces the remaining decision. For implementation, start with the smallest correct state and prove why a local choice is safe.

## Folder map

- [Kth Largest Element in an Array](kth-largest-element-in-an-array)
- [Merge k Sorted Lists](merge-k-sorted-lists)
- [Find Median from Data Stream](find-median-from-data-stream)

## Key checklist

- State assumptions and bounds before optimizing.
- Identify invariant, not just loop syntax.
- Include empty, duplicate, boundary, and overflow cases.
- Record time and auxiliary space separately from output storage.
