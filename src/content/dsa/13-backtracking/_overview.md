---
title: Backtracking
order: 13
subsection: DSA
---

# Backtracking

Enumerate choices, make one, recurse, then undo it. Pruning is what keeps the search practical.

## When to use this pattern

Use it when the input or state satisfies the named invariant: not as a catch-all, but when a pass, pointer pair, stack, search, heap, graph traversal, recurrence, or greedy choice reduces the remaining decision. For implementation, start with the smallest correct state and prove why a local choice is safe.

## Folder map

- [Subsets](subsets)
- [Combination Sum](combination-sum)
- [N-Queens](n-queens)
- [Word Search](word-search)

## Key checklist

- State assumptions and bounds before optimizing.
- Identify invariant, not just loop syntax.
- Include empty, duplicate, boundary, and overflow cases.
- Record time and auxiliary space separately from output storage.
