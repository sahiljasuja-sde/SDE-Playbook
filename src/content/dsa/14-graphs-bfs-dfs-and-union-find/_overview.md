---
title: Graphs: BFS, DFS, and Union Find
order: 14
subsection: DSA
---

# Graphs: BFS, DFS, and Union Find

Track visited vertices, expand components or distances, and use DSU for incremental connectivity.

## When to use this pattern

Use it when the input or state satisfies the named invariant: not as a catch-all, but when a pass, pointer pair, stack, search, heap, graph traversal, recurrence, or greedy choice reduces the remaining decision. For implementation, start with the smallest correct state and prove why a local choice is safe.

## Folder map

- [Number of Islands](number-of-islands)
- [Clone Graph](clone-graph)
- [Rotting Oranges](rotting-oranges)
- [Number of Connected Components via DSU](number-of-connected-components-via-dsu)

## Key checklist

- State assumptions and bounds before optimizing.
- Identify invariant, not just loop syntax.
- Include empty, duplicate, boundary, and overflow cases.
- Record time and auxiliary space separately from output storage.
