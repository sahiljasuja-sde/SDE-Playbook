---
title: Topological Sort and Shortest Paths
order: 15
subsection: DSA
---

# Topological Sort and Shortest Paths

Topological sort linearizes prerequisite order. Dijkstra uses nonnegative edge weights and a settled minimum-distance invariant.

## When to use this pattern

Use it when the input or state satisfies the named invariant: not as a catch-all, but when a pass, pointer pair, stack, search, heap, graph traversal, recurrence, or greedy choice reduces the remaining decision. For implementation, start with the smallest correct state and prove why a local choice is safe.

## Folder map

- [Course Schedule II](course-schedule-ii)
- [Alien Dictionary](alien-dictionary)
- [Dijkstra: Network Delay Time](dijkstra-network-delay-time)

## Key checklist

- State assumptions and bounds before optimizing.
- Identify invariant, not just loop syntax.
- Include empty, duplicate, boundary, and overflow cases.
- Record time and auxiliary space separately from output storage.
