---
title: In-place Linked-List Reversal
order: 7
subsection: DSA
---

# In-place Linked-List Reversal

Save the next node before changing links, reverse local segments, and reconnect boundaries explicitly.

## When to use this pattern

Use it when the input or state satisfies the named invariant: not as a catch-all, but when a pass, pointer pair, stack, search, heap, graph traversal, recurrence, or greedy choice reduces the remaining decision. For implementation, start with the smallest correct state and prove why a local choice is safe.

## Folder map

- [Reverse Linked List](reverse-linked-list)
- [Reverse Nodes in k Group](reverse-nodes-in-k-group)
- [Reorder List](reorder-list)

## Key checklist

- State assumptions and bounds before optimizing.
- Identify invariant, not just loop syntax.
- Include empty, duplicate, boundary, and overflow cases.
- Record time and auxiliary space separately from output storage.
