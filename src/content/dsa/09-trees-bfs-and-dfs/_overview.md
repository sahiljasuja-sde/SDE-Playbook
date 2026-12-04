---
title: "Trees: BFS and DFS"
order: 9
subsection: "Trees: BFS and DFS"
---

# Trees: BFS and DFS

Choose BFS for level-based questions and shortest unweighted distance, and DFS for paths, subtree properties, construction, or postorder aggregation. The articles are grouped by the kind of state each traversal maintains.

## When to use this pattern

Use BFS when processing nodes in increasing depth or connecting nodes by distance. Use DFS when the answer depends on a root-to-leaf path, a node's children, or a recursively computed subtree result. For either approach, define the null-tree behavior and what information each recursive return or queue entry represents.

## Folder map

- [BFS and Level Order](./01-bfs-and-level-order/_overview)
- [DFS Traversals and Properties](./02-dfs-traversals-and-properties/_overview)
- [Paths and Ancestors](./03-paths-and-ancestors/_overview)
- [Construction, Serialization, and Encodings](./04-construction-serialization-and-encodings/_overview)
- [Tree DP and Greedy Problems](./05-tree-dp-and-greedy/_overview)
- [Tree Transformations and Boundaries](./06-tree-transformations-and-boundaries/_overview)

## Key checklist

- Queue-size snapshots preserve level boundaries during BFS.
- Save child pointers before rewiring a tree in place.
- Distinguish height, depth, and path length when combining subtree results.
- Check empty trees, one-node trees, repeated values, and missing targets.
- State whether recursion-stack space is O(h) and when h can reach O(n).
